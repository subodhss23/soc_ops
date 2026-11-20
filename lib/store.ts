import { useSyncExternalStore } from "react";
import type {
  ActionType,
  Alert,
  AnalystProfile,
  DayScore,
  DetectionRule,
  Disposition,
  EmailMessage,
  Endpoint,
  Incident,
  IntelIOC,
  LearningExperience,
  LearningMode,
  LearningPathId,
  LearningState,
  LearningTimeBudget,
  Note,
  Notification,
  PlaybookRun,
  PlaybookStepRun,
  NetworkFlow,
  Progress,
  ResponseAction,
  SavedHunt,
  SecurityEvent,
  SocState,
  ToastMessage,
  User,
  Vulnerability,
} from "./types";
import { analystProfile, buildSeed, CRAFTED_IOC_VALUES } from "./seed";
import { ACADEMY_DAYS } from "./curriculum";
import { addMinutes, clockFromMinutes, SIM_EPOCH, simDayStart } from "./format";
import { clearDeepCache, endpointIdFromProcess, getEndpointDeep } from "./deep";
import { computeDayScore, dayProgress, levelFor } from "./scoring";
import { QUERY_TEMPLATES, runQuery } from "./query";
import { applyDetectionHits, buildLiveBatch, liveDataSummary } from "./live-data";
import { MISSION_BY_ID, nextMission } from "./learning";
import { LESSON_BY_ID, REPLAY_BY_ID } from "./lessons";

const VERSION = 1;
const STORAGE_KEY = "aegis.soc.state.v1";
const BASE = buildSeed();

const STARTER_HUNTS: SavedHunt[] = [
  { id: "HUNT-001", name: "Encoded PowerShell", query: 'source == "edr" and processName == "powershell.exe" and commandLine contains "-enc"', createdAt: addMinutes(SIM_EPOCH, -2400), lastRun: addMinutes(SIM_EPOCH, -240), resultCount: 34, tags: ["execution"] },
  { id: "HUNT-002", name: "Beacon destinations", query: 'domain contains "updatesync" or dstIp == "185.234.72.19"', createdAt: addMinutes(SIM_EPOCH, -1800), lastRun: addMinutes(SIM_EPOCH, -180), resultCount: 18, tags: ["c2"] },
];

function defaultProgress(): Progress {
  return {
    xp: 0,
    level: "Shadow",
    streak: 0,
    shiftsCompleted: 0,
    completedDays: [],
    dayScores: {},
    objectives: {},
    objectiveCounts: {},
    actionsCount: 0,
    triaged: 0,
    escalated: 0,
    contained: 0,
    wrongContainments: 0,
    closedIncidents: 0,
    correctDispositions: 0,
    wrongDispositions: 0,
    hunts: 0,
    rulesCreated: 0,
    playbooksRun: 0,
    techniques: {},
    lastActiveAt: SIM_EPOCH,
  };
}

function defaultLearning(): LearningState {
  return {
    pathId: "soc-analyst",
    mode: "guided",
    onboardingComplete: false,
    experience: "none",
    timeBudget: "30",
    stepIndex: 0,
    completedSteps: [],
    stepBaselines: {},
    completedMissions: [],
    completedLessons: [],
    completedReplays: [],
    lessonAnswers: {},
    replayAnswers: {},
    assessmentResults: [],
    drillResults: [],
    skills: {},
    hintsUsed: 0,
    startedAt: SIM_EPOCH,
  };
}

function createInitialState(): SocState {
  const seed = structuredClone(BASE);
  return {
    ...seed,
    profile: null,
    learning: defaultLearning(),
    progress: defaultProgress(),
    academy: { currentDay: 1, unlockedThrough: 1 },
    clock: { running: false, speed: 1, minute: 0, day: 1, shift: "day", injected: [] },
    settings: { theme: "dark", density: "comfortable", showHints: true, autoAdvance: true, reduceMotion: false, sound: false },
    auditLog: [],
    activityLog: [],
    notifications: [
      {
        id: "NTF-WELCOME",
        timestamp: SIM_EPOCH,
        kind: "system",
        title: "Welcome to Aegis SOC",
        message: "Sign in, start your shift, and work the queue. Every action is scored and audited.",
        read: false,
      },
    ],
    savedHunts: STARTER_HUNTS,
    recentQueries: [],
    processStates: {},
    hydrated: false,
    sidebarCollapsed: false,
    commandOpen: false,
    toasts: [],
    inspectedFinding: null,
  };
}

let state: SocState = createInitialState();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function getState(): SocState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSoc<T>(selector: (s: SocState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

export function useSimNow(bucketMinutes = 15): string {
  return useSoc((s) => {
    const minute = bucketMinutes > 1 ? Math.floor(s.clock.minute / bucketMinutes) * bucketMinutes : s.clock.minute;
    return addMinutes(simDayStart(s.clock.day), minute);
  });
}

function simNow(s: SocState): string {
  return addMinutes(simDayStart(s.clock.day), s.clock.minute);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function commit(next: SocState, options: { persist?: boolean } = {}) {
  state = next;
  emit();
  if (options.persist !== false && state.hydrated) schedulePersist();
}

function update(fn: (draft: SocState) => void) {
  const draft = structuredClone(state);
  fn(draft);
  commit(draft);
}

function pushToast(
  draft: SocState,
  title: string,
  message: string | undefined,
  kind: ToastMessage["kind"],
  href?: string,
) {
  const toast: ToastMessage = { id: uid("toast"), title, message, kind, href };
  draft.toasts = [...draft.toasts, toast].slice(-4);
  const id = toast.id;
  setTimeout(() => {
    commit({ ...state, toasts: state.toasts.filter((t) => t.id !== id) }, { persist: false });
  }, 4800);
}

function notify(
  draft: SocState,
  kind: Notification["kind"],
  title: string,
  message: string,
  href?: string,
) {
  draft.notifications = [
    { id: uid("NTF"), timestamp: simNow(draft), kind, title, message, href, read: false },
    ...draft.notifications,
  ].slice(0, 40);
}

function audit(
  draft: SocState,
  action: string,
  target: string,
  detail: string,
  category: SocState["auditLog"][number]["category"],
) {
  draft.auditLog = [
    {
      id: uid("AUD"),
      timestamp: simNow(draft),
      actor: draft.profile?.name ?? "System",
      action,
      target,
      detail,
      category,
    },
    ...draft.auditLog,
  ].slice(0, 400);
}

/* -------------------------------------------------------------------------- */
/*  Progress and objectives                                                   */
/* -------------------------------------------------------------------------- */

function evaluateObjectives(draft: SocState) {
  const unlocked = draft.academy.unlockedThrough;
  for (const day of ACADEMY_DAYS) {
    if (day.day > unlocked) continue;
    for (const objective of day.objectives) {
      if (draft.progress.objectives[objective.id]) continue;
      if (objective.criteria.type !== "action") continue;
      const count = draft.progress.objectiveCounts[objective.criteria.key] ?? 0;
      if (count >= (objective.criteria.count ?? 1)) {
        draft.progress.objectives[objective.id] = true;
        draft.progress.xp += objective.xp;
        draft.progress.level = levelFor(draft.progress.xp);
        pushToast(draft, "Objective complete", `+${objective.xp} XP · ${objective.title}`, "success", `/academy/${day.day}`);
        notify(draft, "academy", "Objective complete", `${objective.title} — Day ${day.day}`, `/academy/${day.day}`);
      }
    }
  }

  const activeDay = draft.academy.activeDay ?? draft.academy.currentDay;
  const plan = ACADEMY_DAYS.find((d) => d.day === activeDay);
  if (plan) {
    const met = plan.objectives.filter((o) => draft.progress.objectives[o.id]).length;
    const notifyKey = `meta.dayMet.${activeDay}`;
    if (met === plan.objectives.length && !draft.progress.objectiveCounts[notifyKey]) {
      draft.progress.objectiveCounts[notifyKey] = 1;
      pushToast(draft, `Day ${activeDay} objectives complete`, "End the shift to score the day and unlock the next.", "success", `/academy/${activeDay}`);
      notify(draft, "academy", `Day ${activeDay} ready to close`, "All objectives met. Review your work and end the shift.", `/academy/${activeDay}`);
    }
  }
}

function syncLearningProgress(draft: SocState, keys: string[]) {
  const learning = draft.learning;
  if (!learning.activeMissionId) return;
  const mission = MISSION_BY_ID[learning.activeMissionId];
  if (!mission) return;
  const completed = new Set(learning.completedSteps);
  let stepCompleted = false;

  for (const step of mission.steps) {
    if (completed.has(step.id)) continue;
    const closeMatch = step.validate.match(/^alert\.close\.correct:(.+)$/);
    if (closeMatch) {
      const alertId = closeMatch[1];
      const wrongClose = keys.includes(`alert.close:${alertId}`) && !keys.includes(`alert.close.correct:${alertId}`);
      if (wrongClose && !learning.needsRetry) {
        learning.needsRetry = true;
        learning.retryReason = "That disposition did not match the evidence. Reopen the alert and try again.";
        pushToast(draft, "Disposition review", learning.retryReason, "warning", "/learn");
        notify(draft, "academy", "Mission retry recommended", `${mission.title} · ${learning.retryReason}`, "/learn");
      }
    }
  }

  for (const step of mission.steps) {
    if (completed.has(step.id)) continue;
    const count = draft.progress.objectiveCounts[step.validate] ?? 0;
    const baseline = learning.stepBaselines[step.id] ?? 0;
    if (count > baseline) {
      completed.add(step.id);
      stepCompleted = true;
    }
  }

  if (stepCompleted) {
    learning.completedSteps = Array.from(completed);
    const nextIndex = mission.steps.findIndex((step) => !completed.has(step.id));
    learning.stepIndex = nextIndex === -1 ? mission.steps.length - 1 : nextIndex;
    if (nextIndex !== -1) {
      const nextStep = mission.steps[nextIndex];
      pushToast(draft, "Mission step complete", `${nextStep.title} is next.`, "success", "/learn");
    }
  }

  const allDone = mission.steps.every((step) => completed.has(step.id));
  if (!allDone) return;

  const completedAt = simNow(draft);
  learning.completedMissions = Array.from(new Set([...learning.completedMissions, mission.id]));
  learning.activeMissionId = undefined;
  learning.stepIndex = 0;
  learning.completedSteps = [];
  learning.stepBaselines = {};
  learning.lastDebrief = {
    missionId: mission.id,
    completedAt,
    skills: mission.skills,
    interview: mission.debrief.interview,
  };
  for (const skill of mission.skills) {
    learning.skills[skill] = (learning.skills[skill] ?? 0) + 1;
  }
  draft.progress.xp += mission.xp;
  draft.progress.level = levelFor(draft.progress.xp);
  draft.progress.actionsCount += 1;
  draft.activityLog = [
    {
      id: uid("ACT"),
      timestamp: completedAt,
      key: `mission.complete:${mission.id}`,
      label: `Mission complete: ${mission.title}`,
      xp: mission.xp,
      meta: mission.pathId,
    },
    ...draft.activityLog,
  ].slice(0, 300);
  pushToast(draft, "Mission complete", `+${mission.xp} XP · ${mission.title}`, "success", "/learn");
  notify(draft, "academy", "Mission complete", `${mission.title} · ${mission.debrief.interview.slice(0, 90)}`, "/learn");
}

function record(
  draft: SocState,
  keys: string[],
  label: string,
  xp: number,
  options: { meta?: string; silent?: boolean } = {},
) {
  for (const key of keys) {
    draft.progress.objectiveCounts[key] = (draft.progress.objectiveCounts[key] ?? 0) + 1;
  }
  draft.progress.actionsCount += 1;
  draft.progress.xp = Math.max(0, draft.progress.xp + xp);
  draft.progress.level = levelFor(draft.progress.xp);
  draft.progress.lastActiveAt = simNow(draft);
  draft.activityLog = [
    {
      id: uid("ACT"),
      timestamp: simNow(draft),
      key: keys[0],
      label,
      xp,
      meta: options.meta,
    },
    ...draft.activityLog,
  ].slice(0, 300);
  evaluateObjectives(draft);
  syncLearningProgress(draft, keys);
}

function note(draft: SocState, body: string, handover = false): Note {
  return {
    id: uid("N"),
    author: draft.profile?.name ?? "Analyst",
    timestamp: simNow(draft),
    body,
    handover,
  };
}

function findIncident(draft: SocState, id: string | undefined): Incident | undefined {
  return id ? draft.incidents.find((i) => i.id === id) : undefined;
}

/* -------------------------------------------------------------------------- */
/*  Hydration and persistence                                                 */
/* -------------------------------------------------------------------------- */

interface PersistedState {
  version: number;
  profile: AnalystProfile | null;
  learning?: LearningState;
  alerts: Alert[];
  incidents: Incident[];
  endpoints: Endpoint[];
  users: User[];
  detections: DetectionRule[];
  playbooks: SocState["playbooks"];
  intel: IntelIOC[];
  vulnerabilities: Vulnerability[];
  emails: EmailMessage[];
  dataSources?: SocState["dataSources"];
  responseActions: ResponseAction[];
  progress: Progress;
  academy: SocState["academy"];
  clock: SocState["clock"];
  settings: SocState["settings"];
  auditLog: SocState["auditLog"];
  activityLog: SocState["activityLog"];
  notifications: Notification[];
  savedHunts: SavedHunt[];
  recentQueries: SocState["recentQueries"];
  pendingAlerts: Alert[];
  liveEvents?: SecurityEvent[];
  liveNetwork?: NetworkFlow[];
  processStates: Record<string, string>;
  sidebarCollapsed: boolean;
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;

function snapshot(): PersistedState {
  return {
    version: VERSION,
    profile: state.profile,
    learning: state.learning,
    alerts: state.alerts,
    incidents: state.incidents,
    endpoints: state.endpoints,
    users: state.users,
    detections: state.detections,
    playbooks: state.playbooks,
    intel: state.intel,
    vulnerabilities: state.vulnerabilities,
    emails: state.emails,
    dataSources: state.dataSources,
    responseActions: state.responseActions,
    progress: state.progress,
    academy: state.academy,
    clock: state.clock,
    settings: state.settings,
    auditLog: state.auditLog,
    activityLog: state.activityLog,
    notifications: state.notifications,
    savedHunts: state.savedHunts,
    recentQueries: state.recentQueries,
    pendingAlerts: state.pendingAlerts,
    liveEvents: state.events.filter((event) => event.id.startsWith("EVT-LIVE-")),
    liveNetwork: state.network.filter((flow) => flow.id.startsWith("FLW-LIVE-")),
    processStates: state.processStates,
    sidebarCollapsed: state.sidebarCollapsed,
  };
}

function persistNow() {
  if (typeof window === "undefined" || !state.hydrated) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot()));
  } catch {
    pushToast(state, "Storage warning", "The simulation state could not be saved. Clear space or reset the sim.", "warning");
  }
}

function schedulePersist(delay = 500) {
  if (typeof window === "undefined" || !state.hydrated) return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persistNow();
  }, delay);
}

