# Aegis SOC — Product Requirements & Release Plan

**Document type:** PRD / release plan
**Version:** 2.4
**Status:** Building the learning platform
**Owner:** Product & Security Engineering

---

## 0. Primary customer

**60% of customers are people who have never used a professional SOC platform.**

They are not looking for another dashboard. They are paying to become employable, confident, and fluent in the tools employers name in interviews:

- CrowdStrike Falcon
- SentinelOne Singularity
- Palo Alto Cortex XSIAM/XDR
- Splunk / Microsoft Sentinel
- SOAR and incident-response workflows

The product promise is:

> **Spend time here, and you can do the job — and talk about the job — with the fluency of someone who has worked a real SOC shift.**

That means the platform must teach:

1. What a SOC is and how the work flows.
2. What to do next, without requiring prior navigation knowledge.
3. How to investigate and decide, not just click.
4. How the same work maps to the tools employers use.
5. How to explain the work in an interview and show evidence of it.

### Product hierarchy

The learning platform serves three progressive roles:

| Stage | Outcome | Proof |
|---|---|---|
| **SOC Analyst (Tier 1)** | Triage a queue, read evidence, write a defensible close | Completed first-shift missions, accuracy, portfolio |
| **Level 2 Analyst** | Investigate process/identity/network evidence, hunt, contain precisely | Hunts, detections, containment precision, case work |
| **IR Lead** | Command an incident, run SOAR, coordinate containment and recovery | Incident command, playbook execution, close-out, debrief |

### The core reframe

The console is the lab. The **mission** is the teacher.

The product is not a course player with a simulated dashboard attached. It is a guided apprenticeship inside a realistic console.

---

## 1. Summary

Build a local-first SOC simulator that teaches end-to-end security operations: alert triage, endpoint/process forensics, incident response, threat hunting, detection engineering, SOAR automation, threat intelligence, and shift documentation. The experience must be credible enough that 30 days of 8-hour shifts builds transferable muscle memory for CrowdStrike Falcon, SentinelOne Singularity, and Palo Alto Cortex XSIAM/XDR.

The product also includes a first-class guided onboarding layer for the Demo Analyst, a sandbox detonation workflow, an audited live response shell, and a six-lane incident attack graph.

### Problem

- Entry-level SOC training is dominated by videos and multiple-choice quizzes.
- New analysts freeze at the real console: too many alerts, unclear severity, no safe place to contain the wrong host.
- Tool certifications teach features, not the judgment loop: *what fired, why, what to check, what to do, what to write*.
- Existing labs are either too shallow (fake screenshots) or too heavy (deploy a whole range).

### Solution

A browser app with a deterministic 150-endpoint enterprise, crafted multi-stage intrusions, background noise, and a 30-day curriculum whose objectives are verified by real actions in the console. Mistakes are safe but scored. Every investigation produces a documented outcome.

---

## 2. What we are building next — Learning Platform v2.0

### 2.1 The learning model

```
Path  →  Shift  →  Mission  →  Step
Role     Theme      Outcome      Action
```

- **Path:** SOC Analyst → Level 2 → IR Lead.
- **Shift:** a themed block such as “Day 1: First shift on the queue.”
- **Mission:** one assigned outcome, 3–10 minutes, validated from real actions.
- **Step:** one observable action in the console.
- **Modes:** Guided (full scaffolding), Assisted (goal + hints), Solo (assessment), plus free play.

### 2.2 First 10 minutes

1. Ask three questions: target role, experience level, available time.
2. Build a path and select a learning mode:
   - no experience → Guided
   - some IT/security → Assisted
   - working analyst → Solo
3. Assign the first mission from a named shift lead.
4. Put the learner in the real console with a persistent Mission Dock.
5. Validate the actions, then show a debrief with:
   - what they did well
   - the one correction that matters
   - the next drill
   - an interview-ready sentence

### 2.3 Surfaces

| Surface | Purpose |
|---|---|
| `/learn` Mission Control | Today, current mission, next three missions, skills, path, portfolio |
| Mission Dock | Persistent “what do I do now?” on every console screen |
| Mission brief | Outcome, why now, steps, success criteria, hints |
| Flight recorder / debrief | Decision timeline, evidence quality, correction, next drill |
| Skill profile | Evidence-based readiness, not XP alone |
| Tool translation | How each simulation action maps to Falcon, Singularity, XSIAM, Splunk, Sentinel |
| Portfolio | Completed missions and interview-ready explanations |

