import type { SecurityEvent, Severity } from "./types";

export interface QueryResult {
  rows: Record<string, unknown>[];
  events: SecurityEvent[];
  total: number;
  scanned: number;
  error?: string;
  tookMs: number;
  summary: boolean;
  histogram: { label: string; count: number; critical: number; high: number }[];
  fields: string[];
}

type Predicate = (event: SecurityEvent) => boolean;

const SEVERITY_MAP: Record<string, number> = { info: 1, low: 2, medium: 3, high: 4, critical: 5 };

function splitStages(query: string): string[] {
  const stages: string[] = [];
  let current = "";
  let quote: string | null = null;
  for (const char of query) {
    if ((char === '"' || char === "'") && !quote) quote = char;
    else if (char === quote) quote = null;
    if (char === "|" && !quote) {
      stages.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) stages.push(current.trim());
  return stages;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function getField(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc == null || typeof acc !== "object") return undefined;
    return (acc as Record<string, unknown>)[key];
  }, obj);
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""));
}

function matchPredicate(event: SecurityEvent, predicate: string): Predicate {
  const text = predicate.trim();
  if (!text) return () => true;

  // field in (...)
  const inMatch = text.match(/^([\w.]+)\s+in\s*\(([^)]*)\)$/i);
  if (inMatch) {
    const field = inMatch[1];
    const values = inMatch[2].split(",").map((v) => unquote(v).toLowerCase());
    return (e) => {
      const value = getField(e, field);
      if (Array.isArray(value)) return value.some((v) => values.includes(String(v).toLowerCase()));
      return values.includes(String(value ?? "").toLowerCase());
    };
  }

  // field op value
  const match = text.match(/^([\w.]+)\s*(==|!=|>=|<=|>|<|contains|startswith|endswith|=)\s*(.+)$/i);
  if (match) {
    const field = match[1];
    const op = match[2].toLowerCase();
    const raw = match[3].trim();
    const values = raw.startsWith("(")
      ? raw.slice(1, -1).split(",").map((v) => unquote(v).toLowerCase())
      : [unquote(raw)];
    const needle = values[0];

    return (e) => {
      const value = getField(e, field);
      if (Array.isArray(value)) {
        const list = value.map((v) => String(v).toLowerCase());
        if (op === "contains") return list.includes(needle.toLowerCase());
        if (op === "==" || op === "=") return values.some((v) => list.includes(v));
        if (op === "!=") return !values.some((v) => list.includes(v));
        return false;
      }
      const str = String(value ?? "").toLowerCase();
      switch (op) {
        case "==":
        case "=":
          return str === needle.toLowerCase() || String(value) === needle;
        case "!=":
          return str !== needle.toLowerCase() && String(value) !== needle;
        case "contains":
          return str.includes(needle.toLowerCase());
        case "startswith":
          return str.startsWith(needle.toLowerCase());
        case "endswith":
          return str.endsWith(needle.toLowerCase());
        case ">":
          return compareValues(value, Number(needle) || needle) > 0;
        case "<":
          return compareValues(value, Number(needle) || needle) < 0;
        case ">=":
          return compareValues(value, Number(needle) || needle) >= 0;
        case "<=":
          return compareValues(value, Number(needle) || needle) <= 0;
        default:
          return false;
      }
    };
  }

  // bare word search
  const needle = unquote(text).toLowerCase();
  return (e) => JSON.stringify(e).toLowerCase().includes(needle);
}

function parseFilter(expression: string): Predicate {
  // OR groups of AND predicates. Deliberately simple and teachable.
  const orGroups = expression.split(/\s+or\s+/i);
  const groupPredicates: Predicate[][] = [];
  for (const group of orGroups) {
    const andParts = group.split(/\s+and\s+/i);
    groupPredicates.push(andParts.map((part) => matchPredicate({} as SecurityEvent, stripSearch(part))));
  }
  return (event) => groupPredicates.some((group) => group.every((fn) => fn(event)));
}

function stripSearch(part: string): string {
  const trimmed = part.trim();
  if (/^search\s+/i.test(trimmed)) return trimmed.replace(/^search\s+/i, "");
  return trimmed;
}

