# Aegis SOC — Design Review

**Review date:** 19 Nov 2026
**Scope:** Full console — desktop, narrow screens, dark and light modes
**Current direction:** **WATCHFLOOR** (v3) — see §12. Sections 1–11 are the historical review trail and describe earlier directions (Calm Command, Industrial, Dark Sunset) that were superseded by the v3 redesign. The current palette, typography, shell, and component rules are in `design.md` §7 and `prompts.md` §11.

---

## 1. What was tested

- Dashboard, Alert Queue, Alert Drawer, Endpoints, Endpoint Workspace, Process Deep-Dive
- Incident Workbench, Threat Hunt, Detections, Playbooks, Playbook Detail
- Threat Intel, Vulnerabilities, Identity, Email, Network, Response Center
- Academy map, Academy Day, Reports, Settings
- Login and mobile navigation drawer
- Dark mode and light mode
- Widths: 1440px, 1024px, 900px, 768px, 720px, 390px
- Runtime checks: console errors, hydration, clock ticking, mobile overflow, celebration

---

## 2. Hierarchy review

**Test:** open a screen cold and identify the primary action within five seconds.

| Screen | Primary action | Result |
|---|---|---|
| Dashboard | Start shift when paused; Threat hunt when running | Clear — one filled action, secondary actions outlined |
| Alert Queue | Triage next / open the highest-priority row | Clear — filled Triage next plus the queue itself |
| Alert drawer | Triage, escalate, close | Clear — destructive close separated and labelled |
| Endpoint | Isolate host / collect evidence according to risk | Clear — destructive action uses danger treatment |
| Process | Kill / quarantine / isolate | Clear — investigation context precedes response |
| Incident | Run recommended playbook / close incident | Clear — playbook promoted, close remains destructive |
| Hunt | Run query | Clear — the only filled action in the query header |
| Detections | New detection | Clear |
| Playbooks | Run / new playbook | Clear |
| Academy Day | Start shift | Clear — objective navigation is secondary |
| Academy map | Continue current day | Clear |

**Fix applied:** objective links in the Academy were previously all filled teal buttons, competing with the actual shift action. They are now secondary actions. Dashboard actions are state-aware: Start shift is primary while paused; Threat hunt becomes primary while the shift is running.

---

## 3. Audience fit

The final interface reads as a working SOC console rather than a marketing dashboard.

- Dense tables, low-noise chrome, and mono identifiers suit analyst work.
- Severity is carried by color, text, and position; not color alone.
- Data color is semantic: coral for critical, amber for warning, mint for healthy, cyan for interactive.
- Real content throughout: Northwind hosts, analyst names, `rundll32.exe`, `procdump64.exe`, `cdn-updatesync.com`, MITRE technique IDs, CVE-2024-21413, ATT&CK coverage, and real SOC actions.
- Imagery is product-native: process trees, attack storylines, telemetry charts, and ATT&CK matrices.
- The light theme keeps the same semantics on a warm porcelain surface rather than becoming a separate product.

---

## 4. Findings and iteration log

### Finding 1 — The Industrial grid was too loud
**Impact:** High. The full-bleed drafting grid competed with the data and made every screen feel like a blueprint.
**Fix:** Reverted to the earlier calm-command surface: a near-black navy canvas, subtle masked grid, soft elevation, and color used for meaning. The light theme retains its new tinted surfaces and contrast improvements without the grid overlay.

### Finding 2 — Industrial chips created box clutter
**Impact:** High. Outlined severity, tool, and technique badges created a field of small boxes.
**Fix:** Reverted to the earlier rounded chip system and preserved the compact, semantic severity palette. During the experiment, chips were reduced to text; after the rollback, the original visual system was restored.

### Finding 3 — Alert queue table overflowed horizontally
**Impact:** High. Source and ATT&CK columns were clipped at 1440px.
**Fix:** Collapsed Source and ATT&CK into the alert metadata line, merged Status/SLA/owner into one cell, and used a fixed-width ledger layout. Titles now fit at desktop width; the table still scrolls safely inside its container at narrow widths.

