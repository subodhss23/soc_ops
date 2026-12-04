# Aegis SOC — Product Design

> **Aegis Security Operations Center** is a browser-based SOC simulator for mastering endpoint detection and response (EDR), extended detection and response (XDR), SIEM investigation, and SOAR automation. It is a training environment modeled on the workflows of CrowdStrike Falcon, SentinelOne Singularity, and Palo Alto Cortex XSIAM/XDR — not a clone of any one console.

---

## 1. Product thesis

Most security training stops at multiple-choice questions. Real SOC work is a continuous loop of **notice → orient → investigate → decide → act → document**. Analysts learn by doing that loop under realistic pressure, with real-looking telemetry, ambiguous signals, and consequences for mistakes.

Aegis SOC gives a single analyst a living enterprise to defend:

- **150 endpoints** across Windows, macOS, Linux, servers, and cloud workloads.
- A realistic identity, email, network, and cloud log estate feeding an XDR pipeline.
- Malicious process trees that can be examined from command line to registry write to outbound C2 connection.
- A 30-day, 8-hour-shift academy that progresses from alert triage to full incident command.
- An open-ended sandbox for free-play hunting and response practice.
- A guided learning path with assigned missions, a persistent Mission Dock, and an in-context screen reference for learners who have never used a SOC platform.

**Goal:** after 30 days × 8 hours of deliberate practice, an analyst should be able to sit down in CrowdStrike Falcon, SentinelOne, Cortex XSIAM, Microsoft Sentinel, or a Splunk SOAR environment and know what to click, what to query, what to contain, and what to write.

### Non-goals

- Not a real security product; no live agents, network scanning, or actual malware execution.
- Not a certification authority; completion is a practice signal, not a credential.
- No multi-tenant SaaS, billing, or real identity provider in v1.
- No backend dependency in v1. The entire simulation runs locally in the browser.

---

## 2. Personas

| Persona | Context | What they need |
|---|---|---|
| **Aspiring SOC analyst** | Career switcher, 0–1 year security experience | Guided shifts, explanations, safe failure, a portfolio of completed investigations |
| **Tier 1 analyst** | Triages 100+ alerts/shift | Speed, keyboard flow, clear severity, dispositions, escalation |
| **Tier 2 / threat hunter** | Deep-dives suspicious behavior | Process ancestry, event pivots, query language, IOC enrichment |
| **Incident responder** | Owns containment and recovery | Case timeline, attack storyline, playbooks, approvals, audit trail |
| **SOC lead / trainer** | Coaches and measures readiness | Skill coverage, ATT&CK gaps, shift reports, after-action reviews |

The primary persona is a motivated learner preparing for a first SOC role. The UI should therefore be **dense enough to feel real** but **legible enough to teach**.

---

## 3. Core loops

### 3.1 Alert triage loop (seconds to minutes)

```
Alert queue → inspect signal → pivot to entity → decide disposition →
assign / close / escalate → document → next alert
```

Design requirements:
- Queue is keyboard-navigable (`J`/`K`, `Enter`, `T` triage, `E` escalate).
- Severity, confidence, source, ATT&CK, and SLA are visible at a glance.
- The alert drawer shows *why it fired*: detection logic, triggering event, process ancestry, related telemetry.
- One-click pivots: endpoint, process, user, hash, IP, domain, incident.
- Closing requires a disposition; malicious alerts closed as benign trigger a coaching review.

### 3.2 Endpoint investigation loop (minutes)

```
Endpoint → process tree → suspicious process → command line / hash / signature →
network + file + registry activity → prevalence + intel → verdict → response
```

The endpoint workspace is the deepest part of the product:
- Process tree with malicious branch highlighting and storyline grouping.
- Process detail with tabs for overview, network, file, registry, modules, and related events.
- Entity side panels for hashes, IPs, domains, and users.
- Response actions (kill, quarantine, isolate, collect forensic package, block hash) with confirmation and status.
- Audited live response shell with `help`, `ps`, `netstat`, `systeminfo`, file preview, command history, and a visible session audit marker.
- An activity timeline that merges process, network, file, identity, and detection events.

