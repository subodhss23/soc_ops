# AEGIS SOC — Master Build Prompts & Product Spec

**Working title:** AEGIS SOC
**Tagline:** Learn the shift. Not just the tool.
**Simulated company:** Northwind Logistics — a fictional global logistics operator with 150 endpoints, 60 identities, six sites, and a very bad month.
**Status:** v1.0 — built. This document is the source of truth for what the product is, who it is for, and how it should feel. It also records the v3 visual redesign (code name **WATCHFLOOR**).
**Date:** 2026-12-02
**Owner:** Founder / product
**Reading time:** ~25 minutes. If you only read two sections, read §4 (the shift) and §11 (the design direction).

---

## 0. How to use this file

This is the master prompt. Everything else in the repo elaborates it. If a later document contradicts this one, this one wins until the founder says otherwise — then update this file first, then the other documents.

| File | What it holds | Written when |
|---|---|---|
| `prompts.md` | This document. Thesis, audience, world, screens, simulation, voice, design direction, money, risks, build plan, agent prompts. | Now |
| `prd.md` | Requirements, user stories, acceptance criteria per feature, non-functional requirements. | After feedback |
| `technical_architect.md` / `architecture.md` | Stack, routing, state, data model, simulation engine, performance budget, deployment. | After feedback |
| `design.md` | Design system: tokens, typography, layout, components, chart specs, motion, themes. | After feedback |
| `design-review.md` | The visual and usability review trail, including the WATCHFLOOR redesign. | After each review |
| `user_stories.md` | Personas, journeys, story map, acceptance criteria, failure journeys. | After feedback |
| `tests.md` | Test strategy, unit/integration/e2e matrix, accessibility checks, content QA. | Build |
| `features_backlogs.md` | Shipped / partial / next / refused. The living status. | Continuously |
| `instructions.md` | How to install, run, test, reset, and deploy. Onboarding for the next engineer. | After scaffold |
| `production.md` | Copy-paste AlmaLinux + Podman deployment, Postgres, reverse proxy, backups, rollback. | Before deploy |
| `marketing.md` | Segments, positioning, channel plan, launch sequence, pricing logic, content calendar. | After feedback |
| `security.md` | Threat model, OWASP Top 10 mapping, implemented controls, hardening checklist. | After scaffold |
| `overview.html` | The whole system on one internal page: architecture, data, design, money, risks. | After scaffold |
| `README.md` | GitHub front door with the core screenshot and the quick start. | Continuously |

**One rule that overrides everything else in this document:** if a screen does not help the learner make a defensible decision inside the simulation, it does not belong in v1.

---

## 1. Executive summary

**AEGIS SOC is a flight simulator for security operations.** You do not watch a course about triage. You inherit a live queue, a clock, an incident channel, and a company that is already having a bad day. You read the telemetry, form a hypothesis, make a call, and live with the blast radius.

The product is a learning platform disguised as an internal tool — because that is how incident response is actually learned. The screens are the curriculum. The alerts are the lessons. The handover note at the end of the shift is the proof that you did the work.

**The promise:**

> **Thirty shifts. One enterprise. No multiple-choice safety net.**
>
> By the end you have triaged a real-looking queue, killed a malicious process tree, contained a double-extortion ransomware event, hunted a C2 beacon across DNS and proxy logs, written a disposition that another analyst could defend, and run an incident command call. You can talk about process ancestry, MITRE ATT&CK, SLA pressure, and containment blast radius like someone who has actually been paged.

**Business shape:** free demo + the first three shifts, then a subscription. Google sign-in, Stripe billing, PostHog analytics, Postgres for identity/progress. The simulation runs client-side for speed; the server owns accounts, entitlement, sync, and the paid content catalogue.

**Why this exists:** most security training produces people who can pass a multiple-choice exam and freeze in front of a queue. The gap is not knowledge. The gap is reps under realistic uncertainty, with a record of the decision. AEGIS closes that gap by making the console itself the classroom.

---

## 2. The pitch (use this copy)

> **Somebody has to take the first shift.**
>
> Northwind Logistics runs 150 endpoints across six sites, a finance file server that everybody depends on, and an IT team that has learned to say "it's probably fine." You just joined the SOC.
>
> There is a queue. There is a clock. There are fourteen active incidents and thirty-four alerts about to breach SLA. A user says their machine is slow. A backup service stopped at 02:31. A DNS resolver is answering questions nobody should be asking.
>
> No videos. No "next slide." You open the alert, read the evidence, decide what it means, and document why. Then you do it again.
>
> **Thirty shifts. Real failure modes. Your badge starts here.**

For people already in the industry, the pitch is shorter: *"It's the queue you already know, with the consequences turned on."*