### 2.4 What “guided listen / guided task” means here

- **Guided lesson:** a 90-second concept with one live example and one retrieval question.
- **Guided task:** the learner performs the real action with a step, hint, and target highlight.
- **Guided shift:** a sequence of missions that tells a realistic story.
- **Assessment:** a new scenario with no hints and a scored debrief.

The existing guided demo remains the **interface orientation**. Missions become the **learning loop**.

### 2.5 What is in the first implementation

- A `/learn` Mission Control home.
- Onboarding for role, experience, and time budget.
- Three role paths: SOC Analyst, Level 2, IR Lead.
- Eleven missions with real validation keys and hints.
- Guided lessons with retrieval checks and shadow replays with pause points.
- Ransomware double-extortion and AI-agent data-exposure threat packs across alerts, incidents, detections, IOCs, lessons, and replays.
- Persistent Mission Dock across the console.
- Mission completion, skill evidence, debrief, and interview evidence.
- Tool translation cards and portfolio.
- Default landing changed to `/learn` for new learners.
- The existing sandbox, live shell, attack graph, hunt, playbooks, and academy remain available.

### 2.6 Next steps after this build

1. ~~Add guided lessons and Shadow replays for the first five concepts.~~ **Shipped for six concepts and four replays.**
2. ~~Add diagnostic scenario scoring.~~ **Readiness assessment shipped.** Next: adaptive mission selection.
3. Add assessment mode with no hints and confidence calibration.
4. Add trainer authoring for missions and cohort assignment.
5. Add portfolio export and interview brief generation.
6. Add optional narrated audio for guided lessons.
7. Add employer-facing evidence: completed investigation summaries, tool mapping, and readiness report.

---

## 3. Goals

| Goal | Measure |
|---|---|
| Make the first 10 minutes obvious | 90% of new learners start and complete their first mission without asking where to go |
| Teach the triage loop | 90% of learners can triage a critical alert unaided after Day 3 |
| Teach endpoint forensics | Process tree, lineage, hash, network, and persistence understood by Day 7 |
| Teach incident command | Full contain → eradicate → recover → close flow by Day 21 |
| Teach hunting/SOAR | Query and playbook fluency by Day 30 |
| Enforce tool progression | EDR/XDR in Week 1; **mandatory SIEM hunting/detections in Week 2**; **SOAR from the Week 2 assessment through Weeks 3–4**; neither can be skipped to complete the academy |
| Feel professional | UI quality comparable to a commercial security console |
| Career fluency | Learners can explain their decisions using Falcon, Singularity, XSIAM, Splunk, and Sentinel vocabulary |
| Portfolio evidence | Every completed mission produces a debrief and an interview-ready explanation |
| Zero-friction setup | `npm install && npm run dev`, no backend |

### Non-goals (v1)

- Real telemetry ingestion or EDR agent.
- Multi-user collaboration, RBAC, SSO.
- Certification or proctoring.
- Mobile-first investigation (responsive support only).
- Custom scenario authoring UI.

---

## 4. Personas & primary jobs

1. **Career switcher** — "Show me what a real SOC shift looks like and tell me if I'm ready."
2. **Tier 1 analyst** — "Help me clear this queue without missing the one that matters."
3. **Tier 2 analyst** — "Let me follow this process tree and prove what happened."
4. **IR lead** — "Give me the scope, the containment plan, and the audit trail."
5. **Trainer** — "Show me skill coverage and where this learner is weak."

---

## 5. Scope

### P0 — Must ship

