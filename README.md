# Aegis SOC

**A local-first security operations center simulator for mastering EDR, XDR, SIEM, and SOAR workflows.**

Aegis SOC places you inside a living enterprise — 150 endpoints, 60 identities, 325+ alerts, 46 detections, and eight multi-stage intrusions — including double-extortion ransomware and AI-agent data exposure — and asks you to do the job: triage, investigate, contain, hunt, document, and close. It is a training environment modeled on the workflows of CrowdStrike Falcon, SentinelOne Singularity, and Palo Alto Cortex XSIAM/XDR.

No backend. No agents. No real malware. Everything runs in the browser and persists locally.

![Aegis SOC](https://img.shields.io/badge/status-simulation-94aac1) ![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black) ![React](https://img.shields.io/badge/React-19.3-61dafb) ![License](https://img.shields.io/badge/license-training%20demo-7fa58c)

![Aegis SOC Command Center](public/readme-command-center.png)

*Command Center — shift state, alert volume, SLA pressure, academy progress, and live detections.*

### Visual language — WATCHFLOOR

The console was rebuilt around a single idea: **it should look like a tool someone works a shift in, not a dashboard concept**. Graphite and paper instead of gold and teal. IBM Plex Sans for the interface, IBM Plex Mono for identifiers, timestamps, queries, and metrics. Hairline rules, flat surfaces, 4px corners, one monochrome primary action, semantic severity color, and a persistent status bar with the simulated clock.

- **Dark:** near-black graphite `#0a0b0d`, pale steel text `#ced4da`, steel accent `#94aac1`, near-white action `#e6e9ec`.
- **Light:** warm paper `#f3f3f0`, white panels, ink text `#262c33`, near-black action `#11161b`.
- No neon cyan, no gold gradients, no glassmorphism, no giant condensed hero type.
- Full design system and rationale: [`design.md`](design.md) §7 and [`prompts.md`](prompts.md) §11.

---

## Quick start

```bash
cd soc_ops
npm install
npm run dev
```

Open **http://localhost:3010** and sign in with any analyst profile. The password is pre-filled and not validated — this is a simulation. New learners land on **Learning Path** (`/learn`); the full console is one click away.

| Analyst | Role |
|---|---|
| Alex Mercer | Tier 2 Analyst |
| Priya Nair | Tier 1 Analyst |
| Marcus Cole | IR Lead |
| Demo Analyst | Guided demo + sandbox |

## Learning platform

- **Mission Control** (`/learn`): choose your target role, experience, and time budget; get a path and a first mission.
- **Three role paths:** SOC Analyst → Level 2 → IR Lead.
- **Guided lessons:** short concepts with a live simulation example and a retrieval check.
- **Shadow replays:** annotated analyst decision paths with pause points, options, and a debrief.
- **Mission Dock:** persistent current step, hint, progress, and Go to step on every console screen.
- **Evidence-based validation:** missions complete only when the real console action happens.
- **Debriefs:** strength, correction, next drill, and an interview-ready explanation.
- **Tool fluency:** every path maps the work to CrowdStrike Falcon, SentinelOne Singularity, Palo Alto XSIAM, Splunk, and Microsoft Sentinel.
- **Readiness assessment:** an eight-scenario, no-hint check with confidence calibration and skill breakdown.
- **Portfolio export:** a downloadable Markdown portfolio with completed missions, skills, assessments, tool mappings, and interview-ready explanations.
- **Adaptive path:** a next-best-action engine that explains the one thing to do next, based on evidence, assessment, and time budget.
- **Skill radar + drills:** coverage shape across the path, plus five-question drills weighted to the weakest skill with instant feedback.
- **Readable lists:** every table is paged at 20 rows, and dark-mode text is tuned for contrast on dim displays.
- New learners start at `/learn`; experienced users can open the console immediately.

## What you can do

### Triage
- Work a live queue with severity, confidence, SLA, ATT&CK, source, and owner.
- Read **why a rule fired**, inspect the triggering event, and pivot to the endpoint, process, user, hash, IP, or domain.
- Close with a defensible disposition. Wrong benign closes trigger a coaching review and reduce your quality score.
- Bulk triage, assign, escalate, and export.

### Investigate endpoints and processes
- Fleet inventory with risk scoring, agent health, isolation state, exposure, and software.
- Process tree with malicious branch highlighting, ancestry, command lines, decoded PowerShell, hashes, signer state, prevalence, VT-style score, network, files, registry, modules, and MITRE mapping.
- Endpoint timeline, autoruns, users, software, vulnerabilities, detections, and response history.
- Kill process, quarantine file, isolate host, collect forensic package, block hash/IP/domain — with confirmations, blast-radius warnings, async status, and an audit ledger.
- **Live response shell:** an audited remote session with `help`, `ps`, `netstat`, `systeminfo`, file preview, command history, and a visible session marker.

### Ransomware and AI agent threats

- **Double-extortion ransomware:** valid VPN/RDP access, backup-service destruction, shadow-copy deletion, encryption, pre-encryption exfiltration, ransom note, Tor leak-site deadline, no-pay response, and PB-014.
- **AI agent data exposure:** hidden prompt injection in a vendor PDF, over-broad OAuth connector scopes, vector-store retrieval, external webhook egress, an AI Gateway telemetry source, ATLAS-style prompt-injection/tool-invocation mapping, and PB-013.
- **Threat content:** ransomware TTPs, leak-site and exfil IOCs, AI webhook and prompt-document IOCs, dedicated detections, and guided lessons/replays for both scenarios.

### Detonate and visualize
- **Sandbox:** detonate a quarantined artifact or paste a hash, then inspect behavior offsets, dropped files, network callbacks, registry writes, signatures, ATT&CK mapping, IOCs, and a guest capture. Block hashes, add intel, pivot to the host, or hunt a callback.
- **Attack graph:** a six-lane incident graph (initial access → identity → endpoint → execution → command & control → impact) reconstructed from linked detections and process lineage. Click any node to inspect the evidence and pivot.

### Command incidents
- Correlated incident workbench with narrative, timeline/storyline, assets, alerts, tasks, playbook executions, evidence, notes, response actions, and activity.
- Contain assets, reset identities, run SOAR playbooks, approve gated steps.
- Close with classification, root cause, lessons learned, and a generated debrief.

### Hunt and detect
- KQL-like query pipeline: free text, field predicates, `where`, `summarize`, `sort`, `take`.
- Templates for encoded PowerShell, LSASS access, beaconing, impossible travel, SMB lateral movement, and more.
- Save, update, and delete hunts; browse recent queries with match counts; export CSV; inspect raw events; promote a query to a detection rule.
- Detection library with edit/duplicate/delete, match-count testing, true/false positive rates, ATT&CK coverage, runbooks, and simulated alert emission.

### Operate
- SOAR playbooks with a custom builder, visible step chains, approvals, cancel/retry controls, failure states, and execution history.
- Threat intel with enrichment, passive DNS, WHOIS, linked alerts, campaigns, and blocks.
- Vulnerability management prioritized by CVSS × EPSS, exploitation, asset criticality, and patch status.
- Identity, email, and network workspaces with sign-in anomalies, phishing triage, C2/beacon candidates, and response actions.
- Response Center with an immutable simulation audit trail.

### Guided demo
- **Demo Analyst** gets a first-run invitation to a short guided path across the console.
- The top-bar **Guide** button opens two modes: **Guided path** navigates screen by screen and highlights the exact control, while **This screen** documents every annotated tab, button, table, and panel on the current route with a Show me action.
- The guided path covers orientation, alert triage, endpoint forensics, live response, sandbox detonation, incident attack graphs, hunting, and the academy. Progress is stored locally and can be restarted at any time.
- Every explanation states what the control is and how it works, not just what it is called.

### Learn
- **30 days × 8-hour shifts**, four weeks: Foundations, Investigation, Response, Mastery.
- Sequential unlock. Every day has a briefing, lab, live queue, documentation block, and 4–6 objectives.
- Objectives are verified from actual console actions — triage an alert, isolate a host, run a playbook, write a note.
- **Mandatory progression:** Week 1 is EDR/XDR-first. From Week 2 you must work in the **SIEM** (hunting, event-lake queries, detections, rule testing, ATT&CK coverage). **SOAR** begins with the Week 2 assessment and is mandatory across Weeks 3–4 (playbook execution, approvals, failure handling, automation documentation). The later shifts cannot be completed from the endpoint console alone.
- Readiness score, XP, levels, streaks, disposition accuracy, containment precision, ATT&CK coverage, and after-action reports.
- Free-play practice outside the academy.

## Screens and modules

| Area | Route |
|---|---|
| Command Center | `/dashboard` |
| Alert Queue | `/alerts` |
| Incidents | `/incidents`, `/incidents/[id]` |
| Endpoints | `/endpoints`, `/endpoints/[id]` |
| Process deep-dive | `/processes/[id]` |
| Sandbox | `/sandbox` |
| Threat Hunt | `/hunt` |
| Event Lake | `/logs` |
| Detections | `/detections` |
| Playbooks | `/playbooks`, `/playbooks/[id]` |
| Threat Intel | `/intel` |
| Vulnerabilities | `/vulnerabilities` |
| Identity | `/identity` |
| Email Security | `/email` |
| Network | `/network` |
| Response Center | `/response` |
| SOC Academy | `/academy`, `/academy/[day]` |
| Reports | `/reports` |
| Learning Path | `/learn` |
| Guided lessons | `/learn/lessons/[id]` |
| Shadow replays | `/learn/replays/[id]` |
| Readiness assessment | `/learn/assessment` |
| Skill drill | `/learn/drill` |
| Guided demo | Top-bar **Guide** on every screen |
| Settings | `/settings` |

## Showcase

- `public/readme-command-center.png` — current Command Center hero (dark, WATCHFLOOR).
- Older `*-showcase.png` assets in `public/` document earlier iterations of the product and the learning layer. They are kept for history; the Command Center screenshot above is the canonical current design.

## Simulation model

- **Fictional organization:** Northwind Logistics — 6 sites, 60 users, 150 endpoints across Windows, macOS, Linux, and cloud.
- **Crafted campaigns:** invoice phishing → Cobalt Strike → LSASS → lateral movement; ransomware staging; macOS infostealer; cloud key abuse; BEC/MFA fatigue; Linux web shell and crypto mining.
- **Background noise:** benign admin tooling, software updates, scanners, and legitimate encoded PowerShell so you learn judgment, not pattern matching.
- **Ground truth:** every alert and process has a hidden verdict. Response actions are scored. The debrief reveals what you missed.
- **Virtual clock:** 1 simulated minute per real second at 1×, with 4× and 16× speeds.
- **Live shift ingest:** while the clock runs, new data is inserted at simulation minute **10**, then **30**, then **every 45 minutes** (75, 120, 165…). Each batch adds alerts, a correlated incident, a newly enrolled endpoint, event-lake records, network flows, an email, an identity sign-in, and periodic vulnerabilities; detections update their hit counts. A summary toast and notification announce each batch.
- **Persistence:** versioned `localStorage` (`aegis.soc.state.v1`); reset the simulation from Settings.

## Tech stack

- Next.js **16.4.6** (App Router), React **19.3**
- TypeScript strict
- Hand-written CSS design system — no UI or chart dependencies
- Custom SVG icons and charts
- Deterministic seeded PRNG for replayable telemetry
- `useSyncExternalStore`-based local store
- Client-side simulation engine with localStorage persistence

## Scripts

```bash
npm run dev        # http://localhost:3010
npm run build      # production build
npm start          # serve production build
npm run typecheck  # strict TypeScript
```

## Documentation

- [`prompts.md`](prompts.md) — master build prompt: thesis, audience, world, screens, simulation, voice, WATCHFLOOR design direction, money, build plan.
- [`prd.md`](prd.md) — product requirements, acceptance criteria, release plan.
- [`technical_architect.md`](technical_architect.md) — architecture, data model, store, seed generation, query engine.
- [`design.md`](design.md) — product thesis, personas, UX, module specs, WATCHFLOOR design system.
- [`user_stories.md`](user_stories.md) — personas, journeys, story map, acceptance criteria.
- [`tests.md`](tests.md) — test strategy and test-case catalogue.
- [`features_backlogs.md`](features_backlogs.md) — shipped, partial, next, refused.
- [`instructions.md`](instructions.md) — install, run, test, reset, and deploy overview.
- [`production.md`](production.md) — AlmaLinux + Podman deployment with Postgres, TLS, backups, rollback.
- [`marketing.md`](marketing.md) — segments, positioning, channels, pricing, launch.
- [`security.md`](security.md) — threat model, OWASP Top 10, implemented controls.
- [`overview.html`](overview.html) — internal-only technical/product overview. Open locally; not served by the app.
- [`architecture.md`](architecture.md) and [`installation.md`](installation.md) — deeper original architecture and operations notes.
- [`design-review.md`](design-review.md) — the review trail, including the WATCHFLOOR pass.

## Keyboard shortcuts

`⌘K` command palette · `G` then `D/A/I/E/H/T` navigation · `J/K` move in queue · `Enter` open · `T` triage · `E` escalate · `Esc` close.

## Scope and safety

This is a training simulation. It does not connect to real endpoints, mailboxes, identity providers, or firewalls. All organizations, users, hashes, domains, and infrastructure are fictional. Response actions only mutate simulated state. No malware is included or executed.

## Reset

Settings → **Reset simulation** regenerates the enterprise and keeps your profile/theme. **Reset academy only** clears training progress but keeps the current investigation state.

### 5.21 Ransomware and AI agent threat packs

**Ransomware: double extortion**
- Initial access through valid VPN credentials from a new ASN, then RDP to a finance file server.
- TTPs: valid accounts, remote services, impairment of defenses, backup/shadow-copy destruction, encryption for impact, exfiltration over web service.
- Evidence: backup service stop, `.nwlocked` extension, `RESTORE_FILES.txt`, `nwleaks.onion` leak-site URL, 18 GB pre-encryption upload, encryptor hash.
- Response: protect backups, isolate encryption hosts, preserve note/encryptor, scope data theft, engage legal/comms, verify clean restore; do not pay.
- Learning: “Ransomware: the first 15 minutes” lesson and “Shadow: double-extortion ransomware” replay.

**AI agent data exposure**
- Hidden prompt injection in a vendor PDF tells an internal AI assistant to ignore policy and call an external webhook.
- TTPs: prompt injection (AML.T0051), AI agent tool invocation (AML.T0053), data from cloud storage, exfiltration over web service.
- Evidence: prompt transcript, connector scopes, vector-store retrieval, 42 MB egress, `agent-sync.io`, `45.77.65.211`, OAuth grant time.
- Response: suspend connector, revoke token, preserve prompt/tool-call transcript, scope exposed documents, notify data owner/privacy, block webhook, review other agents.
- Learning: “When an AI agent becomes the insider” lesson and “Shadow: the AI agent data leak” replay.

**Why these are first-class, not novelty content**
- Ransomware and AI incidents change the evidence, the response sequence, and the business conversation.
- They exercise cloud, identity, network, AI-gateway, legal, and communications skills together.
- Detection, intel, playbooks, alerts, incidents, events, network, email, lessons, and replays all carry the scenario so the learner can follow the same case end-to-end.
