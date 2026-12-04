"use client";

import Link from "next/link";
import { Icon } from "./icons";
import { Badge, VerdictChip } from "./ui";
import type { ProcessEntity } from "@/lib/types";

export function ProcessTree({
  processes,
  selectedId,
  onSelect,
  compact = false,
}: {
  processes: ProcessEntity[];
  selectedId?: string;
  onSelect?: (process: ProcessEntity) => void;
  compact?: boolean;
}) {
  const byId = new Map(processes.map((p) => [p.id, p]));
  const roots = processes.filter((p) => !p.parentId || !byId.has(p.parentId));

  function renderNode(process: ProcessEntity, depth: number, isLast: boolean, ancestry: boolean[]): React.ReactNode {
    const children = process.childrenIds
      .map((id) => byId.get(id))
      .filter((p): p is ProcessEntity => Boolean(p));
    return (
      <div key={process.id}>
        <div
          className={`tree-row ${selectedId === process.id ? "selected" : ""} ${process.malicious ? "malicious" : process.verdict === "suspicious" ? "suspicious" : ""}`}
          onClick={() => onSelect?.(process)}
          role={onSelect ? "button" : undefined}
          tabIndex={onSelect ? 0 : undefined}
          onKeyDown={(event) => {
            if (onSelect && (event.key === "Enter" || event.key === " ")) onSelect(process);
          }}
        >
          <div className="tree-spine" style={{ width: depth * 20 }}>
            {ancestry.map((continues, index) => (
              <div key={index} className={`tree-guide ${continues ? "" : "last"}`} style={{ width: 20 }} />
            ))}
            {depth > 0 ? <div className={`tree-guide ${isLast ? "last" : ""}`} style={{ width: 20 }} /> : null}
          </div>
          <div className="tree-icon">
            <Icon name={process.name.toLowerCase().includes("powershell") || process.name.toLowerCase().includes("cmd") || process.name === "sh" || process.name === "bash" ? "terminal" : process.malicious ? "bug" : "box"} size={12} />
          </div>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 6 }}>
              <span className="tree-name truncate">{process.name}</span>
              {process.malicious ? <Badge tone="danger" size="tiny">MALICIOUS</Badge> : process.verdict === "suspicious" ? <Badge tone="warn" size="tiny">REVIEW</Badge> : null}
            </div>
            <div className="tree-meta">
              <span>PID {process.pid}</span>
              <span>{process.user.split("\\").at(-1)}</span>
              {!compact ? <span className="truncate" style={{ maxWidth: 260 }}>{process.commandLine}</span> : null}
            </div>
          </div>
          {!compact ? (
            <div className="tree-badges">
              {process.techniqueIds.slice(0, 2).map((id) => <Badge key={id} tone="violet" size="tiny">{id}</Badge>)}
              <VerdictChip verdict={process.verdict} small />
            </div>
          ) : null}
        </div>
        {children.map((child, index) =>
          renderNode(child, depth + 1, index === children.length - 1, [...ancestry, !isLast]),
        )}
      </div>
    );
  }

  if (processes.length === 0) {
    return <div className="empty-sub" style={{ padding: 16 }}>No processes available.</div>;
  }

  return <div className="tree">{roots.map((root, index) => renderNode(root, 0, index === roots.length - 1, []))}</div>;
}

export function ProcessLineage({ lineage, endpointId }: { lineage: ProcessEntity[]; endpointId: string }) {
  return (
    <div className="process-lineage">
      {lineage.map((process, index) => (
        <div key={process.id} className={`lineage-item ${process.malicious ? "malicious" : ""}`}>
          <Icon name={process.malicious ? "bug" : "box"} size={13} style={{ color: process.malicious ? "var(--danger)" : "var(--muted)" }} />
          <Link href={`/processes/${process.id}`} className="lineage-name" style={{ color: process.malicious ? "var(--danger)" : "var(--text)" }}>
            {process.name}
          </Link>
          <span className="lineage-meta">PID {process.pid}</span>
          <span className="lineage-meta">{process.user.split("\\").at(-1)}</span>
          {index === lineage.length - 1 ? <Badge tone="accent" size="tiny">CURRENT</Badge> : null}
        </div>
      ))}
      <div className="lineage-item" style={{ borderColor: "transparent", opacity: 0.6 }}>
        <Icon name="monitor" size={12} style={{ color: "var(--faint)" }} />
        <Link href={`/endpoints/${endpointId}`} className="lineage-meta" style={{ color: "var(--faint)" }}>View endpoint →</Link>
      </div>
    </div>
  );
}

export function ProcessSummary({ process }: { process: ProcessEntity }) {
  return (
    <div className="row wrap" style={{ gap: 8 }}>
      <Badge tone="accent" icon="terminal">{process.name}</Badge>
      <Badge>PID {process.pid}</Badge>
      <Badge>PPID {process.ppid}</Badge>
      <Badge tone={process.signed ? "ok" : "warn"} icon={process.signed ? "shield-check" : "alert"}>
        {process.signatureStatus === "valid" ? "Signed" : process.signatureStatus === "unsigned" ? "Unsigned" : process.signatureStatus}
      </Badge>
      <VerdictChip verdict={process.verdict} />
      <Badge tone="violet">VT {process.vtScore}/{process.vtEngines}</Badge>
      <Badge>Prevalence {(process.prevalence * 1).toFixed(1)}%</Badge>
    </div>
  );
}
