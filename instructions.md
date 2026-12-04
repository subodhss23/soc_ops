# Aegis SOC — Instructions

How to run, test, reset, and operate the app. For production hardening and AlmaLinux + Podman, read [`production.md`](production.md). For architecture, read [`technical_architect.md`](technical_architect.md).

---

## 1. Requirements

- Node.js **20.9+** (tested on Node 26)
- npm **10+**
- A modern browser with `localStorage` enabled
- No database, API key, Docker, or external service for local development

---

## 2. One-command local test

```bash
cd soc_ops
npm install
npm run dev
```

Open **http://localhost:3010**.

That is the whole local loop. Do not start a second server; the app is pinned to port `3010` in `package.json`.

If you only have one command available, `npm install && npm run dev` is the one.

---

## 3. Sign in

The app boots into a simulated analyst access page. The password is pre-filled (`aegis-demo`) and is not validated — this is a training simulation, not an identity provider.

| Analyst | Role | Use it for |
|---|---|---|
| Alex Mercer | Tier 2 Analyst | Default full console |
| Priya Nair | Tier 1 Analyst | Triage-focused walkthrough |
| Marcus Cole | IR Lead | Incident command and containment |
| Demo Analyst | Demo / Sandbox | Guided demo, safe exploration |

New learners land on **Learning Path** (`/learn`). The full console is one click away (`Open console`).

---

## 4. Quality commands

```bash
npm run typecheck   # strict TypeScript, must pass
npm run build       # production build, must pass
npm run dev         # development server on :3010
npm start           # serve the production build on :3010
```

Recommended pre-merge check:

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Then smoke-test the routes:

```
/login
/learn
/learn/lessons/soc-shift
/learn/assessment
/learn/drill
/dashboard
/alerts
/incidents
/incidents/INC-2101
/endpoints
/endpoints/EP-014
/processes/PRC-014-01
/sandbox
/hunt
/logs
/detections
/playbooks
/playbooks/PB-001
/intel
/vulnerabilities
/identity
/email
/network
/response
/academy
/academy/1
/reports
/settings
```

Every route should render with no console error and no horizontal page overflow at the widths in §7.

---

## 5. Reset and state

All state is in browser storage under `aegis.soc.state.v1`.

- **Settings → Reset academy only** — clears training progress, keeps the investigation state.
- **Settings → Reset simulation** — regenerates the enterprise, keeps the analyst profile and theme.
- **Settings → Export workspace JSON** — downloads the current state for a bug report.
- Clearing site data in the browser also resets the workspace.

The seed is deterministic. A reset gives the same enterprise again unless the app's seed version changes.

---

## 6. Theme and density

- Theme: top-bar sun/moon icon, or **Settings → Appearance**.
- Density: **Settings → Appearance → Comfortable / Compact**.
- Reduce motion: **Settings → Appearance** or OS-level `prefers-reduced-motion`.
- Both light and dark modes are first-class. The status bar always reflects the live simulated clock.

---

## 7. Manual test widths

Test at **390, 720, 900, 1024, 1280, 1440, and 1600** CSS pixels.

Check:

- exactly one navigation at every width;
- no horizontal document overflow (dense tables may scroll inside their container);
- actions remain reachable;
- drawers become full-width on mobile;
- the status bar stays at the bottom and does not cover the page.

---

## 8. Guided demo

The **Guide** button in the top bar opens the guided path and the screen reference.

- The path is 17 stops across the core loop.
- **Show me** locates a real control in the current screen.
- The guide is dismissible and resumable.
- The guided demo does not mutate the simulation; it only navigates and highlights.

---

## 9. Troubleshooting

| Symptom | Fix |
|---|---|
| Port 3010 already in use | Stop the other process (`lsof -i :3010`) and rerun `npm run dev`. Do not change the port; screenshots and docs assume 3010. |
| Blank page after a change | Check the terminal for a compile error; run `npm run typecheck`. |
| Stale state after a schema change | Settings → Reset simulation, or clear site data. |
| Hydration warning | Check that no `Date.now()` or random value is rendered during the first paint. The clock must remain isolated. |
| Charts missing | Confirm inline chart colors are `var(--...)` values, not legacy hex; check the `StackedBars` container height and flex alignment. |
| Light mode looks dark in a screenshot tool | Verify `html[data-theme="light"]` is present; the theme is stored in state, not only in `aegis.theme`. |

---

## 10. Deployment

The full AlmaLinux + Podman runbook is in [`production.md`](production.md). The short version:

```bash
podman build -t aegis-soc:1.0 .
podman run -d --name aegis-soc --restart=unless-stopped \
  -p 127.0.0.1:3010:3010 \
  --env-file /etc/aegis-soc/aegis.env \
  aegis-soc:1.0
```

Put Caddy or Nginx in front for TLS. Current build requires no Postgres; the account-service schema and environment variables are documented for the production phase.

---

## 11. Content changes

- Seed and scenarios: `lib/seed.ts`
- Academy days: `lib/curriculum.ts`
- Missions and paths: `lib/learning.ts`
- Lessons and replays: `lib/lessons.ts`
- Assessment: `lib/assessment.ts`
- Drills: `lib/drill.ts`
- MITRE tactics/techniques: `lib/mitre.ts`
- Voice and rules: `prompts.md` §10

After changing content, update the relevant demo/screenshot and run the content checks in [`tests.md`](tests.md).

---

## 12. Don't do this

- Do not add a UI or chart library without a design review; the visual language is hand-built.
- Do not reintroduce gold gradients, neon cyan, glassmorphism, or giant condensed hero type.
- Do not make the clock re-render the page.
- Do not make a destructive action without a confirmation, blast-radius statement, and audit entry.
- Do not ship secrets or analytics keys in the client bundle.
- Do not make the simulator look like it protects a real environment. The label stays: **simulation environment, no real telemetry**.