---

## 3. Who this is for

### Primary — the career switcher (55%)

Help-desk, sysadmin, networking, or software background. Two to eight years in IT, zero years owning an incident. They know what a process is. They do not know what `rundll32.exe` spawning from `WINWORD.EXE` implies, or why closing an alert without a disposition is a quality failure. They are tired of courses that stop at definitions and are willing to pay for a place to be bad at this safely.

They will judge the product on one thing: **does opening the console make them feel like an analyst, or like a tourist?**

### Secondary — the Tier 1 analyst (25%)

Already in a SOC, drowning in 120 alerts a shift, evaluated on dispositions and SLA. They do not need another "Intro to Cybersecurity" video. They need deliberate practice on the parts of the job their queue does not let them slow down and learn: process ancestry, containment decisions, writing a note that survives review. They will use the drills and the sandbox more than the academy.

### Tertiary — the trainer / SOC lead (15%)

Owns onboarding for a team. Needs readiness evidence, skill coverage, and a way to show an auditor that the team practiced a ransomware scenario before it happened for real. They buy seats, not a subscription, and they care about the post-shift report.

### The anti-persona

- People looking for a certification. We are not one.
- People looking for a real EDR product. We do not protect anything.
- People who want a passive video course. The console is the point.

---

## 4. The shift

The unit of the product is a **shift**, not a lesson.

- One shift = one simulated 8-hour workday at Northwind Logistics.
- The clock runs from 08:00. One real second is one simulated minute at 1×; 4× and 16× exist for practice.
- The queue, incidents, endpoint state, identity posture, and threat intel persist between shifts.
- A shift ends with a **handover**: what you saw, what you did, what is still open, and what the next analyst needs to know.
- The academy is **30 shifts**, grouped into four weeks:
  - **Week 1 — Foundations:** alert anatomy, process trees, triage rhythm, disposition quality, first containment.
  - **Week 2 — Investigation:** SIEM hunting, event-lake queries, detection review, identity and cloud pivots.
  - **Week 3 — Response:** SOAR playbooks, approvals, containment, eradication, recovery, business communication.
  - **Week 4 — Mastery:** full attack chain, ransomware, AI-agent exposure, command decisions, portfolio.

**Real practice time:** 40–70 hours across the 30 shifts, missions, drills, and assessment. The simulated time is 240 hours. We do not pretend those are the same number.

### The learning ladder

1. **Guided** — the Mission Dock names the next step and explains why.
2. **Assisted** — hints are available, but the learner chooses the pivot.
3. **Solo** — no hints; the debrief is the only feedback.
4. **Assessment** — eight scenarios, no hints, confidence required before each answer.
5. **Portfolio** — the completed work becomes evidence a hiring manager can read.

---

## 5. The world

### Northwind Logistics

A 6-site logistics company: Austin HQ, a Denver warehouse, a London office, a Frankfurt DC, a Singapore operations centre, and a small AWS estate. Finance, IT operations, engineering, warehouse ops, and a newly deployed internal AI assistant. The company is fictional; the failure modes are not.

### The estate

- **150 endpoints** across Windows, macOS, Linux, and cloud workloads.
- **60 identities** with roles, MFA posture, device trust, and sign-in history.
- **9 telemetry sources**: Aegis EDR, Okta/Entra ID, Microsoft 365/Proofpoint, Palo Alto NGFW, Infoblox/Umbrella, AWS CloudTrail + GuardDuty, edge firewall, Aegis SIEM, and Aegis AI Gateway.
- **325+ alerts**, **46 detection rules**, **14 playbooks**, IOCs, CVEs, emails, network flows, and process trees.
- **Eight multi-stage intrusions**, including double-extortion ransomware and AI-agent data exposure.

### The crafted campaigns

| Campaign | The story | What it teaches |
|---|---|---|
| Invoice phishing → Cobalt Strike | A macro document drops a beacon, harvests LSASS, and moves laterally to the finance server. | Process ancestry, LSASS access, C2 triage, containment order |
| Double-extortion ransomware | Valid VPN/RDP access, backup service destruction, shadow-copy deletion, 18 GB exfil, `.nwlocked`, leak-site deadline. | Backup integrity, evidence preservation, no-pay response, executive comms |
| AI agent data exposure | A hidden prompt injection in a vendor PDF drives an internal assistant to call an external webhook with sensitive documents. | AI telemetry, OAuth scope review, data-owner escalation, ATLAS mapping |
| macOS infostealer | A LaunchAgent persists a signed binary that reads browser secrets. | Persistence, code signing, user-scope response |
| Cloud key abuse | A leaked access key creates roles and touches S3. | CloudTrail pivots, IAM containment, blast radius |
| BEC / MFA fatigue | Push bombing, an inbox rule, and a finance mailbox thread. | Identity response, mailbox audit, user communication |
| Linux web shell / miner | An exposed web app spawns a shell and a miner. | Edge triage, process tree on Linux, network egress |
| Shadow-copy deletion | A backup agent quietly deletes recovery points before encryption. | Detection gaps, backup tier isolation, timeline reconstruction |