### Finding 4 — Primary actions were ambiguous in the Academy
**Impact:** Medium. Every objective was a filled teal button.
**Fix:** Only Start shift is filled. Objective actions are secondary links. The dashboard now switches its primary action based on whether the shift is running.

### Finding 5 — Duplicate mobile navigation
**Impact:** High. The hamburger was visible at desktop widths due to a CSS specificity clash, and opening it placed a second drawer over the sidebar.
**Fix:** The mobile trigger is now restricted to ≤720px. The drawer labels were restored, and the navigation is single-instance at every tested width.

### Finding 6 — Mobile filter search collapsed
**Impact:** Medium. The search field shrank to an icon-sized control beside the filters.
**Fix:** Filter search occupies a full row on narrow screens; the page no longer has horizontal overflow.

### Finding 7 — Clock re-rendered the dashboard every second
**Impact:** High perceived performance issue.
**Fix:** The live clock is isolated to its own top-bar component. The dashboard subscribes only to stable running/day values, and time-derived labels update in simulation-minute buckets. Verified with a MutationObserver: three clock updates produced zero dashboard DOM mutations over three seconds.

### Finding 8 — Light mode was too plain
**Impact:** Medium. The light theme had weak surface differentiation and pale secondary text.
**Fix:** Darkened muted text, added tinted surfaces, colored KPI treatments, lighter panel depth, and contrast-safe chip and status colors. The result is an intentional “porcelain” counterpart to the dark console.

---

## 5. Narrow-screen check

Tested at **390px** and **720px**:

- One navigation; the desktop sidebar is removed below 720px.
- No horizontal document overflow (390px viewport / 390px document).
- Filter search is usable full-width.
- KPI tiles collapse to two columns; sparklines are hidden to prevent collisions.
- Tables scroll inside their own container, not the page.
- Primary actions stack above secondary actions.
- Drawers become full-width.
- Clock, notifications, theme, profile, and search remain reachable.
- Academy cards stack; shift actions remain visible.

**Remaining limitation:** raw query results and some wide audit tables still require horizontal scrolling at 390px. This is acceptable for dense forensic data, but a future mobile-specific result card view would be better.

---

## 6. Interaction and state review

- Every destructive action has a confirmation with blast radius.
- Response actions, playbook steps, and investigations expose async status.
- Toast feedback is present for triage, disposition, containment, flagging, quarantine, playbook execution, and reset.
- Completion feedback is restrained: a brief confetti burst on day completion or incident closure, respecting reduced motion.
- Clock ticks no longer disturb the dashboard.
- Command palette and keyboard flow are intact.
- Empty states teach the next action rather than simply saying “no data.”

---

## 7. Final release criteria

- [x] One clear primary action per screen or state.
- [x] Narrow-screen navigation is single-instance and usable.
- [x] No purple/indigo gradient direction.
- [x] Real SOC content throughout.
- [x] Alert queue fits at desktop width without clipped columns.
- [x] Light and dark modes both have intentional color and hierarchy.
- [x] Clock ticks do not re-render dashboard content.
- [x] Typecheck passes.
- [x] Production build passes.

---

## 8. Known trade-offs

- Deep forensic tables intentionally scroll horizontally at narrow widths.
- The simulation remains desktop-first for investigation; mobile is optimized for triage, reading, and approvals.
- The dark console is the primary expression; the light mode is a deliberate alternate, not a full second design system.
- No stock imagery is used. The visual identity comes from telemetry, charts, process lineage, and typography.

---

## 9. Second review — Dark Sunset, type scale, and contrast

### Before scores (10-point scale, Awwwards-style weighting)

| Category | Before | Evidence |
|---|---:|---|
| Art direction | 6.5 | The shell read as a familiar navy/cyan security dashboard: six rounded KPI cards, a chart card, a worklist card, and a split-screen SaaS login. It was competent but category-default. |
| Hierarchy | 8.0 | Primary actions were clear after the earlier pass, but six equal KPI cards and many bordered panels competed for attention. |
| Typography | 6.0 | System sans throughout; page titles at 25px; table metadata at 8px; KPI labels at 8px; no distinctive display/body/data distinction. |
| Color | 6.5 | Bright cyan (`#3ad7e6`) against near-black created glare over an 8-hour shift; light-mode controls could inherit the dark text token and render at `rgb(232,243,248)` on a white field. |
| Motion | 8.5 | Page reveals, row motion, count-up numerals, and the celebration were present and restrained. |
| State coverage | 8.5 | Loading, empty, error, running, completed, failed, cancelled, approvals, confirmations, and debriefs were covered. |
| Responsiveness | 8.0 | One nav at every width, no page overflow, full-width mobile filtering; wide forensic tables still scrolled. |
| Accessibility | 6.5 | Some labels were 7–8px; light-theme field contrast was inconsistent; the tiny metadata scale made long shifts uncomfortable. |
| Performance | 9.0 | Clock isolated from page renders; deterministic seed; no chart library. |

