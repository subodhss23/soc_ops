"use client";

import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { CopyText } from "./ui";
import type { Endpoint, IntelIOC, User } from "@/lib/types";

export function EntityChip({
  href,
  icon = "crosshair",
  label,
  sub,
  onClick,
  tone = "",
  title,
}: {
  href?: string;
  icon?: IconName;
  label: string;
  sub?: string;
  onClick?: () => void;
  tone?: string;
  title?: string;
}) {
  const content = (
    <>
      <Icon name={icon} size={11} />
      <span className="truncate" style={{ color: "var(--text)" }}>{label}</span>
      {sub ? <span className="mono tiny faint" style={{ flexShrink: 0 }}>{sub}</span> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={`entity-chip ${tone}`} title={title}>
        {content}
      </Link>
    );
  }
  return (
    <button className={`entity-chip ${tone}`} onClick={onClick} title={title} style={{ cursor: onClick ? "pointer" : "default" }}>
      {content}
    </button>
  );
}

export function HostChip({ endpoint, href = true }: { endpoint: Endpoint; href?: boolean }) {
  return (
    <EntityChip
      href={href ? `/endpoints/${endpoint.id}` : undefined}
      icon={endpoint.platform === "cloud" ? "cloud" : "monitor"}
      label={endpoint.hostname}
      sub={endpoint.id}
      title={`${endpoint.os} ${endpoint.osVersion} · risk ${endpoint.riskScore}`}
    />
  );
}

export function UserChip({ user, href = false }: { user: User; href?: boolean }) {
  return (
    <EntityChip
      href={href ? undefined : undefined}
      icon="user"
      label={user.name}
      sub={user.department}
      title={`${user.email} · risk ${user.riskScore}`}
    />
  );
}

export function ProcessChip({ processId, name, endpointId }: { processId: string; name?: string; endpointId?: string }) {
  return (
    <EntityChip
      href={`/processes/${processId}`}
      icon="terminal"
      label={name ?? processId}
      sub={endpointId}
      title="Open process deep-dive"
    />
  );
}

export function IncidentChip({ id, title }: { id: string; title?: string }) {
  return <EntityChip href={`/incidents/${id}`} icon="siren" label={id} sub={title} title="Open incident workbench" />;
}

export function IocChip({ ioc }: { ioc: IntelIOC }) {
  const icon: IconName = ioc.type === "ip" ? "globe" : ioc.type === "domain" ? "link" : ioc.type === "hash" ? "hash" : ioc.type === "email" ? "mail" : "link";
  return (
    <span className={`chip ${ioc.verdict === "malicious" ? "danger" : ioc.verdict === "suspicious" ? "warn" : "ok"}`} title={ioc.description}>
      <Icon name={icon} size={9} />
      {ioc.value}
    </span>
  );
}

export function HashChip({ hash, label }: { hash: string; label?: string }) {
  return (
    <span className="chip mono" title={hash}>
      <Icon name="hash" size={9} />
      <CopyText value={hash} label={label ?? `${hash.slice(0, 10)}…${hash.slice(-4)}`} size={9} />
    </span>
  );
}

export function IpChip({ ip }: { ip: string }) {
  return (
    <span className="chip mono" title={ip}>
      <Icon name="globe" size={9} />
      <CopyText value={ip} size={9} />
    </span>
  );
}

export function DomainChip({ domain }: { domain: string }) {
  return (
    <span className="chip mono" title={domain}>
      <Icon name="link" size={9} />
      <CopyText value={domain} size={9} />
    </span>
  );
}

export function EntityPills({ items }: { items: Array<{ label: string; value: string; icon?: IconName }> }) {
  return (
    <div className="row wrap" style={{ gap: 6 }}>
      {items.map((item) => (
        <span key={`${item.label}-${item.value}`} className="chip" title={item.value}>
          {item.icon ? <Icon name={item.icon} size={9} /> : null}
          <span className="faint">{item.label}</span>
          <span className="mono">{item.value}</span>
        </span>
      ))}
    </div>
  );
}