### Background noise

The queue is not a clean list of malware. It includes legitimate encoded PowerShell, admin tooling, scanners, software updates, and noisy-but-benign detections. Judgment is the product. Pattern-matching is not.

---

## 6. The core loop

Every screen belongs to one of six moves.

```
NOTICE → ORIENT → INVESTIGATE → DECIDE → ACT → DOCUMENT
```

| Move | The question | The screens |
|---|---|---|
| Notice | What changed? | Command Center, Alert Queue, Incidents, Live detections |
| Orient | What is this connected to? | Endpoint workspace, process tree, identity, network, email, cloud |
| Investigate | What is the evidence? | Event Lake, Threat Hunt, Threat Intel, Sandbox, attack graph |
| Decide | What does it mean? | Alert drawer, detection logic, MITRE mapping, confidence, SLA |
| Act | What is the smallest safe action? | Response Center, playbooks, isolation, kill, quarantine, identity reset |
| Document | Can someone else defend this? | Notes, dispositions, incident debrief, shift handover, portfolio |

**Design rule:** the primary action changes with state. Paused → Start shift. Running → Threat hunt. A critical case → Run recommended playbook. There is never more than one filled primary action on a screen.

---

## 7. The screens

### 7.1 Login / access

A serious access page, not a landing page. Left: the product thesis and a simulated watch-floor transcript. Right: analyst profile, credentials, and a note that this is a local-first simulation. No orbit graphics, no gradient shield, no "Sign in with Google" button that does nothing in the demo.

Production adds Google SSO and a real identity boundary. The local profiles remain as a sandbox.

### 7.2 Command Center (`/dashboard`)

The shift brief. Six metrics in an open ledger (not six cards), alert volume, severity mix, the highest-risk queue items, academy progress, live detections, fleet health, and ATT&CK coverage. Actions: Start/Pause shift, End shift, Threat hunt.

### 7.3 Alert Queue (`/alerts`)

The workhorse. Search, severity/status filters, saved views, bulk actions, pagination. Every row opens an evidence-first drawer: why the rule fired, the triggering event, entity pivots, process lineage, notes, disposition.

### 7.4 Incidents (`/incidents`, `/incidents/[id]`)

Correlated cases. Overview, attack graph, storyline, assets, alerts, playbook executions, notes, evidence, response, activity. Containment, identity reset, approvals, close with root cause and lessons learned.

### 7.5 Endpoints (`/endpoints`, `/endpoints/[id]`, `/processes/[id]`)

The fleet and the deep dive. Risk, agent health, exposure, isolation. Process tree, command lines, hashes, signer state, prevalence, VT-style score, network, files, registry, modules, MITRE. Response actions with confirmations, blast-radius warnings, async status, and an audit ledger. Live response shell with a visible audit marker.

### 7.6 Sandbox (`/sandbox`)

Detonate an artifact, read behavior offsets, dropped files, callbacks, registry writes, signatures, IOCs, and ATT&CK. Block, add intel, pivot to the host, or hunt the callback.

### 7.7 Threat Hunt (`/hunt`) and Event Lake (`/logs`)

A KQL-shaped query surface over the lake, saved hunts, templates, histograms, CSV export, and recent queries. The Event Lake is the raw record behind every pivot.

### 7.8 Detections (`/detections`)

Rule inventory, hit counts, false-positive rate, fidelity, last hit, enable/disable, review, and ATT&CK coverage. A detection is only useful if an analyst can act on it.

### 7.9 Playbooks (`/playbooks`, `/playbooks/[id]`)

SOAR runbooks with steps, integrations, success rates, approvals, execution history, and a real run. Gated steps show who approved them.

### 7.10 Threat Intel (`/intel`)

IOCs, actors, campaigns, confidence, sightings, enrichment, and pivot-to-hunt. Intel that does not change a decision is trivia.

### 7.11 Vulnerabilities (`/vulnerabilities`)

CVEs, EPSS, exposure, affected assets, exploit state, and prioritisation. Patch pressure is business pressure.

### 7.12 Identity (`/identity`), Email (`/email`), Network (`/network`)

The supporting signals that turn a host alert into a story. Sign-ins, MFA, device trust, mailbox rules, clicks, flows, DNS, TLS, and beacons.

