# Aegis SOC — Technical Architecture

**Status:** v1.0, local-first. Production account services are specified here as the target and are not yet wired.
**Companion docs:** [`architecture.md`](architecture.md) (deep dive), [`prompts.md`](prompts.md) (why), [`production.md`](production.md) (deploy), [`security.md`](security.md) (threat model).

---

## 1. What this application is

A single Next.js 16 application that runs the entire SOC simulation in the browser. There is no API server, database, agent, or external security product in the current build. The enterprise telemetry is generated deterministically from a fixed seed; analyst mutations persist to `localStorage`.

That is a deliberate architecture, not a shortcut. A training console needs instant local interaction, reproducible screenshots, deterministic lessons, and zero setup. The server is reserved for the things that genuinely need it: identity, entitlement, sync, payments, and analytics.

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Next.js 16 (App Router)                      │
│                                                                     │
│  ┌────────────────────────┐        ┌─────────────────────────────┐  │
│  │ Server components      │        │ Client console shell        │  │
│  │ root layout, metadata  │ ─────▶ │ sidebar / top bar / status  │  │
│  │ route segments         │        │ clock / command palette     │  │
│  └────────────────────────┘        └──────────────┬──────────────┘  │
│                                                    │                 │
│                                     ┌──────────────▼─────────────┐  │
│                                     │ Simulation store           │  │
│                                     │ useSyncExternalStore       │  │
│                                     │ actions + selectors        │  │
│                                     └───────┬──────────┬────────┘  │
│                                             │          │            │
│                              ┌──────────────▼─┐   ┌────▼─────────┐  │
│                              │ Deterministic  │   │ localStorage │  │
│                              │ seed + lazy    │   │ versioned    │  │
│                              │ deep data      │   │ state        │  │
│                              └────────────────┘   └──────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Stack and decisions

| Area | Choice | Why |
|---|---|---|
| Framework | Next.js 16.4.6, App Router, React 19.3 | Modern RSC shell, client islands for the simulation |
| Language | TypeScript strict | Safety across a large domain model |
| Styling | Hand-written CSS (`app/globals.css`) with a v3 override layer | Distinct visual identity, no UI dependency, full control |
| Icons | Custom SVG components (`components/icons.tsx`) | Consistent stroke geometry, no icon package |
| Charts | Custom SVG primitives (`components/charts.tsx`) | Small bundle, exact visual language, no chart library |
| State | Custom external store + `useSyncExternalStore` | No dependency, selector-level subscriptions, SSR-safe |
| Persistence | `localStorage`, schema-versioned, debounced | Instant local-first demo; explicit reset |
| Data | Deterministic PRNG + seeded generators | Stable SSR/CSR, replayable scenarios, testable content |
| Auth (today) | Mock analyst profiles | Training UX with no real credentials |
| Auth (target) | Google OIDC | Workspace standard |
| Billing (target) | Stripe Checkout + webhooks | Workspace standard |
| Analytics (target) | PostHog | Workspace standard |

---

## 3. Repository map

```
app/
  layout.tsx                 root metadata, theme boot script, fonts
  globals.css                base design system + legacy layers + v3 WATCHFLOOR layer
  page.tsx                   entry redirect (/learn or /login)
  login/page.tsx             access terminal
  (console)/layout.tsx       hydration, clock tick, auth guard, shell
  (console)/dashboard/       Command Center
  (console)/alerts/          Alert Queue
  (console)/incidents/       case list + workbench
  (console)/endpoints/       fleet + endpoint workspace
  (console)/processes/       process deep dive
  (console)/sandbox/         detonation reports
  (console)/hunt/            query surface
  (console)/logs/            event lake
  (console)/detections/      rule inventory
  (console)/playbooks/       SOAR
  (console)/intel/           threat intel
  (console)/vulnerabilities/ CVE exposure
  (console)/identity/        identity signals
  (console)/email/           email security
  (console)/network/         network flows
  (console)/response/        response ledger
  (console)/reports/         shift handover
  (console)/academy/         30-day academy
  (console)/learn/           learning platform
  (console)/settings/        workspace controls
components/                  shell, ui primitives, charts, guide, mission dock, drawers
lib/                         seed, store, types, scoring, curriculum, missions, lessons, drills, query, format
public/                      README screenshots and static assets
```

---

## 4. Runtime flows

### 4.1 Boot

1. Root layout injects a `beforeInteractive` theme script that reads `aegis.theme` and applies `data-theme`.
2. A route loads a client page.
3. `hydrateStore()` reads `aegis.soc.state.v1`; if the schema version matches, it rehydrates. Otherwise the deterministic seed is used.
4. The console layout redirects to `/login` when no profile exists.
5. `hydrateStore()` commits once; the shell renders; the one-second clock interval starts.

### 4.2 State commit

```
action() → update(draft) → commit(next) → persistDebounced() → useSyncExternalStore notify
```

Selectors subscribe to slices (`alerts`, `incidents`, `settings`, etc.), so clock ticks and unrelated updates do not re-render every page. The clock is further isolated in `ClockControls` so the dashboard does not mutate on every tick.

### 4.3 Live ingest

While the clock runs, `tick()` advances simulated minutes and injects batches at minute 10, 30, then every 45 minutes. A batch includes alerts, a correlated incident, an endpoint, event-lake rows, network flows, an email, an identity sign-in, periodic vulnerabilities, detection hit updates, a notification, and a toast. Batches are deterministic and recorded so reset can remove injected data.

### 4.4 Persistence

- Key: `aegis.soc.state.v1`
- Version gate: `VERSION` in `lib/store.ts`
- Writes are debounced; large blobs (events, network) are stored compactly.
- Reset options: academy only, or full workspace.
- Corrupt JSON falls back to the seed without throwing.