**Weighted before:** Design 6.6 × 40% + Usability 7.7 × 30% + Creativity 6.6 × 20% + Content 9.0 × 10% = **7.1 / 10**.

### Three weakest sub-scores

1. **Typography — 6.0.**  
   Evidence: system sans page titles at 25px; 8px KPI labels; 8px table metadata; hashes and timestamps in the same visual weight as prose. The static frame lacked editorial contrast.

2. **Color — 6.5.**  
   Evidence: saturated cyan-on-near-black was tiring; the light theme had a token-order bug where `rgb(232,243,248)` was applied to a `#fffaf0` select field. That is a measured contrast failure, not a preference.

3. **Art direction — 6.5.**  
   Evidence: the six-card KPI row + chart card + queue card + split login is the standard security-SaaS composition. It could be any EDR product with the logo removed.

### Generic/templated case — proven

- Six equal KPI cards with icon + number + sparkline is a default dashboard trope.
- Cyan on navy is the default “cyber” palette.
- System sans headings with uppercase mono labels is common in developer consoles.
- The split-screen login with shield mark and orbit is a familiar security marketing pattern.
- Rounded bordered cards repeated across every module reduce the interface to components rather than a designed instrument.

### Fixes

- **Dark Sunset palette**: deep teal-graphite `#0c191b`, cream `#f2ead4`, muted gold `#d79a3b`, rust `#c0523b`, sage `#7e9d83`, steel-teal `#7fa3a6`. No neon cyan, no purple, no bright white fields in dark mode.
- **Typographic system**: Barlow Condensed for page titles and KPI numerals, IBM Plex Sans for prose/controls, IBM Plex Mono for data. Body raised to 14.5px; table text to 12px; metadata to 9.5–10px; page titles to 44–62px.
- **Contrast correction**: light theme fields now resolve to `rgb(37,48,44)` on `rgb(255,250,240)`; muted text raised; focus rings moved to the gold action color.
- **Open KPI ledger**: metrics are a ruled strip, not six boxes. Large condensed numerals create the first focal point; the next action is the only filled gold button.
- **Hierarchy**: dashboard primary switches between Start shift and Threat hunt based on clock state; Academy objective links are secondary; alert queue has a single Triage next action.
- **Mobile**: one navigation, full-width filter search, no horizontal page overflow, KPI sparklines hidden, table scroll contained.
- **Density**: larger type with more spacing; section gaps increased; table rows given more vertical breathing room.

### After scores

| Category | After | Evidence |
|---|---:|---|
| Art direction | 8.5 | Dark Sunset low-glare palette, Barlow/Plex type pairing, open KPI ledger, gold action accent, warm paper light mode. Distinct from category-default cyan. |
| Hierarchy | 8.5 | One filled primary per state; KPI numerals lead; panel rules and section spacing create a clear scan path. |
| Typography | 8.5 | Display/body/data separation; 14.5px prose, 12px tables, 9.5–10px metadata, 44–62px page titles. |
| Color | 8.5 | Focused warm-neutral + gold + rust + sage system; measured light-mode field contrast; no purple/indigo. |
| Motion | 8.5 | Clock no longer re-renders pages; restrained transitions and completion feedback. |
| State coverage | 9.0 | All operational states plus confirmations, audit feedback, and debriefs. |
| Responsiveness | 8.5 | 390px–1440px tested; single nav; no page overflow; mobile filter layout corrected. |
| Accessibility | 8.5 | Larger type, darker secondary text, strong focus ring, reduced-motion support; remaining tiny mono labels are 9px minimum. |
| Performance | 9.0 | MutationObserver confirmed zero dashboard mutations during clock ticks; static assets and deterministic data. |

