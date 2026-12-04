"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Badge,
  Btn,
  EmptyState,
  InfoBox,
  KV,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  Search,
  SourceChip,
  SimTime,
} from "@/components/ui";
import { StackedBars } from "@/components/charts";
import { Icon } from "@/components/icons";
import { QUERY_TEMPLATES, runQuery, type QueryResult } from "@/lib/query";
import { usePagination } from "@/lib/pagination";
import { deleteSavedHunt, recordHuntRun, saveHunt, useSoc, useSimNow } from "@/lib/store";
import type { SecurityEvent } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

const RANGES = [
  { id: "1h", label: "1h", hours: 1 },
  { id: "24h", label: "24h", hours: 24 },
  { id: "7d", label: "7d", hours: 168 },
  { id: "30d", label: "30d", hours: 720 },
];

export default function HuntPage() {
  const router = useRouter();
  const events = useSoc((s) => s.events);
  const savedHunts = useSoc((s) => s.savedHunts);
  const recentQueries = useSoc((s) => s.recentQueries);
  const dataSources = useSoc((s) => s.dataSources);
  const now = useSimNow();
  const [query, setQuery] = useState(QUERY_TEMPLATES[0].query);
  const [range, setRange] = useState("24h");
  const [result, setResult] = useState<QueryResult | null>(null);
  const [selected, setSelected] = useState<SecurityEvent | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [huntName, setHuntName] = useState("");
  const [savedFeedback, setSavedFeedback] = useState(false);
  const firstRangeRender = useRef(true);

  const rangeHours = RANGES.find((r) => r.id === range)?.hours ?? 24;
  const scopedEvents = useMemo(() => {
    const cutoff = new Date(now).getTime() - rangeHours * 60 * 60 * 1000;
    return events.filter((event) => new Date(event.timestamp).getTime() >= cutoff);
  }, [events, now, rangeHours]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const incoming = params.get("query");
      const domain = params.get("domain");
      if (incoming) setQuery(incoming);
      else if (domain) setQuery(`domain == "${domain}"`);
    }
    setResult(runQuery(scopedEvents, query));
    // Initial render only; subsequent runs are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function execute(nextQuery = query) {
    const next = runQuery(scopedEvents, nextQuery);
    setResult(next);
    recordHuntRun(nextQuery, next.total);
  }

  useEffect(() => {
    if (firstRangeRender.current) {
      firstRangeRender.current = false;
      return;
    }
    setResult(runQuery(scopedEvents, query));
    // Re-run only when the time window changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const histogram = useMemo(() => {
    if (!result) return [];
    return result.histogram.map((bucket) => ({
      label: bucket.label,
      values: [bucket.critical, bucket.high, Math.max(0, bucket.count - bucket.critical - bucket.high)],
    }));
  }, [result]);

  function promote() {
    router.push(`/detections?promote=1&query=${encodeURIComponent(query)}`);
  }

  const summary = result?.summary;
  const pager = usePagination(
    result ? (summary ? result.rows.length : result.events.length) : 0,
    `${query}|${result?.scanned ?? 0}|${summary ? "summary" : "events"}`,
  );

  return (
    <>
      <PageHeader
        guide="hunt-header"
        eyebrow={<><span className="sim-dot" /> Investigate · Unified event lake · {events.length.toLocaleString()} events</>}
        title="Threat Hunt"
        sub="Ask a question, test a hypothesis, and pivot through EDR, identity, network, email, and cloud telemetry. Queries run locally against the simulation lake."
        actions={
          <>
            <Btn data-guide="hunt-save" icon="book" onClick={() => setSaveOpen(true)}>Save hunt</Btn>
            <Btn data-guide="hunt-promote" variant="subtle" icon="shield" onClick={promote}>Promote to detection</Btn>
            <Btn data-guide="hunt-run" variant="primary" icon="play" onClick={() => execute()}>Run query</Btn>
          </>
        }
      />

      <div className="split-wide">
        <div className="stack">
          <Panel title="Query" sub="KQL-like pipeline · where · summarize · sort · take" icon="terminal" guide="hunt-query" actions={<div className="row"><span className="mono tiny faint">{rangeHours}h window</span><div className="segmented">{RANGES.map((r) => <button key={r.id} className={range === r.id ? "active" : ""} onClick={() => setRange(r.id)}>{r.label}</button>)}</div></div>}>
            <div style={{ position: "relative" }}>
              <textarea
                className="textarea"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") execute(); }}
                style={{ minHeight: 108, fontFamily: "var(--mono)", fontSize: 12, lineHeight: 1.7, background: "rgba(3,8,12,.45)" }}
                spellCheck={false}
              />
              <div className="row between" style={{ marginTop: 8 }}>
                <span className="tiny faint">⌘/Ctrl + Enter to run · {scopedEvents.length.toLocaleString()} events in scope</span>
                <div className="row">
                  <Btn size="sm" variant="subtle" icon="refresh" onClick={() => { setQuery(""); setResult(null); }}>Clear</Btn>
                  <Btn size="sm" variant="primary" icon="play" onClick={() => execute()}>Run</Btn>
                </div>
              </div>
            </div>
            {result?.error ? <InfoBox tone="danger" icon="x-circle">{result.error}</InfoBox> : null}
            <div className="row wrap mt-8" style={{ gap: 5 }}>
              {QUERY_TEMPLATES.slice(0, 6).map((template) => (
                <button key={template.name} className="chip" onClick={() => setQuery(template.query)} title={template.description}>
                  <Icon name="spark" size={9} />{template.name}
                </button>
              ))}
            </div>
          </Panel>

          {result ? (
            <>
              <div className="row between" style={{ flexWrap: "wrap", gap: 8 }}>
                <div className="row" style={{ gap: 8 }}>
                  <Badge tone={result.total > 0 ? "accent" : ""}>{result.total.toLocaleString()} matches</Badge>
                  <Badge>{result.scanned.toLocaleString()} scanned</Badge>
                  <Badge tone={result.tookMs < 50 ? "ok" : "warn"}>{result.tookMs}ms</Badge>
                  {summary ? <Badge tone="violet">summary</Badge> : null}
                </div>
                <div className="row">
                  <Btn size="xs" variant="subtle" icon="download" onClick={() => downloadCsv(result, query)}>Export CSV</Btn>
                </div>
              </div>

              <Panel title="Event volume" sub="Distribution across the query window" icon="chart">
                {histogram.length > 0 ? <StackedBars data={histogram} colors={["var(--danger)", "var(--warn)", "var(--info)"]} height={86} /> : <div className="small faint">No events matched.</div>}
              </Panel>

              <Panel title={summary ? "Aggregated results" : "Results"} sub={`${result.rows.length} rows displayed`} icon="table" flush guide="hunt-results">
                <div className="table-wrap flush">
                  <table className="data">
                    <thead>
                      {summary ? (
                        <tr>{Object.keys(result.rows[0] ?? {}).map((key) => <th key={key}>{key}</th>)}</tr>
                      ) : (
                        <tr><th>Time</th><th>Source</th><th>Severity</th><th>Host</th><th>User</th><th>Process</th><th>Event</th><th>Message</th></tr>
                      )}
                    </thead>
                    <tbody>
                      {summary
                        ? result.rows.slice(pager.start, pager.end).map((row, index) => (
                          <tr key={index}>
                            {Object.entries(row).map(([key, value]) => <td key={key} className={key === "count" ? "num mono-cell" : "mono-cell"}>{String(value)}</td>)}
                          </tr>
                        ))
                        : result.events.slice(pager.start, pager.end).map((event) => (
                          <tr key={event.id} className="clickable" onClick={() => setSelected(event)}>
                            <td className="mono-cell nowrap">{formatDateTime(event.timestamp)}</td>
                            <td><SourceChip source={event.source} /></td>
                            <td><Badge tone={event.severity === "critical" ? "danger" : event.severity === "high" ? "warn" : ""}>{event.severity}</Badge></td>
                            <td className="mono-cell">{event.hostname ?? "—"}</td>
                            <td className="mono-cell">{event.userName ?? "—"}</td>
                            <td className="mono-cell">{event.processName ?? "—"}</td>
                            <td><span className="small">{event.action}</span></td>
                            <td><span className="truncate tiny faint" style={{ display: "block", maxWidth: 360 }}>{event.message}</span></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {result.rows.length === 0 ? <EmptyState icon="search" title="No results" sub="Broaden the time range, remove a predicate, or try a different hypothesis." /> : null}
                </div>
                <div className="table-footer">
                  <span>{result.rows.length} rows · showing {(summary ? result.rows.length : result.events.length) === 0 ? 0 : pager.start + 1}–{pager.end} · scanned {result.scanned.toLocaleString()} events</span>
                  <div className="row" style={{ gap: 10 }}>
                    <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
                    <span className="mono" style={{ color: "var(--faint)" }}>AEGIS QUERY ENGINE</span>
                  </div>
                </div>
              </Panel>

              {result.fields.length > 0 && !summary ? (
                <Panel title="Fields in results" sub="Available for the next predicate" icon="list">
                  <div className="row wrap">{result.fields.slice(0, 22).map((field) => <span key={field} className="chip mono">{field}</span>)}</div>
                </Panel>
              ) : null}
            </>
          ) : (
            <Panel><EmptyState icon="terminal" title="Ready to hunt" sub="Run a template or write a query. Start with a hypothesis, not a broad search." /></Panel>
          )}
        </div>

        <div className="stack">
          <Panel title="Saved hunts" icon="book" flush guide="hunt-saved">
            <div style={{ padding: 8 }}>
              {savedHunts.map((hunt) => (
                <div key={hunt.id} className="row" style={{ gap: 3 }}>
                  <button className="saved-view" onClick={() => setQuery(hunt.query)} title={hunt.query}>
                    <Icon name="crosshair" size={13} />
                    <span className="truncate">{hunt.name}</span>
                    <span className="count">{hunt.resultCount}</span>
                  </button>
                  <button className="icon-btn" style={{ width: 24, height: 24 }} onClick={() => deleteSavedHunt(hunt.id)} aria-label={`Delete ${hunt.name}`} title="Delete saved hunt"><Icon name="trash" size={11} /></button>
                </div>
              ))}
              {savedHunts.length === 0 ? <div className="small faint" style={{ padding: 10 }}>No saved hunts.</div> : null}
              <button className="btn sm ghost block" onClick={() => setSaveOpen(true)}><Icon name="plus" size={12} />Save current query</button>
            </div>
          </Panel>

          <Panel title="Recent queries" sub="This workspace" icon="clock" flush>
            <div style={{ padding: 8 }}>
              {recentQueries.length === 0 ? <div className="small faint" style={{ padding: 8 }}>Run a hunt to build history.</div> : recentQueries.slice(0, 6).map((entry) => (
                <button key={entry.id} className="saved-view" onClick={() => setQuery(entry.query)} title={entry.query}>
                  <Icon name="refresh" size={12} />
                  <span className="truncate mono" style={{ fontSize: 9.5 }}>{entry.query}</span>
                  <span className="count">{entry.matches}</span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Templates" icon="spark" flush guide="hunt-templates">
            <div style={{ padding: 8 }}>
              {QUERY_TEMPLATES.map((template) => (
                <button key={template.name} className="saved-view" onClick={() => setQuery(template.query)} title={template.description}>
                  <Icon name="terminal" size={13} />
                  <span className="truncate">{template.name}</span>
                </button>
              ))}
            </div>
          </Panel>



          <Panel title="Query syntax" icon="help">
            <div className="code-block" style={{ fontSize: 9.5 }}>
{`source == "edr"
  and processName == "powershell.exe"
  and commandLine contains "-enc"

| where hostname == "WS-FIN-014"
| summarize count() by processName
| sort by count desc
| take 25`}
            </div>
            <div className="small faint mt-8" style={{ lineHeight: 1.6 }}>
              Supported: <span className="mono">== != contains startswith in &gt; &lt;</span>, <span className="mono">where</span>, <span className="mono">summarize count() by</span>, <span className="mono">sort</span>, <span className="mono">take</span>. Cap: 5,000 scanned events.
            </div>
          </Panel>
        </div>
      </div>

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save hunt"
        footer={<><Btn variant="ghost" onClick={() => setSaveOpen(false)}>Cancel</Btn><Btn variant="primary" icon="book" disabled={!huntName.trim()} onClick={() => { saveHunt(huntName, query, result?.total ?? 0); setHuntName(""); setSaveOpen(false); setSavedFeedback(true); setTimeout(() => setSavedFeedback(false), 2000); }}>Save</Btn></>}
      >
        <div className="stack-sm">
          <div className="field"><label>Hunt name</label><input className="input" value={huntName} onChange={(e) => setHuntName(e.target.value)} placeholder="e.g. Beaconing to rare TLDs" autoFocus /></div>
          <div className="field"><label>Query</label><div className="code-block" style={{ maxHeight: 140 }}>{query}</div></div>
          {savedFeedback ? <InfoBox tone="ok" icon="check-circle">Saved.</InfoBox> : null}
        </div>
      </Modal>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.action ?? "Event"} size="lg" footer={<>{selected?.endpointId ? <Link href={`/endpoints/${selected.endpointId}`} className="btn sm">Open endpoint</Link> : null}{selected?.processName ? <span className="mono tiny faint">{selected.processName}</span> : null}<Btn variant="ghost" onClick={() => setSelected(null)}>Close</Btn></>}>
        {selected ? (
          <div className="stack">
            <div className="row wrap">
              <SourceChip source={selected.source} />
              <Badge tone={selected.severity === "critical" ? "danger" : selected.severity === "high" ? "warn" : ""}>{selected.severity}</Badge>
              <span className="mono tiny faint">{selected.id}</span>
              <span className="mono tiny faint">{formatDateTime(selected.timestamp)}</span>
            </div>
            <p className="small" style={{ lineHeight: 1.65 }}>{selected.message}</p>
            <KV rows={[
              { k: "Host", v: selected.hostname ?? "—" },
              { k: "User", v: selected.userName ?? "—" },
              { k: "Process", v: selected.processName ?? "—" },
              { k: "Parent", v: selected.parentName ?? "—" },
              { k: "Command", v: selected.commandLine ? <span className="cmdline">{selected.commandLine}</span> : "—" },
              { k: "Domain", v: selected.domain ?? "—" },
              { k: "IP", v: selected.dstIp ?? selected.ip ?? "—" },
              { k: "File", v: selected.filePath ?? "—" },
              { k: "Category", v: selected.category },
            ]} />
            <div className="section-title">Raw event</div>
            <pre className="code-block" style={{ maxHeight: 320 }}>{JSON.stringify(selected.raw, null, 2)}</pre>
            <div className="section-title">Normalized event</div>
            <pre className="code-block" style={{ maxHeight: 260 }}>{JSON.stringify(selected, null, 2)}</pre>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function downloadCsv(result: QueryResult, query: string) {
  const rows = result.rows;
  const header = Object.keys(rows[0] ?? {}).join(",");
  const body = rows.map((row) => Object.values(row).map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([`${header}\n${body}`], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `aegis-hunt-${Date.now()}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
  void query;
}
