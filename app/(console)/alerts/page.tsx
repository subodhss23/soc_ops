"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  ConfirmDialog,
  EmptyState,
  Kpi,
  PageHeader,
  Panel,
  Search,
  SeverityChip,
  SimTime,
  SlaChip,
  SourceChip,
  StatusChip,
} from "@/components/ui";
import { AlertDrawer } from "@/components/alert-drawer";
import { Icon } from "@/components/icons";
import { MitreChip, SourceIcon } from "@/components/ui";
import { closeAlert, escalateAlert, triageAlert, useSoc } from "@/lib/store";
import { TACTIC_BY_ID, tacticFor } from "@/lib/mitre";
import type { AlertStatus, Disposition, Severity } from "@/lib/types";
import { useSimNow } from "@/lib/store";
import { SEVERITY_ORDER, slaLabel } from "@/lib/format";

type View = "open" | "mine" | "critical" | "sla" | "new" | "flagged" | "closed" | "all";

const VIEWS: Array<{ id: View; label: string; icon: React.ComponentProps<typeof Icon>["name"] }> = [
  { id: "open", label: "All open", icon: "list" },
  { id: "mine", label: "My queue", icon: "user" },
  { id: "critical", label: "Critical unassigned", icon: "siren" },
  { id: "sla", label: "SLA at risk", icon: "timer" },
  { id: "new", label: "New today", icon: "spark" },
  { id: "flagged", label: "Flagged", icon: "flag" },
  { id: "closed", label: "Closed", icon: "check-circle" },
  { id: "all", label: "Everything", icon: "layers" },
];

const PAGE_SIZE = 20;