| # | Epic | Requirements |
|---|---|---|
| 1 | Console shell | Sidebar, top bar, clock, command palette, toasts, theme, responsive layout, keyboard shortcuts |
| 2 | Auth & profile | Mock SSO, analyst profiles, switch analyst, persisted session |
| 3 | Deterministic seed | 150 endpoints, 60 users, 325+ alerts, 28 incidents, 46 rules, 66 IOCs, 41 CVEs, email/identity/network/cloud/AI events |
| 4 | Dashboard | KPIs, volume chart, severity mix, priority worklist, ATT&CK strip, fleet health, live feed, academy card |
| 5 | Alert queue | Faceted filters, saved views, bulk actions, SLA, assignee, sorting |
| 6 | Alert investigation | Why-it-fired, entities, telemetry, process context, notes, disposition, escalate |
| 7 | Endpoint workspace | Overview, processes, timeline, network, files, autoruns, users, software, vulns, detections, history |
| 8 | Process deep-dive | Ancestry, command line, hashes, signature, prevalence, network/files/registry, MITRE, explanation, actions |
| 9 | Response actions | Kill, quarantine, isolate/release, block hash/IP/domain, collect package, identity action; confirmations, async status, ledger, audit |
| 10 | Incidents | List + workbench (overview, storyline, assets, alerts, playbook, notes, evidence, response, activity), close flow |
| 11 | Hunt | Query language, templates, histogram, results, event drawer, saved hunts, promote to rule |
| 12 | Detections | Library, editor, test, toggle, ATT&CK coverage |
| 13 | SOAR | Playbook library, step visual, run, approvals, execution history |
| 14 | Intel | IOC table + enrichment drawer + pivot/block |
| 15 | Vulnerabilities | CVE inventory, prioritization, asset linkage, actions |
| 16 | Identity / Email / Network | Event tables, detail drawers, core response actions |
| 17 | Academy | 30 days, 4 weeks, sequential unlock, 8-hour structure, objectives verified by actions, scoring, debrief |
| 18 | Scoring & readiness | XP, disposition accuracy, containment precision, coverage, streak, levels |
| 19 | Reports | Shift handover, metrics, coverage, after-action, CSV export, print |
| 20 | Persistence | Versioned localStorage, hydration, reset, quota handling |
| 21 | Documentation | design.md, architecture.md, installation.md, prd.md, README |
| 22 | Guided demo | Demo Analyst invitation, 17-step guided path, per-route screen reference, target highlighting, progress persistence, mobile treatment |
| 23 | Sandbox | Detonation queue and report: verdict, behavior chain, artifacts, network, signatures, ATT&CK, IOCs, block/intel/pivot actions |
| 24 | Live response | Audited simulated remote shell with process, network, system, file, and history commands |
| 25 | Attack graph | Six-lane incident graph reconstructed from entities, process lineage, callbacks, and linked alerts |
| 26 | Live shift data | Deterministic batches at 10m, 30m, then every 45m: alerts, incidents, endpoints, events, network, email, identity, vulnerabilities, detection hits |
| 27 | Learning platform | `/learn` Mission Control, onboarding, three role paths, missions with real validation, Mission Dock, guided lessons, shadow replays, skill evidence, debriefs, tool translation, portfolio |
| 28 | Ransomware + AI threat packs | Double-extortion ransomware and AI-agent data exposure across alerts, incidents, detections, IOCs, playbooks, lessons, and replays |
| 29 | Readiness assessment + portfolio | No-hint scenario assessment, confidence calibration, readiness profiles, Markdown portfolio export |
| 30 | Adaptive path + skill drills | Next-best-action engine, skill radar, weighted rapid drills with instant feedback |
| 31 | List pagination + readability | Every list is paged at 20 rows; brighter dark-mode text; centered radial scores |

### P1 — Delivered or deferred

- Global search across entities.
- Saved views and saved hunts.
- Bulk incident assignment.
- Notification center.
- Command-line decode preview.
- Guided lessons and shadow replays.
- Adaptive mission selection and assessment mode.
- Trainer authoring and cohort assignment.
- ~~Attack graph in incident workbench.~~ **Shipped.**
- ~~Demo mode with accelerated clock.~~ **Guided demo shipped.**
- Light theme polish.
- Export investigation summary.

### P2 — Later

- Scenario authoring.
- LLM coach.
- Backend persistence and team collaboration.
- Sound design.
- Additional crafted threat campaigns.

---

## 6. Key user stories

### First mission (novice)
> As someone who has never used a SOC platform, I can sign in, answer three questions, and start a mission without knowing anything about the console.

**Acceptance**
- The default post-login destination is Mission Control, not the raw dashboard.
- Onboarding asks target role, experience, and time budget.
- The first mission is assigned by a named shift lead with a clear outcome, why-now, steps, and success criteria.
- A Mission Dock remains visible on every console screen.
- Completing the mission produces a debrief and a next action.

### Career path
> As a learner, I can see how the work I am doing maps to SOC Analyst, Level 2, and IR Lead responsibilities.

**Acceptance**
- Three role paths are visible.
- Missions award evidence for named skills.
- Completed missions produce interview-ready explanations.
- Tool translation maps the work to Falcon, Singularity, XSIAM, Splunk, and Sentinel.

### Readiness assessment
> As a learner, I can test my judgment without hints and understand whether my confidence matches my accuracy.

