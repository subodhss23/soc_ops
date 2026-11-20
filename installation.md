# Aegis SOC — Installation & Operation

## Requirements

- Node.js **20.9+** (tested on Node 26)
- npm **10+**
- A modern browser with `localStorage` enabled
- No database, API keys, Docker, or external services

## Quick start

```bash
cd 154_soc_ops_sim
npm install
npm run dev
```

Open **http://localhost:3010**.

The app boots into a mock sign-in screen. After sign-in, new learners land on **Learning Path** (`/learn`), not the raw Command Center. Choose one of the demo analyst profiles:

| Profile | Role | Best for |
|---|---|---|
| Alex Mercer | Tier 2 Analyst | Default, full access |
| Priya Nair | Tier 1 Analyst | Triage-focused walkthrough |
| Marcus Cole | IR Lead | Incident command / containment |
| Demo Analyst | Guided onboarding / sandbox | First-time tour, screen reference, safe exploration |

The password field is pre-filled (`aegis-demo`) and is not validated against a real identity provider.

### Training progression

Week 1 is deliberately EDR/XDR-heavy: alert anatomy, process forensics, triage, and containment. Do not expect to stay there. Later academy days require SIEM and SOAR work:

- **Week 2 — SIEM:** threat hunts, event-lake queries, detection review, rule testing, and ATT&CK coverage; the first SOAR playbook is also required.
- **Weeks 3–4 — SOAR:** deeper playbook execution, approvals, failure handling, and automation documentation alongside incident command.

These are verified objectives, not optional reading. Completing the later days from the endpoint console alone is not possible.

## Scripts

```bash
npm run dev        # Development server on :3010
npm run build      # Production build
npm start          # Serve production build on :3010
npm run typecheck  # Strict TypeScript check
```

## Learning platform

The learning layer is the default experience for new learners.

- **Mission Control** at `/learn` asks three questions: target role, experience, and available time.
- It builds a path: **SOC Analyst → Level 2 → IR Lead**.
- The first mission is assigned by a named shift lead with an outcome, why-now, steps, success criteria, and hints.
- The **Mission Dock** stays available while a mission is active, floating above the console. It shows the current step, hint, progress, and a Go to step action.
- Mission steps validate from real console actions, not page visits.
- Completion awards XP, skill evidence, a debrief, and an interview-ready explanation.
- **Open console** is always available for free play.
- **Threat packs:** double-extortion ransomware and AI-agent data exposure span alerts, incidents, detections, IOCs, lessons, replays, and response playbooks.
- **Readiness assessment** is an eight-scenario, no-hint check with confidence calibration and a skill breakdown.
- **Skill drills** are five-question practice sets weighted to the weakest skill, with instant feedback.
- **Lists** are paged at 20 rows; use the page numbers or arrows in the table footer.
- **Guided lessons** teach one concept with a live example and a retrieval check.
- **Shadow replays** show an annotated analyst decision path with pause points.
- **Tool translation** maps the work to CrowdStrike Falcon, SentinelOne Singularity, Palo Alto XSIAM, Splunk, and Microsoft Sentinel.

Learning state is stored inside the simulation snapshot. Resetting the simulation resets the learning path as well.

## First-run walkthrough

### Learner: first mission

1. Sign in as any analyst.
2. On `/learn`, choose your target role, experience, and time budget.
3. Press **Build my path**.
4. Start the first mission: **Triage the first alert**.
5. Follow the Mission Dock through open → evidence → note → close.
6. Read the debrief and the interview sentence.
7. Open **Guided lessons** for the concept behind the mission, or **Shadow replays** to watch a decision path.
8. Choose the next mission or **Open console** for free play.

### Demo Analyst: guided interface tour

