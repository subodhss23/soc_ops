# Aegis SOC — Tests

**Status:** v1 has no committed unit-test runner. The release gate is strict TypeScript + production build + the route/viewport matrix below. The catalogue is written so a Vitest/Playwright suite can be added without rethinking what "good" means.

**Run the current gate:**

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Then work through §5 and §6.

---

## 1. Test strategy

| Layer | What it protects | How |
|---|---|---|
| Type safety | Store shape, domain unions, component props | `tsc --noEmit` |
| Build | Route compilation, CSS validity, font imports | `next build` |
| Deterministic content | Same seed, same entities, same evidence | Store/seed assertions (see §4) |
| Interaction | Triage, containment, playbooks, mission validation | Manual + Playwright flows |
| Visual | WATCHFLOOR tokens, dark/light parity, responsive layout | Screenshot diff at fixed viewports |
| Accessibility | Focus, labels, contrast, keyboard flow | Manual + axe when added |
| Content QA | Realistic IOCs, no real companies, no PII | Review checklist |

---

## 2. Environment matrix

- Node 20.9+ (CI should pin 22 LTS; local tested on 26).
- Chrome/Chromium current, Safari current, Firefox current.
- Widths: **390, 720, 900, 1024, 1280, 1440, 1600**.
- Themes: **dark** (default) and **light**.
- Reduced motion: on and off.
- Storage: clean profile, returning profile, corrupted blob.

---

## 3. Determinism invariants

These must always hold:

1. Two clean loads produce the same alert IDs, incident IDs, endpoint IDs, and process IDs.
2. The alert count, incident count, detection count, and endpoint count match the seed.
3. Every alert links to an existing endpoint or user and at least one valid MITRE technique.
4. Every incident links to existing alerts and assets.
5. Every playbook step has a unique ID within its playbook; gated steps have an approval state.
6. Every IOC has a type, value, confidence, and verdict.
7. The clock never changes the seed; it only injects deterministic batches at fixed minutes.
8. Reset clears injected data and returns to the seed state.
9. `crypto`/`Math.random` are not used for domain data.
10. Rendering the same route twice in a clean profile produces the same first paint (no unseeded timestamps in SSR output).

---

## 4. Unit-level cases (to add)

| ID | Target | Case | Expected |
|---|---|---|---|
| U-01 | `lib/format.ts` | `slaLabel` before due | state `ok`, human label |
| U-02 | `lib/format.ts` | `slaLabel` within 30m | state `warn` |
| U-03 | `lib/format.ts` | `slaLabel` past due | state `over`, minutes/hours label |
| U-04 | `lib/scoring.ts` | `computeReadiness` with no evidence | 0 or baseline, not NaN |
| U-05 | `lib/scoring.ts` | `dayProgress` with partial objectives | correct met/total/ratio |
| U-06 | `lib/query.ts` | `where field == "value"` | only matching events |
| U-07 | `lib/query.ts` | `summarize count() by field` | grouped counts |
| U-08 | `lib/query.ts` | invalid operator | structured error, no throw |
| U-09 | `lib/query.ts` | `take n` larger than result | returns all, no error |
| U-10 | `lib/store.ts` | triage alert | status changes, audit entry appended |
| U-11 | `lib/store.ts` | close without disposition | rejected |
| U-12 | `lib/store.ts` | isolate endpoint | status isolated, response action recorded |
| U-13 | `lib/store.ts` | kill malicious process | process state killed, event recorded |
| U-14 | `lib/store.ts` | run gated playbook | execution pauses for approval |
| U-15 | `lib/store.ts` | reset simulation | seed restored, profile kept |
| U-16 | `lib/store.ts` | corrupt localStorage | seed fallback, no throw |
| U-17 | `lib/learning.ts` | mission step validation | completes only on evidence |
| U-18 | `lib/assessment.ts` | confidence required | cannot submit without it |
| U-19 | `lib/drill.ts` | weighted drill selection | includes weakest skill |
| U-20 | `lib/mitre.ts` | technique lookup | known ID returns name/tactic |

---

## 5. Route smoke matrix

For each route: load, no console error, no hydration warning, no page-level horizontal overflow at 390 and 1600, primary action visible.

| Group | Routes |
|---|---|
| Entry | `/`, `/login` |
| Learning | `/learn`, `/learn/lessons/soc-shift`, `/learn/replays/[id]`, `/learn/assessment`, `/learn/drill` |
| Command | `/dashboard`, `/alerts`, `/incidents`, `/incidents/INC-2101` |
| Investigate | `/endpoints`, `/endpoints/EP-014`, `/processes/PRC-014-01`, `/sandbox`, `/hunt`, `/logs` |
| Operate | `/detections`, `/playbooks`, `/playbooks/PB-001`, `/intel`, `/vulnerabilities` |
| Signals | `/identity`, `/email`, `/network` |
| Manage | `/response`, `/academy`, `/academy/1`, `/reports`, `/settings` |
| Overlays | Alert drawer, command palette, guide card, mobile nav, confirmations, toasts |

