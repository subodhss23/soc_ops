// Aegis SOC — assessment and readiness scoring.
// Scenario questions only: no trivia, no hints in assessment mode.

import type { AssessmentAnswer, AssessmentQuestion, AssessmentResult, LearningState } from "./types";

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    id: "Q1",
    skill: "triage",
    scenario: "Alert triage · 42% confidence",
    prompt: "A critical alert has 42% confidence and an approved IT management tool as the parent. What is the first move?",
    options: [
      { id: "a", label: "Close it as benign because confidence is below 50%", feedback: "Confidence is not a disposition. You need evidence." },
      { id: "b", label: "Pivot to the command line and parent evidence before deciding", feedback: "Correct. Low confidence calls for a focused evidence pivot." },
      { id: "c", label: "Isolate the host immediately because severity is critical", feedback: "Too aggressive. You would cause business impact on an unconfirmed signal." },
      { id: "d", label: "Escalate to an incident without reading the alert", feedback: "Escalation without evidence creates noise and slows the team." },
    ],
    correctId: "b",
    explanation: "Severity sets urgency. Confidence sets how much investigation is needed before action.",
  },
  {
    id: "Q2",
    skill: "process",
    scenario: "Process ancestry · execution chain",
    prompt: "Which parent-child pair is the strongest signal of malicious execution?",
    options: [
      { id: "a", label: "explorer.exe → chrome.exe", feedback: "Normal user behavior." },
      { id: "b", label: "services.exe → svchost.exe", feedback: "Normal Windows service behavior." },
      { id: "c", label: "WINWORD.EXE → powershell.exe with an encoded command", feedback: "Correct. A document reader spawning an encoded script host is a classic execution chain." },
      { id: "d", label: "explorer.exe → notepad.exe", feedback: "A normal user action." },
    ],
    correctId: "c",
    explanation: "The parent-child relationship is the signal. Office spawning an encoded script host is high-signal.",
  },
  {
    id: "Q3",
    skill: "containment",
    scenario: "Containment · critical host",
    prompt: "You are about to isolate a critical finance workstation with an active C2 callback. What happens first?",
    options: [
      { id: "a", label: "Collect volatile evidence, then isolate", feedback: "Correct. Preserve memory and autoruns while keeping the management channel available." },
      { id: "b", label: "Reimage the host immediately", feedback: "You may destroy evidence and still miss persistence or stolen credentials." },
      { id: "c", label: "Wait for the user to finish their work", feedback: "An active callback on a critical host is urgent." },
      { id: "d", label: "Block the destination and leave the host online", feedback: "Blocking helps, but the host may still be compromised." },
    ],
    correctId: "a",
    explanation: "Collection is fast and read-only. Contain the risk while preserving the evidence needed for eradication.",
  },
  {
    id: "Q4",
    skill: "hunting",
    scenario: "Threat hunt · beacon pattern",
    prompt: "What makes a query a hunt rather than a broad search?",
    options: [
      { id: "a", label: "It returns the largest possible number of rows", feedback: "Volume is not a finding." },
      { id: "b", label: "It is saved with a descriptive name", feedback: "Saving helps repeatability but does not define the hunt." },
      { id: "c", label: "It tests a specific behavior with a scope and a decision", feedback: "Correct. The hypothesis and decision make it a hunt." },
      { id: "d", label: "It uses the longest time range available", feedback: "A wide range often creates more noise." },
    ],
    correctId: "c",
    explanation: "Start with the behavior and the decision. The query is the instrument, not the goal.",
  },
  {
    id: "Q5",
    skill: "identity",
    scenario: "Identity response · stolen sessions",
    prompt: "A macOS infostealer accessed browser sessions. The endpoint is isolated. What else must you do?",
    options: [
      { id: "a", label: "Nothing; isolation closes the exposure", feedback: "Stolen tokens can outlive the endpoint isolation." },
      { id: "b", label: "Revoke sessions and reset the credential", feedback: "Correct. Stolen browser tokens and the password are both compromised." },
      { id: "c", label: "Close the case as contained", feedback: "The identity exposure is still active." },
      { id: "d", label: "Wait for the user to report suspicious activity", feedback: "You already have evidence of credential access." },
    ],
    correctId: "b",
    explanation: "Endpoint containment does not invalidate stolen sessions. Revoke access and reset the credential.",
  },
  {
    id: "Q6",
    skill: "incident-command",
    scenario: "Ransomware · double extortion",
    prompt: "A ransom note points to a leak site and claims 18 GB was stolen. What comes before recovery?",
    options: [
      { id: "a", label: "Restore from the newest backup immediately", feedback: "The backup must be verified as clean and immutable." },
      { id: "b", label: "Contain spread, protect backups, preserve evidence, and scope data theft", feedback: "Correct. Double extortion is both availability and data breach." },
      { id: "c", label: "Open a payment negotiation channel", feedback: "Do not pay. Preserve evidence and engage legal." },
      { id: "d", label: "Reimage every server in the datacenter", feedback: "Too broad and destructive without scope." },
    ],
    correctId: "b",
    explanation: "Containment, backup protection, evidence, and data-theft scope come before recovery or negotiation.",
  },
  {
    id: "Q7",
    skill: "cloud",
    scenario: "AI agent · prompt injection",
    prompt: "An AI assistant posted company documents to an unknown webhook. What do you preserve first?",
    options: [
      { id: "a", label: "Image the user's laptop", feedback: "The endpoint may be clean. The gateway holds the decision path." },
      { id: "b", label: "The prompt, retrieved data, tool calls, and connector scopes", feedback: "Correct. The AI gateway and connector explain what left and why." },
      { id: "c", label: "Purge the vendor email immediately", feedback: "Preserve the source first; purging can destroy evidence." },
      { id: "d", label: "Block the webhook and close the alert", feedback: "Blocking helps, but you still need the exposure scope." },
    ],
    correctId: "b",
    explanation: "AI incidents live in the gateway and connector logs, not only on the endpoint.",
  },
  {
    id: "Q8",
    skill: "soar",
    scenario: "SOAR · approval gate",
    prompt: "A playbook is waiting at an approval gate before isolating a production server. What is the right action?",
    options: [
      { id: "a", label: "Approve automatically; the playbook is trusted", feedback: "Automation still needs a human decision for destructive steps." },
      { id: "b", label: "Cancel the run and work manually", feedback: "You lose the step-level audit trail and automation benefit." },
      { id: "c", label: "Review the scope, evidence, and blast radius, then approve or reject", feedback: "Correct. The gate exists for an accountable human decision." },
      { id: "d", label: "Ignore the gate and wait for the timeout", feedback: "A timeout is not a decision." },
    ],
    correctId: "c",
    explanation: "Approval gates are the human control on destructive automation. Decide with evidence and record the rationale.",
  },
];