1. **Sign in** as **Demo Analyst**.
2. The first-run invitation appears in the lower-left corner. Choose **Start guided demo**.
3. The guide card walks through 17 stops across the real console. It navigates for you after you press **Next**, highlights the exact control, and explains what it is and how it works.
4. Switch to **This screen** in the guide card to browse every annotated tab, button, table, and panel on the current route. Use **Show me** to locate a control.
5. Use the top-bar **Guided demo** button, `⌘K` → Guided demo, the mobile navigation, or the analyst menu to reopen it. Progress resumes after refresh.
6. When ready, choose **Explore solo**, start Day 1, or open the sandbox and free-play.

### Analyst walkthrough

1. **Sign in** as Alex Mercer.
2. On the **Command Center**, start the shift clock (top right). Watch the live feed.
3. Open **Alerts** and triage the top critical alert:
   - Read "Why this fired".
   - Open the endpoint → process tree.
   - Inspect the malicious process, command line, hash, network, and lineage.
   - Escalate to an incident, or isolate the host.
4. Open the generated **incident** → read the storyline → run a playbook → contain assets → close with a root cause. Open the **Attack graph** tab to see the entity relationships and pivot from a node.
5. From an endpoint, open **Live shell** to run an audited simulated response session.
6. Open **Sandbox** → **Detonate sample**, choose a quarantined artifact or paste a hash, and inspect the behavior chain, dropped files, callbacks, signatures, and IOCs.
7. Visit **Academy → Day 1** and start the guided shift. Objectives verify against the actions you just performed.
8. Try **Hunt** with the template `Encoded PowerShell` and promote a query to a detection rule.
9. Refresh the page: alerts, notes, incident state, clock, guide progress, and academy progress persist.

## Guided demo

The guide is available to every profile; the Demo Analyst gets a first-run invitation and a stronger launcher.

- **Guided path** — chaptered tour: orientation, triage, endpoint forensics, live shell, sandbox, incident graph, hunting, academy.
- **This screen** — route-aware reference for the current console view. It covers tabs, buttons, tables, panels, metrics, and inputs, with **Show me** highlighting and state-aware opening of drawers/tabs.
- The card floats above the workspace and does not block interaction.
- Keyboard: `←` / `→` move, `Esc` closes. The page remains scrollable.
- Progress is stored in `aegis.guide.v1`; restart from the guide card or Settings.
- Turning off **Inline guidance** in Settings hides the first-run invitation but not the top-bar guide.

## New response surfaces

| Surface | Where | What it does |
|---|---|---|
| Sandbox | `/sandbox` | Detonate a hash or quarantined artifact; inspect verdict, behavior chain, dropped files, network, signatures, ATT&CK, and IOCs |
| Attack graph | Incident → **Attack graph** tab | Six-lane entity graph with inspectable nodes and pivots |
| Live shell | Endpoint → **Live shell** | Audited simulated remote terminal with `ps`, `netstat`, `systeminfo`, file preview, and history |

## Live shift data

While the clock runs, the environment grows on a fixed cadence:

- **Minute 10** — first ingestion batch.
- **Minute 30** — second batch.
- **Every 45 minutes after that** — 75, 120, 165, 210, 255, 300, 345, 390, 435.

Each batch adds alerts, a correlated incident, a newly enrolled endpoint, event-lake records, network flows, an email, an identity sign-in, and periodic vulnerability data. Detection hit counts update too. A toast and notification summarize the batch.

At 1× the first batch arrives after 10 real seconds (10 simulated minutes). At 16× the cadence is much faster, which is useful for testing.

## Simulation clock

- Located in the top bar. Each sign-in resets the clock to **paused at 1×**; press play to start the shift.
- Speeds: pause, 1×, 4×, 16× (1 simulated minute per real second at 1×).
- A shift is 480 simulated minutes (08:00–16:00).
- At 16× an entire shift takes ~30 real seconds; at 1× it takes 8 real minutes.
- Ending a shift early marks the day complete if its objectives are met.

## Data and reset

Simulation state lives under `aegis.soc.state.v1`. Guided-demo progress lives under `aegis.guide.v1`.