**Acceptance**
- Eight scenario questions across the core skills.
- No hints or immediate feedback during the assessment.
- Every answer requires a confidence rating.
- Results show score, readiness, skill breakdown, calibration, weakest skill, and history.
- Assessment evidence is included in the portfolio.

### Portfolio export
> As a learner, I can export evidence of what I have done and what I can explain.

**Acceptance**
- Markdown download includes profile, path, readiness, skills, assessments, missions, lessons, replays, tool mappings, and interview statements.
- Export is available from Mission Control and the assessment result.
- No server or external dependency is required.

### Guided lesson
> As a novice, I can learn one concept in two minutes with a live example and check my understanding before doing the task.

**Acceptance**
- A lesson has a clear concept, why, live example, evidence chips, and retrieval question.
- Wrong answers get specific feedback; the lesson finishes on the correct answer.
- Completion awards skill evidence and an interview-ready sentence.

### Shadow replay
> As a learner, I can watch an analyst handle a real case, pause at a decision point, and understand why the decision was made.

**Acceptance**
- The replay has timestamped frames, evidence, analyst actions, and at least one pause point.
- Auto-play stops at the question; feedback explains the correct choice.
- Completion adds the replay to the portfolio and skill profile.

### Alert triage
> As a Tier 1 analyst, I can open an alert, see why it fired, inspect the host and process, assign it to myself, and close it with a defensible disposition in under three minutes.

**Acceptance**
- Alert shows severity, confidence, source, ATT&CK, SLA, entities.
- Drawer exposes detection logic and raw event.
- One click to endpoint/process/user.
- Closing requires a disposition; malicious closed benign triggers coaching.
- Every action is audited.
- `J/K/Enter/T/E` keyboard flow works.

### Endpoint forensics
> As a Tier 2 analyst, I can determine whether a suspicious process is malicious by inspecting its ancestry, command line, signature, prevalence, network, and file activity.

**Acceptance**
- Process tree marks malicious branches from seed ground truth.
- Process detail includes all fields listed in design §5.5.
- Parent chain navigable; children clickable.
- Network and file tabs show realistic destinations and paths.
- Actions available with confirmation.
- Deep data deterministic across reloads.

### Incident command
> As an IR lead, I can take an escalated incident, review the storyline, run a containment playbook, isolate the right assets, document root cause, and close it.

**Acceptance**
- Workbench surfaces scope, severity, owner, SLA, MITRE chain.
- Containment actions update asset status and ledger.
- Playbook steps show progress and approval gates.
- Notes persist with author and timestamp.
- Close requires classification and root cause; generates debrief.
- Incorrect containment reduces score.

### Threat hunt
> As a hunter, I can ask a question in a query language, inspect results, pivot to an entity, save the hunt, and turn it into a detection rule.

**Acceptance**
- Query supports free text, field filters, `where`, `summarize`, `sort`, `take`.
- Histogram updates; errors are friendly.
- Results capped and exportable.
- Saved hunts persist.
- Promote opens detection editor prefilled.

### Guided demo
> As a Demo Analyst, I can learn what each tab, button, table, and panel does without leaving the console.

**Acceptance**
- A first-run invitation starts the path or dismisses it.
- The path navigates the real console, highlights the target, and explains what it is and how it works.
- The learner can pause, resume, restart, skip, or use keyboard navigation.
- This screen lists the controls on every major route and can highlight them with Show me.
- Stateful guides can open an alert drawer or switch to a process tab before highlighting.

### Sandbox detonation
> As an analyst, I can detonate a hash or quarantined artifact and turn the observed behavior into a response decision.

**Acceptance**
- The report appears immediately as Analyzing, then resolves to a verdict.
- The report shows behavior offsets, dropped artifacts, network callbacks, registry changes, signatures, ATT&CK, and IOCs.
- I can block a hash, add intel, pivot to an endpoint, or hunt a callback.
- Reports are deterministic by sample hash.

### Academy
> As a learner, I can follow a 30-day plan where each day is an 8-hour shift with a briefing, concepts, hands-on objectives, and a score.

**Acceptance**
- Day 1 unlocked; completion unlocks the next.
- Objectives reference real alerts/endpoints and verify from actual actions.
- Shift clock starts/pauses; day progress ring updates live.
- Debrief explains what was missed and reveals ground truth.
- Progress, streak, and readiness persist.
- Demo skip available.

---

## 7. Functional requirements by module

