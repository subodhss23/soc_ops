// Aegis SOC — live shift data generation.
// The clock injects a deterministic batch at 10 and 30 minutes, then every
// 45 minutes. Each batch grows the alerts, incidents, endpoints, event lake,
// network, email, identity, vulnerability, and detection data in the console.

import type {
  Alert,
  DetectionRule,
  EmailMessage,
  Endpoint,
  Incident,
  LogSource,
  NetworkFlow,
  Playbook,
  SecurityEvent,
  Severity,
  SignIn,
  User,
  Vulnerability,
} from "./types";
import { addDays, addMinutes } from "./format";
import { chance, int, pick, randomHex, randomIp, randomMac, rngFor } from "./rng";

interface AlertTemplate {
  title: string;
  ruleId: string;
  ruleName: string;
  severity: Severity;
  source: LogSource;
  mitre: string[];
  processName?: string;
  tags: string[];
  description: string;
  recommendation: string;
  truePositive?: boolean;
}

const LIVE_ALERTS: AlertTemplate[] = [
  {
    title: "PowerShell download cradle from a user workstation",
    ruleId: "DET-027",
    ruleName: "PowerShell Download Cradle",
    severity: "high",
    source: "edr",
    mitre: ["T1105", "T1059.001"],
    processName: "powershell.exe",
    tags: ["execution", "powershell", "download"],
    description: "PowerShell used a web client to fetch a remote payload from a newly registered domain.",
    recommendation: "Retrieve the URL and payload hash, inspect the parent process, and check for execution on neighboring hosts.",
    truePositive: true,
  },
  {
    title: "Credential dumping tool executed on a server",
    ruleId: "DET-012",
    ruleName: "Credential Dumping Tool Execution",
    severity: "critical",
    source: "edr",
    mitre: ["T1003"],
    processName: "procdump64.exe",
    tags: ["credential-access", "lsass"],
    description: "A credential dumping utility opened LSASS and wrote a memory dump to a temp directory.",
    recommendation: "Preserve the dump as evidence, isolate the host, and reset credentials observed on the system.",
    truePositive: true,
  },
  {
    title: "Beaconing to a rare external destination",
    ruleId: "DET-026",
    ruleName: "Beaconing to Rare Destination",
    severity: "high",
    source: "network",
    mitre: ["T1071.001"],
    tags: ["c2", "beacon"],
    description: "A host made regular TLS callbacks to a destination that is rare across the estate.",
    recommendation: "Compare interval and jitter, inspect the originating process, and block the destination if confirmed.",
    truePositive: true,
  },
  {
    title: "Cloud access key used from a new ASN",
    ruleId: "DET-015",
    ruleName: "Cloud Access Key Used from New ASN",
    severity: "high",
    source: "cloud",
    mitre: ["T1078"],
    tags: ["cloud", "access-key"],
    description: "An access key authenticated from an autonomous system never seen for this account.",
    recommendation: "Disable the key, review CloudTrail, and check for new IAM users or role changes.",
    truePositive: true,
  },
  {
    title: "IAM user created after anomalous key use",
    ruleId: "DET-016",
    ruleName: "IAM User Created After Key Use",
    severity: "high",
    source: "cloud",
    mitre: ["T1136"],
    tags: ["cloud", "persistence", "iam"],
    description: "A new IAM user was created shortly after an access key authenticated from a new network.",
    recommendation: "Disable the new identity, review attached policies, and rotate all keys in the account.",
    truePositive: true,
  },
  {
    title: "Inbox rule created after repeated MFA failures",
    ruleId: "DET-017",
    ruleName: "Inbox Rule Created After MFA Failure",
    severity: "high",
    source: "identity",
    mitre: ["T1564.008"],
    tags: ["bec", "email", "identity"],
    description: "A mailbox rule was created immediately after a burst of failed MFA challenges.",
    recommendation: "Inspect the rule, purge matching mail, revoke sessions, and check for wire-fraud activity.",
    truePositive: true,
  },
  {
    title: "Credential phishing URL clicked by a user",
    ruleId: "DET-019",
    ruleName: "Credential Phishing URL Click",
    severity: "high",
    source: "email",
    mitre: ["T1566.002"],
    tags: ["phishing", "email"],
    description: "A user clicked a newly registered credential-harvesting URL delivered by email.",
    recommendation: "Check for credential entry, reset the password, revoke sessions, and review mailbox rules.",
    truePositive: true,
  },
  {
    title: "New Run key persistence under a user profile",
    ruleId: "DET-022",
    ruleName: "Registry Run Key Persistence",
    severity: "medium",
    source: "edr",
    mitre: ["T1547.001"],
    tags: ["persistence", "registry"],
    description: "A new Run key was written outside a software installation window.",
    recommendation: "Identify the writing process, validate the binary signature, and remove the value if unauthorized.",
    truePositive: true,
  },
  {
    title: "Suspicious internal SSH from a workstation",
    ruleId: "DET-023",
    ruleName: "Suspicious Internal SSH",
    severity: "medium",
    source: "network",
    mitre: ["T1021.004"],
    tags: ["lateral-movement", "ssh"],
    description: "A workstation opened SSH to a server outside the administration jump host.",
    recommendation: "Confirm the user and command history, then check for SSH key persistence.",
    truePositive: true,
  },
  {
    title: "New local administrator account created",
    ruleId: "DET-029",
    ruleName: "New Local Administrator Account",
    severity: "medium",
    source: "edr",
    mitre: ["T1136"],
    tags: ["persistence", "identity"],
    description: "A new account was added to the local Administrators group by a script interpreter.",
    recommendation: "Identify the creator, remove the account, and hunt for its use across the estate.",
    truePositive: true,
  },
  {
    title: "Double-extortion ransom note dropped on a file server",
    ruleId: "DET-042",
    ruleName: "Ransom Note + Leak-Site Link",
    severity: "critical",
    source: "edr",
    mitre: ["T1486", "T1567"],
    processName: "nwlocker.exe",
    tags: ["ransomware", "double-extortion", "leak-site", "impact"],
    description: "A ransom note with a Tor leak-site URL appeared across multiple file shares after an encryption burst.",
    recommendation: "Protect backups, isolate the host, preserve the note and leak-site metadata, engage legal, and scope data theft.",
    truePositive: true,
  },
  {
    title: "Backup service disabled before encryption",
    ruleId: "DET-043",
    ruleName: "Backup Agent Disabled Before Encryption",
    severity: "critical",
    source: "edr",
    mitre: ["T1562.001", "T1490"],
    processName: "sc.exe",
    tags: ["ransomware", "backup", "defense-evasion"],
    description: "A privileged account stopped and deleted the backup service before a file-write burst.",
    recommendation: "Protect the backup tier, verify immutable restore points, isolate the host, and preserve evidence.",
    truePositive: true,
  },
  {
    title: "AI agent called an unapproved webhook after prompt injection",
    ruleId: "DET-044",
    ruleName: "AI Agent Egress to Unapproved Webhook",
    severity: "high",
    source: "ai",
    mitre: ["T1530", "T1567"],
    tags: ["ai", "llm", "agent", "webhook"],
    description: "An AI assistant read untrusted content and invoked an external webhook outside the approved connector inventory.",
    recommendation: "Preserve the prompt and tool-call transcript, disable the connector, revoke the token, and scope the data returned.",
    truePositive: true,
  },
  {
    title: "AI connector granted broad mail and file scopes",
    ruleId: "DET-046",
    ruleName: "Broad AI Connector Scope Grant",
    severity: "high",
    source: "identity",
    mitre: ["T1078", "T1098"],
    tags: ["ai", "oauth", "connector"],
    description: "A new AI assistant connector received read access to mail, files, and chat in a single consent.",
    recommendation: "Review the consent grant, revoke unused scopes, and check for data access after the grant.",
    truePositive: true,
  },
  {
    title: "Browser credential database accessed by an unsigned process",
    ruleId: "DET-030",
    ruleName: "Browser Credential Store Access",
    severity: "high",
    source: "edr",
    mitre: ["T1555"],
    tags: ["credential-access", "browser"],
    description: "An unsigned process read a browser login database from a user profile.",
    recommendation: "Inspect the binary reputation, check outbound traffic, and reset saved credentials.",
    truePositive: true,
  },
  {
    title: "EDR sensor tampering attempt detected",
    ruleId: "DET-020",
    ruleName: "EDR Sensor Tampering",
    severity: "critical",
    source: "edr",
    mitre: ["T1562.001"],
    tags: ["defense-evasion", "edr"],
    description: "A process attempted to stop or reconfigure the endpoint sensor.",
    recommendation: "Treat the host as compromised, preserve evidence, and isolate it before reimaging.",
    truePositive: true,
  },
  {
    title: "Scheduled task created outside the change window",
    ruleId: "DET-021",
    ruleName: "Scheduled Task Created by Non-Admin",
    severity: "low",
    source: "edr",
    mitre: ["T1053.005"],
    tags: ["persistence", "scheduled-task"],
    description: "A non-administrative user created a scheduled task pointing to a user-writable directory.",
    recommendation: "Confirm whether IT scheduled the task and validate the binary before closing.",
    truePositive: false,
  },
];

