// Aegis SOC — exportable learning portfolio and interview brief.

import type { AnalystProfile, LearningState } from "./types";
import { LEARNING_PATHS, MISSIONS, SKILLS, TOOL_TRANSLATIONS } from "./learning";
import { GUIDED_LESSONS, SHADOW_REPLAYS } from "./lessons";
import { readinessScore } from "./assessment";

function safeName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "analyst";
}

export function buildPortfolioMarkdown(profile: AnalystProfile | null, learning: LearningState): string {
  const path = LEARNING_PATHS[learning.pathId];
  const pathMissions = MISSIONS.filter((mission) => mission.pathId === learning.pathId).sort((a, b) => a.order - b.order);
  const completedMissions = pathMissions.filter((mission) => learning.completedMissions.includes(mission.id));
  const completedLessons = GUIDED_LESSONS.filter((lesson) => learning.completedLessons.includes(lesson.id));
  const completedReplays = SHADOW_REPLAYS.filter((replay) => learning.completedReplays.includes(replay.id));
  const latest = learning.assessmentResults?.[0];
  const readiness = readinessScore(learning, Array.from(new Set(pathMissions.flatMap((mission) => mission.skills))));
  const name = profile?.name ?? "Aegis SOC learner";
  const date = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  const lines: string[] = [];
  lines.push(`# ${name} — Aegis SOC Learning Portfolio`);
  lines.push("");
  lines.push(`**Role path:** ${path.role}  `);
  lines.push(`**Generated:** ${date}  `);
  lines.push(`**Readiness estimate:** ${readiness}/100  `);
  if (latest) lines.push(`**Latest assessment:** ${latest.score}% · ${latest.readiness}  `);
  lines.push("");
  lines.push("## Profile");
  lines.push("");
  lines.push(`- **Target path:** ${path.role}`);
  lines.push(`- **Tools practiced:** ${path.tools.join(", ")}`);
  lines.push(`- **Missions completed:** ${completedMissions.length}/${pathMissions.length}`);
  lines.push(`- **Guided lessons:** ${completedLessons.length}`);
  lines.push(`- **Shadow replays:** ${completedReplays.length}`);
  lines.push(`- **Learning mode:** ${learning.mode}`);
  lines.push("");
  lines.push("## Skill evidence");
  lines.push("");
  lines.push("| Skill | Evidence | What it means |");
  lines.push("|---|---:|---|");
  for (const skill of Array.from(new Set(pathMissions.flatMap((mission) => mission.skills)))) {
    lines.push(`| ${SKILLS[skill]?.label ?? skill} | ${learning.skills[skill] ?? 0} | ${SKILLS[skill]?.description ?? ""} |`);
  }
  lines.push("");
  if (latest) {
    lines.push("## Latest readiness assessment");
    lines.push("");
    lines.push(`- **Score:** ${latest.correct}/${latest.total} · ${latest.score}%`);
    lines.push(`- **Readiness:** ${latest.readiness}`);
    lines.push(`- **Calibration:** ${latest.calibration}`);
    if (latest.weakestSkill) lines.push(`- **Next focus:** ${SKILLS[latest.weakestSkill]?.label ?? latest.weakestSkill}`);
    lines.push("");
    lines.push("| Skill | Correct |");
    lines.push("|---|---:|");
    for (const [skill, value] of Object.entries(latest.bySkill)) {
      lines.push(`| ${SKILLS[skill]?.label ?? skill} | ${value.correct}/${value.total} |`);
    }
    lines.push("");
  }
  if (completedMissions.length > 0) {
    lines.push("## Completed missions");
    lines.push("");
    for (const mission of completedMissions) {
      lines.push(`### ${mission.title}`);
      lines.push("");
      lines.push(`**Outcome:** ${mission.outcome}  `);
      lines.push(`**Skills:** ${mission.skills.map((skill) => SKILLS[skill]?.label ?? skill).join(", ")}  `);
      lines.push(`**Tools:** ${mission.tools.join(", ")}  `);
      lines.push("");
      lines.push(`> ${mission.debrief.interview}`);
      lines.push("");
    }
  }
  if (completedLessons.length > 0 || completedReplays.length > 0) {
    lines.push("## Concepts and replays");
    lines.push("");
    for (const lesson of completedLessons) lines.push(`- **Lesson:** ${lesson.title}`);
    for (const replay of completedReplays) lines.push(`- **Shadow replay:** ${replay.title}`);
    lines.push("");
  }
  lines.push("## Tool fluency");
  lines.push("");
  lines.push("| Aegis surface | CrowdStrike Falcon | SentinelOne Singularity | Palo Alto XSIAM | Splunk | Microsoft Sentinel |");
  lines.push("|---|---|---|---|---|---|");
  for (const row of TOOL_TRANSLATIONS) {
    lines.push(`| ${row.local} | ${row.falcon} | ${row.singularity} | ${row.xsiam} | ${row.splunk} | ${row.sentinel} |`);
  }
  lines.push("");
  lines.push("## Next steps");
  lines.push("");
  const next = pathMissions.find((mission) => !learning.completedMissions.includes(mission.id));
  if (next) {
    lines.push(`- Continue with **${next.title}** (${next.minutes} min).`);
  } else {
    lines.push("- The current path is complete. Review the assessment and start the next role path.");
  }
  if (latest?.weakestSkill) lines.push(`- Practice ${SKILLS[latest.weakestSkill]?.label ?? latest.weakestSkill}.`);
  lines.push("- Re-take the readiness assessment after another set of missions.");
  lines.push("");
  lines.push("---");
  lines.push("");
  lines.push("_Generated by Aegis SOC. This is a training record, not a certification._");
  return lines.join("\n");
}

export function downloadPortfolio(profile: AnalystProfile | null, learning: LearningState) {
  if (typeof window === "undefined") return;
  const markdown = buildPortfolioMarkdown(profile, learning);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `aegis-portfolio-${safeName(profile?.name ?? "analyst")}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
