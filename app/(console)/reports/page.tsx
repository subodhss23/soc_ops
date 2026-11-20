"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  EmptyState,
  InfoBox,
  Kpi,
  PageHeader,
  Panel,
  ProgressBar,
  SeverityChip,
  SimTime,
  SlaChip,
  StatusChip,
} from "@/components/ui";
import { AttackCoverage } from "@/components/attack";
import { Donut, RadialScore, StackedBars } from "@/components/charts";
import { Icon } from "@/components/icons";
import {
  computeReadiness,
  containmentPrecision,
  coveragePercent,
  dayProgress,
  dispositionAccuracy,
  rankForReadiness,
} from "@/lib/scoring";
import { ACADEMY_DAYS } from "@/lib/curriculum";
import { recordReportExport, useSoc, useSimNow } from "@/lib/store";
import { formatDateTime, slaLabel } from "@/lib/format";

export default function ReportsPage() {
  const profile = useSoc((s) => s.profile);
  const alerts = useSoc((s) => s.alerts);
  const incidents = useSoc((s) => s.incidents);
  const actions = useSoc((s) => s.responseActions);
  const progress = useSoc((s) => s.progress);
  const academy = useSoc((s) => s.academy);
  const endpoints = useSoc((s) => s.endpoints);
  const detections = useSoc((s) => s.detections);
  const auditLog = useSoc((s) => s.auditLog);
  const now = useSimNow();
  const readiness = computeReadiness(progress);
  const decisions = progress.correctDispositions + progress.wrongDispositions;
  const containments = progress.contained + progress.wrongContainments;
  const accuracy = Math.round(dispositionAccuracy(progress) * 100);
  const containment = Math.round(containmentPrecision(progress) * 100);
  const day = ACADEMY_DAYS.find((d) => d.day === academy.currentDay) ?? ACADEMY_DAYS[0];
  const dp = dayProgress(day.day, progress);

  const openIncidents = incidents.filter((i) => i.status !== "closed").sort((a, b) => a.slaDue.localeCompare(b.slaDue));
  const criticalAlerts = alerts.filter((a) => a.status !== "closed" && a.severity === "critical").sort((a, b) => a.slaDue.localeCompare(b.slaDue));
  const closedIncidents = incidents.filter((i) => i.status === "closed").sort((a, b) => (b.closedAt ?? "").localeCompare(a.closedAt ?? ""));
  const latestActions = actions.slice(0, 8);
  const dispositionMix = [
    { label: "Malicious", value: alerts.filter((a) => a.disposition === "malicious").length, color: "#c0523b" },
    { label: "Suspicious", value: alerts.filter((a) => a.disposition === "suspicious").length, color: "#d79a3b" },
    { label: "Benign", value: alerts.filter((a) => a.disposition === "benign").length, color: "#7e9d83" },
    { label: "Policy", value: alerts.filter((a) => a.disposition === "policy-violation").length, color: "#b0816f" },
  ].filter((segment) => segment.value > 0);

  const volume = useMemo(() => {
    const end = new Date(now).getTime();
    const start = end - 14 * 86400000;
    const bucketMs = (end - start) / 14;
    const labels: string[] = [];
    const buckets = Array.from({ length: 14 }, (_, index) => {
      const d = new Date(start + index * bucketMs);
      labels.push(`${d.getUTCMonth() + 1}/${d.getUTCDate()}`);
      return [0, 0, 0];
    });
    for (const alert of alerts) {
      const t = new Date(alert.timestamp).getTime();
      if (t < start || t > end) continue;
      const index = Math.min(13, Math.max(0, Math.floor((t - start) / bucketMs)));
      if (alert.severity === "critical") buckets[index][0] += 1;
      else if (alert.severity === "high") buckets[index][1] += 1;
      else buckets[index][2] += 1;
    }
    return buckets.map((values, index) => ({ label: labels[index], values }));
  }, [alerts, now]);

  const coverageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const rule of detections) for (const technique of rule.mitre) counts[technique] = (counts[technique] ?? 0) + 1;
    return counts;
  }, [detections]);

  const handover = `SHIFT HANDOVER — ${profile?.name ?? "Analyst"} — Day ${academy.currentDay}, ${formatDateTime(now)}
Open queue: ${alerts.filter((a) => a.status !== "closed").length} alerts (${criticalAlerts.length} critical, ${alerts.filter((a) => a.status !== "closed" && slaLabel(a.slaDue, now).state !== "ok").length} at risk).
Active incidents: ${openIncidents.length} (${openIncidents.filter((i) => i.severity === "critical").length} critical). Highest priority: ${openIncidents[0]?.id ?? "none"}.
Containment: ${endpoints.filter((e) => e.status === "isolated").length} hosts isolated. ${actions.filter((a) => a.status === "failed").length} failed actions need review.
Academy: Day ${day.day}, ${dp.met}/${dp.total} objectives. Readiness ${readiness.score}%.
Watchlist: ${[...new Set(criticalAlerts.slice(0, 3).map((a) => a.endpointHostname).filter(Boolean))].join(", ") || "none"}.
Next shift: verify containment, review failed actions, and continue the open objectives.`;

  function copyHandover() {
    navigator.clipboard.writeText(handover);
    recordReportExport("Shift handover");
  }

  return (
    <>
      <PageHeader
        guide="reports-header"
        eyebrow={<><span className="sim-dot" /> Analyze · Reports & handover · Day {academy.currentDay}</>}
        title="Reports"
        sub="A defensible shift is a documented shift. Generate the handover, review detection coverage, and export the after-action record."
        actions={
          <>
            <Btn icon="copy" onClick={copyHandover}>Copy handover</Btn>
            <Btn icon="download" onClick={() => { recordReportExport("Full SOC report"); window.print(); }}>Print / PDF</Btn>
          </>
        }
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Readiness" value={`${readiness.score}%`} sub={rankForReadiness(readiness.score)} tone={readiness.score > 70 ? "good" : "warn"} icon="gauge" />
        <Kpi label="Disposition accuracy" value={decisions ? `${accuracy}%` : "—"} sub={`${progress.correctDispositions} correct · ${progress.wrongDispositions} wrong`} icon="scale" />
        <Kpi label="Containment precision" value={containments ? `${containment}%` : "—"} sub={`${progress.contained} correct · ${progress.wrongContainments} wrong`} icon="shield" />
        <Kpi label="ATT&CK coverage" value={`${coveragePercent(progress.techniques)}%`} sub="Techniques investigated" icon="layers" />
        <Kpi label="Cases closed" value={progress.closedIncidents} sub={`${openIncidents.length} still active`} icon="siren" />
        <Kpi label="Study streak" value={`${progress.streak}d`} sub={`${progress.completedDays.length}/30 days complete`} icon="spark" />
      </div>

      <div className="split">
        <div className="stack">
          <Panel title="Shift handover" sub="Auto-generated from the live workspace" icon="log" guide="reports-handover" actions={<Badge tone="accent">{formatDateTime(now)}</Badge>}>
            <pre className="code-block" style={{ whiteSpace: "pre-wrap", fontSize: 10.5, lineHeight: 1.8 }}>{handover}</pre>
            <div className="row between mt-8">
              <span className="tiny faint">Copy this into the SOC channel or attach to the shift ticket.</span>
              <Btn size="sm" variant="subtle" icon="copy" onClick={copyHandover}>Copy</Btn>
            </div>
          </Panel>

          <Panel title="Open incident review" sub="What needs attention next shift" icon="siren" flush>
            <div className="table-wrap flush">
              <table className="data compact">
                <thead><tr><th>Incident</th><th>Severity</th><th>Owner</th><th>SLA</th><th>Status</th></tr></thead>
                <tbody>
                  {openIncidents.slice(0, 5).map((incident) => (
                    <tr key={incident.id} className="clickable">
                      <td><Link href={`/incidents/${incident.id}`} className="table-title" style={{ color: "var(--text-strong)" }}>{incident.title}</Link><div className="table-sub">{incident.id} · {incident.alertIds.length} alerts</div></td>
                      <td><SeverityChip severity={incident.severity} /></td>
                      <td className="mono-cell">{incident.assignee}</td>
                      <td><SlaChip due={incident.slaDue} /></td>
                      <td><StatusChip status={incident.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {openIncidents.length === 0 ? <EmptyState icon="shield-check" title="No active incidents" sub="The enterprise is contained. Use the time for hunting and detection tuning." /> : null}
            </div>
          </Panel>

          <div className="split-equal">
            <Panel title="Alert volume" sub="14-day trend" icon="chart">
              <StackedBars data={volume} colors={["#c0523b", "#d79a3b", "#7fa3a6"]} height={110} />
            </Panel>
            <Panel title="Disposition mix" sub="Closed alerts" icon="scale">
              <Donut segments={dispositionMix.length ? dispositionMix : [{ label: "No closures", value: 1, color: "#5f7886" }]} size={124} center={alerts.filter((a) => a.status === "closed").length} centerSub="closed" />
            </Panel>
          </div>

          <Panel title="Closed incidents / after-action" sub="Root cause and lessons captured" icon="check-circle" flush>
            <div className="table-wrap flush">
              <table className="data compact">
                <thead><tr><th>Incident</th><th>Classification</th><th>Root cause</th><th>Closed</th><th /></tr></thead>
                <tbody>
                  {closedIncidents.slice(0, 6).map((incident) => (
                    <tr key={incident.id}>
                      <td><Link href={`/incidents/${incident.id}`} className="table-title" style={{ color: "var(--text-strong)" }}>{incident.title}</Link><div className="table-sub">{incident.id}</div></td>
                      <td><Badge tone={incident.classification === "malicious" ? "danger" : "ok"}>{incident.classification ?? "—"}</Badge></td>
                      <td className="tiny faint" style={{ maxWidth: 240 }}>{incident.rootCause ?? "—"}</td>
                      <td className="mono-cell">{incident.closedAt ? formatDateTime(incident.closedAt) : "—"}</td>
                      <td><Link href={`/incidents/${incident.id}`} className="btn xs subtle">Open</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {closedIncidents.length === 0 ? <EmptyState icon="check-circle" title="No closed incidents yet" sub="Close a case with a root cause and lessons to build the after-action record." /> : null}
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Readiness" icon="gauge" guide="reports-readiness">
            <div className="row" style={{ gap: 14 }}>
              <RadialScore value={readiness.score} size={88} color={readiness.score > 70 ? "var(--accent-2)" : "var(--accent)"} label={`${readiness.score}`} sub="score" />
              <div className="grow">
                <div className="row between" style={{ fontSize: 10 }}><span className="faint">Objectives</span><span className="mono">{readiness.objectives}%</span></div>
                <div className="row between" style={{ fontSize: 10, marginTop: 4 }}><span className="faint">Accuracy</span><span className="mono">{readiness.accuracy}%</span></div>
                <div className="row between" style={{ fontSize: 10, marginTop: 4 }}><span className="faint">Containment</span><span className="mono">{readiness.containment}%</span></div>
                <div className="row between" style={{ fontSize: 10, marginTop: 4 }}><span className="faint">Coverage</span><span className="mono">{readiness.coverage}%</span></div>
                <div className="row between" style={{ fontSize: 10, marginTop: 4 }}><span className="faint">Consistency</span><span className="mono">{readiness.consistency}%</span></div>
              </div>
            </div>
            <div className="divider" />
            <div className="small faint" style={{ lineHeight: 1.65 }}>A readiness score above 70 is the threshold for a simulated Tier 1 shift. Above 90 indicates Tier 2 investigation depth.</div>
          </Panel>

          <Panel title="Coverage" sub="Detection mapping" icon="shield">
            <AttackCoverage counts={coverageCounts} rows={4} />
          </Panel>



          <Panel title="Audit completeness" icon="log">
            <div className="row between"><span className="small faint">Audit entries</span><span className="mono small">{auditLog.length}</span></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Notes authored</span><span className="mono small">{incidents.reduce((sum, i) => sum + i.notes.filter((n) => n.author === profile?.name).length, 0)}</span></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Dispositions</span><span className="mono small">{progress.correctDispositions + progress.wrongDispositions}</span></div>
            <ProgressBar value={Math.min(100, (auditLog.length / 40) * 100)} thin />
            <div className="small faint mt-8">A complete handover names the owner, the next action, and the time it is due.</div>
            <Btn size="sm" variant="subtle" icon="book" className="block mt-8" onClick={() => window.location.assign("/academy/27")}>Practice executive briefing</Btn>
          </Panel>
        </div>
      </div>
    </>
  );
}