const PLAYBOOK_BY_SOURCE: Record<LogSource, string> = {
  edr: "PB-010",
  identity: "PB-001",
  email: "PB-001",
  network: "PB-003",
  cloud: "PB-007",
  siem: "PB-003",
  dns: "PB-003",
  firewall: "PB-003",
  vulnerability: "PB-009",
  ai: "PB-013",
};

const LIVE_VULNERABILITIES = [
  {
    title: "Chrome V8 type confusion",
    description: "A type confusion in the V8 engine can lead to remote code execution when a crafted page is rendered.",
    cvss: 8.8,
    epss: 0.74,
    severity: "high" as Severity,
    vendor: "Google",
    product: "Chrome",
    remediation: "Update Chrome and all Chromium-based browsers to the latest stable release.",
  },
  {
    title: "OpenSSL certificate verification bypass",
    description: "A certificate verification issue can allow an attacker to impersonate a trusted service.",
    cvss: 7.5,
    epss: 0.31,
    severity: "high" as Severity,
    vendor: "OpenSSL",
    product: "OpenSSL 3.x",
    remediation: "Upgrade OpenSSL and rotate certificates issued by affected endpoints.",
  },
  {
    title: "Windows CLFS privilege escalation",
    description: "A flaw in the Common Log File System driver allows a local user to elevate privileges.",
    cvss: 7.8,
    epss: 0.42,
    severity: "high" as Severity,
    vendor: "Microsoft",
    product: "Windows CLFS",
    remediation: "Apply the latest cumulative update and enable vulnerable driver blocklisting.",
  },
  {
    title: "Fortinet SSL-VPN path traversal",
    description: "A path traversal in the SSL-VPN portal can expose administrative endpoints.",
    cvss: 8.1,
    epss: 0.52,
    severity: "critical" as Severity,
    vendor: "Fortinet",
    product: "FortiOS SSL-VPN",
    remediation: "Apply the vendor hotfix and restrict the management interface to trusted networks.",
  },
];

