// Aegis SOC — learning path, missions, skills, and career translation.

import type { LearningPathId, LearningState } from "./types";

export interface LearningPath {
  id: LearningPathId;
  role: string;
  title: string;
  promise: string;
  nextPath?: LearningPathId;
  tools: string[];
  outcomes: string[];
}

export interface MissionStep {
  id: string;
  title: string;
  instruction: string;
  why: string;
  route: string;
  selector?: string;
  activate?: string;
  activateText?: string;
  validate: string;
  hint: string;
}

export interface MissionDebrief {
  strength: string;
  correction: string;
  next: string;
  interview: string;
}

export interface Mission {
  id: string;
  pathId: LearningPathId;
  order: number;
  title: string;
  subtitle: string;
  minutes: number;
  difficulty: "foundation" | "investigation" | "response" | "leadership";
  assigner: string;
  outcome: string;
  why: string;
  success: string[];
  tools: string[];
  skills: string[];
  xp: number;
  route: string;
  steps: MissionStep[];
  debrief: MissionDebrief;
}

export const LEARNING_PATHS: Record<LearningPathId, LearningPath> = {
  "soc-analyst": {
    id: "soc-analyst",
    role: "SOC Analyst · Tier 1",
    title: "First Shift on the Queue",
    promise: "Learn how a SOC works, triage your first queue, and explain your decisions with evidence.",
    nextPath: "level-2",
    tools: ["CrowdStrike Falcon", "SentinelOne Singularity"],
    outcomes: [
      "Read an alert without panicking",
      "Pivot from alert to process evidence",
      "Choose a defensible disposition",
      "Contain the right host, not the loudest one",
      "Write a close note an interviewer would respect",
    ],
  },
  "level-2": {
    id: "level-2",
    role: "Level 2 Analyst",
    title: "Investigation and Hunting",
    promise: "Move from alert triage into hypothesis-driven investigation, hunting, detections, and SOAR.",
    nextPath: "ir-lead",
    tools: ["CrowdStrike Falcon", "SentinelOne Singularity", "Splunk", "Microsoft Sentinel"],
    outcomes: [
      "Hunt a beacon with a query",
      "Turn a hunt into a detection",
      "Investigate process and identity evidence",
      "Run an approval-gated playbook",
      "Contain precisely and document the chain",
    ],
  },
  "ir-lead": {
    id: "ir-lead",
    role: "Incident Response Lead",
    title: "Command the Case",
    promise: "Lead containment, coordinate SOAR, brief the business, and close with a defensible root cause.",
    tools: ["Palo Alto XSIAM", "CrowdStrike Falcon", "SentinelOne Singularity", "Splunk SOAR"],
    outcomes: [
      "Brief an incident from the attack graph",
      "Coordinate ransomware containment",
      "Run and approve playbook steps",
      "Reset identity exposure",
      "Close with root cause, lessons, and business impact",
    ],
  },
};

export const SKILLS: Record<string, { label: string; description: string }> = {
  triage: { label: "Alert triage", description: "Read the signal, decide the disposition, and move the queue." },
  evidence: { label: "Evidence reading", description: "Use process, network, identity, and file evidence before deciding." },
  process: { label: "Process ancestry", description: "Follow the parent-child chain to distinguish execution from noise." },
  containment: { label: "Containment precision", description: "Isolate the right host at the right time with the smallest necessary action." },
  documentation: { label: "Close-note quality", description: "Write a note that explains the evidence and the decision." },
  hunting: { label: "Threat hunting", description: "Ask a question, query the lake, and interpret the result." },
  investigation: { label: "Investigation", description: "Move from a signal to a scoped, evidence-backed conclusion." },
  "detection-engineering": { label: "Detection engineering", description: "Turn a finding into a testable, mapped detection." },
  soar: { label: "SOAR judgment", description: "Run automation, approve gated steps, and handle failures." },
  identity: { label: "Identity response", description: "Investigate sign-ins and contain compromised accounts." },
  "incident-command": { label: "Incident command", description: "Scope, contain, communicate, recover, and close a case." },
  communication: { label: "Handover and briefing", description: "Explain impact and next actions to another analyst or lead." },
  cloud: { label: "Cloud response", description: "Investigate access-key, IAM, and object-storage exposure." },
};