function parseValue(value: string): unknown {
  const v = unquote(value);
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === "true") return true;
  if (v === "false") return false;
  return v;
}

function histogram(events: SecurityEvent[]): QueryResult["histogram"] {
  if (events.length === 0) return [];
  const times = events.map((e) => new Date(e.timestamp).getTime());
  const min = Math.min(...times);
  const max = Math.max(...times);
  const span = Math.max(1, max - min);
  const bins = 24;
  const out = Array.from({ length: bins }, (_, i) => {
    const start = min + (span * i) / bins;
    const d = new Date(start);
    return {
      label: `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`,
      count: 0,
      critical: 0,
      high: 0,
      start,
      end: min + (span * (i + 1)) / bins,
    };
  });
  for (const event of events) {
    const t = new Date(event.timestamp).getTime();
    const index = Math.min(bins - 1, Math.max(0, Math.floor(((t - min) / span) * bins)));
    out[index].count++;
    if (event.severity === "critical") out[index].critical++;
    if (event.severity === "high") out[index].high++;
  }
  return out.map(({ label, count, critical, high }) => ({ label, count, critical, high }));
}

export function runQuery(events: SecurityEvent[], query: string, limit = 250): QueryResult {
  const started = performance.now();
  const empty = (error?: string): QueryResult => ({
    rows: [], events: [], total: 0, scanned: 0, error, tookMs: Math.round(performance.now() - started),
    summary: false, histogram: [], fields: [],
  });
  if (!query.trim()) return empty("Enter a query to search the event lake.");

  let stages: string[];
  try {
    stages = splitStages(query);
  } catch {
    return empty("Unable to parse the query pipeline.");
  }

  let filtered = events.slice(0, 5000);
  let summary = false;
  let summarize: { fn: "count" | "avg" | "sum" | "min" | "max"; field?: string; by?: string } | null = null;
  let sort: { field: string; dir: 1 | -1 } | null = null;
  let take = limit;

  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    if (!stage) continue;
    const lower = stage.toLowerCase();

    if (i === 0 && !/^(where|summarize|sort|take|limit|search)\b/i.test(stage)) {
      try {
        const predicate = parseFilter(stage);
        filtered = filtered.filter(predicate);
      } catch {
        return empty(`Could not parse filter: ${stage}`);
      }
      continue;
    }

    if (/^where\s+/i.test(stage)) {
      try {
        const predicate = parseFilter(stage.replace(/^where\s+/i, ""));
        filtered = filtered.filter(predicate);
      } catch {
        return empty(`Could not parse where clause: ${stage}`);
      }
      continue;
    }

    if (/^search\s+/i.test(stage)) {
      const needle = unquote(stage.replace(/^search\s+/i, "")).toLowerCase();
      filtered = filtered.filter((e) => JSON.stringify(e).toLowerCase().includes(needle));
      continue;
    }

    if (/^summarize\s+/i.test(stage)) {
      summary = true;
      const body = stage.replace(/^summarize\s+/i, "").trim();
      const match = body.match(/^(count|avg|sum|min|max)\(\s*([\w.]*)\s*\)(?:\s+by\s+([\w.]+))?$/i);
      if (!match) return empty("Unsupported summarize. Try: summarize count() by processName");
      summarize = { fn: match[1].toLowerCase() as "count", field: match[2] || undefined, by: match[3] || undefined };
      continue;
    }

    if (/^sort\s+(by\s+)?/i.test(stage)) {
      const body = stage.replace(/^sort\s+(by\s+)?/i, "").trim();
      const parts = body.split(/\s+/);
      const dir = parts[1]?.toLowerCase() === "asc" ? 1 : -1;
      sort = { field: parts[0], dir };
      continue;
    }

    if (/^(take|limit)\s+\d+$/i.test(stage)) {
      take = Math.min(500, Number(stage.replace(/^(take|limit)\s+/i, "")));
      continue;
    }

    return empty(`Unsupported pipeline stage: "${stage}". Supported: where, summarize, sort, take.`);
  }

  filtered = filtered.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const total = filtered.length;
  const hist = histogram(filtered);
  const fields = Array.from(new Set(filtered.slice(0, 100).flatMap((e) => Object.keys(e)))).sort();

  let rows: Record<string, unknown>[];
  let resultEvents: SecurityEvent[] = [];

  if (summary && summarize) {
    const groups = new Map<string, SecurityEvent[]>();
    const keyField = summarize.by ?? "__all";
    for (const event of filtered) {
      const key = summarize.by ? String(getField(event, summarize.by) ?? "(empty)") : "all";
      const bucket = groups.get(key) ?? [];
      bucket.push(event);
      groups.set(key, bucket);
    }
    rows = Array.from(groups.entries()).map(([key, bucket]) => {
      let value = bucket.length;
      if (summarize!.fn !== "count" && summarize!.field) {
        const nums = bucket
          .map((e) => Number(getField(e, summarize!.field!)))
          .filter((n) => Number.isFinite(n));
        if (summarize!.fn === "avg") value = nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;
        if (summarize!.fn === "sum") value = nums.reduce((a, b) => a + b, 0);
        if (summarize!.fn === "min") value = nums.length ? Math.min(...nums) : 0;
        if (summarize!.fn === "max") value = nums.length ? Math.max(...nums) : 0;
      }
      return { [keyField]: key, [summarize!.fn]: value, events: bucket.length };
    });
    if (sort) rows.sort((a, b) => compareValues(a[sort!.field], b[sort!.field]) * sort!.dir);
    rows = rows.slice(0, take);
  } else {
    if (sort) filtered = [...filtered].sort((a, b) => compareValues(getField(a, sort!.field), getField(b, sort!.field)) * sort!.dir);
    resultEvents = filtered.slice(0, take);
    rows = resultEvents.map((e) => ({
      timestamp: e.timestamp,
      source: e.source,
      severity: e.severity,
      hostname: e.hostname ?? "—",
      user: e.userName ?? "—",
      process: e.processName ?? "—",
      action: e.action,
      message: e.message,
      id: e.id,
    }));
  }

  return {
    rows, events: resultEvents, total, scanned: Math.min(events.length, 5000),
    tookMs: Math.round((performance.now() - started) * 10) / 10,
    summary, histogram: hist, fields,
  };
}