### 7.1 Alert queue
- Saved views: My queue, Critical unassigned, SLA at risk, New today, All.
- Filters: severity, status, source, tactic, assignee, search, time range.
- Sort: newest, severity, SLA, confidence.
- Multi-select with bulk assign/triage/escalate/close.
- Row shows detection, host, user, technique, age, SLA state.
- Pagination or cap with count.

### 7.2 Alert drawer
- Tabs: Overview, Telemetry, Process, Related, Notes.
- Overview: description, recommendation, detection logic, trigger event, confidence, tags, ground-truth-hidden.
- Telemetry: matching events for entities.
- Related: same host/user/hash/IOC/incident.
- Notes: append-only with author/time; shift-handover flag.
- Actions: assign to me, mark triaged, escalate (creates incident or links existing), close with disposition, create IOC, run playbook.

### 7.3 Endpoint
- Fleet filters and search; isolation fast action.
- Detail tabs as listed; risk drivers; agent health; response bar.
- Isolation status visibly changes fleet and endpoint.
- Deep data: processes, network, timeline, files, autoruns, users, software, vulns, detections, response history.

### 7.4 Process
- Lineage visual with malicious path.
- Command line, decoded preview, hashes, signer, VT-style score, prevalence, first seen, execution count.
- Network/file/registry/module lists.
- MITRE chips with tactic color.
- Related alerts/incident.
- Actions and destination warnings.

### 7.5 Incidents
- List with severity/status/owner/SLA/scope.
- Workbench tabs and persistent header.
- Storyline: ordered events with icons and entity links.
- Response: inherited action runner; audit.
- Close modal enforces classification, root cause, containment confirmation; generates report.

### 7.6 Hunt & detections
- Query templates, persisted recent-query history with match counts, saved hunts with create/update/delete.
- Results with count, histogram, field facets, JSON drawer, CSV.
- Detection editor with test results, MITRE multi-select, edit, duplicate, enable/disable, simulated alert emission, and protected built-in rules.
- Coverage matrix over 14 tactics.

### 7.7 SOAR
- 12 built-in playbooks plus a custom playbook builder for phishing, ransomware, credential theft, containment, enrichment, notification.
- Visual steps with types: enrichment, condition, approval, action, manual, notification; integrations and approval gates.
- Run against an incident with step execution animation and approval interaction; cancel/retry controls.
- Enable/pause, duplicate, and delete custom playbooks; history with status, duration, trigger, and step output.

### 7.8 Intel / Vulns / Identity / Email / Network
- Consistent table → drawer pattern.
- Intel: enrichment scores, WHOIS, passive DNS, related alerts, block action.
- Vulns: CVSS/EPSS, assets, patch status, ticket/accept.
- Identity: risk, MFA, sign-ins, actions.
- Email: verdict, attachments, URLs, purge/block.
- Network: connections, DNS, beacon candidates, block.

### 7.9 Academy
- 30 days: Week 1 Foundations, Week 2 Investigation, Week 3 Response, Week 4 Mastery.
- Day page blocks: 08:00–10:00 briefing, 10:00–12:00 guided lab, 13:00–15:00 live queue, 15:00–16:00 documentation.
- 4–6 objectives/day; each verifiable.
- **Required progression:** Week 1 is EDR/XDR-led. Week 2 requires SIEM work — hunts, event-lake queries, detections, rule testing, and ATT&CK coverage — plus the first SOAR playbook. Weeks 3–4 require sustained SOAR work — playbook execution, approvals, failure handling, and automation documentation. A learner cannot complete the later days from the endpoint console alone.
- Score = objectives (60%), accuracy (20%), documentation (10%), speed (10%).
- Readiness = weighted blend across all days + skills.

### 7.10 Scoring
- XP awards: triage +10, escalate +25, correct containment +40, incident close +80, playbook run +15, hunt save +10, detection create +25, day complete +150.
- Penalties: wrong disposition −20, unnecessary isolation −30, killing benign process −25, closing incident without notes −15.
- Levels: Shadow (0), Associate (500), Analyst (1,500), Senior (4,000), Hunter (8,000), Commander (15,000).

### 7.11 Persistence
- Autosave within 300ms.
- Hydrate once; show boot state.
- Version gate; reset options.
- Quota failure non-fatal.

---

