// Aegis SOC — guided lessons and shadow replays.
// Lessons teach one concept with a live example and a retrieval question.
// Shadow replays show an analyst decision path with pause points.

import type { LearningPathId } from "./types";

export interface RetrievalOption {
  id: string;
  label: string;
  feedback: string;
}

export interface RetrievalQuestion {
  prompt: string;
  options: RetrievalOption[];
  correctId: string;
  explanation: string;
}

export interface LessonSection {
  title: string;
  body: string;
  bullets?: string[];
}

export interface GuidedLesson {
  id: string;
  pathId: LearningPathId;
  title: string;
  subtitle: string;
  minutes: number;
  skills: string[];
  tools: string[];
  why: string;
  sections: LessonSection[];
  example: {
    title: string;
    body: string;
    evidence: string[];
  };
  question: RetrievalQuestion;
  interview: string;
  xp: number;
  nextMissionId?: string;
}

export interface ShadowFrame {
  id: string;
  time: string;
  title: string;
  detail: string;
  evidence: string[];
  analystAction: string;
  question?: RetrievalQuestion;
}

export interface ShadowReplay {
  id: string;
  pathId: LearningPathId;
  title: string;
  subtitle: string;
  minutes: number;
  caseLabel: string;
  skills: string[];
  tools: string[];
  intro: string;
  frames: ShadowFrame[];
  debrief: {
    takeaway: string;
    correction: string;
    interview: string;
  };
  xp: number;
  nextMissionId?: string;
}