### 3.3 Incident command loop (tens of minutes)

```
Escalated alerts → incident workbench → storyline → scope → contain →
eradicate → recover → close with root cause and lessons learned
```

- Alerts merge into incidents; incidents can also be created manually.
- Workbench tabs: Overview, Attack Storyline, Assets, Alerts, Playbook, Notes, Evidence, Response, Activity.
- SLA countdown and severity-driven escalation guidance.
- Containment runs against selected assets with approval and audit.
- Closure captures classification, root cause, impacted systems, and a generated after-action summary.

### 3.4 Threat hunt loop (open-ended)

```
Question → query → histogram → inspect events → pivot → save hunt → detection idea
```

- A practical KQL-like query language over the unified event lake.
- Query templates for common hunts (encoded PowerShell, LSASS access, rare parent-child, beaconing).
- Saved hunts, recent queries, field facets, CSV export.
- "Promote to detection rule" action.

### 3.5 Learning loop (daily)

```
Briefing → shift plan → hands-on objectives → score → debrief → next day
```

- 30 days, four weeks, each day structured as an 8-hour shift.
- Sequential unlock; each day closes with a scored debrief.
- Objectives are verified against real actions in the console, not self-reported.
- XP, accuracy, containment quality, and ATT&CK coverage feed a readiness score.

**Mandatory tool progression — EDR/XDR first, SIEM and SOAR later.**
The first week is endpoint-centric: alert anatomy, process ancestry, triage quality, containment, and the EDR response surface. SIEM and SOAR are not optional electives. From Week 2 onward the learner **must** work in the SIEM (threat hunting, event-lake queries, detection review, rule testing, ATT&CK coverage). SOAR begins with the Week 2 assessment and is mandatory across Weeks 3–4 (running playbooks, approving gated steps, handling failures, and documenting automation outcomes). The affected days cannot be completed from EDR actions alone: Week 2 includes required hunt and detection objectives plus the first playbook run; Week 3 requires playbook execution during ransomware, credential-theft, BEC, and cloud response; Week 4 requires SOAR and detection work in the capstone. The learner is expected to demonstrate the same progression in a real console: endpoint first, then correlation and hunting, then automation and orchestration.

---

## 4. Information architecture

```
/login
/
├── learn                     Learning Mission Control: onboarding, today, path, skills
│   ├── /lessons/[id]         Guided concept lesson + retrieval check
│   └── /replays/[id]         Shadow replay with annotated frames + pause points
├── dashboard                 Command center: shift status, KPIs, live feed
├── alerts                    Triage queue + alert investigation drawer
├── incidents                 Case list + incident workbench
│   └── /incidents/[id]
├── endpoints                 Fleet inventory
│   └── /endpoints/[id]       Endpoint deep-dive workspace + audited live shell
├── sandbox                   Detonation queue, behavior report, IOCs
├── hunt                      SIEM/XDR query console
├── logs                      Raw unified event stream
├── detections                Detection engineering & ATT&CK coverage
├── playbooks                 SOAR library + execution detail
│   └── /playbooks/[id]
├── intel                     Threat intelligence & IOC enrichment
├── vulnerabilities           Exposure management
├── identity                  Identity & sign-in analytics
├── email                     Email security & phishing response
├── network                   Network/DNS/proxy telemetry
├── response                  Action center & audit trail
├── academy                   30-day curriculum map
│   └── /academy/[day]        Shift briefing, objectives, debrief
├── reports                   Analytics, shift handover, after-action
└── settings                  Profile, theme, simulation, reset
```

**Global chrome**
- Collapsible left navigation with live counts.
- Top bar: global search / command palette, simulation clock with speed controls, notification bell, guided demo, theme, analyst menu.
- Mission Dock: persistent floating current-mission panel when a learning mission is active.
- Command palette (`⌘K` / `Ctrl+K`): jump to pages, endpoints, alerts, incidents, actions.
- Toasts for async actions and scoring feedback.
- Right-side inspector drawer used consistently for alerts, endpoints, IOCs, CVEs, users, and emails.

