// Aegis SOC — domain types

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type AlertStatus = "new" | "triaged" | "investigating" | "escalated" | "closed";
export type IncidentStatus =
  | "new"
  | "investigating"
  | "contained"
  | "eradicated"
  | "recovered"
  | "closed";
export type Disposition = "malicious" | "suspicious" | "benign" | "policy-violation";
export type Platform = "windows" | "macos" | "linux" | "cloud";
export type EndpointStatus = "online" | "offline" | "isolated" | "stale";
export type LogSource =
  | "edr"
  | "identity"
  | "email"
  | "network"
  | "cloud"
  | "siem"
  | "dns"
  | "firewall"
  | "vulnerability"
  | "ai";
export type Verdict = "malicious" | "suspicious" | "benign" | "unknown";
export type ActionType =
  | "isolate"
  | "release"
  | "kill-process"
  | "quarantine-file"
  | "block-hash"
  | "block-ip"
  | "block-domain"
  | "collect-forensics"
  | "scan-endpoint"
  | "disable-user"
  | "revoke-sessions"
  | "force-reset"
  | "purge-email"
  | "block-sender"
  | "create-ticket"
  | "rollback";
export type ActionStatus = "pending" | "running" | "completed" | "failed" | "reversed";
export type Role = "Tier 1 Analyst" | "Tier 2 Analyst" | "IR Lead" | "SOC Manager" | "Demo Analyst";
export type Theme = "dark" | "light";

export interface Site {
  id: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
  criticality: "critical" | "high" | "standard";
}

export interface Org {
  name: string;
  shortName: string;
  industry: string;
  epoch: string;
  sites: Site[];
  departments: string[];
  description: string;
}

export interface Endpoint {
  id: string;
  hostname: string;
  platform: Platform;
  os: string;
  osVersion: string;
  ip: string;
  mac: string;
  agentVersion: string;
  agentId: string;
  status: EndpointStatus;
  riskScore: number;
  userName: string;
  userId: string;
  department: string;
  siteId: string;
  siteName: string;
  lastSeen: string;
  tags: string[];
  criticality: "critical" | "high" | "standard" | "low";
  model: string;
  serial: string;
  installedAt: string;
  encryption: "enabled" | "disabled" | "partial";
  firewall: "enabled" | "disabled";
  openAlerts: number;
  vulnerabilityIds: string[];
  processCount: number;
  cpu: number;
  memory: number;
  disk: number;
  uptimeDays: number;
  riskDrivers: string[];
  quarantinedFiles: number;
  missingPatches: number;
}

export interface SignIn {
  id: string;
  userId: string;
  userName: string;
  timestamp: string;
  application: string;
  ip: string;
  geo: string;
  device: string;
  result: "success" | "failure" | "blocked";
  risk: "low" | "medium" | "high";
  reason: string;
  mfa: "push" | "otp" | "fido2" | "none" | "sms";
}

export interface User {
  id: string;
  name: string;
  email: string;
  title: string;
  department: string;
  siteId: string;
  siteName: string;
  privileged: boolean;
  mfaEnabled: boolean;
  mfaMethod: string;
  riskScore: number;
  status: "active" | "disabled" | "locked";
  lastLogin: string;
  manager: string;
  signIns: SignIn[];
  tags: string[];
}

export interface Note {
  id: string;
  author: string;
  timestamp: string;
  body: string;
  handover?: boolean;
}

export interface Evidence {
  id: string;
  name: string;
  kind: "process" | "file" | "network" | "identity" | "email" | "forensic";
  detail: string;
  hash?: string;
  collectedAt: string;
}

export interface Alert {
  id: string;
  title: string;
  description: string;
  ruleId: string;
  ruleName: string;
  severity: Severity;
  confidence: number;
  source: LogSource;
  status: AlertStatus;
  disposition?: Disposition;
  timestamp: string;
  updatedAt: string;
  endpointId?: string;
  endpointHostname?: string;
  userId?: string;
  userName?: string;
  processId?: string;
  processName?: string;
  commandLine?: string;
  fileHash?: string;
  remoteIp?: string;
  domain?: string;
  mitre: string[];
  tags: string[];
  assignee?: string;
  incidentId?: string;
  slaMinutes: number;
  slaDue: string;
  isTruePositive: boolean;
  idealDisposition: Disposition;
  recommendation: string;
  detectionLogic: string;
  triggerEventId?: string;
  notes: Note[];
  evidence: Evidence[];
  relatedAlertIds: string[];
  logCount: number;
  flagged?: boolean;
  feedback?: "correct" | "incorrect" | "partial";
  feedbackText?: string;
}