export const TOOL_TRANSLATIONS = [
  {
    local: "Alert Queue",
    falcon: "Alerts / Detections",
    singularity: "Singularity Alerts",
    xsiam: "Issues",
    splunk: "Enterprise Security notable events",
    sentinel: "Incidents / Analytics rules",
  },
  {
    local: "Process tree / process deep-dive",
    falcon: "Process Explorer",
    singularity: "Storyline / Deep Visibility",
    xsiam: "Causality / Process Explorer",
    splunk: "Endpoint process telemetry",
    sentinel: "DeviceProcessEvents",
  },
  {
    local: "Live shell",
    falcon: "Real Time Response (RTR)",
    singularity: "Remote Shell",
    xsiam: "Live Terminal",
    splunk: "Splunk SOAR action / endpoint integration",
    sentinel: "Live Response",
  },
  {
    local: "Attack graph",
    falcon: "Incident graph / Falcon Fusion",
    singularity: "Storyline graph",
    xsiam: "Causality analysis",
    splunk: "ES incident review / SOAR playbook",
    sentinel: "Incident graph / entity map",
  },
  {
    local: "Threat Hunt",
    falcon: "Event Search / LogScale",
    singularity: "Deep Visibility queries",
    xsiam: "XQL",
    splunk: "SPL",
    sentinel: "KQL",
  },
  {
    local: "Playbooks",
    falcon: "Fusion workflows",
    singularity: "Singularity Response / automation",
    xsiam: "Cortex XSOAR playbooks",
    splunk: "SOAR playbooks",
    sentinel: "Logic Apps / automation rules",
  },
];