---

## 5. Module specifications

### 5.1 Dashboard — "Command Center"

- Shift header: day, phase, virtual time, running/paused, speed, "End shift" action.
- KPI tiles: open alerts, critical incidents, endpoints at risk, SLA breaches, MTTD/MTTR, detection coverage.
- Alert volume histogram with severity stacking and a 24-hour brush.
- Severity donut and source breakdown.
- "Needs attention" prioritized list: highest-risk unassigned alerts and SLA-at-risk incidents.
- ATT&CK coverage strip with warm cells.
- Fleet health: OS mix, agent versions, isolation state, stale agents.
- Live activity ticker: detections, sign-ins, email verdicts, response actions.
- Academy card: today's focus, progress, next objective.

### 5.2 Alerts

- Saved views: My queue, Unassigned critical, SLA at risk, New today, All.
- Faceted filters: severity, status, source, ATT&CK tactic, assignee, time.
- Sortable table, multi-select, bulk assign/close/escalate.
- Row severity treatment, detection source icon, endpoint/user, confidence, age, SLA.
- Alert drawer:
  - Header: title, severity, status, confidence, SLA.
  - "Why this fired" detection logic with highlighted fields.
  - Triggering event + process context.
  - Entity chips (host, user, hash, IP, domain).
  - Tabs: Overview, Telemetry, Process tree, Related, Notes.
  - Actions: assign, triage, escalate to incident, close with disposition, create IOC, run playbook.
- Coaching: after closing, a quality banner explains whether the disposition matched ground truth (unknown to the analyst beforehand).

### 5.3 Incidents

- List: severity, status, owner, SLA, alert count, affected assets, updated.
- Workbench:
  - **Overview:** executive summary, attack narrative, MITRE chain, risk score, impacted assets, containment status.
  - **Attack graph:** entity graph across initial access, identity, endpoint, execution, command-and-control, and impact. Nodes are inspectable and pivot to the underlying record.
  - **Storyline:** chronological attack chain with process/file/network/identity events; click to inspect.
  - **Assets:** affected endpoints and users with isolation status and quick actions.
  - **Alerts:** linked detections, add/remove.
  - **Playbook:** recommended and running playbooks, step-level progress, approvals.
  - **Notes:** analyst notes with timestamps and author; shift handover flag.
  - **Evidence:** forensic packages, files, screenshots, hashes.
  - **Response:** isolation, process termination, hash/IP/domain blocks, identity actions; full audit.
  - **Activity:** every state change.
- Close incident: classification, root cause, containment confirmation, lessons learned; generates a debrief.

### 5.4 Endpoints

- Fleet table: hostname, OS, IP, user, department, risk, agent status, isolation, last seen, open detections.
- Filters: platform, status, criticality, department, risk band, isolation.
- Endpoint workspace:
  - Header with risk score, isolation state, last seen, agent version, logged-in user.
  - Response bar: isolate/release, collect forensic package, scan, restart agent, uninstall protection (gated).
  - Tabs: Overview, Processes, Network, Timeline, Files, Autoruns, Users, Software, Vulnerabilities, Detections, Response history.
  - Overview: hardware/OS, agent health, disk encryption, firewall, exposure, risk drivers, open alerts, recent activity.
  - Processes: searchable tree/table with verdict, signer, user, PID, hash, CPU/memory, storyline. Malicious branches marked.
  - Timeline: merged event stream with filters.
  - Files: recent file writes, executions, quarantine events.
  - Autoruns/services/scheduled tasks with persistence indicators.
  - Software inventory with versions and known CVEs.

### 5.5 Process deep-dive

The defining view of the product. A process record includes:
- Identity: name, path, PID/PPID, user, start/end, integrity level, architecture.
- Command line (with encoded-content decoding preview where relevant).
- Hashes (SHA-256, MD5), signature status, signer, certificate issuer.
- Verdict, confidence, prevalence, first seen in org, execution count.
- Parent chain rendered as a vertical lineage with each ancestor inspectable.
- Children and sibling processes.
- Network connections: destination, port, protocol, bytes, DNS, JA3, geo/ASN, reputation.
- File operations: create/write/delete/rename with paths and hashes.
- Registry operations (Windows) / launchd & plist changes (macOS) / systemd & cron (Linux).
- Loaded modules/DLLs.
- MITRE techniques with tactic colors.
- Related detections, alerts, IOCs, incident.
- Response: kill process, quarantine file, block hash, isolate host, collect triage package.
- "Explain this process" plain-language analyst summary.

