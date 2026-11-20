"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  CopyText,
  Drawer,
  EmptyState,
  InfoBox,
  Kpi,
  KV,
  Modal,
  PageHeader,
  Panel,
  Pagination,
  ProgressBar,
  Search,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { usePagination } from "@/lib/pagination";
import type { IntelIOC } from "@/lib/types";
import { addIntelIoc, blockIoc, inspectEntity, useSoc } from "@/lib/store";
import { formatDateTime } from "@/lib/format";

export default function IntelPage() {
  const intel = useSoc((s) => s.intel);
  const alerts = useSoc((s) => s.alerts);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [verdict, setVerdict] = useState("all");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ type: "ip" as IntelIOC["type"], value: "", verdict: "malicious" as IntelIOC["verdict"], description: "" });

  const selected = useMemo(() => intel.find((ioc) => ioc.id === selectedId), [intel, selectedId]);

  useEffect(() => {
    if (selectedId) inspectEntity("intel", selectedId);
  }, [selectedId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return intel.filter((ioc) => {
      if (type !== "all" && ioc.type !== type) return false;
      if (verdict !== "all" && ioc.verdict !== verdict) return false;
      if (status !== "all" && ioc.status !== status) return false;
      if (q && !`${ioc.value} ${ioc.description} ${ioc.actor ?? ""} ${ioc.campaign ?? ""} ${ioc.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [intel, search, type, verdict, status]);

  const pager = usePagination(filtered.length, `${search}|${type}|${verdict}|${status}`);

  const relatedAlerts = useMemo(() => (selected ? alerts.filter((a) => selected.relatedAlertIds.includes(a.id)) : []), [alerts, selected]);
  const actors = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ioc of intel) if (ioc.actor) counts[ioc.actor] = (counts[ioc.actor] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [intel]);

  function submitIoc() {
    addIntelIoc({ type: form.type, value: form.value, verdict: form.verdict, description: form.description || "Analyst-submitted indicator." });
    setForm({ type: "ip", value: "", verdict: "malicious", description: "" });
    setAddOpen(false);
  }

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Operate · Threat intelligence · {intel.length} indicators</>}
        title="Threat Intel"
        sub="Pivot from a hash to infrastructure. Confidence is not truth; correlate with prevalence and behavior before you block."
        actions={<><Btn icon="plus" onClick={() => setAddOpen(true)}>Add IOC</Btn><Btn variant="primary" icon="crosshair" onClick={() => window.location.assign("/hunt")}>Hunt indicators</Btn></>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Indicators" value={intel.length} sub={`${intel.filter((i) => i.status === "blocked").length} blocked`} icon="fingerprint" />
        <Kpi label="Malicious" value={intel.filter((i) => i.verdict === "malicious").length} sub="High confidence" tone="alarm" icon="alert" />
        <Kpi label="Actors tracked" value={actors.length} sub="Named campaigns" icon="users" />
        <Kpi label="Avg confidence" value={`${Math.round(intel.reduce((sum, i) => sum + i.confidence, 0) / intel.length)}%`} sub="Across all verdicts" icon="gauge" />
        <Kpi label="Linked alerts" value={new Set(intel.flatMap((i) => i.relatedAlertIds)).size} sub="Pivoted detections" icon="alert" />
        <Kpi label="Feeds" value={5} sub="Healthy ingestion" tone="good" icon="database" />
      </div>

      <div className="split-wide">
        <div>
          <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
            <Search value={search} onChange={setSearch} placeholder="Search indicator, actor, campaign…" className="grow" />
            <select className="select sm" value={type} onChange={(e) => setType(e.target.value)} style={{ width: 110 }}>
              <option value="all">All types</option>
              {["ip", "domain", "hash", "url", "email"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="select sm" value={verdict} onChange={(e) => setVerdict(e.target.value)} style={{ width: 120 }}>
              <option value="all">All verdicts</option>
              {["malicious", "suspicious", "benign", "unknown"].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
            <select className="select sm" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 110 }}>
              <option value="all">All status</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>

          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Indicator</th><th>Type</th><th>Verdict</th><th>Confidence</th><th>Source</th><th>Actor / campaign</th><th>Last seen</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.slice(pager.start, pager.end).map((ioc) => (
                  <tr key={ioc.id} className="clickable" onClick={() => setSelectedId(ioc.id)}>
                    <td>
                      <div className="mono small" style={{ color: "var(--text)" }}>{ioc.value}</div>
                      <div className="table-sub">{ioc.id} · {ioc.tags.slice(0, 2).join(" · ")}</div>
                    </td>
                    <td><Badge>{ioc.type}</Badge></td>
                    <td><Badge tone={ioc.verdict === "malicious" ? "danger" : ioc.verdict === "suspicious" ? "warn" : ioc.verdict === "benign" ? "ok" : ""}>{ioc.verdict}</Badge></td>
                    <td style={{ width: 120 }}><ProgressBar value={ioc.confidence} thin tone={ioc.confidence > 80 ? "" : "warn"} /><div className="mono tiny faint" style={{ marginTop: 2 }}>{ioc.confidence}%</div></td>
                    <td className="mono-cell">{ioc.source}</td>
                    <td className="mono-cell">{ioc.actor ?? "—"}<div className="tiny faint">{ioc.campaign ?? ""}</div></td>
                    <td className="mono-cell">{formatDateTime(ioc.lastSeen)}</td>
                    <td><Badge tone={ioc.status === "blocked" ? "danger" : "accent"}>{ioc.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 ? <EmptyState icon="fingerprint" title="No indicators match" sub="Clear the filters or add an analyst IOC." /> : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} indicators · showing {filtered.length === 0 ? 0 : pager.start + 1}–{pager.end} · {intel.filter((i) => i.verdict === "malicious").length} malicious</span>
            <div className="row" style={{ gap: 10 }}>
              <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
              <span className="mono">AEGIS INTEL</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Campaigns" sub="Tracked actors in this dataset" icon="users" flush>
            <div style={{ padding: 8 }}>
              {actors.slice(0, 6).map(([actor, count]) => (
                <div key={actor} className="row between" style={{ padding: "7px 6px", borderBottom: "1px solid rgba(126,180,200,.06)" }}>
                  <span className="row" style={{ gap: 7 }}><span className="mini-avatar">{actor.slice(0, 2).toUpperCase()}</span><span className="small">{actor}</span></span>
                  <Badge>{count}</Badge>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Feed health" icon="database">
            <div className="stack-sm">
              {["Aegis Intel", "VirusTotal", "AlienVault OTX", "AbuseIPDB", "Internal Hunt"].map((feed, index) => (
                <div key={feed} className="row between"><span className="small faint">{feed}</span><Badge tone={index === 4 ? "warn" : "ok"}>{index === 4 ? "manual" : "healthy"}</Badge></div>
              ))}
            </div>
            <div className="divider" />
            <div className="tiny faint">Blocks are reversible. A blocked indicator is pushed to EDR, DNS, and firewall enforcement points in the simulation.</div>
          </Panel>
          <Panel title="Enrichment workflow" icon="spark">
            <ul className="bullet-list">
              <li>Confirm the indicator is relevant to the entity you are investigating.</li>
              <li>Check prevalence: one host is not a campaign.</li>
              <li>Prefer behavior over a single VT score.</li>
              <li>Document why you blocked or monitored.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.value ?? "Indicator"}
        subtitle={selected ? <><Badge tone={selected.verdict === "malicious" ? "danger" : selected.verdict === "suspicious" ? "warn" : "ok"}>{selected.verdict}</Badge><Badge>{selected.type}</Badge><Badge>{selected.source}</Badge><span className="mono">{selected.id}</span></> : null}
        footer={selected ? <><Btn variant="danger" icon="shield" onClick={() => blockIoc(selected.id)} disabled={selected.status === "blocked"}>{selected.status === "blocked" ? "Blocked" : "Block indicator"}</Btn><Btn variant="subtle" icon="copy" onClick={() => navigator.clipboard.writeText(selected.value)}>Copy</Btn></> : null}
      >
        {selected ? (
          <div className="stack">
            <div className="row between">
              <div>
                <div className="mono tiny faint">VALUE</div>
                <div className="mono small" style={{ marginTop: 3, wordBreak: "break-all" }}>{selected.value}</div>
              </div>
              <CopyText value={selected.value} label="Copy" />
            </div>
            <div className="stat-strip">
              <div><div className="stat-label">Confidence</div><div className="stat-value">{selected.confidence}%</div></div>
              <div><div className="stat-label">Detections</div><div className="stat-value">{selected.maliciousVotes}/{selected.totalEngines}</div></div>
              <div><div className="stat-label">First seen</div><div className="stat-value" style={{ fontSize: 10 }}>{formatDateTime(selected.firstSeen)}</div></div>
              <div><div className="stat-label">TTL</div><div className="stat-value" style={{ fontSize: 10 }}>{selected.ttl}</div></div>
            </div>
            <p className="small" style={{ lineHeight: 1.65 }}>{selected.description}</p>
            <div className="row wrap">
              {selected.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
              {selected.actor ? <Badge tone="violet">Actor: {selected.actor}</Badge> : null}
              {selected.campaign ? <Badge tone="warn">Campaign: {selected.campaign}</Badge> : null}
            </div>
            <div className="section-title">Enrichment</div>
            <KV rows={[
              { k: "WHOIS", v: selected.whois },
              { k: "Passive DNS", v: selected.passiveDns.length ? selected.passiveDns.join(", ") : "—" },
              { k: "Related indicators", v: selected.relatedIocIds.length ? selected.relatedIocIds.join(", ") : "—" },
              { k: "Related alerts", v: relatedAlerts.length },
            ]} />
            {selected.verdict === "malicious" ? <InfoBox tone="danger" icon="alert">This indicator is linked to a campaign. Blocking is appropriate after confirming it appears in your environment.</InfoBox> : <InfoBox icon="info">This indicator has not been confirmed as malicious. Monitor and correlate before blocking.</InfoBox>}
            <div className="section-title">Linked alerts</div>
            {relatedAlerts.length === 0 ? <div className="small faint">No linked alerts in the current dataset.</div> : relatedAlerts.map((alert) => (
              <Link href={`/alerts?open=${alert.id}`} key={alert.id} className="row between" style={{ padding: "8px 9px", border: "1px solid var(--line)", borderRadius: 7, color: "inherit" }}>
                <div style={{ minWidth: 0 }}><div className="small truncate">{alert.title}</div><div className="mono tiny faint">{alert.id} · {alert.endpointHostname ?? alert.userName}</div></div>
                <Badge tone={alert.severity === "critical" ? "danger" : "warn"}>{alert.severity}</Badge>
              </Link>
            ))}
          </div>
        ) : null}
      </Drawer>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add indicator" footer={<><Btn variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Btn><Btn variant="primary" icon="plus" onClick={submitIoc} disabled={!form.value.trim()}>Add IOC</Btn></>}>
        <div className="stack-sm">
          <div className="row" style={{ gap: 10 }}>
            <div className="field grow"><label>Type</label><select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as IntelIOC["type"] })}>{["ip", "domain", "hash", "url", "email"].map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="field grow"><label>Verdict</label><select className="select" value={form.verdict} onChange={(e) => setForm({ ...form, verdict: e.target.value as IntelIOC["verdict"] })}>{["malicious", "suspicious", "benign", "unknown"].map((v) => <option key={v} value={v}>{v}</option>)}</select></div>
          </div>
          <div className="field"><label>Indicator value</label><input className="input mono" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="185.234.72.19" autoFocus /></div>
          <div className="field"><label>Analyst context</label><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Where did this come from and why does it matter?" /></div>
          <InfoBox icon="info">Analyst submissions are marked with low confidence until enriched. Add a note to the related incident.</InfoBox>
        </div>
      </Modal>
    </>
  );
}