### 7.13 Response Center (`/response`)

One auditable ledger for every containment action: status, target, requester, blast radius, reversibility, incident, and outcomes. If it is not in the ledger, it did not happen.

### 7.14 Reports (`/reports`)

Shift handover, readiness, disposition accuracy, containment precision, ATT&CK coverage, case review, audit completeness, executive briefing practice. Export to Markdown/PDF-style browser print.

### 7.15 SOC Academy (`/academy`, `/academy/[day]`)

The 30-shift map, current day, objectives, focus, and a shift plan. Objectives are verified by real console actions, not by reading.

### 7.16 Learning Path (`/learn`)

Onboarding (role, experience, time), Mission Control, current mission, path switcher, tool translation, lessons, shadow replays, readiness, portfolio export, adaptive next action, and skill radar/drills.

### 7.17 Settings (`/settings`)

Profile, theme, density, guidance, auto-advance, reduce motion, alert sound (reserved), simulation controls, seed state, data export, reset.

### 7.18 The persistent chrome

- **Top bar:** breadcrumb, command palette, simulation clock and speed, Guide, notifications, theme, profile.
- **Sidebar:** Command / Investigate / Operate / Signals / Manage. Badges for the queue, incidents, and academy day.
- **Status bar:** simulation state, org, watch, local-first store, simulated clock, keyboard hint, version.
- **Mission Dock:** persistent current step, hint, progress, go-to-step while a mission is active.

---

## 8. The simulation engine

### Deterministic by default

All telemetry is generated from a fixed seed and a seeded PRNG. The same build produces the same enterprise, the same alert IDs, and the same process hashes on every machine. That makes screenshots, tests, lessons, and replays stable.

### State

A single external store (`useSyncExternalStore`) holds: profile, learning path, alerts, incidents, endpoints, users, detections, playbooks, intel, vulnerabilities, emails, network flows, data sources, response actions, progress, academy, clock, settings, audit log, activity log, notifications, saved hunts, recent queries, pending live ingest, events, process states, and sidebar state.

### Clock and live ingest

- 1 simulated minute per real second at 1×.
- 4× and 16× for practice.
- New data enters at simulated minute 10, then 30, then every 45 minutes.
- Each batch adds alerts, a correlated incident, a newly enrolled endpoint, event-lake records, network flows, an email, an identity sign-in, and periodic vulnerabilities.
- The clock is isolated in its own component so it does not re-render the page every second.

### Persistence

Versioned `localStorage` (`aegis.soc.state.v1`), debounced writes, schema version gate, deterministic fallback if the blob is corrupt. Reset is explicit and separate for the academy and the whole workspace.

### Production target

The simulation stays client-side. Postgres stores accounts, entitlement, progress checkpoints, portfolio records, and audit events. The server is the source of truth for identity and paid access, not for telemetry.

---

## 9. The learning system

### Onboarding

Three questions: target role, experience, available time. It builds a path (SOC Analyst → Level 2 → IR Lead) and a first mission. No pre-test.

### Missions

A named shift lead assigns an outcome, why-now, success criteria, steps, and hints. Every step validates against a real console action (a disposition, an isolation, a query, a playbook run). The Mission Dock repeats the current step in the console. A debrief gives a strength, one correction, a next drill, and an interview-ready sentence.

### Guided lessons

One concept, one live example, one retrieval check, one completion action. Feedback explains the mechanism, not just right/wrong.

### Shadow replays

A long investigation compressed into 4–5 frames with a decision pause. The replay never mutates live state; it is evidence review, not a second console.

### Readiness assessment

Eight scenarios, no hints, no step checklist, confidence required before each answer. Results show calibration (confidence vs correctness), skill breakdown, and what to practice next.

### Adaptive drills

Five questions weighted to the weakest skill. Instant feedback, a correction, and a next best action. The next-best-action engine explains the one thing to do next based on evidence, assessment, and time budget.

### Portfolio

A downloadable Markdown portfolio with completed missions, skills, assessments, tool mappings, and interview-ready explanations. This is the artifact the learner can point at.

### Tool translation

Every path maps local surfaces to CrowdStrike Falcon, SentinelOne Singularity, Palo Alto Cortex XSIAM, Splunk, and Microsoft Sentinel. The point is not to memorize our UI. The point is to be able to walk into theirs.

---

## 10. Voice and copy

The voice is **a senior analyst talking to a junior they actually like**. Direct, specific, a little dry, never corporate. Short sentences. Concrete nouns. No motivational-poster language. No "unlock your potential." No exclamation marks unless something is genuinely on fire.

### Rules

