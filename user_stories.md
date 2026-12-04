# Aegis SOC — User Stories

**Purpose:** the people, the journeys, and the acceptance criteria behind the console. Product thesis and design direction live in [`prompts.md`](prompts.md); module specs live in [`design.md`](design.md).

---

## 1. Personas

| Persona | Context | Job to be done | What success feels like |
|---|---|---|---|
| **Maya — career switcher** (primary) | 4 years in IT support, studying for a SOC role, no incident ownership | "Let me do the job before someone pays me to do it." | She closes a real alert with evidence and can explain why in an interview. |
| **Dev — Tier 1 analyst** | 14 months in a SOC, 120 alerts a shift, measured on dispositions | "Let me practice the parts my queue never lets me slow down for." | His close notes get shorter and more defensible. |
| **Rae — IR lead / trainer** | Owns onboarding for six analysts | "Show me the team can handle ransomware before it happens." | She has readiness evidence and a practiced playbook. |
| **Sam — the demo visitor** | Curious, evaluating, no account | "Show me the product in 90 seconds." | The console opens, the guide works, and nothing asks for a credit card. |

---

## 2. First-run journey — "the first shift"

**Goal:** get a new learner from landing page to a defensible alert disposition in under ten minutes.

1. Lands on `/login`.
2. Picks **Demo Analyst** or **Alex Mercer**; the password is prefilled and labelled as simulation-only.
3. Arrives on `/learn`. Onboarding asks three questions (role, experience, time).
4. Receives a first mission with an outcome, why-now, success criteria, steps, and hints.
5. Opens the console. The Mission Dock is visible with step 1.
6. Opens the Alert Queue. Reads the alert drawer. Pivots to the endpoint.
7. Closes the alert with a disposition and a note.
8. The mission step validates from the actual action. The debrief shows a strength, one correction, and a next drill.
9. Can restart the guide or open the academy.

**Acceptance**

- [ ] Onboarding takes three answers, no more.
- [ ] The first mission is one primary action, not a wall of choices.
- [ ] The Mission Dock shows the current step on every console screen.
- [ ] A step only completes when the real console action happens.
- [ ] The debrief explains the correction, not only pass/fail.
- [ ] No real credentials are required.

---

## 3. Alert triage journey — "the queue"

**Goal:** work a high-severity alert from queue to disposition without losing the evidence trail.

1. Opens `/alerts`; the default view is **All open**, sorted by severity and SLA.
2. Filters or searches for a host, technique, or severity.
3. Opens the alert drawer.
4. Reads **why this fired**, detection logic, triggering event, confidence, and SLA.
5. Pivots to the endpoint, process, user, hash, IP, or domain.
6. Decides: triage, escalate, close, assign, or flag.
7. Closing requires a disposition. A malicious close as benign triggers a coaching review and reduces quality.
8. The audit log records the action.

**Acceptance**

- [ ] Queue shows severity, confidence, source, ATT&CK, SLA, owner, and status.
- [ ] The drawer shows evidence before recommendation.
- [ ] Every pivot opens the right entity.
- [ ] Disposition is required to close.
- [ ] Wrong benign closes produce a coaching review.
- [ ] Keyboard flow works: `J/K`, `Enter`, `T`, `E`, `Esc`.
- [ ] Bulk actions are audited.

---

## 4. Endpoint investigation journey — "the process tree"

**Goal:** determine whether a suspicious process is malicious and take the smallest safe action.

1. Opens an endpoint from the queue, fleet, or command palette.
2. Reads risk, agent state, exposure, and why the host matters.
3. Opens the process tree; the malicious branch is highlighted.
4. Inspects command line, decoded PowerShell, parent lineage, hashes, signer, prevalence, VT-style score, network, files, registry, and modules.
5. Decides: kill, quarantine, isolate, collect forensics, block hash/IP/domain, or open a live response shell.
6. Confirmation states the blast radius and reversibility.
7. Action status is visible and recorded in the audit ledger.

**Acceptance**

- [ ] The process tree highlights the malicious branch without hiding benign ancestry.
- [ ] Every response action has a confirmation and a blast-radius statement.
- [ ] Isolation does not imply the sensor is unavailable; the copy says so.
- [ ] Live response is audited and marked as a session.
- [ ] The endpoint timeline merges process, network, file, identity, and detection events.

---

## 5. Incident command journey — "the workbench"

**Goal:** take a correlated case from alert to contained, eradicated, and closed with a root cause.

1. Opens an incident from the list or a linked alert.
2. Reads the narrative, business impact, scope, SLA, and recommended playbook.
3. Works the attack graph or storyline to understand the chain.
4. Assigns an owner, runs the playbook, approves gated steps.
5. Contains assets, resets identities, preserves evidence.
6. Adds notes and tasks; every action is audited.
7. Closes with classification, root cause, lessons learned, and a generated debrief.

**Acceptance**

- [ ] Incident tabs cover overview, attack graph, storyline, assets, alerts, playbook, notes, evidence, response, activity.
- [ ] Gated playbook steps require approval.
- [ ] Containment is reflected in the response ledger.
- [ ] Closing requires a root cause and classification.
- [ ] The debrief is generated from the case, not a static template.

---

## 6. Hunt journey — "the hypothesis"

**Goal:** test a hypothesis across telemetry and turn it into a detection or a case.

