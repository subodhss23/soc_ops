"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./icons";
import { recordLearningHint, retryLearningMission, useSoc } from "@/lib/store";
import { MISSION_BY_ID } from "@/lib/learning";

function clearFocus() {
  document.querySelectorAll<HTMLElement>(".mission-focus").forEach((element) => element.classList.remove("mission-focus"));
}

function focusSelector(selector: string | undefined) {
  if (!selector) return false;
  clearFocus();
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;
  element.classList.add("mission-focus");
  element.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
  return true;
}

function clickText(text: string) {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>("tr, .saved-view, .profile-option, [data-row]"));
  const match = candidates.find((element) => element.textContent?.includes(text));
  match?.click();
  return Boolean(match);
}

export function MissionDock() {
  const router = useRouter();
  const learning = useSoc((s) => s.learning);
  const mission = learning.activeMissionId ? MISSION_BY_ID[learning.activeMissionId] : undefined;
  const step = mission?.steps[learning.stepIndex];
  const [hintOpen, setHintOpen] = useState(false);
  const [focusNote, setFocusNote] = useState<string | null>(null);

  useEffect(() => {
    setHintOpen(false);
    setFocusNote(null);
  }, [learning.activeMissionId, learning.stepIndex]);

  useEffect(() => {
    document.body.classList.toggle("has-mission-dock", Boolean(mission));
    return () => document.body.classList.remove("has-mission-dock");
  }, [mission]);

  useEffect(() => () => clearFocus(), []);

  if (!mission || !step) return null;

  const progress = Math.round((learning.completedSteps.length / mission.steps.length) * 100);
  const stepNumber = Math.min(mission.steps.length, learning.stepIndex + 1);

  function goToStep() {
    if (!step) return;
    const target = step.route;
    const current = `${window.location.pathname}${window.location.search}`;
    if (target && current !== target) router.push(target);
    setFocusNote(null);
    const attempt = (remaining: number) => {
      if (remaining <= 0) {
        setFocusNote("The control is not visible yet. Open the mission brief for the exact instruction.");
        return;
      }
      if (step.activate) {
        const activator = document.querySelector<HTMLElement>(step.activate);
        if (activator) {
          activator.click();
        }
      }
      if (step.activateText) {
        clickText(step.activateText);
      }
      const found = focusSelector(step.selector);
      if (found) {
        setFocusNote(null);
        return;
      }
      window.setTimeout(() => attempt(remaining - 1), 180);
    };
    window.setTimeout(() => attempt(8), target && current !== target ? 220 : 40);
  }

  return (
    <section className="mission-dock" data-guide="mission-dock" aria-label="Current learning mission" aria-live="polite">
      <div className="mission-dock-main">
        <div className="mission-dock-mark"><Icon name="target" size={14} /></div>
        <div className="mission-dock-copy">
          <div className="mission-dock-kicker">
            <span>Mission</span>
            <span className="mission-dock-sep">·</span>
            <span>{stepNumber} of {mission.steps.length}</span>
            <span className="mission-dock-sep">·</span>
            <span>{mission.minutes} min</span>
          </div>
          <div className="mission-dock-title">{mission.title}</div>
          <div className="mission-dock-step">{learning.mode === "solo" ? "Solo mode — complete the mission from the brief. Hints and step guidance are hidden." : `${step.title} — ${step.instruction}`}</div>
        </div>
        <div className="mission-dock-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <div className="mission-dock-actions">
          {learning.mode === "solo" ? (
            <span className="mission-btn ghost" title="Hints are disabled in Solo mode">Solo</span>
          ) : (
            <button type="button" className="mission-btn ghost" onClick={() => { recordLearningHint(); setHintOpen((open) => !open); }}>
              <Icon name="help" size={11} /> Hint
            </button>
          )}
          <button type="button" className="mission-btn" onClick={goToStep}>
            <Icon name="crosshair" size={11} /> Go to step
          </button>
          <button type="button" className="mission-btn ghost mission-open" onClick={() => router.push("/learn")}>
            <Icon name="book" size={11} /> Path
          </button>
        </div>
      </div>
      {hintOpen ? (
        <div className="mission-hint">
          <span className="guide-kicker">Hint</span>
          <span>{step.hint}</span>
          {learning.hintsUsed > 0 ? <span className="mission-hint-count">{learning.hintsUsed} used</span> : null}
        </div>
      ) : null}
      {learning.needsRetry ? (
        <div className="mission-retry">
          <div><b>Disposition review.</b> {learning.retryReason}</div>
          <button type="button" className="mission-btn" onClick={retryLearningMission}>Retry mission</button>
        </div>
      ) : null}
      {focusNote ? <div className="mission-focus-note">{focusNote}</div> : null}
    </section>
  );
}
