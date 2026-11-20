import type { AcademyDay, DayScore, Progress } from "./types";
import { ACADEMY_DAYS, totalObjectives } from "./curriculum";
import { TACTICS, TECHNIQUES } from "./mitre";

export const LEVELS: Array<{ name: string; min: number }> = [
  { name: "Shadow", min: 0 },
  { name: "Associate", min: 500 },
  { name: "Analyst", min: 1500 },
  { name: "Senior Analyst", min: 4000 },
  { name: "Threat Hunter", min: 8000 },
  { name: "SOC Commander", min: 15000 },
];

export function levelFor(xp: number): string {
  return [...LEVELS].reverse().find((level) => xp >= level.min)?.name ?? "Shadow";
}

export function nextLevel(xp: number): { name: string; min: number; remaining: number } | null {
  const next = LEVELS.find((level) => level.min > xp);
  return next ? { ...next, remaining: next.min - xp } : null;
}

export function dispositionAccuracy(progress: Progress): number {
  const total = progress.correctDispositions + progress.wrongDispositions;
  if (total === 0) return 1;
  return progress.correctDispositions / total;
}

export function containmentPrecision(progress: Progress): number {
  const total = progress.contained + progress.wrongContainments;
  if (total === 0) return 1;
  return progress.contained / total;
}

export function coverageTactics(techniques: Record<string, number>): {
  id: string;
  name: string;
  short: string;
  count: number;
  color: string;
}[] {
  return TACTICS.map((tactic) => {
    const count = Object.entries(techniques).filter(([id, value]) => value > 0 && TECHNIQUES[id]?.tactic === tactic.id).length;
    return { id: tactic.id, name: tactic.name, short: tactic.short, count, color: tactic.color };
  });
}

export function coveragePercent(techniques: Record<string, number>): number {
  const covered = Object.entries(techniques).filter(([id, count]) => count > 0 && TECHNIQUES[id]).length;
  const total = Math.max(1, Object.keys(TECHNIQUES).length);
  return Math.min(100, Math.round((covered / total) * 100));
}

export function objectivesForDay(day: number): number {
  return ACADEMY_DAYS.find((d) => d.day === day)?.objectives.length ?? 0;
}

export function dayProgress(day: number, progress: Progress): { met: number; total: number; ratio: number } {
  const plan = ACADEMY_DAYS.find((d) => d.day === day);
  if (!plan) return { met: 0, total: 0, ratio: 0 };
  const met = plan.objectives.filter((o) => progress.objectives[o.id]).length;
  return { met, total: plan.objectives.length, ratio: plan.objectives.length ? met / plan.objectives.length : 0 };
}

export function computeReadiness(progress: Progress): {
  score: number;
  objectives: number;
  accuracy: number;
  containment: number;
  coverage: number;
  consistency: number;
} {
  const completed = progress.completedDays.length;
  if (progress.actionsCount === 0) {
    return { score: 0, objectives: 0, accuracy: 0, containment: 0, coverage: coveragePercent(progress.techniques), consistency: 0 };
  }
  const objectiveScore = Math.min(100, (Object.values(progress.objectives).filter(Boolean).length / Math.max(1, totalObjectives())) * 100);
  const accuracy = Math.round(dispositionAccuracy(progress) * 100);
  const containment = Math.round(containmentPrecision(progress) * 100);
  const coverage = coveragePercent(progress.techniques);
  const consistency = Math.min(100, (completed / 30) * 100);
  const score = Math.round(
    objectiveScore * 0.4 +
    accuracy * 0.2 +
    containment * 0.15 +
    coverage * 0.15 +
    consistency * 0.1,
  );
  return { score, objectives: Math.round(objectiveScore), accuracy, containment, coverage, consistency: Math.round(consistency) };
}

export function computeDayScore(day: AcademyDay, progress: Progress, notesCount: number): DayScore {
  const prog = dayProgress(day.day, progress);
  const accuracy = dispositionAccuracy(progress);
  const containment = containmentPrecision(progress);
  const docs = Math.min(1, notesCount / 3);
  const score = Math.round(prog.ratio * 60 + accuracy * 20 + containment * 10 + docs * 10);
  const xp = day.objectives.filter((o) => progress.objectives[o.id]).reduce((sum, o) => sum + o.xp, 0);
  return {
    day: day.day,
    objectivesMet: prog.met,
    totalObjectives: prog.total,
    score,
    xp,
    accuracy: Math.round(accuracy * 100),
    containmentPrecision: Math.round(containment * 100),
    completedAt: new Date().toISOString(),
  };
}

export function rankForReadiness(score: number): string {
  if (score >= 90) return "Tier 2 ready";
  if (score >= 70) return "Tier 1 ready";
  if (score >= 45) return "Associate";
  return "Training";
}

export function severityWeight(severity: string): number {
  switch (severity) {
    case "critical": return 5;
    case "high": return 4;
    case "medium": return 3;
    case "low": return 2;
    default: return 1;
  }
}
