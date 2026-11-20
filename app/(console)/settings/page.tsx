"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Btn,
  ConfirmDialog,
  InfoBox,
  Kpi,
  PageHeader,
  Panel,
  ProgressBar,
  Toggle,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { useSoc, resetAcademy, resetSimulation, clearNotifications, setTheme, setDensity, setShowHints, setAutoAdvance, setSound, setReduceMotion, switchAnalyst, logout, toast } from "@/lib/store";

const SHORTCUTS = [
  ["⌘K / Ctrl K", "Command palette"],
  ["G then D", "Dashboard"],
  ["G then A", "Alerts"],
  ["G then I", "Incidents"],
  ["G then E", "Endpoints"],
  ["G then H", "Threat hunt"],
  ["G then T", "Academy"],
  ["J / K", "Move in queue"],
  ["Enter", "Open selected"],
  ["T", "Triage selected alert"],
  ["E", "Escalate selected alert"],
  ["Esc", "Close drawer / modal / guide"],
  ["← / →", "Previous / next guide step"],
  ["?", "Command palette / shortcuts"],
];

export default function SettingsPage() {
  const router = useRouter();
  const profile = useSoc((s) => s.profile);
  const settings = useSoc((s) => s.settings);
  const academy = useSoc((s) => s.academy);
  const progress = useSoc((s) => s.progress);
  const clock = useSoc((s) => s.clock);
  const actions = useSoc((s) => s.responseActions);
  const [resetOpen, setResetOpen] = useState(false);
  const [academyOpen, setAcademyOpen] = useState(false);
  const [size, setSize] = useState("—");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("aegis.soc.state.v1");
      setSize(raw ? `${(raw.length / 1024).toFixed(1)} KB` : "not saved yet");
    } catch {
      setSize("unavailable");
    }
  }, [actions.length, progress.actionsCount]);

  const readiness = useMemo(() => Math.round((Object.values(progress.objectives).filter(Boolean).length / 123) * 100), [progress.objectives]);

  return (
    <>
      <PageHeader
        guide="settings-header"
        eyebrow={<><span className="sim-dot" /> Workspace · Settings · local-first</>}
        title="Settings"
        sub="Manage your analyst profile, console appearance, simulation state, and training progress. Everything stays in this browser."
      />

      <div className="split">
        <div className="stack">
          <Panel title="Analyst profile" icon="user">
            <div className="row between">
              <div className="row" style={{ gap: 12 }}>
                <span className="avatar" style={{ width: 48, height: 48, borderRadius: 2, background: "var(--surface-3)" }}>{profile?.initials}</span>
                <div>
                  <div className="strong" style={{ fontSize: 16 }}>{profile?.name}</div>
                  <div className="mono tiny faint">{profile?.email}</div>
                  <div className="row wrap" style={{ gap: 5, marginTop: 4 }}><Badge tone="accent">{profile?.role}</Badge><Badge>{profile?.team}</Badge><Badge tone="violet">{profile?.tier}</Badge></div>
                </div>
              </div>
              <div className="right"><div className="mono tiny faint">STARTED</div><div className="mono small">{profile?.startedAt ? new Date(profile.startedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—"}</div></div>
            </div>
            <div className="row mt-12">
              <Btn size="sm" icon="users" onClick={() => { switchAnalyst(); router.replace("/login"); }}>Switch analyst</Btn>
              <Btn size="sm" variant="subtle" icon="arrow-right" onClick={() => { logout(); router.replace("/login"); }}>Sign out</Btn>
            </div>
          </Panel>

          <Panel title="Appearance" icon="sun" guide="settings-appearance">
            <div className="stack-sm">
              <div className="row between">
                <div><div className="small">Theme</div><div className="tiny faint">Dark ops console or light porcelain</div></div>
                <div className="segmented">
                  <button className={settings.theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>Dark</button>
                  <button className={settings.theme === "light" ? "active" : ""} onClick={() => setTheme("light")}>Light</button>
                </div>
              </div>
              <div className="divider" />
              <div className="row between">
                <div><div className="small">Density</div><div className="tiny faint">Compact fits more rows on screen</div></div>
                <div className="segmented">
                  <button className={settings.density === "comfortable" ? "active" : ""} onClick={() => setDensity("comfortable")}>Comfortable</button>
                  <button className={settings.density === "compact" ? "active" : ""} onClick={() => setDensity("compact")}>Compact</button>
                </div>
              </div>
              <div className="divider" />
              <div className="row between"><div><div className="small">Inline guidance</div><div className="tiny faint">Show hints and recommendations in drawers</div></div><Toggle checked={settings.showHints} onChange={setShowHints} /></div>
              <div className="row between"><div><div className="small">Auto-advance academy</div><div className="tiny faint">Move to the next day after a completed shift</div></div><Toggle checked={settings.autoAdvance} onChange={setAutoAdvance} /></div>
              <div className="row between"><div><div className="small">Reduce motion</div><div className="tiny faint">Minimize animated transitions</div></div><Toggle checked={settings.reduceMotion} onChange={setReduceMotion} /></div>
              <div className="row between"><div><div className="small">Alert sound</div><div className="tiny faint">Reserved for a future release (off by default)</div></div><Toggle checked={settings.sound} onChange={setSound} /></div>
            </div>
          </Panel>

          <Panel title="Simulation" icon="gauge" actions={<Badge tone={clock.running ? "ok" : "warn"}>{clock.running ? "running" : "paused"}</Badge>}>
            <div className="stat-strip">
              <div><div className="stat-label">Current day</div><div className="stat-value">{academy.currentDay}</div></div>
              <div><div className="stat-label">Clock</div><div className="stat-value">{String(Math.floor(clock.minute / 60) + 8).padStart(2, "0")}:{String(clock.minute % 60).padStart(2, "0")}</div></div>
              <div><div className="stat-label">Speed</div><div className="stat-value">{clock.speed}×</div></div>
              <div><div className="stat-label">Unlocked</div><div className="stat-value">{academy.unlockedThrough}</div></div>
            </div>
            <div className="divider" />
            <div className="row between"><div><div className="small">Seed version</div><div className="tiny faint">Deterministic Northwind Logistics dataset</div></div><span className="mono tiny">v1.0 · 150 endpoints</span></div>
            <div className="row between" style={{ marginTop: 7 }}><div><div className="small">State size</div><div className="tiny faint">Alerts, incidents, progress, notes, actions</div></div><span className="mono tiny">{size}</span></div>
            <div className="row between" style={{ marginTop: 7 }}><div><div className="small">Saved schema</div><div className="tiny faint">Versioned localStorage</div></div><span className="mono tiny">aegis.soc.state.v1</span></div>
            <div className="divider" />
            <div className="row wrap">
              <Btn data-guide="settings-reset" size="sm" variant="danger" icon="refresh" onClick={() => setResetOpen(true)}>Reset simulation</Btn>
              <Btn size="sm" variant="subtle" icon="rotate" onClick={() => setAcademyOpen(true)}>Reset academy only</Btn>
              <Btn data-guide="settings-guide-reset" size="sm" variant="subtle" icon="help" onClick={() => {
                try { localStorage.removeItem("aegis.guide.v1"); } catch { /* ignore unavailable storage */ }
                window.dispatchEvent(new Event("aegis:guide-reset"));
                toast("Guided demo reset", "Guided-path progress and the first-run invitation were reset.", "success");
              }}>Reset guide</Btn>
              <Btn size="sm" variant="subtle" icon="check" onClick={() => clearNotifications()}>Clear notifications</Btn>
            </div>
            <InfoBox tone="warn" icon="alert">Resetting the simulation regenerates alerts and clears containment state. Your profile and theme are preserved.</InfoBox>
          </Panel>

          <Panel title="Keyboard shortcuts" icon="command" flush>
            <div className="table-wrap flush">
              <table className="data compact">
                <thead><tr><th>Keys</th><th>Action</th></tr></thead>
                <tbody>
                  {SHORTCUTS.map(([keys, label]) => (
                    <tr key={keys}><td style={{ width: 160 }}><span className="kbd">{keys}</span></td><td className="small">{label}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Training snapshot" icon="book">
            <div className="stack-sm">
              <div className="row between"><span className="small faint">XP</span><span className="mono small">{progress.xp.toLocaleString()}</span></div>
              <div className="row between"><span className="small faint">Level</span><Badge tone="accent">{progress.level}</Badge></div>
              <div className="row between"><span className="small faint">Completed days</span><span className="mono small">{progress.completedDays.length}/30</span></div>
              <div className="row between"><span className="small faint">Disposition accuracy</span><span className="mono small">{progress.correctDispositions + progress.wrongDispositions > 0 ? `${Math.round((progress.correctDispositions / (progress.correctDispositions + progress.wrongDispositions)) * 100)}%` : "—"}</span></div>
              <div className="row between"><span className="small faint">Objectives</span><span className="mono small">{Object.values(progress.objectives).filter(Boolean).length}</span></div>
            </div>
            <div className="divider" />
            <div className="row between" style={{ marginBottom: 4 }}><span className="tiny faint">Training completion</span><span className="mono tiny">{readiness}%</span></div>
            <ProgressBar value={readiness} thin />
            <Btn size="sm" variant="subtle" icon="book" className="block mt-8" onClick={() => router.push("/academy")}>Open academy</Btn>
          </Panel>

          <Panel title="Data & privacy" icon="shield">
            <ul className="bullet-list">
              <li>All data is fictional and generated locally.</li>
              <li>No telemetry, API keys, or external calls are required.</li>
              <li>Analyst notes and actions never leave this browser.</li>
              <li>Clearing site data removes the workspace permanently.</li>
            </ul>
            <div className="divider" />
            <Btn size="sm" variant="subtle" icon="download" onClick={() => {
              const raw = localStorage.getItem("aegis.soc.state.v1");
              if (!raw) return;
              const blob = new Blob([raw], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "aegis-soc-workspace.json";
              anchor.click();
              URL.revokeObjectURL(url);
            }}>Export workspace JSON</Btn>
          </Panel>

          <Panel title="About Aegis SOC" icon="info">
            <div className="row" style={{ gap: 9 }}>
              <span className="brand-mark" style={{ width: 36, height: 36 }}><Icon name="shield-check" size={20} /></span>
              <div><div className="strong" style={{ fontSize: 13 }}>AEGIS SOC v1.0</div><div className="mono tiny faint">Security operations simulator</div></div>
            </div>
            <div className="divider" />
            <div className="small faint" style={{ lineHeight: 1.7 }}>
              Modeled on EDR/XDR/SIEM/SOAR workflows from CrowdStrike Falcon, SentinelOne Singularity, and Palo Alto Cortex XSIAM. Built for deliberate practice, not production use.
            </div>
            <div className="row wrap mt-8"><Badge tone="accent">EDR</Badge><Badge tone="violet">XDR</Badge><Badge tone="warn">SIEM</Badge><Badge tone="ok">SOAR</Badge></div>
          </Panel>
        </div>
      </div>

      <ConfirmDialog open={resetOpen} onClose={() => setResetOpen(false)} onConfirm={() => { resetSimulation(); setResetOpen(false); }} title="Reset the entire simulation?" confirmLabel="Reset and regenerate">
        <div className="stack-sm">
          <p className="small muted">This wipes alerts, incidents, notes, response actions, academy progress, and the clock. The deterministic Northwind enterprise is regenerated with a fresh queue.</p>
          <InfoBox tone="danger" icon="alert">This cannot be undone. Export your workspace first if you want a copy.</InfoBox>
        </div>
      </ConfirmDialog>

      <ConfirmDialog open={academyOpen} onClose={() => setAcademyOpen(false)} onConfirm={() => { resetAcademy(); setAcademyOpen(false); }} title="Reset academy progress?" confirmLabel="Reset Day 1" tone="primary">
        <div className="stack-sm">
          <p className="small muted">Academy XP, objectives, day scores, and unlocked days return to Day 1. Alerts, incidents, and response actions are preserved.</p>
        </div>
      </ConfirmDialog>
    </>
  );
}
