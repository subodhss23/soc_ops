"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Badge,
  Btn,
  ConfirmDialog,
  EmptyState,
  InfoBox,
  KV,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
  RiskBar,
  SeverityChip,
  SimTime,
  SlaChip,
  StatusChip,
  TabBar,
  Tag,
} from "@/components/ui";
import { ProcessLineage, ProcessTree } from "@/components/process-tree";
import { RemoteShell } from "@/components/remote-shell";
import { HashChip, HostChip, IncidentChip, ProcessChip } from "@/components/entities";
import { Icon } from "@/components/icons";
import { MiniBarRow } from "@/components/charts";
import { getEndpointDeep } from "@/lib/deep";
import type { ProcessEntity, Severity } from "@/lib/types";
import {
  blockIndicator,
  collectForensics,
  inspectEntity,
  isolateEndpoint,
  killProcess,
  quarantineFile,
  recordEndpointTab,
  releaseEndpoint,
  scanEndpoint,
  useSoc,
} from "@/lib/store";
import { formatDateTime } from "@/lib/format";

type PendingAction =
  | { type: "isolate" | "release" | "forensics" }
  | { type: "kill"; process: ProcessEntity }
  | { type: "quarantine"; process: ProcessEntity; hash: string };

type TimelineItem = {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  severity: Severity;
  type: string;
};