**Weighted after:** Design 8.5 × 40% + Usability 8.75 × 30% + Creativity 8.5 × 20% + Content 9.0 × 10% = **8.6 / 10**.

### Remaining trade-offs

- Some forensic tables still use horizontal scrolling at 390px; a dedicated mobile result-card view would be the next step.
- The interface is desktop-first for deep investigation; mobile is optimized for triage, reading, approvals, and shift navigation.
- No stock imagery is used. Visual interest comes from telemetry, process lineage, charts, and typography.

### Evidence

See `public/design-before-after.png` for the before/after comparison across dark and light modes.

---

## 10. Guided demo addendum

The guided demo was designed against the same cognitive principles used in the interface audit.

### Hick's law

- The invitation offers one clear starting action plus a dismiss action.
- The path is chunked into chapters and 17 stops, with a visible step count and progress bar.
- Screen reference controls are collapsed by default; learners open only the control they need.
- Every screen guide is limited to the relevant view rather than the whole product.

### Fitts's law

- The primary guide action sits at the bottom of the card with the largest hit area in the guide.
- The card stays in a consistent corner, while target controls are scrolled into view.
- Mobile uses a bottom sheet, putting Next within thumb reach.
- The top-bar launcher has a persistent hit target at every width.

### Recognition over recall

- Steps name the control and explain both its purpose and mechanism.
- Screen guide entries are grouped by page and searchable by scanning, not memory.
- **Show me** locates the control in the real interface.
- The path can be resumed; the learner does not need to remember where they stopped.

### Gestalt and focus

- One target receives the gold outline at a time.
- The guide card, chapter label, and progress bar form one visual group.
- The Next action is outlined, not filled, so it does not compete with the page's filled primary action.
- The card floats above the work but never blocks the target or requires a modal handoff.

### Peak-end

- The final stop recaps the core loop and offers two next actions: restart the path or open the academy.
- Stateful surfaces (alert drawer, live shell, attack graph) are opened inside the path so the learner sees the real thing, not a screenshot.

### Evidence

See `public/guide-showcase.png` for the invitation, guided path, screen reference, and mobile treatment.

---

## 11. Learning platform addendum

The primary customer is a novice who has never used a SOC console. The learning layer is judged against comprehension and employability, not visual novelty alone.

### Hick's law

- Onboarding asks three questions and nothing else.
- The path presents the next mission, not the full 30-day wall.
- The active mission card gives one primary action.
- Tool translation is a reference table, not a mandatory wall of text.

### Fitts's law

- The main mission CTA is the largest action on `/learn`.
- The Mission Dock keeps Hint and Go to step within reach on every console screen.
- Mobile keeps the dock at the bottom edge and the mission CTA full width.

### Recognition over recall

- Every mission states outcome, why-now, success criteria, and steps before starting.
- The Mission Dock repeats the current step in the console.
- Debriefs include the exact correction and an interview-ready sentence.
- Tool translation maps local surfaces to Falcon, Singularity, XSIAM, Splunk, and Sentinel.

### Cognitive load

- The console stays intact; the learning layer is a dock, not a replacement app.
- Guided/Assisted/Solo modes let scaffolding fade.
- The path is sequential by default so a beginner is not asked to choose among ten unlocked missions.

### Peak-end

- Mission completion shows skill evidence, XP, a strength, one correction, the next drill, and interview language.
- The portfolio turns completed work into visible proof.

### Guided lessons and shadow replays

- Lessons use one concept, one live example, one retrieval question, and one completion action.
- Feedback explains the mechanism instead of only marking right or wrong.
- Shadow replays turn a long investigation into 4–5 frames with one decision pause.
- The replay never mutates live state; it is evidence review, not a second console.
- Completion produces a takeaway, correction, interview sentence, and portfolio record.

### Evidence

See `public/learn-showcase.png` for onboarding, Mission Control, the Mission Dock, and the debrief treatment. See `public/lessons-showcase.png` for the lesson, retrieval check, shadow replay, and pause point. See `public/assessment-showcase.png` for the readiness assessment, confidence check, result calibration, and portfolio/readiness treatment. See `public/adaptive-drill-showcase.png` for the next-best-action band, drill brief, instant feedback, and drill result coverage.

