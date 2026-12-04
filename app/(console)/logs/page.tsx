"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Btn,
  EmptyState,
  Kpi,
  Modal,
  PageHeader,
  Panel,
  Search,
  SeverityChip,
  SourceChip,
  SourceIcon,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { StackedBars } from "@/components/charts";
import { useSoc, useSimNow } from "@/lib/store";
import { SOURCE_LABEL } from "@/lib/format";
import { formatDateTime } from "@/lib/format";
import type { LogSource, SecurityEvent, Severity } from "@/lib/types";

const PAGE_SIZE = 20;

export default function LogsPage() {
  const router = useRouter();
  const events = useSoc((s) => s.events);
  const now = useSimNow();
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<SecurityEvent | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events
      .filter((event) => {
        if (source !== "all" && event.source !== source) return false;
        if (severity !== "all" && event.severity !== severity) return false;
        if (q && !`${event.message} ${event.hostname ?? ""} ${event.userName ?? ""} ${event.processName ?? ""} ${event.domain ?? ""} ${event.id}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [events, source, severity, search]);

  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const volume = useMemo(() => {
    const end = new Date(now).getTime();
    const start = end - 24 * 3600 * 1000;
    const bucketMs = (end - start) / 12;
    const labels: string[] = [];
    const buckets = Array.from({ length: 12 }, (_, index) => {
      const d = new Date(start + index * bucketMs);
      labels.push(`${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`);
      return [0, 0, 0];
    });
    for (const event of events) {
      const t = new Date(event.timestamp).getTime();
      if (t < start || t > end) continue;
      const index = Math.min(11, Math.max(0, Math.floor((t - start) / bucketMs)));
      if (event.severity === "critical") buckets[index][0] += 1;
      else if (event.severity === "high") buckets[index][1] += 1;
      else buckets[index][2] += 1;
    }
    return buckets.map((values, index) => ({ label: labels[index], values }));
  }, [events, now]);

  const sourceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const event of events) counts[event.source] = (counts[event.source] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [events]);

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Investigate · Normalized event lake · {events.length.toLocaleString()} events</>}
        title="Event Lake"
        sub="Inspect the raw, normalized telemetry behind detections. Every source has a schema; every event has an owner, host, and timestamp."
        actions={
          <>
            <Btn icon="crosshair" onClick={() => router.push("/hunt")}>Query in Hunt</Btn>
            <Btn icon="download" onClick={() => downloadCsv(filtered)}>Export</Btn>
          </>
        }
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Total events" value={events.length.toLocaleString()} sub="30-day retention" icon="database" />
        <Kpi label="Last 24h" value={events.filter((e) => new Date(e.timestamp).getTime() > new Date(now).getTime() - 86400000).length.toLocaleString()} sub="All sources" icon="activity" />
        <Kpi label="High / critical" value={events.filter((e) => e.severity === "high" || e.severity === "critical").length.toLocaleString()} sub="Needs correlation" tone="warn" icon="alert" />
        <Kpi label="Sources" value={sourceCounts.length} sub="EDR, identity, cloud, network" icon="layers" />
        <Kpi label="Normalization" value="99.4%" sub="Schema coverage" tone="good" icon="check-circle" />
      </div>

      <div className="split-wide">
        <div>
          <Panel title="Ingest volume" sub="Last 24 hours · all sources" icon="chart" actions={<div className="chart-legend"><span><span className="legend-dot" style={{ background: "var(--danger)" }} />Critical</span><span><span className="legend-dot" style={{ background: "var(--warn)" }} />High</span><span><span className="legend-dot" style={{ background: "var(--info)" }} />Other</span></div>}>
            <StackedBars data={volume} colors={["var(--danger)", "var(--warn)", "var(--info)"]} height={100} />
          </Panel>

          <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, margin: "10px 0" }}>
            <Search value={search} onChange={(value) => { setSearch(value); setPage(0); }} placeholder="Search message, host, user, domain, event ID…" className="grow" />
            <select className="select sm" value={source} onChange={(e) => { setSource(e.target.value); setPage(0); }} style={{ width: 130 }}>
              <option value="all">All sources</option>
              {Object.entries(SOURCE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select className="select sm" value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(0); }} style={{ width: 120 }}>
              <option value="all">All severity</option>
              {(["critical", "high", "medium", "low", "info"] as Severity[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="table-wrap">
            <table className="data compact">
              <thead><tr><th>Time</th><th>Source</th><th>Severity</th><th>Host / user</th><th>Process</th><th>Event</th><th>Message</th></tr></thead>
              <tbody>
                {pageRows.map((event) => (
                  <tr key={event.id} className="clickable" onClick={() => setSelected(event)}>
                    <td className="mono-cell nowrap">{formatDateTime(event.timestamp)}</td>
                    <td><SourceChip source={event.source} /></td>
                    <td><SeverityChip severity={event.severity} small /></td>
                    <td className="mono-cell">{event.hostname ?? "—"}<div className="tiny faint">{event.userName ?? "—"}</div></td>
                    <td className="mono-cell">{event.processName ?? "—"}</td>
                    <td><span className="small">{event.action}</span><div className="mono tiny faint">{event.id}</div></td>
                    <td><span className="truncate tiny faint" style={{ display: "block", maxWidth: 380 }}>{event.message}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pageRows.length === 0 ? <EmptyState icon="search" title="No events match" sub="Clear the search or broaden the source filter." /> : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length.toLocaleString()} events · page {page + 1} of {pages}</span>
            <div className="pagination">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>‹</button>
              {Array.from({ length: Math.min(7, pages) }, (_, i) => {
                const p = page < 4 ? i : page + i - 3;
                if (p < 0 || p >= pages) return null;
                return <button key={p} className={p === page ? "active" : ""} onClick={() => setPage(p)}>{p + 1}</button>;
              })}
              <button onClick={() => setPage(Math.min(pages - 1, page + 1))} disabled={page >= pages - 1}>›</button>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Sources" sub="Event distribution" icon="layers" flush>
            <div style={{ padding: 8 }}>
              {sourceCounts.map(([key, count]) => (
                <button key={key} className="saved-view" onClick={() => setSource(key)}>
                  <SourceIcon source={key as LogSource} size={13} />
                  <span>{SOURCE_LABEL[key as LogSource]}</span>
                  <span className="count">{count.toLocaleString()}</span>
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="Schema notes" icon="info">
            <ul className="bullet-list">
              <li>EDR events include process ancestry, command line, hash, integrity, and signer state.</li>
              <li>Identity events include application, IP, geo, MFA method, and risk reason.</li>
              <li>Network events include domain, destination, bytes, and verdict.</li>
              <li>Cloud events include account, region, principal, and API action.</li>
            </ul>
            <div className="divider" />
            <button className="btn sm subtle block" onClick={() => router.push("/hunt")}>Pivot to Hunt <Icon name="arrow-right" size={11} /></button>
          </Panel>
          <Panel title="Retention" icon="clock">
            <div className="stack-sm">
              <div className="row between"><span className="small faint">Hot storage</span><span className="mono small">90 days</span></div>
              <div className="row between"><span className="small faint">Cold storage</span><span className="mono small">365 days</span></div>
              <div className="row between"><span className="small faint">Ingest lag</span><Badge tone="ok">2s</Badge></div>
              <div className="row between"><span className="small faint">Field coverage</span><span className="mono small">99.4%</span></div>
            </div>
          </Panel>
        </div>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `${selected.id} · ${selected.action}` : "Event"} size="lg">
        {selected ? (
          <div className="stack">
            <div className="row wrap">
              <SourceChip source={selected.source} />
              <SeverityChip severity={selected.severity} />
              <span className="mono tiny faint">{formatDateTime(selected.timestamp)}</span>
              <span className="mono tiny faint">{selected.category}</span>
            </div>
            <p className="small" style={{ lineHeight: 1.65 }}>{selected.message}</p>
            <div className="stat-strip">
              <div><div className="stat-label">Host</div><div className="stat-value" style={{ fontSize: 11 }}>{selected.hostname ?? "—"}</div></div>
              <div><div className="stat-label">User</div><div className="stat-value" style={{ fontSize: 11 }}>{selected.userName ?? "—"}</div></div>
              <div><div className="stat-label">Process</div><div className="stat-value" style={{ fontSize: 11 }}>{selected.processName ?? "—"}</div></div>
              <div><div className="stat-label">Source</div><div className="stat-value" style={{ fontSize: 11 }}>{selected.source}</div></div>
            </div>
            {selected.commandLine ? <div><div className="section-title">Command line</div><div className="cmdline">{selected.commandLine}</div></div> : null}
            <div className="section-title">Raw</div>
            <pre className="code-block" style={{ maxHeight: 360 }}>{JSON.stringify(selected.raw, null, 2)}</pre>
            <div className="row">
              {selected.endpointId ? <button className="btn sm" onClick={() => { setSelected(null); window.location.assign(`/endpoints/${selected.endpointId}`); }}>Open endpoint</button> : null}
              <Btn size="sm" variant="subtle" icon="copy" onClick={() => navigator.clipboard.writeText(JSON.stringify(selected, null, 2))}>Copy JSON</Btn>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function downloadCsv(events: SecurityEvent[]) {
  const header = "id,timestamp,source,severity,host,user,process,action,message\n";
  const body = events.slice(0, 5000).map((event) => [event.id, event.timestamp, event.source, event.severity, event.hostname ?? "", event.userName ?? "", event.processName ?? "", event.action, event.message].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "aegis-events.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}