export function hydrateStore() {
  if (typeof window === "undefined" || state.hydrated) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<PersistedState>;
      if (saved.version === VERSION) {
        state = {
          ...state,
          profile: saved.profile ?? null,
          learning: { ...defaultLearning(), ...(saved.learning ?? {}) },
          alerts: saved.alerts ?? state.alerts,
          incidents: saved.incidents ?? state.incidents,
          endpoints: saved.endpoints ?? state.endpoints,
          users: saved.users ?? state.users,
          detections: saved.detections ?? state.detections,
          playbooks: saved.playbooks ?? state.playbooks,
          intel: saved.intel ?? state.intel,
          vulnerabilities: saved.vulnerabilities ?? state.vulnerabilities,
          emails: saved.emails ?? state.emails,
          dataSources: saved.dataSources ?? state.dataSources,
          responseActions: saved.responseActions ?? [],
          progress: { ...defaultProgress(), ...(saved.progress ?? {}) },
          academy: saved.academy ?? state.academy,
          clock: { ...state.clock, ...(saved.clock ?? {}), injected: saved.clock?.injected ?? [] },
          settings: { ...state.settings, ...(saved.settings ?? {}) },
          auditLog: saved.auditLog ?? [],
          activityLog: saved.activityLog ?? [],
          notifications: saved.notifications ?? state.notifications,
          savedHunts: saved.savedHunts ?? state.savedHunts,
          recentQueries: saved.recentQueries ?? [],
          pendingAlerts: saved.pendingAlerts ?? state.pendingAlerts,
          events: [...(saved.liveEvents ?? []), ...state.events.filter((event) => !saved.liveEvents?.some((live) => live.id === event.id))],
          network: [...(saved.liveNetwork ?? []), ...state.network.filter((flow) => !saved.liveNetwork?.some((live) => live.id === flow.id))],
          processStates: (saved.processStates as Record<string, SocState["processStates"][string]>) ?? {},
          sidebarCollapsed: saved.sidebarCollapsed ?? false,
        };
      }
    }
  } catch {
    // Corrupt or inaccessible storage falls back to the deterministic seed.
  }
  commit({ ...state, hydrated: true }, { persist: false });
}

/* -------------------------------------------------------------------------- */
/*  Auth, shell, settings                                                     */
/* -------------------------------------------------------------------------- */

export function login(profileId: string) {
  update((d) => {
    d.profile = analystProfile(profileId);
    d.clock = { ...d.clock, running: false, speed: 1, minute: 0, day: d.academy.currentDay, injected: [] };
    d.toasts = [];
    audit(d, "Signed in", profileId, `${d.profile.name} signed in as ${d.profile.role}`, "auth");
    notify(d, "system", "Workspace restored", `Signed in as ${d.profile.name}. ${d.learning.onboardingComplete ? `${d.learning.pathId} path is active.` : "Your learning path is ready to build."}`);
    if (d.learning.onboardingComplete) {
      pushToast(d, `Welcome back, ${d.profile.name.split(" ")[0]}`, "Your current mission is waiting on the learning path.", "success", "/learn");
    }
  });
  persistNow();
}

export function logout() {
  update((d) => {
    audit(d, "Signed out", d.profile?.name ?? "—", "Analyst session ended", "auth");
    d.profile = null;
    d.clock.running = false;
  });
}

export function switchAnalyst() {
  update((d) => {
    d.profile = null;
    d.clock.running = false;
    d.toasts = [];
  });
}

export function toggleSidebar() {
  update((d) => {
    d.sidebarCollapsed = !d.sidebarCollapsed;
  });
}

export function setCommandOpen(open: boolean) {
  commit({ ...state, commandOpen: open }, { persist: false });
}

export function setTheme(theme: SocState["settings"]["theme"]) {
  update((d) => {
    d.settings.theme = theme;
    if (typeof document !== "undefined") document.documentElement.dataset.theme = theme;
  });
}

export function toggleTheme() {
  setTheme(state.settings.theme === "dark" ? "light" : "dark");
}

export function setDensity(density: SocState["settings"]["density"]) {
  update((d) => {
    d.settings.density = density;
  });
}

export function setShowHints(value: boolean) {
  update((d) => {
    d.settings.showHints = value;
  });
}

export function setAutoAdvance(value: boolean) {
  update((d) => {
    d.settings.autoAdvance = value;
  });
}

export function setReduceMotion(value: boolean) {
  update((d) => {
    d.settings.reduceMotion = value;
    if (typeof document !== "undefined") document.documentElement.classList.toggle("reduce-motion", value);
  });
}

export function setSound(value: boolean) {
  update((d) => {
    d.settings.sound = value;
  });
}

export function toast(title: string, message: string, kind: ToastMessage["kind"] = "info", href?: string) {
  update((d) => pushToast(d, title, message, kind, href));
}

export function dismissToast(id: string) {
  commit({ ...state, toasts: state.toasts.filter((t) => t.id !== id) }, { persist: false });
}

export function markNotificationRead(id: string) {
  update((d) => {
    const n = d.notifications.find((x) => x.id === id);
    if (n) n.read = true;
  });
}

export function markAllNotificationsRead() {
  update((d) => {
    d.notifications = d.notifications.map((n) => ({ ...n, read: true }));
  });
}

/* -------------------------------------------------------------------------- */
/*  Clock                                                                     */
/* -------------------------------------------------------------------------- */

const INJECTION_POINTS = [10, 30, 75, 120, 165, 210, 255, 300, 345, 390, 435];

export function completeLearningLesson(lessonId: string, answerId?: string) {
  update((d) => {
    const lesson = LESSON_BY_ID[lessonId];
    if (!lesson) return;
    if (!d.learning.completedLessons.includes(lessonId)) {
      d.learning.completedLessons = [...d.learning.completedLessons, lessonId];
      for (const skill of lesson.skills) d.learning.skills[skill] = (d.learning.skills[skill] ?? 0) + 1;
      d.progress.xp += lesson.xp;
      d.progress.level = levelFor(d.progress.xp);
      pushToast(d, "Lesson complete", `${lesson.title} · +${lesson.xp} XP`, "success", "/learn");
      notify(d, "academy", "Guided lesson complete", lesson.title, "/learn");
    }
    if (answerId) d.learning.lessonAnswers[lessonId] = answerId;
  });
}

export function completeShadowReplay(replayId: string, answerId?: string) {
  update((d) => {
    const replay = REPLAY_BY_ID[replayId];
    if (!replay) return;
    if (!d.learning.completedReplays.includes(replayId)) {
      d.learning.completedReplays = [...d.learning.completedReplays, replayId];
      for (const skill of replay.skills) d.learning.skills[skill] = (d.learning.skills[skill] ?? 0) + 1;
      d.progress.xp += replay.xp;
      d.progress.level = levelFor(d.progress.xp);
      pushToast(d, "Shadow replay complete", `${replay.title} · +${replay.xp} XP`, "success", "/learn");
      notify(d, "academy", "Shadow replay complete", replay.title, "/learn");
    }
    if (answerId) d.learning.replayAnswers[replayId] = answerId;
  });
}

export function saveDrillResult(result: import("./types").DrillResult) {
  update((d) => {
    d.learning.drillResults = [result, ...(d.learning.drillResults ?? [])].slice(0, 25);
    // Drills add a small amount of evidence to the skills they touched.
    for (const [skill, value] of Object.entries(result.bySkill)) {
      if (value.correct > 0) {
        d.learning.skills[skill] = (d.learning.skills[skill] ?? 0) + Math.min(1, value.correct);
      }
    }
    d.progress.xp += result.correct * 5;
    d.progress.level = levelFor(d.progress.xp);
    pushToast(
      d,
      "Drill complete",
      result.correct > 0 ? `${result.correct}/${result.total} correct · evidence updated` : `${result.correct}/${result.total} correct · review the explanations`,
      result.score >= 60 ? "success" : "warning",
      "/learn/drill",
    );
  });
}

export function saveAssessmentResult(result: import("./types").AssessmentResult) {
  update((d) => {
    d.learning.assessmentResults = [result, ...(d.learning.assessmentResults ?? [])].slice(0, 10);
    d.progress.xp += 50;
    d.progress.level = levelFor(d.progress.xp);
    pushToast(d, "Assessment complete", `${result.score}% · ${result.readiness}`, result.score >= 70 ? "success" : "warning", "/learn");
    notify(d, "academy", "Readiness assessment", `${result.score}% · ${result.readiness}`, "/learn");
  });
}