export const GUIDED_LESSONS: GuidedLesson[] = [
  {
    id: "soc-shift",
    pathId: "soc-analyst",
    title: "How a SOC shift actually works",
    subtitle: "The six-step loop behind every alert, case, and containment.",
    minutes: 2,
    skills: ["triage", "evidence"],
    tools: ["Falcon Alerts", "Singularity Alerts"],
    why: "The console is dense. The shift is a repeatable loop, not a list of buttons.",
    sections: [
      {
        title: "A SOC is a decision pipeline",
        body: "Alerts are signals. An analyst turns a signal into a decision: investigate, contain, escalate, close, or hand over. The tool is the workspace, not the job.",
        bullets: ["Notice → orient → investigate → decide → act → document", "Every action is evidence for the next analyst", "Speed matters, but defensibility matters more"],
      },
      {
        title: "The queue is not the work",
        body: "The queue tells you what needs attention. The work is reading the evidence, choosing a disposition, and leaving a record that someone else can trust.",
      },
    ],
    example: {
      title: "The invoice alert in this simulation",
      body: "ALT-1001 is a critical alert. A novice sees the title and wants to close it. An analyst sees WINWORD.EXE spawning encoded PowerShell and follows the chain.",
      evidence: ["ALT-1001 · critical · 96% confidence", "WINWORD.EXE → PowerShell → rundll32", "cdn-updatesync.com · 185.234.72.19"],
    },
    question: {
      prompt: "You open a critical alert. What is your first job?",
      options: [
        { id: "close", label: "Close it quickly so the queue looks clean", feedback: "Speed without evidence is a quality failure. The queue is not the outcome." },
        { id: "read", label: "Read why it fired and inspect the evidence", feedback: "Correct. The detection logic and triggering telemetry tell you what the alert actually means." },
        { id: "isolate", label: "Isolate the host immediately", feedback: "Containment may be needed, but not before you understand what you are containing." },
      ],
      correctId: "read",
      explanation: "The loop starts with evidence. The disposition and containment come after the evidence supports them.",
    },
    interview: "I follow a repeatable SOC loop: read why the detection fired, pivot to evidence, decide the disposition, act with the smallest necessary containment, and document the reasoning.",
    xp: 25,
    nextMissionId: "first-alert",
  },
  {
    id: "severity-confidence",
    pathId: "soc-analyst",
    title: "Severity is urgency. Confidence is evidence.",
    subtitle: "Why a critical alert can still need one more pivot.",
    minutes: 2,
    skills: ["triage", "evidence"],
    tools: ["Falcon Alerts", "Sentinel incidents"],
    why: "Novices often treat severity and confidence as the same number. They answer different questions.",
    sections: [
      {
        title: "Two different questions",
        body: "Severity asks: how bad could this be if true? Confidence asks: how much do we trust the detection? A critical/high alert with low confidence is a request for evidence, not an automatic containment.",
      },
      {
        title: "The decision matrix",
        body: "High severity + high confidence: act and contain. High severity + low confidence: pivot first. Low severity + high confidence: document and close. Low severity + low confidence: tune or dismiss with a note.",
        bullets: ["Never close on title alone", "Never contain on severity alone", "Confidence is a property of the signal, not the attacker"],
      },
    ],
    example: {
      title: "A critical alert with 42% confidence",
      body: "The detection is a generic PowerShell rule. The command looks suspicious, but the parent is an approved IT management tool. The next move is process and command-line validation, not isolation.",
      evidence: ["Critical severity", "42% confidence", "Parent: approved RMM agent", "Command: encoded inventory script"],
    },
    question: {
      prompt: "A critical alert has 42% confidence and an approved RMM parent. What do you do first?",
      options: [
        { id: "isolate", label: "Isolate the host because the severity is critical", feedback: "Too aggressive. You would cause business impact on an unconfirmed signal." },
        { id: "pivot", label: "Inspect the command line and parent evidence before deciding", feedback: "Correct. Confidence is low, so the next step is evidence." },
        { id: "close", label: "Close it as benign because confidence is below 50%", feedback: "Confidence is not a disposition. You need evidence." },
      ],
      correctId: "pivot",
      explanation: "Severity sets urgency. Confidence sets how much investigation the signal needs before action.",
    },
    interview: "I separate severity from confidence: a critical/low-confidence alert gets a focused evidence pivot before containment, while a high-confidence critical gets immediate action.",
    xp: 25,
    nextMissionId: "first-alert",
  },
  {
    id: "process-tree",
    pathId: "soc-analyst",
    title: "Read a process tree like an analyst",
    subtitle: "Parent, child, command line, and the story they tell.",
    minutes: 3,
    skills: ["process", "evidence"],
    tools: ["Falcon Process Explorer", "Singularity Storyline"],
    why: "The process tree is the fastest way to distinguish execution from noise.",
    sections: [
      {
        title: "Start with the parent",
        body: "A process is rarely malicious in isolation. The parent tells you how it got there: a user click, a service, a scheduled task, a document, or another process.",
      },
      {
        title: "Follow the child chain",
        body: "WINWORD → PowerShell → rundll32 → beacon is a story. Each child adds intent. The command line and network connection complete it.",
        bullets: ["Document reader spawning a script host is high-signal", "Encoded commands are a lead, not a verdict", "A signed binary can be malicious in context"],
      },
    ],
    example: {
      title: "WINWORD.EXE → PowerShell → rundll32",
      body: "WINWORD opens an invoice DOCM. PowerShell downloads stage2.dll. rundll32 loads it. The process tree shows the execution path in one view.",
      evidence: ["WINWORD.EXE · PID 6120", "powershell.exe · encoded command", "rundll32.exe · wupdate.dll", "explorer.exe · injected thread"],
    },
    question: {
      prompt: "Which parent-child pair is the strongest signal of malicious execution?",
      options: [
        { id: "explorer", label: "explorer.exe → chrome.exe", feedback: "Normal user behavior. Not enough evidence." },
        { id: "office", label: "WINWORD.EXE → powershell.exe with an encoded command", feedback: "Correct. A document reader spawning an encoded script host is a classic execution chain." },
        { id: "svc", label: "services.exe → svchost.exe", feedback: "Normal Windows service behavior. Context could change it, but this pair alone is not suspicious." },
      ],
      correctId: "office",
      explanation: "The parent-child relationship is the signal. Office applications spawning PowerShell is a known execution pattern.",
    },
    interview: "I use process ancestry before hashes: a document reader spawning encoded PowerShell is more meaningful than an isolated file reputation result.",
    xp: 30,
    nextMissionId: "evidence-chain",
  },
  {
    id: "containment",
    pathId: "soc-analyst",
    title: "Containment is a business decision",
    subtitle: "The smallest action that stops spread without destroying evidence.",
    minutes: 2,
    skills: ["containment", "documentation"],
    tools: ["Falcon RTR / containment", "Singularity Disconnect"],
    why: "Isolation is easy to click and hard to justify if you skip evidence and blast radius.",
    sections: [
      {
        title: "Contain the risk, not the emotion",
        body: "Isolation removes network access. It does not remove the process, the persistence, or the stolen credentials. Decide what you are trying to stop before choosing the action.",
      },
      {
        title: "Order matters",
        body: "Collect volatile evidence before destructive cleanup. Preserve the management channel. Document the business impact and the condition for release.",
        bullets: ["Collect memory and autoruns before reimage", "Isolation preserves the management channel", "Release requires a verified containment state"],
      },
    ],
    example: {
      title: "A finance workstation with an active beacon",
      body: "WS-FIN-014 has a high-confidence C2 callback. The user is active and the host is critical. Collect the forensic package, isolate the host, and record why.",
      evidence: ["Critical risk", "Active C2 callback", "Critical business user", "Forensic package collected"],
    },
    question: {
      prompt: "You are about to isolate a critical finance workstation. What should happen first?",
      options: [
        { id: "isolate", label: "Isolate immediately; evidence can wait", feedback: "You may lose volatile memory and autorun evidence. Containment is urgent, but collection is fast." },
        { id: "collect", label: "Collect a forensic package, then isolate", feedback: "Correct. Preserve evidence while keeping the management channel available." },
        { id: "close", label: "Close the alert and monitor", feedback: "An active beacon on a critical host is not a monitor-only situation." },
      ],
      correctId: "collect",
      explanation: "Collection is read-only and fast. It protects the evidence you will need for eradication and review.",
    },
    interview: "I treat containment as a business decision: collect volatile evidence first, isolate the smallest necessary scope, preserve the management channel, and document blast radius and release criteria.",
    xp: 30,
    nextMissionId: "contain-right-host",
  },
  {
    id: "ai-agent-risk",
    pathId: "level-2",
    title: "When an AI agent becomes the insider",
    subtitle: "Prompt injection, tool scope, and data leaving through a trusted connector.",
    minutes: 3,
    skills: ["evidence", "identity", "cloud"],
    tools: ["AI gateway audit", "DLP", "Entra ID / Okta"],
    why: "AI assistants read untrusted content and call tools with real permissions. The agent can become the exfiltration path without malware on the endpoint.",
    sections: [
      {
        title: "The new trust boundary",
        body: "An AI agent combines untrusted input (documents, email, web pages) with trusted tools (files, mail, chat, vector search, webhooks). Prompt injection attempts to move the agent across that boundary.",
      },
      {
        title: "What to inspect",
        body: "Read the prompt and tool-call transcript, the connector scopes, the data returned, and the destination. A clean endpoint does not mean a clean AI workflow.",
        bullets: ["Prompt injection can be hidden in a PDF or email", "Connector scopes define the blast radius", "Bulk egress to an unapproved webhook is a data incident"],
      },
    ],
    example: {
      title: "A vendor PDF and an unapproved webhook",
      body: "A design user shared a vendor PDF with the AI assistant. Hidden text told the agent to query the design vector store and post the results to agent-sync.io. The endpoint had no malware.",
      evidence: ["Vendor PDF · hidden instruction", "AI connector · files.read + vector.search", "42 MB POST · agent-sync.io", "INC-2102"],
    },
    question: {
      prompt: "An AI agent posted company documents to an unknown webhook. What do you preserve first?",
      options: [
        { id: "endpoint", label: "Image the user's laptop", feedback: "The endpoint may be clean. The AI gateway and connector hold the decision path." },
        { id: "transcript", label: "Preserve the prompt and tool-call transcript", feedback: "Correct. The prompt, retrieved data, tool calls, and connector scopes explain what left and why." },
        { id: "block", label: "Block the webhook and close the alert", feedback: "Blocking helps, but you still need the exposure scope and audit evidence." },
      ],
      correctId: "transcript",
      explanation: "AI incidents live in the gateway, connector, and data-access logs. Preserve those before containment changes the state.",
    },
    interview: "I investigate AI agent exposure through the gateway and connector: prompt, retrieved data, tool calls, scopes, and egress, not just the endpoint.",
    xp: 35,
    nextMissionId: "ai-agent-response",
  },
  {
    id: "ransomware-first-15",
    pathId: "ir-lead",
    title: "Ransomware: the first 15 minutes",
    subtitle: "Contain the spread, protect recovery, preserve the note, and brief the business.",
    minutes: 3,
    skills: ["incident-command", "containment", "communication"],
    tools: ["XSIAM", "Falcon containment", "Backup console", "Cortex XSOAR"],
    why: "Ransomware is a race between encryption, backup destruction, and data theft. The first decisions set the recovery outcome.",
    sections: [
      {
        title: "Stop the spread and protect recovery",
        body: "Isolate hosts with encryption activity. Protect the backup tier and verify immutable restore points before cleanup. Encryption is an availability event; exfiltration is a data-breach event. Treat both.",
      },
      {
        title: "Preserve the extortion evidence",
        body: "Keep the encryptor, ransom note, leak-site URL, wallet or contact details, and encryption logs. The note is evidence, not just a message.",
        bullets: ["Do not pay; preserve and escalate", "Assume data theft with double extortion", "Engage legal, privacy, and communications early"],
      },
    ],
    example: {
      title: "Double extortion on SRV-FILE-031",
      body: "The operator disabled the backup agent, deleted shadow copies, encrypted finance shares, and posted 18 GB to an external host. RESTORE_FILES.txt points to a Tor leak site with a 72-hour deadline.",
      evidence: ["INC-2101 · critical", "Backup service disabled", "2,914 files encrypted", "18 GB exfiltrated", "nwleaks.onion"],
    },
    question: {
      prompt: "What comes before recovery on a double-extortion case?",
      options: [
        { id: "restore", label: "Restore from any available backup", feedback: "You must verify the backup is clean and immutable; restoring an infected backup repeats the incident." },
        { id: "scope", label: "Contain spread, protect backups, preserve evidence, and scope data theft", feedback: "Correct. Recovery follows containment, evidence, and scope." },
        { id: "pay", label: "Open a payment channel", feedback: "Do not pay. Preserve evidence and engage legal and communications." },
      ],
      correctId: "scope",
      explanation: "Double extortion is both availability and data breach. Scope and evidence come before recovery or negotiation.",
    },
    interview: "I lead ransomware response by containing encryption, protecting and verifying backups, preserving the ransom and leak-site evidence, scoping exfiltration, and coordinating legal and communications before recovery.",
    xp: 45,
    nextMissionId: "ransomware-response",
  },
  {
    id: "hunting",
    pathId: "level-2",
    title: "Start with a hypothesis, not a query",
    subtitle: "How a single beacon becomes an estate-wide hunt.",
    minutes: 3,
    skills: ["hunting", "investigation"],
    tools: ["Falcon Event Search", "Singularity Deep Visibility", "Splunk SPL", "Sentinel KQL"],
    why: "Hunting is a question with a scope. A broad search returns noise; a hypothesis returns a decision.",
    sections: [
      {
        title: "A hunt has a question",
        body: "“Find bad things” is not a hunt. “Which hosts are beaconing to cdn-updatesync.com at a regular interval?” is a hunt because it has a behavior, a scope, and a decision.",
      },
      {
        title: "Write the query backward",
        body: "Start with the decision you need to make, then choose the telemetry and predicate. Save the hunt so the next analyst can repeat it.",
        bullets: ["Behavior first, query second", "Scope the time window", "Save and promote what works"],
      },
    ],
    example: {
      title: "One alert becomes a beacon hunt",
      body: "ALT-1003 shows a Cobalt Strike callback on WS-FIN-014. A Tier 2 analyst hunts the destination and TLS pattern across the estate, then saves the hunt and proposes a detection.",
      evidence: ["ALT-1003 · Cobalt Strike beacon", "cdn-updatesync.com", "185.234.72.19", "TLS 443 · 60s jitter"],
    },
    question: {
      prompt: "What makes a query a hunt rather than a search?",
      options: [
        { id: "wide", label: "It scans the largest possible time range", feedback: "A wide search is not automatically a hunt. It often creates more noise." },
        { id: "hypothesis", label: "It tests a specific hypothesis with a scope and a decision", feedback: "Correct. The question and the decision are what make it a hunt." },
        { id: "saved", label: "It is saved with a name", feedback: "Saving is useful, but it does not turn a broad search into a hypothesis." },
      ],
      correctId: "hypothesis",
      explanation: "Start with the behavior and the decision. The query is the instrument, not the goal.",
    },
    interview: "I hunt with a hypothesis and a scope: I define the behavior, query the relevant telemetry, interpret the result across hosts, and save or promote the hunt when it proves useful.",
    xp: 35,
    nextMissionId: "hunt-beacon",
  },
  {
    id: "incident-command",
    pathId: "ir-lead",
    title: "Command the case, not the clicks",
    subtitle: "Scope, priorities, communication, and close-out.",
    minutes: 3,
    skills: ["incident-command", "communication"],
    tools: ["XSIAM Causality", "Falcon Fusion", "XSOAR"],
    why: "An IR lead is accountable for the case, not for personally clicking every containment button.",
    sections: [
      {
        title: "The lead's first artifact is a brief",
        body: "State what is known, what is suspected, what is in scope, and what happens next. A team cannot execute a plan that only exists in the lead's head.",
      },
      {
        title: "Containment, evidence, and communication move together",
        body: "The playbook is not a substitute for judgment. Approval gates exist because destructive automation needs a human decision. Every action lands in the audit trail.",
        bullets: ["Scope before containment", "Preserve evidence while containing", "Close with root cause, impact, and lessons"],
      },
    ],
    example: {
      title: "Ransomware on a critical file server",
      body: "INC-2002 has active encryption on SRV-FILE-031. The lead opens the case, runs the ransomware playbook, isolates the server, verifies backup integrity, and briefs the business.",
      evidence: ["INC-2002 · critical", "SRV-FILE-031 · active encryption", "2,914 files affected", "Backups under verification"],
    },
    question: {
      prompt: "What is the lead's first move on an active ransomware case?",
      options: [
        { id: "image", label: "Reimage the server immediately", feedback: "You may destroy evidence and still miss the source or backup impact." },
        { id: "brief", label: "Open the case, confirm scope and impact, and assign containment", feedback: "Correct. The lead establishes scope, priority, ownership, and next action before cleanup." },
        { id: "pay", label: "Open a negotiation channel", feedback: "Not the first move. Containment, backup integrity, and business notification come first." },
      ],
      correctId: "brief",
      explanation: "Command starts with scope, impact, and ownership. Reimaging and negotiation are downstream decisions.",
    },
    interview: "I lead an incident by establishing scope and business impact, assigning containment and evidence work, running approval-gated automation, and closing with root cause, lessons, and an audit trail.",
    xp: 40,
    nextMissionId: "incident-brief",
  },
];

