"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  LinkBtn,
  PageHeader,
  Panel,
  ProgressBar,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { RadialScore } from "@/components/charts";
import { saveDrillResult, useSoc, useSimNow } from "@/lib/store";
import { SKILLS, skillPercent } from "@/lib/learning";
import { DRILL_QUESTIONS, pickDrillQuestions, scoreDrill } from "@/lib/drill";
import { skillGaps } from "@/lib/adaptive";
import type { DrillResult } from "@/lib/types";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function DrillPage() {
  const learning = useSoc((s) => s.learning);
  const now = useSimNow(15);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<DrillResult | null>(null);
  // Freeze the question set for the attempt so the review matches what was answered.
  const [questions, setQuestions] = useState(() => pickDrillQuestions(learning, 5));

  const gaps = useMemo(() => skillGaps(learning).slice(0, 3), [learning]);
  const question = questions[index];
  const answered = question ? answers[question.id] : undefined;
  const isCorrect = Boolean(answered && question && answered === question.correctId);
  const history = learning.drillResults ?? [];
  const previous = history[0];

  function choose(optionId: string) {
    if (!question || answers[question.id]) return;
    setAnswers((current) => ({ ...current, [question.id]: optionId }));
  }

  function advance() {
    if (index >= questions.length - 1) {
      const scored = scoreDrill(answers, questions, now);
      saveDrillResult(scored);
      setResult(scored);
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setIndex((current) => current + 1);
  }

  function restart() {
    setAnswers({});
    setResult(null);
    setIndex(0);
    setQuestions(pickDrillQuestions(learning, 5));
    setStarted(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <>
        <PageHeader
          eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Skill drill · Result</>}
          title={result.score >= 80 ? "Sharp. Keep the streak." : result.score >= 60 ? "Solid, with one gap." : "Good practice. Repeat the misses."}
          sub={`${result.correct} of ${result.total} correct. Drills add evidence; they do not replace the no-hint assessment.`}
          actions={<LinkBtn href="/learn" variant="subtle" icon="arrow-left">Back to path</LinkBtn>}
        />
        <div className="drill-result">
          <section className="panel drill-score-panel">
            <RadialScore value={result.score} size={132} thickness={10} color={result.score >= 60 ? "var(--accent-2)" : "var(--accent)"} label={`${result.score}`} sub="drill" />
            <div className="grow">
              <div className="guide-kicker">Five-minute drill</div>
              <h2>{result.correct}/{result.total} decisions held up</h2>
              <div className="row wrap" style={{ gap: 5 }}>
                <Badge tone={result.score >= 60 ? "ok" : "warn"}>{result.score}%</Badge>
                {result.weakestSkill ? <Badge tone="violet">Focus: {SKILLS[result.weakestSkill]?.label ?? result.weakestSkill}</Badge> : <Badge tone="ok">All correct</Badge>}
                <Badge>{result.questionIds.length} questions</Badge>
              </div>
            </div>
            <div className="drill-score-aside">
              <span className="mono tiny faint">EVIDENCE ADDED</span>
              <div className="row wrap" style={{ gap: 4 }}>
                {Object.entries(result.bySkill).filter(([, value]) => value.correct > 0).map(([skill]) => (
                  <span key={skill} className="chip tiny">{SKILLS[skill]?.label ?? skill} +1</span>
                ))}
                {Object.values(result.bySkill).every((value) => value.correct === 0) ? <span className="small faint">None this round</span> : null}
              </div>
            </div>
          </section>

          <div className="drill-result-grid">
            <Panel title="Answer review" sub="Every question, with the reasoning" icon="list" flush>
              <div className="drill-review">
                {questions.map((item) => {
                  const chosen = result.answers[item.id];
                  const correct = chosen === item.correctId;
                  const chosenOption = item.options.find((option) => option.id === chosen);
                  const correctOption = item.options.find((option) => option.id === item.correctId);
                  return (
                    <div key={item.id} className={`drill-review-row ${correct ? "ok" : "bad"}`}>
                      <span className="drill-review-mark"><Icon name={correct ? "check" : "x"} size={13} /></span>
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="small strong">{item.prompt}</div>
                        <div className="tiny faint" style={{ marginTop: 3 }}>
                          Your answer: {chosenOption?.label ?? "—"}
                          {!correct ? <> · Correct: {correctOption?.label}</> : null}
                        </div>
                        <div className="tiny" style={{ marginTop: 4, color: "var(--muted)" }}>{item.explanation}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <div className="stack">
              <Panel title="Skill coverage" sub="This drill only" icon="gauge">
                <div className="stack-sm">
                  {Object.entries(result.bySkill).map(([skill, value]) => (
                    <div key={skill}>
                      <div className="row between" style={{ marginBottom: 3 }}>
                        <span className="small">{SKILLS[skill]?.label ?? skill}</span>
                        <span className="mono tiny faint">{value.correct}/{value.total}</span>
                      </div>
                      <ProgressBar value={(value.correct / Math.max(1, value.total)) * 100} thin />
                    </div>
                  ))}
                </div>
                <div className="divider" />
                <div className="row wrap" style={{ gap: 6 }}>
                  <Btn size="sm" variant="primary" icon="rotate" onClick={restart}>Drill again</Btn>
                  <LinkBtn href="/learn/assessment" size="sm" variant="subtle" icon="target">Assessment</LinkBtn>
                </div>
              </Panel>

              <Panel title="Drill history" sub={`${history.length} recent drill${history.length === 1 ? "" : "s"}`} icon="clock" flush>
                {history.length === 0 ? (
                  <div className="small faint" style={{ padding: 12 }}>No drills yet.</div>
                ) : (
                  <div className="assessment-history">
                    {history.slice(0, 5).map((item) => (
                      <div key={item.id} className="assessment-history-row">
                        <span className="mono tiny faint">{new Date(item.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                        <span className="grow small">{item.correct}/{item.total} correct</span>
                        <span className="mono small">{item.score}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!started) {
    return (
      <>
        <PageHeader
          eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Skill drill</>}
          title="Five minutes. Five decisions."
          sub="Short practice weighted toward your weakest skills. Unlike the assessment, you get feedback after every answer."
          actions={<LinkBtn href="/learn" variant="subtle" icon="arrow-left">Back to path</LinkBtn>}
        />
        <div className="drill-intro" data-guide="drill-intro">
          <section className="panel drill-hero">
            <div className="drill-hero-grid">
              <div className="drill-hero-main">
                <div className="drill-hero-head">
                  <div className="drill-hero-icon"><Icon name="zap" size={18} /></div>
                  <div className="guide-kicker" style={{ margin: 0 }}>Practice, not a test</div>
                </div>
                <h2>Train the gap, not the comfort zone.</h2>
                <p>Questions are selected from your evidence and your last assessment. Every answer is explained immediately, and correct answers add skill evidence.</p>
                <div className="drill-hero-actions">
                  <Btn variant="primary" icon="play" onClick={() => setStarted(true)}>Start drill</Btn>
                  <LinkBtn href="/learn/assessment" variant="ghost" icon="target">Take the assessment</LinkBtn>
                </div>
              </div>

              <div className="drill-spec-col">
                <div><span>Questions</span><strong>5</strong></div>
                <div><span>Time</span><strong>~5 min</strong></div>
                <div><span>Feedback</span><strong>Instant</strong></div>
                <div><span>Question bank</span><strong>{DRILL_QUESTIONS.length}</strong></div>
              </div>
            </div>
          </section>

          <div className="drill-intro-grid">
            <Panel title="What you will practice" sub="Weighted from evidence and your last assessment" icon="crosshair">
              {gaps.length === 0 ? (
                <div className="small faint">Take the assessment or complete a mission to generate focus areas.</div>
              ) : (
                <div className="drill-focus-list">
                  {gaps.map((gap) => (
                    <div key={gap.skill} className="drill-focus-item">
                      <div className="drill-focus-head">
                        <div style={{ minWidth: 0 }}>
                          <div className="small strong">{SKILLS[gap.skill]?.label ?? gap.skill}</div>
                          <div className="tiny faint" style={{ marginTop: 2 }}>{SKILLS[gap.skill]?.description}</div>
                        </div>
                        <Badge tone={gap.gap > 0.55 ? "warn" : "accent"} size="tiny">
                          {gap.evidence === 0 ? "No evidence" : `${Math.round(gap.gap * 100)}% gap`}
                        </Badge>
                      </div>
                      <ProgressBar value={skillPercent(gap.evidence)} thin />
                    </div>
                  ))}
                </div>
              )}
              <div className="divider" />
              <p className="tiny faint" style={{ margin: 0, lineHeight: 1.6 }}>
                Evidence is capped at three per skill. A drill adds one point for each correct answer.
              </p>
            </Panel>

            <div className="stack">
              {previous ? (
                <Panel title="Last drill" sub={new Date(previous.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} icon="clock">
                  <div className="row" style={{ gap: 14 }}>
                    <RadialScore value={previous.score} size={76} thickness={7} color={previous.score >= 60 ? "var(--accent-2)" : "var(--accent)"} label={`${previous.score}`} sub="score" />
                    <div>
                      <div className="small strong">{previous.correct}/{previous.total} correct</div>
                      <div className="tiny faint" style={{ marginTop: 3 }}>
                        {previous.weakestSkill ? `Weakest: ${SKILLS[previous.weakestSkill]?.label ?? previous.weakestSkill}` : "No weak skill"}
                      </div>
                    </div>
                  </div>
                </Panel>
              ) : null}

              <Panel title="How the session runs" icon="list">
                <ol className="drill-plan">
                  <li><b>Five decisions.</b><span>One scenario at a time, drawn from the drill bank.</span></li>
                  <li><b>Immediate feedback.</b><span>The correct answer, the reason, and why the distractor fails.</span></li>
                  <li><b>Evidence moves.</b><span>A correct answer adds one point to that skill.</span></li>
                  <li><b>Repeat.</b><span>The next set reweights toward what is still weak.</span></li>
                </ol>
              </Panel>
            </div>
          </div>
        </div>
      </>
    );
  }

  const progress = Math.round((Object.keys(answers).length / questions.length) * 100);
  const correctSoFar = questions.filter((item) => answers[item.id] === item.correctId).length;

  return (
    <>
      <PageHeader
        eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Skill drill · {index + 1} of {questions.length}</>}
        title={SKILLS[question.skill]?.label ?? "Skill drill"}
        sub="Choose the decision you can defend. Feedback appears immediately."
        actions={<Btn variant="ghost" icon="close" onClick={() => setStarted(false)}>Exit</Btn>}
      />
      <div className="drill-question-layout">
        <div className="drill-question-main">
          <div className="assessment-progress">
            <div className="row between" style={{ marginBottom: 5 }}>
              <span className="mono tiny faint">DRILL PROGRESS</span>
              <span className="mono tiny faint">{Object.keys(answers).length}/{questions.length}</span>
            </div>
            <ProgressBar value={progress} thin />
          </div>

          <section className="panel assessment-question-card">
          <div className="guide-kicker"><span className="guide-dot" /> {SKILLS[question.skill]?.label ?? question.skill}</div>
          <h2>{question.prompt}</h2>
          <div className="lesson-options">
            {question.options.map((option, optionIndex) => {
              const selected = answered === option.id;
              const revealCorrect = Boolean(answered) && option.id === question.correctId;
              const revealWrong = selected && option.id !== question.correctId;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`lesson-option ${selected ? "selected" : ""} ${revealCorrect ? "correct" : ""} ${revealWrong ? "wrong" : ""}`}
                  onClick={() => choose(option.id)}
                  disabled={Boolean(answered)}
                >
                  <span className="lesson-option-letter">{OPTION_LETTERS[optionIndex] ?? optionIndex + 1}</span>
                  <span className="grow"><span className="lesson-option-label">{option.label}</span></span>
                  {revealCorrect ? <Icon name="check-circle" size={14} /> : null}
                  {revealWrong ? <Icon name="x-circle" size={14} /> : null}
                </button>
              );
            })}
          </div>

          {answered ? (
            <div className={`drill-feedback ${isCorrect ? "ok" : "bad"}`}>
              <div className="row" style={{ gap: 7 }}>
                <Icon name={isCorrect ? "check-circle" : "x-circle"} size={14} />
                <b>{isCorrect ? "Correct" : "Not quite"}</b>
              </div>
              <p>{isCorrect ? question.explanation : question.options.find((option) => option.id === answered)?.feedback ?? question.explanation}</p>
              {!isCorrect ? <p className="tiny faint">{question.explanation}</p> : null}
            </div>
          ) : null}

            <div className="row between assessment-question-foot">
              <span className="tiny faint">Drill answers add evidence. They do not change your assessment score.</span>
              <Btn variant="primary" icon={index === questions.length - 1 ? "check" : "arrow-right"} onClick={advance} disabled={!answered}>
                {index === questions.length - 1 ? "See results" : "Next question"}
              </Btn>
            </div>
          </section>

          <div className="drill-session">
            <span className="mono tiny faint">SESSION</span>
            <div className="drill-dots">
              {questions.map((item, dotIndex) => {
                const chosen = answers[item.id];
                const state = chosen ? (chosen === item.correctId ? "ok" : "bad") : dotIndex === index ? "current" : dotIndex < index ? "seen" : "";
                return <span key={item.id} className={`drill-dot ${state}`} title={`Question ${dotIndex + 1}`} />;
              })}
            </div>
            <span className="tiny faint">{correctSoFar} correct · {Object.keys(answers).length} answered</span>
          </div>
        </div>

        <aside className="drill-question-side">
          <Panel title="Focus skill" icon="crosshair">
            <div className="drill-side-title">{SKILLS[question.skill]?.label ?? question.skill}</div>
            <p className="drill-side-copy">{SKILLS[question.skill]?.description}</p>
            <div className="divider" />
            <div className="drill-side-stat"><span>Question</span><b>{index + 1} / {questions.length}</b></div>
            <div className="drill-side-stat"><span>Answered</span><b>{Object.keys(answers).length}</b></div>
            <div className="drill-side-stat"><span>Correct so far</span><b>{correctSoFar}</b></div>
          </Panel>
          <Panel title="How drills work" icon="info">
            <ul className="drill-side-list">
              <li>Feedback appears after every answer, unlike the assessment.</li>
              <li>A correct answer adds one evidence point to that skill.</li>
              <li>The next set weights your weakest skill again.</li>
            </ul>
          </Panel>
        </aside>
      </div>
    </>
  );
}