export default function AlertsPage() {
  const alerts = useSoc((s) => s.alerts);
  const users = useSoc((s) => s.users);
  const profile = useSoc((s) => s.profile);
  const now = useSimNow();

  const [view, setView] = useState<View>("open");
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [source, setSource] = useState("all");
  const [tactic, setTactic] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [sort, setSort] = useState("priority");
  const [page, setPage] = useState(0);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [bulkClose, setBulkClose] = useState(false);
  const [bulkDisposition, setBulkDisposition] = useState<Disposition>("malicious");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const open = params.get("open");
    if (open && alerts.some((a) => a.id === open)) {
      setDrawer(open);
      const url = new URL(window.location.href);
      url.searchParams.delete("open");
      window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    }
  }, [alerts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = alerts.filter((alert) => {
      if (view === "open" && alert.status === "closed") return false;
      if (view === "closed" && alert.status !== "closed") return false;
      if (view === "mine" && (alert.assignee !== profile?.name || alert.status === "closed")) return false;
      if (view === "critical" && !(alert.severity === "critical" && (!alert.assignee || alert.assignee === "Unassigned"))) return false;
      if (view === "sla") {
        if (alert.status === "closed") return false;
        const state = slaLabel(alert.slaDue, now).state;
        if (state === "ok") return false;
      }
      if (view === "new" && alert.status !== "new") return false;
      if (view === "flagged" && (!alert.flagged || alert.status === "closed")) return false;
      if (severity !== "all" && alert.severity !== severity) return false;
      if (status !== "all" && alert.status !== status) return false;
      if (source !== "all" && alert.source !== source) return false;
      if (assignee !== "all" && (alert.assignee ?? "Unassigned") !== assignee) return false;
      if (tactic !== "all" && !alert.mitre.some((technique) => tacticFor(technique)?.id === tactic)) return false;
      if (q) {
        const haystack = `${alert.id} ${alert.title} ${alert.description} ${alert.endpointHostname ?? ""} ${alert.userName ?? ""} ${alert.ruleName} ${alert.mitre.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      if (sort === "newest") return b.timestamp.localeCompare(a.timestamp);
      if (sort === "severity") return SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] || a.timestamp.localeCompare(b.timestamp);
      if (sort === "sla") return a.slaDue.localeCompare(b.slaDue);
      if (sort === "confidence") return b.confidence - a.confidence;
      return SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] || a.slaDue.localeCompare(b.slaDue);
    });
    return rows;
  }, [alerts, view, search, severity, status, source, tactic, assignee, sort, profile, now]);

  useEffect(() => {
    setPage(0);
    setCursor(0);
  }, [view, search, severity, status, source, tactic, assignee, sort]);

  const advancedFilterCount = [source, tactic, assignee].filter((value) => value !== "all").length + (sort !== "priority" ? 1 : 0);
  const pageRows = useMemo(() => filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE), [filtered, page]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const counts = useMemo(() => ({
    open: alerts.filter((a) => a.status !== "closed").length,
    critical: alerts.filter((a) => a.status !== "closed" && a.severity === "critical").length,
    unassigned: alerts.filter((a) => a.status === "new" && !a.assignee).length,
    sla: alerts.filter((a) => a.status !== "closed" && slaLabel(a.slaDue, now).state !== "ok").length,
    mine: alerts.filter((a) => a.status !== "closed" && a.assignee === profile?.name).length,
    closed: alerts.filter((a) => a.status === "closed").length,
    flagged: alerts.filter((a) => a.flagged && a.status !== "closed").length,
  }), [alerts, profile, now]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (drawer) return;
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") return;
      if (event.key.toLowerCase() === "j") {
        event.preventDefault();
        setCursor((c) => Math.min(pageRows.length - 1, c + 1));
      }
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCursor((c) => Math.max(0, c - 1));
      }
      if (event.key === "Enter" && pageRows[cursor]) {
        setDrawer(pageRows[cursor].id);
      }
      if (event.key.toLowerCase() === "t" && pageRows[cursor]) {
        triageAlert(pageRows[cursor].id);
      }
      if (event.key.toLowerCase() === "e" && pageRows[cursor]) {
        escalateAlert(pageRows[cursor].id);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer, pageRows, cursor]);

  function toggle(id: string) {
    setSelected((rows) => (rows.includes(id) ? rows.filter((x) => x !== id) : [...rows, id]));
  }

  function toggleAll() {
    const ids = pageRows.map((a) => a.id);
    const allSelected = ids.every((id) => selected.includes(id));
    setSelected(allSelected ? selected.filter((id) => !ids.includes(id)) : Array.from(new Set([...selected, ...ids])));
  }

  function bulkTriage() {
    for (const id of selected) triageAlert(id);
    setSelected([]);
  }

  function bulkEscalate() {
    for (const id of selected) escalateAlert(id);
    setSelected([]);
  }

  function doBulkClose() {
    for (const id of selected) closeAlert(id, bulkDisposition);
    setSelected([]);
    setBulkClose(false);
  }

  function exportCsv() {
    const header = "id,title,severity,status,source,host,user,mitre,created,assignee,confidence\n";
    const rows = filtered.map((a) => [a.id, a.title, a.severity, a.status, a.source, a.endpointHostname ?? "", a.userName ?? "", a.mitre.join("|"), a.timestamp, a.assignee ?? "", a.confidence].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `aegis-alerts-${view}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader
        guide="alerts-header"
        eyebrow={<><span className="sim-dot" /> Investigate · Queue health {counts.sla > 0 ? <span className="text-danger">· {counts.sla} SLA at risk</span> : null}</>}
        title="Alert Queue"
        sub="Triage detections from EDR, identity, email, network, and cloud. Read the evidence, decide the disposition, and document your reasoning."
        actions={
          <>
            <Btn data-guide="alerts-triage" variant="primary" icon="alert" onClick={() => pageRows[0] && setDrawer(pageRows[0].id)} disabled={pageRows.length === 0}>Triage next</Btn>
            <Btn data-guide="alerts-export" icon="download" onClick={exportCsv}>Export</Btn>
            <Btn data-guide="alerts-hunt" icon="crosshair" onClick={() => window.location.assign("/hunt")}>Hunt queue</Btn>
          </>
        }
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Open alerts" value={counts.open} sub={<><Icon name="alert" size={9} /> {counts.critical} critical</>} tone="warn" icon="alert" />
        <Kpi label="Unassigned" value={counts.unassigned} sub="Needs an owner" icon="users" />
        <Kpi label="SLA at risk" value={counts.sla} sub="Breach or <30m" tone="alarm" icon="timer" />
        <Kpi label="My queue" value={counts.mine} sub={profile ? `Assigned to ${profile.name.split(" ")[0]}` : "No profile"} icon="user" />
        <Kpi label="Closed" value={counts.closed} sub="Historical dispositions" tone="good" icon="check-circle" />
      </div>

      <div className="split-wide">
        <div>
          <div className="filter-bar" data-guide="alerts-filters" style={{ borderBottom: filtersOpen ? "0" : "1px solid var(--line)", borderRadius: filtersOpen ? "12px 12px 0 0" : 12, marginBottom: filtersOpen ? 0 : 10 }}>
            <Search value={search} onChange={setSearch} placeholder="Search title, host, user, technique…" className="grow" />
            <select className="select sm" value={severity} onChange={(e) => setSeverity(e.target.value)} style={{ width: 120 }}>
              <option value="all">All severity</option>
              {(["critical", "high", "medium", "low"] as Severity[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select sm" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 120 }}>
              <option value="all">All status</option>
              {(["new", "triaged", "investigating", "escalated", "closed"] as AlertStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Btn size="sm" variant={advancedFilterCount > 0 ? "subtle" : "ghost"} icon="filter" onClick={() => setFiltersOpen((open) => !open)}>
              Filters{advancedFilterCount > 0 ? ` · ${advancedFilterCount}` : ""}
            </Btn>
          </div>
          {filtersOpen ? (
            <div className="filter-bar" style={{ borderTop: 0, borderRadius: "0 0 12px 12px", marginBottom: 10 }}>
              <select className="select sm" value={source} onChange={(e) => setSource(e.target.value)} style={{ width: 130 }}>
                <option value="all">All sources</option>
                {["edr", "identity", "email", "network", "cloud", "siem", "dns", "firewall", "ai"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="select sm" value={tactic} onChange={(e) => setTactic(e.target.value)} style={{ width: 160 }}>
                <option value="all">All tactics</option>
                {Object.values(TACTIC_BY_ID).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select className="select sm" value={assignee} onChange={(e) => setAssignee(e.target.value)} style={{ width: 150 }}>
                <option value="all">All assignees</option>
                <option value="Unassigned">Unassigned</option>
                {Array.from(new Set(alerts.map((a) => a.assignee).filter(Boolean))).map((name) => <option key={name} value={name!}>{name}</option>)}
              </select>
              <select className="select sm" value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 140 }}>
                <option value="priority">Sort: priority</option>
                <option value="newest">Sort: newest</option>
                <option value="severity">Sort: severity</option>
                <option value="sla">Sort: SLA due</option>
                <option value="confidence">Sort: confidence</option>
              </select>
              <Btn size="sm" variant="ghost" icon="refresh" onClick={() => { setSource("all"); setTactic("all"); setAssignee("all"); setSort("priority"); }}>Reset</Btn>
            </div>
          ) : null}

          {selected.length > 0 ? (
            <div className="table-toolbar" style={{ borderRadius: 8, borderBottom: "1px solid var(--line)", marginBottom: 8 }}>
              <span className="small"><b>{selected.length}</b> selected</span>
              <div className="row">
                <Btn size="xs" icon="user" onClick={() => { for (const id of selected) triageAlert(id); setSelected([]); }}>Triage</Btn>
                <Btn size="xs" icon="siren" onClick={bulkEscalate}>Escalate</Btn>
                <Btn size="xs" variant="danger" icon="x-circle" onClick={() => setBulkClose(true)}>Close</Btn>
                <Btn size="xs" variant="ghost" onClick={() => setSelected([])}>Clear</Btn>
              </div>
            </div>
          ) : null}

          <div className="table-wrap" data-guide="alerts-table">
            <table className="data alerts-ledger">
              <thead>
                <tr>
                  <th style={{ width: 30 }}>
                    <input type="checkbox" className="checkbox" checked={pageRows.length > 0 && pageRows.every((a) => selected.includes(a.id))} onChange={toggleAll} aria-label="Select page" />
                  </th>
                  <th style={{ width: 82 }}>Severity</th>
                  <th>Alert</th>
                  <th style={{ width: 150 }}>Entity</th>
                  <th style={{ width: 160 }}>Status / SLA</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((alert, index) => {
                  const tacticInfo = alert.mitre[0] ? tacticFor(alert.mitre[0]) : undefined;
                  return (
                    <tr
                      key={alert.id}
                      className={`clickable ${selected.includes(alert.id) ? "selected" : ""} ${index === cursor ? "selected" : ""}`}
                      onClick={() => setDrawer(alert.id)}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" className="checkbox" checked={selected.includes(alert.id)} onChange={() => toggle(alert.id)} aria-label={`Select ${alert.id}`} />
                      </td>
                      <td style={{ width: 82 }}><SeverityChip severity={alert.severity} /></td>
                      <td>
                        <div className="row" style={{ gap: 7 }}>
                          <div className="host-icon" style={{ color: tacticInfo?.color ?? "var(--muted)" }}>
                            <SourceIcon source={alert.source} size={12} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="table-title truncate" style={{ maxWidth: 420 }} title={alert.title}>{alert.flagged ? "★ " : ""}{alert.title}</div>
                            <div className="table-sub">
                              <span>{alert.id}</span>
                              <span className="mini-sep" />
                              <span>{alert.source.toUpperCase()}</span>
                              {alert.mitre[0] ? <><span className="mini-sep" /><span style={{ color: tacticInfo?.color ?? "var(--info)" }}>{alert.mitre[0]}</span></> : null}
                              <span className="mini-sep" />
                              <span>{alert.confidence}%</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ width: 136 }}>
                        <div className="mono" style={{ fontSize: 10, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{alert.endpointHostname ?? alert.userName ?? "—"}</div>
                        <div className="tiny faint">{alert.userName ?? (alert.remoteIp ?? "identity signal")}</div>
                      </td>
                      <td style={{ width: 142 }}>
                        <StatusChip status={alert.status} />
                        <div className="row" style={{ gap: 7, marginTop: 4 }}>
                          <SlaChip due={alert.slaDue} />
                          <span className="mono" style={{ fontSize: 7, color: "var(--faint)" }}>
                            {alert.assignee ? alert.assignee.split(" ").map((part) => part[0]).join("").slice(0, 2) : "—"}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pageRows.length === 0 ? (
              <EmptyState
                icon="shield-check"
                title="No alerts match this view"
                sub="Try clearing a filter or switching to All open. A quiet queue is a good time to hunt."
                action={<Btn size="sm" onClick={() => { setView("open"); setSearch(""); setSeverity("all"); setStatus("all"); setSource("all"); setTactic("all"); setAssignee("all"); }}>Reset filters</Btn>}
              />
            ) : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} alerts · showing {page * PAGE_SIZE + 1}–{Math.min(filtered.length, (page + 1) * PAGE_SIZE)} · J/K navigate · T triage · E escalate</span>
            <div className="pagination">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>‹</button>
              {Array.from({ length: Math.min(6, pages) }, (_, i) => {
                const p = page < 3 ? i : page + i - 2;
                if (p < 0 || p >= pages) return null;
                return <button key={p} className={p === page ? "active" : ""} onClick={() => setPage(p)}>{p + 1}</button>;
              })}
              <button onClick={() => setPage(Math.min(pages - 1, page + 1))} disabled={page >= pages - 1}>›</button>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Saved views" icon="filter" flush guide="alerts-saved-views">
            <div style={{ padding: 7 }}>
              {VIEWS.map((item) => {
                const count =
                  item.id === "open" ? counts.open :
                  item.id === "mine" ? counts.mine :
                  item.id === "critical" ? counts.critical :
                  item.id === "sla" ? counts.sla :
                  item.id === "closed" ? counts.closed :
                  item.id === "flagged" ? counts.flagged :
                  alerts.length;
                return (
                  <button key={item.id} className={`saved-view ${view === item.id ? "active" : ""}`} onClick={() => setView(item.id)}>
                    <Icon name={item.icon} size={13} />
                    <span>{item.label}</span>
                    <span className="count">{count}</span>
                  </button>
                );
              })}
            </div>
          </Panel>



          <Panel title="Triage guidance" icon="spark">
            <ul className="bullet-list">
              <li>Read the detection logic before the title. Titles are summaries, not evidence.</li>
              <li>Pivot to the process and its parent. Malicious children of Office apps are a common pattern.</li>
              <li>Close benign alerts with a note. A silent close teaches nothing and hurts your quality score.</li>
              <li>Escalate when the blast radius crosses hosts, identities, or data.</li>
            </ul>
            <div className="divider" />
            <Link href="/academy/1" className="btn sm block" style={{ justifyContent: "space-between" }}>
              Day 1: Alert anatomy <Icon name="arrow-right" size={12} />
            </Link>
          </Panel>
        </div>
      </div>

      <AlertDrawer alertId={drawer} onClose={() => setDrawer(null)} onSelectAlert={setDrawer} />

      <ConfirmDialog
        open={bulkClose}
        onClose={() => setBulkClose(false)}
        onConfirm={doBulkClose}
        title={`Close ${selected.length} alerts`}
        confirmLabel="Close alerts"
        tone="primary"
      >
        <div className="stack-sm">
          <p className="small muted">Bulk dispositions are scored individually. Use this only when every selected alert shares the same assessment.</p>
          <select className="select" value={bulkDisposition} onChange={(e) => setBulkDisposition(e.target.value as Disposition)}>
            <option value="malicious">Malicious</option>
            <option value="suspicious">Suspicious</option>
            <option value="benign">Benign</option>
            <option value="policy-violation">Policy violation</option>
          </select>
          <div className="info-box warn">You will receive coaching feedback on each alert after closure.</div>
        </div>
      </ConfirmDialog>
    </>
  );
}
