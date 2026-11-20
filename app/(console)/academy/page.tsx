"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
} from "@/components/ui";
import { AttackCoverage } from "@/components/attack";
import { RadialScore } from "@/components/charts";
import { Icon } from "@/components/icons";
import { ACADEMY_DAYS, WEEK_TITLES, toolsForDay, toolTone } from "@/lib/curriculum";
import { computeReadiness, dayProgress, nextLevel, rankForReadiness, levelFor } from "@/lib/scoring";
import { startShift, useSoc } from "@/lib/store";

export default function AcademyPage() {
  const progress = useSoc((s) => s.progress);
  const academy = useSoc((s) => s.academy);
  const clockRunning = useSoc((s) => s.clock.running);
  const profile = useSoc((s) => s.profile);
  const readiness = computeReadiness(progress);
  const next = nextLevel(progress.xp);
  const currentDay = ACADEMY_DAYS.find((d) => d.day === academy.currentDay) ?? ACADEMY_DAYS[0];
  const currentProgress = dayProgress(currentDay.day, progress);

  const weeks = useMemo(() => [1, 2, 3, 4].map((week) => ({ week, title: WEEK_TITLES[week - 1], days: ACADEMY_DAYS.filter((d) => d.week === week) })), []);

  return (
    <>
      <PageHeader
        guide="academy-header"
        eyebrow={<><span className="sim-dot" /> Learn · 30-day SOC academy · {profile?.role}</>}
        title="SOC Academy"
        sub="Thirty shifts, eight hours each. Start with alert anatomy, move into process forensics and incident command, finish by running the full attack chain. Objectives are verified by real console actions."
        actions={<><LinkBtn href={`/academy/${academy.currentDay}`} variant="primary" icon="play" guide="academy-continue">Continue Day {academy.currentDay}</LinkBtn><LinkBtn href="/reports" variant="subtle" icon="chart">Readiness report</LinkBtn></>}
      />

      <div className="panel accent-line" data-guide="academy-current" style={{ marginBottom: 14, padding: 18 }}>
        <div className="row" style={{ gap: 24, flexWrap: "wrap", alignItems: "center" }}>
          <RadialScore value={readiness.score} size={112} thickness={9} color={readiness.score > 70 ? "var(--accent-2)" : "var(--accent)"} label={`${readiness.score}`} sub="ready" />
          <div className="grow" style={{ minWidth: 260 }}>
            <div className="page-eyebrow" style={{ marginBottom: 3 }}>Readiness score · {rankForReadiness(readiness.score)}</div>
            <div className="row wrap" style={{ gap: 8 }}>
              <h2 style={{ fontSize: 20 }}>{profile?.name}</h2>
              <Badge tone="accent">{levelFor(progress.xp)}</Badge>
              <Badge>{progress.xp.toLocaleString()} XP</Badge>
              <Badge tone="violet">{progress.streak} day streak</Badge>
              <Badge tone="ok">{progress.completedDays.length}/30 days</Badge>
            </div>
            <div className="row" style={{ gap: 16, marginTop: 10, flexWrap: "wrap" }}>
              <div style={{ minWidth: 120 }}><div className="mono tiny faint">ACCURACY</div><span className="mono small">{readiness.accuracy}%</span></div>
              <div style={{ minWidth: 120 }}><div className="mono tiny faint">CONTAINMENT</div><span className="mono small">{readiness.containment}%</span></div>
              <div style={{ minWidth: 120 }}><div className="mono tiny faint">COVERAGE</div><span className="mono small">{readiness.coverage}%</span></div>
              <div style={{ minWidth: 120 }}><div className="mono tiny faint">SHIFTS</div><span className="mono small">{progress.shiftsCompleted}</span></div>
              <div style={{ minWidth: 120 }}><div className="mono tiny faint">ACTIONS</div><span className="mono small">{progress.actionsCount}</span></div>
            </div>
            <div style={{ marginTop: 10, maxWidth: 560 }}>
              <div className="row between" style={{ fontSize: 9, marginBottom: 3 }}><span className="faint">{next ? `Next: ${next.name}` : "Max level"}</span><span className="mono">{next ? `${next.remaining} XP` : "—"}</span></div>
              <ProgressBar value={next ? ((progress.xp - (next.min - next.remaining)) / next.remaining) * 100 : 100} thin />
            </div>
          </div>
          <div style={{ minWidth: 210 }}>
            <div className="mono tiny faint">TODAY'S FOCUS</div>
            <div className="strong" style={{ fontSize: 13, marginTop: 3 }}>Day {currentDay.day} · {currentDay.title}</div>
            <div className="small faint" style={{ marginTop: 3 }}>{currentDay.focus}</div>
            <div className="row between" style={{ marginTop: 8 }}><span className="tiny faint">{currentProgress.met}/{currentProgress.total} objectives</span><span className="mono tiny">{Math.round(currentProgress.ratio * 100)}%</span></div>
            <ProgressBar value={currentProgress.ratio * 100} thin />
            <div className="row" style={{ marginTop: 10 }}>
              <Btn size="sm" variant="subtle" icon="play" data-guide="academy-start" onClick={() => startShift(currentDay.day)}>{clockRunning ? "Shift running" : "Start shift"}</Btn>
              <LinkBtn href={`/academy/${currentDay.day}`} size="sm" variant="subtle" icon="arrow-right">Plan</LinkBtn>
            </div>
          </div>
        </div>
      </div>

      <div className="split">
        <div className="stack" data-guide="academy-roadmap">
          {weeks.map((week) => (
            <div key={week.week}>
              <div className="row between" style={{ marginBottom: 8 }}>
                <div className="section-title" style={{ margin: 0 }}>{week.title}</div>
                <span className="mono tiny faint">{week.days.filter((d) => progress.completedDays.includes(d.day)).length}/{week.days.length} complete</span>
              </div>
              <div className="grid grid-2">
                {week.days.map((day) => {
                  const prog = dayProgress(day.day, progress);
                  const locked = day.day > academy.unlockedThrough;
                  const completed = progress.completedDays.includes(day.day);
                  const active = day.day === academy.currentDay;
                  return (
                    <div key={day.day} className={`panel ${active ? "accent-line" : ""}`} style={{ opacity: locked ? 0.55 : 1, borderColor: active ? "rgba(215,154,59,.28)" : undefined }}>
                      <div style={{ padding: 13 }}>
                        <div className="row between">
                          <div className="row" style={{ gap: 8 }}>
                            <span className="host-icon" style={{ width: 29, height: 29, color: completed ? "var(--ok)" : locked ? "var(--faint)" : "var(--accent)" }}>
                              <Icon name={locked ? "lock" : completed ? "check-circle" : "book"} size={14} />
                            </span>
                            <div>
                              <div className="mono tiny faint">DAY {String(day.day).padStart(2, "0")} · {day.difficulty.toUpperCase()}</div>
                              <Link href={locked ? `/academy` : `/academy/${day.day}`} className="strong" style={{ fontSize: 12, color: locked ? "var(--faint)" : "var(--text-strong)", display: "block" }}>{day.title}</Link>
                            </div>
                          </div>
                          {completed ? <Badge tone="ok">Completed</Badge> : active ? <Badge tone="accent">Active</Badge> : locked ? <Badge>Locked</Badge> : <Badge tone="warn">Available</Badge>}
                        </div>
                        <div className="small faint" style={{ marginTop: 8, minHeight: 32, lineHeight: 1.5 }}>{day.focus}</div>
                        <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>
                          <Badge size="tiny">{day.objectives.length} objectives</Badge>
                          <Badge size="tiny" tone="violet">{day.scenario.split(" ").slice(0, 3).join(" ")}…</Badge>
                          {toolsForDay(day).map((tool) => <Badge key={tool} size="tiny" tone={toolTone(tool)}>{tool}</Badge>)}
                          {progress.dayScores[day.day] ? <Badge size="tiny" tone={progress.dayScores[day.day].score >= day.scoreTarget ? "ok" : "warn"}>{progress.dayScores[day.day].score} score</Badge> : null}
                        </div>
                        <div className="row between" style={{ marginTop: 9, fontSize: 8.5 }}><span className="faint">Objectives</span><span className="mono">{prog.met}/{prog.total}</span></div>
                        <ProgressBar value={prog.ratio * 100} thin />
                        <div className="row between" style={{ marginTop: 9 }}>
                          <span className="mono tiny faint">{day.blocks.length} blocks · 8h</span>
                          {locked ? <span className="mono tiny faint">Finish Day {academy.unlockedThrough}</span> : <LinkBtn href={`/academy/${day.day}`} size="xs" variant="subtle" icon="arrow-right">{completed ? "Review" : active ? "Continue" : "Open"}</LinkBtn>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="stack">
          <Panel title="Skill coverage" sub="Techniques you have investigated" icon="shield">
            <AttackCoverage counts={progress.techniques} rows={4} />
            <div className="divider" />
            <div className="row between"><span className="small faint">Techniques touched</span><span className="mono small">{Object.keys(progress.techniques).length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Objectives complete</span><span className="mono small">{Object.values(progress.objectives).filter(Boolean).length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Dispositions</span><span className="mono small">{progress.correctDispositions} correct · {progress.wrongDispositions} wrong</span></div>
          </Panel>

          <Panel title="Tool progression" sub="Required, not optional" icon="workflow">
            <div className="stack-sm">
              <div className="row between"><span className="small">Week 1 · Foundations</span><Badge tone="accent">EDR</Badge></div>
              <div className="row between"><span className="small">Week 2 · Investigation</span><div className="row" style={{ gap: 4 }}><Badge tone="info">SIEM</Badge><Badge tone="violet">SOAR</Badge></div></div>
              <div className="row between"><span className="small">Week 3 · Response</span><div className="row" style={{ gap: 4 }}><Badge tone="accent">EDR</Badge><Badge tone="violet">SOAR</Badge></div></div>
              <div className="row between"><span className="small">Week 4 · Mastery</span><div className="row" style={{ gap: 4 }}><Badge tone="accent">EDR</Badge><Badge tone="info">SIEM</Badge><Badge tone="violet">SOAR</Badge></div></div>
            </div>
            <div className="divider" />
            <div className="small faint" style={{ lineHeight: 1.65 }}>Week 1 starts in EDR/XDR. Week 2 adds required SIEM hunting and detections plus the first SOAR run. Weeks 3–4 require playbook execution, approvals, and automation documentation. Endpoint-only progress will not complete the later shifts.</div>
          </Panel>

          <Panel title="How the academy works" icon="info">
            <ul className="bullet-list">
              <li>Each day is an 8-hour shift: briefing, guided lab, live queue, documentation.</li>
              <li>Objectives verify against your actual actions, not self-reporting.</li>
              <li>You must end the shift to score it and unlock the next day.</li>
              <li>Weeks 2–4 require SIEM and SOAR work; endpoint-only progress will not complete them.</li>
              <li>Wrong dispositions and unnecessary containment reduce your score.</li>
            </ul>
          </Panel>

          <Panel title="Scoring rubric" icon="scale">
            <div className="stack-sm">
              {[["Objectives", 60], ["Disposition accuracy", 20], ["Containment precision", 10], ["Documentation", 10]].map(([label, value]) => (
                <div key={String(label)}>
                  <div className="row between" style={{ fontSize: 10 }}><span className="faint">{label}</span><span className="mono">{value}%</span></div>
                  <ProgressBar value={Number(value)} thin />
                </div>
              ))}
            </div>
          </Panel>


        </div>
      </div>
    </>
  );
}