---

## 5. Domain model

The domain lives in `lib/types.ts`; the seed is in `lib/seed.ts`.

| Entity | Purpose | Key relations |
|---|---|---|
| Endpoint | Host inventory, risk, status, exposure | alerts, processes, incidents, vulnerabilities |
| Process | Process tree, command line, hashes, behavior | endpoint, parent, network, detections |
| Alert | Queue item with severity, confidence, SLA, source, MITRE, status | endpoint/user, incident, detection |
| Incident | Correlated case with timeline, tasks, assets, playbooks | alerts, endpoints, users, response actions |
| Detection | Rule with logic, hit count, FP rate, fidelity, coverage | alerts, techniques |
| Playbook | SOAR runbook with steps, integrations, approvals | incident, executions |
| Intel IOC | Indicator with confidence, sightings, campaign | alerts, hunts, sandbox |
| Vulnerability | CVE with EPSS, exposure, affected assets | endpoints |
| Email | Message trace, URL, attachment, verdict | user, endpoint |
| Network flow | Session, DNS, TLS, bytes, verdict | endpoint, intel |
| Data source | Telemetry source health and volume | event lake |
| Response action | Auditable containment action | endpoint/user/incident |
| Progress / Academy | Day, objectives, XP, skills, assessments, drills | profile |
| Audit / activity | Immutable action trail | everything |

---

## 6. Query engine

`lib/query.ts` implements a deliberately small KQL-shaped language over the event lake:

- `where field == "value"`, `contains`, `startswith`, comparisons
- `summarize count() by field`
- `sort by field desc`, `take n`
- source, process, host, user, severity filters

It is deterministic and local. It does not evaluate arbitrary JavaScript. Saved hunts and recent queries persist. Results are paged and exportable as CSV.

---

## 7. Learning system

`lib/curriculum.ts` defines 30 academy days. `lib/learning.ts` defines paths and missions. `lib/lessons.ts` defines guided lessons. `lib/assessment.ts` and `lib/drill.ts` define assessment and drill banks. `components/guide.tsx` walks real DOM targets; `components/mission-dock.tsx` shows the active mission step on every console screen.

Mission steps validate through store evidence (dispositions, containment actions, queries, playbook runs), not through page visits. Debriefs are generated from the same evidence.

---

## 8. Visual system

The current system is **WATCHFLOOR**, appended as a controlled v3 layer at the end of `globals.css`:

- Tokens are defined on `html[data-theme][data-theme]` (dark) and `html[data-theme="light"][data-theme="light"]` (light). The duplicated attribute selector is a specificity anchor that outranks the earlier palette experiments without `!important`.
- Component overrides use the same anchor.
- Legacy hardcoded palette literals were remapped to the new semantic palette so feature-specific surfaces inherit the system.
- IBM Plex Sans + Mono only. No display face.
- 4px panels, 3px controls, 2px chips; hairline borders; no gradients.
- A persistent status bar and breadcrumb give the shell an operated feel.

Full rationale and tokens: `design.md` §7 and `prompts.md` §11.

---

## 9. Performance

- No chart or UI library; SVG primitives are small.
- Selector-scoped subscriptions; clock isolated.
- Pages are client-rendered by design; the static shell is cheap.
- `npm run build` produces static pages where possible; dynamic routes only for entities (`/endpoints/[id]`, `/incidents/[id]`, `/processes/[id]`, `/playbooks/[id]`, `/learn/lessons/[id]`, `/learn/replays/[id]`).
- Target LCP < 2.5s on a mid-range laptop in local dev; bundle stays small because there are no heavy dependencies.

---

## 10. Production target

```
Caddy (TLS) ──▶ Next.js container (Podman, 127.0.0.1:3010)
                    │
                    ├──▶ Postgres (shared server, database aegis_soc)
                    ├──▶ Google OIDC
                    ├──▶ Stripe (Checkout + webhook)
                    └──▶ PostHog
```

- The simulation remains client-side. Postgres stores accounts, entitlement, progress checkpoints, portfolio items, and audit events.
- The server owns access decisions. The client cannot unlock paid content.
- A service-role database user is never shipped to the browser.
- Environment secrets live in a root-owned env file (mode 600) or Podman secret, never in the image.
- Deploy steps, hardening, backups, and rollback: [`production.md`](production.md).

### Target schema (abridged)

```sql
create table accounts (
  id uuid primary key default gen_random_uuid(),
  google_sub text unique not null,
  email citext not null,
  name text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table entitlements (
  account_id uuid primary key references accounts(id) on delete cascade,
  plan text not null check (plan in ('free','pro','team','trial')),
  status text not null,
  current_period_end timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text
);

create table progress (
  account_id uuid not null references accounts(id) on delete cascade,
  path_id text not null,
  day int not null default 1,
  xp int not null default 0,
  objectives jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (account_id, path_id)
);

create table mission_runs (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts(id) on delete cascade,
  mission_id text not null,
  status text not null,
  evidence jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
```

---

## 11. Tradeoffs

- **Local-first vs server truth.** Instant demo and deterministic content win for v1; production needs server entitlement and sync.
- **Custom CSS vs utility framework.** The redesign needed a specific visual language; utility classes would have produced another generic console. The cost is a large stylesheet and a legacy override layer that should be compacted in a future pass.
- **Deterministic seed vs live backend.** A seed keeps lessons, screenshots, and tests stable. Real telemetry is out of scope and would create safety and privacy obligations.
- **No real malware.** The sandbox is a report simulator. That is a product boundary, not a missing feature.
- **Desktop-first investigation.** Mobile is optimized for triage, reading, approvals, and shift navigation; wide forensic tables scroll inside their container.