export const MISSIONS: Mission[] = [
  {
    id: "first-alert",
    pathId: "soc-analyst",
    order: 1,
    title: "Your first queue decision",
    subtitle: "Triage the invoice alert and write a defensible close.",
    minutes: 7,
    difficulty: "foundation",
    assigner: "Maya Chen · Shift Lead",
    outcome: "Decide whether ALT-1001 is malicious, cite evidence, and close it correctly.",
    why: "It is your first shift, the alert is critical, and two similar alerts are waiting behind it.",
    success: ["Open the alert and read why it fired", "Inspect the WINWORD → PowerShell chain", "Claim the alert", "Write a close note", "Close as malicious"],
    tools: ["CrowdStrike Falcon → Process Explorer", "SentinelOne → Storyline"],
    skills: ["triage", "evidence", "process", "documentation"],
    xp: 90,
    route: "/alerts",
    steps: [
      {
        id: "open-alert",
        title: "Open the alert",
        instruction: "Find ALT-1001 in the queue and open the drawer.",
        why: "The title is a summary. The drawer contains the detection logic and triggering event.",
        route: "/alerts",
        selector: '[data-guide="alerts-table"]',
        activateText: "ALT-1001",
        validate: "alert.inspect:ALT-1001",
        hint: "Open the Alert Queue, scan the Alert column, and select the invoice alert.",
      },
      {
        id: "process-chain",
        title: "Check the parent chain",
        instruction: "Open the WINWORD.EXE process and inspect its parent and command line.",
        why: "A document reader spawning PowerShell is the story. The process page shows the exact command and lineage.",
        route: "/processes/PRC-014-03",
        selector: ".page-head",
        validate: "process.inspect:PRC-014-03",
        hint: "Use the process link in the alert drawer, or open /processes/PRC-014-03.",
      },
      {
        id: "claim",
        title: "Claim the alert",
        instruction: "Assign ALT-1001 to yourself.",
        why: "Ownership is a workflow commitment. It tells the SOC who is accountable for the investigation.",
        route: "/alerts",
        selector: ".drawer",
        activateText: "ALT-1001",
        validate: "alert.assign:ALT-1001",
        hint: "Open ALT-1001 and use Assign to me in the drawer footer.",
      },
      {
        id: "note",
        title: "Write the close note",
        instruction: "Add a note that cites the document, the script host, and the network callback.",
        why: "A future analyst, an auditor, or an interviewer should be able to reconstruct your reasoning.",
        route: "/alerts",
        selector: ".drawer",
        activateText: "ALT-1001",
        validate: "alert.note:ALT-1001",
        hint: "In the alert drawer, open Notes and write: document → WINWORD → PowerShell → stage2.dll → beacon.",
      },
      {
        id: "close",
        title: "Close with the right disposition",
        instruction: "Close ALT-1001 as malicious.",
        why: "The evidence supports a true positive. Closing it benign would hide an active intrusion.",
        route: "/alerts",
        selector: ".drawer",
        activateText: "ALT-1001",
        validate: "alert.close.correct:ALT-1001",
        hint: "Close the alert and choose malicious. The close note is your defense.",
      },
    ],
    debrief: {
      strength: "You followed the document-to-process chain instead of trusting the alert title.",
      correction: "A strong note names the parent-child relationship and the outbound destination, not just 'malicious alert'.",
      next: "The Evidence Chain mission will make your process evidence faster.",
      interview: "I triaged a phishing-to-loader alert by tracing WINWORD.EXE to encoded PowerShell, validating the process ancestry, and closing as malicious with a documented evidence chain.",
    },
  },
  {
    id: "evidence-chain",
    pathId: "soc-analyst",
    order: 2,
    title: "Build an evidence chain",
    subtitle: "Investigate one host like an analyst, not a scanner.",
    minutes: 6,
    difficulty: "foundation",
    assigner: "Maya Chen · Shift Lead",
    outcome: "Collect endpoint, process, autorun, and forensic evidence from EP-014.",
    why: "The second wave of alerts depends on whether this host is truly compromised. Get the evidence before the queue does.",
    success: ["Open the endpoint", "Inspect the malicious process", "Review autoruns", "Collect a forensic package"],
    tools: ["Falcon Process Explorer", "Singularity Storyline"],
    skills: ["evidence", "process", "containment"],
    xp: 80,
    route: "/endpoints/EP-014",
    steps: [
      {
        id: "open-endpoint",
        title: "Open the host",
        instruction: "Open EP-014 / WS-FIN-014.",
        why: "The endpoint page is the host's evidence hub: risk, processes, timeline, network, files, autoruns, and response.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-actions"]',
        validate: "endpoint.inspect:EP-014",
        hint: "Open Endpoints and select WS-FIN-014, or use /endpoints/EP-014.",
      },
      {
        id: "inspect-process",
        title: "Inspect the malicious child",
        instruction: "Open the PowerShell process in the process tree.",
        why: "The process page shows the command line, decoded script, hash, signer, prevalence, and network evidence.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-tabs"]',
        activate: '[data-guide="tab-processes"]',
        validate: "process.inspect:PRC-014-04",
        hint: "Open the Processes tab and select the PowerShell child of WINWORD.EXE.",
      },
      {
        id: "autoruns",
        title: "Check persistence",
        instruction: "Open the Autoruns tab and review the host's startup entries.",
        why: "Persistence tells you whether killing the process is enough or the host will re-infect.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-tabs"]',
        activate: '[data-guide="tab-autoruns"]',
        validate: "endpoint.autoruns:EP-014",
        hint: "Use the Autoruns tab inside the endpoint workspace.",
      },
      {
        id: "forensics",
        title: "Preserve the evidence",
        instruction: "Collect a forensic package from the host.",
        why: "Collection is read-only. It preserves memory and autorun evidence before a destructive action.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-actions"]',
        validate: "endpoint.forensics:EP-014",
        hint: "Use Collect forensics in the endpoint header.",
      },
    ],
    debrief: {
      strength: "You separated endpoint, process, and persistence evidence instead of relying on one signal.",
      correction: "A forensic package is not containment. Explain why you are collecting before you isolate.",
      next: "Contain the Right Host puts that evidence into a response decision.",
      interview: "I built an evidence chain on a compromised finance workstation: process ancestry, autorun persistence, and a read-only forensic package before containment.",
    },
  },
  {
    id: "contain-right-host",
    pathId: "soc-analyst",
    order: 3,
    title: "Contain the right host",
    subtitle: "Make a containment decision with blast radius in mind.",
    minutes: 6,
    difficulty: "response",
    assigner: "Maya Chen · Shift Lead",
    outcome: "Isolate EP-014 only after collecting evidence and documenting the decision.",
    why: "The host is critical and the user is active. Containment is necessary, but the order and note matter.",
    success: ["Open the host", "Collect the package", "Isolate the correct host", "Add a case note"],
    tools: ["Falcon RTR / containment", "SentinelOne disconnect"],
    skills: ["containment", "documentation", "incident-command"],
    xp: 100,
    route: "/endpoints/EP-014",
    steps: [
      {
        id: "open-host",
        title: "Confirm the host",
        instruction: "Open EP-014 and review its risk and active detections.",
        why: "Containment starts with identity and scope, not speed.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-actions"]',
        validate: "endpoint.inspect:EP-014",
        hint: "The host is WS-FIN-014 / EP-014 in the finance department.",
      },
      {
        id: "collect-first",
        title: "Collect before you cut",
        instruction: "Collect a forensic package.",
        why: "Isolation preserves the management channel, but collection protects memory and autoruns from later cleanup.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-actions"]',
        validate: "endpoint.forensics:EP-014",
        hint: "Collect forensics is in the endpoint header.",
      },
      {
        id: "isolate",
        title: "Isolate the host",
        instruction: "Isolate EP-014.",
        why: "The evidence supports active command-and-control on this host. Removing network access limits spread.",
        route: "/endpoints/EP-014",
        selector: '[data-guide="endpoint-actions"]',
        validate: "endpoint.isolate:EP-014",
        hint: "Use Isolate host and read the blast radius before confirming.",
      },
      {
        id: "document",
        title: "Document the decision",
        instruction: "Add a note to the linked incident or the alert explaining why you isolated.",
        why: "Containment without a recorded rationale is indistinguishable from a guess.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="incident-tabs"]',
        activate: '[data-guide="tab-notes"]',
        validate: "incident.note:INC-2001",
        hint: "Open INC-2001, go to Notes, and write the evidence and blast radius behind the isolation.",
      },
    ],
    debrief: {
      strength: "You contained the host and left a readable rationale.",
      correction: "Name the business impact of isolating a finance user's only workstation.",
      next: "Level 2 moves from one host to hunting the whole pattern.",
      interview: "I contained a compromised finance endpoint after collecting forensic evidence, and documented the blast radius and the reason for isolation in the incident.",
    },
  },
  {
    id: "hunt-beacon",
    pathId: "level-2",
    order: 1,
    title: "Hunt the beacon",
    subtitle: "Turn a single alert into an estate-wide question.",
    minutes: 7,
    difficulty: "investigation",
    assigner: "Alex Mercer · Tier 2",
    outcome: "Run a beacon hunt and save it for the next analyst.",
    why: "One beacon is an alert. A recurring callback pattern is an intrusion. Find the other hosts.",
    success: ["Open Threat Hunt", "Run the beacon template", "Inspect the results", "Save the hunt"],
    tools: ["Falcon Event Search", "Singularity Deep Visibility", "Splunk SPL", "Sentinel KQL"],
    skills: ["hunting", "evidence", "investigation"],
    xp: 110,
    route: "/hunt",
    steps: [
      {
        id: "open-hunt",
        title: "Open the query console",
        instruction: "Go to Threat Hunt and review the templates.",
        why: "Hunting starts with a hypothesis, not a broad search.",
        route: "/hunt",
        selector: '[data-guide="hunt-query"]',
        validate: "hunt.run",
        hint: "Use the Threat Hunt page and run a beacon or encoded PowerShell template.",
      },
      {
        id: "run-query",
        title: "Run the hypothesis",
        instruction: "Run a query and inspect the match count and histogram.",
        why: "The result count is not the finding. The pattern across hosts and time is.",
        route: "/hunt",
        selector: '[data-guide="hunt-run"]',
        validate: "hunt.run",
        hint: "Click Run query after loading a template. The Recent queries panel records the result.",
      },
      {
        id: "save",
        title: "Save the hunt",
        instruction: "Save the query with a descriptive name.",
        why: "A saved hunt is reusable evidence and a handover artifact.",
        route: "/hunt",
        selector: '[data-guide="hunt-save"]',
        validate: "hunt.save",
        hint: "Use Save hunt, name it for the hypothesis, and confirm.",
      },
    ],
    debrief: {
      strength: "You treated the hunt as a repeatable question rather than a one-off search.",
      correction: "A saved hunt should name the behavior, the scope, and the expected result.",
      next: "Signal to Detection turns this hunt into a durable rule.",
      interview: "I hunted beaconing across the estate with a scoped query, reviewed the distribution, and saved the hunt for repeatable detection.",
    },
  },
  {
    id: "signal-to-detection",
    pathId: "level-2",
    order: 2,
    title: "Turn a signal into a detection",
    subtitle: "Build, test, and map a rule.",
    minutes: 8,
    difficulty: "investigation",
    assigner: "Alex Mercer · Tier 2",
    outcome: "Create and test a detection tied to a real behavior.",
    why: "A hunt that lives only in your browser history does not protect the next shift.",
    success: ["Open Detections", "Create a rule", "Test it", "Review the coverage"],
    tools: ["Falcon custom IOAs", "Sentinel analytics rules", "Splunk correlation search"],
    skills: ["detection-engineering", "hunting"],
    xp: 120,
    route: "/detections",
    steps: [
      {
        id: "open-detections",
        title: "Open the detection library",
        instruction: "Review the existing rules and coverage.",
        why: "You need to know what already exists before adding another noisy rule.",
        route: "/detections",
        selector: '[data-guide="detections-table"]',
        validate: "detection.coverage",
        hint: "Open Detections and review the table and ATT&CK coverage.",
      },
      {
        id: "create-rule",
        title: "Create the rule",
        instruction: "Create a detection from the beacon or process behavior you investigated.",
        why: "The rule should encode the behavior, not a single hash.",
        route: "/detections",
        selector: '[data-guide="detections-create"]',
        validate: "rule.create",
        hint: "Use New detection, provide a name and query, and save.",
      },
      {
        id: "test-rule",
        title: "Test against the lake",
        instruction: "Run the rule test and inspect matches.",
        why: "Untested logic is a guess. The test shows whether the rule fires on the intended events.",
        route: "/detections",
        selector: '[data-guide="detections-table"]',
        validate: "rule.test",
        hint: "Open the rule and use the test control.",
      },
    ],
    debrief: {
      strength: "You moved from a one-off hunt to durable logic.",
      correction: "A rule without a severity, ATT&CK mapping, and runbook is not operational.",
      next: "In the Level 2 path, run the playbook that responds to this class of alert.",
      interview: "I converted a beacon hunt into a tested detection with ATT&CK mapping and a runbook, then reviewed the coverage gap it closed.",
    },
  },
  {
    id: "identity-response",
    pathId: "level-2",
    order: 3,
    title: "Contain an identity",
    subtitle: "Investigate sign-ins, revoke sessions, and reset access.",
    minutes: 7,
    difficulty: "response",
    assigner: "Priya Nair · Tier 1",
    outcome: "Respond to the macOS infostealer's identity exposure.",
    why: "The endpoint is contained, but the stolen browser sessions may still be valid.",
    success: ["Open the user", "Review sign-in evidence", "Revoke sessions", "Reset the password"],
    tools: ["Entra ID / Okta", "Falcon Identity", "Singularity Identity"],
    skills: ["identity", "containment", "evidence"],
    xp: 100,
    route: "/identity",
    steps: [
      {
        id: "open-user",
        title: "Open the affected identity",
        instruction: "Open Maya Chen in Identity.",
        why: "The endpoint story and the identity story must be connected before you reset access.",
        route: "/identity",
        selector: ".table-wrap",
        activateText: "Maya Chen",
        validate: "user.inspect:USR-031",
        hint: "Search or scan the identity list for Maya Chen and open the row.",
      },
      {
        id: "review-signins",
        title: "Review the sign-ins",
        instruction: "Inspect the sign-in timeline and MFA state.",
        why: "A revoked session without understanding the new device or location is only half a response.",
        route: "/identity",
        selector: ".drawer",
        activateText: "Maya Chen",
        validate: "user.inspect:USR-031",
        hint: "The user drawer shows application, IP, geo, device, result, and MFA.",
      },
      {
        id: "revoke",
        title: "Revoke sessions",
        instruction: "Revoke the user's active sessions.",
        why: "Stolen browser tokens can outlive a password change. Revocation closes the active access.",
        route: "/identity",
        selector: ".drawer",
        activateText: "Maya Chen",
        validate: "identity.revoke:USR-031",
        hint: "Use Revoke sessions in the user drawer footer.",
      },
      {
        id: "reset",
        title: "Reset the password",
        instruction: "Force a credential reset for the user.",
        why: "After credential theft, the old password is compromised even if it looks normal.",
        route: "/identity",
        selector: ".drawer",
        activateText: "Maya Chen",
        validate: "identity.reset:USR-031",
        hint: "Use Reset password in the user drawer footer.",
      },
    ],
    debrief: {
      strength: "You treated identity as part of the incident, not a side quest.",
      correction: "A session revoke without a password reset leaves the credential exposure open.",
      next: "The SOAR mission shows how to package this response into an approved playbook.",
      interview: "I contained a macOS infostealer's identity exposure by reviewing sign-ins, revoking active sessions, and forcing a credential reset.",
    },
  },
  {
    id: "run-playbook",
    pathId: "level-2",
    order: 4,
    title: "Run the response playbook",
    subtitle: "Operate SOAR with an approval gate.",
    minutes: 7,
    difficulty: "response",
    assigner: "Marcus Cole · IR Lead",
    outcome: "Run, inspect, and approve a response playbook.",
    why: "The next shift should not repeat manual steps. Automation must be visible and attributable.",
    success: ["Open the incident", "Run the recommended playbook", "Inspect the steps", "Handle an approval"],
    tools: ["Falcon Fusion", "Cortex XSOAR", "Splunk SOAR", "Sentinel Logic Apps"],
    skills: ["soar", "incident-command"],
    xp: 120,
    route: "/incidents/INC-2001",
    steps: [
      {
        id: "open-incident",
        title: "Open the case",
        instruction: "Open INC-2001 and review the recommended playbook.",
        why: "Automation must be tied to a case, scope, and owner.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="incident-playbook"]',
        validate: "incident.inspect:INC-2001",
        hint: "Open Incidents and select INC-2001.",
      },
      {
        id: "run-playbook",
        title: "Run the playbook",
        instruction: "Start the recommended credential-theft playbook.",
        why: "The run creates a visible step chain and an audit trail.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="incident-playbook"]',
        validate: "playbook.run:PB-003",
        hint: "Use Run recommended playbook in the incident header.",
      },
      {
        id: "approve",
        title: "Approve the gated step",
        instruction: "Inspect the run and approve a waiting step.",
        why: "Approval is the human control on destructive automation.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="tab-playbook"]',
        activate: '[data-guide="tab-playbook"]',
        validate: "playbook.approve",
        hint: "Open the Playbook tab and approve the waiting step.",
      },
    ],
    debrief: {
      strength: "You treated automation as a supervised workflow, not a magic button.",
      correction: "The approval decision is part of the evidence. Record why you approved it.",
      next: "In the IR Lead path, you will own the whole case and close it.",
      interview: "I ran an approval-gated credential-theft playbook, inspected its step outputs, and made an explicit human approval decision with a full audit trail.",
    },
  },
  {
    id: "incident-brief",
    pathId: "ir-lead",
    order: 1,
    title: "Brief the incident",
    subtitle: "Read the case, scope it, and leave a command note.",
    minutes: 6,
    difficulty: "leadership",
    assigner: "Marcus Cole · IR Lead",
    outcome: "Produce a concise case brief on INC-2001.",
    why: "A lead's first job is not clicking. It is understanding scope and telling the team what matters.",
    success: ["Open the case", "Review the attack graph and storyline", "Add a note", "Complete one response task"],
    tools: ["XSIAM causality", "Falcon incident graph", "Sentinel incident graph"],
    skills: ["incident-command", "communication"],
    xp: 130,
    route: "/incidents/INC-2001",
    steps: [
      {
        id: "open-case",
        title: "Open the case",
        instruction: "Open INC-2001 and read the summary and scope.",
        why: "Scope, severity, and ownership come before containment.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="incident-tabs"]',
        validate: "incident.inspect:INC-2001",
        hint: "Open Incidents and select INC-2001.",
      },
      {
        id: "read-graph",
        title: "Read the attack graph",
        instruction: "Open the Attack graph tab and inspect one node.",
        why: "The graph shows how identity, endpoint, execution, and impact connect.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="attack-graph"]',
        activate: '[data-guide="tab-attack-graph"]',
        validate: "incident.graph:INC-2001",
        hint: "Open the Attack graph tab and click a node in the inspector.",
      },
      {
        id: "command-note",
        title: "Write the command note",
        instruction: "Add an incident note with scope, hypothesis, and next action.",
        why: "The team cannot execute a plan that only exists in your head.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="incident-tabs"]',
        activate: '[data-guide="tab-notes"]',
        validate: "incident.note:INC-2001",
        hint: "Open Notes and write: scope, confidence, containment recommendation, next check.",
      },
      {
        id: "task",
        title: "Commit the team to a task",
        instruction: "Complete one response task.",
        why: "A task turns a brief into accountable work.",
        route: "/incidents/INC-2001",
        selector: '[data-guide="incident-tasks"]',
        validate: "incident.task:INC-2001",
        hint: "Use the Response tasks checklist in the Overview tab.",
      },
    ],
    debrief: {
      strength: "You established scope and a next action before action.",
      correction: "A brief without an owner and a due time is still incomplete.",
      next: "Ransomware Response puts you in command of a time-critical containment.",
      interview: "I briefed a critical phishing-to-lateral-movement case by reading the attack graph, stating scope and confidence, and assigning the next containment task.",
    },
  },
  {
    id: "ransomware-response",
    pathId: "ir-lead",
    order: 2,
    title: "Command ransomware containment",
    subtitle: "Run the response, isolate the host, and protect the business.",
    minutes: 9,
    difficulty: "leadership",
    assigner: "Marcus Cole · IR Lead",
    outcome: "Contain INC-2002 and execute the ransomware playbook.",
    why: "Encryption is active. The file server is critical, backups are unknown, and the clock is running.",
    success: ["Open the case", "Run the ransomware playbook", "Isolate the server", "Complete a containment task"],
    tools: ["XSIAM / XSOAR", "Falcon containment", "SOAR playbook"],
    skills: ["incident-command", "containment", "soar"],
    xp: 140,
    route: "/incidents/INC-2002",
    steps: [
      {
        id: "open-case",
        title: "Open the ransomware case",
        instruction: "Open INC-2002 and review impact and scope.",
        why: "Containment without scope can miss the backup tier or the source host.",
        route: "/incidents/INC-2002",
        selector: '[data-guide="incident-tabs"]',
        validate: "incident.inspect:INC-2002",
        hint: "Open INC-2002 in Incidents.",
      },
      {
        id: "playbook",
        title: "Run the ransomware playbook",
        instruction: "Start the recommended ransomware response.",
        why: "The playbook packages containment, evidence preservation, and notification.",
        route: "/incidents/INC-2002",
        selector: '[data-guide="incident-playbook"]',
        validate: "playbook.run:PB-002",
        hint: "Use Run recommended playbook in the incident header.",
      },
      {
        id: "isolate",
        title: "Isolate the file server",
        instruction: "Isolate EP-031 / SRV-FILE-031.",
        why: "Active encryption on a critical file server requires immediate network containment.",
        route: "/endpoints/EP-031",
        selector: '[data-guide="endpoint-actions"]',
        validate: "endpoint.isolate:EP-031",
        hint: "Open SRV-FILE-031 and isolate the host.",
      },
      {
        id: "task",
        title: "Commit the containment task",
        instruction: "Complete a containment task on the incident.",
        why: "The case record must show the team's actions, not just your memory.",
        route: "/incidents/INC-2002",
        selector: '[data-guide="incident-tasks"]',
        validate: "incident.task:INC-2002",
        hint: "Open the Overview tab and check the emergency isolation or backup task.",
      },
    ],
    debrief: {
      strength: "You prioritized containment and evidence while keeping the case record current.",
      correction: "Backup integrity and business notification belong in the first lead brief, not after containment.",
      next: "Close the Mac Case tests your ability to finish identity cleanup and close-out.",
      interview: "I led ransomware containment by opening the case, running the response playbook, isolating the encrypted file server, and recording the containment tasks.",
    },
  },
  {
    id: "close-mac-case",
    pathId: "ir-lead",
    order: 3,
    title: "Close the Mac case",
    subtitle: "Finish identity cleanup and write the close-out.",
    minutes: 8,
    difficulty: "leadership",
    assigner: "Marcus Cole · IR Lead",
    outcome: "Clear the identity exposure, close INC-2003, and state the root cause.",
    why: "The endpoint is contained but stolen credentials are still a business risk. Finish the case.",
    success: ["Open the case", "Revoke sessions", "Reset credentials", "Close with root cause and lessons"],
    tools: ["Identity provider", "XSIAM case management", "SOAR close-out"],
    skills: ["identity", "incident-command", "communication"],
    xp: 140,
    route: "/incidents/INC-2003",
    steps: [
      {
        id: "open-case",
        title: "Open the Mac case",
        instruction: "Open INC-2003 and review the identity exposure.",
        why: "The infostealer is an identity incident as much as an endpoint incident.",
        route: "/incidents/INC-2003",
        selector: '[data-guide="incident-tabs"]',
        validate: "incident.inspect:INC-2003",
        hint: "Open INC-2003 in Incidents.",
      },
      {
        id: "revoke",
        title: "Revoke the stolen sessions",
        instruction: "Open Maya Chen and revoke active sessions.",
        why: "Browser tokens can remain valid after the endpoint is isolated.",
        route: "/identity",
        selector: ".drawer",
        activateText: "Maya Chen",
        validate: "identity.revoke:USR-031",
        hint: "Open Identity, select Maya Chen, and use Revoke sessions.",
      },
      {
        id: "reset",
        title: "Reset the credential",
        instruction: "Force a password reset for the user.",
        why: "The password must be treated as compromised.",
        route: "/identity",
        selector: ".drawer",
        activateText: "Maya Chen",
        validate: "identity.reset:USR-031",
        hint: "Use Reset password in the user drawer.",
      },
      {
        id: "close",
        title: "Close with root cause",
        instruction: "Close INC-2003 with classification, root cause, and lessons.",
        why: "A case is not learned from until the root cause and correction are written down.",
        route: "/incidents/INC-2003",
        selector: '[data-guide="incident-close"]',
        validate: "incident.close:INC-2003",
        hint: "Use Close incident and complete the classification, root cause, and lessons fields.",
      },
    ],
    debrief: {
      strength: "You finished the identity work instead of stopping at endpoint containment.",
      correction: "The close-out should state the root cause, the exposure window, and the detection improvement.",
      next: "You have completed the IR Lead launch path. Export the portfolio and review your weakest skill.",
      interview: "I closed a macOS infostealer case by revoking stolen sessions, resetting credentials, and documenting the root cause and lessons learned.",
    },
  },
  {
    id: "ai-agent-response",
    pathId: "level-2",
    order: 5,
    title: "Contain the AI agent incident",
    subtitle: "A trusted assistant became the exfiltration path.",
    minutes: 8,
    difficulty: "response",
    assigner: "Marcus Cole · IR Lead",
    outcome: "Contain INC-2102, revoke the AI connector, and document the data exposure.",
    why: "The endpoint is clean, but the connector and OAuth token still have access. Contain the agent, not just the laptop.",
    success: ["Open the AI case", "Review the attack graph", "Run the AI response playbook", "Revoke the identity sessions", "Document the exposure"],
    tools: ["AI gateway audit", "Entra ID / Okta", "XSIAM / XSOAR"],
    skills: ["identity", "incident-command", "cloud", "soar"],
    xp: 140,
    route: "/incidents/INC-2102",
    steps: [
      {
        id: "open-case",
        title: "Open the AI case",
        instruction: "Open INC-2102 and review the prompt and connector scope.",
        why: "The endpoint may be clean. The gateway, connector, and data access are the evidence.",
        route: "/incidents/INC-2102",
        selector: '[data-guide="incident-tabs"]',
        validate: "incident.inspect:INC-2102",
        hint: "Open Incidents and select the AI assistant incident.",
      },
      {
        id: "graph",
        title: "Read the attack graph",
        instruction: "Open the Attack graph tab and inspect the AI gateway node.",
        why: "The graph connects the user, endpoint, prompt, connector, vector store, and webhook.",
        route: "/incidents/INC-2102",
        selector: '[data-guide="attack-graph"]',
        activate: '[data-guide="tab-attack-graph"]',
        validate: "incident.graph:INC-2102",
        hint: "Use the Attack graph tab and click a node to inspect the path.",
      },
      {
        id: "playbook",
        title: "Run the AI response playbook",
        instruction: "Start the recommended AI Agent Incident Response playbook.",
        why: "It sequences connector suspension, evidence preservation, data scoping, and notification.",
        route: "/incidents/INC-2102",
        selector: '[data-guide="incident-playbook"]',
        validate: "playbook.run:PB-013",
        hint: "Use Run recommended playbook in the incident header.",
      },
      {
        id: "revoke",
        title: "Revoke the identity sessions",
        instruction: "Open Maya Chen and revoke active sessions.",
        why: "The connector token is tied to an identity. Revocation closes the access path.",
        route: "/identity",
        selector: ".drawer",
        activateText: "Maya Chen",
        validate: "identity.revoke:USR-031",
        hint: "Open Identity, select Maya Chen, and revoke sessions.",
      },
      {
        id: "note",
        title: "Document the exposure",
        instruction: "Add an incident note with data scope, connector scope, and next action.",
        why: "An AI incident without a data-owner record is not a complete response.",
        route: "/incidents/INC-2102",
        selector: '[data-guide="incident-tabs"]',
        activate: '[data-guide="tab-notes"]',
        validate: "incident.note:INC-2102",
        hint: "Open Notes on INC-2102 and document the 42 MB response, connector scopes, and data owner.",
      },
    ],
    debrief: {
      strength: "You followed the data path through the AI connector instead of stopping at the endpoint.",
      correction: "Name the exposed data owner and the connector scopes in the incident note.",
      next: "Review the AI gateway evidence and the Shadow: AI agent data leak replay.",
      interview: "I contained an AI assistant data leak by preserving the prompt and tool-call transcript, revoking the OAuth token and sessions, scoping the exposed documents, and documenting the data owner response.",
    },
  },
];

