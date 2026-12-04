# Aegis SOC — Marketing

**Positioning:** the shift simulator for people who want to work a SOC, not watch a course about one.

---

## 1. Target segments

| Segment | Size signal | Pain | Message |
|---|---|---|---|
| **Career switchers** (primary) | Large and growing; IT support → security | "I can pass a quiz. I freeze in front of a queue." | "Run the shift before you own one." |
| **Tier 1 analysts** | Every SOC | "My queue does not let me slow down and learn." | "Practice the decisions your queue rushes." |
| **Bootcamp graduates** | High volume, low confidence | "I have the certificate and no reps." | "A portfolio of investigations, not another badge." |
| **SOC leads / trainers** | B2B budget | "Onboarding is tribal and unmeasured." | "See readiness before the incident." |
| **Cybersecurity students** | University / self-taught | "Labs are toy scenarios." | "A living enterprise, not a worksheet." |

**Primary buyer:** the career switcher paying out of pocket. **Highest LTV:** the team lead buying seats.

---

## 2. Positioning statement

> For people who need to *do* security operations, not just study it, **Aegis SOC** is a shift simulator that puts you inside a living enterprise — real-looking alerts, a clock, a queue, and consequences. Unlike video courses and multiple-choice labs, it validates work from real console actions and turns it into a portfolio you can defend in an interview.

**Category:** security operations training simulator.
**Enemy:** passive courses, toy labs, certification mills.
**Proof:** every claim is a screen the visitor can open. The demo is the pitch.

---

## 3. Value proposition

**For the learner**

- A queue you cannot get at home.
- A clock and SLA pressure that make the decision feel real.
- A debrief that names the one correction, not just the score.
- A portfolio artifact with evidence, not a completion badge.
- Tool translation: the same workflow in Falcon, Singularity, XSIAM, Splunk, Sentinel.

**For the trainer**

- Deterministic scenarios: everyone sees the same case.
- Readiness and ATT&CK coverage per analyst.
- A practiced ransomware/AI-incident response before the real one.
- Onboarding that does not depend on a senior analyst's calendar.

---

## 4. Voice in market

The product voice is a senior analyst talking to a junior they like. Marketing inherits it: specific, dry, confident, never hype.

**Do**

- "Here is the exact alert. Here is the evidence. Here is what a good analyst does next."
- "You cannot learn containment from a slide. You learn it from the blast-radius warning."
- "No videos. No multiple choice. A queue."

**Don't**

- "Unlock your potential in cybersecurity."
- "AI-powered next-generation learning platform."
- "Become a SOC analyst in 30 days — guaranteed."
- Fake scarcity, fake logos, fake testimonials.

---

## 5. Channels

### Content / SEO (primary)

Teardown-style pages that rank for the exact things analysts search:

- "What `rundll32.exe` spawning from Word actually means"
- "LSASS access: when to isolate and when to keep investigating"
- "A real ransomware first 15 minutes, step by step"
- "Prompt injection in a vendor PDF: the AI incident nobody trained for"
- "SLA math: why your queue is always red"
- "How to write a disposition that survives review"

Each page ends with a free shift, not a newsletter wall.

### Social

- **LinkedIn:** short incident teardowns and trainer/manager proof. The buyer for teams lives here.
- **X/Twitter:** screenshots of the console, one decision per post, ATT&CK IDs. The security community lives here.
- **YouTube:** 6–10 minute "work this alert with me" walkthroughs, unedited console, real-time reasoning. No talking-head course intro.
- **Reddit:** r/cybersecurity, r/SOC, r/ITCareerQuestions — participate, do not spam. Share the free demo when someone asks "how do I get hands-on?"
- **Discord:** a small community for weekly drills and debriefs.

### Community and partnerships

- Bootcamps: white-label or co-branded cohort paths.
- University security clubs: free team seats for a semester.
- Conference workshops: "run a ransomware shift in 45 minutes" at BSides/regional cons.
- Open-source intelligence / detection engineering communities: share sanitized detection logic and invite a hunt.

---

## 6. Launch sequence

**T-14 days**

- Publish the free demo and the first three shifts.
- Ship the README, the design essay ("why your security dashboard looks fake"), and three teardown pages.
- Seed 20 security practitioners with access; collect one sentence each on the moment it felt real.

**T-7**

- Publish "The first 15 minutes of ransomware" interactive teardown with a free shift.
- LinkedIn post from the founder: the before/after of the console and why the gold dashboard was rejected.

**Launch day**

- Product Hunt / Hacker News "Show HN" with the free demo and the design essay.
- LinkedIn + X thread: five screenshots, five decisions, one link.
- Email the waitlist with a single CTA: run Day 1.
- Community AMA in r/SOC.

**T+7**

- Publish the first learner debrief (with permission, anonymized).
- Run a live "shift together" session.
- Turn on the paywall after Day 3 for new signups; keep early users on a 30-day trial.

