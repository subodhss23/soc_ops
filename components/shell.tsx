"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AegisMark, Icon, type IconName } from "./icons";
import { Celebration } from "./celebration";
import { GuidedDemo } from "./guide";
import { MissionDock } from "./mission-dock";
import { IconBtn } from "./ui";
import {
  inspectEntity,
  logout,
  markAllNotificationsRead,
  markNotificationRead,
  pauseShift,
  setClockSpeed,
  setCommandOpen,
  startShift,
  switchAnalyst,
  toggleSidebar,
  toggleTheme,
  useSoc,
} from "@/lib/store";
import { clockFromMinutes, formatDateTime } from "@/lib/format";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  badge?: "alerts" | "incidents" | "academy" | "none";
}

const NAV: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Command",
    items: [
      { href: "/learn", label: "Learning Path", icon: "target", badge: "none" },
      { href: "/learn/drill", label: "Skill Drill", icon: "zap", badge: "none" },
      { href: "/dashboard", label: "Command Center", icon: "grid", badge: "none" },
      { href: "/alerts", label: "Alert Queue", icon: "alert", badge: "alerts" },
      { href: "/incidents", label: "Incidents", icon: "siren", badge: "incidents" },
    ],
  },
  {
    label: "Investigate",
    items: [
      { href: "/endpoints", label: "Endpoints", icon: "monitor", badge: "none" },
      { href: "/sandbox", label: "Sandbox", icon: "box", badge: "none" },
      { href: "/hunt", label: "Threat Hunt", icon: "crosshair", badge: "none" },
      { href: "/logs", label: "Event Lake", icon: "log", badge: "none" },
    ],
  },
  {
    label: "Operate",
    items: [
      { href: "/detections", label: "Detections", icon: "shield-check", badge: "none" },
      { href: "/playbooks", label: "Playbooks", icon: "workflow", badge: "none" },
      { href: "/intel", label: "Threat Intel", icon: "fingerprint", badge: "none" },
      { href: "/vulnerabilities", label: "Vulnerabilities", icon: "bug", badge: "none" },
    ],
  },
  {
    label: "Signals",
    items: [
      { href: "/identity", label: "Identity", icon: "fingerprint", badge: "none" },
      { href: "/email", label: "Email Security", icon: "mail", badge: "none" },
      { href: "/network", label: "Network", icon: "network", badge: "none" },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/response", label: "Response Center", icon: "zap", badge: "none" },
      { href: "/academy", label: "SOC Academy", icon: "book", badge: "academy" },
      { href: "/reports", label: "Reports", icon: "chart", badge: "none" },
      { href: "/settings", label: "Settings", icon: "settings", badge: "none" },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/learn") return pathname === "/learn" || pathname.startsWith("/learn/lessons") || pathname.startsWith("/learn/replays") || pathname.startsWith("/learn/assessment");
  if (href === "/endpoints") return pathname.startsWith("/endpoints") || pathname.startsWith("/processes");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = NAV.flatMap((group) => group.items).find((item) => isActive(pathname, item.href));
  const profile = useSoc((s) => s.profile);
  const collapsed = useSoc((s) => s.sidebarCollapsed);
  const settings = useSoc((s) => s.settings);
  const academy = useSoc((s) => s.academy);
  const alerts = useSoc((s) => s.alerts);
  const incidents = useSoc((s) => s.incidents);
  const notifications = useSoc((s) => s.notifications);
  const commandOpen = useSoc((s) => s.commandOpen);

  const [menu, setMenu] = useState<"notifications" | "profile" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const openGuide = useCallback(() => { setCommandOpen(false); setGuideOpen(true); }, []);
  const seenNotifications = useRef<Set<string>>(new Set());
  const celebrationInitialized = useRef(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const critical = alerts.filter((a) => a.status !== "closed" && a.severity === "critical").length;
  const unassigned = alerts.filter((a) => a.status === "new" && (a.severity === "critical" || a.severity === "high")).length;
  const openIncidents = incidents.filter((i) => i.status !== "closed").length;
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.classList.toggle("reduce-motion", settings.reduceMotion);
    try { localStorage.setItem("aegis.theme", settings.theme); } catch { /* ignore */ }
  }, [settings.theme, settings.reduceMotion]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menu === "notifications" && notifRef.current && !notifRef.current.contains(event.target as Node)) setMenu(null);
      if (menu === "profile" && profileRef.current && !profileRef.current.contains(event.target as Node)) setMenu(null);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menu]);

  useEffect(() => {
    if (!celebrationInitialized.current) {
      celebrationInitialized.current = true;
      for (const notification of notifications) seenNotifications.current.add(notification.id);
      return;
    }
    const newNotifications = notifications.filter((notification) => !seenNotifications.current.has(notification.id));
    for (const notification of notifications) seenNotifications.current.add(notification.id);
    const win = newNotifications.find(
      (notification) =>
        (notification.kind === "academy" && /^Day \d+ complete$/.test(notification.title)) ||
        (notification.kind === "incident" && /^Incident closed$/.test(notification.title)),
    );
    if (!win) return;
    setCelebrate(true);
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    celebrateTimer.current = setTimeout(() => setCelebrate(false), 2400);
  }, [notifications]);

  useEffect(() => () => {
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMenu(null);
  }, [pathname]);

  // Keyboard shortcuts
  useEffect(() => {
    let gPressed = 0;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (typing) return;
      if (event.key === "/") {
        event.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (event.key.toLowerCase() === "g") {
        gPressed = Date.now();
        return;
      }
      if (Date.now() - gPressed < 900) {
        const map: Record<string, string> = {
          d: "/dashboard", a: "/alerts", i: "/incidents", e: "/endpoints",
          h: "/hunt", t: "/academy", p: "/playbooks", r: "/reports",
          s: "/settings", l: "/logs", n: "/network", v: "/vulnerabilities",
          m: "/email", f: "/identity", o: "/response", c: "/intel",
        };
        const href = map[event.key.toLowerCase()];
        if (href) {
          event.preventDefault();
          router.push(href);
          gPressed = 0;
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

  const navBadge = (badge?: NavItem["badge"]) => {
    if (badge === "alerts" && unassigned > 0) return <span className="nav-badge">{unassigned}</span>;
    if (badge === "incidents" && openIncidents > 0) return <span className="nav-badge amber">{openIncidents}</span>;
    if (badge === "academy") return <span className="nav-badge accent">D{academy.currentDay}</span>;
    return null;
  };

  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""} ${settings.density === "compact" ? "density-compact" : ""}`}>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <Link href="/dashboard" className="brand-mark" aria-label="Aegis SOC home">
            <AegisMark size={21} />
          </Link>
          <div className="brand-text">
            <div className="brand-name">AEGIS SOC</div>
            <div className="brand-sub">Security Operations</div>
          </div>
          <button className="collapse-btn" onClick={toggleSidebar} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>
            <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={13} />
          </button>
        </div>

        <nav className="nav" data-guide="nav">
          {NAV.map((group, groupIndex) => (
            <div className="nav-group" key={`${group.label}-${groupIndex}`} data-guide={`nav-${group.label.toLowerCase()}`}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => (
                <Link key={item.href} href={item.href} className={`nav-link ${isActive(pathname, item.href) ? "active" : ""}`} title={item.label}>
                  <Icon name={item.icon} size={15} className="icon" />
                  <span className="nav-label">{item.label}</span>
                  {navBadge(item.badge)}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <span className="sim-dot" />
          <div className="sidebar-foot-text">
            <b>SIMULATION</b> · Northwind Logistics<br />
            150 endpoints · {critical} critical open
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar" data-guide="topbar">
          <div className="topbar-left">
            <button className="icon-btn mobile-menu" onClick={() => { setGuideOpen(false); setMobileOpen(true); }} aria-label="Open navigation">
              <Icon name="menu" size={18} />
            </button>
            <div className="topbar-context" aria-hidden="true">
              <span>NWL</span><span className="ctx-sep">/</span><span>SOC</span><span className="ctx-sep">/</span><b>{currentNav?.label ?? "Console"}</b>
            </div>
            <button className="global-search" data-guide="topbar-search" onClick={() => setCommandOpen(true)} aria-label="Open command palette">
              <Icon name="search" size={13} />
              <span>Search hosts, alerts, incidents…</span>
              <span className="kbd">⌘K</span>
            </button>
          </div>

          <div className="topbar-right">
            <ClockControls />

            <button
              type="button"
              className={`guide-launcher ${guideOpen ? "active" : ""}`}
              data-guide="guide-launcher"
              aria-expanded={guideOpen}
              aria-label="Open guided demo"
              onClick={() => setGuideOpen((open) => !open)}
            >
              <Icon name="help" size={14} />
              <span>{profile?.role === "Demo Analyst" ? "Guided demo" : "Guide"}</span>
            </button>

            <div ref={notifRef} style={{ position: "relative" }}>
              <button className={`icon-btn ${unread > 0 ? "has-dot" : ""}`} data-guide="notifications" aria-label="Notifications" onClick={() => setMenu(menu === "notifications" ? null : "notifications")}>
                <Icon name="bell" size={16} />
              </button>
              {menu === "notifications" ? (
                <div className="menu">
                  <div className="menu-head">
                    <span>Notifications</span>
                    <button className="btn ghost xs" onClick={markAllNotificationsRead}>Mark all read</button>
                  </div>
                  <div className="menu-list">
                    {notifications.length === 0 ? (
                      <div className="menu-empty">No notifications. The queue is quiet.</div>
                    ) : (
                      notifications.slice(0, 12).map((notification) => (
                        <button
                          key={notification.id}
                          className={`menu-item ${notification.read ? "" : "unread"}`}
                          onClick={() => {
                            markNotificationRead(notification.id);
                            setMenu(null);
                            if (notification.href) router.push(notification.href);
                          }}
                        >
                          <Icon name={notification.kind === "alert" ? "alert" : notification.kind === "incident" ? "siren" : notification.kind === "academy" ? "book" : "activity"} size={13} style={{ marginTop: 1, color: "var(--accent)" }} />
                          <span className="grow">
                            <span style={{ display: "block", color: "var(--text)", fontWeight: 550 }}>{notification.title}</span>
                            <span style={{ display: "block", color: "var(--faint)", fontSize: 9, marginTop: 2 }}>{notification.message}</span>
                          </span>
                          <span className="mono" style={{ fontSize: 7.5, color: "var(--faint)", whiteSpace: "nowrap" }}>{formatDateTime(notification.timestamp)}</span>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="menu-foot">
                    <span>{unread} unread</span>
                    <Link href="/settings" onClick={() => setMenu(null)}>Preferences</Link>
                  </div>
                </div>
              ) : null}
            </div>

            <IconBtn data-guide="theme" label={settings.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} icon={settings.theme === "dark" ? "sun" : "moon"} onClick={toggleTheme} />

            <div ref={profileRef} style={{ position: "relative" }}>
              <button className="profile-btn" data-guide="profile" onClick={() => setMenu(menu === "profile" ? null : "profile")} aria-label="Analyst menu">
                <span className="avatar">{profile?.initials ?? "AM"}</span>
                <span className="profile-meta">
                  <span className="profile-name">{profile?.name ?? "Analyst"}</span>
                  <span className="profile-role">{profile?.role ?? "Tier 2 Analyst"}</span>
                </span>
                <Icon name="chevron-down" size={11} style={{ color: "var(--faint)" }} />
              </button>
              {menu === "profile" ? (
                <div className="menu profile-menu">
                  <div className="profile-menu-head">
                    <span className="avatar">{profile?.initials ?? "AM"}</span>
                    <div>
                      <div className="strong" style={{ fontSize: 12 }}>{profile?.name}</div>
                      <div className="mono tiny faint">{profile?.email}</div>
                      <div className="mono tiny" style={{ color: "var(--accent)", marginTop: 2 }}>{profile?.team}</div>
                    </div>
                  </div>
                  <Link href="/settings" className="menu-link" onClick={() => setMenu(null)}><Icon name="settings" size={13} />Settings</Link>
                  <Link href="/academy" className="menu-link" onClick={() => setMenu(null)}><Icon name="book" size={13} />SOC Academy</Link>
                  <Link href="/reports" className="menu-link" onClick={() => setMenu(null)}><Icon name="chart" size={13} />Shift reports</Link>
                  <button className="menu-link" onClick={() => { setMenu(null); setGuideOpen(true); }}><Icon name="help" size={13} />Guided demo</button>
                  <div className="divider" style={{ margin: "3px 0" }} />
                  <button className="menu-link" onClick={() => { switchAnalyst(); router.replace("/login"); }}><Icon name="users" size={13} />Switch analyst</button>
                  <button className="menu-link danger" onClick={() => { logout(); router.replace("/login"); }}><Icon name="arrow-right" size={13} />Sign out</button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <MissionDock />

        <div className="page" key={pathname}>{children}</div>

        <AppStatusBar />
      </main>

      {mobileOpen ? (
        <div className="mobile-sheet" onClick={() => setMobileOpen(false)}>
          <div className="mobile-sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="brand" style={{ borderBottom: "1px solid var(--line)", paddingLeft: 6 }}>
              <span className="brand-mark"><AegisMark size={20} /></span>
              <div className="brand-text"><div className="brand-name">AEGIS SOC</div><div className="brand-sub">Security Operations</div></div>
            </div>
            <button
              type="button"
              className="nav-link"
              onClick={() => { setMobileOpen(false); setGuideOpen(true); }}
            >
              <Icon name="help" size={15} />
              <span className="nav-label">Guided demo</span>
              <span className="nav-badge accent">TOUR</span>
            </button>
            {NAV.map((group, groupIndex) => (
              <div className="nav-group" key={`m-${group.label}-${groupIndex}`}>
                <div className="nav-group-label">{group.label}</div>
                {group.items.map((item) => (
                  <Link key={`m-${item.href}`} href={item.href} className={`nav-link ${isActive(pathname, item.href) ? "active" : ""}`} onClick={() => setMobileOpen(false)}>
                    <Icon name={item.icon} size={15} />
                    <span className="nav-label">{item.label}</span>
                    {navBadge(item.badge)}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {commandOpen ? <CommandPalette onClose={() => setCommandOpen(false)} onGuide={openGuide} /> : null}
      <GuidedDemo open={guideOpen} onOpen={() => setGuideOpen(true)} onClose={() => setGuideOpen(false)} />
      <Celebration show={celebrate} />
    </div>
  );
}

function AppStatusBar() {
  const clock = useSoc((s) => s.clock);
  return (
    <footer className="app-statusbar no-print" aria-label="Session status">
      <span className="sb-item"><span className="sb-led" /><span className="sb-strong">SIMULATION</span></span>
      <span className="sb-item sb-hide-mobile">NORTHWIND LOGISTICS · WATCH A</span>
      <span className="sb-spacer" />
      <span className="sb-item sb-hide-mobile">LOCAL-FIRST STORE</span>
      <span className="sb-item">SIM {clockFromMinutes(clock.minute)} · DAY {String(clock.day).padStart(2, "0")}</span>
      <span className="sb-item sb-hint">⌘K COMMAND</span>
      <span className="sb-item sb-hide-mobile">v1.0.0</span>
    </footer>
  );
}

function ClockControls() {
  const clock = useSoc((s) => s.clock);
  return (
    <div className="clock-block" data-guide="clock" title="Simulation clock · new shift data at 10m, 30m, then every 45m">
      <button
        className="icon-btn"
        style={{ width: 22, height: 22, border: 0 }}
        aria-label={clock.running ? "Pause simulation clock" : "Start shift"}
        onClick={() => (clock.running ? pauseShift() : startShift())}
      >
        <Icon name={clock.running ? "pause" : "play"} size={12} />
      </button>
      <div>
        <div className="clock-time">{clockFromMinutes(clock.minute)}</div>
        <div className="clock-day">Day {clock.day} · {clock.running ? "live" : "paused"}</div>
      </div>
      <div className="speed-group">
        {[1, 4, 16].map((speed) => (
          <button
            key={speed}
            className={`speed-btn ${clock.speed === speed ? "active" : ""}`}
            onClick={() => setClockSpeed(speed as 1 | 4 | 16)}
            title={`${speed}× simulation speed`}
          >
            {speed}×
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command palette                                                           */
/* -------------------------------------------------------------------------- */

interface CommandEntry {
  id: string;
  label: string;
  sub?: string;
  icon: IconName;
  group: string;
  href?: string;
  run?: () => void;
}

function CommandPalette({ onClose, onGuide }: { onClose: () => void; onGuide: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const alerts = useSoc((s) => s.alerts);
  const endpoints = useSoc((s) => s.endpoints);
  const incidents = useSoc((s) => s.incidents);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navEntries: CommandEntry[] = NAV.flatMap((g) =>
      g.items.map((item) => ({ id: `nav-${item.href}`, label: item.label, sub: item.href, icon: item.icon, group: "Navigate", href: item.href })),
    );
    const guideEntry: CommandEntry = { id: "guide", label: "Guided demo", sub: "Learn this screen or take the guided path", icon: "help" as IconName, group: "Learn", run: onGuide };
    const filteredNav = navEntries.filter((e) => !q || e.label.toLowerCase().includes(q));
    if (!q) {
      return [
        guideEntry,
        ...filteredNav,
        { id: "hint", label: "Search for a host, alert, incident, or page", sub: "Type to search 150 endpoints and 320+ alerts", icon: "search" as IconName, group: "Tip" },
      ];
    }
    const guideEntries = `${guideEntry.label} ${guideEntry.sub}`.toLowerCase().includes(q) ? [guideEntry] : [];
    const hostEntries: CommandEntry[] = endpoints
      .filter((e) => e.hostname.toLowerCase().includes(q) || e.id.toLowerCase().includes(q) || e.ip.includes(q))
      .slice(0, 5)
      .map((e) => ({ id: `host-${e.id}`, label: e.hostname, sub: `${e.id} · ${e.os} · risk ${e.riskScore}`, icon: "monitor" as IconName, group: "Endpoints", href: `/endpoints/${e.id}` }));
    const alertEntries: CommandEntry[] = alerts
      .filter((a) => a.title.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || (a.endpointHostname ?? "").toLowerCase().includes(q))
      .filter((a) => a.status !== "closed")
      .slice(0, 5)
      .map((a) => ({
        id: `alert-${a.id}`, label: a.title, sub: `${a.id} · ${a.severity.toUpperCase()} · ${a.endpointHostname ?? "identity"}`, icon: "alert" as IconName, group: "Alerts",
        run: () => { inspectEntity("alert", a.id); router.push(`/alerts?open=${a.id}`); },
      }));
    const incidentEntries: CommandEntry[] = incidents
      .filter((i) => i.title.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))
      .slice(0, 4)
      .map((i) => ({ id: `inc-${i.id}`, label: i.title, sub: `${i.id} · ${i.severity.toUpperCase()} · ${i.status}`, icon: "siren" as IconName, group: "Incidents", href: `/incidents/${i.id}` }));
    return [...guideEntries, ...filteredNav, ...hostEntries, ...alertEntries, ...incidentEntries];
  }, [query, endpoints, alerts, incidents, router, onGuide]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setCursor((c) => Math.min(entries.length - 1, c + 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setCursor((c) => Math.max(0, c - 1));
      }
      if (event.key === "Enter") {
        event.preventDefault();
        const entry = entries[cursor];
        if (!entry) return;
        if (entry.run) entry.run();
        else if (entry.href) router.push(entry.href);
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [entries, cursor, onClose, router]);

  const groups = Array.from(new Set(entries.map((e) => e.group)));

  return (
    <div className="command-overlay" onClick={onClose}>
      <div className="command" onClick={(e) => e.stopPropagation()}>
        <div className="command-input">
          <Icon name="command" size={16} style={{ color: "var(--accent)" }} />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Aegis — pages, hosts, alerts, incidents…" />
          <span className="kbd">ESC</span>
        </div>
        <div className="command-list">
          {groups.map((group) => {
            const groupEntries = entries.filter((e) => e.group === group);
            if (groupEntries.length === 0) return null;
            return (
              <div key={group}>
                <div className="command-group-label">{group}</div>
                {groupEntries.map((entry) => {
                  const index = entries.indexOf(entry);
                  return (
                    <button
                      key={entry.id}
                      className={`command-item ${index === cursor ? "active" : ""}`}
                      onMouseEnter={() => setCursor(index)}
                      onClick={() => {
                        if (entry.run) entry.run();
                        else if (entry.href) router.push(entry.href);
                        onClose();
                      }}
                    >
                      <Icon name={entry.icon} size={14} />
                      <span className="grow truncate">{entry.label}</span>
                      {entry.sub ? <span className="meta truncate" style={{ maxWidth: 220 }}>{entry.sub}</span> : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
          {entries.length === 0 ? <div className="menu-empty">No results. Try a hostname, alert ID, or technique.</div> : null}
        </div>
        <div className="command-foot">
          <span>↑↓ NAVIGATE</span>
          <span>↵ OPEN</span>
          <span>ESC CLOSE</span>
          <span style={{ marginLeft: "auto" }}>AEGIS SOC</span>
        </div>
      </div>
    </div>
  );
}
