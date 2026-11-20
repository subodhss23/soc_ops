# Aegis SOC — Architecture

## 1. Overview

Aegis SOC is a **single-deployment Next.js application** with a **local-first simulation runtime**. There is no application server, database, or external security product in v1. The enterprise telemetry is generated deterministically from a fixed seed, and all analyst mutations are persisted to browser storage.

```
┌─────────────────────────────────────────────────────────────────┐
│                        Next.js 16 (App Router)                  │
│                                                                 │
│  ┌───────────────────────┐      ┌────────────────────────────┐  │
│  │  Server Components    │      │  Client Console Shell      │  │
│  │  - root layout        │ ───▶ │  - sidebar / top bar       │  │
│  │  - metadata           │      │  - command palette         │  │
│  │  - route segments     │      │  - clock + notifications   │  │
│  └───────────────────────┘      └────────────┬───────────────┘  │
│                                              │                  │
│                                   ┌──────────▼───────────────┐  │
│                                   │   Simulation Store       │  │
│                                   │  useSyncExternalStore    │  │
│                                   │  actions + selectors     │  │
│                                   └──────┬─────────┬─────────┘  │
│                                          │         │            │
│                          ┌───────────────▼──┐  ┌───▼──────────┐ │
│                          │ Deterministic    │  │ localStorage │ │
│                          │ Enterprise Seed  │  │ (versioned)  │ │
│                          │ + lazy deep data │  │              │ │
│                          └──────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Key properties

| Property | Decision | Rationale |
|---|---|---|
| Framework | Next.js 16.4.6, App Router, React 19 | Matches workspace; modern RSC + client islands |
| Language | TypeScript, strict | Safety across a large domain model |
| Styling | Hand-written CSS design system (`globals.css`) | Distinctive visual identity, zero UI dependencies, full control |
| Icons | Custom SVG components | Consistent stroke geometry, no icon package |
| Charts | Custom SVG primitives | Small bundle, exact visual language |
| State | Custom external store + `useSyncExternalStore` | No dependency, selector-level subscriptions, SSR-safe |
| Persistence | `localStorage` with schema version | Zero setup, instant, easy reset |
| Data | Deterministic PRNG + seeded generators | Stable SSR/CSR output, replayable scenarios |
| Auth | Mock analyst profiles | Training UX, no real credentials |
| Deployment | Static/Node-capable; no server APIs required | Runs on Vercel, local Node, or any static host after build |
| Learning layer | Content registry (`lib/guide.ts`) + DOM target resolver (`components/guide.tsx`) | Teaches the real console in place without a backend or blocking modal |
| Response surfaces | Sandbox, live shell, attack graph | Mirrors Falcon RTR, XSIAM attack graphs, and detonation workflows |

---

## 2. Runtime architecture

### 2.1 Rendering strategy

- The root layout is a Server Component: fonts, metadata, theme bootstrap script, global CSS.
- The console is a client-rendered application because every surface depends on simulation state, the clock, and persisted analyst actions.
- Route segments are thin client pages. Shared chrome (`ConsoleShell`) is mounted once in `app/(console)/layout.tsx`.
- On first paint the console renders the deterministic seed (server and client agree). A hydration effect loads persisted state. While hydration is in flight, a boot overlay prevents interactions with stale state.
- Auth guard is client-side: if no analyst profile exists, redirect to `/login`. This is a training simulation, not a security boundary.

### 2.2 Store

`lib/store.ts` implements a minimal external store:

```ts
type Listener = () => void;

const listeners = new Set<Listener>();
let state: SocState = createInitialState();

export function getState() { return state; }
export function subscribe(fn: Listener) { /* ... */ }
export function setState(updater: (s: SocState) => SocState) {
  state = updater(state);
  emit();
  schedulePersist();
}