const LIVE_DOMAINS = [
  "cdn-metricsync.com",
  "update-checker.net",
  "secure-invoice-portal.com",
  "relay-analytics.io",
  "sync-assets.co",
  "cloud-metrics.live",
];

const LIVE_IPS = ["185.234.72.19", "45.133.1.87", "198.98.51.43", "93.184.216.34", "45.77.65.211", "185.199.108.53"];

const PLATFORM_MODELS: Record<Endpoint["platform"], string[]> = {
  windows: ["Dell Latitude 7440", "Lenovo ThinkPad T14", "HP EliteBook 840"],
  macos: ["MacBook Pro 14", "MacBook Air 15", "Mac mini M2"],
  linux: ["Dell PowerEdge R760", "Ubuntu VM", "Alpine container host"],
  cloud: ["AWS EC2 m6i.large", "Azure Standard_D4s", "GCP e2-standard-4"],
};

const OS_BY_PLATFORM: Record<Endpoint["platform"], { os: string; version: string }> = {
  windows: { os: "Windows", version: "11 24H2" },
  macos: { os: "macOS", version: "15.2" },
  linux: { os: "Ubuntu", version: "24.04 LTS" },
  cloud: { os: "Amazon Linux", version: "2023" },
};

export interface LiveBatchInput {
  batchIndex: number;
  minute: number;
  day: number;
  now: string;
  endpoints: Endpoint[];
  users: User[];
  alerts: Alert[];
  incidents: Incident[];
  playbooks: Playbook[];
  emails: EmailMessage[];
  events: SecurityEvent[];
  network: NetworkFlow[];
}

export interface LiveBatch {
  alerts: Alert[];
  incidents: Incident[];
  endpoints: Endpoint[];
  users: User[];
  vulnerabilities: Vulnerability[];
  emails: EmailMessage[];
  network: NetworkFlow[];
  events: SecurityEvent[];
  detectionHits: Record<string, number>;
  sourceUpdates: LogSource[];
  summary: {
    alerts: number;
    incidents: number;
    endpoints: number;
    events: number;
    network: number;
    emails: number;
    vulnerabilities: number;
    identities: number;
  };
}

function nextNumber(items: Array<{ id: string }>, prefix: string, floor: number): number {
  let max = floor;
  for (const item of items) {
    if (!item.id.startsWith(prefix)) continue;
    const value = Number(item.id.slice(prefix.length));
    if (Number.isFinite(value)) max = Math.max(max, value);
  }
  return max + 1;
}

function sourceCategory(source: LogSource): string {
  if (source === "edr") return "Detections";
  if (source === "identity") return "Identity";
  if (source === "email") return "Email";
  if (source === "cloud") return "Cloud";
  if (source === "dns") return "DNS";
  if (source === "network" || source === "firewall") return "Network";
  if (source === "ai") return "AI Gateway";
  return "Correlation";
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 28);
}