### 5.6 Threat hunting / SIEM

- Query editor with syntax highlighting-lite, examples, run button, time range, limit.
- Supported pipeline: free-text search, `source == "edr"`, `severity in (...)`, `contains`, `startswith`, `| where`, `| summarize count() by field`, `| sort by ts desc`, `| take n`.
- Histogram of matching events, field summary, results table, JSON event drawer.
- Saved hunts with create/update/delete, recent query history with match counts, and "promote to detection".
- Data sources: EDR, identity, email, network, cloud, DNS, firewall, vulnerability.

### 5.7 Detection engineering

- Rule library with health (enabled, noisy, untested), severity, source, ATT&CK, hit count, false-positive rate.
- Rule editor: name, description, severity, source, query, schedule, ATT&CK mapping, response guidance.
- "Test rule" runs against the event lake and shows matches.
- Test with match counts, edit logic, duplicate, enable/disable, and emit a simulated alert from a matching event.
- Toggle, duplicate, tune (suppress fields), view recent hits.
- ATT&CK coverage matrix across 14 tactics with detection counts and gaps.

### 5.8 SOAR playbooks

- Categorized library: phishing, ransomware, credential theft, isolation, enrichment, notification.
- Playbook detail: trigger, inputs, visual step chain (enrichment → decision → approval → action → notify), integrations, version, owner.
- Run against an incident with a live execution drawer; enable/pause, duplicate, and delete custom playbooks.
- Custom playbook builder with typed steps, integrations, and approval gates.
- Step statuses, outputs, manual approval gates, elapsed time.
- Cancel a running run, retry failed or cancelled runs, and review execution history and success rate.

### 5.9 Threat intelligence

- IOC table: type, value, verdict, confidence, source, first/last seen, actor/campaign.
- Enrichment drawer: VT-style engine ratio, WHOIS, passive DNS, related IOCs, linked alerts, ATT&CK software.
- Pivot from any hash/IP/domain in the app.
- Add IOC manually; block to EDR/firewall.
- Feed health and ingestion stats.

### 5.10 Vulnerability management

- CVE inventory with CVSS, EPSS, exploit availability, patch status, affected assets.
- Risk-prioritized view (exposure × exploitability × asset criticality).
- CVE drawer: description, affected software, remediation, linked detections, assets.
- Actions: create ticket, accept risk, mark patched.

### 5.11 Identity

- User directory with risk, MFA, privilege, last sign-in, department.
- Sign-in events: success/failure, geo, device, MFA method, risk reason.
- Detections: impossible travel, password spray, MFA fatigue, token theft, new device.
- Actions: force reset, revoke sessions, disable account, require MFA.

### 5.12 Email

- Message trace: sender, recipient, subject, verdict, attachments, URLs, delivery action.
- Phishing submissions queue.
- Message drawer with header analysis, URL/attachment detonation, related clicks.
- Actions: purge, block sender, block URL, create incident.

### 5.13 Network

- Connections table: src/dst, port, protocol, process, bytes, verdict, geo.
- Top talkers, rare destinations, DNS queries, proxy categories.
- C2/beaconing detections with confidence and related endpoints.

### 5.14 Response center

- Unified action ledger: type, target, requester, status, timestamp, reversibility, impact.
- Filters by status/type; retry failed actions; reverse reversible actions.
- Audit log of every analyst action, including dispositions and notes.

### 5.15 Academy

- 30 day cards across 4 weeks, locked/active/completed.
- Day page: focus, 8-hour shift plan (4 blocks), briefing, key concepts, hands-on objectives, scoring rubric, resources.
- "Start shift" starts the virtual clock and pins the day's objectives.
- Objective verification against real console activity; progress ring.
- Debrief: score, accuracy, response quality, lessons, recommended next day.
- Readiness dashboard: XP, level, streak, ATT&CK techniques practiced, containment accuracy.

