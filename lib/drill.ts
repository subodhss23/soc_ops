// Aegis SOC — rapid skill drills.
// Short practice questions weighted toward the learner's weakest skills.
// Drills give feedback per answer; they are not the no-hint assessment.

import type { AssessmentOption, DrillResult, LearningState } from "./types";
import { skillGaps } from "./adaptive";

export interface DrillQuestion {
  id: string;
  skill: string;
  prompt: string;
  options: AssessmentOption[];
  correctId: string;
  explanation: string;
}

export const DRILL_QUESTIONS: DrillQuestion[] = [
  {
    id: "D-TRI-1",
    skill: "triage",
    prompt: "An alert fires at medium severity with 91% confidence. The queue is 40 deep. What is the right move?",
    options: [
      { id: "a", label: "Skip it because severity is only medium", feedback: "Confidence is high; this is worth a fast evidence check." },
      { id: "b", label: "Triage the evidence, then close or escalate", feedback: "Correct. High confidence and clear evidence make this a quick decision, not a skip." },
      { id: "c", label: "Escalate to an incident immediately", feedback: "Severity does not justify an incident before evidence." },
    ],
    correctId: "b",
    explanation: "Triage is a decision, not a severity filter. High confidence usually means a shorter path to disposition.",
  },
  {
    id: "D-TRI-2",
    skill: "triage",
    prompt: "Two alerts share a host and a process. What is the efficient first step?",
    options: [
      { id: "a", label: "Close one as a duplicate without reading it", feedback: "Duplicates can carry different evidence or scope." },
      { id: "b", label: "Work the higher-severity alert, then link the second as related", feedback: "Correct. One investigation, two records, shared evidence." },
      { id: "c", label: "Assign both to different analysts", feedback: "That splits context and duplicates work." },
    ],
    correctId: "b",
    explanation: "Group by host and process. Resolve the primary alert, then link the related one with the same evidence.",
  },
  {
    id: "D-EVI-1",
    skill: "evidence",
    prompt: "Which artifact best proves a process actually executed, not just existed on disk?",
    options: [
      { id: "a", label: "The file hash", feedback: "A hash identifies the file but not execution." },
      { id: "b", label: "A process creation event with parent and command line", feedback: "Correct. Creation telemetry proves execution and context." },
      { id: "c", label: "A threat-intel match on the filename", feedback: "A name match is weak evidence and easy to fake." },
    ],
    correctId: "b",
    explanation: "Execution evidence needs a creation event with parent, user, and command line.",
  },
  {
    id: "D-PRO-1",
    skill: "process",
    prompt: "outlook.exe spawns mshta.exe with a remote URL. How do you read this?",
    options: [
      { id: "a", label: "Normal Office behavior", feedback: "Office does not normally launch mshta with a remote URL." },
      { id: "b", label: "High-signal execution chain; pivot to the URL and child processes", feedback: "Correct. This is a classic proxy execution pattern." },
      { id: "c", label: "Benign because outlook.exe is signed", feedback: "A signed parent can still be abused." },
    ],
    correctId: "b",
    explanation: "Office to mshta with a remote URL is a known execution chain. Pivot to network and child processes.",
  },
  {
    id: "D-PRO-2",
    skill: "process",
    prompt: "A process has no parent and runs from a temp directory. What does that suggest?",
    options: [
      { id: "a", label: "The endpoint is rebooting", feedback: "Nothing here indicates a reboot." },
      { id: "b", label: "Possible orphaned or injected process; check memory and start time", feedback: "Correct. Missing ancestry and temp paths are worth a memory check." },
      { id: "c", label: "It is definitely ransomware", feedback: "It is suspicious, not conclusive." },
    ],
    correctId: "b",
    explanation: "Orphaned processes and temp paths are suspicion, not proof. Verify with memory and timeline evidence.",
  },
  {
    id: "D-CON-1",
    skill: "containment",
    prompt: "A workstation is beaconing but the user is on a customer call. What do you do?",
    options: [
      { id: "a", label: "Wait for the call to end", feedback: "Active C2 keeps the adversary in the environment." },
      { id: "b", label: "Isolate the host, notify the user, and continue investigation", feedback: "Correct. Contain the channel and manage the business impact." },
      { id: "c", label: "Reimage immediately", feedback: "You may lose evidence and miss persistence elsewhere." },
    ],
    correctId: "b",
    explanation: "Contain first, communicate second, investigate in parallel. Do not let a meeting delay containment.",
  },
  {
    id: "D-CON-2",
    skill: "containment",
    prompt: "What makes containment precise rather than aggressive?",
    options: [
      { id: "a", label: "Isolating every host in the same subnet", feedback: "That is broad and creates unnecessary impact." },
      { id: "b", label: "Matching the action to confirmed scope and preserving evidence", feedback: "Correct. Precision is scope plus preservation." },
      { id: "c", label: "Disabling the account before checking the host", feedback: "Order matters; you may lose the session evidence." },
    ],
    correctId: "b",
    explanation: "Precision means the smallest action that stops the confirmed risk while keeping evidence intact.",
  },
  {
    id: "D-DOC-1",
    skill: "documentation",
    prompt: "Which close note would survive an interview review?",
    options: [
      { id: "a", label: "\"Malicious, isolated.\"", feedback: "No evidence, no scope, no decision rationale." },
      { id: "b", label: "\"powershell.exe spawned by WINWORD.EXE with encoded command; C2 to 45.77.65.211; host isolated; user notified; token revoked.\"", feedback: "Correct. Evidence, action, and scope in one note." },
      { id: "c", label: "\"Looks fine, closed.\"", feedback: "This is not a defensible disposition." },
    ],
    correctId: "b",
    explanation: "A strong note names the evidence chain, the action, and the scope. It reads like a timeline.",
  },
  {
    id: "D-HUN-1",
    skill: "hunting",
    prompt: "You want to find low-and-slow beacons. What is the strongest query shape?",
    options: [
      { id: "a", label: "All outbound connections in the last 30 days", feedback: "Too broad; noise hides the pattern." },
      { id: "b", label: "Connections with regular intervals and small, consistent byte counts", feedback: "Correct. Periodicity and size are beacon signals." },
      { id: "c", label: "Only connections to known-bad IPs", feedback: "That finds known threats, not new infrastructure." },
    ],
    correctId: "b",
    explanation: "Hunt behavior, not only indicators. Periodicity, jitter, and consistent payload size reveal beacons.",
  },
  {
    id: "D-HUN-2",
    skill: "hunting",
    prompt: "A hunt returns zero results. What is the correct conclusion?",
    options: [
      { id: "a", label: "The environment is clean", feedback: "Zero results may mean the query or data source is wrong." },
      { id: "b", label: "Validate the query with a known-positive before trusting the result", feedback: "Correct. A hunt needs a control." },
      { id: "c", label: "The hypothesis was wrong", feedback: "Possibly, but validate the instrument first." },
    ],
    correctId: "b",
    explanation: "A negative result is only meaningful if the query can detect the behavior. Prove it with a known positive.",
  },
  {
    id: "D-INV-1",
    skill: "investigation",
    prompt: "You found a malicious process. What scopes the incident next?",
    options: [
      { id: "a", label: "The process name", feedback: "Names are trivially reused." },
      { id: "b", label: "The hash, parent, network destinations, and account", feedback: "Correct. These pivot points reveal spread." },
      { id: "c", label: "The alert severity", feedback: "Severity is a label, not scope." },
    ],
    correctId: "b",
    explanation: "Scope with durable pivots: hash, ancestry, network, and identity.",
  },
  {
    id: "D-DET-1",
    skill: "detection-engineering",
    prompt: "What makes a new detection trustworthy?",
    options: [
      { id: "a", label: "It fires at least once", feedback: "Firing once proves nothing about precision." },
      { id: "b", label: "It is tested against true positives, benign lookalikes, and mapped to a technique", feedback: "Correct. Precision, coverage, and mapping together." },
      { id: "c", label: "It has a long description", feedback: "Documentation helps, but it is not validation." },
    ],
    correctId: "b",
    explanation: "A detection needs a positive test, a negative test, and a technique mapping.",
  },
  {
    id: "D-SOA-1",
    skill: "soar",
    prompt: "A playbook step fails during containment. What do you do?",
    options: [
      { id: "a", label: "Rerun the whole playbook from the start", feedback: "You may repeat destructive steps." },
      { id: "b", label: "Read the failed step, contain manually if needed, then resume from the correct step", feedback: "Correct. Preserve the audit trail and avoid duplicate actions." },
      { id: "c", label: "Ignore it and continue", feedback: "A failed containment step leaves risk open." },
    ],
    correctId: "b",
    explanation: "Handle the failure at the step level, then resume. Never blindly re-run destructive automation.",
  },
  {
    id: "D-IDN-1",
    skill: "identity",
    prompt: "A user signed in from two countries within ten minutes. What is the first evidence check?",
    options: [
      { id: "a", label: "The user's job title", feedback: "Title does not explain the sign-ins." },
      { id: "b", label: "Session tokens, MFA method, and device posture", feedback: "Correct. Impossible travel often means token replay." },
      { id: "c", label: "The mailbox size", feedback: "Not relevant to the sign-in anomaly." },
    ],
    correctId: "b",
    explanation: "Check sessions and MFA first. Token theft can produce impossible travel without a password.",
  },
  {
    id: "D-IC-1",
    skill: "incident-command",
    prompt: "During a ransomware incident, what does the incident commander protect first?",
    options: [
      { id: "a", label: "The recovery timeline", feedback: "Recovery matters, but backups and spread come first." },
      { id: "b", label: "People, spread, and backups — in that order of decisions", feedback: "Correct. Stop harm, stop spread, protect recovery." },
      { id: "c", label: "The ransom negotiation", feedback: "Do not negotiate as a first action." },
    ],
    correctId: "b",
    explanation: "Command priorities: safety, containment, backup integrity. Recovery follows a verified scope.",
  },
  {
    id: "D-COM-1",
    skill: "communication",
    prompt: "An executive asks for status mid-incident. What is the best answer?",
    options: [
      { id: "a", label: "A full technical timeline of every alert", feedback: "Too much detail for the audience." },
      { id: "b", label: "What is confirmed, what is contained, what is at risk, and the next decision point", feedback: "Correct. Impact and decisions, not raw telemetry." },
      { id: "c", label: "\"We are still investigating\"", feedback: "That gives the executive nothing to act on." },
    ],
    correctId: "b",
    explanation: "Brief in four parts: confirmed, contained, at risk, next decision.",
  },
  {
    id: "D-CLD-1",
    skill: "cloud",
    prompt: "An access key was committed to a public repo. What is the first action?",
    options: [
      { id: "a", label: "Delete the repo", feedback: "You destroy evidence and the key may already be used." },
      { id: "b", label: "Disable the key, then review its activity and permissions", feedback: "Correct. Stop the exposure, then scope what it did." },
      { id: "c", label: "Rotate the key and close the ticket", feedback: "Rotation alone misses activity already performed." },
    ],
    correctId: "b",
    explanation: "Disable first, then scope. Review what the key accessed and whether persistence was created.",
  },
];