export function buildLiveBatch(input: LiveBatchInput): LiveBatch {
  const { batchIndex, day, now, minute } = input;
  const rng = rngFor(`aegis-live-${day}-${batchIndex}-${minute}`);
  const users = input.users;
  const existingEndpoints = input.endpoints;

  const batchUsers = Array.from(new Set([pick(rng, users), pick(rng, users), pick(rng, users)]));
  const primaryUser = batchUsers[0];
  const primarySource = pick(rng, ["edr", "identity", "email", "network", "cloud"] as LogSource[]);

  // A newly enrolled endpoint makes fleet growth visible during the shift.
  const endpointNumber = nextNumber(existingEndpoints, "EP-", 150);
  const endpointId = `EP-${String(endpointNumber).padStart(3, "0")}`;
  const platform = pick(rng, ["windows", "windows", "macos", "linux", "cloud"] as Endpoint["platform"][]);
  const osInfo = OS_BY_PLATFORM[platform];
  const endpointUser = pick(rng, users);
  const hostPrefix = platform === "windows" ? pick(rng, ["WS-OPS", "LT-SALES", "WS-FIN", "LT-ENG"]) : platform === "macos" ? "LT-ENG" : platform === "linux" ? "SRV-LIVE" : "AWS-LIVE";
  const endpoint: Endpoint = {
    id: endpointId,
    hostname: `${hostPrefix}-${String(endpointNumber).slice(-3)}`,
    platform,
    os: osInfo.os,
    osVersion: osInfo.version,
    ip: randomIp(rng, platform !== "cloud"),
    mac: randomMac(rng),
    agentVersion: "23.4.1",
    agentId: randomHex(rng, 8).toLowerCase(),
    status: "online",
    riskScore: int(rng, 32, 69),
    userName: endpointUser.name,
    userId: endpointUser.id,
    department: endpointUser.department,
    siteId: endpointUser.siteId,
    siteName: endpointUser.siteName,
    lastSeen: now,
    tags: ["live-enrolled", endpointUser.department.toLowerCase()],
    criticality: pick(rng, ["standard", "standard", "high", "low"] as Endpoint["criticality"][]),
    model: pick(rng, PLATFORM_MODELS[platform]),
    serial: `LIVE-${randomHex(rng, 5).toUpperCase()}`,
    installedAt: addDays(now, -int(rng, 1, 12)),
    encryption: "enabled",
    firewall: "enabled",
    openAlerts: 1,
    vulnerabilityIds: [],
    processCount: int(rng, 12, 34),
    cpu: int(rng, 4, 38),
    memory: int(rng, 18, 66),
    disk: int(rng, 24, 71),
    uptimeDays: int(rng, 1, 20),
    riskDrivers: ["Newly enrolled sensor", "Exposure not yet reviewed"],
    quarantinedFiles: 0,
    missingPatches: int(rng, 0, 4),
  };

  const alertBase = nextNumber(input.alerts, "ALT-", 7000);
  const selectedTemplates: AlertTemplate[] = [];
  while (selectedTemplates.length < 2) {
    const candidate = pick(rng, LIVE_ALERTS);
    if (!selectedTemplates.some((template) => template.ruleId === candidate.ruleId)) selectedTemplates.push(candidate);
  }

  const alerts: Alert[] = selectedTemplates.map((template, index) => {
    const useNewEndpoint = index === 0;
    const host = useNewEndpoint ? endpoint : pick(rng, existingEndpoints);
    const user = users.find((candidate) => candidate.id === host.userId) ?? primaryUser;
    const severity = template.severity;
    const slaMinutes = severity === "critical" ? 30 : severity === "high" ? 60 : 240;
    const truePositive = template.truePositive ?? true;
    const domain = ["network", "dns", "cloud", "email", "ai"].includes(template.source) ? pick(rng, LIVE_DOMAINS) : undefined;
    const remoteIp = ["network", "dns", "cloud", "ai"].includes(template.source) ? pick(rng, LIVE_IPS) : undefined;
    const hash = ["email", "edr"].includes(template.source) ? randomHex(rng, 32) : undefined;
    const timestamp = addMinutes(now, index);
    const id = `ALT-${alertBase + index}`;
    return {
      id,
      title: template.title,
      description: `${template.description} Observed on ${host.hostname} for ${user.name}.`,
      ruleId: template.ruleId,
      ruleName: template.ruleName,
      severity,
      confidence: int(rng, 58, 96),
      source: template.source,
      status: "new",
      timestamp,
      updatedAt: timestamp,
      endpointId: template.source === "identity" ? undefined : host.id,
      endpointHostname: host.hostname,
      userId: user.id,
      userName: user.name,
      processName: template.processName,
      commandLine: template.processName ? `${template.processName} ${pick(rng, ["-nop -w hidden -enc", "-c Invoke-WebRequest", "/accepteula /ma lsass.exe", "/install /silent"])} ${randomHex(rng, 4)}` : undefined,
      fileHash: hash,
      remoteIp,
      domain,
      mitre: template.mitre,
      tags: [...template.tags, "live-shift"],
      slaMinutes,
      slaDue: addMinutes(timestamp, slaMinutes),
      isTruePositive: truePositive,
      idealDisposition: truePositive ? "malicious" : "benign",
      recommendation: template.recommendation,
      detectionLogic: `${template.ruleName}. ${template.ruleId} correlated live telemetry from ${sourceCategory(template.source)} and matched ${int(rng, 2, 9)} events in the active shift window.`,
      notes: [],
      evidence: [
        {
          id: `EVD-${id}-live`,
          name: "Live telemetry",
          kind: template.source === "email" ? "email" : template.source === "identity" ? "identity" : template.source === "network" ? "network" : "process",
          detail: `Observed on ${host.hostname} · ${sourceCategory(template.source)} · ${minute}m into the shift`,
          hash,
          collectedAt: timestamp,
        },
      ],
      relatedAlertIds: [],
      logCount: int(rng, 4, 92),
    };
  });

  for (let index = 1; index < alerts.length; index++) {
    alerts[0].relatedAlertIds.push(alerts[index].id);
    alerts[index].relatedAlertIds.push(alerts[0].id);
  }

  // One correlated incident per batch, linked to the generated alerts.
  const incidentBase = nextNumber(input.incidents, "INC-", 3000);
  const lead = alerts.slice().sort((a, b) => severityWeight(b.severity) - severityWeight(a.severity))[0];
  const incidentId = `INC-${incidentBase}`;
  const incidentEndpoints = Array.from(new Set(alerts.map((alert) => alert.endpointId).filter(Boolean))) as string[];
  const incidentUsers = Array.from(new Set(alerts.map((alert) => alert.userId).filter(Boolean))) as string[];
  const incidentMitre = Array.from(new Set(alerts.flatMap((alert) => alert.mitre)));
  const playbookId = lead.tags.includes("ransomware")
    ? "PB-014"
    : lead.tags.includes("ai")
      ? "PB-013"
      : PLAYBOOK_BY_SOURCE[lead.source] ?? input.playbooks[0]?.id ?? "PB-003";
  const incident: Incident = {
    id: incidentId,
    title: `Live case: ${lead.title}`,
    summary: `Correlated ${alerts.length} live-shift detections across ${incidentEndpoints.length} host${incidentEndpoints.length === 1 ? "" : "s"} and ${incidentUsers.length} identit${incidentUsers.length === 1 ? "y" : "ies"}.`,
    narrative: `${lead.description} A second detection in the same batch suggests the activity may be part of a larger intrusion. Validate the scope before containment; the linked alerts and endpoint evidence are the starting point.`,
    severity: lead.severity,
    status: "new",
    assignee: "Unassigned",
    createdAt: now,
    updatedAt: now,
    slaMinutes: lead.severity === "critical" ? 60 : 120,
    slaDue: addMinutes(now, lead.severity === "critical" ? 60 : 120),
    alertIds: alerts.map((alert) => alert.id),
    endpointIds: incidentEndpoints,
    userIds: incidentUsers,
    mitre: incidentMitre,
    tasks: [
      { id: `TASK-${incidentId}-1`, title: `Validate ${lead.id} and the linked evidence`, done: false, owner: "Unassigned", due: addMinutes(now, 45) },
      { id: `TASK-${incidentId}-2`, title: "Scope affected endpoints and identities", done: false, owner: "Unassigned", due: addMinutes(now, 90) },
      { id: `TASK-${incidentId}-3`, title: "Decide on containment and document the rationale", done: false, owner: "Unassigned", due: addMinutes(now, 120) },
    ],
    notes: [],
    evidence: lead.evidence,
    playbookRunIds: [],
    responseActionIds: [],
    impact: "Impact is not yet confirmed. The batch includes endpoint, identity, and network evidence that may indicate active intrusion.",
    storyline: [
      {
        id: `ST-${incidentId}-1`,
        timestamp: addMinutes(now, -3),
        type: "detection",
        title: `${lead.ruleName} fired`,
        detail: `${lead.id} · ${lead.confidence}% confidence · ${lead.endpointHostname ?? lead.userName}`,
        severity: lead.severity,
        endpointId: lead.endpointId,
        userId: lead.userId,
        technique: lead.mitre[0],
        source: "Aegis XDR",
      },
      {
        id: `ST-${incidentId}-2`,
        timestamp: addMinutes(now, -2),
        type: lead.source === "email" ? "email" : lead.source === "network" ? "network" : "process",
        title: lead.processName ? `${lead.processName} execution observed` : `${sourceCategory(lead.source)} activity observed`,
        detail: lead.commandLine ?? lead.description,
        severity: lead.severity,
        endpointId: lead.endpointId,
        technique: lead.mitre[0],
        source: "Aegis XDR",
      },
      {
        id: `ST-${incidentId}-3`,
        timestamp: addMinutes(now, -1),
        type: "network",
        title: "Outbound activity requires validation",
        detail: lead.domain ? `TLS/HTTPS to ${lead.domain}` : `Review egress from ${lead.endpointHostname ?? "the affected identity"}`,
        severity: lead.severity === "critical" ? "critical" : "high",
        endpointId: lead.endpointId,
        technique: lead.mitre[0],
        source: "Aegis XDR",
      },
    ],
    recommendedPlaybookId: playbookId,
    containmentStatus: "none",
    tags: ["live-shift", "auto-correlated", sourceCategory(lead.source).toLowerCase()],
  };
  for (const alert of alerts) alert.incidentId = incidentId;

  // A new vulnerability is attached to the live fleet every other batch.
  const vulnerabilities: Vulnerability[] = [];
  if (batchIndex % 2 === 0) {
    const template = pick(rng, LIVE_VULNERABILITIES);
    const vulnerabilityId = `CVE-2026-${9000 + day * 20 + batchIndex}`;
    const affected = [endpoint.id, ...Array.from({ length: int(rng, 1, 3) }, () => pick(rng, existingEndpoints).id)];
    vulnerabilities.push({
      id: vulnerabilityId,
      title: template.title,
      description: template.description,
      cvss: template.cvss,
      epss: template.epss,
      severity: template.severity,
      published: addDays(now, -int(rng, 2, 30)),
      vendor: template.vendor,
      product: template.product,
      affectedEndpointIds: Array.from(new Set(affected)),
      patchAvailable: true,
      exploitedInWild: chance(rng, 0.35),
      remediation: template.remediation,
      status: "open",
      dueDate: addDays(now, int(rng, 7, 21)),
    });
    endpoint.vulnerabilityIds = Array.from(new Set([...endpoint.vulnerabilityIds, vulnerabilityId]));
  }

  // Email data: one message per batch, linked to an email alert when applicable.
  const emailUser = batchUsers.find((user) => user.id !== primaryUser.id) ?? primaryUser;
  const emailAlert = alerts.find((alert) => alert.source === "email");
  const emailId = `EML-LIVE-${nextNumber(input.emails, "EML-LIVE-", 8000)}`;
  const email: EmailMessage = {
    id: emailId,
    subject: emailAlert ? emailAlert.title : pick(rng, ["Updated supplier statement", "Benefits enrollment reminder", "Shared document: Q4 planning", "Invoice requires review"]),
    sender: `${pick(rng, ["billing", "notifications", "security", "docs"])}@${pick(rng, ["northwind-suppliers.com", "mailer-updates.net", "docs-share.io"])}`,
    senderName: pick(rng, ["Northwind Suppliers", "Benefits Team", "Document Services", "Accounts Receivable"]),
    recipients: [emailUser.email],
    receivedAt: now,
    verdict: emailAlert ? "malicious" : pick(rng, ["clean", "clean", "suspicious", "spam"] as EmailMessage["verdict"][]),
    action: emailAlert ? "delivered" : pick(rng, ["delivered", "delivered", "quarantined"] as EmailMessage["action"][]),
    attachments: chance(rng, 0.45) ? [{
      name: pick(rng, ["statement.pdf", "Invoice_88412.docm", "benefits.xlsx", "shared-doc.zip"]),
      sizeKb: int(rng, 42, 2400),
      hash: randomHex(rng, 32),
      type: "application/octet-stream",
      verdict: emailAlert ? "malicious" : "unknown",
    }] : [],
    urls: emailAlert ? [`https://${pick(rng, LIVE_DOMAINS)}/${slug(emailUser.name)}`] : [],
    clicks: emailAlert ? 1 : 0,
    userId: emailUser.id,
    endpointId: emailUser.id ? existingEndpoints.find((candidate) => candidate.userId === emailUser.id)?.id : undefined,
    alertId: emailAlert?.id,
    spf: emailAlert ? "fail" : "pass",
    dkim: emailAlert ? "fail" : "pass",
    dmarc: emailAlert ? "fail" : "pass",
    bodyPreview: emailAlert ? "Your invoice is ready. Sign in to review the attached statement." : "This is an automated notification from the Northwind service desk.",
    replyTo: emailAlert ? pick(rng, LIVE_DOMAINS) : undefined,
  };

  // Network telemetry: a suspicious callback plus a benign business flow.
  const networkBase = nextNumber(input.network, "FLW-LIVE-", 8000);
  const networkHost = input.endpoints.find((candidate) => candidate.id === lead.endpointId) ?? endpoint;
  const leadDomain = lead.domain ?? pick(rng, LIVE_DOMAINS);
  const leadIp = lead.remoteIp ?? pick(rng, LIVE_IPS);
  const network: NetworkFlow[] = [
    {
      id: `FLW-LIVE-${networkBase}`,
      timestamp: now,
      endpointId: networkHost.id,
      hostname: networkHost.hostname,
      processName: lead.processName ?? "unknown",
      userId: networkHost.userId,
      direction: "outbound",
      protocol: "HTTPS",
      srcIp: networkHost.ip,
      srcPort: int(rng, 49152, 65535),
      dstIp: leadIp,
      dstPort: 443,
      domain: leadDomain,
      bytes: int(rng, 120_000, 4_800_000),
      geo: pick(rng, ["NL", "DE", "SG", "US", "RU"]),
      asn: pick(rng, ["AS200373 PQ Hosting", "AS49505 Selectel", "AS13335 Cloudflare", "AS15169 Google"]),
      verdict: lead.isTruePositive ? "malicious" : "suspicious",
      category: sourceCategory(lead.source),
    },
    {
      id: `FLW-LIVE-${networkBase + 1}`,
      timestamp: now,
      endpointId: endpoint.id,
      hostname: endpoint.hostname,
      processName: "outlook.exe",
      userId: endpoint.userId,
      direction: "outbound",
      protocol: "HTTPS",
      srcIp: endpoint.ip,
      srcPort: int(rng, 49152, 65535),
      dstIp: "40.99.12.18",
      dstPort: 443,
      domain: "outlook.office365.com",
      bytes: int(rng, 24_000, 640_000),
      geo: "US",
      asn: "AS8075 Microsoft",
      verdict: "benign",
      category: "Business application",
    },
  ];

  // Event lake: enough telemetry to make hunts and the raw stream move.
  const eventBase = nextNumber(input.events, "EVT-LIVE-", 8000);
  const events: SecurityEvent[] = [];
  const pushEvent = (partial: Partial<SecurityEvent> & Pick<SecurityEvent, "source" | "category" | "action" | "message" | "severity">) => {
    const index = events.length;
    const id = `EVT-LIVE-${eventBase + index}`;
    events.push({
      id,
      timestamp: addMinutes(now, index),
      raw: { live: true, batch: batchIndex, minute },
      ...partial,
    });
  };
  pushEvent({
    source: lead.source,
    category: `${lead.source}.detection`,
    action: "Detection matched",
    message: `${lead.ruleName} matched live telemetry on ${lead.endpointHostname ?? lead.userName}.`,
    severity: lead.severity,
    hostname: lead.endpointHostname,
    endpointId: lead.endpointId,
    userId: lead.userId,
    userName: lead.userName,
    processName: lead.processName,
    alertId: lead.id,
    mitre: lead.mitre,
  });
  pushEvent({
    source: "edr",
    category: "process.start",
    action: "Process started",
    message: `${lead.processName ?? "A new process"} started on ${lead.endpointHostname ?? endpoint.hostname}.`,
    severity: lead.severity === "critical" ? "high" : "medium",
    hostname: lead.endpointHostname ?? endpoint.hostname,
    endpointId: lead.endpointId ?? endpoint.id,
    userName: lead.userName ?? endpoint.userName,
    processName: lead.processName,
    commandLine: lead.commandLine,
    alertId: lead.id,
    mitre: lead.mitre,
  });
  pushEvent({
    source: "identity",
    category: "identity.signin",
    action: "Sign-in observed",
    message: `${primaryUser.name} signed in to Microsoft 365 from ${pick(rng, ["Austin, US", "Rotterdam, NL", "Singapore, SG", "London, UK"])}.`,
    severity: primarySource === "identity" ? "high" : "info",
    userName: primaryUser.name,
    userId: primaryUser.id,
    ip: randomIp(rng),
    domain: "login.microsoftonline.com",
    alertId: primarySource === "identity" ? lead.id : undefined,
    mitre: ["T1078"],
  });
  pushEvent({
    source: "email",
    category: "email.message",
    action: email.action === "quarantined" ? "Quarantined" : "Delivered",
    message: `${email.subject} from ${email.sender} to ${email.recipients.join(", ")}.`,
    severity: email.verdict === "malicious" ? "high" : "info",
    userName: emailUser.name,
    userId: emailUser.id,
    alertId: email.alertId,
    domain: email.sender.split("@")[1],
    mitre: email.verdict === "malicious" ? ["T1566"] : [],
  });
  pushEvent({
    source: "network",
    category: "network.flow",
    action: "Outbound connection",
    message: `${networkHost.hostname} connected to ${leadDomain} over HTTPS.`,
    severity: lead.isTruePositive ? "high" : "medium",
    hostname: networkHost.hostname,
    endpointId: networkHost.id,
    userName: networkHost.userName,
    processName: lead.processName,
    ip: networkHost.ip,
    dstIp: leadIp,
    domain: leadDomain,
    alertId: lead.id,
    mitre: lead.mitre,
  });
  pushEvent({
    source: "edr",
    category: "file.create",
    action: "File created",
    message: `New file written under a user profile on ${endpoint.hostname}.`,
    severity: "info",
    hostname: endpoint.hostname,
    endpointId: endpoint.id,
    userName: endpoint.userName,
    processName: lead.processName ?? "explorer.exe",
    filePath: `C:\\Users\\${endpoint.userName.split(" ")[0].toLowerCase()}\\AppData\\Local\\Temp\\${randomHex(rng, 4)}.tmp`,
    hash: randomHex(rng, 32),
    mitre: ["T1105"],
  });
  pushEvent({
    source: "cloud",
    category: "cloud.api",
    action: "API call",
    message: `${pick(rng, ["ListBuckets", "GetCallerIdentity", "CreateUser", "PutObject"])} observed from a live workload identity.`,
    severity: chance(rng, 0.5) ? "medium" : "info",
    userName: primaryUser.name,
    userId: primaryUser.id,
    ip: randomIp(rng),
    alertId: lead.source === "cloud" ? lead.id : undefined,
    mitre: ["T1078"],
  });
  pushEvent({
    source: "dns",
    category: "dns.query",
    action: "DNS query",
    message: `${endpoint.hostname} resolved ${leadDomain}.`,
    severity: "info",
    hostname: endpoint.hostname,
    endpointId: endpoint.id,
    domain: leadDomain,
    dstIp: leadIp,
    mitre: ["T1071.004"],
  });

  // Identity: append a sign-in to the affected user so the identity page moves.
  const signIn: SignIn = {
    id: `SGN-LIVE-${nextNumber(input.users.flatMap((user) => user.signIns), "SGN-LIVE-", 8000)}`,
    userId: primaryUser.id,
    userName: primaryUser.name,
    timestamp: now,
    application: pick(rng, ["Microsoft 365", "AWS Console", "Okta", "VPN"]),
    ip: randomIp(rng),
    geo: pick(rng, ["Austin, US", "Rotterdam, NL", "Singapore, SG", "London, UK"]),
    device: pick(rng, ["Windows 11 · Chrome", "macOS · Safari", "Linux · Firefox", "iOS · Edge"]),
    result: primarySource === "identity" ? pick(rng, ["success", "failure"]) : "success",
    risk: primarySource === "identity" ? "high" : "low",
    reason: primarySource === "identity" ? "New device or location for this identity" : "Normal sign-in pattern",
    mfa: primaryUser.mfaEnabled ? "push" : "none",
  };
  const updatedUsers = input.users.map((user) => user.id === primaryUser.id
    ? { ...user, lastLogin: now, riskScore: Math.min(96, user.riskScore + (primarySource === "identity" ? 4 : 1)), signIns: [signIn, ...user.signIns].slice(0, 24) }
    : user);

  const detectionHits: Record<string, number> = {};
  for (const alert of alerts) detectionHits[alert.ruleId] = (detectionHits[alert.ruleId] ?? 0) + 1;
  const sourceUpdates: LogSource[] = Array.from(new Set([lead.source, "edr", "identity", "email", "network", "cloud", "dns"]));

  return {
    alerts,
    incidents: [incident],
    endpoints: [endpoint],
    users: updatedUsers,
    vulnerabilities,
    emails: [email],
    network,
    events,
    detectionHits,
    sourceUpdates,
    summary: {
      alerts: alerts.length,
      incidents: 1,
      endpoints: 1,
      events: events.length,
      network: network.length,
      emails: 1,
      vulnerabilities: vulnerabilities.length,
      identities: 1,
    },
  };
}

function severityWeight(severity: Severity): number {
  if (severity === "critical") return 5;
  if (severity === "high") return 4;
  if (severity === "medium") return 3;
  if (severity === "low") return 2;
  return 1;
}

export function liveDataSummary(batch: LiveBatch): string {
  const parts = [
    `+${batch.summary.alerts} alerts`,
    `+${batch.summary.incidents} incident`,
    `+${batch.summary.endpoints} endpoint`,
    `+${batch.summary.events} events`,
    `+${batch.summary.network} flows`,
    `+${batch.summary.emails} email`,
    `+${batch.summary.identities} sign-in`,
  ];
  if (batch.summary.vulnerabilities > 0) parts.push(`+${batch.summary.vulnerabilities} CVE`);
  return parts.join(" · ");
}

export function applyDetectionHits(detections: DetectionRule[], hits: Record<string, number>, now: string): DetectionRule[] {
  return detections.map((detection) => {
    const count = hits[detection.id];
    if (!count) return detection;
    return { ...detection, hits: detection.hits + count, lastHit: now };
  });
}
