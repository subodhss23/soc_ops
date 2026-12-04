"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  EmptyState,
  Kpi,
  PageHeader,
  Pagination,
  Panel,
  Search,
  SeverityChip,
  SimTime,
  SlaChip,
  StatusChip,
} from "@/components/ui";
import { Donut, MiniBarRow } from "@/components/charts";
import { Icon } from "@/components/icons";
import { usePagination } from "@/lib/pagination";
import { useSoc } from "@/lib/store";
import type { IncidentStatus, Severity } from "@/lib/types";

export default function IncidentsPage() {
  const incidents = useSoc((s) => s.incidents);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [owner, setOwner] = useState("all");
  const [sort, setSort] = useState("priority");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = incidents.filter((incident) => {
      if (severity !== "all" && incident.severity !== severity) return false;
      if (status !== "all" && incident.status !== status) return false;
      if (owner !== "all" && incident.assignee !== owner) return false;
      if (q && !`${incident.id} ${incident.title} ${incident.summary} ${incident.tags.join(" ")} ${incident.mitre.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
    rows.sort((a, b) => {
      if (sort === "newest") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "sla") return a.slaDue.localeCompare(b.slaDue);
      if (sort === "alerts") return b.alertIds.length - a.alertIds.length;
      const order: Record<string, number> = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };
      return order[b.severity] - order[a.severity] || a.slaDue.localeCompare(b.slaDue);
    });
    return rows;
  }, [incidents, search, severity, status, owner, sort]);

  const open = incidents.filter((i) => i.status !== "closed");
  const statusMix = (["new", "investigating", "contained", "eradicated", "recovered", "closed"] as IncidentStatus[]).map((state) => ({
    label: state,
    value: incidents.filter((i) => i.status === state).length,
    color: state === "closed" ? "var(--faint)" : state === "new" ? "var(--info)" : state === "investigating" ? "var(--warn)" : state === "contained" ? "var(--ok)" : state === "eradicated" ? "var(--violet)" : "var(--muted)",
  })).filter((segment) => segment.value > 0);

  const pager = usePagination(filtered.length, `${search}|${severity}|${status}|${owner}|${sort}`);

  const attention = open.slice().sort((a, b) => a.slaDue.localeCompare(b.slaDue)).slice(0, 4);

  return (
    <>
      <PageHeader
        guide="incidents-header"
        eyebrow={<><span className="sim-dot" /> Operate · Cases · {open.length} active</>}
        title="Incidents"
        sub="Correlated intrusions that require ownership, containment, and a documented root cause. Open a workbench to command the response."
        actions={<Link href="/academy" className="btn icon"><Icon name="book" size={13} /> Incident command drills</Link>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Active incidents" value={open.length} sub={`${incidents.length} total cases`} tone="warn" icon="siren" />
        <Kpi label="Critical" value={open.filter((i) => i.severity === "critical").length} sub="CISO notification threshold" tone="alarm" icon="alert" />
        <Kpi label="Investigating" value={open.filter((i) => i.status === "investigating").length} sub="Owner engaged" icon="eye" />
        <Kpi label="Contained" value={open.filter((i) => i.status === "contained").length} sub="Scope stable" tone="good" icon="shield" />
        <Kpi label="SLA at risk" value={open.filter((i) => new Date(i.slaDue).getTime() < Date.now()).length} sub="Past target" tone="alarm" icon="timer" />
        <Kpi label="Closed" value={incidents.filter((i) => i.status === "closed").length} sub="With root cause" icon="check-circle" />
      </div>

      <div className="split-wide">
        <div>
          <div className="filter-bar" data-guide="incidents-filters" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
            <Search value={search} onChange={setSearch} placeholder="Search incident, technique, tag…" className="grow" />
            <select className="select sm" value={severity} onChange={(e) => setSeverity(e.target.value)} style={{ width: 120 }}>
              <option value="all">All severity</option>
              {(["critical", "high", "medium", "low"] as Severity[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select sm" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 130 }}>
              <option value="all">All status</option>
              {(["new", "investigating", "contained", "eradicated", "recovered", "closed"] as IncidentStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select sm" value={owner} onChange={(e) => setOwner(e.target.value)} style={{ width: 130 }}>
              <option value="all">All owners</option>
              {Array.from(new Set(incidents.map((i) => i.assignee))).map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
            <select className="select sm" value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 120 }}>
              <option value="priority">Priority</option>
              <option value="newest">Newest</option>
              <option value="sla">SLA due</option>
              <option value="alerts">Most alerts</option>
            </select>
          </div>

          <div className="table-wrap" data-guide="incidents-table">
            <table className="data">
              <thead><tr><th>Incident</th><th>Severity</th><th>Status</th><th>Owner</th><th>Scope</th><th>SLA</th><th>Updated</th></tr></thead>
              <tbody>
                {filtered.slice(pager.start, pager.end).map((incident) => (
                  <tr key={incident.id} className="clickable">
                    <td>
                      <Link href={`/incidents/${incident.id}`} style={{ color: "inherit" }}>
                        <div className="table-title" style={{ maxWidth: 380 }}>{incident.title}</div>
                        <div className="table-sub">{incident.id} · {incident.alertIds.length} alerts · {incident.tags.slice(0, 2).join(" · ")}</div>
                      </Link>
                    </td>
                    <td><SeverityChip severity={incident.severity} /></td>
                    <td><StatusChip status={incident.status} /></td>
                    <td className="mono-cell">{incident.assignee === "Unassigned" ? <span className="faint">Unassigned</span> : incident.assignee}</td>
                    <td className="mono-cell">{incident.endpointIds.length} hosts · {incident.userIds.length} users</td>
                    <td><SlaChip due={incident.slaDue} /></td>
                    <td className="mono-cell"><SimTime iso={incident.updatedAt} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 ? <EmptyState icon="siren" title="No incidents match" sub="Try a different status or clear the search." /> : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} incidents · showing {filtered.length === 0 ? 0 : pager.start + 1}–{pager.end} · {open.length} active</span>
            <div className="row" style={{ gap: 10 }}>
              <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
              <span className="mono">MTTR proxy 42m</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Case status" icon="chart" guide="incidents-status">
            <Donut segments={statusMix} size={130} center={incidents.length} centerSub="cases" />
          </Panel>
          <Panel title="SLA priority" sub="Next to breach" icon="timer" flush guide="incidents-sla">
            <div style={{ padding: 8 }}>
              {attention.map((incident) => (
                <Link key={incident.id} href={`/incidents/${incident.id}`} className="row between" style={{ padding: "8px 4px", borderBottom: "1px solid var(--line)", color: "inherit" }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="small truncate" style={{ maxWidth: 210 }}>{incident.title}</div>
                    <div className="mono tiny faint">{incident.id} · {incident.status}</div>
                  </div>
                  <SlaChip due={incident.slaDue} />
                </Link>
              ))}
            </div>
          </Panel>
          <Panel title="Response stages" icon="workflow">
            <MiniBarRow
              items={[
                { label: "New", value: incidents.filter((i) => i.status === "new").length },
                { label: "Investigating", value: incidents.filter((i) => i.status === "investigating").length },
                { label: "Contained", value: incidents.filter((i) => i.status === "contained").length },
                { label: "Closed", value: incidents.filter((i) => i.status === "closed").length },
              ]}
              color="var(--violet)"
            />
            <div className="divider" />
            <div className="small faint" style={{ lineHeight: 1.65 }}>A strong close includes classification, root cause, lessons learned, and verification that containment held.</div>
            <Link href="/academy/21" className="btn sm subtle block mt-8">Week 3 assessment <Icon name="arrow-right" size={11} /></Link>
          </Panel>
        </div>
      </div>
    </>
  );
}