### 5.16 Reports

- Shift handover generator: open items, critical incidents, actions taken, watchlist.
- SOC performance: MTTD/MTTR proxy metrics, disposition mix, false-positive rate, automation coverage.
- ATT&CK coverage and gaps.
- Incident after-action report, printable.
- CSV export for tables.

---

## 6. Simulation engine

### Virtual clock
- A shift is 480 simulated minutes (08:00–16:00 or 16:00–24:00).
- Default speed: **1 simulated minute per real second** (an 8-hour shift in 8 real minutes). Speeds: 1×, 4×, 16×, paused.
- Clock starts paused at 1× after sign-in. The analyst manually presses play; free-play can then run continuously.
- Crossing thresholds injects scheduled alerts/notifications and updates the "live" feel.

### Data generation
- Deterministic seed → identical enterprise on every load and server render.
- Fictional company **Northwind Logistics** (a global freight and warehouse operator) with 60 users, 150 endpoints, 6 sites, cloud workloads.
- Real MITRE technique IDs and realistic malware behaviors; fictional IOCs, hashes, users, and infrastructure.
- Crafted incident packages (phishing → loader → C2 → credential access → lateral movement → ransomware) plus background noise.
- All timestamps relative to a fixed simulation epoch, not wall-clock time, so the dataset is stable and replayable.

### Ground truth and coaching
- Every alert has a hidden `isTruePositive` and `correctDisposition`.
- Every endpoint/process has a hidden malicious flag.
- Response actions are scored:
  - Correct containment: +XP, incident progress.
  - Unnecessary isolation/kill: −XP and a business-impact note.
  - Destructive action on a critical server: stronger penalty and explicit confirmation.
- Debrief reveals ground truth, detection gaps, and the "ideal path" for the scenario.

### Persistence
- The full mutating state (alerts, incidents, endpoints, progress, clock, actions, notes, settings) is versioned and stored in `localStorage`.
- Base telemetry and lazy process detail are regenerated deterministically, keeping the saved payload small.
- "Reset simulation" wipes state and regenerates the enterprise.

---

## 7. Visual design language — WATCHFLOOR (v3, current)

> This section supersedes the earlier "calm command" / Dark Sunset direction. The v3 redesign replaced the gold-on-teal palette, the condensed display type, and the card-based KPI row after review. The reasoning is recorded in `design-review.md` and `prompts.md` §11.

**Concept:** *WATCHFLOOR.* A serious internal tool used by people on shift. Graphite and paper, hairline rules, tabular figures, monospaced metadata, flat surfaces. Closer to a flight deck, a terminal, or a well-made industrial instrument than to a SaaS marketing page. The nerd delight is in the details an analyst recognizes — status bar, breadcrumb, ATT&CK IDs, audit ledgers, a real clock — not in gradients.

### 7.1 Palette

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

Rules:

- No gold, no neon cyan, no purple/indigo gradient. Color is reserved for severity, source, health, and interaction.
- The primary action is monochrome — near-white on dark, near-black on light. There is one filled primary action per state.
- Secondary actions are hairline outlines. Tertiary actions are ghosts.
- Status always has a label and a position; never hue alone.

### 7.2 Typography

- **IBM Plex Sans** (400/500/600) for UI, prose, and titles.
- **IBM Plex Mono** (400/500) for identifiers, hashes, command lines, timestamps, KPI values, table headers, and micro-labels.
- No display face. Page titles are `clamp(23px, 2.1vw, 29px)` at 600 with `-0.022em` tracking. Panel titles 12.5px. Body 13px/1.5. Tables 12px. Metadata 9–10px mono uppercase.
- KPI values are 27px mono with tabular numerals. They are data, not poster numbers.
- No large condensed greeting as the page's primary hierarchy. The greeting on Command Center is a 29px line, not a 60px hero.

### 7.3 Structure