export function completeLearningOnboarding(input: {
  pathId: LearningPathId;
  experience: LearningExperience;
  timeBudget: LearningTimeBudget;
}) {
  update((d) => {
    d.learning = {
      ...d.learning,
      pathId: input.pathId,
      experience: input.experience,
      timeBudget: input.timeBudget,
      mode: input.experience === "none" ? "guided" : input.experience === "some" ? "assisted" : "solo",
      onboardingComplete: true,
      startedAt: simNow(d),
      activeMissionId: undefined,
      stepIndex: 0,
      completedSteps: [],
      stepBaselines: {},
      completedMissions: d.learning.completedMissions,
      needsRetry: false,
      retryReason: undefined,
    };
  });
}

export function setLearningPath(pathId: LearningPathId) {
  update((d) => {
    d.learning.pathId = pathId;
    d.learning.activeMissionId = undefined;
    d.learning.stepIndex = 0;
    d.learning.completedSteps = [];
    d.learning.stepBaselines = {};
    d.learning.needsRetry = false;
    d.learning.retryReason = undefined;
  });
}

export function setLearningMode(mode: LearningMode) {
  update((d) => {
    d.learning.mode = mode;
  });
}

export function startLearningMission(missionId: string) {
  update((d) => {
    const mission = MISSION_BY_ID[missionId];
    if (!mission) return;
    const baselines: Record<string, number> = {};
    for (const step of mission.steps) {
      baselines[step.id] = d.progress.objectiveCounts[step.validate] ?? 0;
    }
    d.learning.activeMissionId = mission.id;
    d.learning.pathId = mission.pathId;
    d.learning.stepIndex = 0;
    d.learning.completedSteps = [];
    d.learning.stepBaselines = baselines;
    d.learning.hintsUsed = 0;
    d.learning.needsRetry = false;
    d.learning.retryReason = undefined;
    pushToast(d, "Mission started", `${mission.title} · ${mission.minutes} min`, "info", "/learn");
  });
}

export function abandonLearningMission() {
  update((d) => {
    d.learning.activeMissionId = undefined;
    d.learning.stepIndex = 0;
    d.learning.completedSteps = [];
    d.learning.stepBaselines = {};
  });
}

export function recordLearningHint() {
  update((d) => {
    d.learning.hintsUsed += 1;
  });
}

export function retryLearningMission() {
  update((d) => {
    const learning = d.learning;
    if (!learning.activeMissionId) return;
    const mission = MISSION_BY_ID[learning.activeMissionId];
    if (!mission) return;
    const closeIndex = mission.steps.findIndex((step) => /^alert\.close\.correct:/.test(step.validate));
    if (closeIndex >= 0) {
      const match = mission.steps[closeIndex].validate.match(/^alert\.close\.correct:(.+)$/);
      const alert = match ? d.alerts.find((candidate) => candidate.id === match[1]) : undefined;
      if (alert) {
        alert.status = "new";
        alert.disposition = undefined;
        alert.feedback = undefined;
        alert.feedbackText = undefined;
        alert.updatedAt = simNow(d);
        alert.notes = alert.notes.filter((entry) => !entry.body.startsWith("Disposition:"));
      }
      const closeStepId = mission.steps[closeIndex].id;
      const remaining = learning.completedSteps.filter((id) => id !== closeStepId);
      const firstIncomplete = mission.steps.findIndex((step) => !remaining.includes(step.id));
      learning.completedSteps = remaining;
      learning.stepIndex = firstIncomplete === -1 ? closeIndex : firstIncomplete;
    }
    learning.needsRetry = false;
    learning.retryReason = undefined;
    const step = mission.steps[learning.stepIndex];
    if (step) learning.stepBaselines[step.id] = d.progress.objectiveCounts[step.validate] ?? 0;
    pushToast(d, "Mission retry", "The alert is reopened. Retry the disposition when you are ready.", "info", "/learn");
  });
}

export function resetLearning() {
  update((d) => {
    d.learning = { ...defaultLearning(), startedAt: simNow(d) };
    pushToast(d, "Learning path reset", "Onboarding and mission progress cleared.", "info", "/learn");
  });
}

export function nextLearningMission(): string | undefined {
  return nextMission(state.learning.pathId, state.learning.completedMissions)?.id;
}

export function startShift(day?: number) {
  update((d) => {
    const targetDay = day ?? d.academy.currentDay;
    const reset = d.clock.day !== targetDay || d.clock.minute >= 480 || day !== undefined;
    d.clock = {
      ...d.clock,
      day: targetDay,
      minute: reset ? 0 : d.clock.minute,
      running: true,
      startedAt: simNow(d),
      injected: reset ? [] : d.clock.injected,
    };
    d.academy.activeDay = targetDay;
    if (targetDay > d.academy.unlockedThrough) {
      pushToast(d, "Day locked", `Finish Day ${d.academy.unlockedThrough} before starting Day ${targetDay}.`, "warning");
      d.clock.running = false;
      return;
    }
    audit(d, "Shift started", `Day ${targetDay}`, "Simulation clock started", "academy");
    pushToast(d, `Day ${targetDay} shift started`, "Clock running. Alerts will surface as the shift progresses.", "success");
  });
}

export function pauseShift() {
  update((d) => {
    d.clock.running = false;
    audit(d, "Shift paused", `Day ${d.clock.day}`, "Simulation clock paused", "academy");
  });
}

export function setClockSpeed(speed: SocState["clock"]["speed"]) {
  update((d) => {
    d.clock.speed = speed;
  });
}

export function endShift() {
  const day = state.academy.activeDay ?? state.academy.currentDay;
  const plan = ACADEMY_DAYS.find((d) => d.day === day);
  if (!plan) return null;
  const prog = dayProgress(day, state.progress);
  const notesCount =
    state.incidents.reduce((sum, i) => sum + i.notes.filter((n) => n.author === state.profile?.name).length, 0) +
    state.alerts.reduce((sum, a) => sum + a.notes.filter((n) => n.author === state.profile?.name).length, 0);
  const score = computeDayScore(plan, state.progress, notesCount);
  const complete = prog.met === prog.total;
  const already = state.progress.completedDays.includes(day);

  update((d) => {
    d.clock.running = false;
    d.progress.shiftsCompleted += 1;
    d.academy.lastDebrief = score;
    if (complete && !already) {
      d.progress.completedDays = [...d.progress.completedDays, day];
      d.progress.dayScores[day] = score;
      d.progress.streak += 1;
      const next = Math.min(30, day + 1);
      d.academy.unlockedThrough = Math.max(d.academy.unlockedThrough, next);
      if (d.settings.autoAdvance) {
        d.academy.currentDay = next;
        d.academy.activeDay = next;
        d.clock = { ...d.clock, day: next, minute: 0, running: false, injected: [] };
      }
      d.progress.xp += 150;
      d.progress.level = levelFor(d.progress.xp);
      audit(d, "Day completed", `Day ${day}`, `Score ${score.score} · ${prog.met}/${prog.total} objectives`, "academy");
      notify(d, "academy", `Day ${day} complete`, `Score ${score.score}. Day ${next} unlocked.`, `/academy/${next}`);
      pushToast(d, "Shift complete", `Day ${day} scored ${score.score}. Day ${next} is unlocked.`, "success", `/academy/${next}`);
    } else if (!complete) {
      audit(d, "Shift ended early", `Day ${day}`, `${prog.met}/${prog.total} objectives met`, "academy");
      notify(d, "academy", "Shift ended with open objectives", `${prog.met}/${prog.total} met. Re-run the day to unlock the next.`, `/academy/${day}`);
      pushToast(d, "Shift ended", `${prog.met}/${prog.total} objectives met. Day ${day + 1} remains locked.`, "warning");
    } else {
      pushToast(d, "Shift ended", "This day was already completed. Your score has been saved.", "info");
    }
    evaluateObjectives(d);
  });
  return score;
}

export function tick() {
  if (!state.clock.running) return;
  const speed = state.clock.speed;
  let minute = state.clock.minute + speed;
  let running = true;
  let injected = [...state.clock.injected];
  let pending = [...state.pendingAlerts];
  let alerts = state.alerts;
  let incidents = state.incidents;
  let endpoints = state.endpoints;
  let users = state.users;
  let vulnerabilities = state.vulnerabilities;
  let emails = state.emails;
  let events = state.events;
  let network = state.network;
  let detections = state.detections;
  let dataSources = state.dataSources;
  let notifications = state.notifications;
  let toasts = state.toasts;

  if (minute >= 480) {
    minute = 480;
    running = false;
    notifications = [
      { id: uid("NTF"), timestamp: addMinutes(simDayStart(state.clock.day), 480), kind: "academy" as const, title: "Shift time complete", message: "Review your objectives and end the shift to score the day.", href: `/academy/${state.academy.activeDay ?? state.academy.currentDay}`, read: false },
      ...notifications,
    ].slice(0, 40);
    toasts = [...toasts, { id: uid("toast"), title: "Shift time complete", message: "End the shift to score the day.", kind: "info" as const }].slice(-4);
  }

  const threshold = INJECTION_POINTS.find((point) => minute >= point && !injected.includes(point));
  if (threshold !== undefined) {
    injected.push(threshold);
    const batchIndex = INJECTION_POINTS.indexOf(threshold);
    const now = addMinutes(simDayStart(state.clock.day), minute);
    const batch = buildLiveBatch({
      batchIndex,
      minute,
      day: state.clock.day,
      now,
      endpoints: state.endpoints,
      users: state.users,
      alerts: state.alerts,
      incidents: state.incidents,
      playbooks: state.playbooks,
      emails: state.emails,
      events: state.events,
      network: state.network,
    });

    let pendingAlert: Alert | null = null;
    if (pending.length > 0) {
      const next = pending.shift()!;
      pendingAlert = { ...next, timestamp: now, updatedAt: now, slaDue: addMinutes(now, next.slaMinutes), status: "new" };
    }

    const batchAlerts = pendingAlert ? [pendingAlert, ...batch.alerts] : batch.alerts;
    alerts = [...batchAlerts, ...state.alerts];
    incidents = [...batch.incidents, ...state.incidents];
    endpoints = [...batch.endpoints, ...state.endpoints];
    users = batch.users;
    vulnerabilities = [...batch.vulnerabilities, ...state.vulnerabilities];
    emails = [...batch.emails, ...state.emails].slice(0, 400);
    events = [...batch.events, ...state.events].slice(0, 6000);
    network = [...batch.network, ...state.network].slice(0, 5000);
    detections = applyDetectionHits(state.detections, batch.detectionHits, now);
    dataSources = state.dataSources.map((source) => batch.sourceUpdates.includes(source.id) ? { ...source, lastEvent: now } : source);

    const summary = `${liveDataSummary(batch)}${pendingAlert ? " · +1 crafted alert" : ""}`;
    notifications = [
      { id: uid("NTF"), timestamp: now, kind: "system" as const, title: `Live shift data · ${clockFromMinutes(minute)}`, message: summary, href: "/dashboard", read: false },
      ...notifications,
    ].slice(0, 40);
    toasts = [...toasts, { id: uid("toast"), title: `New shift data · ${clockFromMinutes(minute)}`, message: summary, kind: "info" as const, href: "/alerts" }].slice(-4);
  }

  commit(
    {
      ...state,
      alerts,
      incidents,
      endpoints,
      users,
      vulnerabilities,
      emails,
      events,
      network,
      detections,
      dataSources,
      pendingAlerts: pending,
      notifications,
      toasts,
      clock: { ...state.clock, minute, running, injected },
    },
    { persist: threshold !== undefined || minute % 10 === 0 || !running },
  );
}

/* -------------------------------------------------------------------------- */
/*  Alert actions                                                             */
/* -------------------------------------------------------------------------- */

