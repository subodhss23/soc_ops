"use client";

import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icons";
import {
  SEVERITY_LABEL,
  SOURCE_LABEL,
  STATUS_LABEL,
  INCIDENT_STATUS_LABEL,
  VERDICT_LABEL,
  ageLabel,
  formatDateTime,
  riskBand,
  slaLabel,
} from "@/lib/format";
import type { AlertStatus, IncidentStatus, LogSource, Severity, Verdict } from "@/lib/types";
import { dismissToast, useSimNow, useSoc } from "@/lib/store";
import { techniqueColor, techniqueName } from "@/lib/mitre";

/* -------------------------------------------------------------------------- */
/*  Boot                                                                      */
/* -------------------------------------------------------------------------- */

export function BootScreen({ message = "Loading simulation" }: { message?: string }) {
  return (
    <div className="boot">
      <div className="boot-card">
        <div className="brand-mark" style={{ width: 46, height: 46, borderRadius: 13 }}>
          <Icon name="shield-check" size={24} />
        </div>
        <div>
          <div className="strong" style={{ fontSize: 15, letterSpacing: "0.04em" }}>AEGIS SOC</div>
          <div className="boot-text" style={{ marginTop: 4 }}>{message}</div>
        </div>
        <div className="boot-bar"><span /></div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Layout                                                                   */
/* -------------------------------------------------------------------------- */

export function PageHeader({
  eyebrow,
  title,
  sub,
  actions,
  guide,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  guide?: string;
}) {
  return (
    <div className="page-head" data-guide={guide}>
      <div className="grow">
        {eyebrow ? <div className="page-eyebrow">{eyebrow}</div> : null}
        <h1 className="page-title">{title}</h1>
        {sub ? <p className="page-sub">{sub}</p> : null}
      </div>
      {actions ? <div className="head-actions">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  sub,
  actions,
  children,
  className = "",
  flush = false,
  accent = false,
  icon,
  guide,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
  accent?: boolean;
  icon?: IconName;
  guide?: string;
}) {
  return (
    <section className={`panel ${accent ? "accent-line" : ""} ${className}`} data-guide={guide}>
      {title ? (
        <div className="panel-head">
          <div>
            <div className="panel-title">{icon ? <Icon name={icon} size={13} /> : null}{title}</div>
            {sub ? <div className="panel-sub">{sub}</div> : null}
          </div>
          {actions ? <div className="row">{actions}</div> : null}
        </div>
      ) : null}
      <div className={flush ? "panel-body flush" : "panel-body"}>{children}</div>
    </section>
  );
}


/* -------------------------------------------------------------------------- */
/*  Animated numbers                                                          */
/* -------------------------------------------------------------------------- */

export function AnimatedNumber({ value, duration = 650 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    const reduced =
      (typeof document !== "undefined" && document.documentElement.classList.contains("reduce-motion")) ||
      (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (reduced) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{Math.round(display).toLocaleString()}</>;
}

export function Kpi({
  label,
  value,
  sub,
  tone = "",
  icon,
  spark,
  onClick,
  guide,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "" | "alarm" | "warn" | "good";
  icon?: IconName;
  spark?: ReactNode;
  onClick?: () => void;
  guide?: string;
}) {
  return (
    <div className={`kpi ${tone}`} data-guide={guide} onClick={onClick} style={onClick ? { cursor: "pointer" } : undefined}>
      <div className="kpi-label">{icon ? <Icon name={icon} size={11} /> : null}{label}</div>
      <div className="kpi-value">{typeof value === "number" ? <AnimatedNumber value={value} /> : value}</div>
      {sub ? <div className="kpi-meta">{sub}</div> : null}
      {spark ? <div className="kpi-spark">{spark}</div> : null}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-title">
      <span>{children}</span>
      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Buttons and inputs                                                       */
/* -------------------------------------------------------------------------- */

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "danger" | "ghost" | "subtle";
  size?: "xs" | "sm" | "md" | "lg";
  icon?: IconName;
  iconRight?: IconName;
}

export function Btn({ variant = "default", size = "md", icon, iconRight, className = "", children, ...props }: BtnProps) {
  return (
    <button className={`btn ${variant !== "default" ? variant : ""} ${size !== "md" ? size : ""} ${className}`} {...props}>
      {icon ? <Icon name={icon} size={size === "xs" ? 11 : 13} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={12} /> : null}
    </button>
  );
}

export function LinkBtn({
  href,
  variant = "default",
  size = "md",
  icon,
  iconRight,
  children,
  className = "",
  guide,
}: {
  href: string;
  variant?: "default" | "primary" | "danger" | "ghost" | "subtle";
  size?: "xs" | "sm" | "md" | "lg";
  icon?: IconName;
  iconRight?: IconName;
  children: ReactNode;
  className?: string;
  guide?: string;
}) {
  return (
    <Link href={href} data-guide={guide} className={`btn ${variant !== "default" ? variant : ""} ${size !== "md" ? size : ""} ${className}`}>
      {icon ? <Icon name={icon} size={size === "xs" ? 11 : 13} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={11} /> : null}
    </Link>
  );
}

export function IconBtn({ label, icon, ...props }: { label: string; icon: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className="icon-btn" aria-label={label} title={label} {...props}>
      <Icon name={icon} size={16} />
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Search({
  value,
  onChange,
  placeholder = "Search…",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`search-input ${className}`}>
      <Icon name="search" size={13} />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label?: string }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" />
      {label ? <span>{label}</span> : null}
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  Chips                                                                    */
/* -------------------------------------------------------------------------- */

export function Badge({
  children,
  tone = "",
  dot = false,
  size = "",
  icon,
}: {
  children: ReactNode;
  tone?: string;
  dot?: boolean;
  size?: "" | "tiny" | "lg";
  icon?: IconName;
}) {
  return (
    <span className={`chip ${tone} ${size}`}>
      {dot ? <span className="dot" /> : null}
      {icon ? <Icon name={icon} size={9} /> : null}
      {children}
    </span>
  );
}

export function SeverityChip({ severity, small = false }: { severity: Severity; small?: boolean }) {
  return <span className={`chip ${severity} ${small ? "tiny" : ""}`}>{SEVERITY_LABEL[severity]}</span>;
}

export function StatusChip({ status }: { status: AlertStatus | IncidentStatus | "online" | "isolated" | "offline" | "stale" }) {
  const label =
    status in STATUS_LABEL
      ? STATUS_LABEL[status as AlertStatus]
      : status in INCIDENT_STATUS_LABEL
        ? INCIDENT_STATUS_LABEL[status as IncidentStatus]
        : status.charAt(0).toUpperCase() + status.slice(1);
  const tone = status === "escalated" ? "danger" : status === "investigating" || status === "isolated" ? "warn" : status === "closed" || status === "stale" ? "" : "accent";
  return (
    <span className={`chip ${tone}`}>
      <span className={`status-dot ${status}`} />
      {label}
    </span>
  );
}

export function VerdictChip({ verdict, small = false }: { verdict: Verdict; small?: boolean }) {
  const tone = verdict === "malicious" ? "danger" : verdict === "suspicious" ? "warn" : verdict === "benign" ? "ok" : "";
  return <span className={`chip ${tone} ${small ? "tiny" : ""}`}>{VERDICT_LABEL[verdict]}</span>;
}

export function SourceChip({ source }: { source: LogSource }) {
  const iconMap: Partial<Record<LogSource, IconName>> = {
    edr: "monitor", identity: "fingerprint", email: "mail", network: "network",
    cloud: "cloud", siem: "layers", dns: "globe", firewall: "shield", vulnerability: "bug", ai: "spark",
  };
  return (
    <span className="chip">
      <Icon name={iconMap[source] ?? "activity"} size={9} />
      {SOURCE_LABEL[source]}
    </span>
  );
}

export function MitreChip({ id, showName = false }: { id: string; showName?: boolean }) {
  return (
    <span className="chip" title={techniqueName(id)} style={{ color: techniqueColor(id), borderColor: `${techniqueColor(id)}33`, background: `${techniqueColor(id)}12` }}>
      <span className="dot" style={{ background: techniqueColor(id) }} />
      {id}{showName ? ` · ${techniqueName(id)}` : ""}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="chip plain faint">#{children}</span>;
}

/* -------------------------------------------------------------------------- */
/*  Data display                                                             */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon = "search",
  title,
  sub,
  action,
}: {
  icon?: IconName;
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={20} /></div>
      <div className="empty-title">{title}</div>
      {sub ? <div className="empty-sub">{sub}</div> : null}
      {action ? <div className="mt-8">{action}</div> : null}
    </div>
  );
}

export function ProgressBar({ value, tone = "", thin = false }: { value: number; tone?: "" | "warn" | "danger" | "violet"; thin?: boolean }) {
  return (
    <div className={`progress ${tone} ${thin ? "thin" : ""}`}>
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function RiskBar({ score, showLabel = true }: { score: number; showLabel?: boolean }) {
  const band = riskBand(score);
  const color = band === "critical" ? "var(--danger)" : band === "high" ? "var(--warn)" : band === "medium" ? "var(--info)" : "var(--ok)";
  return (
    <div className="risk-meter">
      <div className="risk-track"><span style={{ width: `${score}%`, background: color }} /></div>
      {showLabel ? <span className="risk-value" style={{ color }}>{score}</span> : null}
    </div>
  );
}

export function SimTime({ iso, date = false }: { iso: string; date?: boolean }) {
  const now = useSimNow();
  return (
    <span title={formatDateTime(iso)} className="mono">
      {date ? formatDateTime(iso) : ageLabel(iso, now)}
    </span>
  );
}

export function SlaChip({ due }: { due: string }) {
  const now = useSimNow();
  const state = slaLabel(due, now);
  return (
    <span className={`chip ${state.state === "breach" ? "danger" : state.state === "warn" ? "warn" : ""}`} title="SLA target">
      <Icon name="timer" size={9} />
      {state.label}
    </span>
  );
}

export function CopyText({ value, label, size = 11 }: { value: string; label?: string; size?: number }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard can be blocked; the value remains selectable.
    }
  }

  return (
    <button className="row" onClick={copy} title="Copy to clipboard" style={{ border: 0, background: "transparent", padding: 0, color: "inherit", fontFamily: "var(--mono)", fontSize: size, maxWidth: "100%" }}>
      <span className="truncate">{label ?? value}</span>
      <Icon name={copied ? "check" : "copy"} size={10} style={{ color: copied ? "var(--ok)" : "var(--faint)", flexShrink: 0 }} />
    </button>
  );
}

export function StatStrip({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <div className="stat-strip">
      {items.map((item) => (
        <div key={item.label}>
          <div className="stat-label">{item.label}</div>
          <div className="stat-value">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

export function KV({ rows }: { rows: Array<{ k: string; v: ReactNode }> }) {
  return (
    <dl className="kv">
      {rows.map((row, index) => (
        <div key={`${row.k}-${index}`} style={{ display: "contents" }}>
          <dt>{row.k}</dt>
          <dd>{row.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function InfoBox({ children, tone = "", icon = "info" }: { children: ReactNode; tone?: "" | "warn" | "danger" | "ok"; icon?: IconName }) {
  return (
    <div className={`info-box ${tone}`} style={{ display: "flex", gap: 8 }}>
      <Icon name={icon} size={14} style={{ flexShrink: 0, marginTop: 1 }} />
      <div>{children}</div>
    </div>
  );
}

export function Guidance({ children }: { children: ReactNode }) {
  return (
    <div className="guidance">
      <Icon name="spark" size={13} />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ width = "100%", height = 12 }: { width?: string | number; height?: number }) {
  return <div className="skeleton" style={{ width, height }} />;
}

/* -------------------------------------------------------------------------- */
/*  Overlays                                                                 */
/* -------------------------------------------------------------------------- */

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className={`drawer ${wide ? "wide" : ""}`} role="dialog" aria-modal="true">
        <div className="drawer-head">
          <div className="drawer-title-row">
            <div className="grow">
              <div className="drawer-title">{title}</div>
              {subtitle ? <div className="drawer-sub">{subtitle}</div> : null}
            </div>
            <IconBtn label="Close drawer" icon="close" onClick={onClose} />
          </div>
        </div>
        <div className="drawer-body">{children}</div>
        {footer ? <div className="drawer-foot">{footer}</div> : null}
      </aside>
    </>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "" | "lg" | "xl";
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-wrap">
      <div className="overlay" onClick={onClose} />
      <div className={`modal ${size}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="drawer-title" style={{ fontSize: 16 }}>{title}</div>
          <IconBtn label="Close dialog" icon="close" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel = "Confirm",
  tone = "danger",
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  busy?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant={tone} onClick={onConfirm} disabled={busy} icon={tone === "danger" ? "alert" : "check"}>
            {busy ? "Working…" : confirmLabel}
          </Btn>
        </>
      }
    >
      {children}
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs and toasts                                                          */
/* -------------------------------------------------------------------------- */

export function TabBar({
  tabs,
  active,
  onChange,
  guide,
}: {
  tabs: Array<{ id: string; label: string; count?: number; guide?: string }>;
  active: string;
  onChange: (id: string) => void;
  guide?: string;
}) {
  return (
    <div className="tabs" role="tablist" data-guide={guide}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          data-guide={tab.guide}
          aria-selected={active === tab.id}
          className={`tab ${active === tab.id ? "active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="count">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function ToastHost() {
  const toasts = useSoc((s) => s.toasts);
  if (toasts.length === 0) return null;
  const iconFor = (kind: string): IconName =>
    kind === "success" ? "check-circle" : kind === "error" ? "x-circle" : kind === "warning" ? "alert" : "info";
  return (
    <div className="toast-host" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.kind}`}>
          <div className="toast-icon"><Icon name={iconFor(toast.kind)} size={14} /></div>
          <div className="grow">
            {toast.href ? (
              <Link href={toast.href} className="toast-title" style={{ display: "block" }} onClick={() => dismissToast(toast.id)}>
                {toast.title}
              </Link>
            ) : (
              <div className="toast-title">{toast.title}</div>
            )}
            {toast.message ? <div className="toast-msg">{toast.message}</div> : null}
          </div>
          <button className="icon-btn" style={{ width: 20, height: 20 }} aria-label="Dismiss" onClick={() => dismissToast(toast.id)}>
            <Icon name="close" size={11} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Misc                                                                     */
/* -------------------------------------------------------------------------- */

export function Pagination({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  const visible = Math.min(6, pages);
  const first = page < 3 ? 0 : Math.min(page - 2, pages - visible);
  return (
    <div className="pagination" role="navigation" aria-label="Pagination">
      <button type="button" onClick={() => onPage(Math.max(0, page - 1))} disabled={page === 0} aria-label="Previous page">‹</button>
      {Array.from({ length: visible }, (_, index) => {
        const target = first + index;
        return (
          <button
            key={target}
            type="button"
            className={target === page ? "active" : ""}
            onClick={() => onPage(target)}
            aria-current={target === page ? "page" : undefined}
          >
            {target + 1}
          </button>
        );
      })}
      <button type="button" onClick={() => onPage(Math.min(pages - 1, page + 1))} disabled={page >= pages - 1} aria-label="Next page">›</button>
    </div>
  );
}

export function TimeBadge({ iso }: { iso: string }) {
  return <span className="mono tiny faint">{formatDateTime(iso)}</span>;
}

export function SourceIcon({ source, size = 14 }: { source: LogSource; size?: number }) {
  const map: Partial<Record<LogSource, IconName>> = {
    edr: "monitor", identity: "fingerprint", email: "mail", network: "network",
    cloud: "cloud", siem: "layers", dns: "globe", firewall: "shield", vulnerability: "bug", ai: "spark",
  };
  return <Icon name={map[source] ?? "activity"} size={size} />;
}
