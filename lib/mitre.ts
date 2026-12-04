// MITRE ATT&CK Enterprise subset used across the simulation.

export interface Tactic {
  id: string;
  short: string;
  name: string;
  color: string;
}

export const TACTICS: Tactic[] = [
  { id: "TA0043", short: "RECON", name: "Reconnaissance", color: "#7d8794" },
  { id: "TA0042", short: "RESDEV", name: "Resource Development", color: "#6f8a7a" },
  { id: "TA0001", short: "INITIAL", name: "Initial Access", color: "#b08a4e" },
  { id: "TA0002", short: "EXEC", name: "Execution", color: "#c25a4d" },
  { id: "TA0003", short: "PERSIST", name: "Persistence", color: "#a06f5c" },
  { id: "TA0004", short: "PRIV", name: "Privilege Escalation", color: "#8e4f43" },
  { id: "TA0005", short: "EVASION", name: "Defense Evasion", color: "#8d94a0" },
  { id: "TA0006", short: "CRED", name: "Credential Access", color: "#d17a5e" },
  { id: "TA0007", short: "DISC", name: "Discovery", color: "#6f8fa8" },
  { id: "TA0008", short: "LATERAL", name: "Lateral Movement", color: "#9a7b5e" },
  { id: "TA0009", short: "COLLECT", name: "Collection", color: "#5f8f7d" },
  { id: "TA0011", short: "C2", name: "Command and Control", color: "#5d8f9a" },
  { id: "TA0010", short: "EXFIL", name: "Exfiltration", color: "#6d7fa3" },
  { id: "TA0040", short: "IMPACT", name: "Impact", color: "#b04a3e" },
];

export interface Technique {
  id: string;
  name: string;
  tactic: string;
  description: string;
}