1. **Say the thing.** "Read the detection logic before the title. Titles are summaries, not evidence." Not "Best practice: always review detection details."
2. **Use the domain's real words.** LSASS, rundll32, ATT&CK, blast radius, disposition, SLA, containment, crown jewel. Do not soften them.
3. **Explain the why, not just the what.** "Confidence is not a disposition. You need evidence."
4. **Earn the joke.** A dry aside is fine when the work is tense. Never joke about a victim or a real breach.
5. **No fake urgency.** The clock and the SLA create urgency. The copy does not need to shout.
6. **Write like a handover.** If a sentence would not survive a shift handover, cut it.
7. **The learner is not dumb.** They may be new. Those are different things.

### Voice samples

- Empty queue: "No critical or high alerts. Use the quiet time to hunt for beacons or review detection coverage."
- Wrong benign close: "Speed without evidence is a quality failure. The queue is not the outcome."
- Ransomware brief: "Protect the backup tier, isolate the encryptor, preserve the note. Do not pay. Do not reboot into a clean-looking host without evidence."
- Login subline: "Choose an analyst profile. Your queue, incident state, and academy progress are restored from this browser."
- Sandbox empty state: "No detonation selected. Pick a quarantined artifact or paste a hash; the guest will do the rest."
- Paywall: "You have run three shifts. The next twenty-seven are where the job gets interesting."

### Banned

- "Embark on your journey."
- "Unlock your cybersecurity potential."
- "In today's digital landscape."
- "Game-changing."
- "AI-powered" as a feature.
- Fake customer logos.
- Fake urgency countdowns.

---

## 11. Design direction — WATCHFLOOR (v3)

> **The brief that triggered this pass:** "the app's design looks too artificial — redesign the colors and most of it to give it the look of a serious, fully working app. Features are fine." Everything below is the interpretation of that brief.

The first iteration looked like a security dashboard concept: near-black teal, gold gradients, giant condensed greetings, six glowing KPI cards, an orbit graphic on the login page. It was beautiful in a screenshot and wrong for a tool. It read as a product mockup, not as a console someone works an eight-hour shift in.

**WATCHFLOOR** is the correction.

### The idea

A serious internal tool used by people who are on shift. Graphite and paper, not neon and gold. Hairline rules, tabular figures, monospaced metadata, flat surfaces, no decoration that does not carry information. The interface should feel closer to a flight deck, a terminal, or a well-made industrial instrument than to a SaaS marketing site.

The nerd delight is in the details an analyst recognizes: a status bar, a breadcrumb, ATT&CK IDs, hashes, a real clock, `⌘K`, audit ledgers, byte counts, TLP-style markings. Not in gradients.

### Color

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#0a0b0d` | `#f3f3f0` | Canvas |
| `--bg-2` | `#0c0e11` | `#ededE9` | Rails, top bar |
| `--surface` | `#101214` | `#ffffff` | Panels, drawers |
| `--surface-2` | `#14171a` | `#fafaf7` | Table headers, menus |
| `--surface-3` | `#191d22` | `#f1f1ed` | Hover, selected fields |
| `--line` | `rgba(226,232,240,.085)` | `rgba(15,23,32,.10)` | Hairline rules |
| `--text` | `#ced4da` | `#262c33` | Body |
| `--text-strong` | `#f2f4f6` | `#0c1116` | Titles, values |
| `--muted` | `#949da7` | `#5b646e` | Secondary |
| `--faint` | `#78828d` | `#68717b` | Metadata |
| `--accent` | `#94aac1` | `#3b5c7a` | Links, focus, active rails |
| `--action` | `#e6e9ec` | `#11161b` | Primary button, selection |
| `--danger` | `#e06155` | `#af342b` | Critical |
| `--warn` | `#d5a13c` | `#8a6412` | High / warning |
| `--info` | `#7d9bb5` | `#3c6285` | Medium / informational |
| `--ok` | `#7fa58c` | `#396b4d` | Healthy, benign |

**Rules**

- There is no gold. There is no neon cyan. There is no purple-to-indigo gradient.
- Color is semantic. Severity, health, and source are the only reasons to introduce hue.
- The primary action is monochrome: near-white on dark, near-black on light. It is the brightest thing on the screen because it is the thing to do.
- The secondary action is a hairline outline. The tertiary action is a ghost.
- Status is never color alone. It always has a label and a position.

### Typography

