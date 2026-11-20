"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Badge,
  Btn,
  EmptyState,
  Guidance,
  InfoBox,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
  SeverityChip,
  SimTime,
  StatusChip,
} from "@/components/ui";
import { RadialScore } from "@/components/charts";
import { Icon, type IconName } from "@/components/icons";
import { getDay, toolsForDay, toolTone } from "@/lib/curriculum";
import { computeDayScore, dayProgress } from "@/lib/scoring";
import {
  endShift,
  pauseShift,
  recordDebriefView,
  recordManualObjective,
  startShift,
  useSoc,
} from "@/lib/store";
import type { DayScore } from "@/lib/types";
import { clockFromMinutes, formatDateTime } from "@/lib/format";

const BLOCK_ICONS: Record<string, IconName> = { briefing: "book", lab: "terminal", queue: "alert", documentation: "log", review: "check-circle" };

function objectiveHref(key: string): { href: string; label: string } {
  const [prefix, id] = key.split(":");
  const domain = prefix.split(".")[0];
  if (domain === "alert") return { href: id ? `/alerts?open=${id}` : "/alerts", label: "Open alert" };
  if (domain === "endpoint") return { href: `/endpoints/${id}`, label: "Open endpoint" };
  if (domain === "process") return { href: `/processes/${id}`, label: "Open process" };
  if (domain === "incident") return { href: `/incidents/${id}`, label: "Open incident" };
  if (domain === "intel") return { href: "/intel", label: "Open intel" };
  if (domain === "vuln") return { href: "/vulnerabilities", label: "Open exposure" };
  if (domain === "playbook") return { href: id ? `/playbooks/${id}` : "/playbooks", label: "Open playbook" };
  if (domain === "rule" || domain === "detection") return { href: "/detections", label: "Open detections" };
  if (domain === "hunt") return { href: "/hunt", label: "Open hunt" };
  if (domain === "email") return { href: "/email", label: "Open email" };
  if (domain === "identity") return { href: "/identity", label: "Open identity" };
  if (domain === "academy") return { href: "/academy", label: "Open academy" };
  if (domain === "report") return { href: "/reports", label: "Open reports" };
  return { href: "/dashboard", label: "Open console" };
}

