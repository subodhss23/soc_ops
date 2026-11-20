"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Badge,
  Btn,
  InfoBox,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { useSoc, completeLearningOnboarding, setLearningMode, setLearningPath, startLearningMission } from "@/lib/store";
import {
  LEARNING_PATHS,
  MISSIONS,
  SKILLS,
  TOOL_TRANSLATIONS,
  missionsForPath,
  nextMission,
  pathForAfter,
  recommendedMission,
  skillPercent,
} from "@/lib/learning";
import { lessonsForPath, nextLesson, nextReplay, replaysForPath } from "@/lib/lessons";
import { readinessScore } from "@/lib/assessment";
import { nextBestAction } from "@/lib/adaptive";
import { SkillRadar } from "@/components/charts";
import { downloadPortfolio } from "@/lib/portfolio";
import { RadialScore } from "@/components/charts";
import type {
  LearningExperience,
  LearningMode,
  LearningPathId,
  LearningTimeBudget,
} from "@/lib/types";

const SKILL_SHORT: Record<string, string> = {
  triage: "Triage",
  evidence: "Evidence",
  process: "Process",
  containment: "Contain",
  documentation: "Notes",
  hunting: "Hunt",
  investigation: "Investigate",
  "detection-engineering": "Detection",
  soar: "SOAR",
  identity: "Identity",
  "incident-command": "Command",
  communication: "Briefing",
  cloud: "Cloud",
};

const ACTION_ICON: Record<string, "play" | "book" | "eye" | "target" | "zap"> = {
  mission: "play",
  lesson: "book",
  replay: "eye",
  assessment: "target",
  drill: "zap",
};

const EXPERIENCE_OPTIONS: Array<{ id: LearningExperience; title: string; sub: string }> = [
  { id: "none", title: "I have never used a SOC platform", sub: "Start with full guidance and plain-language context." },
  { id: "some", title: "I have an IT or security background", sub: "Use assisted mode with goals, hints, and validation." },
  { id: "analyst", title: "I already work in a SOC", sub: "Start closer to solo mode and focus on gaps." },
];

const TIME_OPTIONS: Array<{ id: LearningTimeBudget; title: string; sub: string }> = [
  { id: "10", title: "10 minutes", sub: "One focused mission." },
  { id: "30", title: "30 minutes", sub: "A short sequence with a debrief." },
  { id: "shift", title: "A full shift", sub: "A complete path with live console work." },
];

const MODE_OPTIONS: Array<{ id: LearningMode; title: string; sub: string }> = [
  { id: "guided", title: "Guided", sub: "Steps, highlights, and hints." },
  { id: "assisted", title: "Assisted", sub: "Goal and hints on request." },
  { id: "solo", title: "Solo", sub: "Goal only. Debrief after." },
];