export function useSoc<T>(selector: (s: SocState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(getState()), () => selector(getState()));
}
```

- `useSyncExternalStore` gives correct tearing behavior and an SSR snapshot.
- Selectors should return primitives or stable references; UI code selects the slices it needs.
- Derived collections (filtered views, counts) are computed in components with `useMemo`.
- Actions are plain functions exported from the store, e.g. `triageAlert(id)`, `isolateEndpoint(id)`, `runPlaybook(id, incidentId)`.

### 2.3 Persistence

Key: `aegis.soc.state.v1`

Persisted shape:

```ts
interface PersistedState {
  version: 1;
  savedAt: string;
  profile: AnalystProfile | null;
  alerts: Alert[];
  incidents: Incident[];
  endpoints: Endpoint[];        // mutable fields only, merged by id
  detections: DetectionRule[];
  playbooks: Playbook[];        // run history + enabled state
  intel: IntelIOC[];
  vulnerabilities: Vulnerability[];
  users: User[];
  emails: EmailMessage[];
  responseActions: ResponseAction[];
  progress: Progress;
  academy: AcademyState;
  clock: SimClock;
  settings: Settings;
  auditLog: AuditEntry[];
  notifications: Notification[];
  savedHunts: SavedHunt[];
  activityLog: ActivityEntry[];
}
```

- Base seed is regenerated on every load, then mutable collections are replaced by the persisted versions. Lazy process graphs and the event lake are **not** persisted.
- Save is debounced (~250ms) and guarded against quota errors. A failed save surfaces a non-blocking warning and keeps the session usable.
- Schema changes bump `version`; mismatched versions start fresh rather than migrating (a training app, not production data).
- Learning state — path, mode, active mission, completed steps, completed missions, skill evidence, and last debrief — is part of the simulation snapshot.
- Guided-demo progress is intentionally separate: `aegis.guide.v1` stores the current step, completed steps, completion state, and first-run invitation dismissal. Resetting the simulation does not erase the guide; a dedicated guide reset exists in Settings.
- `resetSimulation()` clears the simulation key, re-seeds, and preserves the analyst profile and theme.

### 2.4 Determinism

`lib/rng.ts` exposes a seeded PRNG (mulberry32) plus helpers:

```ts
function hashString(input: string): number;
function mulberry32(seed: number): () => number;
function pick<T>(rng, list: T[]): T;
function weighted<T>(rng, entries: [T, number][]): T;
function randomHex(rng, bytes: number): string;
```

Rules:
- No `Math.random()` in seed generation.
- No `Date.now()` in seed generation; timestamps are offsets from `SIM_EPOCH`.
- Object iteration order must not affect generation; arrays are explicitly ordered.
- Lazy endpoint/process detail uses a hash of the entity ID as its seed, so the same entity always produces the same deep data, even after reload.
- The browser and server both generate the same base state; hydration only overlays user mutations.

### 2.5 Virtual clock

The clock slice in `lib/store.ts` manages:

```ts
interface SimClock {
  running: boolean;
  speed: 1 | 4 | 16;
  minute: number;          // 0..480 within the shift
  day: number;             // 1..30
  shift: "day" | "swing" | "night";
  injected: number[];      // schedule points already fired
}
```

- A single `setInterval` in the console provider calls `tick()` every 1000ms when running.
- Each tick advances `minute` by `speed`, wraps at 480 to the next day, and injects schedule-driven alerts only once per threshold.
- Crossing schedule thresholds emits notifications and may surface pending alerts.
- Interval is cleaned up on unmount; clock state persists so a refresh resumes the shift.
- No server timer; the clock is purely advisory for the simulation.

### 2.6 Simulation actions

All mutations flow through store actions. Actions are responsible for:

1. Updating domain state immutably.
2. Appending an `AuditEntry` and, where relevant, an `ActivityEntry` with a criteria key.
3. Updating academy objective progress.
4. Emitting notifications/toasts.
5. Scheduling async transitions (e.g. `running → completed` response actions) with `setTimeout`.
6. Awarding or penalizing XP based on hidden ground truth.

Async action example:

```
requestAction("isolate", endpointId)
  → action created (status: "running")
  → 1.1s later status: "completed"
  → endpoint.status = "isolated"
  → audit + activity + objective evaluation + toast