export function inspectEntity(kind: string, id: string) {
  update((d) => {
    d.inspectedFinding = { type: kind, id };
    if (kind === "alert") {
      const alert = d.alerts.find((a) => a.id === id);
      d.inspectedAlertId = id;
      if (alert) {
        const first = !d.progress.objectiveCounts[`alert.inspect:${id}`];
        if (first) {
          for (const technique of alert.mitre) {
            d.progress.techniques[technique] = (d.progress.techniques[technique] ?? 0) + 1;
          }
        }
      }
    }
    if (kind === "endpoint") d.inspectedEndpointId = id;
    if (kind === "incident") d.inspectedIncidentId = id;
    if (kind === "process") {
      const endpointId = endpointIdFromProcess(id);
      const endpoint = endpointId ? d.endpoints.find((e) => e.id === endpointId) : undefined;
      if (endpoint) {
        const process = getEndpointDeep(endpoint).processes.find((p) => p.id === id);
        const first = !d.progress.objectiveCounts[`process.inspect:${id}`];
        if (first && process) {
          for (const technique of process.techniqueIds) {
            d.progress.techniques[technique] = (d.progress.techniques[technique] ?? 0) + 1;
          }
        }
      }
    }
    const label = `${kind.charAt(0).toUpperCase()}${kind.slice(1)} reviewed`;
    record(d, [`${kind}.inspect:${id}`, `${kind}.inspect`], label, 2);
  });
}

export function recordEndpointTab(endpointId: string, tab: string) {
  if (tab !== "autoruns") return;
  update((d) => {
    record(d, [`endpoint.autoruns:${endpointId}`, "endpoint.autoruns"], "Reviewed endpoint autoruns", 5, { meta: endpointId });
  });
}

export function assignAlert(id: string) {
  update((d) => {
    const alert = d.alerts.find((a) => a.id === id);
    if (!alert) return;
    alert.assignee = d.profile?.name ?? "Analyst";
    alert.updatedAt = simNow(d);
    if (alert.status === "new") alert.status = "triaged";
    d.progress.triaged += 1;
    record(d, [`alert.assign:${id}`, "alert.assign"], "Assigned alert", 10);
    audit(d, "Assigned alert", id, `Assigned to ${alert.assignee}`, "alert");
    pushToast(d, "Alert assigned", `${id} is now in your queue.`, "success", "/alerts");
  });
}

export function toggleAlertFlag(id: string) {
  update((d) => {
    const alert = d.alerts.find((a) => a.id === id);
    if (!alert) return;
    alert.flagged = !alert.flagged;
    alert.updatedAt = simNow(d);
    record(d, [`alert.flag:${id}`, "alert.flag"], alert.flagged ? "Alert flagged" : "Alert unflagged", 5);
    audit(d, alert.flagged ? "Flagged alert" : "Unflagged alert", id, alert.title, "alert");
    pushToast(d, alert.flagged ? "Alert flagged" : "Flag removed", alert.flagged ? "The alert is saved for follow-up." : "The alert returned to the normal queue.", "success");
  });
}

export function triageAlert(id: string): boolean {
  let ok = false;
  update((d) => {
    const alert = d.alerts.find((a) => a.id === id);
    if (!alert) return;
    if (alert.status === "closed") {
      pushToast(d, "Alert already closed", "Reopen is disabled in the simulation.", "warning");
      return;
    }
    alert.status = alert.status === "new" ? "triaged" : alert.status;
    alert.assignee = alert.assignee ?? d.profile?.name;
    alert.updatedAt = simNow(d);
    d.progress.triaged += 1;
    record(d, [`alert.triage:${id}`, "alert.triage"], "Triaged alert", 10);
    audit(d, "Triaged alert", id, alert.title, "alert");
    pushToast(d, "Alert triaged", `${id} moved to Triaged.`, "success", "/alerts");
    ok = true;
  });
  return ok;
}

export function closeAlert(id: string, disposition: Disposition): { correct: boolean; message: string } {
  let correct = false;
  let message = "";
  update((d) => {
    const alert = d.alerts.find((a) => a.id === id);
    if (!alert || alert.status === "closed") {
      pushToast(d, "Unable to close", "This alert is missing or already closed.", "error");
      return;
    }
    const exact = disposition === alert.idealDisposition;
    const partial =
      !exact &&
      ((alert.isTruePositive && disposition === "suspicious" && alert.idealDisposition === "malicious") ||
        (!alert.isTruePositive && disposition === "policy-violation" && alert.idealDisposition === "benign"));
    correct = exact;
    const xp = exact ? 25 : partial ? 10 : -20;
    alert.status = "closed";
    alert.disposition = disposition;
    alert.feedback = exact ? "correct" : partial ? "partial" : "incorrect";
    alert.feedbackText = exact
      ? `Correct. Ground truth: ${alert.idealDisposition}. The evidence supported this disposition.`
      : partial
        ? `Partially correct. Ground truth: ${alert.idealDisposition}. You identified the right direction but not the final classification.`
        : `Quality review: ground truth is ${alert.idealDisposition}. ${alert.isTruePositive ? "This was a true positive; closing it without action leaves risk in the environment." : "This was benign activity; containment here would have caused unnecessary business impact."}`;
    alert.updatedAt = simNow(d);
    alert.assignee = alert.assignee ?? d.profile?.name;
    if (exact) d.progress.correctDispositions += 1;
    else d.progress.wrongDispositions += 1;
    alert.notes = [note(d, `Disposition: ${disposition}. ${alert.feedbackText}`), ...alert.notes];
    record(
      d,
      [
        `alert.close:${id}`,
        "alert.close",
        exact ? `alert.close.correct:${id}` : "",
        exact ? "alert.close.correct" : "",
        exact ? "" : `alert.close.incorrect:${id}`,
        exact ? "" : "alert.close.incorrect",
      ].filter(Boolean),
      "Closed alert",
      xp,
      { meta: disposition },
    );
    audit(d, "Closed alert", id, `${disposition} · ${alert.feedbackText}`, "alert");
    message = alert.feedbackText ?? "";
    pushToast(
      d,
      exact ? "Correct disposition" : partial ? "Partially correct" : "Quality review",
      `${id} closed as ${disposition}. ${exact ? `+25 XP` : partial ? "+10 XP" : "−20 XP"}.`,
      exact ? "success" : partial ? "info" : "error",
      "/alerts",
    );
  });
  return { correct, message };
}

export function addAlertNote(id: string, body: string, handover = false) {
  update((d) => {
    const alert = d.alerts.find((a) => a.id === id);
    if (!alert || !body.trim()) return;
    alert.notes = [note(d, body.trim(), handover), ...alert.notes];
    alert.updatedAt = simNow(d);
    record(d, [`alert.note:${id}`, "alert.note"], "Alert note added", 8);
    audit(d, "Added alert note", id, body.slice(0, 120), "alert");
    pushToast(d, "Note saved", "The note is attached to the alert.", "success");
  });
}

function recommendedPlaybook(source: string): string {
  switch (source) {
    case "email": return "PB-001";
    case "identity": return "PB-006";
    case "cloud": return "PB-007";
    case "network": return "PB-003";
    case "firewall": return "PB-003";
    default: return "PB-010";
  }
}

export function escalateAlert(id: string): string | null {
  let incidentId: string | null = null;
  update((d) => {
    const alert = d.alerts.find((a) => a.id === id);
    if (!alert) return;
    if (alert.incidentId) {
      alert.status = "escalated";
      alert.updatedAt = simNow(d);
      record(d, [`alert.escalate:${id}`, "alert.escalate"], "Escalated alert", 15);
      audit(d, "Escalated alert", id, `Linked to ${alert.incidentId}`, "alert");
      pushToast(d, "Already linked", `This alert belongs to ${alert.incidentId}.`, "info", `/incidents/${alert.incidentId}`);
      incidentId = alert.incidentId;
      return;
    }
    incidentId = `INC-${3000 + d.incidents.length + 1}`;
    const ts = simNow(d);
    const endpoint = alert.endpointId ? d.endpoints.find((e) => e.id === alert.endpointId) : undefined;
    const incident: Incident = {
      id: incidentId,
      title: alert.title,
      summary: alert.description,
      narrative: `${alert.description} Escalated by ${d.profile?.name ?? "an analyst"} after triage. Scope and containment are under review.`,
      severity: alert.severity,
      status: "investigating",
      assignee: d.profile?.name ?? "Unassigned",
      createdAt: ts,
      updatedAt: ts,
      slaMinutes: alert.severity === "critical" ? 60 : alert.severity === "high" ? 240 : 480,
      slaDue: addMinutes(ts, alert.severity === "critical" ? 60 : alert.severity === "high" ? 240 : 480),
      alertIds: [id],
      endpointIds: alert.endpointId ? [alert.endpointId] : [],
      userIds: alert.userId ? [alert.userId] : [],
      mitre: alert.mitre,
      tasks: [
        { id: uid("T"), title: "Validate scope and affected entities", done: false },
        { id: uid("T"), title: "Determine containment plan", done: false },
        { id: uid("T"), title: "Document findings and root cause", done: false },
      ],
      notes: [note(d, `Incident created from alert ${id}. ${alert.recommendation}`)],
      evidence: alert.evidence,
      playbookRunIds: [],
      responseActionIds: [],
      impact: alert.severity === "critical" ? "Potential business disruption and data exposure." : "Under assessment.",
      storyline: [
        {
          id: uid("S"),
          timestamp: alert.timestamp,
          type: alert.source === "email" ? "email" : alert.source === "identity" || alert.source === "cloud" ? "identity" : "process",
          title: alert.title,
          detail: alert.description,
          severity: alert.severity,
          endpointId: alert.endpointId,
          processId: alert.processId,
          userId: alert.userId,
          technique: alert.mitre[0],
          source: alert.source,
        },
      ],
      recommendedPlaybookId: recommendedPlaybook(alert.source),
      containmentStatus: "none",
      tags: alert.tags,
    };
    d.incidents = [incident, ...d.incidents];
    alert.incidentId = incidentId;
    alert.status = "escalated";
    alert.updatedAt = ts;
    if (endpoint) endpoint.riskScore = Math.min(99, endpoint.riskScore + 4);
    d.progress.escalated += 1;
    record(d, [`alert.escalate:${id}`, "alert.escalate"], "Escalated alert", 25);
    audit(d, "Escalated alert", id, `Created ${incidentId}`, "incident");
    notify(d, "incident", "New incident created", `${incidentId} · ${alert.title}`, `/incidents/${incidentId}`);
    pushToast(d, "Incident created", `${incidentId} links this alert. Open the workbench to investigate.`, "success", `/incidents/${incidentId}`);
  });
  return incidentId;
}

/* -------------------------------------------------------------------------- */
/*  Incident actions                                                          */
/* -------------------------------------------------------------------------- */

export function recordIncidentGraphReview(id: string) {
  update((d) => {
    record(d, [`incident.graph:${id}`, "incident.graph"], "Reviewed attack graph", 3, { meta: id });
    d.inspectedIncidentId = id;
  });
}

export function addIncidentNote(id: string, body: string, handover = false) {
  update((d) => {
    const incident = findIncident(d, id);
    if (!incident || !body.trim()) return;
    incident.notes = [note(d, body.trim(), handover), ...incident.notes];
    incident.updatedAt = simNow(d);
    record(d, [`incident.note:${id}`, "incident.note"], "Incident note added", 12);
    audit(d, "Added incident note", id, body.slice(0, 120), "incident");
    pushToast(d, "Note saved", `Attached to ${id}.`, "success");
  });
}

export function toggleIncidentTask(incidentId: string, taskId: string) {
  update((d) => {
    const incident = findIncident(d, incidentId);
    if (!incident) return;
    const task = incident.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.done = !task.done;
    incident.updatedAt = simNow(d);
    if (task.done) {
      record(d, [`incident.task:${incidentId}`, "incident.task"], "Incident task completed", 8);
      audit(d, "Completed incident task", incidentId, task.title, "incident");
    }
  });
}

