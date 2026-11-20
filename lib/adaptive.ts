// Aegis SOC — adaptive next-step engine.
// Picks the highest-value action from evidence, assessment, and time budget.

import type { LearningState } from "./types";
import {
  LEARNING_PATHS,
  MISSION_BY_ID,
  SKILLS,
  missionsForPath,
  nextMission,
  skillPercent,
} from "./learning";
import { GUIDED_LESSONS, SHADOW_REPLAYS } from "./lessons";

export type NextActionKind = "mission" | "lesson" | "replay" | "assessment" | "drill";

export interface NextAction {
  kind: NextActionKind;
  title: string;
  reason: string;
  minutes: number;
  actionLabel: string;
  skill?: string;
  href?: string;
  missionId?: string;
  urgency: "continue" | "now" | "review";
}

function budgetMinutes(learning: LearningState): number {
  if (learning.timeBudget === "10") return 10;
  if (learning.timeBudget === "30") return 30;
  return 240;
}

/**
 * Weakness score: low evidence and missed assessment questions both raise it.
 * Higher means more urgent to practice.
 */
export function skillGaps(learning: LearningState): Array<{ skill: string; gap: number; evidence: number }> {
  const path = LEARNING_PATHS[learning.pathId];
  const missions = missionsForPath(path.id);
  const skills = Array.from(new Set(missions.flatMap((mission) => mission.skills)));
  const latest = learning.assessmentResults?.[0];
  const scored = new Set<string>();

  return skills
    .map((skill) => {
      const evidence = learning.skills[skill] ?? 0;
      const evidenceGap = Math.max(0, 3 - evidence) / 3;
      let assessmentGap = 0;
      const assessed = latest?.bySkill[skill];
      if (assessed) {
        scored.add(skill);
        assessmentGap = assessed.total > 0 ? 1 - assessed.correct / assessed.total : 0;
      }
      // Evidence is the base signal; a missed assessment question adds urgency.
      const gap = evidenceGap * 0.6 + assessmentGap * 0.4 + (skill === latest?.weakestSkill ? 0.15 : 0);
      return { skill, gap: Math.round(gap * 100) / 100, evidence };
    })
    .sort((a, b) => b.gap - a.gap || a.evidence - b.evidence || a.skill.localeCompare(b.skill));
}

