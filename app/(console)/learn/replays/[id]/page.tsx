"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Badge,
  Btn,
  EmptyState,
  InfoBox,
  LinkBtn,
  PageHeader,
  Panel,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { completeShadowReplay, useSoc } from "@/lib/store";
import { REPLAY_BY_ID, type RetrievalQuestion } from "@/lib/lessons";

export default function ShadowReplayPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const learning = useSoc((s) => s.learning);
  const replay = params?.id ? REPLAY_BY_ID[params.id] : undefined;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const alreadyDone = Boolean(replay && learning.completedReplays.includes(replay.id));

  const frame = replay?.frames[index];

  useEffect(() => {
    if (!playing || !replay || done) return;
    if (!frame) return;
    if (frame.question && !answers[frame.id]) {
      setPlaying(false);
      return;
    }
    if (index >= replay.frames.length - 1) {
      setPlaying(false);
      finish();
      return;
    }
    const timer = setTimeout(() => setIndex((current) => Math.min(replay.frames.length - 1, current + 1)), 2200);
    return () => clearTimeout(timer);
    // finish is intentionally read from the current render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, index, answers, done, replay, frame]);

  if (!replay) {
    return <EmptyState icon="eye" title="Replay not found" sub="The replay may have moved or the simulation was reset." action={<LinkBtn href="/learn" icon="arrow-left">Back to learning path</LinkBtn>} />;
  }

  const firstAnswerId = replay.frames.find((item) => item.question)?.id;
  const requiredQuestions = replay.frames.filter((item) => item.question).map((item) => item.id);
  const allAnswered = requiredQuestions.every((questionId) => Boolean(answers[questionId]));

  function answerQuestion(questionId: string, optionId: string) {
    setAnswers((current) => ({ ...current, [questionId]: optionId }));
  }

  function next() {
    if (!replay) return;
    if (frame?.question && !answers[frame.id]) {
      setPlaying(false);
      return;
    }
    setIndex((current) => Math.min(replay.frames.length - 1, current + 1));
  }

  function finish() {
    if (!replay || !allAnswered) return;
    completeShadowReplay(replay.id, firstAnswerId ? answers[firstAnswerId] : undefined);
    setDone(true);
    setPlaying(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const showComplete = done || (alreadyDone && index === 0 && !playing);
  const progress = Math.round(((index + 1) / replay.frames.length) * 100);

  return (
    <>
      <PageHeader
        eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Shadow replay · {replay.minutes} min</>}
        title={replay.title}
        sub={replay.subtitle}
        actions={<LinkBtn href="/learn" variant="subtle" icon="arrow-left">Back to path</LinkBtn>}
      />

      {showComplete ? (
        <div className="panel lesson-complete shadow-complete" data-guide="replay-complete">
          <div className="lesson-complete-icon"><Icon name="eye" size={22} /></div>
          <div className="grow">
            <div className="guide-kicker">Shadow replay complete</div>
            <h2>You watched the decision, not just the outcome.</h2>
            <p>{replay.debrief.correction}</p>
            <blockquote>{replay.debrief.interview}</blockquote>
            <div className="row wrap" style={{ marginTop: 12 }}>
              {replay.skills.map((skill) => <Badge key={skill} tone="ok">{skill}</Badge>)}
            </div>
          </div>
          <div className="lesson-complete-actions">
            <Btn variant="primary" icon="arrow-left" onClick={() => router.push("/learn")}>Back to path</Btn>
            {replay.nextMissionId ? <LinkBtn href="/learn" variant="subtle" icon="target">Next mission</LinkBtn> : null}
          </div>
        </div>
      ) : null}

      <div className="shadow-layout">
        <div className="stack">
          <Panel title="What to watch" icon="eye" accent>
            <p className="lesson-body">{replay.intro}</p>
            <div className="row wrap" style={{ gap: 5, marginTop: 8 }}>
              <Badge tone="accent">{replay.caseLabel}</Badge>
              <Badge>{replay.frames.length} frames</Badge>
              <Badge tone="violet">pause points</Badge>
            </div>
          </Panel>

          <section className="panel shadow-stage" data-guide="replay-stage">
            <div className="shadow-stage-bar">
              <span className="row" style={{ gap: 6 }}><span className="status-dot online" /><span className="mono tiny">SHADOW SESSION</span></span>
              <span className="mono tiny faint">{frame?.time} · frame {index + 1} of {replay.frames.length}</span>
            </div>
            <div className="shadow-stage-body">
              <div className="shadow-frame-time">{frame?.time}</div>
              <h2>{frame?.title}</h2>
              <p>{frame?.detail}</p>
              <div className="row wrap" style={{ gap: 5, marginTop: 10 }}>
                {frame?.evidence.map((item) => <span key={item} className="chip mono">{item}</span>)}
              </div>
              <div className="shadow-analyst-action">
                <span className="mono tiny faint">ANALYST ACTION</span>
                <span>{frame?.analystAction}</span>
              </div>
            </div>
            <div className="shadow-controls">
              <Btn size="sm" variant="ghost" icon="chevron-left" onClick={() => setIndex((current) => Math.max(0, current - 1))} disabled={index === 0}>Back</Btn>
              <Btn size="sm" variant="subtle" icon={playing ? "pause" : "play"} onClick={() => setPlaying((current) => !current)}>
                {playing ? "Pause" : index === 0 ? "Play replay" : "Resume"}
              </Btn>
              <Btn size="sm" icon="chevron-right" onClick={next} disabled={index >= replay.frames.length - 1 || Boolean(frame?.question && !answers[frame.id])}>Next</Btn>
              <span className="grow" />
              <span className="mono tiny faint">{index + 1} / {replay.frames.length}</span>
            </div>
            <div className="guide-progress"><span style={{ width: `${progress}%` }} /></div>
          </section>

          {frame?.question ? (
            <ShadowQuestion
              question={frame.question}
              answer={answers[frame.id] ?? null}
              onAnswer={(optionId) => answerQuestion(frame.id, optionId)}
              onContinue={next}
            />
          ) : null}

          {index === replay.frames.length - 1 && !showComplete ? (
            <Panel title="Ready to finish?" icon="check-circle">
              <div className="row between" style={{ gap: 10 }}>
                <span className="small muted">{allAnswered ? "Complete the replay to add this evidence to your skill profile." : "Answer the pause point before finishing."}</span>
                <Btn variant="primary" icon="check" onClick={finish} disabled={!allAnswered}>Finish replay</Btn>
              </div>
            </Panel>
          ) : null}
        </div>

        <div className="stack">
          <Panel title="Replay timeline" sub="Jump back to any evidence point" icon="list" flush guide="replay-timeline">
            <div className="shadow-timeline">
              {replay.frames.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className={`shadow-timeline-row ${itemIndex === index ? "active" : ""} ${itemIndex < index ? "past" : ""}`}
                  onClick={() => { setIndex(itemIndex); setPlaying(false); }}
                >
                  <span className="shadow-timeline-time">{item.time}</span>
                  <span className="grow" style={{ textAlign: "left" }}>
                    <span className="shadow-timeline-title">{item.title}</span>
                    {item.question ? <span className="shadow-timeline-pause">pause point</span> : null}
                  </span>
                  {itemIndex < index ? <Icon name="check" size={11} /> : null}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Skills and tools" icon="gauge">
            <div className="row wrap" style={{ gap: 4 }}>
              {replay.skills.map((skill) => <Badge key={skill} tone="accent">{skill}</Badge>)}
            </div>
            <div className="divider" />
            <div className="stack-sm">
              {replay.tools.map((tool) => <div key={tool} className="small muted">{tool}</div>)}
            </div>
          </Panel>

          <InfoBox icon="eye">
            This replay is recorded evidence. You are not triggering actions on the live simulation.
          </InfoBox>
        </div>
      </div>
    </>
  );
}

function ShadowQuestion({
  question,
  answer,
  onAnswer,
  onContinue,
}: {
  question: RetrievalQuestion;
  answer: string | null;
  onAnswer: (id: string) => void;
  onContinue: () => void;
}) {
  const correct = answer === question.correctId;
  return (
    <section className="panel shadow-question" data-guide="replay-question">
      <div className="guide-kicker"><span className="guide-dot" /> Pause point · what would you do?</div>
      <h2>{question.prompt}</h2>
      <div className="lesson-options">
        {question.options.map((option, index) => {
          const selected = answer === option.id;
          const state = selected ? (option.id === question.correctId ? "correct" : "incorrect") : "";
          return (
            <button
              key={option.id}
              type="button"
              className={`lesson-option ${selected ? "selected" : ""} ${state}`}
              onClick={() => onAnswer(option.id)}
            >
              <span className="lesson-option-letter">{["A", "B", "C", "D"][index] ?? index + 1}</span>
              <span className="grow">
                <span className="lesson-option-label">{option.label}</span>
                {selected ? <span className="lesson-option-feedback">{option.feedback}</span> : null}
              </span>
              {selected ? <Icon name={state === "correct" ? "check-circle" : "x-circle"} size={14} /> : null}
            </button>
          );
        })}
      </div>
      {answer ? (
        <div className={`lesson-feedback ${correct ? "correct" : "incorrect"}`}>
          <b>{correct ? "Correct." : "Not yet."}</b> {question.explanation}
        </div>
      ) : null}
      <div className="row between lesson-question-foot">
        <span className="tiny faint">{correct ? "Continue the replay." : "Choose another answer to continue."}</span>
        <Btn variant="primary" icon="arrow-right" onClick={onContinue} disabled={!correct}>Continue replay</Btn>
      </div>
    </section>
  );
}