**T+30**

- Publish retention and completion numbers (honestly).
- Launch the team plan with a manager view.
- Start the weekly drill email.

---

## 7. Content calendar (first 12 weeks)

| Week | Long-form | Social | Video |
|---|---|---|---|
| 1 | Why security dashboards look fake | Console before/after | 60s dashboard tour |
| 2 | Anatomy of a phishing alert | One alert, five evidence pivots | Work an alert (8 min) |
| 3 | LSASS: isolate or investigate? | Blast-radius screenshot | Containment decision (10 min) |
| 4 | Ransomware first 15 minutes | The `.nwlocked` note | Ransomware shift (12 min) |
| 5 | How to write a disposition | Bad note vs good note | Note-writing clinic |
| 6 | ATT&CK coverage is not a score | Matrix screenshot | Coverage walkthrough |
| 7 | The AI-agent insider | Prompt-injection panel | AI incident shift |
| 8 | SLA math for analysts | Queue pressure chart | Triage under SLA |
| 9 | What a portfolio should prove | Learner portfolio | Portfolio walkthrough |
| 10 | Detection engineering for beginners | Rule logic screenshot | Tune a noisy rule |
| 11 | Shadowing vs doing | Replay frame | Shadow replay |
| 12 | 30 shifts later: what changed | Learner interview | Full debrief |

---

## 8. Pricing and monetization

| Plan | Price | Includes |
|---|---|---|
| **Free** | $0 | Demo, Days 1–3, queue, one incident, one hunt, one detonation, guide |
| **Pro** | $24/mo or $199/yr | All 30 shifts, 20 lessons/replays, assessment, drills, portfolio, full library |
| **Team** | $59/seat/mo | Pro + manager readiness, cohort coverage, onboarding paths, invoice billing |
| **Trial** | 7 days Pro | Full access, no card |

No lifetime deal. No fake "was $999." Annual discount is real (about 31% off). Cancel in the Stripe portal in two clicks.

**Expansion revenue**

- New threat packs (included in Pro; team add-on for custom packs).
- Instructor-led cohort seats.
- Certification-adjacent readiness reports (never a certification claim).
- Sponsored community drills (clearly labelled, no product influence on content).

---

## 9. Funnel and metrics

```
Content / social / community
        │
        ▼
Free demo (no email wall)
        │
        ▼
Day 1–3 completion
        │
        ▼
Paywall view → trial → Pro
        │
        ▼
Portfolio export → share → referral
```

| Stage | Target |
|---|---|
| Landing → demo start | ≥ 35% |
| Demo → Day 1 complete | ≥ 55% |
| Day 1 → Day 3 complete | ≥ 45% |
| Day 3 → paywall view | ≥ 80% |
| Paywall → trial | ≥ 12% |
| Trial → paid | ≥ 25% |
| 7-day paid retention | ≥ 60% |
| Portfolio export (Pro) | ≥ 25% |

CAC targets: <$40 organic/content, <$90 paid. LTV target: >$180 blended.

---

## 10. Competitive landscape

| Alternative | What it does well | Where it loses |
|---|---|---|
| Video courses | Cheap, broad | Passive; no reps; no evidence |
| Certification labs | Brand recognition | Toy scenarios, exam-shaped |
| CTF platforms | Fun, community | Offensive, not SOC workflows |
| Home labs (Security Onion, Splunk free) | Real tools | Setup hell; no curriculum; no guidance |
| Vendor academies (Falcon, Sentinel) | Real product | Locked to one vendor; not for beginners |
| Bootcamps | Structure, career support | Expensive; cohort-paced; project-heavy but shallow on daily ops |

**Our wedge:** a realistic queue + a learning layer + a portfolio, with zero setup and a free demo. We are not trying to be the real EDR; we are the place you become ready to use one.

---

## 11. Risks and responses

| Risk | Response |
|---|---|
| "It's just a simulation." | Lean into it: deterministic, safe, repeatable. Show the evidence trail. |
| "I can learn from YouTube." | You can watch; you still need reps and a debrief. The free shift proves the difference. |
| Content becomes dated. | Quarterly threat packs; versioned seed; a public content changelog. |
| Enterprise buyers want a real LMS. | Team plan starts with readiness evidence; integrate later. |
| AI makes entry-level work cheaper. | Sell judgment, containment, communication, and evidence — the parts AI does not own. |
| Design looks like every security dashboard. | WATCHFLOOR. The console is the brand. Keep publishing the design reasoning. |

---

## 12. Launch assets

- `public/readme-command-center.png` — current Command Center hero.
- The live demo at `/login` — the pitch.
- A 90-second screen recording of an alert → endpoint → containment loop.
- The design essay: "Why your security dashboard looks fake (and what a working console looks like)".
- A one-page trainer PDF: readiness, coverage, cohort view.
- The free shift landing page with three CTAs: **Run Day 1**, **Open the guide**, **See the queue**.