---

## 12. Third review — WATCHFLOOR (v3, current)

**Review date:** 2 Dec 2026
**Trigger:** founder review. The Dark Sunset pass scored well on craft but still read as a *dashboard concept*: gold gradients, a giant condensed greeting, six KPI cards, and an orbit graphic on the login page. The brief was blunt: make it look like a serious full working app, not an art-directed mockup. Features stay.

**Decision:** a full visual-system replacement, not another palette tweak. Code name **WATCHFLOOR**.

### What was wrong

| Symptom | Why it read as artificial |
|---|---|
| Gold-on-graphite palette | Every action, badge, border, and hover competed in the same warm accent. It felt like a brand skin, not a tool. |
| Barlow Condensed at 44–62px | Page titles read as landing-page hero type. The console had no quiet hierarchy. |
| Six bordered KPI cards with sparklines | The generic security-SaaS composition. Metrics were decoration, not a readout. |
| Orbit login graphic | It explained the brand, not the work. It was the most "mockup" surface in the product. |
| Gradients, glows, grid overlay | They do not survive an eight-hour shift on a dim laptop, and they made every surface feel staged. |

### What replaced it

- **Graphite + paper.** Neutral charcoal canvas, flat panels, one monochrome primary action (near-white on dark, near-black on light). Steel is the only interactive accent. No gold, no neon cyan, no gradient.
- **IBM Plex Sans + Mono only.** No display face. Titles 23–29px; panel titles 12.5px; body 13px; tables 12px; metadata 9–10px mono. KPI values use mono and tabular figures.
- **An open KPI ledger**, not cards. No sparklines in the strip; the chart panel owns the time series.
- **4px geometry.** Panels 4px, controls 3px, chips 2px. Hairline rules. No glass, no glow, no grid.
- **A real shell.** Breadcrumb, command search, isolated clock, and a persistent 26px status bar with simulation state, org/watch, store, clock, `⌘K`, and version. This is the single strongest "working app" signal.
- **A telemetry-transcript login.** The orbit is gone. The left panel now shows a six-line simulated watch-floor feed with severity labels. It explains the product by showing the work.
- **Feature-surface cleanup.** Assessment/drill hero type was reduced to 20–25px; guide cards, attack graph nodes, lesson questions, and inline legacy colors were brought into the same system.

### Evidence

- Dark and light captured at 390, 720, 900, 1024, 1280, 1440, 1600.
- No page-level horizontal overflow at any width.
- At 1280 the dashboard split collapses to one column so the queue does not squeeze; at 1440 the split holds with a 350px rail.
- Guide and mission dock sit above the new status bar.
- Legacy palette literals were remapped to the new semantic palette; no gold/cream remains in feature CSS.
- `npm run typecheck` and `npm run build` pass.

### Scores

| Category | Before (Dark Sunset) | After (WATCHFLOOR) |
|---|---:|---:|
| Art direction | 8.5 | 9.0 |
| Hierarchy | 8.5 | 9.0 |
| Typography | 8.5 | 9.0 |
| Color | 8.5 | 8.8 |
| Motion | 8.5 | 8.8 |
| State coverage | 9.0 | 9.0 |
| Responsiveness | 8.5 | 8.8 |
| Accessibility | 8.5 | 8.8 |
| Performance | 9.0 | 9.0 |
| **Weighted** | **8.6** | **8.9** |

The improvement is deliberately small on paper. The important change is categorical: the product no longer reads as a concept. It reads as an instrument someone could be trained on.

### Remaining trade-offs

- Desktop-first for deep investigation; mobile is optimized for triage, reading, approvals, and shift navigation.
- Dense forensic tables still scroll inside their container at 390px.
- The CSS carries a legacy override layer. A future pass should compact it into the v3 tokens and delete the superseded palette experiments.
- Some older `public/*-showcase.png` assets still depict earlier iterations. The README hero is the canonical current image.

### Evidence

See the current `public/readme-command-center.png`, and the screenshots captured during this review in the development record.