```

Action types and reversibility are declared in a registry so the Response Center can render undo/retry controls consistently.

### 2.7 Guided learning layer

The guided demo is a client-only teaching layer mounted once in the console shell.

```
lib/guide.ts                     content: 17-step path + per-route control catalog
components/guide.tsx             runtime: navigation, target resolution, persistence
components/ui.tsx                `guide` props on PageHeader, Panel, Kpi, LinkBtn, TabBar
app/(console)/**                 `data-guide` anchors on real controls
```

Runtime loop:

1. A step supplies a route, an optional target selector, and optional activation selector.
2. On a step change the guide navigates only after the learner explicitly advances; it does not hijack the first open.
3. If the step has an `activate` selector, the guide clicks the real tab, row, or action (for example, the Processes tab or the first alert row).
4. The target is polled until it exists, checked for visibility, scrolled into view, and given the `.guide-focus` outline.
5. The card explains **what the control is** and **how it works**, with Back/Next/End and keyboard support.
6. Progress and first-run dismissal are written to `aegis.guide.v1`.

Properties:
- The card is rendered in a React portal so it can sit above drawers, modals, and toasts.
- The page remains interactive; the guide is instructional, not modal.
- Targets are ordinary DOM elements. No duplicated teaching screens or screenshots are required.
- The screen guide reuses the same control catalog and adds a **Show me** action that can open stateful surfaces (alert drawer, process tree) before highlighting.

### 2.8 Sandbox detonation model

`lib/sandbox.ts` supplies deterministic detonation reports:

- Eight curated reports tied to the crafted campaigns (invoice loader, beacon, signed-driver abuse, macOS stealer, RMM abuse, Linux miner, credential dumping, benign installer).
- Each report contains a verdict/score, behavior chain, signatures, dropped files, registry changes, network callbacks, MITRE mapping, indicators, and a guest capture.
- Ad-hoc detonations derive traits deterministically from the submitted hash, so the same hash produces the same report after reload.
- The analyzing state is optimistic: the report appears immediately, then resolves so interaction feedback lands well inside the 400ms guideline.
- No sample is executed. The guest is a simulated model.

### 2.9 Live response and attack graph

- **Live shell** (`components/remote-shell.tsx`) is an audited, simulated remote terminal. It reads the selected endpoint's real simulated process/network/file data and supports a fixed command set (`help`, `ps`, `netstat`, `systeminfo`, `ls`, `cat`, `history`, `clear`, `exit`). It never touches a real host.
- **Attack graph** (`components/attack-graph.tsx`) constructs a six-lane DAG from incident entities, process lineage, malicious network connections, and linked alerts. Nodes are inspectable and pivot to the underlying endpoint, process, identity, detection, or hunt. Empty lanes are rendered as gaps, not fabricated evidence.

### 2.10 Live shift data ingestion

`lib/live-data.ts` extends the clock from “surface one pending alert” to “grow the enterprise.”

Cadence: minutes `10`, `30`, then every `45` minutes (`INJECTION_POINTS` in `lib/store.ts`).

Each batch:
- Creates 2 live alerts from a template set, with unique numeric IDs based on the current maximum.
- Adds 1 correlated incident linked to those alerts, with tasks, storyline, MITRE mapping, SLA, and a recommended playbook.
- Enrolls 1 endpoint with realistic platform, OS, user, site, risk, agent, and vulnerability fields.
- Appends event-lake records, network flows, one email, and one identity sign-in.
- Adds a vulnerability on alternating batches and increments detection hit counts/source timestamps.
- Emits one summary notification/toast and persists immediately.

The tick remains synchronous and deterministic: a batch RNG is seeded from `day + batchIndex + minute`. IDs are derived from the current maximum to avoid collisions after a shift restart. Live events and network flows are persisted as `liveEvents` / `liveNetwork`, then merged with the deterministic seed on hydration so storage does not grow with the full lake.

### 2.11 Learning engine

The learning platform is a client-side layer over the existing simulation actions.

```
lib/learning.ts                 paths, missions, steps, skills, tool mappings
lib/lessons.ts                  guided lessons, shadow replay frames, retrieval questions
lib/assessment.ts               assessment questions, scoring, readiness, calibration
lib/adaptive.ts                 skill gaps, next-best-action selection
lib/drill.ts                    drill question bank, weighted selection, scoring
lib/pagination.ts               shared 20-row pagination hook
lib/portfolio.ts                Markdown portfolio and browser download
components/mission-dock.tsx     persistent current-mission bar
app/(console)/learn/page.tsx    onboarding, Mission Control, path, skills, portfolio
app/(console)/learn/lessons/[id]/page.tsx   guided lesson + retrieval check
app/(console)/learn/replays/[id]/page.tsx   shadow replay player + pause points
app/(console)/learn/assessment/page.tsx     no-hint readiness assessment + results
app/(console)/learn/drill/page.tsx          weighted rapid drill + instant feedback + results
lib/store.ts                    learning state + validation from record() keys
```

**State**

```ts
interface LearningState {
  pathId: "soc-analyst" | "level-2" | "ir-lead";
  mode: "guided" | "assisted" | "solo";
  onboardingComplete: boolean;
  experience: "none" | "some" | "analyst";
  timeBudget: "10" | "30" | "shift";
  activeMissionId?: string;
  stepIndex: number;
  completedSteps: string[];
  stepBaselines: Record<string, number>;
  completedMissions: string[];
  completedLessons: string[];
  completedReplays: string[];
  lessonAnswers: Record<string, string>;
  replayAnswers: Record<string, string>;
  assessmentResults: AssessmentResult[];
  drillResults: DrillResult[];
  skills: Record<string, number>;
  hintsUsed: number;
  startedAt: string;
  lastDebrief?: LearningDebrief;
}
```

**Validation loop**

1. Starting a mission records the current `progress.objectiveCounts` for every step action key.
2. Every store `record()` call passes its keys to `evaluateLearning`.
3. A step completes when the count for its key increases beyond the baseline.
4. Completing all steps awards skill evidence, XP, a debrief, and an interview sentence.
5. State persists in the simulation snapshot.

This makes mission validation evidence-based. Page visits and self-report do not complete a mission.

**Routing**

- `/learn` is the default post-login destination for learners.
- `/dashboard` remains the free-play command center.
- The Mission Dock is mounted in the console shell, not in individual pages, so it survives navigation.

**Pagination**

- `usePagination(total, resetKey)` returns page state, page count, and the visible range.
- `Pagination` in `components/ui.tsx` renders numbered pages with previous/next and hides itself for a single page.
- Pages slice their filtered rows with `start`/`end`; filter changes pass a composed reset key.
- Page size is 20 everywhere, including alerts, endpoints, logs, network, email, identity, vulnerabilities, intel, detections, incidents, and hunt.

**Adaptive path and drills**

- `skillGaps` combines evidence deficit with missed assessment questions and the assessment's weakest skill.
- `nextBestAction` chooses continue → first mission → stale assessment → weakest-skill concept → replay → next mission → mixed drill, respecting the time budget.
- Drill selection walks skills in gap order and rotates through each skill's question pool by attempt count.
- Drills score locally, add up to one evidence point per skill with a correct answer, and persist in `learning.drillResults`.
- The question set is frozen per attempt so the review always matches what was answered.

**Assessment and portfolio**

- Assessment questions are scenario decisions with one correct option and a confidence rating.
- Scoring produces a skill breakdown, calibration label, readiness label, and weakest skill.
- Results persist in `learning.assessmentResults` and appear in the portfolio.
- Portfolio export is a pure Markdown builder; the browser download uses a Blob and an anchor.
- No server is required.

**Guided lessons and shadow replays**

- Lessons are pure data: sections, a simulation example, one retrieval question, skills, and an interview sentence.
- Shadow replays are frame arrays with timestamps, evidence, analyst actions, and optional pause questions.
- Completion is recorded in the learning snapshot and awards skill evidence/XP.
- Replays never mutate the live simulation; the player is an evidence viewer.

**Content scaling**

Missions are data. A trainer can eventually author them without new pages or bespoke validation code, as long as they reference existing action keys and routes.

---

## 3. Data model

### 3.1 Core entities

```
Endpoint 1─* Process 1─* NetworkConnection
   │           │  └──* FileEvent
   │           └─────* RegistryEvent
   ├──* SecurityEvent
   ├──* Vulnerability (M:N)
   └──* Alert

Alert *─1 Endpoint / Process / User
Alert *─1 Incident (nullable)
Incident 1─* ResponseAction
Incident 1─* PlaybookRun
User 1─* SignIn
Email 1─* Attachment / URL
IOC *─* Alert (via observables)
Playbook 1─* PlaybookRun 1─* PlaybookStepRun
```

### 3.2 Type modules

| File | Contents |
|---|---|
| `lib/types.ts` | All domain types, enums, discriminated unions |
| `lib/mitre.ts` | ATT&CK tactics/techniques used in the simulation, helper labels |
| `lib/rng.ts` | Seeded PRNG and generation helpers |
| `lib/seed.ts` | Organization, users, endpoints, alerts, incidents, rules, IOCs, CVEs, emails, network, events, playbooks |
| `lib/deep.ts` | Lazy process trees, endpoint deep data, crafted malicious storylines, decoded commands |
| `lib/curriculum.ts` | 30-day academy definitions and task generation |
| `lib/query.ts` | Hunt query parser/executor |
| `lib/sandbox.ts` | Deterministic detonation reports, ad-hoc report builder, verdict helpers |
| `lib/guide.ts` | Guided-path steps, per-route control catalog, route matching |
| `lib/scoring.ts` | XP, readiness, dispositions, debrief generation |
| `lib/store.ts` | State shape, initial state, actions, persistence, selectors |
| `lib/format.ts` | Dates, durations, bytes, hashes, severity helpers |

### 3.3 Stable IDs

IDs are human-readable and stable, which makes training tasks and cross-links deterministic:

- Endpoints: `EP-001` … `EP-150`
- Alerts: `ALT-1001` …
- Incidents: `INC-2001` …
- Processes: `PROC-EP001-03` (endpoint + index)
- Users: `USR-001` …
- IOCs: `IOC-001` …
- Rules: `DET-001` …
- Playbooks: `PB-001` …

Academy tasks reference these IDs. Since generation is deterministic, tasks remain valid across reloads.

---

## 4. Seed data generation

### 4.1 Organization

**Northwind Logistics** — fictional global freight operator.

- 6 sites: Austin HQ, Rotterdam DC, Singapore Ops, Denver Warehouse, London Office, Remote.
- Departments: Executive, Finance, Engineering, IT Operations, Logistics, Sales, HR, Legal, Warehouse.
- 60 users with roles, privilege levels, MFA status, and sign-in behavior.
- 150 endpoints: 86 Windows, 32 macOS, 24 Linux servers, 8 cloud workloads. Criticality tags for domain controllers, file servers, payment systems, and warehouse OT.

### 4.2 Alert corpus

- ~320+ alerts over 30 days, with ~80 surfaced in the active queue.
- Sources: EDR (55%), Identity (15%), Email (10%), Network (8%), Cloud (6%), SIEM correlation (6%).
- Severities weighted toward medium/high; criticals reserved for crafted scenarios.
- Hidden ground truth: ~28% true positive for critical/high, lower for medium; noise alerts include legitimate admin tooling.
- Each alert has detection metadata, entities, ATT&CK mapping, SLA, and a narrative.

### 4.3 Crafted incidents

Eight multi-stage incidents with real technique sequences and fictional infrastructure:

1. **Invoice phishing → macro loader → Cobalt Strike → LSASS dump → lateral movement** (Windows).
2. **Ransomware staging** — shadow copy deletion, encryption, extortion note (Windows server).
3. **Infostealer on macOS** — fake update, LaunchAgent persistence, browser credential access, exfil.
4. **Cloud credential abuse** — leaked key, impossible travel, S3 enumeration, new IAM user.
5. **Business email compromise** — MFA fatigue, inbox rule, wire-transfer thread hijack.
6. **Linux web shell** — exposed service, webshell, crypto miner, SSH key persistence.
7. **Double-extortion ransomware** — valid VPN/RDP access, backup/service destruction, encryption, 18 GB exfiltration, leak-site deadline.
8. **AI agent data exposure** — hidden prompt injection in a vendor PDF, over-broad connector scopes, vector-store retrieval, and bulk egress to an unapproved webhook.

Crafted processes carry full lineage, network/file/registry telemetry, hashes, signatures, prevalence, MITRE mapping, and a plain-language explanation.

### 4.4 Background noise

- Legitimate admin scripts, software updates, backup jobs, vulnerability scanners, developer tooling.
- "Suspicious but benign" cases (e.g. `psexec` used by IT, encoded PowerShell from a management tool) to train judgment.
- This is essential: a queue of only malicious alerts teaches pattern matching, not triage.

### 4.5 Lazy deep data

Generating full process/event detail for 150 endpoints up front is wasteful. `getEndpointDeep(endpointId)` generates and caches:

- 18–40 processes with realistic parent/child relationships.
- Network connections, file writes, registry/autorun changes.
- Endpoint timeline events.
- For crafted endpoints, the detailed malicious branch is merged into the generated base.

The cache is module-level and ephemeral. Determinism is guaranteed by seeding from the endpoint ID.

---

## 5. Query engine

`lib/query.ts` implements a deliberately small, teachable subset:

```
source == "edr" and severity in ("high","critical")
| where process.name == "powershell.exe"
| summarize count() by hostname
| sort by count desc
| take 25
```

Pipeline stages:

1. **Tokenize** on `|` into stages.
2. **Parse filter** into predicates: `==`, `!=`, `contains`, `startswith`, `in`, `>`, `<`, bare terms.
3. **Execute** over `SecurityEvent[]` with field paths (`process.name`, `user.name`).
4. **Aggregate** (`summarize count() by field`, `sum`, `avg`, `min`, `max`).
5. **Sort**, **take**, and project.

- Guardrails: max 5,000 scanned events, max 500 displayed rows, 30ms soft budget.
- Parse errors return a friendly message with the offending token.
- Templates provide working examples for every stage.
- The same event stream powers raw Logs, hunt, and detection testing.

---

## 6. Routing and component map

```
app/
├── layout.tsx                 Root: metadata, theme bootstrap, CSS
├── page.tsx                   Entry: profile? /dashboard : /login
├── login/page.tsx             Mock SSO + analyst selection
├── (console)/
│   ├── layout.tsx             Auth guard + provider + ConsoleShell
│   ├── learn/page.tsx                (learning Mission Control)
│   ├── learn/lessons/[id]/page.tsx   (guided lesson + retrieval)
│   ├── learn/replays/[id]/page.tsx   (shadow replay + pause points)
│   ├── dashboard/page.tsx
│   ├── alerts/page.tsx
│   ├── incidents/page.tsx
│   ├── incidents/[id]/page.tsx
│   ├── endpoints/page.tsx
│   ├── endpoints/[id]/page.tsx
│   ├── sandbox/page.tsx            (detonation queue + report detail)
│   ├── processes/[id]/page.tsx   (deep link into process detail)
│   ├── hunt/page.tsx
│   ├── logs/page.tsx
│   ├── detections/page.tsx
│   ├── playbooks/page.tsx
│   ├── playbooks/[id]/page.tsx
│   ├── intel/page.tsx
│   ├── vulnerabilities/page.tsx
│   ├── identity/page.tsx
│   ├── email/page.tsx
│   ├── network/page.tsx
│   ├── response/page.tsx
│   ├── academy/page.tsx
│   ├── academy/[day]/page.tsx
│   ├── reports/page.tsx
│   └── settings/page.tsx
└── globals.css
```

Shared components:

| Component | Responsibility |
|---|---|
| `components/shell.tsx` | Sidebar, top bar, clock, notifications, command palette, mobile nav, guide launcher, profile menu |
| `components/mission-dock.tsx` | Persistent current mission, step progress, hint, route/focus, path link |
| `components/guide.tsx` | Guided interface tour and per-screen reference |
| `lib/learning.ts` | Learning paths, missions, steps, skills, tool translation, next-mission logic |
| `lib/lessons.ts` | Guided lesson content, retrieval questions, shadow replay frames, pause points |
| `components/ui.tsx` | Buttons, badges, panels, modals, drawers, tabs, tables, empty states, progress, toggles, fields, toast host |
| `components/icons.tsx` | Custom SVG icon set |
| `components/charts.tsx` | Sparkline, stacked bars, donut, heatmap, severity bar, radial score |
| `components/entities.tsx` | Endpoint/process/user/hash/IOC chips and inspector links |
| `components/alert-drawer.tsx` | Shared alert investigation surface |
| `components/process-tree.tsx` | Process ancestry and children renderer |
| `components/remote-shell.tsx` | Audited simulated remote terminal |
| `components/attack-graph.tsx` | Six-lane incident attack graph with node inspector |
| `components/guide.tsx` | Guided path, screen reference, target highlighting, progress persistence |
| `components/celebration.tsx` | Completion celebration |

---

## 7. Styling system

- CSS custom properties for color, spacing, radius, shadow, typography.
- Themes via `html[data-theme="light"]`; persisted in settings and applied before paint by an inline script to avoid flash.
- Utility classes for layout (`grid`, `stack`, `row`, `between`) and semantic classes for surfaces (`.panel`, `.kpi`, `.table`, `.drawer`).
- All colors defined once as semantic tokens: `--bg`, `--surface`, `--surface-2`, `--line`, `--text`, `--muted`, `--accent`, `--ok`, `--warn`, `--danger`, `--info`, `--violet`.
- Responsive breakpoints: 1280, 1200, 1180, 1080, 900, 720.
- `prefers-reduced-motion` disables transforms/animations.
- Focus visible: 2px accent outline with offset.
- Print stylesheet for reports and after-action summaries.

---

## 8. Performance

- Base seed target: < 120ms on a modern laptop. 150 endpoints, 325+ alerts, 28 incidents, ~2,500 seed events, 46 rules, 14 playbooks.
- Lazy process data generated on demand and memoized in a `Map`.
- Tables capped at 250 rows with pagination/virtualization-by-page; hunt results capped at 500.
- Persist payload target < 1.5MB; heavy telemetry excluded.
- Charts are pure SVG; no canvas or chart library.
- Drawer content is mounted only when open.
- `useMemo` for filtering and derived counts; selectors avoid broad object subscriptions where possible.
- The guide is mounted once, loads content from a static registry, and polls only while a step is active. The card is portaled to avoid reparenting the app shell.

---

## 9. Security considerations (appropriate to a simulation)

- All data is fictional; no real malware, credentials, or customer data.
- No `dangerouslySetInnerHTML` except the static theme bootstrap script.
- User-provided notes and query text are rendered as text, never HTML.
- Confirmation required for destructive actions; blast radius shown.
- localStorage is treated as untrusted: parsed state is validated minimally and version-gated; malformed payloads fall back to a fresh seed.
- No secrets or environment variables required.
- Links are internal; external references open with `rel="noreferrer"`.

---

## 10. Testing and quality gates

- `npm run typecheck` — strict TypeScript across app and lib.
- `npm run build` — production build, all routes compile.
- Seeded data assertions (dev script or manual):
  - Every alert's endpoint/process/user reference resolves.
  - Every incident's alerts and assets resolve.
  - Academy task IDs resolve to real alerts/endpoints/rules.
  - No duplicate IDs.
- Manual QA matrix:
  - Alert triage → escalate → incident → contain → close.
  - Endpoint → process → kill/quarantine/isolate → response ledger.
  - Hunt query → save → promote to rule.
  - Playbook run with approval.
  - Academy day start → objective completion → debrief.
  - Persistence across refresh; reset; theme switch; keyboard flow.
  - Learning path: onboarding → first mission → step validation → mission completion → debrief persists.
  - Guided lesson: answer → feedback → completion → skill evidence persists.
  - Shadow replay: play/pause, pause-point answer, completion, and reload state.
  - Mission Dock routes to the current step and highlights the target on every major route.
  - Mission completion awards skill evidence and an interview-ready debrief.
  - Guided path end-to-end: all 17 steps resolve targets, activation opens stateful surfaces, completion persists.
  - Screen guide Show me on every annotated route, including dynamic endpoint/process/academy views.
  - Sandbox detonation: analyzing → complete, block hash, add to intel, pivot to endpoint/hunt.
  - Live shell: `ps`, `netstat`, `systeminfo`, history, clear, exit; simulation-time session banner.
  - Attack graph: six lanes, node selection, inspector pivots, empty lanes.
  - Responsive at 1440, 1024, 768, 390.
- Accessibility spot checks: keyboard-only triage, focus trapping in modal, labels on icon buttons, contrast.

---

## 11. Deployment

- `npm install && npm run dev` for local use.
- `npm run build && npm start` for a production Node server.
- Fully static export is possible after removing the root redirect logic (v1 uses client-side routing state), but standard Next hosting (Vercel/Node) is the target.
- No environment variables, no database migrations, no background workers.
- Browser support: latest Chrome, Firefox, Safari, Edge; localStorage and ES2022 required.

---

## 12. Extension points (post-v1)

- Swap the seed store for an API-backed repository (repository interface already isolated in `lib/store.ts`).
- Add real logs via a server ingestion route + DuckDB/ClickHouse.
- Multi-user cases with Supabase/Postgres.
- Scenario authoring JSON schema; import/export.
- Optional LLM coach that reads the current incident context.
- Web Worker for seed generation if the dataset grows beyond ~1,000 endpoints.
