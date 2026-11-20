"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { saveAssessmentResult, startLearningMission, useSoc, useSimNow } from "@/lib/store";
import { ASSESSMENT_QUESTIONS, scoreAssessment } from "@/lib/assessment";
import { MISSION_BY_ID, SKILLS, LEARNING_PATHS } from "@/lib/learning";
import { nextBestAction } from "@/lib/adaptive";
import { downloadPortfolio } from "@/lib/portfolio";
import type { AssessmentAnswer, AssessmentConfidence, AssessmentResult } from "@/lib/types";

const CONFIDENCE_OPTIONS: Array<{ id: AssessmentConfidence; label: string; sub: string }> = [
  { id: "low", label: "Low", sub: "I guessed" },
  { id: "medium", label: "Medium", sub: "I think so" },
  { id: "high", label: "High", sub: "I would defend it" },
];

export default function AssessmentPage() {
  const router = useRouter();
  const learning = useSoc((s) => s.learning);
  const profile = useSoc((s) => s.profile);
  const now = useSimNow(15);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AssessmentAnswer>>({});
  const [result, setResult] = useState<AssessmentResult | null>(null);

  const question = ASSESSMENT_QUESTIONS[index];
  const latest = learning.assessmentResults?.[0];
  const path = LEARNING_PATHS[learning.pathId];
  const nextAction = nextBestAction(learning);
  const completed = useMemo(() => Object.keys(answers).length, [answers]);
  const answered = question ? answers[question.id] : undefined;
  const percent = Math.round((completed / ASSESSMENT_QUESTIONS.length) * 100);

  function choose(optionId: string) {
    if (!question) return;
    setAnswers((current) => ({
      ...current,
      [question.id]: { optionId, confidence: current[question.id]?.confidence ?? "medium" },
    }));
  }

  function setConfidence(confidence: AssessmentConfidence) {
    if (!question) return;
    setAnswers((current) => ({
      ...current,
      [question.id]: { optionId: current[question.id]?.optionId ?? "", confidence },
    }));
  }

  function next() {
    if (!answered?.optionId) return;
    if (index >= ASSESSMENT_QUESTIONS.length - 1) {
      const scored = scoreAssessment(answers, now);
      saveAssessmentResult(scored);
      setResult(scored);
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setIndex((current) => current + 1);
  }

  function retake() {
    setAnswers({});
    setResult(null);
    setIndex(0);
    setStarted(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <>
        <PageHeader
          eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Assessment result</>}
          title={result.readiness}
          sub={`${result.correct} of ${result.total} correct · ${result.calibration} · ${path.role}`}
          actions={<LinkBtn href="/learn" variant="subtle" icon="arrow-left">Back to path</LinkBtn>}
        />
        <div className="assessment-result" data-guide="assessment-result">
          <section className="panel assessment-score-panel">
            <RadialScore value={result.score} size={150} thickness={11} color={result.score >= 70 ? "var(--accent-2)" : "var(--accent)"} label={`${result.score}`} sub="score" />
            <div className="grow">
              <div className="guide-kicker">Tier 1 readiness check</div>
              <h2>{result.readiness}</h2>
              <p>{result.correct} of {result.total} scenario decisions matched the evidence. Calibration: <b>{result.calibration}</b>.</p>
              <div className="row wrap" style={{ gap: 5 }}>
                <Badge tone={result.score >= 70 ? "ok" : "warn"}>{result.score}%</Badge>
                <Badge>{result.calibration}</Badge>
                {result.weakestSkill ? <Badge tone="violet">Focus: {SKILLS[result.weakestSkill]?.label ?? result.weakestSkill}</Badge> : <Badge tone="ok">No weak skill</Badge>}
              </div>
            </div>
          </section>

          <div className="assessment-result-grid">
            <Panel title="Skill breakdown" sub="Where the decisions held up" icon="gauge">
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
            </Panel>

            <Panel title="What this means" sub="Next action, not just a number" icon="target">
              <p className="assessment-copy">
                {result.weakestSkill
                  ? `Your next focus is ${SKILLS[result.weakestSkill]?.label ?? result.weakestSkill}. ${SKILLS[result.weakestSkill]?.description ?? ""}`
                  : "You covered every assessed skill. Move to a harder scenario or a new role path."}
              </p>
              <div className="divider" />
              <div className="row wrap" style={{ gap: 6 }}>
                <LinkBtn href="/learn" size="sm" variant="subtle" icon="book">Review path</LinkBtn>
                <Btn size="sm" icon="rotate" onClick={retake}>Retake</Btn>
                <Btn size="sm" variant="subtle" icon="download" onClick={() => downloadPortfolio(profile, learning)}>Export portfolio</Btn>
              </div>
            </Panel>

            <Panel title="Next best action" sub="Close the loop, not just the score" icon="zap">
              <div className="small strong">{nextAction.title}</div>
              <p className="assessment-copy" style={{ marginTop: 4 }}>{nextAction.reason}</p>
              <div className="divider" />
              <div className="row wrap" style={{ gap: 6 }}>
                {nextAction.kind === "mission" && nextAction.missionId ? (
                  <Btn
                    size="sm"
                    variant="primary"
                    icon="play"
                    onClick={() => {
                      const mission = MISSION_BY_ID[nextAction.missionId!];
                      startLearningMission(nextAction.missionId!);
                      if (mission) router.push(mission.route);
                    }}
                  >
                    {nextAction.actionLabel}
                  </Btn>
                ) : (
                  <LinkBtn href={nextAction.href ?? "/learn/drill"} size="sm" variant="primary" icon="zap">{nextAction.actionLabel}</LinkBtn>
                )}
                <LinkBtn href="/learn" size="sm" variant="subtle" icon="arrow-left">Mission Control</LinkBtn>
              </div>
            </Panel>

            <Panel title="Calibration" sub="Confidence versus correctness" icon="scale">
              <div className="calibration-card">
                <div className="calibration-value">{result.calibration}</div>
                <p>High-confidence mistakes and low-confidence correct answers are the most useful learning signals. The debrief records both.</p>
                <div className="divider" />
                <div className="row between"><span className="tiny faint">High-confidence answers</span><span className="mono small">{Object.values(result.confidence).filter((value) => value === "high").length}</span></div>
                <div className="row between" style={{ marginTop: 5 }}><span className="tiny faint">Low-confidence answers</span><span className="mono small">{Object.values(result.confidence).filter((value) => value === "low").length}</span></div>
              </div>
            </Panel>

            <Panel title="Assessment history" sub="Last 5 attempts" icon="clock" flush>
              <div className="assessment-history">
                {[result, ...(learning.assessmentResults ?? []).filter((item) => item.id !== result.id)].slice(0, 5).map((item) => (
                  <div key={item.id} className="assessment-history-row">
                    <span className="mono tiny faint">{new Date(item.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    <span className="grow small">{item.readiness}</span>
                    <span className="mono small">{item.score}%</span>
                    <span className="tiny faint">{item.calibration}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </>
    );
  }

  if (!started) {
    return (
      <>
        <PageHeader
          eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Readiness assessment</>}
          title="Can you defend the decision?"
          sub="Eight scenario questions. No hints, no step checklist, no feedback until the end. Confidence matters as much as correctness."
          actions={<LinkBtn href="/learn" variant="subtle" icon="arrow-left">Back to path</LinkBtn>}
        />
        <div className="assessment-intro" data-guide="assessment-intro">
          <section className="panel assessment-intro-main">
            <div className="assessment-intro-icon"><Icon name="target" size={22} /></div>
            <div>
              <div className="guide-kicker">Tier 1 readiness check</div>
              <h2>Prove what you can do without the guide.</h2>
              <p>The assessment covers alert triage, process ancestry, containment, hunting, identity response, ransomware, AI agent exposure, and SOAR judgment.</p>
              <div className="assessment-spec-grid">
                <div><span className="mono tiny faint">QUESTIONS</span><strong>{ASSESSMENT_QUESTIONS.length}</strong></div>
                <div><span className="mono tiny faint">TIME</span><strong>~8 min</strong></div>
                <div><span className="mono tiny faint">HINTS</span><strong>None</strong></div>
                <div><span className="mono tiny faint">CONFIDENCE</span><strong>Required</strong></div>
              </div>
              <div className="row" style={{ marginTop: 16 }}>
                <Btn variant="primary" icon="play" onClick={() => setStarted(true)}>Start assessment</Btn>
                <LinkBtn href="/learn" variant="ghost" icon="book">Review path first</LinkBtn>
              </div>
            </div>
          </section>

          <div className="stack">
            {latest ? (
              <Panel title="Last attempt" sub={new Date(latest.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} icon="clock">
                <div className="row" style={{ gap: 14 }}>
                  <RadialScore value={latest.score} size={82} thickness={8} color={latest.score >= 70 ? "var(--accent-2)" : "var(--accent)"} label={`${latest.score}`} sub="score" />
                  <div>
                    <div className="small strong">{latest.readiness}</div>
                    <div className="tiny faint" style={{ marginTop: 3 }}>{latest.calibration}</div>
                    <div className="tiny faint">Weakest: {latest.weakestSkill ? SKILLS[latest.weakestSkill]?.label : "—"}</div>
                  </div>
                </div>
              </Panel>
            ) : (
              <Panel title="Why this matters" icon="target">
                <p className="assessment-copy">A mission proves you can follow a guided path. An assessment proves you can make the decision when no one is telling you what to click.</p>
                <div className="divider" />
                <div className="row wrap" style={{ gap: 4 }}>
                  {["Evidence", "Judgment", "Confidence"].map((item) => <Badge key={item} tone="accent">{item}</Badge>)}
                </div>
              </Panel>
            )}
            <Panel title="Rules" icon="info">
              <ul className="assessment-rules">
                <li>No hints, no step checklist, no immediate answer feedback.</li>
                <li>Choose the decision you can defend with evidence.</li>
                <li>Rate confidence before moving on.</li>
                <li>Results are saved to your portfolio.</li>
              </ul>
            </Panel>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Readiness assessment · Question {index + 1} of {ASSESSMENT_QUESTIONS.length}</>}
        title={question.scenario}
        sub="Choose the answer you can defend. Assessment mode does not provide hints or immediate feedback."
        actions={<Btn variant="ghost" icon="close" onClick={() => setStarted(false)}>Exit</Btn>}
      />
      <div className="assessment-question" data-guide="assessment-question">
        <div className="assessment-progress">
          <div className="row between" style={{ marginBottom: 6 }}>
            <span className="mono tiny faint">{question.skill.replace("-", " ").toUpperCase()}</span>
            <span className="mono tiny faint">{index + 1} / {ASSESSMENT_QUESTIONS.length}</span>
          </div>
          <ProgressBar value={percent} thin />
        </div>

        <section className="panel assessment-question-card">
          <div className="guide-kicker"><span className="guide-dot" /> Scenario decision</div>
          <h2>{question.prompt}</h2>
          <div className="lesson-options">
            {question.options.map((option, optionIndex) => (
              <button
                key={option.id}
                type="button"
                className={`lesson-option ${answered?.optionId === option.id ? "selected" : ""}`}
                onClick={() => choose(option.id)}
              >
                <span className="lesson-option-letter">{["A", "B", "C", "D"][optionIndex] ?? optionIndex + 1}</span>
                <span className="grow"><span className="lesson-option-label">{option.label}</span></span>
                {answered?.optionId === option.id ? <Icon name="check-circle" size={14} /> : null}
              </button>
            ))}
          </div>

          <div className="assessment-confidence">
            <div className="mono tiny faint" style={{ marginBottom: 5 }}>HOW CONFIDENT ARE YOU?</div>
            <div className="confidence-options">
              {CONFIDENCE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`confidence-option ${answered?.confidence === option.id ? "active" : ""}`}
                  onClick={() => setConfidence(option.id)}
                >
                  <b>{option.label}</b>
                  <span>{option.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="row between assessment-question-foot">
            <Btn size="sm" variant="ghost" icon="chevron-left" onClick={() => setIndex((current) => Math.max(0, current - 1))} disabled={index === 0}>Back</Btn>
            <span className="tiny faint">Answers are scored together at the end.</span>
            <Btn variant="primary" icon={index === ASSESSMENT_QUESTIONS.length - 1 ? "check" : "arrow-right"} onClick={next} disabled={!answered?.optionId}>
              {index === ASSESSMENT_QUESTIONS.length - 1 ? "Submit assessment" : "Next question"}
            </Btn>
          </div>
        </section>
      </div>
    </>
  );
}