export function nextBestAction(learning: LearningState): NextAction {
  const path = LEARNING_PATHS[learning.pathId];
  const budget = budgetMinutes(learning);
  const missions = missionsForPath(path.id);
  const gaps = skillGaps(learning);
  const weakest = gaps[0];
  const latest = learning.assessmentResults?.[0];
  const pathSkills = Array.from(new Set(missions.flatMap((mission) => mission.skills)));
  const coverage = pathSkills.length
    ? Math.round((pathSkills.reduce((sum, skill) => sum + Math.min(3, learning.skills[skill] ?? 0), 0) / (pathSkills.length * 3)) * 100)
    : 0;

  if (learning.activeMissionId && MISSION_BY_ID[learning.activeMissionId]) {
    const mission = MISSION_BY_ID[learning.activeMissionId];
    return {
      kind: "mission",
      title: `Continue: ${mission.title}`,
      reason: `You are mid-mission. Finish the open step, then debrief. ${mission.outcome}`,
      minutes: mission.minutes,
      actionLabel: "Continue mission",
      missionId: mission.id,
      urgency: "continue",
    };
  }

  const lessons = GUIDED_LESSONS.filter((lesson) => lesson.pathId === learning.pathId);
  const replays = SHADOW_REPLAYS.filter((replay) => replay.pathId === learning.pathId);

  // A brand-new learner needs the first mission, not an inferred skill gap.
  const hasEvidence = learning.completedSteps.length > 0 || learning.completedMissions.length > 0;
  if (!hasEvidence && !latest) {
    const first = nextMission(learning.pathId, learning.completedMissions);
    if (first) {
      return {
        kind: "mission",
        title: first.title,
        reason: `${first.why} The Mission Dock walks you through each step in the console.`,
        minutes: first.minutes,
        actionLabel: "Start first mission",
        missionId: first.id,
        urgency: "now",
      };
    }
  }

  // No assessment yet: if there is any practice evidence, measure judgment.
  if (!latest && learning.completedMissions.length > 0) {
    return {
      kind: "assessment",
      title: "Check what you can defend without the guide",
      reason: `You have ${learning.completedMissions.length} completed mission${learning.completedMissions.length === 1 ? "" : "s"}. Eight no-hint scenarios will show whether the decisions hold up and where confidence is miscalibrated.`,
      minutes: 8,
      actionLabel: "Start assessment",
      href: "/learn/assessment",
      urgency: "now",
    };
  }

  // A stale assessment is worth refreshing once evidence has moved.
  if (latest) {
    const ageDays = Math.floor((Date.now() - new Date(latest.completedAt).getTime()) / 86_400_000);
    if (ageDays >= 14 && coverage >= 40) {
      return {
        kind: "assessment",
        title: "Your readiness check is two weeks old",
        reason: `Evidence has grown to ${coverage}% coverage. Re-run the eight scenarios to see whether your readiness label and calibration changed.`,
        minutes: 8,
        actionLabel: "Retake assessment",
        href: "/learn/assessment",
        urgency: "review",
      };
    }
  }

  // Only call something "weakest" when the evidence actually separates it.
  const differentiated = gaps.length > 1 ? gaps[0].gap - gaps[1].gap > 0.05 : true;

  // Practice the weakest skill with a concept first, if one is available.
  if (weakest && weakest.gap > 0.25 && (differentiated || latest?.weakestSkill === weakest.skill)) {
    const lesson = lessons.find(
      (item) => !learning.completedLessons.includes(item.id) && item.skills.includes(weakest.skill) && item.minutes <= budget,
    );
    if (lesson) {
      return {
        kind: "lesson",
        title: lesson.title,
        reason: `${SKILLS[weakest.skill]?.label ?? weakest.skill} is your weakest signal (${skillPercent(weakest.evidence)}% evidence${latest?.bySkill[weakest.skill] ? `, ${latest.bySkill[weakest.skill].correct}/${latest.bySkill[weakest.skill].total} in the assessment` : ""}). Learn the concept before the next mission.`,
        minutes: lesson.minutes,
        actionLabel: "Open lesson",
        skill: weakest.skill,
        href: `/learn/lessons/${lesson.id}`,
        urgency: "now",
      };
    }

    const replay = replays.find(
      (item) => !learning.completedReplays.includes(item.id) && item.skills.includes(weakest.skill) && item.minutes <= budget,
    );
    if (replay) {
      return {
        kind: "replay",
        title: replay.title,
        reason: `${SKILLS[weakest.skill]?.label ?? weakest.skill} needs practice. Watch the decision path once, then repeat it yourself in the console.`,
        minutes: replay.minutes,
        actionLabel: "Watch replay",
        skill: weakest.skill,
        href: `/learn/replays/${replay.id}`,
        urgency: "now",
      };
    }

    const drill = lessons.length + replays.length > 0 || latest;
    if (drill) {
      return {
        kind: "drill",
        title: `Five-minute drill: ${SKILLS[weakest.skill]?.label ?? weakest.skill}`,
        reason: `Rapid scenarios weighted toward your weakest skill. Drills are practice, not a test — you get feedback after every answer.`,
        minutes: 5,
        actionLabel: "Start drill",
        skill: weakest.skill,
        href: "/learn/drill",
        urgency: "now",
      };
    }
  }

  const mission = nextMission(learning.pathId, learning.completedMissions);
  if (mission) {
    return {
      kind: "mission",
      title: mission.title,
      reason: mission.why,
      minutes: mission.minutes,
      actionLabel: "Start mission",
      missionId: mission.id,
      urgency: "now",
    };
  }

  return {
    kind: "drill",
    title: "Keep the edge with a mixed drill",
    reason: "Every mission in this path is complete. A short mixed drill keeps recall sharp while you move to the next role.",
    minutes: 5,
    actionLabel: "Start drill",
    href: "/learn/drill",
    urgency: "review",
  };
}
