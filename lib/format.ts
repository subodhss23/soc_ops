import type { Severity, AlertStatus, IncidentStatus, LogSource, Platform, Verdict } from "./types";

export const SIM_EPOCH = "2026-11-02T08:00:00.000Z";
export const SHIFT_MINUTES = 480;
export const DAY_START_HOUR = 8;

export function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString();
}

export function minutesSince(iso: string, nowIso: string): number {
  return Math.round((new Date(nowIso).getTime() - new Date(iso).getTime()) / 60_000);
}

export function simDayStart(day: number): string {
  return addDays(SIM_EPOCH, day - 1);
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function clockFromMinutes(minute: number): string {
  const total = DAY_START_HOUR * 60 + Math.max(0, Math.min(SHIFT_MINUTES, minute));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function ageLabel(iso: string, nowIso: string): string {
  const mins = Math.max(0, minutesSince(iso, nowIso));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

export function slaLabel(dueIso: string, nowIso: string): { label: string; state: "ok" | "warn" | "breach" } {
  const mins = minutesSince(nowIso, dueIso);
  if (mins < 0) return { label: `${Math.abs(mins)}m over`, state: "breach" };
  if (mins < 30) return { label: `${mins}m left`, state: "warn" };
  if (mins < 120) return { label: `${mins}m left`, state: "ok" };
  return { label: `${Math.floor(mins / 60)}h ${mins % 60}m`, state: "ok" };
}

export function compactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(n);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function pct(n: number, digits = 0): string {
  return `${n.toFixed(digits)}%`;
}

export function truncate(value: string, max = 90): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
  info: "Info",
};

export const SEVERITY_COLOR: Record<Severity, string> = {
  critical: "#c0523b",
  high: "#d79a3b",
  medium: "#d79a3b",
  low: "#7fa3a6",
  info: "#9e9a89",
};

export const SOURCE_LABEL: Record<LogSource, string> = {
  edr: "EDR",
  identity: "Identity",
  email: "Email",
  network: "Network",
  cloud: "Cloud",
  siem: "SIEM",
  dns: "DNS",
  firewall: "Firewall",
  vulnerability: "Vulnerability",
  ai: "AI Gateway",
};

export const SOURCE_COLOR: Record<LogSource, string> = {
  edr: "#d79a3b",
  identity: "#b0816f",
  email: "#d79a3b",
  network: "#7fa3a6",
  cloud: "#7e9d83",
  siem: "#7fa3a6",
  dns: "#7fa3a6",
  firewall: "#b0816f",
  vulnerability: "#d79a3b",
  ai: "#b0816f",
};

export const STATUS_LABEL: Record<AlertStatus, string> = {
  new: "New",
  triaged: "Triaged",
  investigating: "Investigating",
  escalated: "Escalated",
  closed: "Closed",
};

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  new: "New",
  investigating: "Investigating",
  contained: "Contained",
  eradicated: "Eradicated",
  recovered: "Recovered",
  closed: "Closed",
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  cloud: "Cloud",
};

export const VERDICT_LABEL: Record<Verdict, string> = {
  malicious: "Malicious",
  suspicious: "Suspicious",
  benign: "Benign",
  unknown: "Unknown",
};

export function riskBand(score: number): "critical" | "high" | "medium" | "low" {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 35) return "medium";
  return "low";
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function kebab(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function titleCase(value: string): string {
  return value.replace(/(^|[-_ ])\w/g, (m) => m.toUpperCase()).replace(/[-_]/g, " ");
}
