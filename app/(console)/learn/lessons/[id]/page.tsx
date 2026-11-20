"use client";

import { useState } from "react";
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
import { completeLearningLesson, useSoc } from "@/lib/store";
import { LESSON_BY_ID, type RetrievalQuestion } from "@/lib/lessons";
import { MISSIONS } from "@/lib/learning";

export default function LessonPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const learning = useSoc((s) => s.learning);
  const lesson = params?.id ? LESSON_BY_ID[params.id] : undefined;
  const [answer, setAnswer] = useState<string | null>(learning.lessonAnswers[params?.id ?? ""] ?? null);
  const [done, setDone] = useState(false);
  const alreadyDone = Boolean(lesson && learning.completedLessons.includes(lesson.id));

  if (!lesson) {
    return <EmptyState icon="book" title="Lesson not found" sub="The lesson may have moved or the simulation was reset." action={<LinkBtn href="/learn" icon="arrow-left">Back to learning path</LinkBtn>} />;
  }

  const nextMission = lesson.nextMissionId ? MISSIONS.find((mission) => mission.id === lesson.nextMissionId) : undefined;

  function finish() {
    if (!lesson) return;
    completeLearningLesson(lesson.id, answer ?? undefined);
    setDone(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <PageHeader
        eyebrow={<><Link href="/learn" style={{ color: "var(--faint)" }}>Learning Path</Link> · Guided lesson · {lesson.minutes} min</>}
        title={lesson.title}
        sub={lesson.subtitle}
        actions={<LinkBtn href="/learn" variant="subtle" icon="arrow-left">Back to path</LinkBtn>}
      />

      {done || alreadyDone ? (
        <div className="panel lesson-complete" data-guide="lesson-complete">
          <div className="lesson-complete-icon"><Icon name="check-circle" size={22} /></div>
          <div className="grow">
            <div className="guide-kicker">Lesson complete</div>
            <h2>You can explain this concept.</h2>
            <p>Use the sentence below in a debrief, interview, or handover. It is the same language a hiring manager expects for this kind of work.</p>
            <blockquote>{lesson.interview}</blockquote>
            <div className="row wrap" style={{ marginTop: 12 }}>
              {lesson.skills.map((skill) => <Badge key={skill} tone="ok">{skill}</Badge>)}
            </div>
          </div>
          <div className="lesson-complete-actions">
            <Btn variant="primary" icon="arrow-left" onClick={() => router.push("/learn")}>Back to path</Btn>
            {nextMission ? <LinkBtn href="/learn" variant="subtle" icon="target">Next mission: {nextMission.title}</LinkBtn> : null}
          </div>
        </div>
      ) : null}

      <div className="lesson-layout">
        <div className="stack">
          <Panel title="Why this lesson" icon="target" accent guide="lesson-why">
            <p className="lesson-body">{lesson.why}</p>
          </Panel>

          {lesson.sections.map((section) => (
            <Panel key={section.title} title={section.title} icon="book">
              <p className="lesson-body">{section.body}</p>
              {section.bullets ? (
                <>
                  <div className="divider" />
                  <ul className="lesson-bullets">
                    {section.bullets.map((bullet) => <li key={bullet}><Icon name="check" size={10} />{bullet}</li>)}
                  </ul>
                </>
              ) : null}
            </Panel>
          ))}

          <Panel title={lesson.example.title} sub="Example from the simulation" icon="eye" guide="lesson-example">
            <p className="lesson-body">{lesson.example.body}</p>
            <div className="row wrap" style={{ gap: 5, marginTop: 10 }}>
              {lesson.example.evidence.map((item) => <span className="chip mono" key={item}>{item}</span>)}
            </div>
          </Panel>

          <QuestionCard
            question={lesson.question}
            answer={answer}
            onAnswer={setAnswer}
            onFinish={finish}
            finishLabel="Finish lesson"
          />
        </div>

        <div className="stack">
          <Panel title="In this lesson" icon="list" flush>
            <div style={{ padding: 10 }}>
              <div className="lesson-outline">
                {lesson.sections.map((section, index) => (
                  <div key={section.title} className="lesson-outline-row">
                    <span className="mono tiny">{String(index + 1).padStart(2, "0")}</span>
                    <span className="small">{section.title}</span>
                  </div>
                ))}
                <div className="lesson-outline-row">
                  <span className="mono tiny">{String(lesson.sections.length + 1).padStart(2, "0")}</span>
                  <span className="small">Retrieval check</span>
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="Skills and tools" icon="gauge">
            <div className="row wrap" style={{ gap: 4 }}>
              {lesson.skills.map((skill) => <Badge key={skill} tone="accent">{skill}</Badge>)}
            </div>
            <div className="divider" />
            <div className="stack-sm">
              {lesson.tools.map((tool) => <div key={tool} className="small muted">{tool}</div>)}
            </div>
          </Panel>

          {nextMission ? (
            <Panel title="What this unlocks" icon="target">
              <div className="small strong">{nextMission.title}</div>
              <p className="tiny faint" style={{ marginTop: 4, lineHeight: 1.55 }}>{nextMission.outcome}</p>
              <div className="row" style={{ marginTop: 10 }}>
                <LinkBtn href="/learn" size="sm" variant="subtle" icon="arrow-left">Learning path</LinkBtn>
              </div>
            </Panel>
          ) : null}

          <InfoBox icon="info">
            This is a lesson, not a graded mission. The mission validates your action in the console.
          </InfoBox>
        </div>
      </div>
    </>
  );
}

function QuestionCard({
  question,
  answer,
  onAnswer,
  onFinish,
  finishLabel,
}: {
  question: RetrievalQuestion;
  answer: string | null;
  onAnswer: (id: string) => void;
  onFinish: () => void;
  finishLabel: string;
}) {
  const answered = Boolean(answer);
  const correct = answer === question.correctId;
  return (
    <section data-guide="lesson-question" className={`panel lesson-question ${correct ? "correct" : answered ? "incorrect" : ""}`}>
      <div className="guide-kicker"><span className="guide-dot" /> Retrieval check</div>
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
      {answered ? (
        <div className={`lesson-feedback ${correct ? "correct" : "incorrect"}`}>
          <b>{correct ? "Correct." : "Not yet."}</b> {question.explanation}
        </div>
      ) : null}
      <div className="row between lesson-question-foot">
        <span className="tiny faint">{correct ? "You can finish the lesson." : answered ? "Try another answer or review the example above." : "Choose the answer you can defend."}</span>
        <Btn variant="primary" icon="check" onClick={onFinish} disabled={!correct}>{finishLabel}</Btn>
      </div>
    </section>
  );
}
