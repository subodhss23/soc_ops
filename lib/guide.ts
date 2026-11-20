// Aegis SOC — guided demo and in-context screen reference.
// Content is intentionally opinionated: every entry explains what a control is
// and the mechanism behind it, not just its label.

export type GuideControlKind =
  | "Navigation"
  | "Action"
  | "Tab"
  | "Table"
  | "Panel"
  | "Metric"
  | "Input"
  | "View";

export interface GuideControl {
  id: string;
  label: string;
  kind: GuideControlKind;
  what: string;
  how: string;
  target?: string;
  activate?: string;
}

export interface GuideScreen {
  key: string;
  title: string;
  routeLabel: string;
  purpose: string;
  controls: GuideControl[];
  tip?: string;
}

export type GuideChapter = "Orient" | "Triage" | "Investigate" | "Detonate" | "Respond" | "Learn";

export interface GuideStep {
  id: string;
  chapter: GuideChapter;
  route: string;
  target?: string;
  activate?: string;
  title: string;
  what: string;
  how: string;
  finish?: boolean;
}

const GLOBAL_CONTROLS: GuideControl[] = [
  {
    id: "nav",
    label: "Sidebar navigation",
    kind: "Navigation",
    what: "The five groups that organize the entire console: Command, Investigate, Operate, Signals, and Manage.",
    how: "Command holds the queue and cases. Investigate holds endpoints, sandbox, hunting, and the event lake. Operate holds detections, playbooks, intel, and vulnerabilities. Signals holds identity, email, and network telemetry. Manage holds response, academy, reports, and settings. Counts update from live state.",
    target: '[data-guide="nav"]',
  },
  {
    id: "search",
    label: "Global search / command palette",
    kind: "Action",
    what: "One input for jumping to pages, hosts, alerts, incidents, and actions.",
    how: "Click it or press ⌘K / Ctrl+K. Type a destination or entity; Enter opens the highlighted result. It is faster than navigating the sidebar for known targets.",
    target: '[data-guide="topbar-search"]',
  },
  {
    id: "clock",
    label: "Simulation clock",
    kind: "Action",
    what: "Controls the virtual shift clock: Day, time, running or paused, and speed (1×, 4×, 16×).",
    how: "Play starts the shift and grows the environment as sim time advances: new data at minute 10, minute 30, then every 45 minutes. Pause freezes the clock. The clock is the source of truth for SLA, recency, and academy shift progress.",
    target: '[data-guide="clock"]',
  },
  {
    id: "notifications",
    label: "Notifications",
    kind: "Action",
    what: "A chronological feed of new alerts, incident changes, academy progress, and system messages.",
    how: "Click the bell to open the menu. Selecting a notification marks it read and navigates to its target. The dot appears when anything is unread.",
    target: '[data-guide="notifications"]',
  },
  {
    id: "theme",
    label: "Theme switch",
    kind: "Action",
    what: "Switches between the dark console and the warm paper light theme.",
    how: "The choice is stored locally and applied to the document root. Both themes use the same semantic colors for severity and state.",
    target: '[data-guide="theme"]',
  },
  {
    id: "profile",
    label: "Analyst menu",
    kind: "Action",
    what: "The current analyst identity and a menu for settings, academy, reports, switching analyst, and signing out.",
    how: "Switching analyst clears the active profile and returns to the login screen. The Demo Analyst profile should use the guided demo before switching.",
    target: '[data-guide="profile"]',
  },
  {
    id: "guide",
    label: "Guided demo",
    kind: "Action",
    what: "Opens this teaching layer: a chaptered path across the product plus a reference for the current screen.",
    how: "In Guided path the guide navigates and highlights controls step by step. In This screen it lists every annotated tab, button, table, and panel on the current route with a Show me action.",
    target: '[data-guide="guide-launcher"]',
  },
];

