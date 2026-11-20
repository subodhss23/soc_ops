"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge, EmptyState } from "./ui";
import { Icon, type IconName } from "./icons";
import { getEndpointDeep } from "@/lib/deep";
import type { Alert, Endpoint, Incident, ProcessEntity, User } from "@/lib/types";

type LaneId = "entry" | "identity" | "endpoint" | "execution" | "c2" | "impact";
type NodeTone = "danger" | "warn" | "accent" | "info" | "ok" | "neutral";

interface GraphNode {
  id: string;
  lane: LaneId;
  title: string;
  sub: string;
  icon: IconName;
  tone: NodeTone;
  detail: string;
  chips: string[];
  href?: string;
  alertId?: string;
}

interface GraphEdge {
  from: string;
  to: string;
  hot?: boolean;
}

const LANES: Array<{ id: LaneId; label: string; hint: string }> = [
  { id: "entry", label: "Initial access", hint: "Delivery vector" },
  { id: "identity", label: "Identity", hint: "Accounts touched" },
  { id: "endpoint", label: "Endpoint", hint: "Hosts in scope" },
  { id: "execution", label: "Execution", hint: "Process chain" },
  { id: "c2", label: "Command & control", hint: "Exfil / callback" },
  { id: "impact", label: "Impact", hint: "Detections raised" },
];

const LANE_WIDTH = 172;
const NODE_WIDTH = 156;
const NODE_HEIGHT = 58;
const NODE_GAP = 12;
const TOP = 64;

const TONE_LABEL: Record<NodeTone, string> = {
  danger: "Malicious",
  warn: "Suspicious",
  accent: "Primary",
  info: "Context",
  ok: "Contained",
  neutral: "Observed",
};