export default function LearnPage() {
  const router = useRouter();
  const learning = useSoc((s) => s.learning);
  const profile = useSoc((s) => s.profile);
  const [pathId, setPathId] = useState<LearningPathId>(learning.pathId);
  const [experience, setExperience] = useState<LearningExperience>(learning.experience);
  const [timeBudget, setTimeBudget] = useState<LearningTimeBudget>(learning.timeBudget);

  const path = LEARNING_PATHS[learning.pathId];
  const missions = useMemo(() => missionsForPath(learning.pathId), [learning.pathId]);
  const recommendation = recommendedMission(learning);
  const next = nextMission(learning.pathId, learning.completedMissions);
  const nextPath = pathForAfter(learning.pathId);
  const completedSkillCount = Object.values(learning.skills).reduce((sum, value) => sum + value, 0);
  const pathSkills = Array.from(new Set(missions.flatMap((mission) => mission.skills)));
  const lessons = useMemo(() => lessonsForPath(learning.pathId), [learning.pathId]);
  const replays = useMemo(() => replaysForPath(learning.pathId), [learning.pathId]);
  const completedLessons = lessons.filter((lesson) => learning.completedLessons.includes(lesson.id)).length;
  const completedReplays = replays.filter((replay) => learning.completedReplays.includes(replay.id)).length;
  const nextLessonItem = nextLesson(learning.pathId, learning.completedLessons);
  const nextReplayItem = nextReplay(learning.pathId, learning.completedReplays);
  const readiness = readinessScore(learning, pathSkills);
  const latestAssessment = learning.assessmentResults?.[0];
  const nextAction = nextBestAction(learning);

  function enroll() {
    completeLearningOnboarding({ pathId, experience, timeBudget });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function beginMission(id: string) {
    const mission = MISSIONS.find((candidate) => candidate.id === id);
    if (!mission) return;
    startLearningMission(id);
    router.push(mission.route);
  }

  if (!learning.onboardingComplete) {
    return (
      <>
        <PageHeader
          eyebrow={<><span className="sim-dot" /> Learning Path · Start here</>}
          title="Your first SOC shift starts here."
          sub="No prior console experience required. Pick a goal, tell us where you are starting, and we will give you the first task — with a guide beside you."
          actions={
          <>
            <Btn variant="subtle" icon="download" onClick={() => downloadPortfolio(profile, learning)}>Export portfolio</Btn>
            <LinkBtn href="/dashboard" variant="subtle" icon="grid">Open console</LinkBtn>
          </>
        }
        />

        <div className="onboarding-grid">
          <div className="stack">
            <Panel title="What do you want to become?" sub="This sets your path, not a permanent label." icon="target" guide="learn-role">
              <div className="choice-grid">
                {Object.values(LEARNING_PATHS).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`choice-card ${pathId === item.id ? "active" : ""}`}
                    onClick={() => setPathId(item.id)}
                  >
                    <span className="choice-top">
                      <span className="mono tiny faint">PATH</span>
                      {pathId === item.id ? <Icon name="check-circle" size={14} /> : null}
                    </span>
                    <span className="choice-title">{item.role}</span>
                    <span className="choice-sub">{item.promise}</span>
                    <span className="row wrap" style={{ gap: 4, marginTop: 8 }}>
                      {item.tools.slice(0, 2).map((tool) => <Badge key={tool} size="tiny">{tool}</Badge>)}
                    </span>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="Where are you starting?" sub="We adjust the amount of guidance." icon="user" guide="learn-experience">
              <div className="choice-grid">
                {EXPERIENCE_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`choice-card ${experience === item.id ? "active" : ""}`}
                    onClick={() => setExperience(item.id)}
                  >
                    <span className="choice-top"><span className="mono tiny faint">EXPERIENCE</span>{experience === item.id ? <Icon name="check-circle" size={14} /> : null}</span>
                    <span className="choice-title">{item.title}</span>
                    <span className="choice-sub">{item.sub}</span>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="How much time do you have today?" sub="We will recommend a mission that fits." icon="clock" guide="learn-time">
              <div className="choice-grid">
                {TIME_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`choice-card ${timeBudget === item.id ? "active" : ""}`}
                    onClick={() => setTimeBudget(item.id)}
                  >
                    <span className="choice-top"><span className="mono tiny faint">TIME</span>{timeBudget === item.id ? <Icon name="check-circle" size={14} /> : null}</span>
                    <span className="choice-title">{item.title}</span>
                    <span className="choice-sub">{item.sub}</span>
                  </button>
                ))}
              </div>
            </Panel>

            <div className="row between onboarding-submit">
              <span className="tiny faint">No pre-test. Your first mission is the diagnostic.</span>
              <Btn variant="primary" icon="arrow-right" onClick={enroll}>Build my path</Btn>
            </div>
          </div>

          <div className="stack">
            <Panel title="What happens next" sub="The first 10 minutes" icon="book">
              <ol className="onboarding-steps">
                <li><span>01</span><div><b>Pick a path</b><p>SOC Analyst, Level 2, or IR Lead.</p></div></li>
                <li><span>02</span><div><b>Get a mission</b><p>A named shift lead assigns one clear outcome.</p></div></li>
                <li><span>03</span><div><b>Do the real work</b><p>The Mission Dock guides you in the console.</p></div></li>
                <li><span>04</span><div><b>Debrief</b><p>See what worked, what to correct, and what you can say in an interview.</p></div></li>
              </ol>
            </Panel>
            <Panel title="You are not expected to know the console" icon="shield-check">
              <p className="small muted" style={{ lineHeight: 1.7 }}>
                The platform teaches the workflow first. Buttons, tabs, and tool names are translated as you go. Nothing is hidden behind a course video.
              </p>
              <div className="divider" />
              <div className="row wrap" style={{ gap: 4 }}>
                {["CrowdStrike Falcon", "SentinelOne", "XSIAM", "Splunk", "Sentinel"].map((tool) => <Badge key={tool} tone="violet">{tool}</Badge>)}
              </div>
            </Panel>
          </div>
        </div>
      </>
    );
  }

  const activeMission = learning.activeMissionId ? MISSIONS.find((mission) => mission.id === learning.activeMissionId) : undefined;
  const focusMission = activeMission ?? next;
  const completedInPath = missions.filter((mission) => learning.completedMissions.includes(mission.id)).length;
  // Do not repeat the mission card's own CTA as a separate "next best action".
  const showNextAction = nextAction.kind !== "mission" || nextAction.missionId !== focusMission?.id;

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Learning Path · {path.role}</>}
        title={path.title}
        sub={path.promise}
        actions={
          <>
            <Btn variant="subtle" icon="download" onClick={() => downloadPortfolio(profile, learning)}>Export portfolio</Btn>
            <LinkBtn href="/dashboard" variant="subtle" icon="grid">Open console</LinkBtn>
          </>
        }
      />

      <div className="learn-stats">
        <div><span className="mono tiny faint">PATH</span><strong>{path.role}</strong></div>
        <div><span className="mono tiny faint">MISSIONS</span><strong>{completedInPath} / {missions.length}</strong></div>
        <div><span className="mono tiny faint">CONCEPTS</span><strong>{completedLessons + completedReplays} / {lessons.length + replays.length}</strong></div>
        <div><span className="mono tiny faint">SKILL EVIDENCE</span><strong>{completedSkillCount}</strong></div>
        <div><span className="mono tiny faint">MODE</span><strong>{learning.mode}</strong></div>
        <div><span className="mono tiny faint">TIME TODAY</span><strong>{learning.timeBudget === "10" ? "10 minutes" : learning.timeBudget === "30" ? "30 minutes" : "Full shift"}</strong></div>
      </div>

      {showNextAction ? (
        <section className={`panel next-action ${nextAction.urgency}`} data-guide="learn-next">
          <div className="next-action-icon"><Icon name={ACTION_ICON[nextAction.kind]} size={16} /></div>
          <div className="next-action-body">
            <div className="next-action-kicker">
              <span>Next best action</span>
              <span className="next-action-sep">·</span>
              <span>{nextAction.minutes} min</span>
              {nextAction.skill ? <span className="next-action-skill">{SKILLS[nextAction.skill]?.label ?? nextAction.skill}</span> : null}
            </div>
            <h3>{nextAction.title}</h3>
            <p>{nextAction.reason}</p>
          </div>
          <div className="next-action-actions">
            {nextAction.kind === "mission" && nextAction.missionId ? (
              <Btn variant="primary" icon="play" onClick={() => beginMission(nextAction.missionId!)}>{nextAction.actionLabel}</Btn>
            ) : (
              <LinkBtn href={nextAction.href ?? "/learn/drill"} variant="primary" icon={ACTION_ICON[nextAction.kind]}>{nextAction.actionLabel}</LinkBtn>
            )}
          </div>
        </section>
      ) : null}

      <div className="learn-layout">
        <div className="stack">
          {focusMission ? (
            <section data-guide="learn-mission" className={`panel learn-mission ${activeMission ? "active" : ""}`}>
              <div className="learn-mission-head">
                <div>
                  <div className="guide-kicker"><span className="guide-dot" /> {activeMission ? "Current assignment" : "Next assignment"} · {focusMission.minutes} min</div>
                  <h2>{focusMission.title}</h2>
                  <p>{focusMission.subtitle}</p>
                </div>
                <div className="learn-mission-meta">
                  <Badge tone="accent">{focusMission.difficulty}</Badge>
                  <span className="tiny faint">{focusMission.assigner}</span>
                </div>
              </div>

              {focusMission.id === "first-alert" && !learning.completedLessons.includes("soc-shift") ? (
                <div className="learn-prep">
                  <Icon name="book" size={14} />
                  <div className="grow">
                    <b>New to the SOC?</b> Start with the 2-minute orientation before this mission. It explains the shift loop behind the queue.
                  </div>
                  <Link href="/learn/lessons/soc-shift" className="btn xs subtle">Open lesson <Icon name="arrow-right" size={10} /></Link>
                </div>
              ) : null}

              <div className="learn-mission-grid">
                <div className="learn-brief">
                  <div className="learn-label">Outcome</div>
                  <p>{focusMission.outcome}</p>
                  <div className="learn-label">Why now</div>
                  <p>{focusMission.why}</p>
                  <div className="learn-label">Success</div>
                  <ul className="learn-success">
                    {focusMission.success.map((item) => <li key={item}><Icon name="check" size={10} />{item}</li>)}
                  </ul>
                  <div className="row wrap" style={{ gap: 4, marginTop: 10 }}>
                    {focusMission.tools.map((tool) => <Badge key={tool} size="tiny" tone="violet">{tool}</Badge>)}
                  </div>
                </div>

                <div className="learn-steps">
                  <div className="row between" style={{ marginBottom: 7 }}>
                    <span className="learn-label" style={{ margin: 0 }}>Steps</span>
                    <span className="mono tiny faint">{learning.completedSteps.length} / {focusMission.steps.length}</span>
                  </div>
                  <ProgressBar value={(learning.completedSteps.length / focusMission.steps.length) * 100} thin />
                  {learning.mode === "solo" && activeMission ? (
                    <div className="learn-solo-note">
                      <Icon name="eye" size={13} />
                      <span>Solo mode hides the step checklist. Work from the outcome and success criteria. Switch to Assisted if you want the next step.</span>
                    </div>
                  ) : (
                  <div className="learn-step-list">
                    {focusMission.steps.map((step, index) => {
                      const done = learning.completedSteps.includes(step.id);
                      const current = activeMission && learning.stepIndex === index && !done;
                      return (
                        <div key={step.id} className={`learn-step ${done ? "done" : ""} ${current ? "current" : ""}`}>
                          <span className="learn-step-index">{done ? <Icon name="check" size={10} /> : String(index + 1).padStart(2, "0")}</span>
                          <span className="grow">
                            <span className="learn-step-title">{step.title}</span>
                            <span className="learn-step-sub">{step.instruction}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              </div>

              <div className="learn-mission-foot">
                <span className="tiny faint">
                  {activeMission ? "The Mission Dock is active on every console screen." : "Starting the mission opens the real console and turns on the Mission Dock."}
                </span>
                <Btn variant="primary" icon="play" onClick={() => beginMission(focusMission.id)}>
                  {activeMission ? "Continue mission" : "Start mission"}
                </Btn>
              </div>
            </section>
          ) : (
            <Panel title="Path complete" icon="check-circle" accent>
              <div className="stack-sm">
                <p className="small muted">You completed every launch mission in {path.role}.</p>
                {nextPath ? (
                  <>
                    <p className="small">Next path: <b>{nextPath.role}</b> — {nextPath.promise}</p>
                    <Btn variant="primary" icon="arrow-right" onClick={() => { setLearningPath(nextPath.id); }}>Continue to {nextPath.role}</Btn>
                  </>
                ) : <p className="small">You completed the full launch curriculum. Use the portfolio and debriefs to prepare for interviews.</p>}
              </div>
            </Panel>
          )}

          <Panel title="Guided lessons" sub={`${completedLessons} of ${lessons.length} complete · concepts before action`} icon="book" flush guide="learn-lessons">
            <div className="learn-prep-list">
              {lessons.map((lesson) => {
                const done = learning.completedLessons.includes(lesson.id);
                return (
                  <Link key={lesson.id} href={`/learn/lessons/${lesson.id}`} className={`learn-prep-row ${done ? "done" : ""}`}>
                    <span className="learn-prep-type"><Icon name="book" size={12} /> Lesson</span>
                    <span className="grow" style={{ minWidth: 0 }}>
                      <span className="learn-row-title">{lesson.title}</span>
                      <span className="learn-row-sub">{lesson.subtitle}</span>
                    </span>
                    <span className="mono tiny faint">{lesson.minutes}m</span>
                    {done ? <Badge tone="ok" size="tiny">Done</Badge> : lesson.id === nextLessonItem?.id ? <Badge tone="accent" size="tiny">Next</Badge> : null}
                    <Icon name="arrow-right" size={11} />
                  </Link>
                );
              })}
            </div>
          </Panel>

          <Panel title="Shadow replays" sub={`${completedReplays} of ${replays.length} complete · watch a decision path`} icon="eye" flush guide="learn-replays">
            <div className="learn-prep-list">
              {replays.map((replay) => {
                const done = learning.completedReplays.includes(replay.id);
                return (
                  <Link key={replay.id} href={`/learn/replays/${replay.id}`} className={`learn-prep-row ${done ? "done" : ""}`}>
                    <span className="learn-prep-type replay"><Icon name="eye" size={12} /> Replay</span>
                    <span className="grow" style={{ minWidth: 0 }}>
                      <span className="learn-row-title">{replay.title}</span>
                      <span className="learn-row-sub">{replay.subtitle}</span>
                    </span>
                    <span className="mono tiny faint">{replay.minutes}m</span>
                    {done ? <Badge tone="ok" size="tiny">Done</Badge> : replay.id === nextReplayItem?.id ? <Badge tone="accent" size="tiny">Next</Badge> : null}
                    <Icon name="arrow-right" size={11} />
                  </Link>
                );
              })}
            </div>
          </Panel>

          <Panel title="Path missions" sub={`${completedInPath} of ${missions.length} complete`} icon="target" flush>
            <div className="learn-mission-list">
              {missions.map((mission, index) => {
                const completed = learning.completedMissions.includes(mission.id);
                const active = learning.activeMissionId === mission.id;
                const previous = missions[index - 1];
                const available = completed || active || index === 0 || (previous && learning.completedMissions.includes(previous.id));
                return (
                  <div key={mission.id} className={`learn-mission-row ${completed ? "done" : ""} ${active ? "active" : ""} ${!available ? "locked" : ""}`}>
                    <span className="learn-row-status">{completed ? <Icon name="check-circle" size={14} /> : active ? <span className="status-dot online" /> : available ? <span className="mono tiny">{String(index + 1).padStart(2, "0")}</span> : <Icon name="lock" size={12} />}</span>
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="row between" style={{ gap: 8 }}>
                        <span className="learn-row-title">{mission.title}</span>
                        <span className="mono tiny faint">{mission.minutes}m</span>
                      </div>
                      <div className="learn-row-sub">{mission.subtitle}</div>
                      <div className="row wrap" style={{ gap: 4, marginTop: 5 }}>
                        {mission.skills.slice(0, 3).map((skill) => <span className="chip tiny" key={skill}>{SKILLS[skill]?.label ?? skill}</span>)}
                      </div>
                    </div>
                    <div className="learn-row-action">
                      {completed ? <Badge tone="ok" size="tiny">Done</Badge> : active ? <Btn size="xs" variant="subtle" onClick={() => beginMission(mission.id)}>Resume</Btn> : available ? <Btn size="xs" variant="subtle" onClick={() => beginMission(mission.id)}>Start</Btn> : <span className="mono tiny faint">Locked</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="Translate the work to the tools employers ask about" sub="What you are doing here maps to the console vocabulary in interviews" icon="globe" flush guide="learn-tools">
            <div className="table-wrap flush">
              <table className="data compact tool-table">
                <thead><tr><th>Aegis surface</th><th>Falcon</th><th>Singularity</th><th>XSIAM</th><th>Splunk</th><th>Sentinel</th></tr></thead>
                <tbody>
                  {TOOL_TRANSLATIONS.map((row) => (
                    <tr key={row.local}>
                      <td className="table-title">{row.local}</td>
                      <td className="tiny">{row.falcon}</td>
                      <td className="tiny">{row.singularity}</td>
                      <td className="tiny">{row.xsiam}</td>
                      <td className="tiny">{row.splunk}</td>
                      <td className="tiny">{row.sentinel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Readiness check" sub="Assessment plus evidence, not activity" icon="target">
            <div className="readiness-row">
              <RadialScore value={readiness} size={82} thickness={8} color={readiness >= 70 ? "var(--accent-2)" : "var(--accent)"} label={`${readiness}`} sub="ready" />
              <div>
                <div className="mono tiny faint">{latestAssessment ? "LATEST ASSESSMENT" : "ESTIMATED FROM PRACTICE"}</div>
                <div className="small strong">{latestAssessment?.readiness ?? "Assessment not taken"}</div>
                <div className="tiny faint" style={{ marginTop: 3 }}>
                  {latestAssessment ? `${latestAssessment.score}% · ${latestAssessment.calibration}` : "8 scenario questions · no hints"}
                </div>
              </div>
            </div>
            <div className="divider" />
            <div className="row between">
              <span className="tiny faint">Weakest skill</span>
              <span className="small">{latestAssessment ? (latestAssessment.weakestSkill ? SKILLS[latestAssessment.weakestSkill]?.label ?? latestAssessment.weakestSkill : "All assessed skills covered") : "Take the assessment"}</span>
            </div>
            <LinkBtn href="/learn/assessment" size="sm" variant="subtle" icon="target" className="block mt-8">
              {latestAssessment ? "Retake assessment" : "Take readiness assessment"}
            </LinkBtn>
          </Panel>

          <Panel title="Skill radar" sub="Coverage across this path, not a score" icon="chart">
            <div className="skill-radar-wrap">
              <SkillRadar
                items={pathSkills.map((skill) => ({
                  label: SKILL_SHORT[skill] ?? SKILLS[skill]?.label ?? skill,
                  value: skillPercent(learning.skills[skill] ?? 0),
                }))}
              />
            </div>
            <div className="divider" />
            <div className="row between">
              <span className="tiny faint">Shape shows gaps, not talent.</span>
              <Link href="/learn/drill" className="mono tiny" style={{ color: "var(--accent)" }}>Drill the gap →</Link>
            </div>
          </Panel>

          <Panel title="Skill evidence" sub="Built from missions you actually complete" icon="gauge" guide="learn-skills">
            <div className="stack-sm">
              {pathSkills.map((skill) => {
                const value = learning.skills[skill] ?? 0;
                return (
                  <div key={skill}>
                    <div className="row between" style={{ marginBottom: 3 }}>
                      <span className="small">{SKILLS[skill]?.label ?? skill}</span>
                      <span className="mono tiny faint">{value} evidence</span>
                    </div>
                    <ProgressBar value={skillPercent(value)} thin />
                  </div>
                );
              })}
            </div>
            <div className="divider" />
            <p className="tiny faint" style={{ lineHeight: 1.55 }}>Evidence grows when a mission validates. Hints and page visits do not count as mastery.</p>
          </Panel>

          <Panel title="What this path proves" sub={path.role} icon="shield-check">
            <ul className="learn-success">
              {path.outcomes.map((outcome) => <li key={outcome}><Icon name="check" size={10} />{outcome}</li>)}
            </ul>
            {nextPath ? (
              <>
                <div className="divider" />
                <div className="mono tiny faint">AFTER THIS PATH</div>
                <div className="small" style={{ marginTop: 3 }}>{nextPath.role} — {nextPath.promise}</div>
              </>
            ) : null}
          </Panel>

          <Panel title="Learning mode" sub="Guidance should fade as you grow" icon="settings">
            <div className="mode-list">
              {MODE_OPTIONS.map((mode) => (
                <button key={mode.id} type="button" className={`mode-row ${learning.mode === mode.id ? "active" : ""}`} onClick={() => setLearningMode(mode.id)}>
                  <span className="grow" style={{ textAlign: "left" }}><b>{mode.title}</b><span>{mode.sub}</span></span>
                  {learning.mode === mode.id ? <Icon name="check-circle" size={13} /> : null}
                </button>
              ))}
            </div>
            <div className="divider" />
            <div className="mono tiny faint" style={{ marginBottom: 6 }}>SWITCH PATH</div>
            <div className="path-switcher">
              {Object.values(LEARNING_PATHS).map((item) => (
                <button key={item.id} type="button" className={learning.pathId === item.id ? "active" : ""} onClick={() => setLearningPath(item.id)}>{item.role}</button>
              ))}
            </div>
          </Panel>

          {learning.lastDebrief ? (
            <Panel title="Last debrief" sub="What to remember and what to say" icon="book">
              <div className="debrief-card">
                <div className="guide-kicker">Completed</div>
                <div className="debrief-title">{MISSIONS.find((mission) => mission.id === learning.lastDebrief?.missionId)?.title}</div>
                <div className="learn-label">Strength</div>
                <p>{MISSIONS.find((mission) => mission.id === learning.lastDebrief?.missionId)?.debrief.strength}</p>
                <div className="learn-label">Correction</div>
                <p>{MISSIONS.find((mission) => mission.id === learning.lastDebrief?.missionId)?.debrief.correction}</p>
                <div className="learn-label">Interview sentence</div>
                <blockquote>{learning.lastDebrief.interview}</blockquote>
              </div>
            </Panel>
          ) : (
            <Panel title="Your first debrief" sub="Why this is not a course video" icon="book">
              <p className="small muted" style={{ lineHeight: 1.65 }}>After your first mission you will get a strength, one correction, a next drill, and a sentence you can use in an interview.</p>
            </Panel>
          )}

          <Panel title="Threat radar" sub="Current scenarios in the lab" icon="radio" flush>
            <div className="learn-prep-list">
              <Link href="/incidents/INC-2101" className="learn-prep-row">
                <span className="learn-prep-type">HOT</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="learn-row-title">Double-extortion ransomware</span>
                  <span className="learn-row-sub">Backup destruction, encryption, leak-site deadline, 18 GB exfil.</span>
                </span>
                <Icon name="arrow-right" size={11} />
              </Link>
              <Link href="/incidents/INC-2102" className="learn-prep-row">
                <span className="learn-prep-type">HOT</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="learn-row-title">AI agent data exposure</span>
                  <span className="learn-row-sub">Prompt injection, connector scopes, and data leaving through a trusted agent.</span>
                </span>
                <Icon name="arrow-right" size={11} />
              </Link>
              <Link href="/learn/replays/shadow-double-extortion" className="learn-prep-row">
                <span className="learn-prep-type replay">Replay</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="learn-row-title">Watch ransomware containment</span>
                  <span className="learn-row-sub">The first 15 minutes of a double-extortion case.</span>
                </span>
                <Icon name="arrow-right" size={11} />
              </Link>
              <Link href="/learn/replays/shadow-ai-agent" className="learn-prep-row">
                <span className="learn-prep-type replay">Replay</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="learn-row-title">Watch an AI agent data leak</span>
                  <span className="learn-row-sub">A prompt injection becomes an OAuth and data-exposure incident.</span>
                </span>
                <Icon name="arrow-right" size={11} />
              </Link>
            </div>
          </Panel>

          <Panel title="Portfolio" sub="Evidence of what you can do" icon="file" flush guide="learn-portfolio">
            <div style={{ padding: 10 }}>
              {learning.completedMissions.length === 0 ? (
                <div className="small faint" style={{ padding: 8 }}>Complete a mission to start building your portfolio.</div>
              ) : (
                <div className="stack-sm">
                  {learning.completedMissions.slice(-4).reverse().map((missionId) => {
                    const mission = MISSIONS.find((candidate) => candidate.id === missionId);
                    if (!mission) return null;
                    return (
                      <div key={missionId} className="portfolio-row">
                        <Icon name="check-circle" size={13} />
                        <div>
                          <div className="small strong">{mission.title}</div>
                          <div className="tiny faint">{mission.debrief.interview}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Panel>

          <Panel title="Skill drills" sub={`${(learning.drillResults ?? []).length} completed · instant feedback`} icon="zap" flush>
            {(learning.drillResults ?? []).length === 0 ? (
              <div style={{ padding: 12 }}>
                <div className="small faint" style={{ marginBottom: 8 }}>Drills are the fastest way to fix one weak skill. Five questions, five minutes.</div>
                <LinkBtn href="/learn/drill" size="sm" variant="subtle" icon="zap">Start first drill</LinkBtn>
              </div>
            ) : (
              <div className="assessment-history">
                {(learning.drillResults ?? []).slice(0, 4).map((drill) => (
                  <div key={drill.id} className="assessment-history-row">
                    <span className="mono tiny faint">{new Date(drill.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    <span className="grow small">{drill.correct}/{drill.total} correct</span>
                    <span className="mono small">{drill.score}%</span>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <InfoBox tone="warn" icon="info">
            The console is the lab. Use <b>Open console</b> for free play; use missions when you want a guided outcome.
          </InfoBox>
        </div>
      </div>
    </>
  );
}