export type StoryEventType =
  | "email"
  | "process"
  | "file"
  | "network"
  | "identity"
  | "detection"
  | "response"
  | "note"
  | "cloud";

export interface StoryEvent {
  id: string;
  timestamp: string;
  type: StoryEventType;
  title: string;
  detail: string;
  severity: Severity;
  endpointId?: string;
  processId?: string;
  userId?: string;
  technique?: string;
  source?: string;
}

export interface IncidentTask {
  id: string;
  title: string;
  done: boolean;
  owner?: string;
  due?: string;
}

export interface Incident {
  id: string;
  title: string;
  summary: string;
  narrative: string;
  severity: Severity;
  status: IncidentStatus;
  classification?: Disposition;
  assignee: string;
  createdAt: string;
  updatedAt: string;
  slaMinutes: number;
  slaDue: string;
  alertIds: string[];
  endpointIds: string[];
  userIds: string[];
  mitre: string[];
  tasks: IncidentTask[];
  notes: Note[];
  evidence: Evidence[];
  playbookRunIds: string[];
  responseActionIds: string[];
  rootCause?: string;
  lessons?: string;
  closedAt?: string;
  impact: string;
  storyline: StoryEvent[];
  recommendedPlaybookId: string;
  containmentStatus: "none" | "partial" | "complete";
  tags: string[];
}

export interface NetConn {
  id: string;
  timestamp: string;
  direction: "outbound" | "inbound" | "lateral";
  protocol: "TCP" | "UDP" | "DNS" | "HTTP" | "HTTPS" | "SMB";
  srcIp: string;
  srcPort: number;
  dstIp: string;
  dstPort: number;
  domain?: string;
  bytesIn: number;
  bytesOut: number;
  geo: string;
  asn: string;
  verdict: Verdict;
  ja3?: string;
}

export interface FileEvent {
  id: string;
  timestamp: string;
  action: "create" | "write" | "delete" | "rename" | "execute" | "quarantine";
  path: string;
  hash?: string;
  size?: number;
  signer?: string;
  verdict: Verdict;
}

export interface RegistryEvent {
  id: string;
  timestamp: string;
  action: "set" | "delete" | "create-key";
  key: string;
  value: string;
  processId: string;
}

export interface ProcessEntity {
  id: string;
  endpointId: string;
  endpointHostname: string;
  name: string;
  path: string;
  commandLine: string;
  decodedCommand?: string;
  pid: number;
  ppid: number;
  parentId?: string;
  parentName?: string;
  user: string;
  startTime: string;
  endTime?: string;
  status: "running" | "terminated" | "quarantined";
  hashSha256: string;
  hashMd5: string;
  signer?: string;
  signed: boolean;
  signatureStatus: "valid" | "invalid" | "unsigned" | "unknown";
  verdict: Verdict;
  confidence: number;
  prevalence: number;
  firstSeen: string;
  executionCount: number;
  vtScore: number;
  vtEngines: number;
  integrity: "system" | "high" | "medium" | "low";
  architecture: "x64" | "x86" | "arm64";
  techniqueIds: string[];
  description: string;
  explanation: string;
  storylineId?: string;
  alertIds: string[];
  incidentId?: string;
  network: NetConn[];
  fileEvents: FileEvent[];
  registryEvents: RegistryEvent[];
  modules: string[];
  childrenIds: string[];
  malicious: boolean;
  cpu: number;
  memoryMb: number;
}

export interface Autorun {
  id: string;
  endpointId: string;
  name: string;
  path: string;
  type: "service" | "scheduled-task" | "launch-agent" | "launch-daemon" | "systemd" | "cron" | "startup-folder" | "registry-run";
  publisher: string;
  enabled: boolean;
  verified: boolean;
  risk: "high" | "medium" | "low";
  lastRun: string;
}