export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(MISSIONS.map((mission) => [mission.id, mission]));

export function missionsForPath(pathId: LearningPathId): Mission[] {
  return MISSIONS.filter((mission) => mission.pathId === pathId).sort((a, b) => a.order - b.order);
}

export function nextMission(pathId: LearningPathId, completed: string[]): Mission | undefined {
  return missionsForPath(pathId).find((mission) => !completed.includes(mission.id));
}

export function activeMission(learning: LearningState): Mission | undefined {
  return learning.activeMissionId ? MISSION_BY_ID[learning.activeMissionId] : undefined;
}

export function currentStep(learning: LearningState): MissionStep | undefined {
  const mission = activeMission(learning);
  return mission?.steps[learning.stepIndex];
}

export function skillPercent(evidence: number): number {
  return Math.max(0, Math.min(100, Math.round((evidence / 3) * 100)));
}

export function recommendedMission(learning: LearningState): Mission | undefined {
  if (learning.activeMissionId) return MISSION_BY_ID[learning.activeMissionId];
  return nextMission(learning.pathId, learning.completedMissions);
}

export function pathForAfter(pathId: LearningPathId): LearningPath | undefined {
  const next = LEARNING_PATHS[pathId].nextPath;
  return next ? LEARNING_PATHS[next] : undefined;
}