export function closeIncident(
  id: string,
  payload: { classification: Disposition; rootCause: string; lessons: string },
) {
  update((d) => {
    const incident = findIncident(d, id);
    if (!incident || incident.status === "closed") return;
    incident.status = "closed";
    incident.classification = payload.classification;
    incident.rootCause = payload.rootCause;
    incident.lessons = payload.lessons;
    incident.closedAt = simNow(d);
    incident.updatedAt = simNow(d);
    incident.containmentStatus = incident.containmentStatus === "none" ? "complete" : incident.containmentStatus;
    incident.notes = [
      note(d, `Incident closed as ${payload.classification}. Root cause: ${payload.rootCause}. Lessons: ${payload.lessons}`),
      ...incident.notes,
    ];
    d.progress.closedIncidents += 1;
    d.progress.xp += 80;
    d.progress.level = levelFor(d.progress.xp);
    record(d, [`incident.close:${id}`, "incident.close"], "Closed incident", 0, { meta: payload.classification });
    audit(d, "Closed incident", id, payload.rootCause, "incident");
    notify(d, "incident", "Incident closed", `${id} · ${payload.classification}`, `/incidents/${id}`);
    pushToast(d, "Incident closed", `${id} closed as ${payload.classification}. +80 XP.`, "success", `/incidents/${id}`);
  });
}

export function setIncidentStatus(id: string, status: Incident["status"]) {
  update((d) => {
    const incident = findIncident(d, id);
    if (!incident) return;
    incident.status = status;
    incident.updatedAt = simNow(d);
    audit(d, "Incident status changed", id, status, "incident");
  });
}

export function assignIncident(id: string, assignee: string) {
  update((d) => {
    const incident = findIncident(d, id);
    if (!incident) return;
    incident.assignee = assignee;
    incident.updatedAt = simNow(d);
    audit(d, "Assigned incident", id, assignee, "incident");
  });
}

/* -------------------------------------------------------------------------- */
/*  Response actions                                                          */
/* -------------------------------------------------------------------------- */

function nextActionId(d: SocState): string {
  return `ACT-${1000 + d.responseActions.length + 1}`;
}

function hasRunning(d: SocState, type: ActionType, targetId: string): boolean {
  return d.responseActions.some((a) => a.type === type && a.targetId === targetId && (a.status === "running" || a.status === "pending"));
}

function createAction(
  d: SocState,
  input: {
    type: ActionType;
    targetType: ResponseAction["targetType"];
    targetId: string;
    targetLabel: string;
    details: string;
    reversible: boolean;
    blastRadius: string;
    incidentId?: string;
    alertId?: string;
    scoreDelta?: number;
  },
): ResponseAction {
  const action: ResponseAction = {
    id: nextActionId(d),
    type: input.type,
    targetType: input.targetType,
    targetId: input.targetId,
    targetLabel: input.targetLabel,
    status: "running",
    requestedBy: d.profile?.name ?? "Analyst",
    requestedAt: simNow(d),
    incidentId: input.incidentId,
    alertId: input.alertId,
    details: input.details,
    reversible: input.reversible,
    blastRadius: input.blastRadius,
    scoreDelta: input.scoreDelta,
  };
  d.responseActions = [action, ...d.responseActions];
  if (input.incidentId) {
    const incident = findIncident(d, input.incidentId);
    if (incident && !incident.responseActionIds.includes(action.id)) incident.responseActionIds.push(action.id);
  }
  return action;
}

function completeAction(actionId: string, apply: (d: SocState, action: ResponseAction) => void, delay = 1100) {
  setTimeout(() => {
    update((d) => {
      const action = d.responseActions.find((a) => a.id === actionId);
      if (!action || action.status !== "running") return;
      action.status = "completed";
      action.completedAt = simNow(d);
      apply(d, action);
      audit(d, "Response action completed", action.targetLabel, `${action.type} · ${action.details}`, "response");
    });
  }, delay);
}

export function isolateEndpoint(id: string, context?: { incidentId?: string; alertId?: string }) {
  const endpoint = state.endpoints.find((e) => e.id === id);
  if (!endpoint) return;
  if (endpoint.status === "isolated") {
    toast("Already isolated", `${endpoint.hostname} is already network-isolated.`, "info");
    return;
  }
  const threat =
    state.alerts.some((a) => a.endpointId === id && a.isTruePositive && a.status !== "closed" && (a.severity === "high" || a.severity === "critical")) ||
    state.incidents.some((i) => i.endpointIds.includes(id) && i.status !== "closed");
  const correct = threat;
  const actionId = (() => {
    let idOut = "";
    update((d) => {
      if (hasRunning(d, "isolate", id)) {
        pushToast(d, "Isolation in progress", "Wait for the current action to complete.", "info");
        return;
      }
      const action = createAction(d, {
        type: "isolate",
        targetType: "endpoint",
        targetId: id,
        targetLabel: endpoint.hostname,
        details: "Network isolation (management channel preserved)",
        reversible: true,
        blastRadius: `${endpoint.hostname} loses user network access. Criticality: ${endpoint.criticality}.`,
        incidentId: context?.incidentId,
        alertId: context?.alertId,
        scoreDelta: correct ? 40 : -30,
      });
      idOut = action.id;
      audit(d, "Isolation requested", endpoint.hostname, "Awaiting agent acknowledgement", "response");
      pushToast(d, "Isolation requested", `${endpoint.hostname} is being isolated.`, "info");
    });
    return idOut;
  })();
  if (!actionId) return;
  completeAction(actionId, (d, action) => {
    const ep = d.endpoints.find((e) => e.id === id);
    if (ep) ep.status = "isolated";
    d.progress.contained += correct ? 1 : 0;
    d.progress.wrongContainments += correct ? 0 : 1;
    const incident = findIncident(d, action.incidentId);
    if (incident) {
      incident.containmentStatus = incident.containmentStatus === "none" ? "partial" : incident.containmentStatus;
      incident.updatedAt = simNow(d);
    }
    record(d, [`endpoint.isolate:${id}`, "endpoint.isolate"], "Endpoint isolated", correct ? 40 : -30, { meta: endpoint.hostname });
    if (d.profile) {
      notify(d, "action", "Endpoint isolated", `${endpoint.hostname} network access removed.`, `/endpoints/${id}`);
    }
    pushToast(
      d,
      correct ? "Endpoint isolated" : "Isolation review",
      correct
        ? `${endpoint.hostname} is contained. +40 XP.`
        : `${endpoint.hostname} had no active malicious evidence. −30 XP and a business-impact note were recorded.`,
      correct ? "success" : "warning",
      `/endpoints/${id}`,
    );
  });
}

export function releaseEndpoint(id: string) {
  const endpoint = state.endpoints.find((e) => e.id === id);
  if (!endpoint) return;
  let actionId = "";
  update((d) => {
    if (endpoint.status !== "isolated") {
      pushToast(d, "Nothing to release", `${endpoint.hostname} is not isolated.`, "info");
      return;
    }
    actionId = createAction(d, {
      type: "release",
      targetType: "endpoint",
      targetId: id,
      targetLabel: endpoint.hostname,
      details: "Release network isolation",
      reversible: false,
      blastRadius: `${endpoint.hostname} regains network access.`,
    }).id;
    pushToast(d, "Release requested", `${endpoint.hostname} is being returned to the network.`, "info");
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    const ep = d.endpoints.find((e) => e.id === id);
    if (ep) ep.status = "online";
    record(d, [`endpoint.release:${id}`, "endpoint.release"], "Endpoint released", 5, { meta: endpoint.hostname });
    pushToast(d, "Endpoint released", `${endpoint.hostname} is online.`, "success", `/endpoints/${id}`);
  });
}

export function killProcess(processId: string) {
  const endpointId = endpointIdFromProcess(processId);
  const endpoint = endpointId ? state.endpoints.find((e) => e.id === endpointId) : undefined;
  if (!endpoint) return;
  const process = getEndpointDeep(endpoint).processes.find((p) => p.id === processId);
  if (!process) return;
  const correct = process.malicious;
  let actionId = "";
  update((d) => {
    if (hasRunning(d, "kill-process", processId)) {
      pushToast(d, "Action in progress", "The process termination is already running.", "info");
      return;
    }
    if (d.processStates[processId] === "terminated") {
      pushToast(d, "Already terminated", `${process.name} is no longer running.`, "info");
      return;
    }
    actionId = createAction(d, {
      type: "kill-process",
      targetType: "process",
      targetId: processId,
      targetLabel: `${process.name} (${processId})`,
      details: `Terminate PID ${process.pid} and its children`,
      reversible: false,
      blastRadius: `Process ${process.name} on ${endpoint.hostname} will be terminated.`,
      incidentId: process.incidentId,
      scoreDelta: correct ? 30 : -20,
    }).id;
    pushToast(d, "Termination requested", `${process.name} is being terminated.`, "info");
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    d.processStates[processId] = "terminated";
    record(d, [`process.kill:${processId}`, "process.kill"], "Process terminated", correct ? 30 : -20, { meta: process.name });
    pushToast(
      d,
      correct ? "Process terminated" : "Termination review",
      correct ? `${process.name} terminated. +30 XP.` : `${process.name} did not show malicious behavior. −20 XP.`,
      correct ? "success" : "warning",
      `/endpoints/${endpoint.id}`,
    );
  });
}

export function quarantineFile(hash: string, endpointId?: string, fileName?: string) {
  const known =
    hash === CRAFTED_IOC_VALUES.stage2Hash ||
    hash === CRAFTED_IOC_VALUES.macHash ||
    hash === CRAFTED_IOC_VALUES.ransomHash ||
    hash === CRAFTED_IOC_VALUES.webShellHash ||
    state.intel.some((i) => i.value === hash && i.verdict === "malicious") ||
    state.alerts.some((a) => a.fileHash === hash && a.isTruePositive);
  const correct = known;
  let actionId = "";
  update((d) => {
    if (hasRunning(d, "quarantine-file", hash)) return;
    actionId = createAction(d, {
      type: "quarantine-file",
      targetType: "file",
      targetId: hash,
      targetLabel: fileName ?? hash.slice(0, 16),
      details: "Encrypt and move the file to the quarantine vault",
      reversible: true,
      blastRadius: "The file is removed from its original path and can be restored.",
      scoreDelta: correct ? 25 : -10,
    }).id;
    pushToast(d, "Quarantine requested", "The file is being encrypted and moved.", "info");
  });
  if (!actionId) return;
  completeAction(actionId, (d, action) => {
    if (endpointId) {
      const ep = d.endpoints.find((e) => e.id === endpointId);
      if (ep) ep.quarantinedFiles += 1;
    }
    record(d, [`file.quarantine:${hash}`, "file.quarantine"], "File quarantined", correct ? 25 : -10, { meta: action.targetLabel });
    audit(d, "File quarantined", action.targetLabel, hash, "response");
    pushToast(d, "File quarantined", correct ? "Known malicious file secured. +25 XP." : "File quarantined. No malicious evidence was found; review whether this was necessary.", correct ? "success" : "warning");
  });
}

