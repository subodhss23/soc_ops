"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  Drawer,
  EmptyState,
  Kpi,
  KV,
  PageHeader,
  Panel,
  Search,
  SimTime,
  TabBar,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { useSoc } from "@/lib/store";
import type { ActionStatus, ActionType, ResponseAction } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

export default function ResponsePage() {
  const actions = useSoc((s) => s.responseActions);
  const auditLog = useSoc((s) => s.auditLog);
  const [tab, setTab] = useState("actions");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return actions.filter((action) => {
      if (status !== "all" && action.status !== status) return false;
      if (type !== "all" && action.type !== type) return false;
      if (q && !`${action.id} ${action.targetLabel} ${action.type} ${action.requestedBy} ${action.details}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }, [actions, search, status, type]);

  const selected = actions.find((a) => a.id === selectedId);
  const auditFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLog.filter((entry) => {
      if (status !== "all" && entry.category !== status) return false;
      if (q && !`${entry.action} ${entry.target} ${entry.detail} ${entry.actor}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [auditLog, search, status]);

  return (
    <>
      <PageHeader
        guide="response-header"
        eyebrow={<><span className="sim-dot" /> Operate · Action center · {actions.length} actions</>}
        title="Response Center"
        sub="Every containment action, block, credential reset, and quarantine in one auditable ledger. If it is not here, it did not happen."
        actions={<><Btn icon="download" onClick={() => exportCsv(filtered)}>Export ledger</Btn><Link href="/academy/20" className="btn subtle"><Icon name="workflow" size={13} />SOAR drill</Link></>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Total actions" value={actions.length} sub="All time" icon="zap" />
        <Kpi label="Running" value={actions.filter((a) => a.status === "running").length} sub="In flight" tone="warn" icon="refresh" />
        <Kpi label="Completed" value={actions.filter((a) => a.status === "completed").length} sub="Acknowledged" tone="good" icon="check-circle" />
        <Kpi label="Failed" value={actions.filter((a) => a.status === "failed").length} sub="Needs retry" tone="alarm" icon="x-circle" />
        <Kpi label="Reversible" value={actions.filter((a) => a.reversible).length} sub="Can be undone" icon="rotate" />
        <Kpi label="Audit entries" value={auditLog.length} sub="Every analyst action" icon="log" />
      </div>

      <div className="panel">
        <div className="filter-bar" style={{ border: 0, borderBottom: "1px solid var(--line)", borderRadius: 0 }}>
          <Search value={search} onChange={setSearch} placeholder="Search action, target, requester…" className="grow" />
          {tab === "actions" ? (
            <>
              <select className="select sm" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 120 }}>
                <option value="all">All status</option>
                {["running", "completed", "failed", "reversed", "pending"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="select sm" value={type} onChange={(e) => setType(e.target.value)} style={{ width: 150 }}>
                <option value="all">All actions</option>
                {Array.from(new Set(actions.map((a) => a.type))).map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </>
          ) : (
            <select className="select sm" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 130 }}>
              <option value="all">All categories</option>
              {["alert", "incident", "endpoint", "response", "identity", "email", "hunt", "detection", "vulnerability", "academy", "auth"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
        </div>
        <TabBar tabs={[{ id: "actions", label: "Action ledger", count: actions.length }, { id: "audit", label: "Audit trail", count: auditLog.length }]} active={tab} onChange={setTab} />
        <div style={{ padding: 14 }}>
          {tab === "actions" ? (
            <>
              <div className="table-wrap" data-guide="response-actions">
                <table className="data">
                  <thead><tr><th>Action</th><th>Target</th><th>Status</th><th>Requested</th><th>Incident</th><th>Blast radius</th><th>Reversible</th></tr></thead>
                  <tbody>
                    {filtered.map((action) => (
                      <tr key={action.id} className="clickable" onClick={() => setSelectedId(action.id)}>
                        <td><div className="table-title">{action.type}</div><div className="mono tiny faint">{action.id}</div></td>
                        <td className="mono-cell">{action.targetLabel}<div className="tiny faint">{action.targetType}</div></td>
                        <td><Badge tone={action.status === "completed" ? "ok" : action.status === "failed" ? "danger" : "warn"}>{action.status}</Badge></td>
                        <td className="mono-cell">{formatDateTime(action.requestedAt)}<div className="tiny faint">{action.requestedBy}</div></td>
                        <td>{action.incidentId ? <Link href={`/incidents/${action.incidentId}`} className="mono tiny">{action.incidentId}</Link> : <span className="faint">—</span>}</td>
                        <td className="tiny faint" style={{ maxWidth: 260 }}>{action.blastRadius}</td>
                        <td>{action.reversible ? <Badge tone="accent" icon="rotate">Yes</Badge> : <Badge>No</Badge>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 ? <EmptyState icon="zap" title="No actions yet" sub="Contain an endpoint, reset a user, or run a playbook to populate the ledger." action={<Link href="/endpoints" className="btn sm">Open endpoints</Link>} /> : null}
              </div>
              <div className="table-footer"><span>{filtered.length} actions · {filtered.filter((a) => a.status === "failed").length} failed</span><span className="mono">IMMUTABLE SIMULATION AUDIT</span></div>
            </>
          ) : (
            <div className="table-wrap">
              <table className="data compact">
                <thead><tr><th>Time</th><th>Actor</th><th>Category</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
                <tbody>
                  {auditFiltered.slice(0, 120).map((entry) => (
                    <tr key={entry.id}>
                      <td className="mono-cell nowrap">{formatDateTime(entry.timestamp)}</td>
                      <td className="mono-cell">{entry.actor}</td>
                      <td><Badge>{entry.category}</Badge></td>
                      <td className="small">{entry.action}</td>
                      <td className="mono-cell">{entry.target}</td>
                      <td className="tiny faint" style={{ maxWidth: 340 }}>{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {auditFiltered.length === 0 ? <EmptyState icon="log" title="Audit trail is empty" sub="Actions, dispositions, notes, and settings changes are recorded here." /> : null}
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `${selected.type} · ${selected.targetLabel}` : "Action"}
        subtitle={selected ? <><Badge tone={selected.status === "completed" ? "ok" : selected.status === "failed" ? "danger" : "warn"}>{selected.status}</Badge><span className="mono">{selected.id}</span><span className="mono">{selected.targetType}</span></> : null}
        footer={selected ? <>{selected.incidentId ? <Link href={`/incidents/${selected.incidentId}`} className="btn sm">Open incident</Link> : null}<Btn variant="ghost" onClick={() => setSelectedId(null)}>Close</Btn></> : null}
      >
        {selected ? (
          <div className="stack">
            <KV rows={[
              { k: "Requested by", v: selected.requestedBy },
              { k: "Requested", v: formatDateTime(selected.requestedAt) },
              { k: "Completed", v: selected.completedAt ? formatDateTime(selected.completedAt) : "—" },
              { k: "Target", v: selected.targetLabel },
              { k: "Reversible", v: selected.reversible ? "Yes" : "No" },
              { k: "Score impact", v: selected.scoreDelta !== undefined ? (selected.scoreDelta > 0 ? `+${selected.scoreDelta} XP` : `${selected.scoreDelta} XP`) : "—" },
            ]} />
            <div className="section-title">Details</div>
            <div className="info-box">{selected.details}</div>
            <div className="section-title">Blast radius</div>
            <p className="small muted">{selected.blastRadius}</p>
            <div className="section-title">Output</div>
            <pre className="code-block">{selected.output ?? `${selected.status === "completed" ? "Action acknowledged by the target." : selected.status === "failed" ? "Target did not acknowledge the action." : "Awaiting target acknowledgement."}`}</pre>
            <div className="row wrap">
              <Badge tone="accent" icon="check-circle">Audited</Badge>
              <Badge icon="clock">Simulation timestamp</Badge>
            </div>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}

function exportCsv(actions: ResponseAction[]) {
  const header = "id,type,targetType,targetLabel,status,requestedBy,requestedAt,incidentId,reversible\n";
  const body = actions.map((a) => [a.id, a.type, a.targetType, a.targetLabel, a.status, a.requestedBy, a.requestedAt, a.incidentId ?? "", a.reversible].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "aegis-response-actions.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}