- 4px spacing grid. 1px low-contrast rules. Flat surfaces. 4px panel radii, 3px control radii, 2px chips. No glassmorphism, no glow, no background grid.
- Rail: 236px expanded, 220px at ≤1080, 78px icon rail at ≤900, sheet at ≤720.
- Top bar: 52px with breadcrumb (`NWL / SOC / page`), command search, clock, Guide, notifications, theme, profile.
- Status bar: 26px fixed at the bottom — simulation state, org/watch, local store, simulated clock, `⌘K`, version. The mission dock and guide panels sit above it.
- Panels: one hairline border, 42px header, no shadow. Open KPI ledger strip instead of six boxes.
- Tables: 12px text, 40px rows, 8.5px mono uppercase headers. Dense forensic tables scroll inside their container.
- Drawers: full-height evidence surface, 1px border. Modals: 6px radius, one shadow.
- Login: a flat access page with a simulated watch-floor transcript, not an orbit graphic.

### 7.4 Data display

- Tables are first-class. Numbers are tabular. Severity is color + label + position.
- Charts: flat bars, thin muted grid, mono axis labels. No gradients or glow.
- Sparklines are removed from the KPI strip; the chart panel owns the time series.
- ATT&CK matrices and process trees stay data-dense and readable at a glance.

### 7.5 Motion

- 120–180ms ease-out; motion explains state, not decoration.
- Count-up only for values changed by an action.
- Confetti only after a completed day or closed incident, 2.4 seconds, disabled under reduced motion.
- The simulation clock is isolated and does not re-render the page.

### 7.6 Accessibility

- WCAG AA contrast targets. `--faint` was lifted after review because 8.5px metadata is only acceptable when it is readable.
- Focus is a 1px action-colored outline, offset 2px; the command palette suppresses the inner focus ring.
- Every icon-only control has an accessible label and a tooltip.
- 390px to 1600px tested. No horizontal page overflow.
- Every destructive action confirms blast radius and reversibility.
- Light and dark modes are both first-class, not an inversion.

### 7.7 Signature screens

1. **Command Center** — open KPI ledger, stacked alert volume, severity donut, prioritized worklist, academy card, live detections.
2. **Alert Queue** — dense ledger with saved views, evidence-first drawer, dispositions.
3. **Endpoint Process Tree** — the deepest investigation surface: ancestry spine, verdict chips, inline telemetry.
4. **Incident Workbench** — storyline, ATT&CK attack graph, response playbooks, audit.
5. **Sandbox** — detonation report with behavior chain and signatures.
6. **Academy** — 30-day shift map with active/locked day cards and a readiness strip.
7. **Status bar** — the small always-on chrome that makes the product feel operated rather than demoed.

---

## 8. Content and copy

- Analyst tone: direct, specific, never alarmist.
- Every empty state teaches ("No critical alerts. Check SLA-at-risk and unassigned highs.").
- Every destructive action has a confirmation with blast radius.
- Explanations are one click away: "Why this matters", "What to check next", "MITRE context".
- Simulated data is clearly labeled: *Simulation environment — no real telemetry.*

---

## 9. Success metrics for the learner

- **Readiness score:** weighted blend of completed objectives, disposition accuracy, containment accuracy, ATT&CK techniques practiced, and incident closures.
- **Time-to-triage:** median simulated minutes from alert creation to first action.
- **Containment precision:** correct isolations ÷ total isolations.
- **Coverage:** distinct ATT&CK techniques investigated.
- **Consistency:** streak and shifts completed.

A learner at 100% readiness should be able to explain, for any alert: what fired, on which entity, why it matters, what to check, what to contain, and how to document it.

---

## 10. Responsive behavior

- **≥1280px:** full sidebar, three-pane investigation layouts, side drawers.
- **1024–1279px:** collapsed sidebar, drawers overlay content.
- **768–1023px:** icon rail, single-column dashboards, tables horizontally scroll.
- **<768px:** top navigation sheet, stacked cards, bottom action bar in detail views. The app remains usable for triage and reading, but deep investigation is optimized for desktop.

---

## 11. Out of scope for v1