export interface SoftwareItem {
  id: string;
  endpointId: string;
  name: string;
  version: string;
  publisher: string;
  installDate: string;
  vulnerable: boolean;
  cveIds: string[];
}

export interface EndpointDeep {
  endpointId: string;
  processes: ProcessEntity[];
  network: NetConn[];
  events: SecurityEvent[];
  files: FileEvent[];
  autoruns: Autorun[];
  software: SoftwareItem[];
  timeline: SecurityEvent[];
  riskDrivers: string[];
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  source: LogSource;
  category: string;
  severity: Severity;
  hostname?: string;
  endpointId?: string;
  userName?: string;
  userId?: string;
  processName?: string;
  processId?: string;
  parentName?: string;
  commandLine?: string;
  hash?: string;
  ip?: string;
  dstIp?: string;
  domain?: string;
  url?: string;
  filePath?: string;
  action: string;
  message: string;
  mitre?: string[];
  raw: Record<string, unknown>;
  alertId?: string;
}

export interface DetectionRule {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  source: LogSource;
  enabled: boolean;
  query: string;
  schedule: string;
  mitre: string[];
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
  hits: number;
  falsePositiveRate: number;
  fidelity: "high" | "medium" | "low";
  type: "realtime" | "scheduled";
  runbook: string;
  lastHit?: string;
  testedAt?: string;
  testMatches?: number;
}

export interface PlaybookStep {
  id: string;
  order: number;
  name: string;
  description: string;
  type: "enrichment" | "condition" | "action" | "approval" | "manual" | "notification";
  integration?: string;
  estimatedSeconds: number;
  requiresApproval?: boolean;
  command?: string;
}

export interface PlaybookStepRun {
  stepId: string;
  status: "pending" | "running" | "completed" | "skipped" | "failed" | "waiting-approval";
  output: string;
  startedAt?: string;
  completedAt?: string;
}

export interface PlaybookRun {
  id: string;
  playbookId: string;
  triggeredBy: string;
  startedAt: string;
  completedAt?: string;
  status: "running" | "waiting-approval" | "completed" | "failed" | "cancelled";
  targetType: "alert" | "incident" | "endpoint";
  targetId: string;
  steps: PlaybookStepRun[];
  durationSeconds?: number;
}

export interface Playbook {
  id: string;
  name: string;
  description: string;
  category: "phishing" | "ransomware" | "credential-theft" | "containment" | "enrichment" | "notification";
  trigger: string;
  enabled: boolean;
  owner: string;
  version: string;
  integrations: string[];
  steps: PlaybookStep[];
  runs: PlaybookRun[];
  successRate: number;
  avgRuntimeSeconds: number;
  lastRun?: string;
  isCustom?: boolean;
  createdAt?: string;
}

export interface IntelIOC {
  id: string;
  type: "ip" | "domain" | "hash" | "url" | "email";
  value: string;
  verdict: Verdict;
  confidence: number;
  source: string;
  firstSeen: string;
  lastSeen: string;
  tags: string[];
  actor?: string;
  campaign?: string;
  description: string;
  maliciousVotes: number;
  totalEngines: number;
  whois: string;
  passiveDns: string[];
  relatedIocIds: string[];
  relatedAlertIds: string[];
  status: "active" | "blocked";
  ttl: string;
}

export interface Vulnerability {
  id: string;
  title: string;
  description: string;
  cvss: number;
  epss: number;
  severity: Severity;
  published: string;
  vendor: string;
  product: string;
  affectedEndpointIds: string[];
  patchAvailable: boolean;
  exploitedInWild: boolean;
  remediation: string;
  status: "open" | "mitigated" | "accepted" | "patched";
  dueDate: string;
  ticket?: string;
}

export interface EmailAttachment {
  name: string;
  sizeKb: number;
  hash: string;
  type: string;
  verdict: Verdict;
}

