"use client";

import { useMemo, useState } from "react";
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
  Search,
} from "@/components/ui";
import { usePagination } from "@/lib/pagination";
import { MiniBarRow } from "@/components/charts";
import { Icon } from "@/components/icons";
import { blockIndicator, useSoc } from "@/lib/store";
import { formatBytes, formatDateTime } from "@/lib/format";
import type { NetworkFlow } from "@/lib/types";

export default function NetworkPage() {
  const network = useSoc((s) => s.network);
  const [search, setSearch] = useState("");
  const [verdict, setVerdict] = useState("all");
  const [direction, setDirection] = useState("all");
  const [protocol, setProtocol] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(() => network.find((flow) => flow.id === selectedId), [network, selectedId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return network.filter((flow) => {
      if (verdict !== "all" && flow.verdict !== verdict) return false;
      if (direction !== "all" && flow.direction !== direction) return false;
      if (protocol !== "all" && flow.protocol !== protocol) return false;
      if (q && !`${flow.hostname} ${flow.domain ?? ""} ${flow.dstIp} ${flow.processName ?? ""} ${flow.category} ${flow.asn}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [network, search, verdict, direction, protocol]);

  const pager = usePagination(filtered.length, `${search}|${verdict}|${direction}|${protocol}`);

  const topDestinations = useMemo(() => {
    const counts: Record<string, { count: number; bytes: number; verdict: string }> = {};
    for (const flow of network) {
      const key = flow.domain ?? flow.dstIp;
      const current = counts[key] ?? { count: 0, bytes: 0, verdict: flow.verdict };
      counts[key] = { count: current.count + 1, bytes: current.bytes + flow.bytes, verdict: flow.verdict === "malicious" ? "malicious" : current.verdict };
    }
    return Object.entries(counts).sort((a, b) => b[1].count - a[1].count).slice(0, 6);
  }, [network]);

  const malicious = network.filter((f) => f.verdict === "malicious");
  const bytes = network.reduce((sum, flow) => sum + flow.bytes, 0);

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Signals · Network & DNS · {network.length} flows</>}
        title="Network"
        sub="Follow the process to the destination. Beaconing, rare destinations, and lateral SMB traffic are often the clearest evidence of an active intrusion."
        actions={<Btn icon="crosshair" onClick={() => window.location.assign("/hunt")}>Hunt connections</Btn>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Observed flows" value={network.length} sub="Last 48 hours" icon="network" />
        <Kpi label="Malicious" value={malicious.length} sub="C2 / exfil / lateral" tone="alarm" icon="alert" />
        <Kpi label="Beacon candidates" value={network.filter((f) => f.category === "Command and Control").length} sub="Periodic destinations" tone="warn" icon="radio" />
        <Kpi label="Egress volume" value={formatBytes(bytes)} sub="All simulated flows" icon="upload" />
        <Kpi label="Lateral sessions" value={network.filter((f) => f.direction === "lateral").length} sub="Internal movement" tone="warn" icon="git-branch" />
        <Kpi label="Rare destinations" value={new Set(network.filter((f) => f.verdict === "suspicious").map((f) => f.domain ?? f.dstIp)).size} sub="Needs review" icon="globe" />
      </div>

      <div className="split-wide">
        <div>
          <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
            <Search value={search} onChange={setSearch} placeholder="Search host, destination, process, ASN…" className="grow" />
            <select className="select sm" value={verdict} onChange={(e) => setVerdict(e.target.value)} style={{ width: 120 }}>
              <option value="all">All verdicts</option>
              {["malicious", "suspicious", "benign"].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
            <select className="select sm" value={direction} onChange={(e) => setDirection(e.target.value)} style={{ width: 120 }}>
              <option value="all">All directions</option>
              {["outbound", "inbound", "lateral"].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="select sm" value={protocol} onChange={(e) => setProtocol(e.target.value)} style={{ width: 110 }}>
              <option value="all">All protocols</option>
              {["HTTPS", "TLS", "TCP", "UDP", "SMB"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Time</th><th>Source</th><th>Destination</th><th>Process</th><th>Proto</th><th className="num">Bytes</th><th>Geo / ASN</th><th>Verdict</th></tr></thead>
              <tbody>
                {filtered.slice(pager.start, pager.end).map((flow) => (
                  <tr key={flow.id} className={`clickable ${flow.verdict === "malicious" ? "malicious-row" : ""}`} onClick={() => setSelectedId(flow.id)}>
                    <td className="mono-cell nowrap">{formatDateTime(flow.timestamp)}</td>
                    <td className="mono-cell">{flow.hostname}<div className="tiny faint">{flow.srcIp}</div></td>
                    <td><div className="mono small">{flow.domain ?? flow.dstIp}</div><div className="tiny faint">{flow.dstIp}:{flow.dstPort}</div></td>
                    <td className="mono-cell">{flow.processName ?? "—"}</td>
                    <td><Badge>{flow.protocol}</Badge></td>
                    <td className="num">{formatBytes(flow.bytes)}</td>
                    <td className="mono-cell">{flow.geo}<div className="tiny faint">{flow.asn}</div></td>
                    <td><Badge tone={flow.verdict === "malicious" ? "danger" : flow.verdict === "suspicious" ? "warn" : "ok"}>{flow.verdict}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 ? <EmptyState icon="network" title="No flows match" sub="Clear filters or broaden the time range." /> : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} flows · showing {filtered.length === 0 ? 0 : pager.start + 1}–{pager.end} · {filtered.reduce((sum, f) => sum + f.bytes, 0) > 0 ? formatBytes(filtered.reduce((sum, f) => sum + f.bytes, 0)) : "0 B"} transferred</span>
            <div className="row" style={{ gap: 10 }}>
              <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
              <span className="mono">NGFW · DNS · TLS METADATA</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Top destinations" sub="By connection count" icon="globe">
            <MiniBarRow items={topDestinations.map(([domain, info]) => ({ label: domain, value: info.count, sub: "flows" }))} />
            <div className="divider" />
            <div className="row between"><span className="small faint">Malicious C2</span><span className="mono small text-danger">{malicious.length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Lateral SMB</span><span className="mono small">{network.filter((f) => f.protocol === "SMB" && f.direction === "lateral").length}</span></div>
          </Panel>
          <Panel title="Beacon candidates" sub="Periodic / rare destinations" icon="radio" flush>
            <div style={{ padding: 8 }}>
              {network.filter((f) => f.verdict === "malicious" || f.verdict === "suspicious").slice(0, 7).map((flow) => (
                <button key={flow.id} className="saved-view" onClick={() => setSelectedId(flow.id)}>
                  <span className={`status-dot ${flow.verdict === "malicious" ? "malicious" : "isolated"}`} />
                  <span className="truncate">{flow.domain ?? flow.dstIp}</span>
                  <span className="count">{flow.dstPort}</span>
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="Network guidance" icon="spark">
            <ul className="bullet-list">
              <li>Domain fronting and CDNs complicate blocking. Pivot to the process and JA3.</li>
              <li>Regular intervals and small outbound payloads suggest beaconing.</li>
              <li>Internal SMB from a workstation to a server is not normal administration.</li>
              <li>Blocking a destination without containing the host may only pause the actor.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? selected.domain ?? selected.dstIp : "Flow"}
        subtitle={selected ? <><Badge tone={selected.verdict === "malicious" ? "danger" : selected.verdict === "suspicious" ? "warn" : "ok"}>{selected.verdict}</Badge><Badge>{selected.protocol}</Badge><Badge>{selected.direction}</Badge><span className="mono">{selected.id}</span></> : null}
        footer={selected ? <><Btn variant="danger" icon="shield" onClick={() => blockIndicator("ip", selected.dstIp, selected.id)}>Block destination IP</Btn>{selected.domain ? <Btn icon="link" onClick={() => blockIndicator("domain", selected.domain!, selected.id)}>Block domain</Btn> : null}<Btn variant="subtle" icon="monitor" onClick={() => window.location.assign(`/endpoints/${selected.endpointId}`)}>Open host</Btn></> : null}
      >
        {selected ? (
          <div className="stack">
            <div className="stat-strip">
              <div><div className="stat-label">Bytes</div><div className="stat-value" style={{ fontSize: 12 }}>{formatBytes(selected.bytes)}</div></div>
              <div><div className="stat-label">Port</div><div className="stat-value">{selected.dstPort}</div></div>
              <div><div className="stat-label">Geo</div><div className="stat-value" style={{ fontSize: 11 }}>{selected.geo}</div></div>
              <div><div className="stat-label">Verdict</div><div className="stat-value" style={{ fontSize: 11 }}>{selected.verdict}</div></div>
            </div>
            <KV rows={[
              { k: "Time", v: formatDateTime(selected.timestamp) },
              { k: "Host", v: <Link href={`/endpoints/${selected.endpointId}`}>{selected.hostname}</Link> },
              { k: "Process", v: selected.processName ?? "—" },
              { k: "Source", v: `${selected.srcIp}:${selected.srcPort}` },
              { k: "Destination", v: `${selected.dstIp}:${selected.dstPort}` },
              { k: "Domain", v: selected.domain ?? "—" },
              { k: "ASN", v: selected.asn },
              { k: "Category", v: selected.category },
            ]} />
            {selected.verdict === "malicious" ? <InfoBox tone="danger" icon="alert">This destination matches malicious infrastructure. Block it and contain the originating host; blocking alone leaves the foothold.</InfoBox> : <InfoBox icon="info">No malicious verdict. Validate whether the volume and timing are consistent with the process baseline.</InfoBox>}
            <div className="section-title">Pivot</div>
            <div className="row wrap">
              <Link href={`/endpoints/${selected.endpointId}`} className="btn sm subtle">Endpoint</Link>
              <Link href={`/hunt?domain=${selected.domain ?? selected.dstIp}`} className="btn sm subtle">Hunt destination</Link>
            </div>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