- Real integrations (EDR APIs, ticketing, Slack, email gateways).
- Multi-user collaboration, live chat, shared cases.
- Custom scenario authoring UI.
- Backend persistence, SSO, RBAC enforcement.
- Actual file detonation or malware execution.

### 5.17 Sandbox detonation

- Queue of detonation reports with verdict, family, score, source, host, and analysis time.
- Report detail: score ring, file metadata, behavior chain with offsets, dropped artifacts, network callbacks, registry changes, signatures, ATT&CK mapping, indicators, and a guest desktop capture.
- Actions: block hash, add to threat intel, pivot to the endpoint, hunt a callback, detonate a quarantined artifact.
- One primary action per view: **Detonate sample**. The new report appears immediately as *Analyzing*, then resolves with a completed verdict so feedback lands well inside the 400ms interaction budget.

### 5.18 Guided demo

- **Demo Analyst onboarding:** a first-run invitation offers a short guided path or solo exploration. Dismissal and step progress are stored locally.
- **Two modes:** *Guided path* is a 17-step chaptered tour across orientation, triage, investigation, detonation, response, hunting, and the academy. *This screen* is a browsable reference for every annotated tab, button, table, and panel on the current route.
- **Mechanism over labels:** each stop explains what the control is, how it works, and what decision it supports. Steps can navigate to a route, activate a tab, open a drawer or live shell, and highlight the exact DOM target.
- **Non-blocking:** the guide card floats beside the work; targets receive an action-colored outline but remain interactive. `←`/`→` move, Escape closes, and the guide never hides required information.
- **Discoverability:** a persistent top-bar Guide control is available to every profile; the Demo Analyst gets a stronger launcher and an explicit onboarding invitation.
- **Coverage:** Command Center, Alert Queue, Incidents and attack graph, Endpoints and process forensics, Live shell, Sandbox, Threat Hunt, Academy, Detections, Playbooks, Response, Reports, Settings, plus global navigation and the command palette.

### 5.19 Live shift data

- While the simulation clock runs, the enterprise grows instead of sitting still.
- Injection cadence: **minute 10**, **minute 30**, then every **45 minutes** (75, 120, 165 … 435).
- Each batch adds:
  - 2 generated alerts plus one crafted pending alert while the crafted queue lasts
  - 1 correlated incident linked to the batch alerts
  - 1 newly enrolled endpoint, visible in fleet counts and the endpoint table
  - 8 event-lake records, 2 network flows, 1 email, 1 identity sign-in
  - 1 vulnerability on alternating batches
  - detection hit counts and source `lastEvent` timestamps
- A notification and toast summarize the batch: `+2 alerts · +1 incident · +1 endpoint · +8 events …`.
- Records are deterministic for a given day and batch, use unique IDs, and persist. The live event/network slices are stored separately so the seed lake is not duplicated.

### 5.20 Learning platform

**Primary customer:** 60% of learners have never used a professional SOC platform. The product must make the first 10 minutes obvious and produce evidence toward employment, not just XP.

**Core model:** Path → Shift → Mission → Step.

- **Path:** SOC Analyst → Level 2 → IR Lead.
- **Shift:** themed block, e.g. Day 1 — First shift on the queue.
- **Mission:** one assigned outcome, 3–10 minutes, validated from real actions.
- **Step:** one observable action in the console.

**Mission Control (`/learn`)**
- First-run onboarding: target role, experience, available time.
- Mode selection: Guided, Assisted, Solo.
- Current mission card with one primary **Continue** action.
- Why-now explanation, time estimate, success criteria.
- Next three missions, not the entire 30-day wall.
- Skill profile from action evidence, not page visits.
- Tool translation: Falcon, Singularity, XSIAM, Splunk, Sentinel.
- Portfolio of completed missions and interview-ready explanations.

**Mission Dock**
- Visible on every console route while a mission is active.
- Shows mission title, current step, progress, hint, **Go to step**, and **Open path**.
- Routes to the step, activates tabs/drawers where safe, and highlights the target.
- Never blocks navigation; it is a guide, not a modal.