export const GUIDE_SCREENS: Record<string, GuideScreen> = {
  "*": {
    key: "*",
    title: "Console basics",
    routeLabel: "Any screen",
    purpose: "The shared controls that work everywhere in Aegis SOC.",
    controls: GLOBAL_CONTROLS,
    tip: "Open This screen from the guide card whenever a page is unfamiliar. Every annotated control explains its purpose and mechanism.",
  },

  "/learn": {
    key: "/learn",
    title: "Learning Path",
    routeLabel: "Mission Control",
    purpose: "The learning home: choose a path, get an assigned mission, and see evidence of what you can do.",
    controls: [
      {
        id: "next",
        label: "Next best action",
        kind: "Panel",
        what: "The single highest-value next step, chosen from your evidence, assessment, and time budget.",
        how: "Read the reason line. If it says continue, finish the open mission. If it names a skill, that is the gap to practice. Use Quick drill for a five-minute alternative.",
        target: '[data-guide="learn-next"], [data-guide="learn-mission"]',
      },
      {
        id: "role",
        label: "Target role",
        kind: "Input",
        what: "SOC Analyst, Level 2, or IR Lead.",
        how: "The role sets the mission sequence and the depth of the path. It is not a permanent label; you can switch later.",
        target: '[data-guide="learn-role"]',
      },
      {
        id: "experience",
        label: "Experience level",
        kind: "Input",
        what: "No SOC experience, IT/security background, or working analyst.",
        how: "Experience selects Guided, Assisted, or Solo mode. Guidance can be changed later.",
        target: '[data-guide="learn-experience"]',
      },
      {
        id: "time",
        label: "Time budget",
        kind: "Input",
        what: "10 minutes, 30 minutes, or a full shift.",
        how: "Time budget decides how much of the path to suggest today. A single mission is designed to fit a short break.",
        target: '[data-guide="learn-time"]',
      },
      {
        id: "lessons",
        label: "Guided lessons",
        kind: "Panel",
        what: "Short concept lessons with a live example and a retrieval question.",
        how: "Open a lesson, read the concept, inspect the simulation example, answer the retrieval check, and finish. Completion adds skill evidence and an interview-ready explanation.",
        target: '[data-guide="learn-lessons"]',
      },
      {
        id: "replays",
        label: "Shadow replays",
        kind: "Panel",
        what: "Annotated replays of an analyst handling a real simulated case.",
        how: "Watch the frames, pause at a decision point, choose what you would do, and read the debrief. Replays do not change live simulation state.",
        target: '[data-guide="learn-replays"]',
      },
      {
        id: "mission",
        label: "Current mission",
        kind: "Panel",
        what: "The assigned outcome, why-now, success criteria, and steps.",
        how: "Start or continue the mission; the Mission Dock appears on every console screen. Completion is validated from real actions.",
        target: '[data-guide="learn-mission"]',
      },
      {
        id: "dock",
        label: "Mission Dock",
        kind: "Panel",
        what: "A persistent strip that shows the current step, hint, progress, and a Go to step action.",
        how: "It survives navigation and routes to the real control. It never blocks free play.",
        target: '[data-guide="mission-dock"]',
      },
      {
        id: "skills",
        label: "Skill evidence",
        kind: "Metric",
        what: "Per-skill evidence from completed missions.",
        how: "Evidence grows only when a mission validates. Hints and page visits do not count as mastery.",
        target: '[data-guide="learn-skills"]',
      },
      {
        id: "tools",
        label: "Tool translation",
        kind: "Panel",
        what: "How Aegis surfaces map to Falcon, Singularity, XSIAM, Splunk, and Sentinel.",
        how: "Use this to practice the vocabulary employers use in interviews and on the job.",
        target: '[data-guide="learn-tools"]',
      },
      {
        id: "portfolio",
        label: "Portfolio",
        kind: "Panel",
        what: "Completed missions and interview-ready explanations.",
        how: "Each completion adds evidence you can discuss in an interview or review with a mentor.",
        target: '[data-guide="learn-portfolio"]',
      },
    ],
    tip: "If a learner is unsure where to go, return to Learning Path and press Continue. The dock will take them to the exact next step.",
  },

  "/learn/assessment": {
    key: "/learn/assessment",
    title: "Readiness assessment",
    routeLabel: "No-hint evaluation",
    purpose: "Prove decision quality without step guidance, and check confidence calibration.",
    controls: [
      { id: "intro", label: "Assessment brief", kind: "Panel", what: "The rules, question count, and what the assessment measures.", how: "Assessment mode has no hints, no checklist, and no feedback until the end.", target: '[data-guide="assessment-intro"]' },
      { id: "question", label: "Scenario question", kind: "Input", what: "One decision with four options and a confidence rating.", how: "Choose the answer you can defend, then rate confidence before moving on.", target: '[data-guide="assessment-question"]' },
      { id: "result", label: "Result and calibration", kind: "Panel", what: "Score, readiness label, skill breakdown, and confidence calibration.", how: "Use the weakest skill and calibration gap to choose the next mission or lesson.", target: '[data-guide="assessment-result"]' },
    ],
    tip: "Do not help. The point is to see what the learner can do without the guide.",
  },

  "/learn/drill": {
    key: "/learn/drill",
    title: "Skill drill",
    routeLabel: "Rapid practice",
    purpose: "Practice the weakest skill with instant feedback and five short decisions.",
    controls: [
      { id: "intro", label: "Drill brief", kind: "Panel", what: "Today's focus skills and what the drill changes.", how: "Drills add evidence and never change your assessment score.", target: '[data-guide="drill-intro"]' },
      { id: "question", label: "Drill question", kind: "Input", what: "One scenario with immediate feedback after you answer.", how: "Answer, read the explanation, then move on. The next set weights your weakest skill.", target: '[data-guide="drill-intro"]' },
    ],
    tip: "If you get one wrong, read the explanation before clicking next. The point is recall, not speed.",
  },

  "/learn/lesson": {
    key: "/learn/lesson",
    title: "Guided lesson",
    routeLabel: "Concept",
    purpose: "Learn one idea with a live simulation example and a retrieval check.",
    controls: [
      { id: "why", label: "Why this lesson", kind: "Panel", what: "The reason this concept matters on a real shift.", how: "Read this first so the lesson is connected to a decision, not a definition.", target: '[data-guide="lesson-why"]' },
      { id: "example", label: "Simulation example", kind: "Panel", what: "A concrete example from the alert, process, or incident data.", how: "Use the evidence chips to connect the concept to something you will see in the console.", target: '[data-guide="lesson-example"]' },
      { id: "check", label: "Retrieval check", kind: "Input", what: "One question that checks whether you can apply the concept.", how: "Wrong answers explain the misconception. The lesson finishes on the correct answer.", target: '[data-guide="lesson-question"]' },
      { id: "complete", label: "Completion", kind: "Panel", what: "Skill evidence and an interview-ready sentence.", how: "Completion adds the lesson to your path evidence. It is not a graded mission.", target: '[data-guide="lesson-complete"]' },
    ],
    tip: "Read the example before answering. The question tests application, not memorization.",
  },

  "/learn/replay": {
    key: "/learn/replay",
    title: "Shadow replay",
    routeLabel: "Annotated session",
    purpose: "Watch an analyst decision path, pause at the key moment, and learn why the choice was made.",
    controls: [
      { id: "stage", label: "Replay stage", kind: "Panel", what: "The current frame: time, event, evidence, and analyst action.", how: "Play, pause, or step through the frames. The replay is recorded evidence and does not change live state.", target: '[data-guide="replay-stage"]' },
      { id: "timeline", label: "Replay timeline", kind: "Table", what: "All frames with their timestamps and pause points.", how: "Jump to a frame to review the evidence. Pause points must be answered before finishing.", target: '[data-guide="replay-timeline"]' },
      { id: "question", label: "Pause point", kind: "Input", what: "A decision point in the analyst's path.", how: "Choose what you would do, read the feedback, and continue only on the correct choice.", target: '[data-guide="replay-question"]' },
      { id: "complete", label: "Replay debrief", kind: "Panel", what: "The takeaway, one correction, and an interview-ready explanation.", how: "Completion adds the replay to your portfolio and skill evidence.", target: '[data-guide="replay-complete"]' },
    ],
    tip: "The goal is not to predict the analyst. The goal is to explain the evidence behind the decision.",
  },

  "/dashboard": {
    key: "/dashboard",
    title: "Command Center",
    routeLabel: "Shift overview",
    purpose: "The first screen of a shift: what is on fire, what needs an owner, and what the academy expects next.",
    controls: [
      {
        id: "start-shift",
        label: "Start shift / End shift",
        kind: "Action",
        what: "The shift control for the virtual clock.",
        how: "Start shift starts time and lets queued alerts surface. End shift stops the clock, evaluates academy objectives, scores the day, and unlocks the next shift if the objectives are met.",
        target: '[data-guide="dashboard-header"] .head-actions',
      },
      {
        id: "kpis",
        label: "KPI ledger",
        kind: "Metric",
        what: "Open alerts, active incidents, endpoints at risk, SLA at risk, MTTD, and MTTR.",
        how: "Values are derived from live alert, incident, endpoint, and response state. The small trend line compares the current value with the rolling median; MTTD/MTTR are response-quality signals, not vanity metrics.",
        target: '[data-guide="dashboard-kpis"]',
      },
      {
        id: "volume",
        label: "Alert volume",
        kind: "Panel",
        what: "A stacked histogram of alert volume across the shift window, split by severity.",
        how: "Each bar is a time bucket. The donut summarizes open severity mix. Use it to spot bursts, quiet periods, and whether a spike is critical or mostly noise.",
        target: '[data-guide="dashboard-volume"]',
      },
      {
        id: "attention",
        label: "Needs attention",
        kind: "Table",
        what: "The prioritized short list of alerts that most deserve action right now.",
        how: "Rows are ordered by severity, SLA pressure, and ownership. Clicking a row opens the alert drawer; Triage next opens the top row without hunting through the full queue.",
        target: '[data-guide="dashboard-attention"]',
      },
      {
        id: "incidents",
        label: "Active incidents",
        kind: "Table",
        what: "Cases that combine related alerts, hosts, identities, and response actions.",
        how: "Open a row to enter the incident workbench. Scope and SLA columns show how far the case reaches and how urgent the response is.",
        target: '[data-guide="dashboard-incidents"]',
      },
      {
        id: "live",
        label: "Live detections",
        kind: "Panel",
        what: "The most recent detection and response events in the lake.",
        how: "This is a feed, not a triage queue. It helps you notice a developing pattern before it becomes a formal alert. New batches arrive at 10m, 30m, then every 45m and add alerts, incidents, endpoints, events, network, email, identity, and vulnerability data. Event Lake opens the raw stream.",
        target: '[data-guide="dashboard-live"]',
      },
      {
        id: "fleet",
        label: "Fleet health",
        kind: "Panel",
        what: "Agent status, OS mix, isolated hosts, stale agents, crown-jewel assets, and missing patches.",
        how: "Use it to distinguish an endpoint problem from a detection problem. Stale agents reduce confidence in endpoint evidence; isolated hosts explain missing network telemetry.",
        target: '[data-guide="dashboard-fleet"]',
      },
      {
        id: "coverage",
        label: "Coverage & gaps",
        kind: "Panel",
        what: "ATT&CK tactic coverage and the rules behind it.",
        how: "Coverage is calculated from enabled detections mapped to techniques. A gap is not automatically a failure; it tells you where hunting or a new rule is needed.",
        target: '[data-guide="dashboard-coverage"]',
      },
      {
        id: "academy",
        label: "SOC Academy card",
        kind: "Panel",
        what: "Today’s shift, readiness score, and the next verified objective.",
        how: "Objectives are checked against real console actions, not self-reporting. Open shift plan shows the briefing and required evidence before you start.",
        target: '[data-guide="dashboard-academy"]',
      },
    ],
    tip: "If you only have one minute, read Needs attention and the academy card. If you have five, start the shift and work the queue.",
  },

  "/alerts": {
    key: "/alerts",
    title: "Alert Queue",
    routeLabel: "Triage",
    purpose: "Turn a noisy signal into a defensible decision: investigate, assign, escalate, or close with evidence.",
    controls: [
      {
        id: "views",
        label: "Saved views",
        kind: "View",
        what: "Prebuilt queue lenses: All open, My queue, Critical unassigned, SLA at risk, New today, Flagged, Closed, Everything.",
        how: "A view is a saved filter combination, not a separate dataset. The count updates live. Use My queue to focus, SLA at risk to protect the clock, and Flagged to return to work you marked.",
        target: '[data-guide="alerts-saved-views"]',
      },
      {
        id: "search",
        label: "Queue search",
        kind: "Input",
        what: "Free-text search across alert title, host, user, rule, and technique.",
        how: "Search is combined with the active view and filters. Use it to find a known host or alert ID without abandoning the view.",
        target: '[data-guide="alerts-filters"] .search-input',
      },
      {
        id: "filters",
        label: "Severity and status filters",
        kind: "Input",
        what: "Fast filters for severity and lifecycle state.",
        how: "Filters narrow the current view. Advanced filters add source, tactic, assignee, and sort order; active advanced filters are counted on the Filters button.",
        target: '[data-guide="alerts-filters"]',
      },
      {
        id: "triage",
        label: "Triage next",
        kind: "Action",
        what: "Opens the highest-priority visible alert.",
        how: "It uses the current page and filter order. This is the fastest path from overview to a decision; the queue cursor also supports Enter, T, and E for triage and escalation.",
        target: '[data-guide="alerts-triage"]',
      },
      {
        id: "export",
        label: "Export",
        kind: "Action",
        what: "Exports the current filtered queue as CSV.",
        how: "The export respects the active view and filters, so it is suitable for handover or offline review.",
        target: '[data-guide="alerts-export"]',
      },
      {
        id: "hunt",
        label: "Hunt queue",
        kind: "Action",
        what: "Opens Threat Hunt with the queue as the starting point.",
        how: "Use it when a cluster of alerts suggests a broader pattern that single-alert triage will miss.",
        target: '[data-guide="alerts-hunt"]',
      },
      {
        id: "table",
        label: "Alert rows",
        kind: "Table",
        what: "Severity, alert title and metadata, entity, status, SLA, and owner.",
        how: "Click a row to open the drawer. Select checkboxes for bulk actions. The confidence percentage and source tell you how much to trust the signal before you pivot.",
        target: '[data-guide="alerts-table"]',
      },
      {
        id: "bulk",
        label: "Bulk actions",
        kind: "Action",
        what: "Assign, close, or escalate several selected alerts together.",
        how: "Bulk actions are visible when at least one row is selected. They still require a disposition when closing, so they cannot silently dismiss a true positive.",
      },
      {
        id: "drawer",
        label: "Alert drawer",
        kind: "Panel",
        what: "The full investigation surface for one alert: why it fired, triggering event, process context, related telemetry, notes, and actions.",
        how: "The drawer is not a modal that blocks the queue. You can read the detection logic, pivot to endpoint/process/user, assign, escalate to an incident, create an IOC, or close with a disposition.",
        target: ".drawer",
        activate: '[data-guide="alerts-table"] tbody tr',
      },
    ],
    tip: "A fast triage loop is: read the why, pivot once to confirm, decide, document, next. Do not close on title alone.",
  },

  "/incidents": {
    key: "/incidents",
    title: "Incidents",
    routeLabel: "Case queue",
    purpose: "See correlated cases, ownership, scope, SLA, and where each investigation stands.",
    controls: [
      {
        id: "search",
        label: "Case search and filters",
        kind: "Input",
        what: "Search incident title or ID and filter by severity, status, and owner.",
        how: "Filters narrow the case list without changing the underlying incidents. Use status to separate new, investigating, contained, and closed work.",
        target: ".filter-bar",
      },
      {
        id: "table",
        label: "Incident table",
        kind: "Table",
        what: "Case, severity, owner, scope, SLA, and status.",
        how: "Click a case to open the workbench. Scope shows how many hosts and identities are involved; SLA shows how close the case is to breaching. Auto-correlated live cases appear as new shift data arrives.",
        target: ".table-wrap",
      },
      {
        id: "status",
        label: "Case status distribution",
        kind: "Panel",
        what: "How many open cases are investigating, contained, or at another stage.",
        how: "Use it to spot a pileup in investigation or a lack of containment. Status is changed inside the case, not from this chart.",
        target: '[data-guide="incidents-status"]',
      },
      {
        id: "sla",
        label: "SLA priority",
        kind: "Panel",
        what: "Cases closest to their response target.",
        how: "This is the risk-ordered short list. Open a case to assign, contain, or close it.",
        target: '[data-guide="incidents-sla"]',
      },
    ],
    tip: "A case without an owner and a clear scope is not contained. Read the scope before the narrative.",
  },

  "/incidents/detail": {
    key: "/incidents/detail",
    title: "Incident workbench",
    routeLabel: "Case investigation",
    purpose: "Correlate alerts and entities into one case, contain the scope, and close with a defensible root cause.",
    controls: [
      {
        id: "status",
        label: "Incident status",
        kind: "Input",
        what: "The case lifecycle: new, investigating, contained, eradicated, recovered, closed.",
        how: "Advancing status changes the case state and audit record. Closure is a separate scored step and requires a classification, root cause, and lessons learned.",
        target: '[data-guide="incident-status"]',
      },
      {
        id: "assign",
        label: "Assign to me",
        kind: "Action",
        what: "Takes ownership of the case.",
        how: "Ownership controls the My queue view and makes handover explicit. It does not change containment state.",
        target: '[data-guide="incident-assign"]',
      },
      {
        id: "playbook",
        label: "Run recommended playbook",
        kind: "Action",
        what: "Starts the SOAR playbook matched to the incident pattern.",
        how: "The run executes steps in order, with approval gates where configured. You can inspect each step, approve it, retry a failure, or cancel the run.",
        target: '[data-guide="incident-playbook"]',
      },
      {
        id: "close",
        label: "Close incident",
        kind: "Action",
        what: "Ends the case after recovery.",
        how: "Closure captures a disposition, root cause, and lessons learned, then generates the after-action record. Closing early without evidence reduces case quality.",
        target: '[data-guide="incident-close"]',
      },
      {
        id: "tabs",
        label: "Workbench tabs",
        kind: "Tab",
        what: "Ten views of the same case: Overview, Attack graph, Storyline, Assets, Alerts, Playbook, Notes, Evidence, Response, Activity.",
        how: "Overview is the executive summary and task list. Attack graph shows entity relationships. Storyline is the chronological attack reconstruction. Assets are in-scope hosts and users. Alerts are linked detections. Playbook shows automation runs. Notes capture analyst reasoning. Evidence preserves artifacts. Response is the action ledger. Activity is the audit trail.",
        target: '[data-guide="incident-tabs"]',
      },
      {
        id: "graph",
        label: "Attack graph tab",
        kind: "Tab",
        what: "A relationship map reconstructed from linked alerts, process lineage, and network callbacks.",
        how: "The six lanes move from initial access to impact. Click any node to highlight its edges and read the underlying evidence; Open endpoint or Open process pivots to the source record. Empty lanes are shown, not invented.",
        target: '[data-guide="tab-attack-graph"]',
      },
      {
        id: "storyline",
        label: "Storyline tab",
        kind: "Tab",
        what: "The attack as a chronological timeline across email, endpoint, identity, network, and response.",
        how: "Events are sorted by simulated time and include technique, host, process, and user references. Use it to explain the intrusion to someone who was not in the console.",
        target: '[data-guide="tab-storyline"]',
      },
      {
        id: "tasks",
        label: "Response tasks",
        kind: "Panel",
        what: "The playbook-derived checklist for this case.",
        how: "Each checkbox is a recorded action or analyst confirmation. The progress bar is not cosmetic: incomplete containment tasks remain visible through closure.",
        target: '[data-guide="incident-tasks"]',
      },
      {
        id: "containment",
        label: "Containment",
        kind: "Panel",
        what: "The hosts in scope with isolate or release controls.",
        how: "Isolation preserves the management channel; release restores network access. Isolating a host without evidence costs quality points, so confirm scope first.",
        target: '[data-guide="incident-containment"]',
      },
    ],
    tip: "Read the storyline before containing. The graph tells you what is connected; the storyline tells you what happened first.",
  },

  "/endpoints": {
    key: "/endpoints",
    title: "Endpoints",
    routeLabel: "Fleet inventory",
    purpose: "Find the host, understand its risk, and choose the next investigative or containment surface.",
    controls: [
      {
        id: "search",
        label: "Fleet search",
        kind: "Input",
        what: "Search hostname, IP, user, department, site, or tag.",
        how: "Search combines with OS, status, criticality, risk, and department filters. Use it to scope an incident to one user, site, or risk band.",
        target: ".filter-bar",
      },
      {
        id: "table",
        label: "Endpoint table",
        kind: "Table",
        what: "Host, platform, user, risk score, open alerts, status, last seen, and isolation.",
        how: "Risk is a derived score from alert severity, exposure, criticality, and hygiene. Newly enrolled live-shift endpoints appear here as the shift progresses. Click a row to open the endpoint workspace.",
        target: ".table-wrap",
      },
      {
        id: "posture",
        label: "Fleet posture",
        kind: "Panel",
        what: "Online percentage, OS mix, encryption, firewall, and critical assets.",
        how: "These are coverage and hygiene signals. A high-risk host with a stale agent may need collection before response.",
        target: '[data-guide="endpoints-posture"]',
      },
      {
        id: "risk",
        label: "Highest risk",
        kind: "Panel",
        what: "The endpoints most likely to matter if an intrusion spreads.",
        how: "Sorted by risk score, with alert count as context. Review this before the queue when you need to pre-position containment.",
        target: '[data-guide="endpoints-risk"]',
      },
    ],
    tip: "Risk score tells you where to look. Open the host to see why the score exists.",
  },

  "/endpoints/detail": {
    key: "/endpoints/detail",
    title: "Endpoint workspace",
    routeLabel: "Host forensics",
    purpose: "Assess one host, inspect its process lineage, review telemetry, and take precise response action.",
    controls: [
      {
        id: "actions",
        label: "Endpoint actions",
        kind: "Action",
        what: "Isolate host, collect forensics, live shell, scan, and hunt.",
        how: "Isolation removes user traffic but keeps the management channel. Forensics is read-only. Live shell is an audited response session. Scan refreshes posture. Hunt pivots to the query console.",
        target: '[data-guide="endpoint-actions"]',
      },
      {
        id: "tabs",
        label: "Endpoint tabs",
        kind: "Tab",
        what: "Overview, Processes, Timeline, Network, Files, Autoruns, Users, Software, Vulnerabilities, Detections, Response.",
        how: "Overview is risk and recent activity. Processes is the forensic tree. Timeline merges evidence. Network, Files, and Autoruns show persistence and movement. Software and Vulnerabilities show exposure. Detections and Response link the host to the queue and audit ledger.",
        target: '[data-guide="endpoint-tabs"]',
      },
      {
        id: "process-tree",
        label: "Process tree",
        kind: "Panel",
        what: "The ancestry and children of every observed process.",
        how: "Malicious branches are highlighted. Click a process to inspect command line, parent chain, signer, prevalence, hash, network, files, and registry writes. Parent-child relationships are often the strongest evidence.",
        target: '[data-guide="endpoint-process-tree"]',
        activate: '[data-guide="tab-processes"]',
      },
      {
        id: "shell",
        label: "Live shell",
        kind: "Action",
        what: "An audited remote terminal for the selected host.",
        how: "Use help, ps, netstat, systeminfo, ls, and cat to inspect the live guest. Every command is recorded in the session. This is a simulation and does not touch a real endpoint.",
        target: '[data-guide="endpoint-live-shell"]',
      },
      {
        id: "isolate",
        label: "Isolate / release host",
        kind: "Action",
        what: "Cuts user network access while preserving the Aegis management channel.",
        how: "Use it when there is evidence of active spread or command-and-control. Releasing restores all network access. Confirm scope and evidence before isolating.",
        target: '[data-guide="endpoint-isolate"]',
      },
      {
        id: "forensics",
        label: "Collect forensics",
        kind: "Action",
        what: "Collects memory, autoruns, services, prefetch, and recent file metadata into the evidence locker.",
        how: "Collection is read-only. It preserves evidence before a destructive action or reimage. The package appears in the response ledger.",
        target: '[data-guide="endpoint-forensics"]',
      },
    ],
    tip: "Risk score tells you where to look; process ancestry tells you what happened. Use both before isolating.",
  },

  "/processes": {
    key: "/processes",
    title: "Process deep-dive",
    routeLabel: "Forensics",
    purpose: "Read the evidence for one process: ancestry, command line, signature, prevalence, telemetry, and response.",
    controls: [
      {
        id: "actions",
        label: "Process actions",
        kind: "Action",
        what: "Kill process, quarantine file, isolate host, and detonate in sandbox.",
        how: "Kill terminates the process and children. Quarantine encrypts and moves the binary. Isolation preserves the management channel. Detonation submits the hash to the sandbox without executing it on the endpoint again.",
        target: '[data-guide="process-actions"]',
      },
      {
        id: "tabs",
        label: "Process tabs",
        kind: "Tab",
        what: "Overview, Network & files, Registry & modules, Process tree, and Related.",
        how: "Overview is the verdict and explanation. Network & files shows outbound connections and file writes. Registry & modules shows persistence and loaded libraries. Process tree places the process in ancestry. Related links alerts and incidents.",
        target: '[data-guide="process-tabs"]',
      },
      {
        id: "lineage",
        label: "Parent chain",
        kind: "Panel",
        what: "The execution path that led to this process.",
        how: "A suspicious binary launched by Word, a script host, or a service is more compelling than the same binary launched by Explorer. Read upward before deciding.",
        target: '[data-guide="process-lineage"]',
      },
      {
        id: "command",
        label: "Command line and decoded preview",
        kind: "Panel",
        what: "The exact command and, when available, a decoded script preview.",
        how: "Encoded PowerShell is a data point, not a verdict. Decode it to see the download, persistence, or credential access it performs.",
      },
    ],
    tip: "The parent is often the story. A legitimate signed binary can still be malicious in context.",
  },

  "/sandbox": {
    key: "/sandbox",
    title: "Sandbox",
    routeLabel: "Detonation",
    purpose: "Detonate an artifact in a disposable guest, then turn observed behavior into response and intelligence.",
    controls: [
      {
        id: "detonate",
        label: "Detonate sample",
        kind: "Action",
        what: "Submits a hash or a quarantined artifact for analysis.",
        how: "Choose a quarantined file or paste a SHA-256. The report appears immediately as Analyzing, then resolves to a verdict. The guest is isolated from the production network.",
        target: '[data-guide="sandbox-detonate"]',
      },
      {
        id: "queue",
        label: "Detonation queue",
        kind: "Table",
        what: "Recent reports with verdict, family, host, score, and analysis time.",
        how: "Search by file, hash, family, or host; filter by verdict. Click a row to open its report. A pulsing Analyzing row is still running.",
        target: '[data-guide="sandbox-queue"]',
      },
      {
        id: "score",
        label: "Verdict score",
        kind: "Metric",
        what: "A 0–100 severity score with malicious, suspicious, evasive, or benign classification.",
        how: "The score combines signature matches, behavioral weight, persistence, credential access, and network activity. It is a prioritization aid, not a substitute for reading the behavior chain.",
        target: '[data-guide="sandbox-score"]',
      },
      {
        id: "actions",
        label: "Report actions",
        kind: "Action",
        what: "Block hash and add to intel.",
        how: "Block hash creates a response action that prevents execution. Add to intel stores the hash with the report’s verdict and description so future hunts and alerts can match it.",
        target: '[data-guide="sandbox-actions"]',
      },
      {
        id: "behaviors",
        label: "Behavior chain",
        kind: "Panel",
        what: "What the sample did, in order, with time offsets and categories.",
        how: "Process, file, registry, network, memory, and evasion events are listed. Read the chain to reconstruct execution, persistence, and command-and-control.",
        target: '[data-guide="sandbox-behaviors"]',
      },
      {
        id: "signatures",
        label: "Signatures",
        kind: "Panel",
        what: "Named detections with severity, engine, and a short explanation.",
        how: "Signatures explain why the verdict exists. Static, behavioral, memory, and network engines can disagree; use the evidence, not the label alone.",
        target: '[data-guide="sandbox-signatures"]',
      },
      {
        id: "iocs",
        label: "Indicators",
        kind: "Panel",
        what: "Hashes, domains, IPs, and registry keys extracted from the sample.",
        how: "Each indicator can be blocked or pivoted into hunting. The indicators are derived from observed behavior and dropped artifacts.",
        target: '[data-guide="sandbox-iocs"]',
      },
      {
        id: "network",
        label: "Network activity",
        kind: "Table",
        what: "Observed callbacks with destination, port, protocol, and verdict.",
        how: "Hunt opens a query for the destination. A benign destination next to a malicious one is useful context, not a reason to ignore the chain.",
        target: '[data-guide="sandbox-network"]',
      },
      {
        id: "capture",
        label: "Guest capture",
        kind: "Panel",
        what: "A compact view of the guest state after detonation.",
        how: "Use it as a quick visual check for injected processes, persistence artifacts, and suppressed security notifications.",
        target: '[data-guide="sandbox-capture"]',
      },
    ],
    tip: "Detonation is evidence generation, not the decision. The decision is what you block, hunt, or contain afterward.",
  },

  "/hunt": {
    key: "/hunt",
    title: "Threat Hunt",
    routeLabel: "SIEM query console",
    purpose: "Test a hypothesis against the unified event lake and turn a finding into a saved hunt or detection.",
    controls: [
      {
        id: "query",
        label: "Query editor",
        kind: "Input",
        what: "A KQL-like pipeline over EDR, identity, email, network, cloud, DNS, and firewall events.",
        how: "Write predicates with ==, contains, and, or, then pipe into where, summarize, sort, and take. The time range controls how many events are in scope. ⌘/Ctrl+Enter runs.",
        target: '[data-guide="hunt-query"]',
      },
      {
        id: "range",
        label: "Time range",
        kind: "Input",
        what: "1h, 24h, 7d, or 30d window.",
        how: "Changing the range re-runs the current query against the new scope. Use a narrow range for live triage and a wider range for dwell-time hunts.",
        target: '[data-guide="hunt-query"] .segmented',
      },
      {
        id: "run",
        label: "Run query",
        kind: "Action",
        what: "Executes the current query and records the result count.",
        how: "The engine scans the scoped events, applies the pipeline, and renders matches, a histogram, fields, and an optional summary. Run history feeds Recent queries.",
        target: '[data-guide="hunt-run"]',
      },
      {
        id: "save",
        label: "Save hunt",
        kind: "Action",
        what: "Stores the current query as a reusable hunt.",
        how: "Saved hunts appear in the sidebar and the Saved hunts panel. They are useful for repeatable hypotheses and shift handover.",
        target: '[data-guide="hunt-save"]',
      },
      {
        id: "promote",
        label: "Promote to detection",
        kind: "Action",
        what: "Turns a successful hunt into a detection rule.",
        how: "Promotion opens the detection with the query as its logic. From there you can set severity, source, ATT&CK mapping, and a runbook.",
        target: '[data-guide="hunt-promote"]',
      },
      {
        id: "templates",
        label: "Query templates",
        kind: "View",
        what: "Starter hypotheses for encoded PowerShell, LSASS access, beaconing, impossible travel, SMB movement, and more.",
        how: "Selecting a template fills the editor. Inspect and adjust it before running; templates are starting points, not final answers.",
        target: '[data-guide="hunt-templates"]',
      },
      {
        id: "results",
        label: "Results table",
        kind: "Table",
        what: "Matched events or an aggregated summary.",
        how: "Click a row to inspect the raw event. The histogram shows distribution over the window. Fields in results are available for the next predicate.",
        target: '[data-guide="hunt-results"]',
      },
      {
        id: "saved",
        label: "Saved hunts",
        kind: "Panel",
        what: "Reusable queries with their last result counts.",
        how: "Click to load a hunt, or delete it with the trash control. Saved hunts are local to this simulation.",
        target: '[data-guide="hunt-saved"]',
      },
    ],
    tip: "Start with a hypothesis. A broad query that returns everything is not a hunt; it is a search.",
  },

  "/academy": {
    key: "/academy",
    title: "SOC Academy",
    routeLabel: "30-day path",
    purpose: "A sequenced curriculum that moves from endpoint basics to SIEM hunting and SOAR automation.",
    controls: [
      {
        id: "continue",
        label: "Continue Day",
        kind: "Action",
        what: "Opens the current shift briefing and objectives.",
        how: "The day is the unit of work. Complete the lab, verify the objectives through real console actions, then end the shift to score it and unlock the next day.",
        target: '[data-guide="academy-continue"]',
      },
      {
        id: "start",
        label: "Start shift",
        kind: "Action",
        what: "Starts the simulated clock for the current day.",
        how: "Starting the shift makes the day active and begins the 8-hour simulated window. It is separate from opening the briefing.",
        target: '[data-guide="academy-start"]',
      },
      {
        id: "roadmap",
        label: "30-day roadmap",
        kind: "Panel",
        what: "Four weeks of shifts: Foundations, Investigation, Response, Mastery.",
        how: "Each card shows day, focus, and completion state. Completed days link to their debrief. Locked days explain the prerequisite.",
        target: '[data-guide="academy-roadmap"]',
      },
      {
        id: "readiness",
        label: "Readiness",
        kind: "Metric",
        what: "The aggregate signal for accuracy, containment precision, coverage, and completion.",
        how: "Readiness is computed from scored days and action quality, not time spent. Use the after-action report to see which category is weak.",
        target: '[data-guide="academy-current"]',
      },
    ],
    tip: "Week 2 introduces mandatory SIEM work. Week 3 onward assumes SOAR playbooks. Do not skip the hunt and playbook objectives.",
  },

  "/logs": {
    key: "/logs",
    title: "Event Lake",
    routeLabel: "Raw telemetry",
    purpose: "Read the unified event stream behind detections, hunts, and incident evidence.",
    controls: [
      {
        id: "filters",
        label: "Event filters",
        kind: "Input",
        what: "Source, severity, and free-text filters over EDR, identity, email, network, cloud, DNS, and firewall events.",
        how: "Filters narrow the raw stream without changing the underlying data. Use them to confirm a single event or isolate one source.",
        target: ".filter-bar",
      },
      {
        id: "table",
        label: "Event table",
        kind: "Table",
        what: "Timestamp, source, severity, host, user, process, action, and message.",
        how: "Click a row to inspect the full event. This is the raw evidence layer; Hunting is the analysis layer on top. Live-shift batches append new events at 10m, 30m, then every 45m.",
        target: ".table-wrap",
      },
    ],
    tip: "If an alert’s story does not make sense, drop into Event Lake and read the raw events around it.",
  },

  "/identity": {
    key: "/identity",
    title: "Identity",
    routeLabel: "Sign-in analytics",
    purpose: "Investigate authentication anomalies, MFA state, privileged users, and compromised accounts.",
    controls: [
      {
        id: "users",
        label: "Identity list",
        kind: "Table",
        what: "Users with risk, MFA posture, privilege, department, and last sign-in.",
        how: "Risk combines sign-in failures, impossible travel, MFA fatigue, and account privilege. Open a user to see the sign-in timeline.",
      },
      {
        id: "signins",
        label: "Sign-in evidence",
        kind: "Panel",
        what: "Application, IP, geo, device, result, MFA method, and reason.",
        how: "Compare a failed attempt with the eventual success. A success from a new geo or device after failures is the pattern to investigate.",
      },
      {
        id: "actions",
        label: "Identity response",
        kind: "Action",
        what: "Disable user, revoke sessions, and force a password reset.",
        how: "Revoke sessions stops active tokens. Reset invalidates the password. Disable blocks future authentication. Use the smallest action that contains the risk.",
      },
    ],
  },

  "/email": {
    key: "/email",
    title: "Email Security",
    routeLabel: "Phishing response",
    purpose: "Triage delivered messages, attachments, sender reputation, and mailbox actions.",
    controls: [
      {
        id: "queue",
        label: "Message queue",
        kind: "Table",
        what: "Sender, subject, recipients, verdict, delivery action, and attachments.",
        how: "Open a message to inspect headers, links, and attachment hashes. Delivered malicious mail is an exposure event, not just a gateway block.",
      },
      {
        id: "actions",
        label: "Mailbox actions",
        kind: "Action",
        what: "Purge a message, block a sender, and pivot the attachment hash to sandbox or intel.",
        how: "Purge removes the message from mailboxes. Block sender prevents repeat delivery. Hash pivots connect the message to endpoint execution.",
      },
    ],
  },

  "/network": {
    key: "/network",
    title: "Network",
    routeLabel: "Flows and DNS",
    purpose: "Inspect connections, beacon candidates, DNS patterns, and lateral movement.",
    controls: [
      {
        id: "flows",
        label: "Network flows",
        kind: "Table",
        what: "Source, destination, port, protocol, bytes, geo, ASN, and verdict.",
        how: "Look for periodic callbacks, rare destinations, high upload volume, and internal SMB traffic. Verdicts are evidence, not proof.",
      },
      {
        id: "beacons",
        label: "Beacon candidates",
        kind: "Panel",
        what: "Connections with regular timing or suspicious JA3 fingerprints.",
        how: "Open a candidate to see the timing pattern and the process that owns it. A beacon without a process is still a lead.",
      },
      {
        id: "pivot",
        label: "Hunt destination",
        kind: "Action",
        what: "Pivots a domain or IP into Threat Hunt.",
        how: "The query is prefilled for the destination so you can find every host that contacted it.",
      },
    ],
  },

  "/intel": {
    key: "/intel",
    title: "Threat Intel",
    routeLabel: "Indicators",
    purpose: "Enrich hashes, domains, IPs, and URLs and connect them to alerts and incidents.",
    controls: [
      {
        id: "search",
        label: "Indicator search",
        kind: "Input",
        what: "Search the local intelligence database by value, type, verdict, or campaign.",
        how: "Results include confidence, sources, passive DNS, WHOIS, linked alerts, and related indicators.",
      },
      {
        id: "add",
        label: "Add IOC",
        kind: "Action",
        what: "Submits a new indicator with a verdict and description.",
        how: "Analyst submissions appear with an analyst source and confidence. Use them for artifacts you have verified, not guesses.",
      },
      {
        id: "block",
        label: "Block indicator",
        kind: "Action",
        what: "Creates a block action for a hash, IP, or domain.",
        how: "Blocking creates a response action and an audit record. Confirm the indicator is actually malicious before blocking at scale.",
      },
    ],
  },

  "/vulnerabilities": {
    key: "/vulnerabilities",
    title: "Vulnerabilities",
    routeLabel: "Exposure management",
    purpose: "Prioritize CVEs by exploitability and asset criticality, then create remediation tickets.",
    controls: [
      {
        id: "table",
        label: "Vulnerability table",
        kind: "Table",
        what: "CVE, CVSS, EPSS, affected assets, exploitation status, and patch state.",
        how: "Priority combines severity, probability of exploitation, and the criticality of affected assets. A medium CVE on a crown-jewel host can outrank a critical CVE on a lab machine.",
      },
      {
        id: "actions",
        label: "Remediation actions",
        kind: "Action",
        what: "Create a ticket, mark patched, or accept risk.",
        how: "A ticket creates an auditable remediation record. Mark patched updates the asset state. Accept risk documents a deliberate exception; it does not fix the exposure.",
      },
    ],
  },

  "/academy/day": {
    key: "/academy/day",
    title: "Academy shift",
    routeLabel: "Day plan",
    purpose: "Run one 8-hour shift: read the briefing, complete the lab and queue, verify objectives, then end and score the day.",
    controls: [
      {
        id: "start",
        label: "Start Day / Pause shift",
        kind: "Action",
        what: "Starts or pauses the simulated clock for this day.",
        how: "The shift runs from 00:00 to 08:00 simulated. Alerts can surface as time advances. Starting the clock is not the same as completing the objectives.",
        target: '[data-guide="academy-start"]',
      },
      {
        id: "end",
        label: "End shift",
        kind: "Action",
        what: "Stops the clock and scores the day.",
        how: "Ending evaluates verified objectives and the quality of dispositions and containment. A partial shift keeps the next day locked.",
        target: '[data-guide="academy-end"]',
      },
      {
        id: "briefing",
        label: "Shift briefing",
        kind: "Panel",
        what: "The scenario, concepts, required tools, and shift window.",
        how: "Read the required tools first. If SIEM or SOAR is listed, endpoint actions alone will not complete the day.",
        target: '[data-guide="academy-briefing"]',
      },
      {
        id: "objectives",
        label: "Objectives",
        kind: "Panel",
        what: "The verified actions that complete the shift.",
        how: "Each objective links to the relevant console surface. The check appears when the underlying action is recorded, not when you open the page.",
        target: '[data-guide="academy-objectives"]',
      },
      {
        id: "debrief",
        label: "Debrief questions",
        kind: "Panel",
        what: "The after-action prompts for root cause, impact, and lessons.",
        how: "The debrief is part of the learning loop. Logging the review records that you completed it.",
        target: '[data-guide="academy-debrief"]',
      },
    ],
    tip: "The score is a byproduct of good decisions. Read the evidence, contain precisely, and document the reasoning.",
  },

  "/detections": {
    key: "/detections",
    title: "Detections",
    routeLabel: "Detection engineering",
    purpose: "Inspect, test, and tune the rules that create alerts.",
    controls: [
      {
        id: "create",
        label: "Create rule / New detection",
        kind: "Action",
        what: "Adds a detection rule with logic, severity, source, and ATT&CK mapping.",
        how: "New rules are tested against the event lake before they are trusted. A rule without a runbook is incomplete.",
        target: '[data-guide="detections-create"]',
      },
      {
        id: "table",
        label: "Detection library",
        kind: "Table",
        what: "Every rule with source, severity, fidelity, match count, and coverage.",
        how: "Open a rule to inspect logic, true/false positive rates, ATT&CK techniques, and its runbook. Edit or duplicate to iterate.",
        target: '[data-guide="detections-table"]',
      },
      {
        id: "coverage",
        label: "ATT&CK coverage",
        kind: "Panel",
        what: "The tactics and techniques covered by enabled detections.",
        how: "Coverage is calculated from rule mappings. Gaps are candidates for hunting or new detection work, not automatic failures.",
        target: '[data-guide="detections-coverage"]',
      },
    ],
    tip: "A detection is a product: logic, severity, test evidence, and a response procedure.",
  },

  "/playbooks": {
    key: "/playbooks",
    title: "Playbooks",
    routeLabel: "SOAR automation",
    purpose: "Automate repeatable response while keeping approvals and audit visible.",
    controls: [
      {
        id: "new",
        label: "New playbook",
        kind: "Action",
        what: "Creates a SOAR playbook with ordered steps and integrations.",
        how: "Steps can enrich, notify, contain, or wait for approval. The builder shows the step chain and the trigger.",
        target: '[data-guide="playbooks-new"]',
      },
      {
        id: "runs",
        label: "Executions",
        kind: "Table",
        what: "Run history with status, trigger, duration, and linked incident.",
        how: "Open a run to see step-level progress, approvals, failures, and retries. Cancel and retry are explicit controls, not hidden side effects.",
        target: '[data-guide="playbooks-runs"]',
      },
      {
        id: "approvals",
        label: "Approval gates",
        kind: "Action",
        what: "Pauses that require an analyst decision before a destructive step.",
        how: "Approve or reject each gate. The decision is written to the run and the audit ledger. Unattended destructive automation is intentionally not the default.",
      },
    ],
    tip: "Automation is scored on outcome and judgment. A fast wrong containment is still wrong.",
  },

  "/response": {
    key: "/response",
    title: "Response Center",
    routeLabel: "Action ledger",
    purpose: "Track every containment, collection, block, and account action with status and blast radius.",
    controls: [
      {
        id: "actions",
        label: "Response actions",
        kind: "Table",
        what: "The live ledger of every action requested in the simulation.",
        how: "Each row shows type, target, status, requester, time, and blast radius. Pending and running actions update as the simulation completes them.",
        target: '[data-guide="response-actions"]',
      },
      {
        id: "audit",
        label: "Audit trail",
        kind: "Panel",
        what: "An append-only record of analyst and system activity.",
        how: "Use it for handover and after-action review. Academy scoring reads from the same action history.",
      },
    ],
    tip: "Before a destructive action, read the blast radius. Isolation and quarantine are reversible; killing a critical process may not be.",
  },

  "/reports": {
    key: "/reports",
    title: "Reports",
    routeLabel: "Shift analytics",
    purpose: "Review performance, coverage, handover, and after-action evidence.",
    controls: [
      {
        id: "report",
        label: "Readiness report",
        kind: "Panel",
        what: "A summary of accuracy, containment precision, coverage, and throughput.",
        how: "The report is generated from scored actions and academy progress. Use it to choose the next skill to practice, not to chase a single number.",
        target: '[data-guide="reports-readiness"]',
      },
      {
        id: "handover",
        label: "Shift handover",
        kind: "Panel",
        what: "The open work and notes the next analyst needs.",
        how: "Handover is built from open alerts, incidents, and shift notes. Write notes for the next person, not for the scoring engine.",
        target: '[data-guide="reports-handover"]',
      },
    ],
  },

  "/settings": {
    key: "/settings",
    title: "Settings",
    routeLabel: "Preferences",
    purpose: "Control theme, density, motion, sound, hints, and simulation data.",
    controls: [
      {
        id: "appearance",
        label: "Appearance and density",
        kind: "View",
        what: "Dark or light theme and comfortable or compact density.",
        how: "Theme and density are stored locally. Compact density is useful on smaller screens; it does not remove information.",
        target: '[data-guide="settings-appearance"]',
      },
      {
        id: "hints",
        label: "Hints and guidance",
        kind: "View",
        what: "Controls contextual hints and the guided demo invitation.",
        how: "The guided demo can always be opened from the top bar. Turning hints off hides coaching prompts, not the underlying help.",
      },
      {
        id: "guide-reset",
        label: "Reset guide",
        kind: "Action",
        what: "Clears guided-path progress and restores the first-run invitation.",
        how: "The simulation state, academy progress, and analyst profile are untouched. Use it when replaying the onboarding with a new learner.",
        target: '[data-guide="settings-guide-reset"]',
      },
      {
        id: "reset",
        label: "Reset simulation",
        kind: "Action",
        what: "Restores the seeded enterprise and clears local progress.",
        how: "Reset is destructive and confirmed. Export anything you need from reports first. Guide progress is stored separately and survives a simulation reset.",
        target: '[data-guide="settings-reset"]',
      },
    ],
  },
};

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: "orient-nav",
    chapter: "Orient",
    route: "/dashboard",
    target: '[data-guide="nav"]',
    title: "Start with the map, not the queue",
    what: "The sidebar is organized by the work you are doing: Command, Investigate, Operate, Signals, and Manage.",
    how: "Command is the queue and cases. Investigate goes deep on hosts, sandbox, hunting, and raw events. Operate is detection, automation, intel, and exposure. Signals are identity, email, and network. Manage is response, learning, reports, and settings. Live counts tell you where work is waiting.",
  },
  {
    id: "orient-topbar",
    chapter: "Orient",
    route: "/dashboard",
    target: '[data-guide="topbar"]',
    title: "The top bar is shift control",
    what: "Search, simulation time, notifications, theme, analyst identity, and the guided demo live here.",
    how: "The clock starts and pauses the virtual shift. The bell carries alerts and case changes. The profile menu switches analysts or signs out. You can return to this guide at any time without losing your place.",
  },
  {
    id: "orient-command",
    chapter: "Orient",
    route: "/dashboard",
    target: '[data-guide="topbar-search"]',
    title: "Jump anywhere with ⌘K",
    what: "The global search is also the command palette.",
    how: "Type a page, hostname, alert ID, incident, or action. Enter opens the highlighted result. It is the fastest way to reach a known target, especially on a laptop.",
  },
  {
    id: "orient-kpis",
    chapter: "Orient",
    route: "/dashboard",
    target: '[data-guide="dashboard-kpis"]',
    title: "Read the shift in six numbers",
    what: "Open alerts, active incidents, endpoints at risk, SLA at risk, MTTD, and MTTR.",
    how: "These are live, derived metrics. Open alerts tell you workload; active incidents tell you correlation; endpoints at risk tell you exposure; SLA tells you urgency. MTTD and MTTR tell you whether the response process is improving, not just whether the queue is empty.",
  },
  {
    id: "orient-attention",
    chapter: "Orient",
    route: "/dashboard",
    target: '[data-guide="dashboard-attention"]',
    title: "Use Needs attention as the front door",
    what: "It is a prioritized short list of alerts that most deserve action now.",
    how: "The list combines severity, SLA pressure, and ownership. Click a row to open the full alert drawer, or use Triage next to start at the top. This is a better first move than opening the full queue and scanning randomly.",
  },
  {
    id: "triage-views",
    chapter: "Triage",
    route: "/alerts",
    target: '[data-guide="alerts-saved-views"]',
    title: "Views are saved decisions about scope",
    what: "All open, My queue, Critical unassigned, SLA at risk, New today, Flagged, Closed, and Everything.",
    how: "A view is a filter preset, not a separate dataset. My queue is your assigned work. Critical unassigned is the ownership gap. SLA at risk protects the response clock. Flagged is your return-to list. Start with a view, then narrow with search and filters.",
  },
  {
    id: "triage-table",
    chapter: "Triage",
    route: "/alerts",
    target: '[data-guide="alerts-table"]',
    title: "Read a row like an analyst",
    what: "Severity, alert title and metadata, entity, status, SLA, and owner.",
    how: "Confidence is separate from severity: a critical alert with low confidence may need one pivot before containment. Entity tells you where the signal lives. SLA tells you how long you have. The row click opens the drawer; J/K move, Enter opens, T triages, E escalates.",
  },
  {
    id: "triage-drawer",
    chapter: "Triage",
    route: "/alerts",
    activate: '[data-guide="alerts-table"] tbody tr',
    target: ".drawer",
    title: "The drawer is the evidence room",
    what: "It explains why the rule fired and gives you the evidence, entities, and actions for one alert.",
    how: "Start with Why this fired and the triggering event. Pivot to the host, process, user, hash, IP, or domain. Then assign, escalate, create an IOC, or close with a disposition. A close without evidence may be scored as a wrong benign, so document the reasoning.",
  },
  {
    id: "endpoint-actions",
    chapter: "Investigate",
    route: "/endpoints/EP-014",
    target: '[data-guide="endpoint-actions"]',
    title: "Response belongs next to evidence",
    what: "Isolate host, collect forensics, live shell, scan, and hunt.",
    how: "Isolation removes user traffic but keeps the management channel open. Forensics is read-only and preserves evidence. The live shell is audited. Scan refreshes hygiene. Hunt moves the question into the query console. Choose the smallest action that answers the question.",
  },
  {
    id: "endpoint-shell",
    chapter: "Investigate",
    route: "/endpoints/EP-014",
    activate: '[data-guide="endpoint-live-shell"]',
    target: '[data-guide="remote-shell"]',
    title: "A shell with a paper trail",
    what: "The live shell is a simulated remote response session for the selected host.",
    how: "Type help to see supported commands. ps shows process state, netstat shows connections, systeminfo shows the agent and OS, ls and cat inspect files, and ↑/↓ replay history. The session is marked audited, so treat every command as part of the case record.",
  },
  {
    id: "sandbox-queue",
    chapter: "Detonate",
    route: "/sandbox",
    target: '[data-guide="sandbox-queue"]',
    title: "The sandbox queue is your artifact inbox",
    what: "Recent detonations with file, verdict, family, host, score, and analysis time.",
    how: "Filter by verdict or search a file, hash, family, or host. A pulsing Analyzing row is still running. Select a row to read its report; use Detonate sample to submit a new artifact.",
  },
  {
    id: "sandbox-report",
    chapter: "Detonate",
    route: "/sandbox",
    target: '[data-guide="sandbox-report"]',
    title: "A report is a behavior story",
    what: "The verdict score, behavior chain, dropped files, network callbacks, signatures, ATT&CK mapping, indicators, and guest capture.",
    how: "Do not stop at the score. Follow the chain from execution to persistence to callback. Then decide: block the hash, add the IOC to intel, open the endpoint, or hunt the callback. Detonation creates evidence; containment is the next decision.",
  },
  {
    id: "respond-tabs",
    chapter: "Respond",
    route: "/incidents/INC-2021",
    target: '[data-guide="incident-tabs"]',
    title: "An incident is one case, many views",
    what: "Overview, Attack graph, Storyline, Assets, Alerts, Playbook, Notes, Evidence, Response, and Activity.",
    how: "Overview gives the executive summary and tasks. Attack graph shows relationships. Storyline gives chronology. Assets are scope. Alerts are linked detections. Playbook is automation. Notes are reasoning. Evidence is preservation. Response is the action ledger. Activity is the audit trail.",
  },
  {
    id: "respond-graph",
    chapter: "Respond",
    route: "/incidents/INC-2021",
    activate: '[data-guide="tab-attack-graph"]',
    target: '[data-guide="attack-graph"]',
    title: "Read the graph from entry to impact",
    what: "Six lanes: initial access, identity, endpoint, execution, command and control, and impact.",
    how: "Click a node to highlight its relationships. The inspector explains the evidence and offers a pivot to the endpoint, process, identity, detection, or hunt. Empty lanes are honest gaps, not decorative placeholders.",
  },
  {
    id: "hunt-query",
    chapter: "Respond",
    route: "/hunt",
    target: '[data-guide="hunt-query"]',
    title: "Hunt with a hypothesis",
    what: "A KQL-like query console over the unified event lake.",
    how: "Start from a template or write a predicate. Set the time range, run it with ⌘/Ctrl+Enter, inspect matches and the histogram, then save the hunt or promote it to a detection. A broad query is a search; a hunt has a question.",
  },
  {
    id: "academy-path",
    chapter: "Learn",
    route: "/academy",
    target: '[data-guide="academy-current"]',
    title: "The academy turns the console into a path",
    what: "Thirty 8-hour shifts across Foundations, Investigation, Response, and Mastery.",
    how: "Open the day, read the briefing, complete the lab and live queue, verify the objectives, then end the shift to score it. Week 1 is endpoint-first; Week 2 makes SIEM and SOAR mandatory. The console is the lab, not a separate quiz.",
  },
  {
    id: "finish",
    chapter: "Learn",
    route: "",
    title: "You know the core loop",
    what: "Orient, triage, investigate, detonate, respond, and document.",
    how: "Use This screen whenever a tab or button is unfamiliar. Start Day 1 from the academy for a guided shift, or use Threat Hunt and Sandbox for free practice. The guide remembers your progress and can be restarted at any time.",
    finish: true,
  },
];

export function guideScreenFor(pathname: string): GuideScreen {
  if (pathname.startsWith("/incidents/")) return GUIDE_SCREENS["/incidents/detail"];
  if (pathname.startsWith("/endpoints/")) return GUIDE_SCREENS["/endpoints/detail"];
  if (pathname.startsWith("/processes/")) return GUIDE_SCREENS["/processes"];
  if (pathname === "/learn") return GUIDE_SCREENS["/learn"];
  if (pathname === "/learn/assessment") return GUIDE_SCREENS["/learn/assessment"];
  if (pathname === "/learn/drill") return GUIDE_SCREENS["/learn/drill"];
  if (pathname.startsWith("/learn/lessons/")) return GUIDE_SCREENS["/learn/lesson"];
  if (pathname.startsWith("/learn/replays/")) return GUIDE_SCREENS["/learn/replay"];
  if (pathname.startsWith("/academy/")) return GUIDE_SCREENS["/academy/day"];
  return GUIDE_SCREENS[pathname] ?? GUIDE_SCREENS["*"];
}

export function routePath(route: string): string {
  return route.split("?")[0];
}