export const TECHNIQUES: Record<string, Technique> = {
  T1566: { id: "T1566", name: "Phishing", tactic: "TA0001", description: "Adversaries send malicious messages to gain access." },
  "T1566.001": { id: "T1566.001", name: "Spearphishing Attachment", tactic: "TA0001", description: "Malicious attachment delivered by email." },
  "T1566.002": { id: "T1566.002", name: "Spearphishing Link", tactic: "TA0001", description: "Malicious link delivered by email." },
  T1190: { id: "T1190", name: "Exploit Public-Facing Application", tactic: "TA0001", description: "Exploitation of an internet-facing service." },
  T1078: { id: "T1078", name: "Valid Accounts", tactic: "TA0001", description: "Use of legitimate credentials for access." },
  T1059: { id: "T1059", name: "Command and Scripting Interpreter", tactic: "TA0002", description: "Abuse of command interpreters to execute commands." },
  "T1059.001": { id: "T1059.001", name: "PowerShell", tactic: "TA0002", description: "PowerShell used for execution and download." },
  "T1059.003": { id: "T1059.003", name: "Windows Command Shell", tactic: "TA0002", description: "cmd.exe used to execute commands." },
  "T1059.004": { id: "T1059.004", name: "Unix Shell", tactic: "TA0002", description: "Shell execution on Linux or macOS." },
  T1204: { id: "T1204", name: "User Execution", tactic: "TA0002", description: "Reliance on a user to execute malicious content." },
  "T1204.002": { id: "T1204.002", name: "Malicious File", tactic: "TA0002", description: "User opens a malicious document or file." },
  T1106: { id: "T1106", name: "Native API", tactic: "TA0002", description: "Direct native API calls used by malware." },
  T1569: { id: "T1569", name: "System Services", tactic: "TA0002", description: "Abuse of system services to execute code." },
  "T1569.002": { id: "T1569.002", name: "Service Execution", tactic: "TA0002", description: "Execution through a Windows service." },
  T1053: { id: "T1053", name: "Scheduled Task/Job", tactic: "TA0003", description: "Persistence via scheduled execution." },
  "T1053.005": { id: "T1053.005", name: "Scheduled Task", tactic: "TA0003", description: "Windows Task Scheduler persistence." },
  T1543: { id: "T1543", name: "Create or Modify System Process", tactic: "TA0003", description: "Persistence by creating or modifying a system service." },
  "T1543.001": { id: "T1543.001", name: "Launch Agent", tactic: "TA0003", description: "macOS LaunchAgent persistence." },
  T1547: { id: "T1547", name: "Boot or Logon Autostart Execution", tactic: "TA0003", description: "Autostart mechanisms used for persistence." },
  "T1547.001": { id: "T1547.001", name: "Registry Run Keys", tactic: "TA0003", description: "Registry Run key persistence on Windows." },
  T1136: { id: "T1136", name: "Create Account", tactic: "TA0003", description: "Creation of a new account for persistence." },
  T1098: { id: "T1098", name: "Account Manipulation", tactic: "TA0003", description: "Modification of accounts or permissions for persistence." },
  "T1505.003": { id: "T1505.003", name: "Web Shell", tactic: "TA0003", description: "Web shell deployed on an internet-facing server." },
  T1134: { id: "T1134", name: "Access Token Manipulation", tactic: "TA0004", description: "Token theft or impersonation to elevate privileges." },
  T1055: { id: "T1055", name: "Process Injection", tactic: "TA0004", description: "Code injected into another process." },
  T1027: { id: "T1027", name: "Obfuscated Files or Information", tactic: "TA0005", description: "Encoded or obfuscated payloads." },
  "T1027.010": { id: "T1027.010", name: "Command Obfuscation", tactic: "TA0005", description: "Obfuscated command-line arguments." },
  T1218: { id: "T1218", name: "System Binary Proxy Execution", tactic: "TA0005", description: "Trusted system binaries used to proxy execution." },
  "T1218.011": { id: "T1218.011", name: "Rundll32", tactic: "TA0005", description: "Rundll32 used to execute a malicious DLL." },
  T1070: { id: "T1070", name: "Indicator Removal", tactic: "TA0005", description: "Deletion of logs or artifacts." },
  "T1070.004": { id: "T1070.004", name: "File Deletion", tactic: "TA0005", description: "Malicious files deleted after use." },
  T1562: { id: "T1562", name: "Impair Defenses", tactic: "TA0005", description: "Security controls disabled or modified." },
  "T1562.001": { id: "T1562.001", name: "Disable or Modify Tools", tactic: "TA0005", description: "EDR or antivirus tampering." },
  T1497: { id: "T1497", name: "Virtualization/Sandbox Evasion", tactic: "TA0005", description: "Checks to avoid analysis environments." },
  T1003: { id: "T1003", name: "OS Credential Dumping", tactic: "TA0006", description: "Credential material extracted from the OS." },
  "T1003.001": { id: "T1003.001", name: "LSASS Memory", tactic: "TA0006", description: "LSASS process memory read for credentials." },
  T1110: { id: "T1110", name: "Brute Force", tactic: "TA0006", description: "Password guessing against accounts." },
  "T1110.003": { id: "T1110.003", name: "Password Spraying", tactic: "TA0006", description: "Low-volume guessing across many accounts." },
  T1621: { id: "T1621", name: "MFA Request Generation", tactic: "TA0006", description: "Repeated MFA prompts to fatigue a user." },
  T1528: { id: "T1528", name: "Steal Application Access Token", tactic: "TA0006", description: "OAuth or session token theft." },
  T1555: { id: "T1555", name: "Credentials from Password Stores", tactic: "TA0006", description: "Browser or keychain credential theft." },
  T1087: { id: "T1087", name: "Account Discovery", tactic: "TA0007", description: "Enumeration of accounts and groups." },
  T1082: { id: "T1082", name: "System Information Discovery", tactic: "TA0007", description: "Host, OS, and domain enumeration." },
  T1083: { id: "T1083", name: "File and Directory Discovery", tactic: "TA0007", description: "Filesystem enumeration." },
  T1018: { id: "T1018", name: "Remote System Discovery", tactic: "TA0007", description: "Discovery of remote hosts." },
  T1021: { id: "T1021", name: "Remote Services", tactic: "TA0008", description: "Remote access to other systems." },
  "T1021.002": { id: "T1021.002", name: "SMB/Windows Admin Shares", tactic: "TA0008", description: "Lateral movement over SMB admin shares." },
  "T1021.004": { id: "T1021.004", name: "SSH", tactic: "TA0008", description: "Lateral movement over SSH." },
  T1570: { id: "T1570", name: "Lateral Tool Transfer", tactic: "TA0008", description: "Copying tools between systems." },
  T1071: { id: "T1071", name: "Application Layer Protocol", tactic: "TA0011", description: "C2 over common application protocols." },
  "T1071.001": { id: "T1071.001", name: "Web Protocols", tactic: "TA0011", description: "HTTP/HTTPS command and control." },
  "T1071.004": { id: "T1071.004", name: "DNS", tactic: "TA0011", description: "DNS-based command and control." },
  T1095: { id: "T1095", name: "Non-Application Layer Protocol", tactic: "TA0011", description: "Raw TCP/UDP command and control." },
  T1573: { id: "T1573", name: "Encrypted Channel", tactic: "TA0011", description: "Encrypted C2 traffic." },
  T1041: { id: "T1041", name: "Exfiltration Over C2 Channel", tactic: "TA0010", description: "Data sent over the existing C2 channel." },
  T1567: { id: "T1567", name: "Exfiltration Over Web Service", tactic: "TA0010", description: "Exfiltration to a cloud or web service." },
  T1114: { id: "T1114", name: "Email Collection", tactic: "TA0009", description: "Mailbox access and collection." },
  T1530: { id: "T1530", name: "Data from Cloud Storage", tactic: "TA0009", description: "Data collected from cloud storage services." },
  "T1114.002": { id: "T1114.002", name: "Remote Email Collection", tactic: "TA0009", description: "Mailbox accessed via a remote service." },
  T1564: { id: "T1564", name: "Hide Artifacts", tactic: "TA0005", description: "Artifacts hidden from users and defenders." },
  "T1564.008": { id: "T1564.008", name: "Email Hiding Rules", tactic: "TA0005", description: "Inbox rules used to hide replies." },
  T1090: { id: "T1090", name: "Proxy", tactic: "TA0011", description: "Traffic routed through a proxy." },
  T1105: { id: "T1105", name: "Ingress Tool Transfer", tactic: "TA0011", description: "Download of tools or payloads." },
  T1486: { id: "T1486", name: "Data Encrypted for Impact", tactic: "TA0040", description: "Files encrypted for ransom." },
  T1496: { id: "T1496", name: "Resource Hijacking", tactic: "TA0040", description: "Use of victim resources for mining or other abuse." },
  T1490: { id: "T1490", name: "Inhibit System Recovery", tactic: "TA0040", description: "Backups and shadow copies destroyed." },
  T1489: { id: "T1489", name: "Service Stop", tactic: "TA0040", description: "Security or business services stopped." },
  T1529: { id: "T1529", name: "System Shutdown/Reboot", tactic: "TA0040", description: "Systems forcibly rebooted." },
  T1531: { id: "T1531", name: "Account Access Removal", tactic: "TA0040", description: "Account access removed to disrupt operations." },
};

export function technique(id: string): Technique | undefined {
  return TECHNIQUES[id];
}

export function techniqueName(id: string): string {
  return TECHNIQUES[id]?.name ?? id;
}

export function tacticFor(id: string): Tactic | undefined {
  const t = TECHNIQUES[id];
  return t ? TACTICS.find((x) => x.id === t.tactic) : undefined;
}

export function techniqueColor(id: string): string {
  return tacticFor(id)?.color ?? "#7d8794";
}

export const TACTIC_BY_ID: Record<string, Tactic> = Object.fromEntries(
  TACTICS.map((t) => [t.id, t]),
);