### 7.12 Guided demo
- **Guided path:** 17 steps across orientation, triage, endpoint forensics, live shell, sandbox, incident graph, hunting, and academy.
- **This screen:** route-aware control catalog with collapsible entries; every entry explains purpose and mechanism.
- **Targeting:** data-guide anchors + visibility checks + scroll-into-view + single action-colored focus outline.
- **Activation:** steps and Show me actions can open a drawer, tab, modal, or live shell before highlighting.
- **State:** progress, completion, and invitation dismissal persist in `aegis.guide.v1`; restart is available in the guide and Settings.
- **Accessibility:** focusable card, `←`/`→` navigation, Escape, aria-selected mode tabs, no page lock.
- **Responsive:** desktop side card, mobile bottom sheet, mobile navigation entry.

### 7.13 Sandbox
- Queue filters by verdict and free text; report detail covers verdict score, behavior chain, artifacts, network, registry, signatures, ATT&CK, IOCs, and guest capture.
- Detonation accepts a quarantined artifact or hash; new reports appear immediately as Analyzing and then complete.
- Actions: block hash, add to intel, open endpoint, hunt destination, block individual IOCs.

### 7.14 Live response shell
- Available from endpoint detail with a session audit marker and simulation timestamp.
- Commands: `help`, `whoami`, `hostname`, `ipconfig`/`ifconfig`, `systeminfo`, `ps`, `netstat`, `ls`/`dir`, `cat`/`type`, `history`, `clear`, `exit`.
- Reads the simulated endpoint's process, network, and file data. Never touches a real host.

### 7.15 Attack graph
- Six lanes: initial access, identity, endpoint, execution, command & control, impact.
- Nodes are derived from incident scope, crafted process lineage, malicious callbacks, and linked alerts.
- Clicking a node highlights its edges and opens an inspector with evidence and pivots.
- Missing stages are rendered as gaps and explicitly not fabricated.

### 7.16 Live shift data
- While the clock runs, inject a batch at simulation minute 10, 30, then every 45 minutes (75, 120, 165…).
- Each batch adds alerts, a linked incident, a new endpoint, event-lake records, network flows, an email, and an identity sign-in; alternating batches add a vulnerability.
- Increment detection hit counts and update source activity.
- Show one summary toast and notification; persist the batch immediately.
- Keep IDs unique across shift restarts and persist live event/network slices without duplicating the seed lake.

### 7.17 Learning platform
- `/learn` Mission Control: onboarding, current mission, next three missions, skills, tools, portfolio.
- Learning state persisted: path, mode, active mission, completed steps, completed missions, skill evidence, last debrief.
- Missions validate from real action keys, not page visits.
- Mission Dock on every console route: current step, hint, Go to step, progress.
- Mission completion awards XP, skill evidence, a debrief, and an interview sentence.
- Tool translation: Falcon RTR, Singularity Deep Visibility, XSIAM causality, Splunk SPL, Sentinel KQL.
- Learning modes: Guided, Assisted, Solo, and free play.
- Default landing is `/learn` for learners; free-play console remains one click away.

### 7.19 Readiness assessment
- Eight scenario questions with no hints and no immediate feedback.
- Confidence rating per answer; calibration compares confidence with correctness.
- Skill breakdown, readiness label, weakest skill, and attempt history.
- Results persist and contribute to the portfolio.

### 7.20 Portfolio export
- Markdown export of path, readiness, skills, assessment history, completed missions, lessons, replays, tool translations, and interview statements.
- Browser download from Mission Control and assessment results.
- No server-side dependency.

### 7.22 List pagination and readability
- Every table and list page is paged at 20 rows with previous/next and numbered pages.
- Pagination resets when a filter changes and clamps when results shrink.
- Dark-mode text uses a brighter body, muted, and faint palette for legibility on low-brightness displays.
- Radial score numbers are optically centered; the label sits inside the lower arc.

### 7.21 Adaptive path, skill radar, and drills
- Next-best-action engine ranks mission, lesson, replay, assessment, and drill from evidence, assessment, and time budget.
- The action explains *why* it was chosen, in plain language.
- The strip is compact and is suppressed when it duplicates the mission card's own CTA.
- Brand-new learners get the first mission, never an inferred gap.
- Skill radar shows coverage shape across the path; it is not a talent score.
- Drills: five questions weighted to the weakest skills, instant feedback, explanation, and skill evidence.
- Drill history persists; drills never change the assessment score.