- **IBM Plex Sans** — UI, prose, titles. 400/500/600.
- **IBM Plex Mono** — identifiers, timestamps, labels, metrics, hashes, query editor. 400/500.
- No display typeface. No 60px condensed greeting. The largest text on a page is 29px; most titles are 20–25px.
- Page titles: `clamp(23px, 2.1vw, 29px)`, 600, tracking `-0.022em`.
- Body: 13px / 1.5. Tables: 12px. Metadata: 9–10px mono, uppercase, `0.1em` tracking.
- KPI values: 27px IBM Plex Mono, tabular. They are data, not poster numbers.
- Numbers are tabular everywhere. Timestamps are mono. IDs are mono. Prose is sans.

### Layout and geometry

- Left rail: 236px expanded, 220px at ≤1080, 78px icon rail at ≤900, a sheet at ≤720.
- Top bar: 52px, breadcrumb + command search on the left, clock/Guide/notifications/theme/profile on the right.
- Status bar: 26px, always at the bottom, `SIMULATION · NORTHWIND LOGISTICS · WATCH A`, simulated clock, `⌘K`, version.
- Radii: 4px panels, 3px controls, 2px chips. Square-ish is the point.
- Panels: one hairline border, flat surface, no shadow, 42px header.
- KPI: an open ledger strip with vertical rules. Sparklines are removed from the KPI strip. The chart lives in the chart panel, not in the metric.
- Tables: 12px, 40px rows, 8.5px mono uppercase headers, contained horizontal scroll for dense forensic data.
- Drawers: full-height evidence surface, 1px border, no glass blur. Modals: 6px radius, one shadow, no gradient.
- Login: a flat access page with a live-looking telemetry transcript, not an orbit graphic.

### Motion

- Motion explains state, it does not decorate it. 120–180ms, ease-out.
- Count-up is allowed only for values that changed as a result of an action.
- Chart bars grow into place on first paint. Row state transitions are instant.
- Confetti is allowed only for a completed day or a closed incident, for 2.4 seconds, and is disabled by reduced motion.
- The simulation clock is isolated so ticks never re-render the page.

### Accessibility

- AA contrast for all text. `--faint` was lifted after the first pass because 8.5px metadata is only acceptable if it is readable.
- Focus is a 1px action-colored outline, offset 2px. The command palette suppresses the inner focus ring.
- Every icon-only control has an `aria-label` and a title.
- Status, severity, and trend always carry text or position, never hue alone.
- `prefers-reduced-motion` and the in-app reduce-motion setting are respected.
- No horizontal page overflow at 390px. Dense forensic tables scroll inside their own container.
- Every destructive action has a confirmation with blast radius and reversibility.

### What was rejected

- The gold-and-teal "Dark Sunset" palette: warmer, but still a dashboard costume.
- The orbital login art: it explained the brand, not the work.
- Six bordered KPI cards with sparklines: the generic security-SaaS dashboard.
- The 44–62px condensed page title: it made every screen feel like a landing page.
- Glassmorphism and glow: they do not survive a 10-hour shift on a dim laptop.
- A grid overlay on the canvas: it made the product look like a diagram of a product.

---

## 12. Data and production architecture

### Local-first v1

No server, no database, no external calls. The deterministic seed, the store, and the localStorage adapter are the whole backend. This is what makes the demo instant and the content testable.

### Production target

```
                    ┌────────────────────────────┐
   Browser ───────▶ │  Next.js (Podman)          │
                    │  - auth callback           │
                    │  - entitlement API         │
                    │  - progress sync           │
                    │  - Stripe webhook          │
                    └───────┬──────────┬─────────┘
                            │          │
                     ┌──────▼───┐  ┌───▼────────┐
                     │ Postgres │  │ PostHog    │
                     │ aegis    │  │ (EU/US)    │
                     └──────────┘  └────────────┘
                            │
                     ┌──────▼───────┐
                     │ Stripe       │
                     └──────────────┘
```

- One Postgres server for the workspace, one database per app (`aegis_soc`), app-owned tables only.
- Auth: Google OIDC. The local analyst profiles are demo-only; production accounts are real.
- Entitlement: server-side check on every paid route. The client never decides whether the user has access.
- Payments: Stripe Checkout + customer portal + webhook reconciliation. No card data touches our app.
- Analytics: PostHog for product events (shift started, alert triaged, mission completed, paywall seen, checkout completed). Never send raw evidence, names, or free-text notes.
- Simulation payloads stay client-side; progress is synced as compact checkpoints, not full telemetry.

### Tables (target)

```
accounts            id, google_sub, email, name, avatar_url, created_at
profiles            id, account_id, handle, role_target, experience, time_budget
entitlements        id, account_id, plan, status, current_period_end, stripe_customer_id
progress            id, account_id, path_id, day, xp, objectives_json, updated_at
mission_runs        id, account_id, mission_id, status, evidence_json, started_at, completed_at
assessments         id, account_id, score, calibration, answers_json, created_at
drills              id, account_id, skill, correct, total, created_at
portfolio_items     id, account_id, kind, title, evidence_json, created_at
audit_events        id, account_id, action, entity, meta_json, created_at
subscriptions       id, account_id, stripe_subscription_id, price_id, status, period_end
```