export function blockIndicator(type: "hash" | "ip" | "domain", value: string, label?: string) {
  const intel = state.intel.find((i) => i.value === value);
  const craftedKnown =
    value === CRAFTED_IOC_VALUES.c2Ip ||
    value === CRAFTED_IOC_VALUES.c2Domain ||
    value === CRAFTED_IOC_VALUES.stage2Hash ||
    value === CRAFTED_IOC_VALUES.macHash ||
    value === CRAFTED_IOC_VALUES.ransomHash ||
    value === CRAFTED_IOC_VALUES.webShellHash;
  const alertKnown = state.alerts.some(
    (a) => a.isTruePositive && (a.fileHash === value || a.domain === value || a.remoteIp === value),
  );
  const correct = craftedKnown || alertKnown || (intel ? intel.verdict === "malicious" : false);
  const typeMap: Record<string, ActionType> = { hash: "block-hash", ip: "block-ip", domain: "block-domain" };
  let actionId = "";
  update((d) => {
    if (hasRunning(d, typeMap[type], value)) return;
    actionId = createAction(d, {
      type: typeMap[type],
      targetType: type,
      targetId: value,
      targetLabel: label ?? value,
      details: `Block ${type} at EDR, firewall, and DNS`,
      reversible: true,
      blastRadius: `All endpoints will block this ${type}.`,
      scoreDelta: correct ? 15 : -15,
    }).id;
    const ioc = d.intel.find((i) => i.value === value);
    if (ioc) ioc.status = "blocked";
    pushToast(d, "Block requested", `${value} is being pushed to enforcement points.`, "info");
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    record(d, [`${type}.block:${value}`, `${type}.block`], `Blocked ${type}`, correct ? 15 : -15, { meta: value });
    if (intel) {
      const ioc = d.intel.find((i) => i.id === intel.id);
      if (ioc) {
        ioc.status = "blocked";
        record(d, [`intel.block:${ioc.id}`, "intel.block"], "IOC blocked", 10, { meta: ioc.value });
      }
    }
    audit(d, "Blocked indicator", value, `${type} block pushed`, "response");
    pushToast(d, correct ? "Indicator blocked" : "Block review", correct ? `${value} blocked across enforcement points.` : `${value} is not confirmed malicious. Review the block.`, correct ? "success" : "warning");
  });
}

export function blockIoc(iocId: string) {
  const ioc = state.intel.find((i) => i.id === iocId);
  if (!ioc) return;
  if (ioc.type === "hash" || ioc.type === "ip" || ioc.type === "domain") {
    blockIndicator(ioc.type, ioc.value, ioc.id);
  } else {
    update((d) => {
      const target = d.intel.find((i) => i.id === iocId);
      if (target) target.status = "blocked";
      record(d, [`intel.block:${iocId}`, "intel.block"], "IOC blocked", 10, { meta: ioc.value });
      pushToast(d, "Indicator blocked", `${ioc.value} added to the blocklist.`, "success");
    });
  }
}

export function collectForensics(endpointId: string, incidentId?: string) {
  const endpoint = state.endpoints.find((e) => e.id === endpointId);
  if (!endpoint) return;
  let actionId = "";
  update((d) => {
    actionId = createAction(d, {
      type: "collect-forensics",
      targetType: "endpoint",
      targetId: endpointId,
      targetLabel: endpoint.hostname,
      details: "Collect memory, autoruns, prefetch, and recent file metadata",
      reversible: false,
      blastRadius: "Read-only collection. No user impact.",
      incidentId,
      scoreDelta: 20,
    }).id;
    pushToast(d, "Forensic collection started", `${endpoint.hostname} package is being assembled.`, "info");
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    const incident = findIncident(d, incidentId);
    if (incident) {
      incident.evidence.push({
        id: uid("EVD"),
        name: `${endpoint.hostname}-triage.zip`,
        kind: "forensic",
        detail: "Memory, autoruns, services, prefetch, and recent files",
        collectedAt: simNow(d),
      });
    }
    record(d, [`endpoint.forensics:${endpointId}`, "endpoint.forensics"], "Forensic package collected", 30, { meta: endpoint.hostname });
    notify(d, "action", "Forensic package ready", `${endpoint.hostname} triage package collected.`, `/endpoints/${endpointId}`);
    pushToast(d, "Forensics collected", `${endpoint.hostname} package is ready in the evidence locker. +30 XP.`, "success");
  }, 1700);
}

export function scanEndpoint(endpointId: string) {
  const endpoint = state.endpoints.find((e) => e.id === endpointId);
  if (!endpoint) return;
  let actionId = "";
  update((d) => {
    actionId = createAction(d, {
      type: "scan-endpoint",
      targetType: "endpoint",
      targetId: endpointId,
      targetLabel: endpoint.hostname,
      details: "On-demand malware scan",
      reversible: false,
      blastRadius: "Read-only scan. Some CPU impact.",
      scoreDelta: 5,
    }).id;
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    record(d, [`endpoint.scan:${endpointId}`, "endpoint.scan"], "Endpoint scan completed", 5);
    pushToast(d, "Scan complete", `${endpoint.hostname}: no additional detections in this simulation.`, "info");
  }, 1500);
}

/* -------------------------------------------------------------------------- */
/*  Identity and email                                                        */
/* -------------------------------------------------------------------------- */

function updateUserRisk(user: User, score: number) {
  user.riskScore = Math.max(0, Math.min(100, score));
}

export function resetUser(userId: string) {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return;
  let actionId = "";
  update((d) => {
    actionId = createAction(d, {
      type: "force-reset",
      targetType: "user",
      targetId: userId,
      targetLabel: user.name,
      details: "Force password reset and revoke refresh tokens",
      reversible: false,
      blastRadius: `${user.name} must set a new password at next sign-in.`,
      scoreDelta: 20,
    }).id;
    pushToast(d, "Password reset requested", `${user.name} will be prompted at next sign-in.`, "info");
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    const target = d.users.find((u) => u.id === userId);
    if (target) {
      updateUserRisk(target, 8);
      target.mfaEnabled = true;
    }
    record(d, [`identity.reset:${userId}`, "identity.reset"], "Credentials reset", 25, { meta: user.name });
    pushToast(d, "Credentials reset", `${user.name}'s password and tokens are invalidated. +25 XP.`, "success");
  });
}

export function revokeSessions(userId: string) {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return;
  let actionId = "";
  update((d) => {
    actionId = createAction(d, {
      type: "revoke-sessions",
      targetType: "user",
      targetId: userId,
      targetLabel: user.name,
      details: "Revoke all active sessions and refresh tokens",
      reversible: false,
      blastRadius: `${user.name} is signed out of all applications.`,
      scoreDelta: 20,
    }).id;
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    const target = d.users.find((u) => u.id === userId);
    if (target) updateUserRisk(target, target.riskScore - 10);
    record(d, [`identity.revoke:${userId}`, "identity.revoke"], "Sessions revoked", 20, { meta: user.name });
    pushToast(d, "Sessions revoked", `${user.name} must re-authenticate everywhere. +20 XP.`, "success");
  });
}

export function disableUser(userId: string) {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return;
  let actionId = "";
  update((d) => {
    actionId = createAction(d, {
      type: "disable-user",
      targetType: "user",
      targetId: userId,
      targetLabel: user.name,
      details: "Disable identity and revoke sessions",
      reversible: true,
      blastRadius: `${user.name} loses all access until re-enabled.`,
      scoreDelta: 25,
    }).id;
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    const target = d.users.find((u) => u.id === userId);
    if (target) {
      target.status = "disabled";
      updateUserRisk(target, 0);
    }
    record(d, [`identity.disable:${userId}`, "identity.disable"], "Identity disabled", 25, { meta: user.name });
    pushToast(d, "Account disabled", `${user.name} is locked out. +25 XP.`, "success");
  });
}

export function purgeEmail(emailId: string) {
  const email = state.emails.find((e) => e.id === emailId);
  if (!email) return;
  let actionId = "";
  update((d) => {
    actionId = createAction(d, {
      type: "purge-email",
      targetType: "email",
      targetId: emailId,
      targetLabel: email.subject,
      details: `Purge message from ${email.recipients.length} mailbox(es)`,
      reversible: false,
      blastRadius: "The message is removed from all recipient mailboxes.",
      scoreDelta: 20,
    }).id;
  });
  if (!actionId) return;
  completeAction(actionId, (d) => {
    const target = d.emails.find((e) => e.id === emailId);
    if (target) target.action = "purged";
    record(d, [`email.purge:${emailId}`, "email.purge"], "Email purged", 20, { meta: email.subject });
    pushToast(d, "Message purged", "The message was removed from recipient mailboxes. +20 XP.", "success");
  });
}

export function blockEmailSender(emailId: string) {
  const email = state.emails.find((e) => e.id === emailId);
  if (!email) return;
  update((d) => {
    const target = d.emails.find((e) => e.id === emailId);
    if (target) target.action = "blocked";
    record(d, [`email.block-sender:${emailId}`, "email.block-sender"], "Sender blocked", 15, { meta: email.sender });
    audit(d, "Blocked sender", email.sender, `From message ${emailId}`, "email");
    pushToast(d, "Sender blocked", `${email.sender} is blocked at the gateway.`, "success");
  });
}

/* -------------------------------------------------------------------------- */
/*  Vulnerability actions                                                     */
/* -------------------------------------------------------------------------- */

export function createVulnTicket(vulnId: string) {
  update((d) => {
    const vuln = d.vulnerabilities.find((v) => v.id === vulnId);
    if (!vuln) return;
    vuln.ticket = `SEC-${5000 + Math.floor(Math.random() * 900)}`;
    record(d, [`vuln.ticket:${vulnId}`, "vuln.ticket"], "Remediation ticket created", 10, { meta: vulnId });
    audit(d, "Created vulnerability ticket", vulnId, vuln.ticket, "vulnerability");
    pushToast(d, "Ticket created", `${vuln.ticket} opened for ${vulnId}.`, "success", "/vulnerabilities");
  });
}

export function patchVulnerability(vulnId: string) {
  update((d) => {
    const vuln = d.vulnerabilities.find((v) => v.id === vulnId);
    if (!vuln) return;
    vuln.status = "patched";
    record(d, [`vuln.patch:${vulnId}`, "vuln.patch"], "Vulnerability patched", 10, { meta: vulnId });
    audit(d, "Marked vulnerability patched", vulnId, vuln.title, "vulnerability");
    pushToast(d, "Marked patched", `${vulnId} is now recorded as patched in the simulation.`, "success", "/vulnerabilities");
  });
}

export function acceptVulnRisk(vulnId: string) {
  update((d) => {
    const vuln = d.vulnerabilities.find((v) => v.id === vulnId);
    if (!vuln) return;
    vuln.status = "accepted";
    record(d, [`vuln.accept:${vulnId}`, "vuln.accept"], "Risk accepted", 5, { meta: vulnId });
    pushToast(d, "Risk accepted", `${vulnId} marked accepted. Document the rationale in the ticket.`, "info");
  });
}

/* -------------------------------------------------------------------------- */
/*  Hunting, detections, intel                                                */
/* -------------------------------------------------------------------------- */

export function recordCoverageReview() {
  update((d) => {
    record(d, ["detection.coverage"], "ATT&CK coverage reviewed", 5);
  });
}

export function recordHuntRun(query: string, matches = 0) {
  update((d) => {
    d.progress.hunts += 1;
    d.recentQueries = [
      { id: uid("RQ"), query, timestamp: simNow(d), matches },
      ...d.recentQueries.filter((entry) => entry.query !== query),
    ].slice(0, 12);
    d.savedHunts = d.savedHunts.map((hunt) =>
      hunt.query === query
        ? { ...hunt, lastRun: simNow(d), resultCount: matches, runCount: (hunt.runCount ?? 0) + 1, updatedAt: simNow(d) }
        : hunt,
    );
    record(d, ["hunt.run"], "Hunt executed", 5, { meta: `${matches} matches` });
  });
}