- **Reset simulation** — Settings → Simulation → Reset. Wipes alerts, incidents, progress, actions, and the clock; keeps your profile, theme, and guide progress.
- **Reset guide** — the restart control in the guide card, or remove `aegis.guide.v1`.
- **Reset learning** — reset the simulation, or clear `aegis.soc.state.v1`. Learning path progress is part of the simulation snapshot.
- **Reset academy progress only** — Settings → Training.
- **Change analyst** — profile menu → Switch analyst (returns to sign-in).
- Clearing site data has the same effect as a full reset.

Recommended baseline payload: under 1.5 MB. If `localStorage` is full, the app shows a warning and keeps working in memory for the session.

## Theme and density

- Light/dark toggle in the top bar and Settings.
- Compact mode reduces table row height and panel padding.
- Motion respects `prefers-reduced-motion`.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Command palette |
| `G` then `D` | Go to Dashboard |
| `G` then `A` | Go to Alerts |
| `G` then `I` | Go to Incidents |
| `G` then `E` | Go to Endpoints |
| `G` then `H` | Go to Hunt |
| `G` then `T` | Go to Academy |
| `J` / `K` | Move down/up in queues |
| `Enter` | Open selected row |
| `T` | Triage selected alert |
| `E` | Escalate selected alert |
| `Esc` | Close drawer/modal/guide |
| `←` / `→` | Previous/next guided-demo step (when the guide is open) |
| `?` | Open command palette / shortcut reference |

## Troubleshooting

**Blank screen after an update**
The saved schema version may be stale. Open DevTools → Application → Local Storage → delete `aegis.soc.state.v1`, then reload.

**Data does not persist**
Private browsing or strict tracking prevention can block `localStorage`. Use a normal window or allow site storage.

**Clock does not advance**
Start the shift from the top bar or Academy day page. The clock is paused by default after sign-in.

**Charts look empty**
Filters may exclude all events. Reset filters on the page, or reset the simulation.

**Guided demo invitation does not appear**
The invitation is shown once per browser profile and only while **Inline guidance** is enabled. Open the guide from the top bar, profile menu, mobile navigation, or `⌘K`; clear `aegis.guide.v1` to see the invitation again.

**Guide highlights the wrong control or cannot find one**
The guide targets the current simulation state. If a drawer or tab is already closed, use the step’s **Go to this screen** action or the screen guide’s **Show me**; both can open stateful surfaces. If the app was reset or a different profile is active, restart the path from the guide header.

**Build fails on Node < 20.9**
Upgrade Node. Next.js 16 requires a modern Node runtime.

**Port 3010 already in use**
Run `npm run dev -- -p 3011`, or change the port in `package.json`.

## Deployment

### Vercel

1. Import the repository.
2. Set the project root to `154_soc_ops_sim`.
3. Framework preset: Next.js.
4. Build command: `npm run build`. No environment variables.
5. Deploy.

### Node server

```bash
npm ci
npm run build
npm start
```

Serve behind TLS. Because the app is client-state only, a CDN/static host also works; the app does not call server APIs.

## Project layout

```
154_soc_ops_sim/
├── app/                 Routes, layouts, global CSS
│   └── (console)/learn  Onboarding, Mission Control, path, skills, portfolio
├── components/          Shell, UI primitives, charts, guide, mission dock, remote shell, attack graph
├── lib/                 Types, seed, store, query engine, scoring, curriculum, sandbox, guide, learning
├── public/              Favicon, prior captures, feature, guide, and learning showcases
├── design.md            Product and UX design
├── architecture.md      Technical architecture
├── installation.md      This file
├── prd.md                Product requirements and release plan
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Support and expectations

This is a training simulation. It does not connect to real endpoints, mailboxes, identity providers, or firewalls. Actions labeled "isolate", "quarantine", and "kill" only mutate simulated state. No real malware is included or executed.