No PII that is not required. No telemetry that can identify a real person. Retention: 24 months for progress, 90 days for raw analytics events, delete on request.

---

## 13. Accounts, entitlement, payments, analytics

### Free tier

- Full demo with the Demo Analyst.
- The first **three shifts** (Days 1–3) of the academy.
- Alert Queue, endpoints, one incident, one hunt, one sandbox detonation.
- The guided demo and screen reference.

### Paywall

After Day 3, the next shift opens a calm, non-dark-pattern paywall: what is included, what it costs, and a one-click restore/checkout. The learner keeps their progress. No fake countdown. No hidden cancel. The free sandbox remains available as a teaser for the full path.

### Pro — $24/month or $199/year

- All 30 shifts and 20 guided lessons/replays.
- Readiness assessment, adaptive drills, portfolio export.
- Full incident library, threat packs, playbooks, sandbox.
- New threat packs each quarter.

### Team — $59/seat/month

- Everything in Pro.
- Manager view: readiness by seat, ATT&CK coverage, assessment history.
- Onboarding paths per role.
- Invoice billing and SSO.

### Trial

Seven days, full Pro, no card. The trial is a product demo, not a trap.

### Analytics events

`signup_started`, `signup_completed`, `shift_started`, `shift_ended`, `alert_opened`, `alert_dispositioned`, `incident_opened`, `containment_action`, `query_run`, `detonation_run`, `mission_started`, `mission_completed`, `lesson_completed`, `assessment_started`, `assessment_completed`, `drill_completed`, `paywall_viewed`, `checkout_started`, `checkout_completed`, `portfolio_exported`, `guide_started`, `guide_completed`.

Never send free-text notes, hashes, hostnames, or anything that could identify a learner's employer.

---

## 14. Money

### Unit economics (target)

- Pro at $24/mo, 70% annual mix → blended ARPU ~$21.
- Infra per active learner: < $0.40/mo (Postgres + static simulation; no GPU).
- Payment + analytics fees: ~$1.10.
- Gross margin: > 92% at 1,000 active learners.
- CAC target: < $40 via content and community, < $90 via paid.

### Funnel

1. SEO / social teardown content ("what a real LSASS alert looks like").
2. Free demo run, no email wall.
3. Day 1–3 completion → paywall.
4. Pro subscription.
5. Portfolio export → share → referral.

### Why people pay

- A queue they cannot get at home.
- A debrief that names the correction.
- A portfolio artifact for interviews.
- The feeling of having actually run a shift, not watched one.

---

## 15. Trust, safety, security

- All organizations, people, domains, hashes, and infrastructure are fictional.
- No malware is included or executed. The sandbox is simulated.
- Response actions only mutate simulated state. There is no connection to a real endpoint.
- No real telemetry, no agent, no scanning.
- The simulation is clearly labelled at login and in the status bar.
- No stock imagery of "hackers in hoodies." No victim exploitation.
- Security posture for production: see `security.md` and `production.md`.
- OWASP Top 10 mapping, secret handling, CSRF, session security, Stripe webhook verification, PostHog redaction, rate limits, and dependency review are release gates, not later tasks.

---

## 16. Success metrics

**Product**

- Day 1 → Day 3 completion ≥ 45%.
- Day 3 → paywall view ≥ 80%; paywall → checkout ≥ 4%.
- Mission completion rate ≥ 55% once started.
- 7-day retention of paid users ≥ 60%.
- Portfolio export rate ≥ 25% of Pro users.

**Learning**

- Assessment score improvement ≥ 20 points between first and second attempt.
- Confidence calibration improves (overconfidence drops).
- Drill accuracy on the weakest skill improves after two sessions.

**Quality**

- No horizontal page overflow at 390px.
- No console errors on any route.
- LCP < 2.5s on a mid-range laptop, local.
- Every destructive action has a confirmation and an audit entry.

---

## 17. Build plan

### Phase 0 — Foundation (done)

Seed, store, shell, command palette, design tokens, routes, local persistence.

### Phase 1 — Core console (done)

Alerts, endpoints, process tree, incidents, detections, playbooks, intel, vulnerabilities, email, identity, network, response, reports, academy.

### Phase 2 — Learning layer (done)

Onboarding, missions, Mission Dock, lessons, replay, assessment, drills, adaptive next action, portfolio.

### Phase 3 — WATCHFLOOR redesign (this pass)

