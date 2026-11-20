"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "./icons";
import { useSoc } from "@/lib/store";
import {
  GUIDE_STEPS,
  guideScreenFor,
  routePath,
  type GuideControl,
  type GuideStep,
} from "@/lib/guide";

const STORAGE_KEY = "aegis.guide.v1";

interface GuideStorage {
  step: number;
  completed: string[];
  introDismissed: boolean;
  finished: boolean;
}

function loadStorage(): Partial<GuideStorage> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuideStorage>;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function saveStorage(value: GuideStorage) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* storage can be unavailable; the guide still works for this session */
  }
}

function focusTarget(selector: string | undefined, behavior: ScrollBehavior = "smooth"): HTMLElement | null {
  if (!selector) return null;
  document.querySelectorAll<HTMLElement>(".guide-focus").forEach((element) => element.classList.remove("guide-focus"));
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  if ((rect.width === 0 && rect.height === 0) || style.display === "none" || style.visibility === "hidden") return null;
  element.classList.add("guide-focus");
  element.scrollIntoView({ block: "center", inline: "nearest", behavior });
  return element;
}

function Portal({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && typeof document !== "undefined" ? createPortal(children, document.body) : null;
}

function clearTargets() {
  document.querySelectorAll<HTMLElement>(".guide-focus").forEach((element) => element.classList.remove("guide-focus"));
}

export function GuidedDemo({
  open,
  onOpen,
  onClose,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const profile = useSoc((s) => s.profile);
  const showHints = useSoc((s) => s.settings.showHints);
  const activeLearningMission = useSoc((s) => s.learning.activeMissionId);
  const onLearningHome = pathname === "/learn";
  const cardRef = useRef<HTMLElement | null>(null);
  const activationRef = useRef("");
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mode, setMode] = useState<"tour" | "screen">("tour");
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [introDismissed, setIntroDismissed] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [targetFound, setTargetFound] = useState(false);
  const [placement, setPlacement] = useState<"left" | "right">("right");
  const [highlightNote, setHighlightNote] = useState<string | null>(null);

  const step: GuideStep | undefined = GUIDE_STEPS[index];
  const screen = useMemo(() => guideScreenFor(pathname), [pathname]);
  const isDemoAnalyst = profile?.role === "Demo Analyst";
  const onStepRoute = step?.route ? pathname === routePath(step.route) : true;
  const showInvite = Boolean(showHints && isDemoAnalyst && introDismissed === false && !open && !finished && !onLearningHome && !activeLearningMission);

  useEffect(() => {
    const stored = loadStorage();
    if (stored) {
      setIndex(Math.min(Math.max(0, stored.step ?? 0), GUIDE_STEPS.length - 1));
      setCompleted(Array.isArray(stored.completed) ? stored.completed : []);
      setIntroDismissed(Boolean(stored.introDismissed));
      setFinished(Boolean(stored.finished));
    } else {
      setIntroDismissed(null);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || introDismissed !== null) return;
    setIntroDismissed(isDemoAnalyst ? false : true);
  }, [loaded, introDismissed, isDemoAnalyst]);

  useEffect(() => {
    if (!loaded || introDismissed === null) return;
    saveStorage({ step: index, completed, introDismissed, finished });
  }, [loaded, index, completed, introDismissed, finished]);

  useEffect(() => {
    if (!open) {
      clearTargets();
      return;
    }
    if (introDismissed === false) setIntroDismissed(true);
    const timer = setTimeout(() => cardRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [open, introDismissed]);

  useEffect(() => {
    const reset = () => {
      clearTargets();
      setStarted(false);
      setIndex(0);
      setCompleted([]);
      setFinished(false);
      setIntroDismissed(false);
      setMode("tour");
      setHighlightNote(null);
    };
    window.addEventListener("aegis:guide-reset", reset);
    return () => window.removeEventListener("aegis:guide-reset", reset);
  }, []);

  useEffect(() => () => {
    clearTargets();
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
  }, []);

  useEffect(() => {
    activationRef.current = "";
  }, [index, mode]);

  // Navigate only when the step changes. Manual exploration is not fought.
  useEffect(() => {
    if (!started || !open || mode !== "tour" || finished || !step?.route) return;
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== step.route) router.push(step.route);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, open, mode, index, finished]);

  // Resolve the target after navigation, activation, drawers, or modals settle.
  useEffect(() => {
    if (!open || mode !== "tour" || finished || !step) {
      setTargetFound(false);
      clearTargets();
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      if (cancelled) return;
      if (step.route && pathname !== routePath(step.route)) {
        setTargetFound(false);
        return;
      }

      if (step.activate && activationRef.current !== `${step.id}:${pathname}`) {
        const activator = document.querySelector<HTMLElement>(step.activate);
        if (activator) {
          activationRef.current = `${step.id}:${pathname}`;
          activator.click();
        }
      }

      const element = step.target ? focusTarget(step.target) : null;
      if (element) {
        const rect = element.getBoundingClientRect();
        setPlacement(rect.left + rect.width / 2 > window.innerWidth * 0.56 ? "left" : "right");
        setTargetFound(true);
        return;
      }

      if (!step.target) {
        setTargetFound(true);
        return;
      }

      if (attempts < 26) {
        attempts += 1;
        timer = setTimeout(run, 90);
      } else {
        setTargetFound(false);
        setPlacement("right");
      }
    };

    run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      clearTargets();
    };
  }, [open, mode, index, pathname, finished, step]);

  const next = useCallback(() => {
    if (!step) return;
    setStarted(true);
    setCompleted((current) => (current.includes(step.id) ? current : [...current, step.id]));
    if (step.finish || index >= GUIDE_STEPS.length - 1) {
      setFinished(true);
      return;
    }
    setIndex((current) => Math.min(GUIDE_STEPS.length - 1, current + 1));
  }, [index, step]);

  const back = useCallback(() => {
    setStarted(true);
    setIndex((current) => Math.max(0, current - 1));
  }, []);

  const restart = useCallback(() => {
    clearTargets();
    setStarted(true);
    setIndex(0);
    setCompleted([]);
    setFinished(false);
    setMode("tour");
    router.push(GUIDE_STEPS[0].route);
  }, [router]);

  const startTour = useCallback(() => {
    setIntroDismissed(true);
    setStarted(true);
    setMode("tour");
    setIndex(0);
    setCompleted([]);
    setFinished(false);
    onOpen();
    router.push(GUIDE_STEPS[0].route);
  }, [onOpen, router]);

  const dismissIntro = useCallback(() => {
    setIntroDismissed(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (typing || mode !== "tour" || finished) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        back();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, mode, finished, next, back, onClose]);

  function showControl(control: GuideControl) {
    setHighlightNote(null);
    if (!control.target) return;
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    if (control.activate) {
      const activator = document.querySelector<HTMLElement>(control.activate);
      activator?.click();
    }

    let attempts = 0;
    const reveal = () => {
      const element = focusTarget(control.target);
      if (element) {
        highlightTimer.current = setTimeout(() => {
          element.classList.remove("guide-focus");
        }, 2800);
        return;
      }
      if (attempts < 14) {
        attempts += 1;
        highlightTimer.current = setTimeout(reveal, 90);
        return;
      }
      setHighlightNote(`“${control.label}” is not visible in the current state. Open the related view or use the guided path.`);
    };
    reveal();
  }

  if (!open && !showInvite) return null;

  if (!open && showInvite) {
    return (
      <Portal>
      <section className="guide-invite" aria-label="Guided demo invitation">
        <div className="guide-invite-mark"><Icon name="help" size={18} /></div>
        <div className="guide-invite-copy">
          <div className="guide-kicker">Demo analyst · guided onboarding</div>
          <div className="guide-invite-title">New here? Let the console explain itself.</div>
          <p>Take a short guided path through the queue, endpoints, sandbox, and attack graph. Or open This screen whenever you need one control explained.</p>
        </div>
        <div className="guide-invite-actions">
          <button type="button" className="guide-next" onClick={startTour}>Start guided demo <Icon name="arrow-right" size={11} /></button>
          <button type="button" className="guide-ghost" onClick={dismissIntro}>Explore solo</button>
        </div>
        <button type="button" className="guide-invite-close" aria-label="Dismiss guided demo invitation" onClick={dismissIntro}>
          <Icon name="close" size={12} />
        </button>
      </section>
      </Portal>
    );
  }

  const lastStep = index >= GUIDE_STEPS.length - 1;
  const progress = Math.round(((finished ? GUIDE_STEPS.length : index + 1) / GUIDE_STEPS.length) * 100);

  return (
    <Portal>
    <section
      ref={cardRef}
      className={`guide-card ${mode === "tour" ? `guide-${placement}` : "guide-screen"} ${mode === "screen" ? "is-screen" : ""}`}
      role="dialog"
      aria-label={mode === "tour" ? "Guided demo" : `Screen guide for ${screen.title}`}
      aria-live="polite"
      tabIndex={-1}
    >
      <header className="guide-head">
        <div className="guide-mode-tabs" role="tablist" aria-label="Guide mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "tour"}
            className={`guide-mode ${mode === "tour" ? "active" : ""}`}
            onClick={() => setMode("tour")}
          >
            <Icon name="target" size={11} /> Guided path
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "screen"}
            className={`guide-mode ${mode === "screen" ? "active" : ""}`}
            onClick={() => setMode("screen")}
          >
            <Icon name="list" size={11} /> This screen
          </button>
        </div>
        <div className="guide-head-actions">
          {mode === "tour" ? <span className="guide-step-count">{finished ? "Complete" : `${index + 1} / ${GUIDE_STEPS.length}`}</span> : null}
          <button type="button" className="guide-icon" aria-label="Restart guided path" title="Restart guided path" onClick={restart}>
            <Icon name="rotate" size={12} />
          </button>
          <button type="button" className="guide-icon" aria-label="Close guide" onClick={onClose}>
            <Icon name="close" size={13} />
          </button>
        </div>
      </header>

      {mode === "tour" ? (
        finished ? (
          <div className="guide-body">
            <div className="guide-kicker">Path complete · {completed.length} stops</div>
            <h2 className="guide-title">You know the core loop.</h2>
            <div className="guide-block">
              <div className="guide-label">What you covered</div>
              <p>Orientation, triage, endpoint evidence, live response, sandbox detonation, incident graphing, hunting, and the academy path.</p>
            </div>
            <div className="guide-block">
              <div className="guide-label">What to do next</div>
              <p>Start Day 1 in the academy for a scored shift, or use This screen whenever you meet an unfamiliar tab or button. The guide is always in the top bar.</p>
            </div>
            <div className="guide-finish-grid">
              <div><span className="mono tiny faint">TRIAGE</span><b>Alert drawer</b></div>
              <div><span className="mono tiny faint">ENDPOINTS</span><b>Process evidence</b></div>
              <div><span className="mono tiny faint">RESPONSE</span><b>Live shell</b></div>
              <div><span className="mono tiny faint">MALWARE</span><b>Sandbox</b></div>
              <div><span className="mono tiny faint">CASES</span><b>Attack graph</b></div>
              <div><span className="mono tiny faint">SIEM</span><b>Threat hunt</b></div>
            </div>
            <div className="guide-finish-actions">
              <button type="button" className="guide-next" onClick={restart}>Restart path <Icon name="rotate" size={11} /></button>
              <button type="button" className="guide-ghost" onClick={() => { onClose(); router.push("/academy"); }}>Open SOC Academy <Icon name="arrow-right" size={11} /></button>
            </div>
          </div>
        ) : step ? (
          <>
            <div className="guide-body">
              <div className="guide-kicker"><span className="guide-dot" /> {step.chapter} · {screen.title}</div>
              <h2 className="guide-title">{step.title}</h2>
              <div className="guide-block">
                <div className="guide-label">What it is</div>
                <p>{step.what}</p>
              </div>
              <div className="guide-block">
                <div className="guide-label">How it works</div>
                <p>{step.how}</p>
              </div>
              {step.target && !targetFound ? (
                <div className="guide-note">
                  <Icon name="info" size={11} />
                  {step.route && !onStepRoute
                    ? "This control lives on another screen. Use Go to this screen, or continue."
                    : "This control is hidden at this viewport or page state. The explanation still applies; continue when ready."}
                </div>
              ) : null}
              {step.route && !onStepRoute ? (
                <button type="button" className="guide-inline-action" onClick={() => router.push(step.route)}>
                  Go to this screen <Icon name="arrow-right" size={10} />
                </button>
              ) : null}
            </div>
            <div className="guide-progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
            <footer className="guide-foot">
              <button type="button" className="guide-ghost" onClick={back} disabled={index === 0}>Back</button>
              <span className="guide-foot-note">{isDemoAnalyst ? "Demo analyst" : "Guide"} · ← → keys</span>
              <button type="button" className="guide-ghost" onClick={onClose}>End</button>
              <button type="button" className="guide-next" onClick={next}>
                {lastStep ? "Finish" : "Next"} <Icon name="arrow-right" size={11} />
              </button>
            </footer>
          </>
        ) : null
      ) : (
        <>
          <div className="guide-body guide-screen-body">
            <div className="guide-kicker">This screen · {screen.routeLabel}</div>
            <h2 className="guide-title">{screen.title}</h2>
            <p className="guide-purpose">{screen.purpose}</p>
            {highlightNote ? <div className="guide-note"><Icon name="info" size={11} />{highlightNote}</div> : null}
            <div className="guide-controls">
              {screen.controls.map((control) => (
                <details className="guide-control" key={control.id}>
                  <summary>
                    <span className={`guide-kind guide-kind-${control.kind.toLowerCase()}`}>{control.kind}</span>
                    <span className="guide-control-label">{control.label}</span>
                    <Icon name="chevron-down" size={11} />
                  </summary>
                  <div className="guide-control-body">
                    <div className="guide-block">
                      <div className="guide-label">What it is</div>
                      <p>{control.what}</p>
                    </div>
                    <div className="guide-block">
                      <div className="guide-label">How it works</div>
                      <p>{control.how}</p>
                    </div>
                    {control.target ? (
                      <button type="button" className="guide-inline-action" onClick={() => showControl(control)}>
                        Show me <Icon name="crosshair" size={10} />
                      </button>
                    ) : null}
                  </div>
                </details>
              ))}
            </div>
            {screen.tip ? (
              <div className="guide-tip"><Icon name="spark" size={11} /><span>{screen.tip}</span></div>
            ) : null}
          </div>
          <footer className="guide-foot">
            <span className="guide-foot-note">{screen.controls.length} controls documented</span>
            <button type="button" className="guide-ghost" onClick={onClose}>Close</button>
            <button type="button" className="guide-next" onClick={() => { setMode("tour"); onOpen(); }}>
              Start guided path <Icon name="arrow-right" size={11} />
            </button>
          </footer>
        </>
      )}
    </section>
    </Portal>
  );
}