export function saveHunt(name: string, query: string, resultCount = 0): string | null {
  let id: string | null = null;
  update((d) => {
    if (!name.trim() || !query.trim()) {
      pushToast(d, "Cannot save hunt", "Give the hunt a name and query.", "warning");
      return;
    }
    const existing = d.savedHunts.find((hunt) => hunt.name.toLowerCase() === name.trim().toLowerCase());
    if (existing) {
      existing.query = query;
      existing.resultCount = resultCount;
      existing.updatedAt = simNow(d);
      existing.lastRun = simNow(d);
      existing.runCount = (existing.runCount ?? 0) + 1;
      id = existing.id;
      record(d, ["hunt.save"], "Hunt updated", 10, { meta: name });
      audit(d, "Updated hunt", existing.id, name, "hunt");
      pushToast(d, "Hunt updated", `"${name}" now uses the current query.`, "success", "/hunt");
      return;
    }
    id = `HUNT-${String(d.savedHunts.length + 1).padStart(3, "0")}`;
    d.savedHunts = [
      { id, name: name.trim(), query, createdAt: simNow(d), updatedAt: simNow(d), lastRun: simNow(d), resultCount, runCount: 1, tags: [] },
      ...d.savedHunts,
    ];
    record(d, ["hunt.save"], "Hunt saved", 10, { meta: name });
    audit(d, "Saved hunt", id, name, "hunt");
    pushToast(d, "Hunt saved", `"${name}" is available in Saved Hunts.`, "success", "/hunt");
  });
  return id;
}

export function deleteSavedHunt(id: string) {
  update((d) => {
    const hunt = d.savedHunts.find((entry) => entry.id === id);
    if (!hunt) return;
    d.savedHunts = d.savedHunts.filter((entry) => entry.id !== id);
    audit(d, "Deleted saved hunt", id, hunt.name, "hunt");
    pushToast(d, "Saved hunt deleted", `"${hunt.name}" was removed.`, "info");
  });
}

export interface NewRuleInput {
  name: string;
  description: string;
  severity: DetectionRule["severity"];
  source: DetectionRule["source"];
  query: string;
  mitre: string[];
  schedule: string;
}

export function createRule(input: NewRuleInput): string | null {
  let id: string | null = null;
  update((d) => {
    const numeric = d.detections.map((r) => Number(r.id.replace("DET-", ""))).filter(Number.isFinite);
    id = `DET-${String(Math.max(0, ...numeric) + 1).padStart(3, "0")}`;
    d.detections = [
      {
        id,
        name: input.name,
        description: input.description,
        severity: input.severity,
        source: input.source,
        enabled: true,
        query: input.query,
        schedule: input.schedule,
        mitre: input.mitre,
        tags: ["custom"],
        author: d.profile?.name ?? "Analyst",
        createdAt: simNow(d),
        updatedAt: simNow(d),
        hits: 0,
        falsePositiveRate: 0,
        fidelity: "medium",
        type: "scheduled",
        runbook: "Review the matched events, validate the entity, and decide whether to escalate.",
      },
      ...d.detections,
    ];
    d.progress.rulesCreated += 1;
    record(d, ["rule.create"], "Detection rule created", 25, { meta: input.name });
    audit(d, "Created detection rule", id, input.name, "detection");
    notify(d, "system", "Detection rule created", `${id} · ${input.name}`, "/detections");
    pushToast(d, "Rule created", `${id} is enabled and will run on the configured schedule.`, "success", "/detections");
  });
  return id;
}

export function toggleRule(id: string) {
  update((d) => {
    const rule = d.detections.find((r) => r.id === id);
    if (!rule) return;
    rule.enabled = !rule.enabled;
    rule.updatedAt = simNow(d);
    audit(d, rule.enabled ? "Enabled rule" : "Disabled rule", id, rule.name, "detection");
  });
}

export function recordRuleTest(id: string, matches: number) {
  update((d) => {
    const rule = d.detections.find((r) => r.id === id);
    if (rule) {
      rule.lastHit = matches > 0 ? simNow(d) : rule.lastHit;
      rule.testedAt = simNow(d);
      rule.testMatches = matches;
    }
    record(d, [`rule.test:${id}`, "rule.test"], "Detection rule tested", 5, { meta: `${matches} matches` });
  });
}

export function updateRule(id: string, input: NewRuleInput) {
  update((d) => {
    const rule = d.detections.find((r) => r.id === id);
    if (!rule) return;
    rule.name = input.name;
    rule.description = input.description;
    rule.severity = input.severity;
    rule.source = input.source;
    rule.query = input.query;
    rule.schedule = input.schedule;
    rule.mitre = input.mitre;
    rule.updatedAt = simNow(d);
    record(d, [`rule.update:${id}`, "rule.update"], "Detection rule updated", 15, { meta: rule.name });
    audit(d, "Updated detection rule", id, rule.name, "detection");
    pushToast(d, "Rule updated", `${id} saved with the new logic.`, "success", "/detections");
  });
}

export function duplicateRule(id: string) {
  update((d) => {
    const rule = d.detections.find((r) => r.id === id);
    if (!rule) return;
    const numeric = d.detections.map((r) => Number(r.id.replace("DET-", ""))).filter(Number.isFinite);
    const newId = `DET-${String(Math.max(0, ...numeric) + 1).padStart(3, "0")}`;
    d.detections = [
      {
        ...structuredClone(rule),
        id: newId,
        name: `${rule.name} (copy)`,
        enabled: false,
        hits: 0,
        falsePositiveRate: 0,
        createdAt: simNow(d),
        updatedAt: simNow(d),
        testedAt: undefined,
        testMatches: undefined,
        lastHit: undefined,
        tags: Array.from(new Set([...rule.tags, "copy"])),
      },
      ...d.detections,
    ];
    record(d, ["rule.duplicate"], "Detection rule duplicated", 10, { meta: newId });
    audit(d, "Duplicated detection rule", newId, rule.name, "detection");
    pushToast(d, "Rule duplicated", `${newId} created disabled. Tune it before enabling.`, "success", "/detections");
  });
}

export function deleteRule(id: string) {
  update((d) => {
    const rule = d.detections.find((r) => r.id === id);
    if (!rule) return;
    if (!rule.tags.includes("custom") && !rule.tags.includes("copy")) {
      pushToast(d, "Protected rule", "Built-in rules cannot be deleted. Duplicate and tune instead.", "warning");
      return;
    }
    d.detections = d.detections.filter((r) => r.id !== id);
    audit(d, "Deleted detection rule", id, rule.name, "detection");
    pushToast(d, "Rule deleted", `${id} removed from the detection library.`, "info");
  });
}

export function triggerRuleAlert(id: string): string | null {
  let alertId: string | null = null;
  update((d) => {
    const rule = d.detections.find((r) => r.id === id);
    if (!rule) return;
    const result = runQuery(d.events, rule.query, 1);
    const event = result.events[0];
    if (!event) {
      pushToast(d, "No match in the current lake", "Broaden the rule time window or query before emitting an alert.", "warning", "/detections");
      return;
    }
    const endpoint = event.endpointId ? d.endpoints.find((e) => e.id === event.endpointId) : undefined;
    const timestamp = simNow(d);
    const slaMinutes = rule.severity === "critical" ? 120 : rule.severity === "high" ? 240 : rule.severity === "medium" ? 720 : 1440;
    alertId = `ALT-${4000 + d.alerts.length}`;
    const truePositive = rule.fidelity === "high" || rule.severity === "critical" || rule.severity === "high";
    const alert: Alert = {
      id: alertId,
      title: `Rule test: ${rule.name}`,
      description: `Rule ${rule.id} emitted an alert from a matching event. ${event.message}`,
      ruleId: rule.id,
      ruleName: rule.name,
      severity: rule.severity,
      confidence: rule.fidelity === "high" ? 88 : rule.fidelity === "medium" ? 66 : 44,
      source: rule.source,
      status: "new",
      timestamp,
      updatedAt: timestamp,
      endpointId: event.endpointId,
      endpointHostname: endpoint?.hostname ?? event.hostname,
      userId: event.userId,
      userName: event.userName,
      processId: event.processId,
      processName: event.processName,
      commandLine: event.commandLine,
      fileHash: event.hash,
      remoteIp: event.dstIp ?? event.ip,
      domain: event.domain,
      mitre: rule.mitre,
      tags: [...rule.tags, "rule-test"],
      slaMinutes,
      slaDue: addMinutes(timestamp, slaMinutes),
      isTruePositive: truePositive,
      idealDisposition: truePositive ? "malicious" : "suspicious",
      recommendation: rule.runbook,
      detectionLogic: `Rule ${rule.id} tested against the event lake. Query: ${rule.query}`,
      triggerEventId: event.id,
      notes: [],
      evidence: [],
      relatedAlertIds: [],
      logCount: result.total,
    };
    d.alerts = [alert, ...d.alerts];
    d.detections = d.detections.map((entry) =>
      entry.id === rule.id ? { ...entry, hits: entry.hits + 1, lastHit: timestamp, updatedAt: timestamp } : entry,
    );
    record(d, [`rule.trigger:${id}`, "rule.trigger"], "Detection emitted an alert", 10, { meta: rule.name });
    audit(d, "Emitted rule test alert", alertId, rule.name, "detection");
    notify(d, "alert", "Detection emitted an alert", `${alertId} · ${rule.name}`, "/alerts");
    pushToast(d, "Alert emitted", `${alertId} created from ${rule.id}. Open the alert queue to triage it.`, "success", "/alerts");
  });
  return alertId;
}

export function addIntelIoc(input: { type: IntelIOC["type"]; value: string; verdict: IntelIOC["verdict"]; description: string }) {
  update((d) => {
    const id = `IOC-${String(d.intel.length + 1).padStart(3, "0")}`;
    d.intel = [
      {
        id,
        type: input.type,
        value: input.value,
        verdict: input.verdict,
        confidence: input.verdict === "malicious" ? 80 : 50,
        source: "Analyst submission",
        firstSeen: simNow(d),
        lastSeen: simNow(d),
        tags: ["analyst-submitted"],
        description: input.description,
        maliciousVotes: 0,
        totalEngines: 0,
        whois: "Pending enrichment",
        passiveDns: [],
        relatedIocIds: [],
        relatedAlertIds: [],
        status: "active",
        ttl: "90 days",
      },
      ...d.intel,
    ];
    record(d, ["intel.add"], "IOC submitted", 10, { meta: input.value });
    pushToast(d, "IOC added", `${input.value} added to the intelligence database.`, "success", "/intel");
  });
}

/* -------------------------------------------------------------------------- */
/*  Playbooks                                                                 */
/* -------------------------------------------------------------------------- */

function findRun(d: SocState, runId: string): { pb: SocState["playbooks"][number]; run: PlaybookRun } | null {
  for (const pb of d.playbooks) {
    const run = pb.runs.find((r) => r.id === runId);
    if (run) return { pb, run };
  }
  return null;
}

export function runPlaybook(playbookId: string, targetType: PlaybookRun["targetType"], targetId: string): string | null {
  let runId: string | null = null;
  update((d) => {
    const pb = d.playbooks.find((p) => p.id === playbookId);
    if (!pb) return;
    if (pb.runs.some((r) => r.status === "running" && r.targetId === targetId)) {
      pushToast(d, "Playbook already running", "Wait for the current execution against this target to finish.", "warning");
      return;
    }
    runId = `RUN-${Date.now().toString(36)}`;
    const steps: PlaybookStepRun[] = pb.steps.map((s) => ({ stepId: s.id, status: "pending", output: "Queued" }));
    const run: PlaybookRun = {
      id: runId,
      playbookId,
      triggeredBy: d.profile?.name ?? "Analyst",
      startedAt: simNow(d),
      status: "running",
      targetType,
      targetId,
      steps,
    };
    pb.runs = [run, ...pb.runs];
    d.progress.playbooksRun += 1;
    if (targetType === "incident") {
      const incident = findIncident(d, targetId);
      if (incident && !incident.playbookRunIds.includes(run.id)) incident.playbookRunIds.push(run.id);
    }
    record(d, [`playbook.run:${playbookId}`, "playbook.run"], "Playbook executed", 15, { meta: pb.name });
    audit(d, "Started playbook", playbookId, `${pb.name} → ${targetId}`, "response");
    notify(d, "action", "Playbook started", `${pb.name} against ${targetId}`, "/playbooks");
    pushToast(d, "Playbook started", `${pb.name} is running against ${targetId}.`, "success", `/playbooks/${playbookId}`);
  });
  if (runId) setTimeout(() => advanceRun(runId!), 600);
  return runId;
}