export function AttackGraph({
  incident,
  endpoints,
  users,
  alerts,
}: {
  incident: Incident;
  endpoints: Endpoint[];
  users: User[];
  alerts: Alert[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const nextNodes: GraphNode[] = [];
    const nextEdges: GraphEdge[] = [];
    const seen = new Set<string>();

    const addNode = (node: GraphNode) => {
      if (seen.has(node.id)) return;
      seen.add(node.id);
      nextNodes.push(node);
    };
    const addEdge = (from: string, to: string) => {
      if (from === to) return;
      if (!nextEdges.some((edge) => edge.from === from && edge.to === to)) nextEdges.push({ from, to });
    };

    const scopedUsers = users.filter((user) => incident.userIds.includes(user.id));
    const scopedEndpoints = endpoints.filter((endpoint) => incident.endpointIds.includes(endpoint.id));
    const scopedAlerts = alerts.filter((alert) => incident.alertIds.includes(alert.id));

    const entryEvent = incident.storyline.find((event) => event.type === "email" || event.type === "identity") ?? incident.storyline[0];
    const entryId = "entry";
    const entryTechnique = entryEvent?.technique?.toLowerCase() ?? "";
    const entryTags = incident.tags.join(" ").toLowerCase();
    const entryTitle = entryTechnique.includes("lateral") || entryTags.includes("lateral")
      ? "Lateral movement"
      : entryTechnique.includes("phish") || entryEvent?.type === "email"
        ? "Phishing delivery"
        : entryTechnique.includes("credential") || entryTechnique.includes("valid") || entryEvent?.type === "identity"
          ? "Credential access"
          : entryEvent?.type === "network"
            ? "Lateral movement"
            : "Initial access";
    addNode({
      id: entryId,
      lane: "entry",
      title: entryTitle,
      sub: entryEvent?.technique ?? incident.tags[0] ?? "External vector",
      icon: entryTitle === "Lateral movement" ? "network" : entryTitle === "Phishing delivery" ? "mail" : entryTitle === "Credential access" ? "fingerprint" : "flag",
      tone: "danger",
      detail: entryEvent?.detail ?? incident.summary,
      chips: [incident.severity.toUpperCase(), ...incident.tags.slice(0, 2)],
    });

    if (scopedUsers.length === 0) {
      const endpoint = scopedEndpoints[0];
      if (endpoint) addEdge(entryId, `endpoint:${endpoint.id}`);
    }

    for (const user of scopedUsers.slice(0, 3)) {
      const id = `user:${user.id}`;
      addNode({
        id,
        lane: "identity",
        title: user.name,
        sub: user.title,
        icon: "user",
        tone: user.riskScore >= 70 ? "danger" : "warn",
        detail: `${user.email} · ${user.department} · MFA ${user.mfaEnabled ? `enabled (${user.mfaMethod})` : "not enrolled"}. Risk ${user.riskScore}/100.`,
        chips: [user.privileged ? "Privileged" : "Standard user", user.status],
        href: "/identity",
      });
      addEdge(entryId, id);
    }

    for (const endpoint of scopedEndpoints.slice(0, 4)) {
      const id = `endpoint:${endpoint.id}`;
      addNode({
        id,
        lane: "endpoint",
        title: endpoint.hostname,
        sub: `${endpoint.os} · ${endpoint.ip}`,
        icon: endpoint.platform === "cloud" ? "cloud" : "monitor",
        tone: endpoint.status === "isolated" ? "ok" : endpoint.riskScore >= 80 ? "danger" : "warn",
        detail: `${endpoint.id} · ${endpoint.userName} (${endpoint.department}) · ${endpoint.siteName}. Risk ${endpoint.riskScore}/100 with ${endpoint.openAlerts} open alerts.`,
        chips: [endpoint.status, endpoint.criticality],
        href: `/endpoints/${endpoint.id}`,
      });
      addEdge(entryId, id);
      for (const user of scopedUsers) {
        if (endpoint.userId === user.id || endpoint.userName === user.name) addEdge(`user:${user.id}`, id);
      }
    }

    const maliciousProcesses: ProcessEntity[] = [];
    for (const endpoint of scopedEndpoints) {
      const deep = getEndpointDeep(endpoint);
      const candidates = deep.processes
        .filter((process) => process.malicious || process.verdict === "suspicious")
        .sort((a, b) => Number(b.malicious) - Number(a.malicious));
      maliciousProcesses.push(...candidates.slice(0, 3));
    }
    const executionNodes = maliciousProcesses.slice(0, 6);

    for (const process of executionNodes) {
      const id = `process:${process.id}`;
      addNode({
        id,
        lane: "execution",
        title: process.name,
        sub: `PID ${process.pid} · ${process.user}`,
        icon: "terminal",
        tone: process.malicious ? "danger" : "warn",
        detail: `${process.commandLine}\n\n${process.explanation}`,
        chips: [process.verdict, `${process.vtScore}/${process.vtEngines} VT`, ...process.techniqueIds.slice(0, 2)],
        href: `/processes/${process.id}`,
      });
      addEdge(`endpoint:${process.endpointId}`, id);
      for (const childId of process.childrenIds) {
        if (executionNodes.some((candidate) => candidate.id === childId)) addEdge(id, `process:${childId}`);
      }
      if (process.parentId && executionNodes.some((candidate) => candidate.id === process.parentId)) {
        addEdge(`process:${process.parentId}`, id);
      }
    }

    const c2Seen = new Set<string>();
    for (const process of executionNodes) {
      for (const connection of process.network) {
        if (connection.verdict !== "malicious" && connection.verdict !== "suspicious") continue;
        const target = connection.domain ?? connection.dstIp;
        if (c2Seen.has(target)) continue;
        c2Seen.add(target);
        const id = `c2:${target}`;
        addNode({
          id,
          lane: "c2",
          title: target,
          sub: `${connection.protocol} :${connection.dstPort}`,
          icon: "globe",
          tone: connection.verdict === "malicious" ? "danger" : "warn",
          detail: `${connection.direction === "lateral" ? "Lateral" : "Outbound"} ${connection.protocol} connection from ${process.name}. ${connection.asn}, ${connection.geo}. ${(connection.bytesOut / 1024).toFixed(0)} KB sent.`,
          chips: [connection.verdict, `:${connection.dstPort}`, connection.geo],
          href: `/hunt?domain=${encodeURIComponent(target)}`,
        });
        addEdge(`process:${process.id}`, id);
        if (c2Seen.size >= 5) break;
      }
      if (c2Seen.size >= 5) break;
    }

    if (c2Seen.size === 0) {
      const networkEvent = incident.storyline.find((event) => event.type === "network");
      if (networkEvent) {
        const id = "c2:story";
        addNode({
          id,
          lane: "c2",
          title: "Observed callback",
          sub: networkEvent.technique ?? "Network activity",
          icon: "globe",
          tone: "warn",
          detail: networkEvent.detail,
          chips: ["network", networkEvent.severity],
        });
        for (const process of executionNodes.slice(0, 1)) addEdge(`process:${process.id}`, id);
        if (executionNodes.length === 0 && scopedEndpoints[0]) addEdge(`endpoint:${scopedEndpoints[0].id}`, id);
      }
    }

    for (const alert of scopedAlerts
      .slice()
      .sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
      .slice(0, 4)) {
      const id = `alert:${alert.id}`;
      addNode({
        id,
        lane: "impact",
        title: alert.title,
        sub: `${alert.id} · ${alert.severity.toUpperCase()}`,
        icon: "alert",
        tone: alert.severity === "critical" ? "danger" : alert.severity === "high" ? "warn" : "info",
        detail: `${alert.ruleName}. ${alert.description}`,
        chips: [alert.status, alert.mitre[0] ?? "detection"],
        href: `/alerts?open=${alert.id}`,
        alertId: alert.id,
      });
      if (alert.endpointId) addEdge(`endpoint:${alert.endpointId}`, id);
      for (const process of executionNodes) {
        if (process.alertIds.includes(alert.id) || process.techniqueIds.some((technique) => alert.mitre.includes(technique))) {
          addEdge(`process:${process.id}`, id);
        }
      }
      if (!alert.endpointId && scopedEndpoints[0]) addEdge(`endpoint:${scopedEndpoints[0].id}`, id);
    }

    if (scopedAlerts.length === 0 && incident.evidence.length > 0) {
      const id = "impact:evidence";
      addNode({
        id,
        lane: "impact",
        title: "Evidence preserved",
        sub: `${incident.evidence.length} artifacts`,
        icon: "file",
        tone: "info",
        detail: incident.evidence.map((item) => `${item.name}: ${item.detail}`).join("\n"),
        chips: ["forensics", "chain of custody"],
        href: "/response",
      });
      if (scopedEndpoints[0]) addEdge(`endpoint:${scopedEndpoints[0].id}`, id);
    }

    return { nodes: nextNodes, edges: nextEdges };
  }, [incident, endpoints, users, alerts]);

  const layout = useMemo(() => {
    const laneNodes = new Map<LaneId, GraphNode[]>();
    for (const lane of LANES) laneNodes.set(lane.id, []);
    for (const node of nodes) laneNodes.get(node.lane)?.push(node);
    const positions = new Map<string, { x: number; y: number; laneIndex: number; row: number }>();
    let maxRows = 1;
    LANES.forEach((lane, laneIndex) => {
      const laneItems = laneNodes.get(lane.id) ?? [];
      maxRows = Math.max(maxRows, laneItems.length);
      laneItems.forEach((node, row) => {
        positions.set(node.id, {
          x: 18 + laneIndex * LANE_WIDTH + (LANE_WIDTH - NODE_WIDTH) / 2,
          y: TOP + row * (NODE_HEIGHT + NODE_GAP),
          laneIndex,
          row,
        });
      });
    });
    return {
      positions,
      width: 18 + LANES.length * LANE_WIDTH,
      height: TOP + maxRows * (NODE_HEIGHT + NODE_GAP) + 16,
    };
  }, [nodes]);

  const selected = nodes.find((node) => node.id === selectedId) ?? nodes[0];
  const selectedEdges = new Set<string>();
  if (selected) {
    for (const edge of edges) {
      if (edge.from === selected.id) selectedEdges.add(edge.to);
      if (edge.to === selected.id) selectedEdges.add(edge.from);
    }
  }

  if (nodes.length === 0) {
    return <EmptyState icon="git-branch" title="No graph available" sub="This incident has no linked entities to visualize." />;
  }

  return (
    <div className="attack-layout">
      <div className="attack-graph-wrap">
        <div className="attack-legend" aria-hidden="true">
          {LANES.map((lane, index) => (
            <span key={lane.id} className="attack-legend-item">
              <span className="attack-legend-index">{String(index + 1).padStart(2, "0")}</span>
              {lane.label}
            </span>
          ))}
          <span className="attack-swipe-hint">Swipe to trace all six stages <Icon name="arrow-right" size={9} /></span>
        </div>
        <div className="attack-graph-scroll">
          <div className="attack-graph" style={{ width: layout.width, height: layout.height }}>
            <svg className="attack-edges" width={layout.width} height={layout.height} aria-hidden="true">
              {LANES.map((lane, index) => (
                <g key={lane.id}>
                  <line
                    x1={index * LANE_WIDTH + 18}
                    y1={34}
                    x2={index * LANE_WIDTH + 18}
                    y2={layout.height - 8}
                    className="ag-lane-rule"
                  />
                  <text x={index * LANE_WIDTH + 26} y={24} className="ag-lane-label">
                    {lane.label.toUpperCase()}
                  </text>
                  <text x={index * LANE_WIDTH + 26} y={44} className="ag-lane-hint">
                    {lane.hint}
                  </text>
                </g>
              ))}
              {edges.map((edge) => {
                const from = layout.positions.get(edge.from);
                const to = layout.positions.get(edge.to);
                if (!from || !to) return null;
                const hot = Boolean(selected && (edge.from === selected.id || edge.to === selected.id));
                const path = edgePath(from, to, edge.from === edge.to);
                return (
                  <path
                    key={`${edge.from}-${edge.to}`}
                    d={path}
                    className={`ag-edge ${hot ? "hot" : ""}`}
                  />
                );
              })}
            </svg>
            {nodes.map((node) => {
              const position = layout.positions.get(node.id);
              if (!position) return null;
              const active = selected?.id === node.id;
              const related = selectedEdges.has(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`ag-node ${node.tone} ${active ? "active" : ""} ${related ? "related" : ""}`}
                  style={{ left: position.x, top: position.y, width: NODE_WIDTH, height: NODE_HEIGHT }}
                  onClick={() => setSelectedId(node.id)}
                  aria-pressed={active}
                  title={`${node.title} — ${node.sub}`}
                >
                  <span className="ag-node-icon"><Icon name={node.icon} size={13} /></span>
                  <span className="ag-node-copy">
                    <span className="ag-node-title">{node.title}</span>
                    <span className="ag-node-sub">{node.sub}</span>
                  </span>
                  <span className="ag-node-pip" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
        <div className="attack-foot">
          <span className="mono tiny faint">{nodes.length} nodes · {edges.length} relationships · derived from incident telemetry</span>
          <span className="tiny faint">Click a node to trace its connections.</span>
        </div>
      </div>

      <aside className="attack-inspect" aria-live="polite">
        {selected ? (
          <>
            <div className="attack-inspect-summary">
              <div className="attack-inspect-head">
                <span className={`ag-swatch ${selected.tone}`} />
                <span className="mono tiny faint">{LANES.find((lane) => lane.id === selected.lane)?.label.toUpperCase()}</span>
                <Badge tone={selected.tone === "neutral" ? "" : selected.tone}>{TONE_LABEL[selected.tone]}</Badge>
              </div>
              <div className="attack-inspect-title">
                <span className={`ag-node-icon ${selected.tone}`}><Icon name={selected.icon} size={15} /></span>
                <span>{selected.title}</span>
              </div>
              <div className="mono tiny faint">{selected.sub}</div>
              <div className="row wrap" style={{ gap: 5, marginTop: 9 }}>
                {selected.chips.map((chip, index) => (
                  <span className="chip tiny" key={`${chip}-${index}`}>{chip}</span>
                ))}
              </div>
              <div className="attack-inspect-links" style={{ marginTop: 11 }}>
                {selected.href ? <Link href={selected.href} className="btn xs subtle">Open {selected.lane === "endpoint" ? "endpoint" : selected.lane === "execution" ? "process" : selected.lane === "impact" ? "detection" : selected.lane === "identity" ? "identity" : "pivot"}<Icon name="arrow-right" size={10} /></Link> : null}
                {selected.alertId ? <Link href={`/alerts?open=${selected.alertId}`} className="btn xs ghost">Triage alert</Link> : null}
              </div>
            </div>
            <div className="attack-inspect-copy">
              <div className="mono tiny faint" style={{ marginBottom: 6 }}>WHAT HAPPENED</div>
              <p className="attack-inspect-detail">{selected.detail}</p>
              <p className="tiny faint" style={{ marginTop: 10, lineHeight: 1.5 }}>
                Reconstructed from linked alerts, endpoint process lineage, and observed network callbacks. Missing stages are not assumed.
              </p>
            </div>
            <div className="attack-inspect-path">
              <div className="mono tiny faint" style={{ marginBottom: 6 }}>GRAPH PATH</div>
              <ol className="attack-path">
                {LANES.map((lane, index) => {
                  const count = nodes.filter((node) => node.lane === lane.id).length;
                  return (
                    <li key={lane.id} className={count > 0 ? "filled" : ""}>
                      <span className="mono tiny faint">{String(index + 1).padStart(2, "0")}</span>
                      <span className="small">{lane.label}</span>
                      <span className="mono tiny">{count || "—"}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
}

function severityRank(severity: Alert["severity"]): number {
  return severity === "critical" ? 5 : severity === "high" ? 4 : severity === "medium" ? 3 : severity === "low" ? 2 : 1;
}

function edgePath(
  from: { x: number; y: number; laneIndex: number },
  to: { x: number; y: number; laneIndex: number },
  sameLane: boolean,
): string {
  const y1 = from.y + NODE_HEIGHT / 2;
  const y2 = to.y + NODE_HEIGHT / 2;
  if (sameLane || to.laneIndex <= from.laneIndex) {
    const x1 = from.x + NODE_WIDTH / 2;
    const x2 = to.x + NODE_WIDTH / 2;
    if (sameLane && Math.abs(from.y - to.y) > 1) {
      return `M ${x1} ${from.y + NODE_HEIGHT} C ${x1} ${from.y + NODE_HEIGHT + 26}, ${x2} ${to.y - 18}, ${x2} ${to.y}`;
    }
    return `M ${x1} ${y1} C ${x1 + 30} ${y1}, ${x2 - 30} ${y2}, ${x2} ${y2}`;
  }
  const x1 = from.x + NODE_WIDTH;
  const x2 = to.x;
  const bend = Math.max(28, (x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
}
