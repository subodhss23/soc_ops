"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  ConfirmDialog,
  EmptyState,
  Kpi,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
  SeverityChip,
  SimTime,
  SlaChip,
  StatusChip,
} from "@/components/ui";
import { Donut, RadialScore, Sparkline, StackedBars } from "@/components/charts";
import { AttackCoverage } from "@/components/attack";
import { AlertDrawer } from "@/components/alert-drawer";
import { Icon } from "@/components/icons";
import { ACADEMY_DAYS } from "@/lib/curriculum";
import { dayProgress, coveragePercent, computeReadiness } from "@/lib/scoring";
import { endShift, startShift, pauseShift, useSoc, useSimNow } from "@/lib/store";
import { clockFromMinutes, formatDateTime, slaLabel } from "@/lib/format";

export default function DashboardPage() {
  const profile = useSoc((s) => s.profile);
  const alerts = useSoc((s) => s.alerts);
  const incidents = useSoc((s) => s.incidents);
  const endpoints = useSoc((s) => s.endpoints);
  const detections = useSoc((s) => s.detections);
  const clockRunning = useSoc((s) => s.clock.running);
  const clockDay = useSoc((s) => s.clock.day);
  const academy = useSoc((s) => s.academy);
  const progress = useSoc((s) => s.progress);
  const notifications = useSoc((s) => s.notifications);
  const now = useSimNow();
  const [drawer, setDrawer] = useState<string | null>(null);
  const [endOpen, setEndOpen] = useState(false);

  const openAlerts = useMemo(() => alerts.filter((a) => a.status !== "closed"), [alerts]);
  const criticalOpen = openAlerts.filter((a) => a.severity === "critical");
  const unassigned = openAlerts.filter((a) => !a.assignee || a.assignee === "Unassigned");
  const slaRisk = openAlerts.filter((a) => slaLabel(a.slaDue, now).state !== "ok");
  const openIncidents = incidents.filter((i) => i.status !== "closed");
  const criticalIncidents = openIncidents.filter((i) => i.severity === "critical");
  const riskyEndpoints = endpoints.filter((e) => e.riskScore >= 75 || e.status === "isolated");
  const isolated = endpoints.filter((e) => e.status === "isolated").length;
  const dayPlan = ACADEMY_DAYS.find((d) => d.day === academy.currentDay) ?? ACADEMY_DAYS[0];
  const dayProg = dayProgress(dayPlan.day, progress);
  const readiness = computeReadiness(progress);
  const nextObjective = dayPlan.objectives.find((objective) => !progress.objectives[objective.id]);
  const coverage = coveragePercent(
    Object.fromEntries(
      Array.from(new Set(detections.flatMap((rule) => rule.mitre))).map((id) => [id, 1]),
    ),
  );

  const mttr = useMemo(() => {
    const closed = incidents.filter((i) => i.status === "closed" && i.closedAt);
    if (closed.length === 0) return 42;
    const total = closed.reduce((sum, i) => sum + Math.max(0, Math.round((new Date(i.closedAt!).getTime() - new Date(i.createdAt).getTime()) / 60000)), 0);
    return Math.round(total / closed.length);
  }, [incidents]);

  const volume = useMemo(() => {
    const end = new Date(now).getTime();
    const start = end - 8 * 60 * 60 * 1000;
    const bucketMs = (end - start) / 16;
    const labels: string[] = [];
    const buckets = Array.from({ length: 16 }, (_, index) => {
      const d = new Date(start + index * bucketMs);
      labels.push(`${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`);
      return [0, 0, 0];
    });
    for (const alert of alerts) {
      const t = new Date(alert.timestamp).getTime();
      if (t < start || t > end) continue;
      const index = Math.min(15, Math.max(0, Math.floor((t - start) / bucketMs)));
      if (alert.severity === "critical") buckets[index][0] += 1;
      else if (alert.severity === "high") buckets[index][1] += 1;
      else buckets[index][2] += 1;
    }
    return buckets.map((values, index) => ({ label: labels[index], values }));
  }, [alerts, now]);

  const severityMix = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const alert of openAlerts) counts[alert.severity as keyof typeof counts] = (counts[alert.severity as keyof typeof counts] ?? 0) + 1;
    return [
      { label: "Critical", value: counts.critical, color: "var(--danger)" },
      { label: "High", value: counts.high, color: "var(--warn)" },
      { label: "Medium", value: counts.medium, color: "var(--info)" },
      { label: "Low", value: counts.low, color: "var(--faint)" },
    ];
  }, [openAlerts]);

  const attention = useMemo(
    () =>
      [...criticalOpen, ...openAlerts.filter((a) => a.severity === "high")]
        .filter((alert, index, list) => list.findIndex((x) => x.id === alert.id) === index)
        .sort((a, b) => a.slaDue.localeCompare(b.slaDue))
        .slice(0, 6),
    [criticalOpen, openAlerts],
  );

  const recent = useMemo(() => [...alerts].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 6), [alerts]);
  const trustedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const rule of detections) {
      for (const technique of rule.mitre) counts[technique] = (counts[technique] ?? 0) + 1;
    }
    return counts;
  }, [detections]);

  const greetingHour = new Date(now).getUTCHours();
  const greeting = greetingHour < 12 ? "Good morning" : greetingHour < 17 ? "Good afternoon" : "Good evening";
  const mttrLabel = mttr > 120 ? `${(mttr / 60).toFixed(1)}h` : `${mttr}m`;

  return (
    <>
      <PageHeader
        guide="dashboard-header"
        eyebrow={<><span className="sim-dot" /> Command Center · Day {clockDay} · {clockRunning ? "shift live" : "shift paused"}</>}
        title={`${greeting}, ${profile?.name.split(" ")[0] ?? "Analyst"}.`}
        sub={
          <>
            Northwind Logistics SOC · {openAlerts.length} open alerts · {openIncidents.length} active incidents ·{" "}
            {slaRisk.length > 0 ? <span className="text-danger">{slaRisk.length} approaching SLA</span> : "queue within SLA"}
          </>
        }
        actions={
          <>
            <Btn data-guide="dashboard-start" variant={clockRunning ? "subtle" : "primary"} icon={clockRunning ? "pause" : "play"} onClick={() => (clockRunning ? pauseShift() : startShift())}>
              {clockRunning ? "Pause shift" : "Start shift"}
            </Btn>
            <Btn variant="subtle" icon="check-circle" onClick={() => setEndOpen(true)}>End shift</Btn>
            <LinkBtn href="/hunt" variant={clockRunning ? "primary" : "subtle"} icon="crosshair">Threat hunt</LinkBtn>
          </>
        }
      />

      <div className="kpi-grid" data-guide="dashboard-kpis" style={{ marginBottom: 14 }}>
        <Kpi label="Open alerts" value={openAlerts.length} sub={<><Icon name="alert" size={9} /> {criticalOpen.length} critical</>} tone={criticalOpen.length > 0 ? "alarm" : ""} icon="alert" spark={<Sparkline data={[8, 11, 9, 14, 12, 18, 16, 21]} />} />
        <Kpi label="Active incidents" value={openIncidents.length} sub={<span className="text-danger">{criticalIncidents.length} critical</span>} tone="warn" icon="siren" spark={<Sparkline data={[2, 3, 3, 5, 4, 6, 5, 7]} color="var(--warn)" />} />
        <Kpi label="Endpoints at risk" value={riskyEndpoints.length} sub={`${isolated} isolated · ${endpoints.length} total`} tone={riskyEndpoints.length > 12 ? "alarm" : ""} icon="monitor" spark={<Sparkline data={[9, 8, 12, 10, 14, 13, 16, 15]} color="var(--info)" />} />
        <Kpi label="SLA at risk" value={slaRisk.length} sub="Breach or under 30m" tone={slaRisk.length > 0 ? "alarm" : "good"} icon="timer" />
        <Kpi label="MTTD proxy" value="6m" sub={<><span className="down">−18%</span> vs 30-day median</>} icon="activity" spark={<Sparkline data={[18, 16, 14, 15, 11, 9, 8, 6]} color="var(--accent-2)" />} />
        <Kpi label="MTTR proxy" value={mttrLabel} sub={<><span className="down">−9%</span> · containment to close</>} icon="gauge" spark={<Sparkline data={[68, 62, 59, 54, 58, 48, 45, mttr]} color="var(--violet)" />} />
      </div>

      <div className="split">
        <div className="stack">
          <Panel
            guide="dashboard-volume"
            title="Alert volume"
            sub="Shift window · last 8 hours"
            icon="chart"
            actions={<div className="chart-legend"><span><span className="legend-dot" style={{ background: "var(--danger)" }} />Critical</span><span><span className="legend-dot" style={{ background: "var(--warn)" }} />High</span><span><span className="legend-dot" style={{ background: "var(--info)" }} />Other</span></div>}
          >
            <div className="row" style={{ alignItems: "flex-end", gap: 20 }}>
              <div style={{ flex: 1 }}>
                <StackedBars data={volume} colors={["var(--danger)", "var(--warn)", "var(--info)"]} height={128} />
              </div>
              <div style={{ width: 130 }}>
                <Donut segments={severityMix} size={116} thickness={10} center={openAlerts.length} centerSub="open" legend={false} />
                <div className="stack-sm" style={{ marginTop: 8 }}>
                  {severityMix.map((segment) => (
                    <div key={segment.label} className="row between" style={{ fontSize: 9 }}>
                      <span className="row" style={{ gap: 5, color: "var(--muted)" }}><span className="legend-dot" style={{ background: segment.color }} />{segment.label}</span>
                      <span className="mono">{segment.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          <Panel
            guide="dashboard-attention"
            title="Needs attention"
            sub="Prioritized by severity and SLA"
            icon="siren"
            actions={<Link href="/alerts" className="btn xs subtle">Open queue <Icon name="arrow-right" size={10} /></Link>}
            flush
          >
            <div className="table-wrap flush">
              <table className="data compact">
                <thead>
                  <tr><th>Severity</th><th>Alert</th><th>Entity</th><th>SLA</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {attention.map((alert) => (
                    <tr key={alert.id} className="clickable" onClick={() => setDrawer(alert.id)}>
                      <td style={{ width: 82 }}><SeverityChip severity={alert.severity} /></td>
                      <td>
                        <div className="table-title truncate" style={{ maxWidth: 330 }} title={alert.title}>{alert.title}</div>
                        <div className="table-sub">{alert.id} · {alert.source.toUpperCase()} · {alert.confidence}% confidence</div>
                      </td>
                      <td className="mono-cell">{alert.endpointHostname ?? alert.userName ?? "—"}</td>
                      <td><SlaChip due={alert.slaDue} /></td>
                      <td><StatusChip status={alert.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {attention.length === 0 ? <EmptyState icon="shield-check" title="No critical or high alerts" sub="Use the quiet time to hunt for beacons or review detection coverage." /> : null}
            </div>
          </Panel>

          <Panel
            guide="dashboard-incidents"
            title="Active incidents"
            sub="Cases requiring an owner"
            icon="workflow"
            actions={<Link href="/incidents" className="btn xs subtle">All incidents <Icon name="arrow-right" size={10} /></Link>}
            flush
          >
            <div className="table-wrap flush">
              <table className="data compact">
                <thead><tr><th>Incident</th><th>Severity</th><th>Owner</th><th>Scope</th><th>SLA</th><th>Status</th></tr></thead>
                <tbody>
                  {openIncidents.slice(0, 5).map((incident) => (
                    <tr key={incident.id} className="clickable">
                      <td>
                        <Link href={`/incidents/${incident.id}`} className="table-title" style={{ display: "block", maxWidth: 310, color: "var(--text-strong)" }}>{incident.title}</Link>
                        <div className="table-sub">{incident.id} · {incident.alertIds.length} alerts · {incident.mitre.length} techniques</div>
                      </td>
                      <td><SeverityChip severity={incident.severity} /></td>
                      <td className="mono-cell">{incident.assignee === "Unassigned" ? <span className="faint">—</span> : incident.assignee.split(" ")[0]}</td>
                      <td className="mono-cell">{incident.endpointIds.length} hosts · {incident.userIds.length} users</td>
                      <td><SlaChip due={incident.slaDue} /></td>
                      <td><StatusChip status={incident.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="split-equal">
            <Panel title="Fleet health" icon="monitor" guide="dashboard-fleet">
              <div className="row between" style={{ marginBottom: 8 }}><span className="small faint">Agent status</span><Badge tone="ok">{Math.round((endpoints.filter((e) => e.status === "online").length / endpoints.length) * 100)}% online</Badge></div>
              <div className="progress"><span style={{ width: `${(endpoints.filter((e) => e.status === "online").length / endpoints.length) * 100}%` }} /></div>
              <div className="stat-strip" style={{ marginTop: 10 }}>
                <div><div className="stat-label">Windows</div><div className="stat-value">{endpoints.filter((e) => e.platform === "windows").length}</div></div>
                <div><div className="stat-label">macOS</div><div className="stat-value">{endpoints.filter((e) => e.platform === "macos").length}</div></div>
                <div><div className="stat-label">Linux</div><div className="stat-value">{endpoints.filter((e) => e.platform === "linux").length}</div></div>
                <div><div className="stat-label">Cloud</div><div className="stat-value">{endpoints.filter((e) => e.platform === "cloud").length}</div></div>
              </div>
              <div className="divider" />
              <div className="stack-sm">
                <div className="row between"><span className="small faint">Isolated hosts</span><span className="mono small text-warn">{isolated}</span></div>
                <div className="row between"><span className="small faint">Agent offline / stale</span><span className="mono small text-danger">{endpoints.filter((e) => e.status === "offline" || e.status === "stale").length}</span></div>
                <div className="row between"><span className="small faint">Crown-jewel assets</span><span className="mono small">{endpoints.filter((e) => e.tags.includes("crown-jewel")).length}</span></div>
                <div className="row between"><span className="small faint">Missing patches</span><span className="mono small">{endpoints.reduce((sum, e) => sum + e.missingPatches, 0)}</span></div>
              </div>
            </Panel>

            <Panel title="Coverage & gaps" icon="shield-check" guide="dashboard-coverage">
              <div className="row between" style={{ marginBottom: 8 }}>
                <span className="small faint">ATT&CK technique coverage</span>
                <span className="score-big" style={{ fontSize: 18 }}>{coverage}%</span>
              </div>
              <AttackCoverage counts={trustedCounts} rows={3} showHeader />
              <div className="divider" />
              <div className="row between">
                <span className="small faint">Enabled detections</span>
                <Badge tone="accent">{detections.filter((r) => r.enabled).length}/{detections.length}</Badge>
              </div>
              <div className="row between" style={{ marginTop: 6 }}>
                <span className="small faint">Noisiest rule</span>
                <span className="mono tiny">{detections.slice().sort((a, b) => b.falsePositiveRate - a.falsePositiveRate)[0]?.id}</span>
              </div>
            </Panel>
          </div>
        </div>

        <div className="stack">
          <Panel accent className="academy-card" guide="dashboard-academy">
            <div className="row" style={{ alignItems: "flex-start", gap: 14 }}>
              <RadialScore value={dayProg.ratio * 100} size={82} color="var(--accent)" label={`${Math.round(dayProg.ratio * 100)}`} sub="day" />
              <div className="grow">
                <div className="page-eyebrow" style={{ marginBottom: 2 }}>SOC Academy · Day {dayPlan.day}</div>
                <div className="strong" style={{ fontSize: 14, letterSpacing: "-0.02em" }}>{dayPlan.title}</div>
                <div className="small faint" style={{ marginTop: 3 }}>{dayPlan.focus}</div>
                <div className="row" style={{ marginTop: 8, gap: 6, flexWrap: "wrap" }}>
                  <Badge tone="accent">{dayPlan.difficulty}</Badge>
                  <Badge>{dayPlan.weekTitle}</Badge>
                  <Badge tone="violet">{dayProg.met}/{dayProg.total} objectives</Badge>
                </div>
              </div>
            </div>
            {nextObjective ? (
              <div style={{ marginTop: 12, padding: "9px 10px", borderRadius: 3, border: "1px solid var(--line-strong)", background: "var(--surface-2)" }}>
                <div className="mono tiny faint" style={{ marginBottom: 3 }}>NEXT OBJECTIVE</div>
                <div className="small">{nextObjective.title}</div>
                <div className="tiny faint" style={{ marginTop: 2 }}>{nextObjective.detail}</div>
              </div>
            ) : (
              <div className="info-box ok" style={{ marginTop: 12 }}>All objectives met. End the shift to score the day.</div>
            )}
            <div className="row" style={{ marginTop: 12 }}>
              {!clockRunning ? <Btn size="sm" variant="subtle" icon="play" onClick={() => startShift(dayPlan.day)}>Start Day {dayPlan.day}</Btn> : <Btn size="sm" icon="pause" onClick={pauseShift}>Pause</Btn>}
              <LinkBtn href={`/academy/${dayPlan.day}`} size="sm" icon="arrow-right">Open shift plan</LinkBtn>
            </div>
            <div className="row between" style={{ marginTop: 12, fontSize: 9 }}>
              <span className="faint">Readiness</span>
              <div className="row" style={{ gap: 6 }}>
                <div style={{ width: 90 }}><ProgressBar value={readiness.score} thin /></div>
                <span className="mono">{readiness.score}%</span>
              </div>
            </div>
          </Panel>

          <Panel title="Live detections" sub="Latest activity · live ingest at 10m, 30m, then every 45m" icon="activity" guide="dashboard-live" actions={<Link href="/logs" className="btn xs ghost">Event lake</Link>}>
            <div className="stack-sm">
              {recent.map((alert) => (
                <button key={alert.id} className="row-top" style={{ background: "transparent", border: 0, padding: "5px 0", textAlign: "left", borderBottom: "1px solid var(--line)" }} onClick={() => setDrawer(alert.id)}>
                  <span className={`status-dot ${alert.severity}`} style={{ marginTop: 5 }} />
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="truncate" style={{ display: "block", fontSize: 10.5, color: "var(--text)", fontWeight: 500 }}>{alert.title}</span>
                    <span className="mono tiny faint">{alert.id} · {alert.endpointHostname ?? alert.userName} · <SimTime iso={alert.timestamp} /></span>
                  </span>
                  <span className={`mono tiny text-${alert.severity === "critical" ? "danger" : alert.severity === "high" ? "warn" : "faint"}`} style={{ textTransform: "uppercase" }}>{alert.severity.slice(0, 4)}</span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Top detections" sub="Highest volume rules" icon="shield" flush>
            <div style={{ padding: "4px 8px" }}>
              {detections.slice().sort((a, b) => b.hits - a.hits).slice(0, 5).map((rule) => (
                <div key={rule.id} className="row between" style={{ padding: "7px 4px", borderBottom: "1px solid var(--line)" }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="truncate" style={{ fontSize: 10.5, color: "var(--text)" }}>{rule.name}</div>
                    <div className="mono tiny faint">{rule.id} · FP {rule.falsePositiveRate}% · {rule.fidelity} fidelity</div>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="mono small">{rule.hits}</span>
                    <span className={`status-dot ${rule.severity}`} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>


        </div>
      </div>

      <AlertDrawer alertId={drawer} onClose={() => setDrawer(null)} onSelectAlert={setDrawer} />

      <ConfirmDialog
        open={endOpen}
        onClose={() => setEndOpen(false)}
        onConfirm={() => { endShift(); setEndOpen(false); }}
        title={`End shift · Day ${dayPlan.day}`}
        confirmLabel="End and score shift"
        tone="primary"
      >
        <div className="stack-sm">
          <div className="row between"><span className="small muted">Objectives met</span><span className="strong">{dayProg.met} / {dayProg.total}</span></div>
          <ProgressBar value={dayProg.ratio * 100} />
          {dayProg.met < dayProg.total ? (
            <div className="info-box warn">You still have {dayProg.total - dayProg.met} objective(s) open. Ending now records a partial shift and keeps Day {dayPlan.day + 1} locked.</div>
          ) : (
            <div className="info-box ok">All objectives met. The day will be scored and the next day unlocked.</div>
          )}
          <div className="small faint">Your shift notes, dispositions, containment actions, and detection work remain in the audit trail.</div>
        </div>
      </ConfirmDialog>
    </>
  );
}