### 7.18 Guided lessons and shadow replays
- Lessons: concept sections, a live example, one retrieval question, feedback, completion, skill evidence, and interview sentence.
- Shadow replays: timestamped frames, evidence, analyst actions, auto-play/pause, decision point, debrief, and portfolio evidence.
- Both are persistable and reachable from `/learn`; neither mutates live simulation state except through the learning completion record.
- Lesson/replay completion contributes to the path readiness and portfolio.

## 8. UX requirements

- **Speed:** route transitions < 150ms; interactions < 100ms perceived.
- **Clarity:** every page answers "what am I looking at, what changed, what should I do next".
- **Consistency:** one drawer pattern, one table pattern, one action-confirmation pattern.
- **Density:** professional console, comfortable default; compact toggle.
- **Teaching:** Mission Control, mission assignments, a persistent Mission Dock, inline explainers, empty states that coach, post-action feedback, a guided path, and a per-screen control reference that explains mechanism, not just labels.
- **Career relevance:** every mission ends with an interview-ready explanation and a tool mapping. Completion should feel like evidence toward employability, not a game score.
- **Trust:** confirmation with blast radius; audit trail for every action; no silent destructive changes.
- **Accessibility:** WCAG 2.1 AA contrast, keyboard operability, focus management, reduced motion, screen-reader labels.
- **Responsiveness:** usable at 768px; deep forensics optimized for ≥1280px.

---

## 9. Data requirements

- Fictional only; real ATT&CK IDs and realistic behaviors.
- 150 endpoints (86 Windows, 32 macOS, 24 Linux, 8 cloud).
- 60 users across 9 departments and 6 sites.
- 325+ alerts across EDR, identity, email, network, cloud, SIEM, DNS, firewall, and AI gateway.
- 28 incidents; 8 crafted multi-stage campaigns, including double-extortion ransomware and AI-agent data exposure.
- 46 detection rules with health metrics, including ransomware and AI-agent detections.
- 66 IOCs with enrichment, including ransomware leak-site, encryptor, exfiltration, prompt-injection, and AI webhook indicators.
- Dedicated ransomware and AI-agent detections, playbooks PB-013/PB-014, and ATLAS-style prompt-injection/tool-invocation mapping.
- 41 CVEs with EPSS and affected assets.
- ~2,500 unified events for hunting.
- 14 playbooks with steps and run history.
- 30 academy days × 4–6 objectives.
- 8 curated sandbox reports across the crafted campaigns, deterministic ad-hoc reports by hash, and a complete screen-guide catalog for every route.
- 17 guided-path steps covering global chrome, triage, forensics, response, sandbox, graph, hunting, and academy.
- Live shift batches at 10m, 30m, then every 45m, each containing alerts, an incident, an endpoint, events, network, email, and identity data.
- Three learning paths, eleven launch missions, eight guided lessons, six shadow replays, skill definitions, tool translations, and per-mission interview evidence.

---

## 10. Success metrics

### Product quality
- Production build passes with zero type errors.
- All routes render with no console errors.
- Every entity link resolves.
- Persistence works across refresh; reset works.
- Lighthouse performance ≥ 85 on desktop for dashboard.

### Learning platform metrics
- Time to first meaningful action < 90 seconds after sign-in.
- First mission start rate > 85% for new learners.
- First mission completion rate > 70%.
- 80% of learners can state the next action without opening the full path.
- Mission hint usage trends down across repeated skills.
- Portfolio export rate > 40% among learners who complete Week 2.

### Learning outcomes (target)
- Day 1 completion: 80% of users who start.
- Day 7 completion: 50%.
- Day 30 completion: 20%.
- Median triage time falls ≥ 40% from Day 2 to Day 10.
- Containment precision ≥ 85% by Day 21.
- 90% of completers report readiness for a Tier 1 role.

---

## 11. Milestones

| Phase | Deliverable | Status |
|---|---|---|
| M0 | Research, decisions, docs (design, architecture, installation, PRD) | ✅ |
| M1 | Scaffold, design system, shell, auth, seed foundation | ✅ Complete |
| M2 | EDR core: dashboard, alerts, endpoints, process forensics, response | ✅ Complete |
| M3 | Incidents, SOAR, hunt, detections, intel, vulns, identity/email/network | ✅ Complete |
| M4 | Academy, scoring, reports, polish, QA | ✅ Complete |
| M5 | Final docs, demo script, release | ✅ Complete |
| M6 | Guided demo, sandbox, live shell, attack graph, docs refresh | ✅ Complete |
| M7 | Learning platform: Mission Control, onboarding, missions, Mission Dock, debriefs, tool translation | ✅ Complete |
| M8 | Guided lessons, retrieval checks, shadow replays, pause points, lesson/replay portfolio evidence | ✅ Complete |
| M9 | Ransomware double-extortion and AI-agent threat packs across the console and learning path | ✅ Complete |
| M10 | Readiness assessment, confidence calibration, readiness profiles, portfolio export | ✅ Complete |
| M11 | Adaptive next-best-action, skill radar, weighted skill drills | ✅ Complete |
| M12 | 20-row pagination everywhere, dark-mode contrast pass, radial score centering, command-line wrapping | ✅ Complete |