export default function EndpointDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const endpoint = useSoc((s) => s.endpoints.find((e) => e.id === id));
  const alerts = useSoc((s) => s.alerts);
  const incidents = useSoc((s) => s.incidents);
  const vulnerabilities = useSoc((s) => s.vulnerabilities);
  const actions = useSoc((s) => s.responseActions);
  const processStates = useSoc((s) => s.processStates);
  const [tab, setTab] = useState("overview");
  const [processSearch, setProcessSearch] = useState("");
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [shellOpen, setShellOpen] = useState(false);

  useEffect(() => {
    if (id) inspectEntity("endpoint", id);
  }, [id]);

  useEffect(() => {
    if (tab) recordEndpointTab(id ?? "", tab);
  }, [tab, id]);

  const deep = useMemo(() => (endpoint ? getEndpointDeep(endpoint) : null), [endpoint]);
  const endpointAlerts = useMemo(() => alerts.filter((a) => a.endpointId === endpoint?.id), [alerts, endpoint]);
  const openAlerts = endpointAlerts.filter((a) => a.status !== "closed");
  const endpointIncidents = useMemo(() => incidents.filter((i) => i.endpointIds.includes(endpoint?.id ?? "")), [incidents, endpoint]);
  const endpointVulns = useMemo(() => vulnerabilities.filter((v) => v.affectedEndpointIds.includes(endpoint?.id ?? "")), [vulnerabilities, endpoint]);
  const endpointActions = useMemo(() => actions.filter((a) => a.targetId === endpoint?.id || a.targetLabel === endpoint?.hostname), [actions, endpoint]);

  const selectedProcess = useMemo(() => {
    if (!deep) return null;
    return deep.processes.find((p) => p.id === selectedProcessId) ?? deep.processes.find((p) => p.malicious) ?? deep.processes[0] ?? null;
  }, [deep, selectedProcessId]);

  const filteredProcesses = useMemo(() => {
    if (!deep) return [];
    const q = processSearch.trim().toLowerCase();
    if (!q) return deep.processes;
    return deep.processes.filter((p) => `${p.name} ${p.commandLine} ${p.path} ${p.hashSha256} ${p.user}`.toLowerCase().includes(q));
  }, [deep, processSearch]);

  const lineage = useMemo(() => {
    if (!deep || !selectedProcess) return [];
    const chain: ProcessEntity[] = [];
    let current: ProcessEntity | undefined = selectedProcess;
    const seen = new Set<string>();
    while (current && !seen.has(current.id)) {
      chain.unshift(current);
      seen.add(current.id);
      current = current.parentId ? deep.processes.find((p) => p.id === current!.parentId) : undefined;
    }
    return chain;
  }, [deep, selectedProcess]);

  const timeline = useMemo<TimelineItem[]>(() => {
    if (!deep || !endpoint) return [];
    const items: TimelineItem[] = [];
    for (const event of deep.timeline) {
      items.push({ id: event.id, timestamp: event.timestamp, title: event.action, detail: event.message, severity: event.severity, type: event.source });
    }
    for (const process of deep.processes.slice(0, 18)) {
      items.push({ id: `tl-p-${process.id}`, timestamp: process.startTime, title: `${process.name} started`, detail: process.commandLine, severity: process.malicious ? "critical" : process.verdict === "suspicious" ? "medium" : "info", type: "process" });
      for (const connection of process.network.slice(0, 2)) {
        items.push({ id: `tl-n-${connection.id}`, timestamp: connection.timestamp, title: `Network ${connection.direction}`, detail: `${connection.protocol} → ${connection.domain ?? connection.dstIp}:${connection.dstPort}`, severity: connection.verdict === "malicious" ? "high" : "info", type: "network" });
      }
      for (const file of process.fileEvents.slice(0, 2)) {
        items.push({ id: `tl-f-${file.id}`, timestamp: file.timestamp, title: file.action, detail: file.path, severity: file.verdict === "malicious" ? "high" : "info", type: "file" });
      }
    }
    for (const alert of endpointAlerts) {
      items.push({ id: `tl-a-${alert.id}`, timestamp: alert.timestamp, title: alert.title, detail: `${alert.id} · ${alert.ruleName}`, severity: alert.severity, type: "detection" });
    }
    for (const action of endpointActions) {
      items.push({ id: `tl-r-${action.id}`, timestamp: action.requestedAt, title: `${action.type} ${action.status}`, detail: action.details, severity: action.status === "failed" ? "high" : "info", type: "response" });
    }
    const deduped = Array.from(new Map(items.map((item) => [item.id, item])).values());
    return deduped.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 80);
  }, [deep, endpoint, endpointAlerts, endpointActions]);

  if (!endpoint || !deep) {
    return <EmptyState icon="monitor" title="Endpoint not found" sub="The endpoint may have been removed by a simulation reset." action={<LinkBtn href="/endpoints" icon="arrow-left">Back to endpoints</LinkBtn>} />;
  }

  const riskColor = endpoint.riskScore >= 80 ? "var(--danger)" : endpoint.riskScore >= 60 ? "var(--warn)" : "var(--ok)";
  const activeIncident = endpointIncidents.find((i) => i.status !== "closed");

  function confirmPending() {
    if (!pending) return;
    if (pending.type === "isolate") isolateEndpoint(endpoint!.id, { incidentId: activeIncident?.id, alertId: openAlerts.find((a) => a.severity === "critical")?.id });
    if (pending.type === "release") releaseEndpoint(endpoint!.id);
    if (pending.type === "forensics") collectForensics(endpoint!.id, activeIncident?.id);
    if (pending.type === "kill") killProcess(pending.process.id);
    if (pending.type === "quarantine") quarantineFile(pending.hash, endpoint!.id, pending.process.name);
    setPending(null);
  }

  const tabs = [
    { id: "overview", label: "Overview", guide: "tab-overview" },
    { id: "processes", label: "Processes", count: deep.processes.length, guide: "tab-processes" },
    { id: "timeline", label: "Timeline", count: timeline.length, guide: "tab-timeline" },
    { id: "network", label: "Network", count: deep.network.length, guide: "tab-network" },
    { id: "files", label: "Files", count: deep.files.length, guide: "tab-files" },
    { id: "autoruns", label: "Autoruns", count: deep.autoruns.length, guide: "tab-autoruns" },
    { id: "users", label: "Users", guide: "tab-users" },
    { id: "software", label: "Software", count: deep.software.length, guide: "tab-software" },
    { id: "vulnerabilities", label: "Vulnerabilities", count: endpointVulns.length, guide: "tab-vulnerabilities" },
    { id: "detections", label: "Detections", count: endpointAlerts.length, guide: "tab-detections" },
    { id: "response", label: "Response", count: endpointActions.length, guide: "tab-response" },
  ];

  return (
    <>
      <div className="page-head">
        <div className="grow">
          <div className="page-eyebrow">
            <Link href="/endpoints" style={{ color: "var(--faint)" }}>Endpoints</Link>
            <Icon name="chevron-right" size={9} />
            <span>{endpoint.id}</span>
            <span>·</span>
            <span>Aegis sensor {endpoint.agentVersion}</span>
          </div>
          <div className="row wrap" style={{ gap: 10 }}>
            <span className="host-icon" style={{ width: 38, height: 38, borderRadius: 9 }}><Icon name={endpoint.platform === "cloud" ? "cloud" : "monitor"} size={18} /></span>
            <h1 className="page-title" style={{ fontSize: 26 }}>{endpoint.hostname}</h1>
            <StatusChip status={endpoint.status} />
            <Badge tone={endpoint.criticality === "critical" ? "danger" : endpoint.criticality === "high" ? "warn" : ""}>{endpoint.criticality.toUpperCase()}</Badge>
            {endpoint.tags.slice(0, 3).map((tag) => <Tag key={tag}>{tag}</Tag>)}
          </div>
          <p className="page-sub">
            {endpoint.os} {endpoint.osVersion} · {endpoint.ip} · {endpoint.model} · {endpoint.userName} ({endpoint.department}) · {endpoint.siteName} · last seen <SimTime iso={endpoint.lastSeen} />
          </p>
        </div>
        <div className="head-actions" data-guide="endpoint-actions">
          {endpoint.status === "isolated" ? (
            <Btn data-guide="endpoint-isolate" icon="unlock" onClick={() => setPending({ type: "release" })}>Release isolation</Btn>
          ) : (
            <Btn data-guide="endpoint-isolate" variant="danger" icon="shield" onClick={() => setPending({ type: "isolate" })}>Isolate host</Btn>
          )}
          <Btn data-guide="endpoint-forensics" icon="file" onClick={() => setPending({ type: "forensics" })}>Collect forensics</Btn>
          <Btn data-guide="endpoint-live-shell" variant="subtle" icon="terminal" onClick={() => setShellOpen(true)}>Live shell</Btn>
          <Btn data-guide="endpoint-scan" variant="subtle" icon="refresh" onClick={() => scanEndpoint(endpoint.id)}>Scan</Btn>
          <LinkBtn href="/hunt" variant="subtle" icon="crosshair">Hunt</LinkBtn>
        </div>
      </div>

      {activeIncident ? (
        <div className="info-box danger" style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span><b>Active intrusion linked.</b> {activeIncident.id} · {activeIncident.title} · {(activeIncident.status ?? "").toUpperCase()}</span>
          <Link href={`/incidents/${activeIncident.id}`} style={{ whiteSpace: "nowrap" }}>Open incident →</Link>
        </div>
      ) : null}

      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="row between" style={{ padding: "11px 15px", flexWrap: "wrap", gap: 12 }}>
          <div className="row" style={{ gap: 16, flexWrap: "wrap" }}>
            <div style={{ minWidth: 150 }}>
              <div className="mono tiny faint" style={{ marginBottom: 3 }}>RISK SCORE</div>
              <div className="row" style={{ gap: 8 }}><span className="score-big" style={{ color: riskColor }}>{endpoint.riskScore}</span><span className="tiny faint">/ 100</span></div>
            </div>
            <div style={{ minWidth: 120 }}>
              <div className="mono tiny faint" style={{ marginBottom: 3 }}>OPEN ALERTS</div>
              <div className="score-big" style={{ fontSize: 22 }}>{openAlerts.length}</div>
            </div>
            <div style={{ minWidth: 120 }}>
              <div className="mono tiny faint" style={{ marginBottom: 3 }}>PROCESSES</div>
              <div className="score-big" style={{ fontSize: 22 }}>{deep.processes.length}</div>
            </div>
            <div style={{ minWidth: 130 }}>
              <div className="mono tiny faint" style={{ marginBottom: 3 }}>MISSING PATCHES</div>
              <div className="score-big" style={{ fontSize: 22 }}>{endpoint.missingPatches}</div>
            </div>
            <div style={{ minWidth: 130 }}>
              <div className="mono tiny faint" style={{ marginBottom: 3 }}>ENCRYPTION</div>
              <div className="row" style={{ marginTop: 4 }}><Badge tone={endpoint.encryption === "enabled" ? "ok" : "warn"} icon="lock">{endpoint.encryption}</Badge></div>
            </div>
          </div>
          <div style={{ minWidth: 220, flex: "0 1 280px" }}>
            <div className="row between" style={{ marginBottom: 4 }}><span className="tiny faint">Risk drivers</span><span className="mono tiny">{endpoint.riskDrivers.length}</span></div>
            <div className="tiny" style={{ color: "var(--muted)" }}>{endpoint.riskDrivers.slice(0, 2).join(" · ") || "No active risk drivers"}</div>
            <RiskBar score={endpoint.riskScore} showLabel={false} />
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <TabBar tabs={tabs} active={tab} onChange={setTab} guide="endpoint-tabs" />
        <div className="panel-body">
          {tab === "overview" ? (
            <div className="split">
              <div className="stack">
                <div className="split-equal">
                  <Panel title="Why this host matters" icon="alert" flush>
                    <div style={{ padding: 14 }}>
                      {endpoint.riskDrivers.length > 0 ? (
                        <div className="stack-sm">
                          {endpoint.riskDrivers.map((driver, index) => (
                            <div key={`${driver}-${index}`} className="row" style={{ gap: 8 }}>
                              <span className="status-dot malicious" />
                              <span className="small">{driver}</span>
                            </div>
                          ))}
                        </div>
                      ) : <div className="small faint">No elevated risk drivers. Normal baseline.</div>}
                      <div className="divider" />
                      <div className="row wrap">
                        {endpoint.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
                      </div>
                      <div className="divider" />
                      <div className="row between"><span className="small faint">Quarantined files</span><span className="mono small">{endpoint.quarantinedFiles}</span></div>
                      <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Last seen</span><span className="mono tiny">{formatDateTime(endpoint.lastSeen)}</span></div>
                    </div>
                  </Panel>

                  <Panel title="Agent & hardware" icon="cpu" flush>
                    <div style={{ padding: 14 }}>
                      <KV rows={[
                        { k: "Agent", v: <span className="mono">{endpoint.agentVersion}</span> },
                        { k: "Agent ID", v: <span className="mono tiny">{endpoint.agentId}</span> },
                        { k: "Model", v: endpoint.model },
                        { k: "Serial", v: <span className="mono">{endpoint.serial}</span> },
                        { k: "Installed", v: formatDateTime(endpoint.installedAt) },
                        { k: "Uptime", v: `${endpoint.uptimeDays} days` },
                        { k: "Firewall", v: endpoint.firewall },
                        { k: "Site", v: endpoint.siteName },
                      ]} />
                      <div className="divider" />
                      <div className="stack-sm">
                        <div><div className="row between"><span className="tiny faint">CPU</span><span className="mono tiny">{endpoint.cpu}%</span></div><ProgressBar value={endpoint.cpu} thin /></div>
                        <div><div className="row between"><span className="tiny faint">Memory</span><span className="mono tiny">{endpoint.memory}%</span></div><ProgressBar value={endpoint.memory} thin /></div>
                        <div><div className="row between"><span className="tiny faint">Disk</span><span className="mono tiny">{endpoint.disk}%</span></div><ProgressBar value={endpoint.disk} thin tone={endpoint.disk > 85 ? "warn" : ""} /></div>
                      </div>
                    </div>
                  </Panel>
                </div>

                <Panel title="Open detections" sub="Linked to this endpoint" icon="alert" flush actions={<Link href="/alerts" className="btn xs ghost">Full queue</Link>}>
                  <div className="table-wrap flush">
                    <table className="data compact">
                      <thead><tr><th>Severity</th><th>Alert</th><th>SLA</th><th>Status</th><th>Owner</th></tr></thead>
                      <tbody>
                        {openAlerts.slice(0, 6).map((alert) => (
                          <tr key={alert.id} className="clickable">
                            <td><SeverityChip severity={alert.severity} /></td>
                            <td>
                              <Link href={`/alerts?open=${alert.id}`} className="table-title" style={{ color: "var(--text-strong)" }}>{alert.title}</Link>
                              <div className="table-sub">{alert.id} · <SimTime iso={alert.timestamp} /></div>
                            </td>
                            <td><SlaChip due={alert.slaDue} /></td>
                            <td><StatusChip status={alert.status} /></td>
                            <td className="mono-cell">{alert.assignee?.split(" ")[0] ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {openAlerts.length === 0 ? <EmptyState icon="shield-check" title="No open detections" sub="This host is quiet. Verify baseline and review autoruns." /> : null}
                  </div>
                </Panel>

                <Panel title="Exposure" sub="Prioritized by exploitability" icon="bug" flush actions={<Link href="/vulnerabilities" className="btn xs ghost">All CVEs</Link>}>
                  <div style={{ padding: 8 }}>
                    {endpointVulns.slice().sort((a, b) => b.epss - a.epss).slice(0, 5).map((vuln) => (
                      <Link key={vuln.id} href="/vulnerabilities" className="row between" style={{ padding: "7px 4px", borderBottom: "1px solid rgba(126,180,200,.06)", color: "inherit" }}>
                        <div style={{ minWidth: 0 }}>
                          <div className="mono tiny" style={{ color: "var(--text)" }}>{vuln.id}</div>
                          <div className="truncate tiny faint" style={{ maxWidth: 380 }}>{vuln.title}</div>
                        </div>
                        <div className="row" style={{ gap: 6 }}>
                          {vuln.exploitedInWild ? <Badge tone="danger" size="tiny">EXPLOITED</Badge> : null}
                          <span className="mono tiny">{vuln.cvss}</span>
                          <span className="mono tiny faint">EPSS {(vuln.epss * 100).toFixed(0)}%</span>
                        </div>
                      </Link>
                    ))}
                    {endpointVulns.length === 0 ? <div className="empty-sub" style={{ padding: 12 }}>No known vulnerabilities assigned to this asset in the simulation.</div> : null}
                  </div>
                </Panel>
              </div>

              <div className="stack">
                <Panel title="Recent activity" sub="Merged endpoint timeline" icon="activity" actions={<button className="btn xs ghost" onClick={() => setTab("timeline")}>Full timeline</button>}>
                  <div className="timeline">
                    {timeline.slice(0, 7).map((item) => (
                      <div className="timeline-item" key={item.id}>
                        <span className={`timeline-dot ${item.severity}`} />
                        <div className="timeline-time">{formatDateTime(item.timestamp)} · {item.type.toUpperCase()}</div>
                        <div className="timeline-title">{item.title}</div>
                        <div className="timeline-detail">{item.detail}</div>
                      </div>
                    ))}
                  </div>
                </Panel>

                <Panel title="Linked incidents" icon="siren" flush>
                  <div style={{ padding: 10 }}>
                    {endpointIncidents.length === 0 ? <div className="small faint">No incidents include this host.</div> : endpointIncidents.map((incident) => (
                      <Link key={incident.id} href={`/incidents/${incident.id}`} className="row between" style={{ padding: "8px 4px", color: "inherit", borderBottom: "1px solid rgba(126,180,200,.06)" }}>
                        <div style={{ minWidth: 0 }}>
                          <div className="small strong truncate">{incident.title}</div>
                          <div className="mono tiny faint">{incident.id} · {incident.status}</div>
                        </div>
                        <SeverityChip severity={incident.severity} />
                      </Link>
                    ))}
                  </div>
                </Panel>

                <Panel title="Response history" icon="zap" flush>
                  <div style={{ padding: 10 }}>
                    {endpointActions.length === 0 ? <div className="small faint">No response actions on this host.</div> : endpointActions.slice(0, 5).map((action) => (
                      <div key={action.id} className="row between" style={{ padding: "7px 4px", borderBottom: "1px solid rgba(126,180,200,.06)" }}>
                        <div style={{ minWidth: 0 }}>
                          <div className="small">{action.type}</div>
                          <div className="mono tiny faint">{formatDateTime(action.requestedAt)} · {action.requestedBy}</div>
                        </div>
                        <Badge tone={action.status === "completed" ? "ok" : action.status === "failed" ? "danger" : "warn"}>{action.status}</Badge>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            </div>
          ) : null}

          {tab === "processes" ? (
            <div className="split">
              <Panel title="Process tree" sub={`${filteredProcesses.length} processes · click to inspect`} icon="git-branch" flush guide="endpoint-process-tree"
                actions={<input className="input sm" placeholder="Filter processes…" value={processSearch} onChange={(e) => setProcessSearch(e.target.value)} style={{ width: 180 }} />}
              >
                {processSearch ? (
                  <div className="tree">
                    {filteredProcesses.slice(0, 40).map((process) => (
                      <div key={process.id} className={`tree-row ${selectedProcess?.id === process.id ? "selected" : ""} ${process.malicious ? "malicious" : ""}`} onClick={() => setSelectedProcessId(process.id)}>
                        <div className="tree-icon"><Icon name={process.malicious ? "bug" : "box"} size={12} /></div>
                        <div className="grow"><div className="tree-name">{process.name}</div><div className="tree-meta"><span>PID {process.pid}</span><span>{process.user}</span></div></div>
                        <Badge tone={process.malicious ? "danger" : "ok"} size="tiny">{process.malicious ? "MAL" : process.verdict}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ProcessTree
                    processes={deep.processes.map((p) => ({ ...p, status: processStates[p.id] ?? p.status }))}
                    selectedId={selectedProcess?.id}
                    onSelect={(process) => setSelectedProcessId(process.id)}
                  />
                )}
              </Panel>

              <div className="stack">
                {selectedProcess ? (
                  <>
                    <Panel title="Selected process" sub={`${selectedProcess.id} · ${selectedProcess.user}`} icon="terminal" actions={<ProcessChip processId={selectedProcess.id} name="Open full" endpointId={endpoint.id} />}>
                      <div className="row wrap" style={{ marginBottom: 8 }}>
                        <Badge tone={selectedProcess.malicious ? "danger" : "ok"}>{selectedProcess.malicious ? "MALICIOUS" : selectedProcess.verdict.toUpperCase()}</Badge>
                        <Badge>PID {selectedProcess.pid}</Badge>
                        <Badge tone={selectedProcess.signatureStatus === "valid" ? "ok" : "warn"} icon="shield">{selectedProcess.signatureStatus}</Badge>
                        <Badge tone="violet">VT {selectedProcess.vtScore}/{selectedProcess.vtEngines}</Badge>
                        {processStates[selectedProcess.id] ? <Badge tone="warn">{processStates[selectedProcess.id]}</Badge> : null}
                      </div>
                      <div className="cmdline" style={{ marginBottom: 8 }}>{selectedProcess.commandLine}</div>
                      {selectedProcess.decodedCommand ? <div className="cmdline" style={{ color: "#ffd7a1", marginBottom: 8 }}>{selectedProcess.decodedCommand}</div> : null}
                      <p className="small muted" style={{ lineHeight: 1.6 }}>{selectedProcess.explanation}</p>
                      <div className="divider" />
                      <div className="section-title">Parent chain</div>
                      <ProcessLineage lineage={lineage} endpointId={endpoint.id} />
                      <div className="row wrap mt-12">
                        <Btn size="sm" variant="danger" icon="stop" onClick={() => setPending({ type: "kill", process: selectedProcess })}>Kill process</Btn>
                        <Btn size="sm" variant="subtle" icon="box" onClick={() => quarantineFile(selectedProcess.hashSha256, endpoint.id, selectedProcess.name)}>Quarantine binary</Btn>
                        <Btn size="sm" variant="subtle" icon="hash" onClick={() => blockIndicator("hash", selectedProcess.hashSha256, selectedProcess.name)}>Block hash</Btn>
                      </div>
                    </Panel>

                    <Panel title="Process telemetry" icon="activity" flush>
                      <div style={{ padding: 12 }} className="stack-sm">
                        <div className="row between"><span className="tiny faint">Network connections</span><span className="mono tiny">{selectedProcess.network.length}</span></div>
                        {selectedProcess.network.slice(0, 3).map((connection) => (
                          <div key={connection.id} className="row between" style={{ padding: "5px 0", borderTop: "1px solid var(--line)" }}>
                            <span className="mono tiny truncate" style={{ maxWidth: 230 }}>{connection.domain ?? connection.dstIp}:{connection.dstPort}</span>
                            <Badge tone={connection.verdict === "malicious" ? "danger" : ""} size="tiny">{connection.verdict}</Badge>
                          </div>
                        ))}
                        <div className="row between" style={{ marginTop: 5 }}><span className="tiny faint">File events</span><span className="mono tiny">{selectedProcess.fileEvents.length}</span></div>
                        {selectedProcess.fileEvents.slice(0, 3).map((file) => (
                          <div key={file.id} className="row between" style={{ padding: "5px 0", borderTop: "1px solid var(--line)" }}>
                            <span className="mono tiny truncate" style={{ maxWidth: 230 }}>{file.path}</span>
                            <Badge tone={file.verdict === "malicious" ? "danger" : ""} size="tiny">{file.action}</Badge>
                          </div>
                        ))}
                        <Link href={`/processes/${selectedProcess.id}`} className="btn sm primary block mt-8">Open process workspace</Link>
                      </div>
                    </Panel>
                  </>
                ) : <EmptyState title="Select a process" />}
              </div>
            </div>
          ) : null}

          {tab === "timeline" ? (
            <Panel title="Endpoint timeline" sub={`${timeline.length} merged events · newest first`} icon="clock">
              <div className="timeline" style={{ maxWidth: 980 }}>
                {timeline.slice(0, 50).map((item) => (
                  <div className="timeline-item" key={item.id}>
                    <span className={`timeline-dot ${item.severity}`} />
                    <div className="timeline-time">{formatDateTime(item.timestamp)} · {item.type.toUpperCase()}</div>
                    <div className="timeline-title">{item.title}</div>
                    <div className="timeline-detail">{item.detail}</div>
                  </div>
                ))}
              </div>
            </Panel>
          ) : null}

          {tab === "network" ? (
            <Panel title="Network connections" sub={`${deep.network.length} observed`} icon="network" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Time</th><th>Direction</th><th>Protocol</th><th>Destination</th><th className="num">Port</th><th>Geo / ASN</th><th className="num">Bytes out</th><th>Verdict</th></tr></thead>
                  <tbody>
                    {deep.network.slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map((connection) => (
                      <tr key={connection.id}>
                        <td className="mono-cell">{formatDateTime(connection.timestamp)}</td>
                        <td><Badge tone={connection.direction === "lateral" ? "warn" : ""}>{connection.direction}</Badge></td>
                        <td className="mono-cell">{connection.protocol}</td>
                        <td>
                          <div className="mono small">{connection.domain ?? connection.dstIp}</div>
                          <div className="tiny faint">{connection.dstIp}{connection.ja3 ? ` · JA3 ${connection.ja3.slice(0, 12)}…` : ""}</div>
                        </td>
                        <td className="num">{connection.dstPort}</td>
                        <td className="mono-cell">{connection.geo} · {connection.asn}</td>
                        <td className="num">{connection.bytesOut.toLocaleString()}</td>
                        <td><Badge tone={connection.verdict === "malicious" ? "danger" : connection.verdict === "suspicious" ? "warn" : "ok"}>{connection.verdict}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {tab === "files" ? (
            <Panel title="File activity" sub={`${deep.files.length} events`} icon="file" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Time</th><th>Action</th><th>Path</th><th>Signer</th><th>Verdict</th><th>Hash</th><th /></tr></thead>
                  <tbody>
                    {deep.files.slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map((file) => (
                      <tr key={file.id} className={file.verdict === "malicious" ? "malicious-row" : ""}>
                        <td className="mono-cell">{formatDateTime(file.timestamp)}</td>
                        <td><Badge tone={file.action === "quarantine" ? "warn" : ""}>{file.action}</Badge></td>
                        <td className="mono-cell" style={{ maxWidth: 340 }}><div className="truncate">{file.path}</div></td>
                        <td className="mono-cell">{file.signer ?? "—"}</td>
                        <td><Badge tone={file.verdict === "malicious" ? "danger" : file.verdict === "suspicious" ? "warn" : "ok"}>{file.verdict}</Badge></td>
                        <td>{file.hash ? <HashChip hash={file.hash} /> : <span className="faint">—</span>}</td>
                        <td>{file.hash ? <Btn size="xs" variant="subtle" icon="box" onClick={() => quarantineFile(file.hash!, endpoint.id, file.path)}>Quarantine</Btn> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {tab === "autoruns" ? (
            <Panel title="Persistence & autoruns" sub="Services, scheduled tasks, launch agents, cron, and registry run keys" icon="layers" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Name</th><th>Type</th><th>Path</th><th>Publisher</th><th>Verified</th><th>Risk</th><th>Last run</th></tr></thead>
                  <tbody>
                    {deep.autoruns.map((autorun) => (
                      <tr key={autorun.id} className={autorun.risk === "high" ? "malicious-row" : ""}>
                        <td className="table-title">{autorun.name}</td>
                        <td><Badge>{autorun.type}</Badge></td>
                        <td className="mono-cell" style={{ maxWidth: 340 }}><div className="truncate">{autorun.path}</div></td>
                        <td className="mono-cell">{autorun.publisher}</td>
                        <td>{autorun.verified ? <Badge tone="ok" icon="check">Verified</Badge> : <Badge tone="warn" icon="alert">Unsigned</Badge>}</td>
                        <td><Badge tone={autorun.risk === "high" ? "danger" : autorun.risk === "medium" ? "warn" : "ok"}>{autorun.risk}</Badge></td>
                        <td className="mono-cell"><SimTime iso={autorun.lastRun} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {tab === "users" ? (
            <Panel title="Users on this endpoint" icon="users" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>User</th><th>Context</th><th>Last observed</th><th>Risk</th></tr></thead>
                  <tbody>
                    {Array.from(new Set(deep.processes.map((p) => p.user))).map((name) => {
                      const primary = name === endpoint.userName;
                      return (
                        <tr key={name}>
                          <td>
                            <div className="row" style={{ gap: 7 }}><span className="mini-avatar">{name.split("\\").at(-1)?.slice(0, 2).toUpperCase()}</span><span className="small">{name}</span></div>
                          </td>
                          <td><Badge tone={primary ? "accent" : ""}>{primary ? "Primary user" : name.includes("SYSTEM") || name.includes("root") ? "System context" : "Process context"}</Badge></td>
                          <td className="mono-cell">current session</td>
                          <td>{primary ? <Badge tone="warn">Review sign-ins</Badge> : <Badge tone="ok">System</Badge>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {tab === "software" ? (
            <div className="split">
              <Panel title="Installed software" sub={`${deep.software.length} packages`} icon="box" flush>
                <div className="table-wrap flush">
                  <table className="data">
                    <thead><tr><th>Software</th><th>Version</th><th>Publisher</th><th>Installed</th><th>Vulnerable</th></tr></thead>
                    <tbody>
                      {deep.software.map((software) => (
                        <tr key={software.id}>
                          <td className="table-title">{software.name}</td>
                          <td className="mono-cell">{software.version}</td>
                          <td className="mono-cell">{software.publisher}</td>
                          <td className="mono-cell">{formatDateTime(software.installDate)}</td>
                          <td>{software.vulnerable ? <Badge tone="danger">{software.cveIds.join(", ") || "Yes"}</Badge> : <Badge tone="ok">Clear</Badge>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
              <Panel title="Software risk" icon="bug">
                <MiniBarRow
                  items={deep.software.filter((s) => s.vulnerable).map((s) => ({ label: s.name, value: s.cveIds.length || 1, sub: "CVEs" }))}
                />
                {deep.software.filter((s) => s.vulnerable).length === 0 ? <div className="small faint">No vulnerable software matched in this simulation.</div> : null}
              </Panel>
            </div>
          ) : null}

          {tab === "vulnerabilities" ? (
            <Panel title="Endpoint vulnerabilities" sub={`${endpointVulns.length} findings`} icon="bug" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>CVE</th><th>Title</th><th className="num">CVSS</th><th className="num">EPSS</th><th>Exploited</th><th>Status</th><th>Due</th></tr></thead>
                  <tbody>
                    {endpointVulns.slice().sort((a, b) => b.epss - a.epss).map((vuln) => (
                      <tr key={vuln.id}>
                        <td className="mono-cell">{vuln.id}</td>
                        <td><div className="table-title">{vuln.title}</div><div className="table-sub">{vuln.vendor} · {vuln.product}</div></td>
                        <td className="num">{vuln.cvss}</td>
                        <td className="num">{(vuln.epss * 100).toFixed(0)}%</td>
                        <td>{vuln.exploitedInWild ? <Badge tone="danger">In the wild</Badge> : <span className="faint">—</span>}</td>
                        <td><Badge tone={vuln.status === "patched" ? "ok" : vuln.status === "accepted" ? "warn" : "danger"}>{vuln.status}</Badge></td>
                        <td className="mono-cell">{formatDateTime(vuln.dueDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {endpointVulns.length === 0 ? <EmptyState icon="shield-check" title="No known vulnerabilities" sub="This asset is current in the simulation model." /> : null}
              </div>
            </Panel>
          ) : null}

          {tab === "detections" ? (
            <Panel title="Detections on this endpoint" sub={`${endpointAlerts.length} alerts`} icon="shield" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Severity</th><th>Alert</th><th>Rule</th><th>Time</th><th>SLA</th><th>Status</th></tr></thead>
                  <tbody>
                    {endpointAlerts.slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map((alert) => (
                      <tr key={alert.id} className="clickable">
                        <td><SeverityChip severity={alert.severity} /></td>
                        <td><Link href={`/alerts?open=${alert.id}`} className="table-title" style={{ color: "var(--text-strong)" }}>{alert.title}</Link><div className="table-sub">{alert.id}</div></td>
                        <td className="mono-cell">{alert.ruleId}</td>
                        <td className="mono-cell"><SimTime iso={alert.timestamp} /></td>
                        <td><SlaChip due={alert.slaDue} /></td>
                        <td><StatusChip status={alert.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {tab === "response" ? (
            <Panel title="Response history" sub="All actions against this host" icon="zap" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Action</th><th>Target</th><th>Status</th><th>Requested by</th><th>Time</th><th>Blast radius</th></tr></thead>
                  <tbody>
                    {endpointActions.map((action) => (
                      <tr key={action.id}>
                        <td className="table-title">{action.type}</td>
                        <td className="mono-cell">{action.targetLabel}</td>
                        <td><Badge tone={action.status === "completed" ? "ok" : action.status === "failed" ? "danger" : "warn"}>{action.status}</Badge></td>
                        <td className="mono-cell">{action.requestedBy}</td>
                        <td className="mono-cell">{formatDateTime(action.requestedAt)}</td>
                        <td className="tiny faint" style={{ maxWidth: 280 }}>{action.blastRadius}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {endpointActions.length === 0 ? <EmptyState icon="zap" title="No response actions" sub="Containment and collection actions will appear here with an audit trail." /> : null}
              </div>
            </Panel>
          ) : null}
        </div>
      </div>

      <RemoteShell open={shellOpen} onClose={() => setShellOpen(false)} endpoint={endpoint} />

      <ConfirmDialog
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={confirmPending}
        title={
          pending?.type === "isolate" ? `Isolate ${endpoint.hostname}?` :
          pending?.type === "release" ? `Release ${endpoint.hostname}?` :
          pending?.type === "forensics" ? `Collect forensics from ${endpoint.hostname}?` :
          pending?.type === "kill" ? `Terminate ${pending.process.name}?` :
          pending?.type === "quarantine" ? `Quarantine ${pending.process.name}?` : "Confirm action"
        }
        confirmLabel={
          pending?.type === "isolate" ? "Isolate host" :
          pending?.type === "release" ? "Release host" :
          pending?.type === "forensics" ? "Collect package" :
          pending?.type === "kill" ? "Terminate process" : "Quarantine file"
        }
        tone={pending?.type === "isolate" || pending?.type === "kill" ? "danger" : "primary"}
      >
        <div className="stack-sm">
          {pending?.type === "isolate" ? (
            <>
              <p className="small muted">Network isolation removes user traffic but keeps the Aegis management channel open for response actions.</p>
              <InfoBox tone="warn" icon="alert">Blast radius: {endpoint.hostname} · {endpoint.criticality} criticality · user {endpoint.userName}. If this host has no malicious evidence, the action will be scored as unnecessary.</InfoBox>
            </>
          ) : null}
          {pending?.type === "release" ? <p className="small muted">Releasing isolation restores all network access. Verify containment and eradication before releasing.</p> : null}
          {pending?.type === "forensics" ? <p className="small muted">Collects memory, autoruns, services, prefetch, and recent file metadata into the evidence locker. Read-only.</p> : null}
          {pending?.type === "kill" ? <><p className="small muted">Terminates PID {pending.process.pid} and its child processes. Unsaved user work may be lost.</p><div className="cmdline">{pending.process.commandLine}</div></> : null}
          {pending?.type === "quarantine" ? <><p className="small muted">Encrypts and moves the binary to the quarantine vault. Reversible.</p><HashChip hash={pending.hash} /></> : null}
        </div>
      </ConfirmDialog>
    </>
  );
}
