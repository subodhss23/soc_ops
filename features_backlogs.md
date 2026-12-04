# Aegis SOC — Features & Backlog

Living status. **Shipped** means usable in this build. **Partial** means there is a real surface but the production-grade version is incomplete. **Next** is committed. **Later** is wanted but not scheduled. **Refused** is deliberate.

---

## 1. Shipped (v1)

### Console

- [x] Deterministic Northwind Logistics seed: 150 endpoints, 60 identities, 325+ alerts, 46 detections, 8 incidents, 9 sources.
- [x] Command Center: shift state, open KPI ledger, alert volume, severity mix, priority queue, academy card, live detections, fleet health, ATT&CK coverage.
- [x] Alert Queue: search, severity/status filters, saved views, bulk actions, pagination, evidence-first drawer, dispositions, coaching for bad closes.
- [x] Incidents: list, workbench, narrative, storyline, attack graph, assets, alerts, playbook, notes, evidence, response, activity, close/debrief.
- [x] Endpoints: fleet inventory, risk, agent health, isolation, exposure, process tree, process deep dive, timeline, autoruns, users, software, vulnerabilities, detections, response history.
- [x] Response actions: kill, quarantine, isolate, collect forensics, block hash/IP/domain, identity reset, playbook execution, confirmations, blast radius, async status, audit ledger.
- [x] Live response shell: audited session, `help`, `ps`, `netstat`, `systeminfo`, file preview, history.
- [x] Sandbox: detonation report, behavior chain, dropped files, callbacks, registry, signatures, IOCs, ATT&CK; block/intel/pivot/hunt.
- [x] Hunt: KQL-shaped query, templates, saved hunts, recent queries, histogram, CSV export, promote to detection.
- [x] Event Lake: source filters, event table, volume chart.
- [x] Detections: rule inventory, hits, FP rate, fidelity, last hit, enable/disable, review, coverage matrix.
- [x] Playbooks: catalogue, steps, integrations, success rate, approvals, execution history.
- [x] Threat Intel: IOCs, actors, campaigns, confidence, sightings, pivot.
- [x] Vulnerabilities: CVEs, EPSS, exposure, affected assets, exploit state.
- [x] Identity / Email / Network signal surfaces.
- [x] Response Center ledger.
- [x] Reports: handover, readiness, accuracy, containment precision, ATT&CK coverage, case review, audit completeness, executive briefing practice.
- [x] Settings: theme, density, motion, guidance, simulation controls, data export, reset.

### Learning

- [x] 30-day academy map and day plans, objectives verified by evidence.
- [x] Onboarding: role, experience, time; three paths (SOC Analyst, Level 2, IR Lead).
- [x] Missions, Mission Dock, step validation, debrief, hints, retry.
- [x] 20 guided lessons and shadow replays with retrieval checks and decision pauses.
- [x] Readiness assessment: 8 scenarios, confidence calibration, skill breakdown, history.
- [x] Adaptive drills: weakest-skill weighting, instant feedback, evidence.
- [x] Next-best-action engine.
- [x] Skill radar.
- [x] Portfolio export (Markdown).
- [x] Tool translation for Falcon, Singularity, XSIAM, Splunk, Sentinel.
- [x] Guided demo: 17-stop path, screen reference, Show me, mobile sheet.
- [x] Two threat packs: double-extortion ransomware and AI-agent data exposure, end-to-end.

### Design and platform

- [x] WATCHFLOOR v3 visual system: graphite/paper, IBM Plex, hairline rules, monochrome primary action, semantic severity.
- [x] Light and dark themes.
- [x] Persistent status bar, breadcrumb, command palette, notifications.
- [x] Responsive at 390–1600; dense tables scroll in-container.
- [x] Versioned local-first persistence with reset.
- [x] Deterministic live ingest on the simulation clock.
- [x] Strict TypeScript and production build passing.

---

## 2. Partial

- [ ] **Google OIDC** — mock analyst profiles only; production auth is specified, not wired.
- [ ] **Stripe** — no checkout or webhook code in this build.
- [ ] **PostHog** — no analytics events emitted yet.
- [ ] **Postgres** — no account/progress database in this build.
- [ ] **Paywall** — no entitlement gate yet.
- [ ] **Unit/e2e test runner** — release gate is typecheck + build + manual matrix.
- [ ] **Portfolio PDF** — Markdown export only; browser print exists, no designed PDF.
- [ ] **Team / manager view** — readiness exists for one analyst, not a cohort.
- [ ] **Content versioning** — seed version exists, but no migration story for saved progress across content releases.

---

## 3. Next (production phase)

| Feature | Why | Effort |
|---|---|---|
| Google OIDC + sessions | Real accounts, workspace standard | M |
| Postgres schema + migrations | Durable progress, portfolio, audit | M |
| Entitlement middleware | Server-side paywall, no client unlock | M |
| Stripe Checkout + customer portal | Revenue | M |
| Stripe webhook reconciliation | Correct access after renew/fail/cancel | M |
| PostHog event taxonomy | Funnel and retention measurement | S |
| Account progress sync | Continue on another device | M |
| Team view | Manager readiness and coverage | L |
| Paywall screens | Day 3 gate, restore, plan comparison | S |
| Seed/content version migration | Do not destroy a learner's shift | M |
| CI: typecheck + build + Playwright | Stop regressions | M |
| Accessibility audit with axe | Release gate | S |

---

## 4. Later

- Second enterprise (healthcare/OT), new seed and threat packs.
- Instructor mode: assign a shift, review debriefs, cohort ATT&CK gaps.
- Shared hunts/detections between learners (moderated).
- Voice debrief practice with transcription and rubric.
- Mobile-specific forensic card view.
- Designed PDF portfolio.
- Localization (ES, PT-BR, DE, JA) for the learning layer.
- More AI-agent scenarios: tool misuse, data poisoning, agent-to-agent escalation.
- Sandbox artifact upload UI (still simulated).
- "Replay my shift" export.
- Public API for LMS integration.

---

## 5. Refused

- Real malware execution.
- Live endpoint, mailbox, identity-provider, or firewall connections.
- Certifications or exam pass guarantees.
- Stock-photo "hacker" imagery.
- Dark-pattern paywalls (fake countdowns, hidden cancel, forced card for the demo).
- AI-generated incident reports presented as analyst work without disclosure.
- Copying a real vendor's UI pixel-for-pixel. We model the workflow; we do not clone the product.
- Sending evidence text, hostnames, hashes, or emails to analytics.

---

## 6. Backlog rules

1. A feature that does not create a defensible decision or a shipped artifact waits.
2. Every new scenario must include the detection, alert, incident link, IOC, lesson/replay, and playbook together.
3. Every paid feature needs an entitlement check on the server, not only a hidden button.
4. Every destructive action needs a confirmation, blast radius, and audit entry before it ships.
5. Every design change updates `design.md`, `design-review.md`, and the README screenshot.
6. A new route is not done until it is in the test matrix at 390 and 1600 in both themes.
