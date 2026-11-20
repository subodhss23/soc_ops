"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  Drawer,
  EmptyState,
  InfoBox,
  Kpi,
  KV,
  PageHeader,
  Panel,
  Pagination,
  ProgressBar,
  Search,
  SeverityChip,
} from "@/components/ui";
import { MiniBarRow } from "@/components/charts";
import { Icon } from "@/components/icons";
import {
  acceptVulnRisk,
  createVulnTicket,
  inspectEntity,
  patchVulnerability,
  useSoc,
} from "@/lib/store";
import { usePagination } from "@/lib/pagination";
import type { Severity, Vulnerability } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/format";

export default function VulnerabilitiesPage() {
  const vulnerabilities = useSoc((s) => s.vulnerabilities);
  const endpoints = useSoc((s) => s.endpoints);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [exploited, setExploited] = useState("all");
  const [sort, setSort] = useState("risk");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(() => vulnerabilities.find((v) => v.id === selectedId), [vulnerabilities, selectedId]);
  useEffect(() => {
    if (selectedId) inspectEntity("vuln", selectedId);
  }, [selectedId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = vulnerabilities.filter((vuln) => {
      if (severity !== "all" && vuln.severity !== severity) return false;
      if (status !== "all" && vuln.status !== status) return false;
      if (exploited === "yes" && !vuln.exploitedInWild) return false;
      if (q && !`${vuln.id} ${vuln.title} ${vuln.vendor} ${vuln.product} ${vuln.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
    rows.sort((a, b) => {
      if (sort === "epss") return b.epss - a.epss;
      if (sort === "cvss") return b.cvss - a.cvss;
      if (sort === "due") return a.dueDate.localeCompare(b.dueDate);
      if (sort === "assets") return b.affectedEndpointIds.length - a.affectedEndpointIds.length;
      return b.cvss * b.epss - a.cvss * a.epss;
    });
    return rows;
  }, [vulnerabilities, search, severity, status, exploited, sort]);

  const pager = usePagination(filtered.length, `${search}|${severity}|${status}|${exploited}|${sort}`);

  const open = vulnerabilities.filter((v) => v.status === "open");
  const affected = new Set(vulnerabilities.flatMap((v) => v.affectedEndpointIds));

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Operate · Exposure management · {vulnerabilities.length} CVEs</>}
        title="Vulnerabilities"
        sub="Prioritize by exploitability and asset criticality, not CVSS alone. A critical score on an unreachable host is not the same as an exploited edge service."
        actions={<><Btn icon="download" onClick={() => downloadCsv(filtered)}>Export</Btn><Link href="/reports" className="btn subtle"><Icon name="chart" size={13} />Exposure report</Link></>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Open findings" value={open.length} sub={`${vulnerabilities.length} total CVEs`} tone="warn" icon="bug" />
        <Kpi label="Critically exposed" value={vulnerabilities.filter((v) => v.cvss >= 9 && v.status === "open").length} sub="CVSS 9.0+" tone="alarm" icon="alert" />
        <Kpi label="Exploited in wild" value={vulnerabilities.filter((v) => v.exploitedInWild).length} sub="Known exploitation" tone="alarm" icon="siren" />
        <Kpi label="Affected assets" value={affected.size} sub="Unique endpoints" icon="monitor" />
        <Kpi label="Median EPSS" value={`${Math.round((vulnerabilities.reduce((sum, v) => sum + v.epss, 0) / vulnerabilities.length) * 100)}%`} sub="Exploit likelihood" icon="gauge" />
        <Kpi label="Past due" value={vulnerabilities.filter((v) => new Date(v.dueDate).getTime() < Date.now() && v.status === "open").length} sub="Remediation SLA" tone="alarm" icon="timer" />
      </div>

      <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
        <Search value={search} onChange={setSearch} placeholder="Search CVE, vendor, product…" className="grow" />
        <select className="select sm" value={severity} onChange={(e) => setSeverity(e.target.value)} style={{ width: 120 }}>
          <option value="all">All severity</option>
          {(["critical", "high", "medium", "low"] as Severity[]).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select sm" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 120 }}>
          <option value="all">All status</option>
          {["open", "mitigated", "accepted", "patched"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select sm" value={exploited} onChange={(e) => setExploited(e.target.value)} style={{ width: 130 }}>
          <option value="all">All exploitation</option>
          <option value="yes">Exploited only</option>
        </select>
        <select className="select sm" value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 140 }}>
          <option value="risk">Risk priority</option>
          <option value="epss">EPSS</option>
          <option value="cvss">CVSS</option>
          <option value="assets">Affected assets</option>
          <option value="due">Due date</option>
        </select>
      </div>

      <div className="split-wide">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>CVE</th><th>Title</th><th className="num">CVSS</th><th className="num">EPSS</th><th>Exploited</th><th className="num">Assets</th><th>Status</th><th>Due</th></tr></thead>
            <tbody>
              {filtered.slice(pager.start, pager.end).map((vuln) => (
                <tr key={vuln.id} className="clickable" onClick={() => setSelectedId(vuln.id)}>
                  <td className="mono-cell">{vuln.id}</td>
                  <td>
                    <div className="table-title" style={{ maxWidth: 390 }}>{vuln.title}</div>
                    <div className="table-sub">{vuln.vendor} · {vuln.product}</div>
                  </td>
                  <td className="num">{vuln.cvss}</td>
                  <td className="num"><span style={{ color: vuln.epss > 0.7 ? "var(--danger)" : vuln.epss > 0.4 ? "var(--warn)" : "inherit" }}>{(vuln.epss * 100).toFixed(0)}%</span></td>
                  <td>{vuln.exploitedInWild ? <Badge tone="danger" icon="siren">In the wild</Badge> : <span className="faint tiny">—</span>}</td>
                  <td className="num">{vuln.affectedEndpointIds.length}</td>
                  <td><Badge tone={vuln.status === "patched" ? "ok" : vuln.status === "accepted" ? "warn" : "danger"}>{vuln.status}</Badge></td>
                  <td className="mono-cell">{formatDate(vuln.dueDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? <EmptyState icon="bug" title="No vulnerabilities match" sub="Clear filters or review the full exposure inventory." /> : null}
          <div className="table-footer">
            <span>{filtered.length} findings · showing {filtered.length === 0 ? 0 : pager.start + 1}–{pager.end} · {filtered.reduce((sum, v) => sum + v.affectedEndpointIds.length, 0)} asset links</span>
            <div className="row" style={{ gap: 10 }}>
              <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
              <span className="mono">EPSS × CVSS PRIORITY</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Exposure by severity" icon="chart">
            <MiniBarRow
              items={(["critical", "high", "medium", "low"] as Severity[]).map((s) => ({ label: s, value: vulnerabilities.filter((v) => v.severity === s && v.status === "open").length }))}
              color="var(--warn)"
            />
            <div className="divider" />
            <div className="row between"><span className="small faint">Patch available</span><span className="mono small">{vulnerabilities.filter((v) => v.patchAvailable).length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Accepted risk</span><span className="mono small">{vulnerabilities.filter((v) => v.status === "accepted").length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Patched</span><span className="mono small">{vulnerabilities.filter((v) => v.status === "patched").length}</span></div>
          </Panel>

          <Panel title="Exploited now" sub="Highest urgency" icon="siren" flush>
            <div style={{ padding: 8 }}>
              {vulnerabilities.filter((v) => v.exploitedInWild).sort((a, b) => b.epss - a.epss).slice(0, 6).map((vuln) => (
                <button key={vuln.id} className="saved-view" onClick={() => setSelectedId(vuln.id)}>
                  <span className={`status-dot ${vuln.severity}`} />
                  <span className="truncate">{vuln.id}</span>
                  <span className="count">{Math.round(vuln.epss * 100)}%</span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Prioritization" icon="spark">
            <ul className="bullet-list">
              <li>Exploited in the wild outranks a higher CVSS that is not being used.</li>
              <li>External exposure and crown-jewel assets raise urgency.</li>
              <li>A compensating control can buy time; document the risk acceptance.</li>
              <li>Patch the path an attacker actually used first.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? selected.id : "Vulnerability"}
        subtitle={selected ? <><SeverityChip severity={selected.severity} /><Badge tone={selected.exploitedInWild ? "danger" : "warn"}>{selected.exploitedInWild ? "Exploited in the wild" : "No known exploitation"}</Badge><Badge>{selected.status}</Badge><span className="mono">{selected.cvss} CVSS</span></> : null}
        footer={selected ? <><Btn variant="primary" icon="bug" onClick={() => createVulnTicket(selected.id)}>{selected.ticket ? `Ticket ${selected.ticket}` : "Create ticket"}</Btn><Btn icon="check-circle" onClick={() => patchVulnerability(selected.id)} disabled={selected.status === "patched"}>Mark patched</Btn><Btn variant="subtle" icon="scale" onClick={() => acceptVulnRisk(selected.id)} disabled={selected.status === "accepted"}>Accept risk</Btn></> : null}
      >
        {selected ? (
          <div className="stack">
            <p className="small" style={{ lineHeight: 1.7 }}>{selected.description}</p>
            <div className="stat-strip">
              <div><div className="stat-label">CVSS</div><div className="stat-value">{selected.cvss}</div></div>
              <div><div className="stat-label">EPSS</div><div className="stat-value">{(selected.epss * 100).toFixed(0)}%</div></div>
              <div><div className="stat-label">Assets</div><div className="stat-value">{selected.affectedEndpointIds.length}</div></div>
              <div><div className="stat-label">Published</div><div className="stat-value" style={{ fontSize: 9.5 }}>{formatDate(selected.published)}</div></div>
            </div>
            <div className="row between"><span className="small faint">Exploit likelihood</span><span className="mono tiny">EPSS {(selected.epss * 100).toFixed(0)}%</span></div>
            <ProgressBar value={selected.epss * 100} tone={selected.epss > 0.7 ? "danger" : "warn"} />
            <KV rows={[
              { k: "Vendor", v: selected.vendor },
              { k: "Product", v: selected.product },
              { k: "Patch available", v: selected.patchAvailable ? "Yes" : "No" },
              { k: "Status", v: selected.status },
              { k: "Due", v: formatDate(selected.dueDate) },
              { k: "Ticket", v: selected.ticket ?? "—" },
            ]} />
            <div className="section-title">Remediation</div>
            <div className="info-box">{selected.remediation}</div>
            <div className="section-title">Affected endpoints</div>
            {selected.affectedEndpointIds.slice(0, 8).map((id) => {
              const endpoint = endpoints.find((e) => e.id === id);
              return endpoint ? (
                <Link key={id} href={`/endpoints/${id}`} className="row between" style={{ padding: "6px 8px", border: "1px solid var(--line)", borderRadius: 6, color: "inherit" }}>
                  <span className="mono tiny">{endpoint.hostname}</span>
                  <Badge tone={endpoint.criticality === "critical" ? "danger" : "warn"}>{endpoint.criticality}</Badge>
                </Link>
              ) : null;
            })}
            <InfoBox tone={selected.exploitedInWild ? "danger" : "warn"} icon={selected.exploitedInWild ? "siren" : "info"}>
              {selected.exploitedInWild ? "Active exploitation changes the priority. Apply mitigation or remove exposure first, then patch." : "No known exploitation in this simulation. Use asset criticality and exposure to decide timing."}
            </InfoBox>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}

function downloadCsv(rows: Vulnerability[]) {
  const header = "cve,title,cvss,epss,severity,status,exploited,assets,due\n";
  const body = rows.map((v) => [v.id, v.title, v.cvss, v.epss, v.severity, v.status, v.exploitedInWild, v.affectedEndpointIds.length, v.dueDate].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "aegis-vulnerabilities.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}