---

## 6. End-to-end cases

### E2E-01 — First shift

1. Clean profile → `/login` → Enter.
2. Complete onboarding (role, experience, time).
3. Build path; first mission appears.
4. Open Alert Queue from the mission.
5. Open an alert, read evidence, pivot to the endpoint.
6. Triage the alert with a disposition.
7. Mission step validates; debrief appears.

**Expected:** no dead end; the mission only completes after the real disposition; the debrief names a strength and a correction.

### E2E-02 — Wrong disposition coaching

1. Open a known-malicious alert.
2. Close as benign with a note.

**Expected:** coaching review appears; quality score reflects the miss; no silent success.

### E2E-03 — Containment

1. Endpoint → process tree → malicious process.
2. Isolate host; confirm blast radius.
3. Check Response Center and the endpoint audit.

**Expected:** isolation state, response action, audit entry, toast. Reversible if supported.

### E2E-04 — Incident playbook

1. `/incidents/INC-2101` → recommended playbook → run.
2. Reach a gated step.

**Expected:** execution pauses; approval is required; approval is recorded; resume completes.

### E2E-05 — Hunt

1. `/hunt` → template or query.
2. Run; check scan/match counts.
3. Export CSV; save the hunt.

**Expected:** results, export, and saved hunt appear in recent/saved.

### E2E-06 — Sandbox

1. `/sandbox` → detonate a queued artifact.
2. Review behavior chain, signatures, IOCs.

**Expected:** report is populated, block/intel/pivot actions work, audit entry exists.

### E2E-07 — Assessment

1. `/learn/assessment` → start.
2. Answer without confidence.

**Expected:** cannot continue without confidence; results show calibration and skill breakdown.

### E2E-08 — Drill

1. `/learn/drill` → start.
2. Answer one correct and one wrong.

**Expected:** instant feedback, explanation, evidence update; score persists.

### E2E-09 — Guide

1. Open Guide on Dashboard, Alerts, Incidents, Endpoint, Hunt.
2. Use **Show me**.

**Expected:** target scrolls into view, is outlined, guide does not cover it; no state mutation.

### E2E-10 — Theme and persistence

1. Toggle light; refresh.
2. Triage an alert; refresh.

**Expected:** theme and state persist; no flash of the wrong theme; no hydration warning.

### E2E-11 — Reset

1. Triages, isolates, completes a mission.
2. Reset academy only; inspect.
3. Reset simulation; inspect.

**Expected:** academy clears independently; simulation returns to seed; profile/theme kept.

### E2E-12 — Mobile triage

1. 390px → open Alert Queue → open alert drawer.
2. Triage.

**Expected:** full-width drawer, actions reachable, no page overflow.

---

## 7. Visual regression

Capture at 1600×1000 (DPR 1) and 390×844 in both themes:

- `/login`
- `/dashboard`
- `/alerts` (closed drawer)
- `/alerts` (open drawer)
- `/incidents/INC-2101`
- `/endpoints/EP-014`
- `/learn`
- `/learn/assessment`
- `/learn/drill`
- `/academy`
- `/settings`

Check specifically:

- graphite/paper tokens applied, no legacy gold/cream;
- page title ≤ 29px, panel title 12.5px, KPI 27px mono;
- 4px panel radius, 3px control radius;
- status bar visible and above the mission dock/guide;
- no gradient or glow;
- severity chips readable in both themes;
- light mode controls do not inherit dark text.

---

## 8. Accessibility checks

- Tab through every page: focus is visible and in a logical order.
- Icon-only controls have accessible names.
- The command palette traps focus and closes on Escape.
- The drawer closes on Escape and returns focus.
- Color is never the only carrier of severity/status.
- Contrast: body ≥ 4.5:1; large text ≥ 3:1; metadata at 8.5–10px is treated as small text.
- `prefers-reduced-motion` stops confetti and non-essential transitions.
- Zoom to 200%: no clipped content.
- Screen reader spot-check: queue table headers, drawer title, buttons.

---

## 9. Content QA

- No real company is named as a victim. Real product names (Falcon, SentinelOne, XSIAM, Splunk, Sentinel) are references, not endorsements.
- IOCs use documentation/fictional ranges and domains; no live malicious infrastructure.
- No real person's data.
- Every alert has a plausible detection logic and evidence.
- Every incident has a root cause, business impact, and response path.
- Every lesson has one concept, one example, one retrieval check.
- The voice passes the handover test: would an analyst say it out loud?

---

## 10. Release checklist

- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] Every route in §5 loads without console errors.
- [ ] E2E-01, E2E-02, E2E-03, E2E-04, E2E-09, E2E-10, E2E-12 pass.
- [ ] Screenshot set updated if the design changed.
- [ ] README screenshot matches the current build.
- [ ] Light and dark both reviewed at 390 and 1600.
- [ ] No secrets in the client bundle.
- [ ] `prompts.md`, `design.md`, `security.md`, and `production.md` are current.
