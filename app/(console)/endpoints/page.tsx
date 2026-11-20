"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  EmptyState,
  Kpi,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
  RiskBar,
  Search,
  StatusChip,
  SimTime,
} from "@/components/ui";
import { MiniBarRow } from "@/components/charts";
import { Icon } from "@/components/icons";
import { useSoc } from "@/lib/store";
import { riskBand } from "@/lib/format";
import type { EndpointStatus, Platform } from "@/lib/types";

const PAGE_SIZE = 20;

export default function EndpointsPage() {
  const endpoints = useSoc((s) => s.endpoints);
  const alerts = useSoc((s) => s.alerts);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const [criticality, setCriticality] = useState("all");
  const [risk, setRisk] = useState("all");
  const [department, setDepartment] = useState("all");
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState("risk");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = endpoints.filter((endpoint) => {
      if (platform !== "all" && endpoint.platform !== platform) return false;
      if (status !== "all" && endpoint.status !== status) return false;
      if (criticality !== "all" && endpoint.criticality !== criticality) return false;
      if (department !== "all" && endpoint.department !== department) return false;
      if (risk !== "all" && riskBand(endpoint.riskScore) !== risk) return false;
      if (q && !`${endpoint.hostname} ${endpoint.id} ${endpoint.ip} ${endpoint.userName} ${endpoint.department} ${endpoint.siteName} ${endpoint.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
    rows.sort((a, b) => {
      if (sort === "hostname") return a.hostname.localeCompare(b.hostname);
      if (sort === "alerts") return b.openAlerts - a.openAlerts;
      if (sort === "risk") return b.riskScore - a.riskScore;
      if (sort === "lastSeen") return b.lastSeen.localeCompare(a.lastSeen);
      return a.id.localeCompare(b.id);
    });
    return rows;
  }, [endpoints, search, platform, status, criticality, department, risk, sort]);

  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const stats = useMemo(() => ({
    online: endpoints.filter((e) => e.status === "online").length,
    isolated: endpoints.filter((e) => e.status === "isolated").length,
    risk: endpoints.filter((e) => e.riskScore >= 75).length,
    alerts: alerts.filter((a) => a.status !== "closed").length,
  }), [endpoints, alerts]);

  const topRisk = useMemo(() => [...endpoints].sort((a, b) => b.riskScore - a.riskScore).slice(0, 6), [endpoints]);
  const departments = useMemo(() => Array.from(new Set(endpoints.map((e) => e.department))).sort(), [endpoints]);

  return (
    <>
      <PageHeader
        guide="endpoints-header"
        eyebrow={<><span className="sim-dot" /> Investigate · Fleet inventory · {endpoints.length} managed</>}
        title="Endpoints"
        sub="Search the estate, assess endpoint risk, and pivot into process-level forensics. Isolation only changes network access; the sensor remains available for response."
        actions={
          <>
            <LinkBtn href="/hunt" icon="crosshair">Hunt the fleet</LinkBtn>
            <Btn icon="refresh" onClick={() => window.location.reload()}>Refresh</Btn>
          </>
        }
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Managed endpoints" value={endpoints.length} sub={`${stats.online} online · ${endpoints.length - stats.online} other`} icon="monitor" />
        <Kpi label="High risk" value={stats.risk} sub="Risk score ≥ 75" tone={stats.risk > 10 ? "alarm" : "warn"} icon="alert" />
        <Kpi label="Isolated" value={stats.isolated} sub="Network access removed" tone={stats.isolated > 0 ? "warn" : "good"} icon="shield" />
        <Kpi label="Open alerts" value={stats.alerts} sub="Across all endpoints" icon="alert" />
        <Kpi label="Missing patches" value={endpoints.reduce((sum, e) => sum + e.missingPatches, 0)} sub="Fleet-wide" icon="bug" />
        <Kpi label="Agent coverage" value="100%" sub="Aegis sensor · v23.4" tone="good" icon="shield-check" />
      </div>

      <div className="split-wide">
        <div>
          <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
            <Search value={search} onChange={(value) => { setSearch(value); setPage(0); }} placeholder="Search hostname, IP, user, tag…" className="grow" />
            <select className="select sm" value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(0); }} style={{ width: 110 }}>
              <option value="all">All OS</option>
              {["windows", "macos", "linux", "cloud"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className="select sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} style={{ width: 110 }}>
              <option value="all">All status</option>
              {(["online", "isolated", "offline", "stale"] as EndpointStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select sm" value={criticality} onChange={(e) => { setCriticality(e.target.value); setPage(0); }} style={{ width: 120 }}>
              <option value="all">All criticality</option>
              {["critical", "high", "standard", "low"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="select sm" value={risk} onChange={(e) => { setRisk(e.target.value); setPage(0); }} style={{ width: 110 }}>
              <option value="all">All risk</option>
              {["critical", "high", "medium", "low"].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <select className="select sm" value={department} onChange={(e) => { setDepartment(e.target.value); setPage(0); }} style={{ width: 130 }}>
              <option value="all">All departments</option>
              {departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="select sm" value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: 120 }}>
              <option value="risk">Highest risk</option>
              <option value="alerts">Most alerts</option>
              <option value="lastSeen">Last seen</option>
              <option value="hostname">Hostname</option>
            </select>
          </div>

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Endpoint</th>
                  <th>Platform</th>
                  <th>User / dept</th>
                  <th>Risk</th>
                  <th className="num">Alerts</th>
                  <th>Status</th>
                  <th>Last seen</th>
                  <th>Isolation</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((endpoint) => (
                  <tr key={endpoint.id} className="clickable">
                    <td>
                      <Link href={`/endpoints/${endpoint.id}`} className="host-cell" style={{ color: "inherit" }}>
                        <span className="host-icon"><Icon name={endpoint.platform === "cloud" ? "cloud" : "monitor"} size={12} /></span>
                        <span style={{ minWidth: 0 }}>
                          <span className="table-title" style={{ display: "block" }}>{endpoint.hostname}</span>
                          <span className="table-sub">{endpoint.id} · {endpoint.ip} · {endpoint.siteName}</span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className="mono tiny">{endpoint.os} {endpoint.osVersion}</span>
                      <div className="tiny faint">{endpoint.model}</div>
                    </td>
                    <td>
                      <span className="small">{endpoint.userName}</span>
                      <div className="tiny faint">{endpoint.department}</div>
                    </td>
                    <td style={{ width: 130 }}>
                      <RiskBar score={endpoint.riskScore} />
                      <div className="tiny faint" style={{ marginTop: 2 }}>{endpoint.riskDrivers[0] ?? "No active drivers"}</div>
                    </td>
                    <td className="num">{endpoint.openAlerts || <span className="faint">0</span>}</td>
                    <td><StatusChip status={endpoint.status} /></td>
                    <td className="mono-cell"><SimTime iso={endpoint.lastSeen} /></td>
                    <td>
                      {endpoint.status === "isolated" ? <Badge tone="warn" icon="shield">Isolated</Badge> : <span className="faint tiny">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pageRows.length === 0 ? (
              <EmptyState icon="search" title="No endpoints match" sub="Clear the filters or search a different hostname." action={<Btn size="sm" onClick={() => { setSearch(""); setPlatform("all"); setStatus("all"); setCriticality("all"); setRisk("all"); setDepartment("all"); }}>Reset filters</Btn>} />
            ) : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} endpoints · showing {page * PAGE_SIZE + 1}–{Math.min(filtered.length, (page + 1) * PAGE_SIZE)}</span>
            <div className="pagination">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>‹</button>
              {Array.from({ length: Math.min(8, pages) }, (_, i) => {
                const p = page < 4 ? i : page + i - 3;
                if (p < 0 || p >= pages) return null;
                return <button key={p} className={p === page ? "active" : ""} onClick={() => setPage(p)}>{p + 1}</button>;
              })}
              <button onClick={() => setPage(Math.min(pages - 1, page + 1))} disabled={page >= pages - 1}>›</button>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Fleet posture" icon="gauge" guide="endpoints-posture">
            <div className="row between" style={{ marginBottom: 7 }}>
              <span className="small faint">Online</span>
              <span className="mono small">{Math.round((stats.online / endpoints.length) * 100)}%</span>
            </div>
            <ProgressBar value={(stats.online / endpoints.length) * 100} />
            <div className="divider" />
            <MiniBarRow
              items={[
                { label: "Windows", value: endpoints.filter((e) => e.platform === "windows").length },
                { label: "macOS", value: endpoints.filter((e) => e.platform === "macos").length },
                { label: "Linux", value: endpoints.filter((e) => e.platform === "linux").length },
                { label: "Cloud", value: endpoints.filter((e) => e.platform === "cloud").length },
              ]}
            />
            <div className="divider" />
            <div className="row between"><span className="small faint">Disk encryption</span><Badge tone="ok">{endpoints.filter((e) => e.encryption === "enabled").length}</Badge></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Firewall enabled</span><span className="mono small">{endpoints.filter((e) => e.firewall === "enabled").length}</span></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Critical assets</span><span className="mono small">{endpoints.filter((e) => e.criticality === "critical").length}</span></div>
          </Panel>

          <Panel title="Highest risk" sub="Review before the queue" icon="alert" flush guide="endpoints-risk">
            <div style={{ padding: "4px 8px" }}>
              {topRisk.map((endpoint) => (
                <Link key={endpoint.id} href={`/endpoints/${endpoint.id}`} className="row between" style={{ padding: "7px 4px", borderBottom: "1px solid rgba(126,180,200,.06)", color: "inherit" }}>
                  <span style={{ minWidth: 0 }}>
                    <span className="truncate" style={{ display: "block", fontSize: 10.5 }}>{endpoint.hostname}</span>
                    <span className="mono tiny faint">{endpoint.id} · {endpoint.openAlerts} alerts</span>
                  </span>
                  <span className="risk-value" style={{ color: endpoint.riskScore >= 80 ? "var(--danger)" : "var(--warn)" }}>{endpoint.riskScore}</span>
                </Link>
              ))}
            </div>
          </Panel>

          <Panel title="Endpoint response" icon="zap">
            <ul className="bullet-list">
              <li>Isolation preserves the management channel so you can still kill processes and collect evidence.</li>
              <li>Quarantine encrypts and moves the file; release restores it from the vault.</li>
              <li>Collect a forensic package before reimaging if the host may become evidence.</li>
            </ul>
            <LinkBtn href="/response" size="sm" variant="subtle" icon="zap" className="block mt-8">Open response ledger</LinkBtn>
          </Panel>
        </div>
      </div>
    </>
  );
}