New palette and type, shell chrome, status bar, login, dashboard ledger, feature-surface cleanup, dark/light parity, README screenshot.

### Phase 4 — Production services (next)

Google OIDC, Postgres, Stripe, PostHog, entitlement middleware, account sync, paywall, team view, admin seed versioning.

### Phase 5 — Content depth (next)

More threat packs, more shadow replays, a second enterprise (manufacturing / healthcare), instructor mode, cohort reports.

### Phase 6 — Distribution

Public demo, SEO teardown pages, a free weekly "shift" email, community drills, launch.

---

## 18. Non-negotiables / definition of done

- `npm install` then `npm run dev` works from a clean checkout on Node 20.9+.
- `npm run typecheck` and `npm run build` pass.
- No console errors, no hydration errors.
- Every route works at 390, 720, 900, 1024, 1280, 1440, 1600.
- Light and dark themes both have intentional contrast; no theme is an afterthought.
- Every destructive action has a confirmation, a blast-radius statement, and an audit entry.
- Every list has an empty state that teaches the next action.
- The guided demo opens on every screen and locates real controls.
- The simulation is deterministic and resettable.
- The README screenshot matches the current design.
- `prompts.md`, `prd.md`, `technical_architect.md`, `design.md`, `user_stories.md`, `tests.md`, `features_backlogs.md`, `instructions.md`, `production.md`, `marketing.md`, `security.md`, and `overview.html` exist and are current.

---

## 19. Agent prompts

Use these as the starting brief for any agent that touches the app. Keep them short; the repo is the context.

### 19.1 Design agent

> You are redesigning AEGIS SOC, a professional SOC simulator. The previous design read as a beautiful security dashboard concept: gold gradients, giant condensed greetings, six glowing KPI cards, an orbit login graphic. The founder rejected it as artificial.
>
> Build **WATCHFLOOR**: graphite and paper, hairline rules, IBM Plex Sans + Mono, a monochrome primary action, semantic severity only, 4px radii, flat panels, a persistent status bar, breadcrumb, and a telemetry-transcript login. No gold, no neon cyan, no gradients, no glassmorphism, no giant hero type. The product is an instrument, not a landing page.
>
> Preserve every feature and route. Do not change the store or the simulation. Check dark and light at 390–1600px. Destructive actions stay danger-colored and confirmed. Show screenshots of the before/after and list every surface you changed.

### 19.2 Simulation agent

> You own the deterministic simulation. Do not introduce random values that are not seeded. Every alert, incident, process, flow, and IOC must be reproducible from the seed. The clock must not re-render pages. New ingest must be attributable and reversible via reset. If you add a scenario, add the detection, the alert, the incident link, the IOC, the lesson/replay, and the playbook together. No orphan content.

### 19.3 Content agent

> Write like a senior analyst handing off to a junior they like. Concrete, specific, dry, no corporate language. Every lesson needs one concept, one live example from Northwind, one retrieval question, and one sentence a learner could say in an interview. Every scenario needs evidence that changes the decision. Do not invent a breach that exploits a real company or a real person.

### 19.4 QA agent

> Test every route at 390, 720, 900, 1024, 1280, 1440, and 1600 in both themes. Check: no console errors, no horizontal page overflow, one primary action per state, focus visible, keyboard navigation, empty states, confirmations, audit entries, and reduced motion. Verify the clock does not mutate the dashboard on tick. Verify the README screenshot is current. Report concrete evidence, not impressions.

### 19.5 Production agent

> Deploy on AlmaLinux with Podman. Use a multi-stage Node build, run as a non-root user, bind 127.0.0.1:3010, put Caddy or Nginx in front with TLS, connect to the shared Postgres server with a dedicated database and least-privilege role, and wire Google OIDC, Stripe webhooks, and PostHog through environment variables. No secrets in the image. Health check, backup, rollback, and log rotation are part of the deploy, not an afterthought.

---

## 20. Open questions

1. Do we sell the academy as a 30-day cohort or a self-paced library? The UI supports both; the copy currently leans self-paced.
2. Is the team view a separate route or an overlay on Reports? Start with Reports + a manager filter.
3. Do we keep the local analyst profiles in production as a "sandbox" after Google SSO? Recommended: yes, but clearly labelled and never linked to a paid entitlement.
4. How much of the seed do we version with content releases? Every threat pack needs a migration story for saved progress.
5. Do we allow user-authored detections/hunts to be shared? Not in v1; it invites abuse and content moderation.
6. What is the first expansion vertical: healthcare (HIPAA) or manufacturing (OT)? Healthcare has the stronger hiring market; OT has the more distinctive scenarios.

---

*End of master prompt. Update this file first when the product changes direction.*