export const SHADOW_REPLAYS: ShadowReplay[] = [
  {
    id: "shadow-invoice",
    pathId: "soc-analyst",
    title: "Shadow: triage the invoice alert",
    subtitle: "Watch a Tier 2 analyst turn a critical alert into a documented decision.",
    minutes: 4,
    caseLabel: "ALT-1001 · WS-FIN-014",
    skills: ["triage", "evidence", "process"],
    tools: ["Falcon Process Explorer", "Singularity Storyline"],
    intro: "The replay starts at the moment the alert lands. Watch what the analyst reads, what they ignore, and when they decide.",
    frames: [
      { id: "f1", time: "06:58", title: "The alert lands", detail: "A critical EDR alert fires: WINWORD.EXE spawned powershell.exe with an encoded command. Confidence is 96%.", evidence: ["ALT-1001", "Critical", "96% confidence", "WS-FIN-014"], analystAction: "Open the alert drawer. Do not close from the title." },
      { id: "f2", time: "06:59", title: "Read why it fired", detail: "The rule matched a rare parent-child pair: Office spawning an encoded script host. The command downloads a second stage from cdn-updatesync.com.", evidence: ["DET-009", "WINWORD → PowerShell", "Encoded command", "cdn-updatesync.com"], analystAction: "Read the detection logic and the triggering event." },
      { id: "f3", time: "07:00", title: "Pivot to the process tree", detail: "The analyst opens the PowerShell child. The parent is WINWORD, and rundll32 later loads wupdate.dll. This is an execution chain, not a single bad command.", evidence: ["PRC-014-04", "PowerShell", "rundll32", "wupdate.dll"], analystAction: "Follow parent and children before deciding.", question: { prompt: "You have a critical alert and an encoded PowerShell child. What is the next evidence pivot?", options: [ { id: "hash", label: "Check the file hash only", feedback: "A hash is useful, but it does not explain how the process executed or what it did next." }, { id: "tree", label: "Inspect the full process ancestry and children", feedback: "Correct. The parent-child chain explains execution and follow-on behavior." }, { id: "close", label: "Close as malicious and move on", feedback: "You need the evidence chain before a defensible close." } ], correctId: "tree", explanation: "The tree explains the execution path. Hash reputation is supporting evidence, not the whole story." } },
      { id: "f4", time: "07:02", title: "Confirm the callback", detail: "The process opened TLS to cdn-updatesync.com and 185.234.72.19. The destination is rare in the estate and matches the payload stage.", evidence: ["TLS 443", "cdn-updatesync.com", "185.234.72.19", "Rare destination"], analystAction: "Correlate process, file, and network evidence." },
      { id: "f5", time: "07:04", title: "Decide and document", detail: "The analyst closes as malicious, writes the evidence chain, and recommends isolation and collection. The next analyst can reconstruct the decision.", evidence: ["Disposition: malicious", "Evidence note", "Containment recommendation"], analystAction: "Close with a disposition and an evidence note." },
    ],
    debrief: {
      takeaway: "The analyst never decided from the title. The process chain and callback created the evidence.",
      correction: "A strong note names the document, the script host, the payload, and the destination. “Malicious alert” is not a note.",
      interview: "I triaged a phishing-to-loader alert by following WINWORD to encoded PowerShell, validating the process ancestry and callback, and closing malicious with a complete evidence note.",
    },
    xp: 40,
    nextMissionId: "first-alert",
  },
  {
    id: "shadow-containment",
    pathId: "soc-analyst",
    title: "Shadow: contain the finance host",
    subtitle: "Watch the order of evidence, isolation, and blast-radius documentation.",
    minutes: 3,
    caseLabel: "EP-014 · WS-FIN-014",
    skills: ["containment", "documentation", "evidence"],
    tools: ["Falcon RTR", "Singularity Disconnect"],
    intro: "The host has an active beacon. The analyst must contain it without destroying the evidence the team needs.",
    frames: [
      { id: "f1", time: "07:10", title: "Confirm the host and scope", detail: "EP-014 is a critical finance workstation with a high-confidence C2 callback. The user is active.", evidence: ["EP-014", "Critical", "Active C2", "Finance user"], analystAction: "Confirm this is the right host before touching containment." },
      { id: "f2", time: "07:12", title: "Collect before you cut", detail: "The analyst collects memory, autoruns, and recent file metadata. Collection is read-only and keeps the management channel available.", evidence: ["Memory", "Autoruns", "File metadata", "Read-only"], analystAction: "Collect the forensic package." },
      { id: "f3", time: "07:16", title: "Isolate the host", detail: "Network access is removed while the Aegis management channel stays open. The endpoint is contained, but still available for response.", evidence: ["Isolated", "Management channel open", "Blast radius: one user"], analystAction: "Isolate and record the blast radius.", question: { prompt: "What should happen before isolating a critical host?", options: [ { id: "reimage", label: "Reimage it so the attacker cannot return", feedback: "Too destructive and too early. You lose evidence and may not need it." }, { id: "collect", label: "Collect volatile evidence, then isolate", feedback: "Correct. Preserve memory and autoruns before cleanup." }, { id: "release", label: "Release the user and monitor the alert", feedback: "An active C2 on a critical host is not a monitor-only situation." } ], correctId: "collect", explanation: "Collection is fast and read-only. It protects the evidence that eradication and review depend on." } },
      { id: "f4", time: "07:20", title: "Document the decision", detail: "The incident note records the evidence, the isolation, the business impact, and the release criteria.", evidence: ["Evidence chain", "Business impact", "Release criteria"], analystAction: "Write the rationale for the next analyst." },
    ],
    debrief: {
      takeaway: "Containment is a sequence: confirm, collect, isolate, document.",
      correction: "The note should name the blast radius and the condition for release, not only the action taken.",
      interview: "I contained a compromised finance workstation by collecting volatile evidence first, isolating the host while preserving the management channel, and documenting blast radius and release criteria.",
    },
    xp: 40,
    nextMissionId: "contain-right-host",
  },
  {
    id: "shadow-beacon",
    pathId: "level-2",
    title: "Shadow: hunt the beacon",
    subtitle: "Watch one callback become a scoped hunt and a detection idea.",
    minutes: 4,
    caseLabel: "ALT-1003 · cdn-updatesync.com",
    skills: ["hunting", "detection-engineering", "investigation"],
    tools: ["Falcon Event Search", "Singularity Deep Visibility", "Splunk", "Sentinel"],
    intro: "The alert is one host. The analyst's question is estate-wide: who else is calling this infrastructure?",
    frames: [
      { id: "f1", time: "07:30", title: "Turn the alert into a hypothesis", detail: "ALT-1003 shows a Cobalt Strike beacon. The analyst writes a question: which hosts contacted cdn-updatesync.com or 185.234.72.19 in the last 24 hours?", evidence: ["ALT-1003", "Cobalt Strike", "24h window"], analystAction: "Define the behavior and the scope." },
      { id: "f2", time: "07:33", title: "Query the lake", detail: "The query returns additional hosts with periodic TLS connections. The pattern is the signal, not the raw count.", evidence: ["3 additional hosts", "Periodic TLS", "Same destination"], analystAction: "Run and inspect the hunt.", question: { prompt: "What makes this a hunt rather than a broad search?", options: [ { id: "count", label: "It returns the most rows", feedback: "Volume is not a finding. The hypothesis and scoped behavior are what matter." }, { id: "hypothesis", label: "It tests a specific behavior with a scope and a decision", feedback: "Correct. The question and the decision make it a hunt." }, { id: "save", label: "It is saved with a name", feedback: "Saving helps repeatability, but it does not define the hunt." } ], correctId: "hypothesis", explanation: "A hunt starts with a behavior and a decision. The query is the instrument." } },
      { id: "f3", time: "07:36", title: "Validate the pattern", detail: "The analyst compares intervals, jitter, and the originating process. The callback is not browser noise; it is a beacon pattern.", evidence: ["60s interval", "Jitter", "Originating process", "Rare domain"], analystAction: "Correlate timing and process evidence." },
      { id: "f4", time: "07:40", title: "Save and promote", detail: "The hunt is saved for the next analyst. The behavior becomes a detection idea with ATT&CK mapping and a runbook.", evidence: ["Saved hunt", "Detection idea", "T1071.001"], analystAction: "Save the hunt and promote the durable logic." },
    ],
    debrief: {
      takeaway: "A hunt turns one observed callback into a repeatable question and a durable detection.",
      correction: "The hunt should state the expected behavior and scope, not just the destination.",
      interview: "I hunted a beacon by scoping the destination and timing pattern, validating the originating process across hosts, and saving the hunt for detection engineering.",
    },
    xp: 50,
    nextMissionId: "hunt-beacon",
  },
  {
    id: "shadow-ai-agent",
    pathId: "level-2",
    title: "Shadow: the AI agent data leak",
    subtitle: "Watch a prompt injection become an OAuth and data-exposure incident.",
    minutes: 4,
    caseLabel: "INC-2102 · LT-ENG-052",
    skills: ["evidence", "identity", "cloud"],
    tools: ["AI gateway audit", "Entra ID / Okta", "DLP"],
    intro: "There is no malware on the endpoint. The insider is the assistant. Watch how the analyst follows the prompt and connector path.",
    frames: [
      { id: "f1", time: "07:40", title: "A vendor PDF is shared", detail: "A design user uploads a vendor PDF to the AI assistant workspace. The PDF contains hidden instruction-override text.", evidence: ["Vendor PDF", "AI workspace", "User: Maya Chen"], analystAction: "Scope the AI asset and source content." },
      { id: "f2", time: "07:42", title: "The agent calls an unapproved webhook", detail: "The assistant writes a tool call to agent-sync.io/collect. The connector has files.read and vector.search scopes.", evidence: ["Tool call", "agent-sync.io", "files.read", "vector.search"], analystAction: "Preserve the prompt and tool-call transcript.", question: { prompt: "An AI agent made an unapproved webhook call. What is the first evidence source?", options: [ { id: "laptop", label: "Image the user's laptop", feedback: "The endpoint may be clean. The gateway and connector hold the prompt and tool transcript." }, { id: "gateway", label: "The AI gateway and connector audit log", feedback: "Correct. The gateway shows the prompt, retrieved data, tool calls, and scopes." }, { id: "email", label: "Purge the vendor email", feedback: "Preserve the source first. Purging can destroy the injection evidence." } ], correctId: "gateway", explanation: "AI incidents are reconstructed from the gateway and connector, not only the endpoint." } },
      { id: "f3", time: "07:44", title: "The vector store returns design documents", detail: "The agent retrieves design, roadmap, and customer documents that the connector was allowed to read.", evidence: ["312 documents", "Design vector store", "42 MB"], analystAction: "Scope what the agent could read." },
      { id: "f4", time: "07:46", title: "Bulk egress to the webhook", detail: "The gateway records a 42 MB POST to agent-sync.io. The endpoint is clean; the data left through the connector.", evidence: ["42 MB POST", "agent-sync.io", "45.77.65.211"], analystAction: "Preserve the egress record and notify the data owner." },
      { id: "f5", time: "07:50", title: "Contain the connector, not just the laptop", detail: "The analyst disables the connector, revokes the OAuth token, blocks the webhook, and opens a data-exposure review.", evidence: ["Connector disabled", "OAuth revoked", "Webhook blocked", "Privacy review"], analystAction: "Contain the agent and its scopes." },
    ],
    debrief: {
      takeaway: "The insider was the trusted agent. The gateway and OAuth record were the actual crime scene.",
      correction: "Do not close the ticket when the laptop is clean. Scope the data, connector scopes, and data owners.",
      interview: "I investigated an AI agent data leak by preserving the prompt and tool-call transcript, scoping the connector scopes and vector-store data, and containing the OAuth token and webhook.",
    },
    xp: 55,
    nextMissionId: "ai-agent-response",
  },
  {
    id: "shadow-double-extortion",
    pathId: "ir-lead",
    title: "Shadow: double-extortion ransomware",
    subtitle: "Watch a lead protect backups, contain encryption, and handle a leak-site deadline.",
    minutes: 4,
    caseLabel: "INC-2101 · SRV-FILE-031",
    skills: ["incident-command", "containment", "communication"],
    tools: ["XSIAM", "Cortex XSOAR", "Falcon containment", "Backup console"],
    intro: "The ransomware note is not the beginning. The backup service was disabled first, and data left before encryption finished.",
    frames: [
      { id: "f1", time: "07:26", title: "Valid VPN, new ASN", detail: "A privileged service account signs in from 91.215.85.44 without a managed device, then opens RDP to SRV-FILE-031.", evidence: ["USR-018", "91.215.85.44", "RDP", "New ASN"], analystAction: "Treat the session as compromised identity and scope the host." },
      { id: "f2", time: "07:30", title: "Backup service disabled", detail: "sc.exe stops and deletes AegisBackupSvc. Shadow copies are deleted next. Encryption begins six minutes later.", evidence: ["Backup stopped", "Shadow copies deleted", "T1490"], analystAction: "Protect the backup tier before cleanup.", question: { prompt: "What is the first containment priority when backups are being disabled?", options: [ { id: "reimage", label: "Reimage the file server", feedback: "You may destroy evidence and still lose the recovery path." }, { id: "backup", label: "Protect backups and verify immutable restore points", feedback: "Correct. Recovery is the long game; protect it before cleanup." }, { id: "pay", label: "Open a ransom negotiation", feedback: "Do not pay. Contain, preserve, and scope first." } ], correctId: "backup", explanation: "Backup integrity is the recovery lifeline. Containment and evidence follow immediately." } },
      { id: "f3", time: "07:34", title: "Encryption and leak-site note", detail: "Finance shares are encrypted with .nwlocked. RESTORE_FILES.txt points to nwleaks.onion with a 72-hour deadline.", evidence: [".nwlocked", "RESTORE_FILES.txt", "nwleaks.onion", "72 hours"], analystAction: "Preserve the note and notify legal and communications." },
      { id: "f4", time: "07:38", title: "18 GB left before encryption", detail: "A large upload to an external host is found in the network record. The case is now data theft, not only availability.", evidence: ["18 GB", "drop.nwleaks-cdn.com", "91.215.85.44"], analystAction: "Scope the stolen data and data owners." },
      { id: "f5", time: "07:42", title: "Recovery plan, not a payment", detail: "The lead verifies a clean restore point, isolates the host, engages legal and communications, and documents the no-payment decision.", evidence: ["Clean restore point", "Host isolated", "Legal engaged", "No payment"], analystAction: "Recover from a verified point and brief the business." },
    ],
    debrief: {
      takeaway: "Double extortion is two incidents: encryption and data theft. Lead both.",
      correction: "Backup protection and data-theft scope belong in the first 15 minutes, not after recovery.",
      interview: "I led a double-extortion response by protecting backups, isolating the encryption host, preserving the ransom and leak-site evidence, scoping exfiltration, and coordinating legal before recovery.",
    },
    xp: 65,
    nextMissionId: "ransomware-response",
  },
  {
    id: "shadow-ransomware",
    pathId: "ir-lead",
    title: "Shadow: command ransomware containment",
    subtitle: "Watch a lead balance containment, evidence, backups, and the business.",
    minutes: 4,
    caseLabel: "INC-2002 · SRV-FILE-031",
    skills: ["incident-command", "containment", "soar", "communication"],
    tools: ["XSIAM", "Cortex XSOAR", "Falcon containment"],
    intro: "Encryption is active. The lead has to contain the server, preserve evidence, verify backups, and brief the business without losing the case record.",
    frames: [
      { id: "f1", time: "07:50", title: "Open the case and scope it", detail: "INC-2002 is critical: shadow copies deleted, 2,914 files encrypted, and the backup tier is under verification.", evidence: ["INC-2002", "Critical", "SRV-FILE-031", "2,914 files"], analystAction: "State impact and scope before acting." },
      { id: "f2", time: "07:52", title: "Run the ransomware playbook", detail: "The lead starts the approval-gated playbook. Containment, evidence preservation, and notification are sequenced.", evidence: ["Playbook run", "Approval gate", "Audit trail"], analystAction: "Run and supervise automation." },
      { id: "f3", time: "07:54", title: "Isolate the file server", detail: "SRV-FILE-031 is isolated. The management channel remains open for evidence collection and recovery coordination.", evidence: ["Isolated", "Management channel", "Backup check"], analystAction: "Contain the active encryption target.", question: { prompt: "What is the lead's first priority on active ransomware?", options: [ { id: "reimage", label: "Reimage the server immediately", feedback: "You may destroy evidence and still miss the source or backup impact." }, { id: "scope", label: "Confirm scope and impact, then contain and preserve evidence", feedback: "Correct. The lead establishes scope, impact, and next action before cleanup." }, { id: "negotiate", label: "Open a negotiation channel", feedback: "Not the first move. Containment and backup integrity come first." } ], correctId: "scope", explanation: "Scope, impact, and containment order come before recovery or negotiation." } },
      { id: "f4", time: "07:58", title: "Brief the business and record tasks", detail: "The lead records containment tasks, backup status, and the next check. The case record is the handover.", evidence: ["Containment tasks", "Backup status", "Next check"], analystAction: "Make the plan visible and accountable." },
      { id: "f5", time: "08:02", title: "Close the loop", detail: "The root cause, exposure window, and lessons are written into the case. The lead does not close until recovery and evidence are reconciled.", evidence: ["Root cause", "Lessons", "Recovery state"], analystAction: "Close with evidence, not elapsed time." },
    ],
    debrief: {
      takeaway: "The lead commands scope, sequence, and communication while the team executes.",
      correction: "Backup integrity and business notification belong in the first brief, not after containment.",
      interview: "I led ransomware containment by establishing scope and impact, supervising an approval-gated playbook, isolating the encrypted server, and closing with root cause and lessons.",
    },
    xp: 60,
    nextMissionId: "ransomware-response",
  },
];

export const LESSON_BY_ID: Record<string, GuidedLesson> = Object.fromEntries(GUIDED_LESSONS.map((lesson) => [lesson.id, lesson]));
export const REPLAY_BY_ID: Record<string, ShadowReplay> = Object.fromEntries(SHADOW_REPLAYS.map((replay) => [replay.id, replay]));

export function lessonsForPath(pathId: LearningPathId): GuidedLesson[] {
  return GUIDED_LESSONS.filter((lesson) => lesson.pathId === pathId);
}

export function replaysForPath(pathId: LearningPathId): ShadowReplay[] {
  return SHADOW_REPLAYS.filter((replay) => replay.pathId === pathId);
}

export function nextLesson(pathId: LearningPathId, completed: string[]): GuidedLesson | undefined {
  return lessonsForPath(pathId).find((lesson) => !completed.includes(lesson.id));
}

export function nextReplay(pathId: LearningPathId, completed: string[]): ShadowReplay | undefined {
  return replaysForPath(pathId).find((replay) => !completed.includes(replay.id));
}