function advanceRun(runId: string) {
  let shouldContinue = false;
  update((d) => {
    const found = findRun(d, runId);
    if (!found) return;
    const { pb, run } = found;
    if (run.status !== "running") return;

    const runningIndex = run.steps.findIndex((s) => s.status === "running");
    if (runningIndex >= 0) {
      run.steps[runningIndex].status = "completed";
      run.steps[runningIndex].completedAt = simNow(d);
      run.steps[runningIndex].output = `${pb.steps[runningIndex].integration ?? "Aegis XDR"}: step completed.`;
      shouldContinue = true;
      return;
    }

    const nextIndex = run.steps.findIndex((s) => s.status === "pending");
    if (nextIndex === -1) {
      run.status = "completed";
      run.completedAt = simNow(d);
      run.durationSeconds = Math.max(1, pb.steps.reduce((sum, s) => sum + s.estimatedSeconds, 0));
      const incident = findIncident(d, run.targetId);
      if (incident) {
        incident.updatedAt = simNow(d);
        incident.notes = [note(d, `Playbook ${pb.name} completed (${run.id}). ${pb.steps.length} steps executed.`), ...incident.notes];
      }
      notify(d, "action", "Playbook completed", `${pb.name} → ${run.targetId}`, `/playbooks/${pb.id}`);
      pushToast(d, "Playbook completed", `${pb.name} finished. Review the step output in the execution log.`, "success", `/playbooks/${pb.id}`);
      return;
    }

    const step = pb.steps[nextIndex];
    if (step.requiresApproval) {
      run.steps[nextIndex].status = "waiting-approval";
      run.steps[nextIndex].output = "Awaiting analyst approval.";
      run.status = "waiting-approval";
      notify(d, "action", "Playbook approval required", `${pb.name} · ${step.name}`, `/playbooks/${pb.id}`);
      pushToast(d, "Approval required", `${pb.name} is paused at "${step.name}".`, "warning", `/playbooks/${pb.id}`);
      return;
    }
    run.steps[nextIndex].status = "running";
    run.steps[nextIndex].startedAt = simNow(d);
    run.steps[nextIndex].output = `${step.integration ?? "Aegis XDR"}: executing…`;
    shouldContinue = true;
  });
  if (shouldContinue) setTimeout(() => advanceRun(runId), 750);
}

export interface NewPlaybookInput {
  name: string;
  description: string;
  category: SocState["playbooks"][number]["category"];
  trigger: string;
  steps: Array<{
    name: string;
    description: string;
    type: SocState["playbooks"][number]["steps"][number]["type"];
    integration?: string;
    requiresApproval?: boolean;
  }>;
}

export function createPlaybook(input: NewPlaybookInput): string | null {
  let id: string | null = null;
  update((d) => {
    if (!input.name.trim() || input.steps.length === 0) {
      pushToast(d, "Cannot create playbook", "Add a name and at least one step.", "warning");
      return;
    }
    const numeric = d.playbooks.map((pb) => Number(pb.id.replace("PB-", ""))).filter(Number.isFinite);
    id = `PB-${String(Math.max(0, ...numeric) + 1).padStart(3, "0")}`;
    const steps = input.steps.map((step, index) => ({
      id: `s${index + 1}`,
      order: index + 1,
      name: step.name || `Step ${index + 1}`,
      description: step.description || "Custom step. Review the output before continuing.",
      type: step.type,
      integration: step.integration,
      estimatedSeconds: step.requiresApproval ? 20 : 15,
      requiresApproval: step.requiresApproval || step.type === "approval",
    }));
    const playbook: SocState["playbooks"][number] = {
      id,
      name: input.name.trim(),
      description: input.description || steps.map((step) => step.name).slice(0, 3).join(" → ") + "…",
      category: input.category,
      trigger: input.trigger || "Manual analyst run",
      enabled: true,
      owner: d.profile?.name ?? "SOC Engineering",
      version: "1.0.0",
      integrations: Array.from(new Set(steps.map((step) => step.integration).filter(Boolean))) as string[],
      steps,
      runs: [],
      successRate: 100,
      avgRuntimeSeconds: steps.reduce((sum, step) => sum + step.estimatedSeconds, 0),
      lastRun: undefined,
      isCustom: true,
      createdAt: simNow(d),
    };
    d.playbooks = [playbook, ...d.playbooks];
    record(d, ["playbook.create"], "Playbook created", 25, { meta: playbook.name });
    audit(d, "Created playbook", id, playbook.name, "response");
    notify(d, "action", "Custom playbook created", `${id} · ${playbook.name}`, `/playbooks/${id}`);
    pushToast(d, "Playbook created", `${id} is ready to run against an incident.`, "success", `/playbooks/${id}`);
  });
  return id;
}

export function togglePlaybook(id: string) {
  update((d) => {
    const playbook = d.playbooks.find((pb) => pb.id === id);
    if (!playbook) return;
    playbook.enabled = !playbook.enabled;
    audit(d, playbook.enabled ? "Enabled playbook" : "Paused playbook", id, playbook.name, "response");
  });
}

export function duplicatePlaybook(id: string) {
  update((d) => {
    const playbook = d.playbooks.find((pb) => pb.id === id);
    if (!playbook) return;
    const numeric = d.playbooks.map((pb) => Number(pb.id.replace("PB-", ""))).filter(Number.isFinite);
    const newId = `PB-${String(Math.max(0, ...numeric) + 1).padStart(3, "0")}`;
    d.playbooks = [
      { ...structuredClone(playbook), id: newId, name: `${playbook.name} (copy)`, enabled: false, runs: [], successRate: 100, lastRun: undefined, isCustom: true, createdAt: simNow(d) },
      ...d.playbooks,
    ];
    record(d, ["playbook.duplicate"], "Playbook duplicated", 10, { meta: newId });
    toast("Playbook duplicated", `${newId} created paused for review.`, "success", "/playbooks");
  });
}

export function deletePlaybook(id: string) {
  update((d) => {
    const playbook = d.playbooks.find((pb) => pb.id === id);
    if (!playbook) return;
    if (!playbook.isCustom) {
      pushToast(d, "Protected playbook", "Built-in playbooks cannot be deleted. Duplicate and customize instead.", "warning");
      return;
    }
    d.playbooks = d.playbooks.filter((pb) => pb.id !== id);
    audit(d, "Deleted playbook", id, playbook.name, "response");
    pushToast(d, "Playbook deleted", `${id} removed.`, "info");
  });
}

export function cancelPlaybookRun(runId: string) {
  update((d) => {
    const found = findRun(d, runId);
    if (!found) return;
    const { pb, run } = found;
    if (run.status === "completed" || run.status === "cancelled") return;
    run.status = "cancelled";
    run.completedAt = simNow(d);
    for (const step of run.steps) {
      if (step.status === "running" || step.status === "waiting-approval" || step.status === "pending") {
        step.status = "skipped";
        step.output = "Run cancelled by analyst.";
      }
    }
    audit(d, "Cancelled playbook run", runId, pb.name, "response");
    pushToast(d, "Playbook cancelled", `${runId} stopped before completion.`, "warning", `/playbooks/${pb.id}`);
  });
}

export function retryPlaybookRun(runId: string) {
  let retried = false;
  update((d) => {
    const found = findRun(d, runId);
    if (!found) return;
    const { pb, run } = found;
    if (run.status !== "failed" && run.status !== "cancelled") return;
    run.status = "running";
    run.startedAt = simNow(d);
    run.completedAt = undefined;
    run.durationSeconds = undefined;
    run.steps = run.steps.map((step) => ({ ...step, status: "pending", output: "Queued", startedAt: undefined, completedAt: undefined }));
    audit(d, "Retried playbook run", runId, pb.name, "response");
    pushToast(d, "Playbook retrying", `${runId} restarted from step 1.`, "info", `/playbooks/${pb.id}`);
    retried = true;
  });
  if (retried) setTimeout(() => advanceRun(runId), 600);
}

export function approvePlaybookStep(runId: string, stepId: string) {
  let continueRun = false;
  update((d) => {
    const found = findRun(d, runId);
    if (!found) return;
    const { run } = found;
    const step = run.steps.find((s) => s.stepId === stepId);
    if (!step) return;
    step.status = "completed";
    step.output = "Approved by analyst.";
    step.completedAt = simNow(d);
    run.status = "running";
    record(d, [`playbook.approve:${found.pb.id}`, "playbook.approve"], "Approved playbook step", 5, { meta: stepId });
    audit(d, "Approved playbook step", found.pb.id, stepId, "response");
    pushToast(d, "Step approved", "The playbook will continue.", "success");
    continueRun = true;
  });
  if (continueRun) setTimeout(() => advanceRun(runId), 500);
}

/* -------------------------------------------------------------------------- */
/*  Academy                                                                   */
/* -------------------------------------------------------------------------- */

export function recordManualObjective(day: number, objectiveId: string) {
  update((d) => {
    if (d.progress.objectives[objectiveId]) return;
    const plan = ACADEMY_DAYS.find((x) => x.day === day);
    const objective = plan?.objectives.find((o) => o.id === objectiveId);
    if (!objective || objective.criteria.type !== "manual") return;
    d.progress.objectives[objectiveId] = true;
    d.progress.xp += objective.xp;
    d.progress.level = levelFor(d.progress.xp);
    pushToast(d, "Objective complete", `+${objective.xp} XP · ${objective.title}`, "success", `/academy/${day}`);
    evaluateObjectives(d);
  });
}

export function recordDebriefView() {
  update((d) => {
    record(d, ["academy.debrief"], "Academy debrief reviewed", 5);
  });
}

export function recordReportExport(report: string) {
  update((d) => {
    record(d, ["report.export"], "Report exported", 10, { meta: report });
    audit(d, "Exported report", report, "Shift report generated from live simulation state", "settings");
    pushToast(d, "Report ready", `${report} generated. Use Print to save as PDF.`, "success", "/reports");
  });
}

export function openAcademyDay(day: number) {
  update((d) => {
    d.academy.activeDay = day;
    audit(d, "Opened academy day", `Day ${day}`, "Shift plan viewed", "academy");
  });
}

/* -------------------------------------------------------------------------- */
/*  Reset                                                                     */
/* -------------------------------------------------------------------------- */

export function resetSimulation() {
  if (typeof window === "undefined") return;
  const profile = state.profile;
  const settings = state.settings;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  clearDeepCache();
  const fresh = createInitialState();
  commit(
    {
      ...fresh,
      profile,
      settings,
      hydrated: true,
      toasts: [{ id: uid("toast"), title: "Simulation reset", message: "The enterprise has been regenerated. Your profile and theme were preserved.", kind: "success" }],
    },
    { persist: false },
  );
  persistNow();
}

export function resetAcademy() {
  update((d) => {
    d.progress = defaultProgress();
    d.academy = { currentDay: 1, unlockedThrough: 1 };
    d.clock = { running: false, speed: 1, minute: 0, day: 1, shift: "day", injected: [] };
    d.activityLog = [];
    d.academy.lastDebrief = undefined;
    audit(d, "Academy reset", "Day 1", "Training progress cleared", "academy");
    pushToast(d, "Academy reset", "Progress is back to Day 1. Your investigations and alerts are unchanged.", "success", "/academy");
  });
}

export function clearNotifications() {
  update((d) => {
    d.notifications = [];
  });
}

export function syncThemeToDom() {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = state.settings.theme;
  }
}

export function clockLabel(): string {
  return `${String(8 + Math.floor(state.clock.minute / 60)).padStart(2, "0")}:${String(state.clock.minute % 60).padStart(2, "0")}`;
}

export function useToastStore() {
  return useSoc((s) => s.toasts);
}