**Mission validation**
- Each step has an action key from the real simulation (`alert.inspect`, `alert.close.correct`, `endpoint.isolate`, `hunt.run`, `incident.close`, etc.).
- A step completes only when the action count increases after mission start.
- Steps can complete out of order; the dock points to the first incomplete step.
- Completion awards XP, skill evidence, a debrief, and an interview sentence.

**Modes**
- **Guided:** full step, hint, and highlight scaffolding.
- **Assisted:** goal plus hints on request.
- **Solo:** goal only, debrief after.
- **Assessment:** no hints, scored against a rubric.

**Learning science**
- Gradual release: Shadow → Assist → Lead.
- Retrieval practice, spaced review, interleaving, deliberate practice, immediate correction.
- Confidence calibration and misconception tags in the debrief.
- Hints fade as evidence grows; XP is secondary to skill evidence.

**Guided lessons**
- 2–3 minute concept lessons: one idea, a live example from the simulation, and a retrieval question.
- Answer feedback explains the mechanism; the lesson finishes only on the correct answer.
- Completion awards skill evidence and an interview-ready sentence.
- Lessons are recommended before the related mission, not required.

**Shadow replays**
- 3–4 minute annotated replays of an analyst handling a real simulated case.
- Frames show the timestamp, what happened, evidence chips, and the analyst action.
- Auto-play pauses at a decision point with options and feedback.
- Completion produces a takeaway, one correction, and an interview sentence.
- Replays are recorded evidence and never change live simulation state.

**Readiness assessment**
- Eight scenario questions across triage, process, containment, hunting, identity, ransomware, AI, and SOAR.
- No hints, no step checklist, no immediate answer feedback.
- Every answer requires a confidence rating.
- Results show score, skill breakdown, calibration, readiness label, weakest skill, and history.
- Assessment mode is separate from guided/assisted/solo mission play.

**Footer**
- Persistent status bar: simulation state, org/watch, local-first store, simulated clock, keyboard hint, version.
- The old marketing footer (credit line) was removed during the WATCHFLOOR redesign.

**Lists and pagination**
- Every table or card list is paged at 20 rows.
- Footer shows total, visible range, and numbered pages with previous/next.
- Pagination resets on filter change and clamps when the result set shrinks.
- Long values wrap inside their cell; command lines use a block container with `overflow-wrap: anywhere`.

**Dark-mode legibility**
- Body text, muted text, and faint metadata are tuned separately; metadata never drops below readable contrast on `--surface`.
- Radial scores center the number optically and place the label inside the lower arc.

**Adaptive next action**
- A compact strip at the top of Mission Control: icon, kicker, one-line title, a two-line reason, and one primary CTA.
- It is hidden when it would repeat the mission card already on screen; the mission card carries its own CTA.
- The strip states the action, the reason, the time cost, and the skill it serves.
- Priority: continue an open mission → first mission for a new learner → stale assessment → concept for the weakest skill → replay → next mission → mixed drill.
- Never infer a weakness before the learner has produced evidence.

**Skill radar and drills**
- Radar shows coverage shape across the path skills, not a talent score.
- Drills are five questions weighted to the weakest skills, with instant feedback and an explanation.
- Drills add evidence and persist history; they do not change the assessment score.
- Correct answers reveal green; the chosen wrong answer reveals red and the reason.
- Drill intro: one hero with copy on the left and session facts on the right, then focus skills and the session plan.
- Drill question: main card plus a sticky rail with focus skill, live counters, and a session strip with progress dots.
- Drill result: score, evidence added, answer review with reasoning, coverage, and history.

**Portfolio export**
- One click exports a Markdown portfolio with profile, path, readiness, skill evidence, assessments, completed missions, lessons, replays, tool mapping, and interview statements.
- The portfolio is the learner’s external proof of work.

**Career layer**
- Every mission explains the equivalent work in CrowdStrike Falcon, SentinelOne Singularity, Palo Alto XSIAM, Splunk, or Microsoft Sentinel.
- Debrief includes “what you can say in an interview.”
- Portfolio evidence can be shown to an employer.