1. Opens `/hunt`.
2. Writes a KQL-shaped query or picks a template.
3. Runs it; sees scanned/matched counts and elapsed time.
4. Reviews results, exports CSV, or pivots to an entity.
5. Saves the hunt or promotes it to a detection.
6. The hunt is recorded in recent queries.

**Acceptance**

- [ ] Queries are deterministic and local.
- [ ] Invalid syntax returns a useful error, not a blank page.
- [ ] Results show source, severity, host, user, process, event, and message.
- [ ] Export produces a real CSV.
- [ ] A saved hunt is resumable.

---

## 7. Learning journeys

### 7.1 Guided lesson

- One concept, one live example, one retrieval check, one completion action.
- Wrong answers explain the mechanism and let the learner retry.
- Completion awards skill evidence and an interview sentence.

### 7.2 Shadow replay

- 4–5 frames with one decision pause.
- Replay never mutates live state.
- Completion produces a takeaway, a correction, and an interview sentence.

### 7.3 Readiness assessment

- Eight scenarios, no hints, no step checklist.
- Confidence required before each answer.
- Results show score, calibration, skill breakdown, weakest skill, and history.
- Assessment is separate from daily mission play.

### 7.4 Adaptive drill

- Five questions weighted to the weakest skill.
- Instant feedback with the reason and why the distractor fails.
- Correct answers add skill evidence.
- The next session reweights toward what is still weak.

### 7.5 Portfolio

- One click exports a Markdown portfolio: profile, path, readiness, skills, assessments, missions, lessons, replays, tool mapping, interview statements.
- The learner can show it to an employer.

**Acceptance**

- [ ] The portfolio is generated from real completed evidence.
- [ ] No mission counts as complete from a page visit alone.
- [ ] Assessment calibration is visible, not just the score.
- [ ] Drills never change the assessment score.

---

## 8. Demo and guide journey

**Goal:** understand the product in 90 seconds without creating an account.

1. Opens the login page; reads the telemetry transcript and the pitch.
2. Enters as Demo Analyst.
3. The Guide button opens a 17-stop path.
4. **Show me** locates the real control.
5. The guide is dismissible, resumable, and never blocks the target.
6. Ends with two next actions: restart the path or open the academy.

**Acceptance**

- [ ] Guide works on every console screen.
- [ ] The target is scrolled into view and outlined.
- [ ] The guide card never covers the target.
- [ ] Mobile uses a bottom sheet with thumb-reachable Next.
- [ ] The guide does not mutate state.

---

## 9. Paywall and billing journey (production)

1. Learner completes Day 3.
2. A calm paywall explains what is included, the price, and how to restore access.
3. Google sign-in creates the account; Stripe Checkout handles payment.
4. The webhook updates entitlement; the app unlocks the full path.
5. The learner can manage or cancel in the Stripe portal.

**Acceptance**

- [ ] Paid routes are gated server-side, not only in the client.
- [ ] The paywall is not a dark pattern: no fake countdown, no hidden cancel.
- [ ] Progress survives the paywall.
- [ ] The free demo and sandbox remain available.
- [ ] A failed payment produces a clear state, not a locked-out loop.

---

## 10. Story map

| Journey | Notice | Orient | Investigate | Decide | Act | Document |
|---|---|---|---|---|---|---|
| First shift | Dashboard | Learn | Alert drawer | Disposition | Close | Debrief |
| Triage | Queue | Alert | Pivots | Verdict | Close/escalate | Note + audit |
| Endpoint | Endpoint | Process tree | Deep tabs | Malicious? | Contain | Audit ledger |
| Incident | Incident | Storyline | Attack graph | Playbook | Contain | Debrief |
| Hunt | Hypothesis | Query | Results | Promote | Save detection | Recent hunts |
| Academy | Day plan | Objectives | Console | Complete | Debrief | Portfolio |
| Paywall | Day 3 limit | Plans | Compare | Subscribe | Checkout | Receipt |

---

## 11. Failure journeys

| Failure | What should happen | What must not happen |
|---|---|---|
| Closing a malicious alert as benign | Coaching review, quality score drops, debrief explains the miss | Silent success |
| Isolating the wrong host | Confirmation names the blast radius; action is reversible if supported | Irreversible surprise |
| Running a playbook with a gated step | Step pauses for approval | Auto-approval |
| Invalid hunt query | Inline error with the failing token | Blank screen |
| Corrupt localStorage | Falls back to the deterministic seed | Crash loop |
| Paywall checkout failure | Clear error, retry, support path | Locked account with no explanation |
| Mobile table too wide | Table scrolls inside its container | Page-level horizontal scroll |
| Reduced motion enabled | No confetti/parallax; state still clear | Motion forced |

---

## 12. Non-functional stories

- As a learner, I want the app to open in under three seconds locally so I can practice in short sessions.
- As a learner, I want my work to survive a refresh so I do not lose a shift.
- As a trainer, I want deterministic scenarios so two analysts see the same case.
- As a security reviewer, I want no real telemetry, no real credentials, and no secrets in the client.
- As a keyboard user, I want the command palette and queue navigation to work without a mouse.
- As a mobile user, I want triage and reading to work at 390px even if deep forensics needs a desktop.
- As a maintainer, I want one command to run and one command to verify the build.