export const ASSESSMENT_QUESTION_BY_ID: Record<string, AssessmentQuestion> = Object.fromEntries(
  ASSESSMENT_QUESTIONS.map((question) => [question.id, question]),
);

export function scoreAssessment(answers: Record<string, AssessmentAnswer>, completedAt: string): AssessmentResult {
  let correct = 0;
  const bySkill: AssessmentResult["bySkill"] = {};
  const confidence: AssessmentResult["confidence"] = {};
  let highConfidenceWrong = 0;
  let lowConfidenceCorrect = 0;

  for (const question of ASSESSMENT_QUESTIONS) {
    const answer = answers[question.id];
    const isCorrect = answer?.optionId === question.correctId;
    if (isCorrect) {
      correct += 1;
      if (answer?.confidence === "low") lowConfidenceCorrect += 1;
    } else if (answer?.confidence === "high") {
      highConfidenceWrong += 1;
    }
    const current = bySkill[question.skill] ?? { correct: 0, total: 0 };
    bySkill[question.skill] = { correct: current.correct + (isCorrect ? 1 : 0), total: current.total + 1 };
    if (answer) confidence[question.id] = answer.confidence;
  }

  const total = ASSESSMENT_QUESTIONS.length;
  const score = Math.round((correct / total) * 100);
  const weakest = Object.entries(bySkill)
    .filter(([, value]) => value.correct < value.total)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0]?.[0];

  const calibration = highConfidenceWrong >= 2
    ? "overconfident"
    : lowConfidenceCorrect >= 2
      ? "underconfident"
      : highConfidenceWrong === 1
        ? "mixed"
        : "well calibrated";

  const readiness = score >= 85
    ? "Tier 1 assessment passed"
    : score >= 70
      ? "Tier 1 candidate · targeted practice"
      : score >= 50
        ? "Foundations building"
        : "Guided practice recommended";

  return {
    id: `ASM-${Date.now().toString(36)}`,
    completedAt,
    correct,
    total,
    score,
    bySkill,
    confidence,
    calibration,
    readiness,
    weakestSkill: weakest,
    answers,
  };
}

export function readinessScore(learning: LearningState, pathSkillIds: string[]): number {
  if (pathSkillIds.length === 0) return 0;
  const evidence = pathSkillIds.reduce((sum, skill) => sum + Math.min(3, learning.skills[skill] ?? 0), 0);
  const skillCoverage = (evidence / (pathSkillIds.length * 3)) * 100;
  const assessment = learning.assessmentResults?.[0]?.score ?? 0;
  return Math.max(0, Math.min(100, Math.round(assessment > 0 ? skillCoverage * 0.55 + assessment * 0.45 : skillCoverage * 0.8)));
}