---

## 12. Risks & mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Seed feels fake or repetitive | Trust / learning value | Crafted campaigns + background noise + varied narratives; deterministic but rich |
| Too much scope, shallow everywhere | Poor product | EDR/XDR depth prioritized; secondary modules use consistent table/drawer pattern |
| Large localStorage payload | Save failures | Persist only mutable state; debounce; quota handling |
| SSR hydration mismatch | Broken UI | Deterministic seed + boot gate + client-only console |
| Destructive actions feel arbitrary | Frustration | Confirmations, blast radius, reversibility, debrief |
| 30-day content becomes filler | Low completion | Each day has a scenario, objectives, and a score tied to real actions |
| Dense UI on small screens | Unusable mobile | Responsive tables, drawers, stacked cards, explicit desktop-first scope |
| Novice overload | Learner freezes or churns | Mission Control default landing, one primary next action, Mission Dock, guided mode |
| Guided tasks become click-through | False confidence | Validate state changes, fade hints, require evidence and debrief |
| Content does not scale | Slow roadmap | Missions are data, not bespoke pages; author from existing action keys |
| Tool fluency feels abstract | Weak career outcome | Explicit Falcon/Singularity/XSIAM/Splunk/Sentinel translation in each path |
| Over-custom UI becomes inconsistent | Quality drift | Central CSS tokens + primitives; no ad-hoc styles for core patterns |

---

## 13. Release criteria

- [x] All P0 epics implemented and navigable.
- [x] No TypeScript errors; production build succeeds.
- [x] Alert → endpoint → process → action → incident → close flow works end-to-end.
- [x] Academy Day 1 verifies all five objectives from real actions.
- [x] Later academy days require SIEM and SOAR actions, not EDR actions alone.
- [x] Clock, persistence, theme, reset, command palette work.
- [x] No broken links or missing data references.
- [x] Demo credentials documented.
- [x] Guided path completes all 17 stops with resolved targets and persisted progress.
- [x] Screen guide covers every major route and can open stateful surfaces with Show me.
- [x] Sandbox, live shell, and attack graph are navigable and audited.
- [x] Live shift data populates alerts, incidents, endpoints, events, network, email, identity, vulnerabilities, and detection hits at 10m, 30m, then every 45m without duplicate IDs.
- [x] New learners land on `/learn`, complete onboarding, and can start a mission without prior console knowledge.
- [x] Mission steps validate from real actions and persist across refresh.
- [x] Mission Dock stays visible and routes to the current step.
- [x] Completed missions produce skill evidence, a debrief, and interview-ready language.
- [x] Tool translation covers CrowdStrike Falcon, SentinelOne Singularity, Palo Alto XSIAM, Splunk, and Microsoft Sentinel.
- [x] Guided lessons and shadow replays are reachable from `/learn`, persist completion, and add skill evidence.
- [x] Readiness assessment runs without hints, records confidence, and produces a calibrated result.
- [x] Portfolio export downloads a complete Markdown record.
- [x] Next-best-action explains the next step and never sends a new learner to an inferred gap.
- [x] Skill radar and drills are reachable from `/learn` and the sidebar.
- [x] Drill answers add evidence, persist history, and leave assessment scores unchanged.
- [x] Every list is paged at 20 rows and resets on filter change.
- [x] Long command lines wrap inside their container without overlapping adjacent rows.
- [x] Radial score numbers are vertically centered.
- [x] Mobile guide is usable at 390px without page overflow.
- [x] Docs updated to match implementation.

---

## 14. Open questions (tracked)

- Should the academy require a written shift handover before closing a day? *(Leaning yes, as a P1 objective.)*
- Should wrong containments be reversible with a score recovery path? *(Leaning partial recovery.)*
- Add sound cues? *(Deferred; off by default if added.)*
- Add a "trainer mode" that reveals ground truth? *(P2.)*