export interface EmailMessage {
  id: string;
  subject: string;
  sender: string;
  senderName: string;
  recipients: string[];
  receivedAt: string;
  verdict: "malicious" | "phishing" | "spam" | "clean" | "suspicious";
  action: "delivered" | "quarantined" | "purged" | "blocked";
  attachments: EmailAttachment[];
  urls: string[];
  clicks: number;
  userId?: string;
  endpointId?: string;
  alertId?: string;
  spf: "pass" | "fail" | "softfail";
  dkim: "pass" | "fail" | "none";
  dmarc: "pass" | "fail" | "none";
  bodyPreview: string;
  replyTo?: string;
  returnPath?: string;
}

export interface NetworkFlow {
  id: string;
  timestamp: string;
  endpointId: string;
  hostname: string;
  processName?: string;
  userId?: string;
  direction: "outbound" | "inbound" | "lateral";
  protocol: string;
  srcIp: string;
  srcPort: number;
  dstIp: string;
  dstPort: number;
  domain?: string;
  bytes: number;
  geo: string;
  asn: string;
  verdict: Verdict;
  category: string;
}

export interface DataSource {
  id: LogSource;
  name: string;
  eventsPerDay: number;
  health: "healthy" | "degraded" | "offline";
  lastEvent: string;
  description: string;
  retentionDays: number;
  color: string;
}

export interface ResponseAction {
  id: string;
  type: ActionType;
  targetType: "endpoint" | "process" | "file" | "hash" | "ip" | "domain" | "user" | "email";
  targetId: string;
  targetLabel: string;
  status: ActionStatus;
  requestedBy: string;
  requestedAt: string;
  completedAt?: string;
  incidentId?: string;
  alertId?: string;
  details: string;
  reversible: boolean;
  blastRadius: string;
  output?: string;
  scoreDelta?: number;
  reason?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  category: "alert" | "incident" | "endpoint" | "response" | "identity" | "email" | "hunt" | "detection" | "vulnerability" | "academy" | "settings" | "auth";
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  key: string;
  label: string;
  xp: number;
  meta?: string;
}

export interface Notification {
  id: string;
  timestamp: string;
  kind: "alert" | "incident" | "action" | "academy" | "system";
  title: string;
  message: string;
  href?: string;
  read: boolean;
}

export interface SavedHunt {
  id: string;
  name: string;
  query: string;
  createdAt: string;
  updatedAt?: string;
  lastRun?: string;
  resultCount: number;
  runCount?: number;
  tags: string[];
}

export interface RecentQuery {
  id: string;
  query: string;
  timestamp: string;
  matches: number;
}

export interface DayScore {
  day: number;
  objectivesMet: number;
  totalObjectives: number;
  score: number;
  xp: number;
  accuracy: number;
  containmentPrecision: number;
  completedAt: string;
  notes?: string;
}

export interface Progress {
  xp: number;
  level: string;
  streak: number;
  shiftsCompleted: number;
  completedDays: number[];
  dayScores: Record<number, DayScore>;
  objectives: Record<string, boolean>;
  objectiveCounts: Record<string, number>;
  actionsCount: number;
  triaged: number;
  escalated: number;
  contained: number;
  wrongContainments: number;
  closedIncidents: number;
  correctDispositions: number;
  wrongDispositions: number;
  hunts: number;
  rulesCreated: number;
  playbooksRun: number;
  techniques: Record<string, number>;
  lastActiveAt: string;
}

export interface AcademyState {
  currentDay: number;
  unlockedThrough: number;
  activeDay?: number;
  startedAt?: string;
  lastDebrief?: DayScore;
}

export interface SimClock {
  running: boolean;
  speed: 1 | 4 | 16;
  minute: number;
  day: number;
  shift: "day" | "swing" | "night";
  startedAt?: string;
  injected: number[];
}

export interface Settings {
  theme: Theme;
  density: "comfortable" | "compact";
  showHints: boolean;
  autoAdvance: boolean;
  reduceMotion: boolean;
  sound: boolean;
}

export type LearningPathId = "soc-analyst" | "level-2" | "ir-lead";
export type LearningMode = "guided" | "assisted" | "solo";
export type LearningExperience = "none" | "some" | "analyst";
export type LearningTimeBudget = "10" | "30" | "shift";

export interface AssessmentOption {
  id: string;
  label: string;
  feedback: string;
}