export const QUERY_TEMPLATES: Array<{ name: string; query: string; description: string }> = [
  {
    name: "Encoded PowerShell",
    query: 'source == "edr" and processName == "powershell.exe" and commandLine contains "-enc"',
    description: "Find hidden or encoded PowerShell execution.",
  },
  {
    name: "LSASS access",
    query: 'processName == "procdump64.exe" or commandLine contains "lsass"',
    description: "Credential dumping indicators.",
  },
  {
    name: "Beacon destinations",
    query: 'domain contains "updatesync" or dstIp == "185.234.72.19"',
    description: "Known Cobalt Strike infrastructure from the Silent Ledger campaign.",
  },
  {
    name: "Rare parent-child",
    query: 'source == "edr" and parentName == "WINWORD.EXE"',
    description: "Office applications spawning child processes.",
  },
  {
    name: "Impossible travel",
    query: 'source == "identity" and message contains "impossible travel"',
    description: "Identity anomalies from the cloud and SSO feeds.",
  },
  {
    name: "Top talkers by host",
    query: 'source == "network" | summarize count() by hostname | sort by count desc | take 15',
    description: "Count network events per host.",
  },
  {
    name: "Severity breakdown",
    query: 'severity in ("high","critical") | summarize count() by severity',
    description: "Aggregate high and critical events.",
  },
  {
    name: "Cloud IAM changes",
    query: 'source == "cloud" and action in ("CreateUser","AttachUserPolicy","CreateAccessKey","StopLogging")',
    description: "Privilege and persistence actions in AWS.",
  },
  {
    name: "Mining activity",
    query: 'domain contains "minexmr" or processName == "xmrig"',
    description: "Crypto mining pool and miner process.",
  },
  {
    name: "SMB lateral movement",
    query: 'protocol == "SMB" and direction == "lateral"',
    description: "Internal SMB sessions associated with lateral movement.",
  },
];

export function severityScore(value: Severity): number {
  return SEVERITY_MAP[value] ?? 0;
}