export default function AcademyDayPage() {
  const params = useParams<{ day: string }>();
  const dayNumber = Number(params?.day);
  const plan = getDay(dayNumber);
  const progress = useSoc((s) => s.progress);
  const academy = useSoc((s) => s.academy);
  const clock = useSoc((s) => s.clock);
  const alerts = useSoc((s) => s.alerts);
  const endpoints = useSoc((s) => s.endpoints);
  const [result, setResult] = useState<DayScore | null>(null);
  const [reflection, setReflection] = useState("");

  const prog = plan ? dayProgress(dayNumber, progress) : { met: 0, total: 0, ratio: 0 };
  const completed = progress.completedDays.includes(dayNumber);
  const locked = dayNumber > academy.unlockedThrough;
  const score = progress.dayScores[dayNumber];
  const manualObjective = plan?.objectives.find((o) => o.criteria.type === "manual");
  const dayAlerts = useMemo(() => (plan ? alerts.filter((a) => plan.primaryAlertIds.includes(a.id)) : []), [alerts, plan]);
  const dayEndpoints = useMemo(() => (plan ? endpoints.filter((e) => plan.primaryEndpointIds.includes(e.id)) : []), [endpoints, plan]);

  useEffect(() => {
    setResult(null);
  }, [dayNumber]);

  if (!plan) {
    return <EmptyState icon="book" title="Day not found" sub="The academy has 30 days. Choose a day from the curriculum." action={<LinkBtn href="/academy" icon="arrow-left">Back to academy</LinkBtn>} />;
  }

  if (locked) {
    return (
      <>
        <PageHeader eyebrow={<>Academy · Day {dayNumber}</>} title={`Day ${dayNumber} is locked`} sub={`Complete Day ${academy.unlockedThrough} and end the shift to unlock this day.`} actions={<LinkBtn href={`/academy/${academy.unlockedThrough}`} variant="primary" icon="arrow-right">Open Day {academy.unlockedThrough}</LinkBtn>} />
        <Panel><EmptyState icon="lock" title="Sequential progression" sub="The academy builds skills in order. You can review the day plan after unlocking it, or reset progress in Settings if you want to start over." action={<LinkBtn href="/academy" icon="arrow-left">Curriculum map</LinkBtn>} /></Panel>
      </>
    );
  }

  const requiredTools = toolsForDay(plan);

  function finishShift() {
    const value = endShift();
    setResult(value);
  }

  return (
    <>
      <PageHeader
        guide="academy-day-header"
        eyebrow={<><Link href="/academy" style={{ color: "var(--faint)" }}>Academy</Link> · {plan.weekTitle} · Day {dayNumber} of 30</>}
        title={plan.title}
        sub={<>{plan.focus} · {plan.difficulty} · required tools: <b>{requiredTools.join(" / ")}</b> · scenario: {plan.scenario}</>}
        actions={
          <>
            <LinkBtn href={`/academy/${Math.max(1, dayNumber - 1)}`} size="md" variant="subtle" icon="chevron-left">Prev</LinkBtn>
            {clock.running && clock.day === dayNumber ? (
              <Btn icon="pause" onClick={pauseShift}>Pause shift</Btn>
            ) : (
              <Btn data-guide="academy-start" variant="primary" icon="play" onClick={() => startShift(dayNumber)}>Start Day {dayNumber}</Btn>
            )}
            <Btn data-guide="academy-end" icon="check-circle" onClick={finishShift}>End shift</Btn>
            <LinkBtn href={`/academy/${Math.min(30, dayNumber + 1)}`} size="md" variant="subtle" iconRight="chevron-right">Next</LinkBtn>
          </>
        }
      />

      {completed || result ? (
        <div className="panel accent-line" style={{ marginBottom: 12, padding: 16 }}>
          <div className="row between" style={{ flexWrap: "wrap", gap: 12 }}>
            <div className="row" style={{ gap: 14 }}>
              <RadialScore value={(result ?? score)?.score ?? Math.round(prog.ratio * 100)} size={72} color="var(--accent-2)" label={`${(result ?? score)?.score ?? Math.round(prog.ratio * 100)}`} sub="score" />
              <div>
                <div className="page-eyebrow" style={{ color: "var(--ok)" }}><Icon name="check-circle" size={10} /> DAY {dayNumber} {result ? "SCORED" : "COMPLETED"}</div>
                <div className="strong" style={{ fontSize: 15 }}>{(result ?? score)?.objectivesMet ?? prog.met} of {(result ?? score)?.totalObjectives ?? prog.total} objectives met</div>
                <div className="small faint">{(result ?? score)?.accuracy ?? 0}% disposition accuracy · {(result ?? score)?.containmentPrecision ?? 0}% containment precision · target {plan.scoreTarget}</div>
              </div>
            </div>
            <div className="row wrap">
              <Btn size="sm" variant="subtle" icon="log" onClick={() => recordDebriefView()}>Log debrief review</Btn>
              <LinkBtn href="/reports" size="sm" variant="subtle" icon="chart">View report</LinkBtn>
            </div>
          </div>
        </div>
      ) : null}

      <div className="split">
        <div className="stack">
          <Panel title="Shift briefing" icon="book" actions={<Badge tone="accent">{plan.difficulty}</Badge>} guide="academy-briefing">
            <p style={{ fontSize: 12, lineHeight: 1.75, color: "var(--text)" }}>{plan.briefing}</p>
            <div className="divider" />
            <div className="section-title">Key concepts</div>
            <div className="row wrap">{plan.keyConcepts.map((concept) => <Badge key={concept} tone="violet">{concept}</Badge>)}</div>
            <div className="divider" />
            <div className="row between"><span className="small faint">Required tools</span><div className="row wrap" style={{ gap: 4 }}>{requiredTools.map((tool) => <Badge key={tool} tone={toolTone(tool)}>{tool}</Badge>)}</div></div>
            {requiredTools.some((tool) => tool === "SIEM" || tool === "SOAR") ? <div className="info-box warn" style={{ marginTop: 8 }}>This shift requires SIEM or SOAR work. EDR actions alone will not satisfy every objective.</div> : null}
            <div className="row between" style={{ marginTop: 8 }}><span className="small faint">Shift window</span><span className="mono small">{clockFromMinutes(0)} – {clockFromMinutes(480)}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Live clock</span><span className="mono small">{clock.running && clock.day === dayNumber ? `${clockFromMinutes(clock.minute)} · running` : clock.day === dayNumber ? `${clockFromMinutes(clock.minute)} · paused` : "not started"}</span></div>
          </Panel>

          <Panel title="Objectives" sub={`${prog.met}/${prog.total} verified from console actions`} icon="target" guide="academy-objectives" actions={<span className="mono small">{Math.round(prog.ratio * 100)}%</span>}>
            <ProgressBar value={prog.ratio * 100} />
            <div className="stack-sm mt-12">
              {plan.objectives.map((objective, index) => {
                const done = Boolean(progress.objectives[objective.id]);
                const link = objective.criteria.type === "action" ? objectiveHref(objective.criteria.key) : null;
                return (
                  <div key={objective.id} className={`objective-row ${done ? "done" : ""}`}>
                    <div className="row between" style={{ alignItems: "flex-start" }}>
                      <div className="row-top" style={{ gap: 8 }}>
                        <span className="mono tiny faint" style={{ marginTop: 2 }}>{String(index + 1).padStart(2, "0")}</span>
                        <div>
                          <div className="row" style={{ gap: 6 }}>
                            <Icon name={done ? "check-circle" : "clock"} size={13} style={{ color: done ? "var(--ok)" : "var(--faint)" }} />
                            <span className="small strong" style={{ textDecoration: done ? "none" : "none" }}>{objective.title}</span>
                            <Badge size="tiny" tone={done ? "ok" : ""}>{done ? "COMPLETE" : `${objective.xp} XP`}</Badge>
                          </div>
                          <div className="tiny faint" style={{ marginTop: 3, lineHeight: 1.5 }}>{objective.detail}</div>
                          {objective.hint ? <div className="tiny" style={{ marginTop: 3, color: "var(--accent)", opacity: 0.8 }}>Hint: {objective.hint}</div> : null}
                        </div>
                      </div>
                      <div className="row" style={{ gap: 5 }}>
                        {objective.criteria.type === "manual" && !done ? <Btn size="xs" variant="subtle" icon="check" onClick={() => recordManualObjective(dayNumber, objective.id)}>Mark done</Btn> : null}
                        {link ? <LinkBtn href={link.href} size="xs" variant="subtle" icon="arrow-right">{link.label}</LinkBtn> : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {prog.met === prog.total ? <InfoBox tone="ok" icon="check-circle">All objectives are verified. End the shift to score the day and unlock Day {Math.min(30, dayNumber + 1)}.</InfoBox> : <Guidance>Objectives complete automatically as you work. Ending early records a partial shift and keeps the next day locked.</Guidance>}
          </Panel>

          <Panel title="Shift plan" sub="Eight hours, structured" icon="clock" flush>
            <div style={{ padding: "14px 18px" }}>
              <div className="timeline">
                {plan.blocks.map((block) => (
                  <div key={block.time} className="timeline-item">
                    <span className={`timeline-dot ${block.kind === "lab" ? "medium" : block.kind === "queue" ? "high" : "low"}`} />
                    <div className="row between">
                      <span className="mono tiny faint">{block.time}</span>
                      <Badge size="tiny">{block.kind}</Badge>
                    </div>
                    <div className="timeline-title"><Icon name={BLOCK_ICONS[block.kind] ?? "clock"} size={11} style={{ marginRight: 5, verticalAlign: "-1px", color: "var(--accent)" }} />{block.title}</div>
                    <div className="timeline-detail">{block.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Debrief questions" icon="log" guide="academy-debrief">
            <ul className="bullet-list">
              {plan.debriefQuestions.map((question) => <li key={question}>{question}</li>)}
            </ul>
            <div className="divider" />
            <div className="field">
              <label>Shift reflection</label>
              <textarea className="textarea" value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="What did you learn? What would you do differently? This stays local to the simulation." />
            </div>
            <Btn size="sm" variant="subtle" icon="check" disabled={!reflection.trim() || !manualObjective} onClick={() => manualObjective && recordManualObjective(dayNumber, manualObjective.id)}>Save reflection{manualObjective ? "" : " (optional)"}</Btn>
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Today's evidence" icon="crosshair">
            <div className="section-title">Alerts</div>
            {dayAlerts.length === 0 ? <div className="small faint">No specific alerts for this day.</div> : (
              <div className="stack-sm">
                {dayAlerts.map((alert) => (
                  <Link key={alert.id} href={`/alerts?open=${alert.id}`} className="row between" style={{ padding: "7px 8px", border: "1px solid var(--line)", borderRadius: 7, color: "inherit" }}>
                    <span className="row" style={{ gap: 6, minWidth: 0 }}><SeverityChip severity={alert.severity} small /><span className="truncate small">{alert.title}</span></span>
                    <StatusChip status={alert.status} />
                  </Link>
                ))}
              </div>
            )}
            <div className="section-title" style={{ marginTop: 12 }}>Endpoints</div>
            {dayEndpoints.length === 0 ? <div className="small faint">No specific endpoints for this day.</div> : (
              <div className="stack-sm">
                {dayEndpoints.map((endpoint) => (
                  <Link key={endpoint.id} href={`/endpoints/${endpoint.id}`} className="row between" style={{ padding: "7px 8px", border: "1px solid var(--line)", borderRadius: 7, color: "inherit" }}>
                    <span className="mono tiny">{endpoint.hostname}</span>
                    <Badge tone={endpoint.riskScore > 75 ? "danger" : "warn"}>risk {endpoint.riskScore}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Day score" icon="gauge">
            <div className="row" style={{ gap: 14 }}>
              <RadialScore value={prog.ratio * 100} size={80} color={prog.ratio === 1 ? "var(--accent-2)" : "var(--accent)"} label={`${Math.round(prog.ratio * 100)}`} sub="ready" />
              <div className="grow">
                <div className="row between" style={{ fontSize: 10 }}><span className="faint">Target</span><span className="mono">{plan.scoreTarget}</span></div>
                <div className="row between" style={{ fontSize: 10, marginTop: 5 }}><span className="faint">Last score</span><span className="mono">{score?.score ?? "—"}</span></div>
                <div className="row between" style={{ fontSize: 10, marginTop: 5 }}><span className="faint">XP available</span><span className="mono">{plan.objectives.reduce((sum, o) => sum + o.xp, 0)}</span></div>
              </div>
            </div>
            <div className="divider" />
            <div className="small faint">Score = objectives (60) + disposition accuracy (20) + containment precision (10) + documentation (10).</div>
            <Btn size="sm" variant="subtle" icon="log" className="block mt-8" onClick={() => recordDebriefView()}>Log debrief review</Btn>
            {prog.met === prog.total ? <Btn variant="primary" size="sm" className="block mt-8" icon="check-circle" onClick={finishShift}>End and score shift</Btn> : null}
          </Panel>

          <Panel title="Resources" icon="book" flush>
            <div style={{ padding: 8 }}>
              {plan.resources.map((resource) => (
                <div key={resource.label} className="row-top" style={{ padding: "7px 6px", borderBottom: "1px solid rgba(126,180,200,.06)", gap: 7 }}>
                  <Icon name="link" size={12} style={{ color: "var(--accent)", marginTop: 2 }} />
                  <div><div className="small">{resource.label}</div><div className="tiny faint">{resource.hint}</div></div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Progress" icon="activity">
            <div className="row between"><span className="small faint">Objectives</span><span className="mono small">{prog.met}/{prog.total}</span></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Day status</span><Badge tone={completed ? "ok" : prog.met === prog.total ? "accent" : "warn"}>{completed ? "Completed" : prog.met === prog.total ? "Ready to close" : "In progress"}</Badge></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Unlocked through</span><span className="mono small">Day {academy.unlockedThrough}</span></div>
            <div className="row between" style={{ marginTop: 6 }}><span className="small faint">Learning streak</span><span className="mono small">{progress.streak} days</span></div>
            <div className="divider" />
            <div className="tiny faint">Last updated {formatDateTime(progress.lastActiveAt)}</div>
          </Panel>
        </div>
      </div>
    </>
  );
}