export interface AssessmentQuestion {
  id: string;
  skill: string;
  scenario: string;
  prompt: string;
  options: AssessmentOption[];
  correctId: string;
  explanation: string;
}

export type AssessmentConfidence = "low" | "medium" | "high";

export interface AssessmentAnswer {
  optionId: string;
  confidence: AssessmentConfidence;
}

export interface AssessmentResult {
  id: string;
  completedAt: string;
  correct: number;
  total: number;
  score: number;
  bySkill: Record<string, { correct: number; total: number }>;
  confidence: Record<string, AssessmentConfidence>;
  calibration: "well calibrated" | "overconfident" | "underconfident" | "mixed";
  readiness: string;
  weakestSkill?: string;
  answers: Record<string, AssessmentAnswer>;
}

export interface DrillResult {
  id: string;
  completedAt: string;
  correct: number;
  total: number;
  score: number;
  bySkill: Record<string, { correct: number; total: number }>;
  weakestSkill?: string;
  answers: Record<string, string>;
  questionIds: string[];
}

export interface LearningDebrief {
  missionId: string;
  completedAt: string;
  skills: string[];
  interview: string;
}

export interface LearningState {
  pathId: LearningPathId;
  mode: LearningMode;
  onboardingComplete: boolean;
  experience: LearningExperience;
  timeBudget: LearningTimeBudget;
  activeMissionId?: string;
  stepIndex: number;
  completedSteps: string[];
  stepBaselines: Record<string, number>;
  completedMissions: string[];
  completedLessons: string[];
  completedReplays: string[];
  lessonAnswers: Record<string, string>;
  replayAnswers: Record<string, string>;
  skills: Record<string, number>;
  hintsUsed: number;
  startedAt: string;
  needsRetry?: boolean;
  retryReason?: string;
  assessmentResults: AssessmentResult[];
  drillResults: DrillResult[];
  lastDebrief?: LearningDebrief;
}

export interface AnalystProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  tier: string;
  initials: string;
  color: string;
  team: string;
  startedAt: string;
}

export interface AcademyObjective {
  id: string;
  title: string;
  detail: string;
  criteria: { type: "action"; key: string; count?: number } | { type: "manual" };
  xp: number;
  hint: string;
}

export interface ShiftBlock {
  time: string;
  title: string;
  detail: string;
  kind: "briefing" | "lab" | "queue" | "documentation" | "review";
}

export interface AcademyDay {
  day: number;
  week: number;
  weekTitle: string;
  title: string;
  focus: string;
  difficulty: "Foundation" | "Intermediate" | "Advanced" | "Mastery";
  scenario: string;
  briefing: string;
  keyConcepts: string[];
  blocks: ShiftBlock[];
  objectives: AcademyObjective[];
  primaryAlertIds: string[];
  primaryEndpointIds: string[];
  debriefQuestions: string[];
  resources: { label: string; hint: string }[];
  scoreTarget: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  kind: "success" | "error" | "info" | "warning";
  href?: string;
}

export interface SocState {
  org: Org;
  endpoints: Endpoint[];
  users: User[];
  alerts: Alert[];
  incidents: Incident[];
  events: SecurityEvent[];
  detections: DetectionRule[];
  playbooks: Playbook[];
  intel: IntelIOC[];
  vulnerabilities: Vulnerability[];
  emails: EmailMessage[];
  network: NetworkFlow[];
  dataSources: DataSource[];
  responseActions: ResponseAction[];
  profile: AnalystProfile | null;
  learning: LearningState;
  progress: Progress;
  academy: AcademyState;
  clock: SimClock;
  settings: Settings;
  auditLog: AuditEntry[];
  activityLog: ActivityEntry[];
  notifications: Notification[];
  savedHunts: SavedHunt[];
  recentQueries: RecentQuery[];
  pendingAlerts: Alert[];
  processStates: Record<string, ProcessEntity["status"]>;
  hydrated: boolean;
  sidebarCollapsed: boolean;
  commandOpen: boolean;
  toasts: ToastMessage[];
  inspectedAlertId?: string;
  inspectedEndpointId?: string;
  inspectedIncidentId?: string;
  inspectedFinding?: { type: string; id: string } | null;
}