export const DRILL_QUESTION_BY_ID: Record<string, DrillQuestion> = Object.fromEntries(
  DRILL_QUESTIONS.map((question) => [question.id, question]),
);

/** Pick a short set weighted toward the weakest skills, with variation between attempts. */
export function pickDrillQuestions(learning: LearningState, count = 5): DrillQuestion[] {
  const gaps = skillGaps(learning);
  const order = gaps.map((gap) => gap.skill).filter((skill) => DRILL_QUESTIONS.some((question) => question.skill === skill));
  const fallbackOrder = Array.from(new Set(DRILL_QUESTIONS.map((question) => question.skill)));
  const skills = order.length ? order : fallbackOrder;
  const offset = (learning.drillResults?.length ?? 0) % Math.max(1, DRILL_QUESTIONS.length);
  const picked: DrillQuestion[] = [];
  const used = new Set<string>();

  let cursor = 0;
  while (picked.length < count && cursor < skills.length * 6) {
    const skill = skills[cursor % skills.length];
    const candidates = DRILL_QUESTIONS.filter((question) => question.skill === skill && !used.has(question.id));
    if (candidates.length > 0) {
      const question = candidates[(offset + cursor) % candidates.length];
      picked.push(question);
      used.add(question.id);
    }
    cursor += 1;
  }

  if (picked.length < count) {
    for (const question of DRILL_QUESTIONS) {
      if (picked.length >= count) break;
      if (!used.has(question.id)) {
        picked.push(question);
        used.add(question.id);
      }
    }
  }

  return picked;
}

export function scoreDrill(answers: Record<string, string>, questions: DrillQuestion[], completedAt: string): DrillResult {
  const bySkill: DrillResult["bySkill"] = {};
  let correct = 0;
  for (const question of questions) {
    const isCorrect = answers[question.id] === question.correctId;
    if (isCorrect) correct += 1;
    const current = bySkill[question.skill] ?? { correct: 0, total: 0 };
    bySkill[question.skill] = { correct: current.correct + (isCorrect ? 1 : 0), total: current.total + 1 };
  }
  const total = questions.length;
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const weakest = Object.entries(bySkill)
    .filter(([, value]) => value.correct < value.total)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0]?.[0];

  return {
    id: `DRL-${Date.now().toString(36)}`,
    completedAt,
    correct,
    total,
    score,
    bySkill,
    weakestSkill: weakest,
    answers,
    questionIds: questions.map((question) => question.id),
  };
}
