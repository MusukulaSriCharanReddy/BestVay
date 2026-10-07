# Implementation Plan
## Smart Trip Planner — "BestVay"

| | |
|---|---|
| **Version** | 1.0 |
| **Date** | 24 September 2026 |
| **Planning horizon** | About 17 weeks (28 Sep 2026 → late Jan 2027), plus a buffer week |
| **Companions** | `PROJECT_DEVELOPMENT_DOCUMENT.md` · `ARCHITECTURE_AND_FEATURE_REPORT.md` · `COST_PLANNING_DOCUMENT.md` |

> **How to use this plan.** Each sprint lists tasks you can tick off, the feature IDs it delivers (from the Architecture and Feature Report, e.g. *V1-08*, *B-01*), and a clear exit test. Dates are **indicative**: they assume one person working roughly 15–20 hours a week with AI-assisted tools (v0.dev, Replit, Claude). If you have more capacity, sprints compress; if less, they stretch, but the **order** should not change.

---

## Contents

1. Approach and assumptions
2. Roadmap at a glance
3. Sprint 0 — Foundation and audit
4. Milestone 1 — V1 launch (Sprints 1–2)
5. Milestone 2 — Real-time sync and station logistics (Sprints 3–4)
6. Milestone 3 — Long-haul and destination intelligence (Sprints 5–6)
7. Milestone 4 — Resilience, aggregation and scale (Sprints 7–8)
8. Parallel workstreams
9. Environments, delivery pipeline and feature flags
10. Test strategy and quality gates
11. Launch and operations
12. Implementation risks
13. Decisions needed and effort summary
14. Appendices (audit checklist, repo layout, environment variables, release checklist)

---

## 1. Approach and assumptions

- **Method:** 2-week sprints, small releases, working software at the end of every sprint.
- **Order of value:** make the **planner real** (V1) → make it **live** (V2.0) → make it **complete** (V2.1–2.2) → make it **resilient** (V2.3+).
- **Architecture stance:** decisions in a TypeScript engine on the device; a thin data backend supplies traffic, train status and weather (Proposal P-01, Open decision O-01).
- **Scope discipline:** nothing enters a sprint that is not a feature ID in the catalogue. New ideas go to the backlog (B-10 onwards).
- **Real-world validation:** every milestone ends with a **field test** on a real Ghatkesar → Secunderabad trip. Simulated data proves logic; only field tests prove usefulness.
- **Timing note:** Diwali travel demand peaks in early November. A V1 launch at the end of Sprint 2 (around 1 November) would meet real demand, but treat it as a **soft launch** with a small group first.

---

## 2. Roadmap at a glance

```
 Week:  1        2─3        4─5        6─7        8─9        10─11      12─13      14─15      16─17      18
       ┌────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────┐
       │ S0 │ │   S1   │ │   S2   │ │   S3   │ │   S4   │ │   S5   │ │   S6   │ │   S7   │ │   S8   │ │buf.│
       └────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────┘
       Found. ◄──── M1: V1 ────────► ◄──── M2: Real-time ──► ◄──── M3: Long-haul ──► ◄── M4: Resilience ──►
        audit   engine + planner      V1 LAUNCH   live train   gates +   DigiYatra    catering    PWA        hardening
                                      (soft)      + FastAPI    countdown arrival                 offline    + cost guard
```

| Sprint | Dates (indicative) | Milestone | Delivers |
|---|---|---|---|
| **S0** | 28 Sep – 4 Oct | Foundation | Repo, audit, decisions, engine skeleton |
| **S1** | 5 – 18 Oct | **M1** | Engine + Leg 1 planner (V1-07…V1-12, V1-17) |
| **S2** | 19 Oct – 1 Nov | **M1 → V1 launch** | Leg 2 flow, route/weather services, trust layer (V1-01…06, V1-13…16) |
| **S3** | 2 – 15 Nov | **M2** | FastAPI service, live train status (B-01) |
| **S4** | 16 – 29 Nov | **M2** | Gate optimiser (B-02), Leave-Home-Now (B-03), web push basics |
| **S5** | 30 Nov – 13 Dec | **M3** | DigiYatra/airport branch (B-04), arrival companion (B-05) |
| **S6** | 14 – 27 Dec | **M3** | Catering tracker (B-06), field beta |
| **S7** | 28 Dec – 10 Jan | **M4** | Offline PWA vault (B-07) |
| **S8** | 11 – 24 Jan | **M4** | Aggregator investigation/pilot (B-08), predictive-data groundwork (B-09), hardening |
| Buffer | 25 – 31 Jan | — | Slippage, retrospective |

---

## 3. Sprint 0 — Foundation and audit (Week 1)

**Goal:** know exactly what exists, agree the open decisions, and put a safe delivery pipeline in place.

**Tasks**
- [ ] Export the v0 project to a **GitHub repository**; connect it to Vercel (preview per pull request, production from `main`).
- [ ] Copy the four documents into `/docs` and commit.
- [ ] **Audit the prototype** against the V1 checklist (Appendix A). Record for each item: *present / partial / missing / placeholder*. (The site could not be inspected during documentation, so this is the true baseline.)
- [ ] Decide **O-01** (backend location), **O-03** (alerts), **O-04** (monetisation), **O-07** (proposals P-02…P-05). Record decisions in `/docs/DECISIONS.md`.
- [ ] Create the repo layout (Appendix B) and the four config files with values from the Architecture Report, Appendix C.
- [ ] Scaffold the **engine module** with types and empty functions plus a failing test for each vector in the Architecture Report, Appendix B (write the tests first).
- [ ] CI: type-check, lint, unit tests on every pull request.
- [ ] **Field verification list (start now, it takes calendar time):**
  - [ ] Record live status for Train 12723 at Secunderabad on 7 different days: arrival, departure, delay, platform.
  - [ ] Walk Secunderabad: confirm gates, coordinates, footbridge times from each gate to platforms 1, 5, 8, 10.
  - [ ] Confirm MMTS first services and frequency at Ghatkesar.
  - [ ] Test Uber deep links on Android and iOS; find the correct Rapido link or confirm that none is supported.

**Exit test:** repo builds in CI; audit table filled in; decisions recorded; every engine test exists (and fails for the right reason).

**Effort:** ~15–20 hours.

---

## 4. Milestone 1 — V1 launch (Sprints 1–2, Weeks 2–5)

### Sprint 1 — Engine and the Leg 1 planner (5 – 18 Oct)

**Delivers:** V1-07, V1-08, V1-09, V1-10, V1-11 (estimates), V1-12, V1-17

**Tasks**
- [ ] **Engine:** implement `buffer.ts`, `luggageRules.ts`, `feasibility.ts`, `badges.ts`, `links.ts` until all tests pass, including the boundary vectors (14 / 15 / B_req − 1 / B_req).
- [ ] **UI:** control bar (luggage, passengers/seniors); option cards with status colours, available buffer, leave-by time and reason; expandable *Buffer Risk Breakdown*; disqualified cards greyed with reason.
- [ ] **Static inputs for now:** time-of-day duration table per mode (fallback later), manual *Raining? Auto / Yes / No* toggle.
- [ ] **Booking handler:** device detection function; Uber web/mobile links; desktop Rapido modal; mobile Rapido link with fallback (based on Sprint 0 findings).
- [ ] **Estimates config** for fares and ETAs; every fare shows *estimate*.
- [ ] Accessibility pass on this screen (contrast, keyboard, status not colour-only).

**Exit test:** the S1/S2/S3 scenarios in the Architecture Report, Appendix B, reproduce exactly in the UI; selecting *1 trolley bag* disqualifies Rapido Bike instantly; no dead links on desktop.

**Effort:** ~30–40 hours.

### Sprint 2 — Leg 2 flow, live inputs, trust and launch (19 Oct – 1 Nov)

**Delivers:** V1-01, V1-02, V1-03, V1-04, V1-05, V1-06, V1-13, V1-14, V1-15, V1-16

**Tasks**
- [ ] **Intake header** (origin fixed, destination default, date default tomorrow) and the **segmented toggle**.
- [ ] **Need to Book view:** door-to-door comparison (indicative labels), IRCTC card with `SC`/`NDLS` copy chips, Google Flights link built from the selected date.
- [ ] **Already Booked view:** confirmed badge, route, date countdown, optional train/PNR field (PNR stays on device), **Plan Last-Mile Transit** button that scrolls to the planner.
- [ ] **Trunk train card (Demo):** 12723 timetable (arr 06:20 / dep 06:25), simulated delay control, permanent *Demo* label.
- [ ] **Server routes** `/api/route` and `/api/weather` (Next.js): API keys in environment variables, 3-minute cache, timeouts, and the fallbacks in Architecture Report §4.10. Set a **Google Cloud budget alert and API quota cap** before enabling the key.
- [ ] **Trust layer:** advisory disclaimer, data-age labels, error/empty states, "verify with the railway" wording.
- [ ] **Monitoring:** error tracking and privacy-friendly analytics; confirm no PII or PNR in events.
- [ ] Responsive QA (small phone, large phone, tablet, laptop; light/dark).
- [ ] **Privacy notice and terms** draft published on the site.
- [ ] **Soft launch** to 5–10 people, then Ghatkesar/Hyderabad friends and family communities.

**Exit test — V1 release gate**
- [ ] All acceptance criteria for V1-01…V1-17 pass (see Architecture Report §5A).
- [ ] Two real field runs from Ghatkesar to Secunderabad compared against the app's predicted duration and leave-by time (record the gap).
- [ ] Lighthouse: performance ≥ 85 and accessibility ≥ 90 on mobile.
- [ ] No open severity-1 or severity-2 bugs; rollback rehearsed once.
- [ ] Vercel plan matches use (Pro if the product is commercial).

**Effort:** ~35–45 hours.

---

## 5. Milestone 2 — Real-time sync and station logistics (Sprints 3–4, Weeks 6–9)

### Sprint 3 — Backend service and live train status (2 – 15 Nov)

**Delivers:** B-01 (core)

**Tasks**
- [ ] **FastAPI service** on Render (or Railway) with `/v1/health`, containerised, secrets via environment variables, CORS locked to the app domain.
- [ ] **Redis cache** and **Postgres (Supabase Pro)** with the tables in Architecture Report §3.3.
- [ ] **Train-status adapter interface** with two provider implementations (from the scorecard in §8.1); **poller** that fetches once per train and date and stores a snapshot.
  - Poll cadence: every 5 minutes far from departure; every 1 minute in the final 2 hours.
- [ ] `GET /v1/trains/{no}/status` and `/schedule`, returning provenance (`meta.source`, `age_s`, `stale`).
- [ ] **Front end:** replace the *Demo* card with live data; keep *Demo* mode behind a flag for testing.
- [ ] **Delay engine:** `delay.ts` with the hysteresis rules; unit tests for stale data, ≥30, ≥60, >180 and "two improving readings".
- [ ] **Provider trial:** 14 days tracking 12723 against the official railway app; compute the average error in minutes.
- [ ] Alerting on poller failures and provider error rate.

**Exit test:** a real delay observed on a live day shows correctly in the app within 2 minutes of the provider update; if the provider is unplugged, the card says *"Live status unavailable"* and the countdown does **not** move later.

**Effort:** ~35–45 hours.

### Sprint 4 — Gate optimiser, countdown and basic push (16 – 29 Nov)

**Delivers:** B-02, B-03, downstream prompts of B-01

**Tasks**
- [ ] **Gate resolver:** platform → gate from `stations.json` (using the field-verified map); inject gate coordinates into Uber/Rapido links; show the gate name on the drop-off label.
- [ ] Handle unmapped platforms with a *"confirm on site"* flag; allow a manual gate override.
- [ ] **Leave Home Now banner:** persistent top card, live countdown, recalculated from traffic, weather and train delay.
- [ ] **Downstream prompts:** at ≥60 minutes delay, revised Delhi ETA (labelled estimate) and a copy-ready message for the hotel/onward transport (no automatic contact).
- [ ] **Web push (basic):** subscription endpoint, "Leave now" and "Train delayed" notifications; clear consent screen; iOS installed-app guidance.
- [ ] Load test the API for the expected morning peak; verify cache hit rates.

**Exit test:** simulated 45-minute delay moves the countdown **exactly** 45 minutes later; platform 1 resolves to the main entrance and platform 8 to the Chilkalguda side; a push notification arrives on Android and on an installed iOS web app.

**Effort:** ~30–40 hours.

---

## 6. Milestone 3 — Long-haul and destination intelligence (Sprints 5–6, Weeks 10–13)

### Sprint 5 — Airport branch and arrival companion (30 Nov – 13 Dec)

**Delivers:** B-04, B-05

**Tasks**
- [ ] **Flight branch:** Leg 1 destination becomes RGIA; `airport.ts` with terminal buffer 120 / 75 (DigiYatra toggle); route service extended for the ORR corridor.
- [ ] Door-to-door totals computed from the formula (not typed constants).
- [ ] **Arrival companion:** activates 60 minutes before the **live** ETA at NDLS; exit guidance (Ajmeri Gate side for app cabs and Metro; Paharganj side flagged), Metro ticket link, cab pickup link.
- [ ] Field-verify NDLS exit mapping (platform → side) and update `stations.json`.

**Exit test:** DigiYatra toggle changes leave-by by exactly 45 minutes; the arrival card shows at T−60 of the *delay-adjusted* ETA.

**Effort:** ~25–35 hours.

### Sprint 6 — Catering tracker and field beta (14 – 27 Dec)

**Delivers:** B-06

**Tasks**
- [ ] Halt milestones from the timetable (Balharshah, Nagpur, Bhopal, Jhansi; Agra Cantt from live data).
- [ ] Reminder 90 minutes before a chosen halt (delay-adjusted); e-Catering link with a **Copy PNR** button (PNR consent).
- [ ] Confirm e-Catering cut-off rules and set the config default.
- [ ] **Field beta:** two or three volunteers use the complete flow on real journeys; collect feedback and timing gaps.
- [ ] Bug-fix and UX polish from the beta.

**Exit test:** a real reminder fires at T−90 for a real halt and matches the actual train position; beta feedback logged and triaged.

**Effort:** ~25–35 hours.

---

## 7. Milestone 4 — Resilience, aggregation and scale (Sprints 7–8, Weeks 14–17)

### Sprint 7 — Offline PWA vault (28 Dec – 10 Jan)

**Delivers:** B-07

**Tasks**
- [ ] Web App Manifest, icons, install prompt; **service worker** (Workbox): cache-first for the app shell and engine, stale-while-revalidate for status.
- [ ] IndexedDB vault: last plan, itinerary, platform/coach, helpline numbers; *Offline Vault Active* banner and **Save itinerary offline** button.
- [ ] Offline behaviour: the engine recomputes with cached inputs and shows data age.
- [ ] Storage hygiene: delete trip data (including PNR) after the journey or on request.
- [ ] Test in airplane mode on Android and iOS; test a poor-network profile.

**Exit test:** with the network off, the last plan still loads and recalculates statuses from cached inputs, each labelled with its age.

**Effort:** ~30–40 hours.

### Sprint 8 — Aggregation pilot, predictive groundwork and hardening (11 – 24 Jan)

**Delivers:** B-08 (conditional), foundations for B-09

**Tasks**
- [ ] **Aggregator:** only integrate providers for which partner or API access is **confirmed in writing**; keep everything else as labelled estimates. If no access exists, close B-08 as "not feasible now" and document.
- [ ] **Predictive groundwork:** define anonymous outcome events (predicted vs actual duration) so B-09 has data; no PII.
- [ ] **Hardening:** load test to the Tier 2 targets in the Cost Plan; review cache TTLs; add spend alerts on every paid API; write runbooks (§11.3).
- [ ] Security review: secrets, CSP, dependency audit, rate limits.
- [ ] Retrospective and re-plan (decide what goes into V3).

**Exit test:** load test passes at 10× current peak; spend alerts fire in a test; runbooks rehearsed once.

**Effort:** ~30–40 hours.

---

## 8. Parallel workstreams

### 8.1 Train-data provider scorecard (start in Sprint 0, decide in Sprint 3)

| Criterion | Weight | What to check |
|---|---:|---|
| Coverage of SC → NDLS trains including 12723 | 25% | Returns arrival/departure at SC, delay, platform |
| Freshness and accuracy | 25% | Average error vs the official railway app over 14 days |
| Terms of use and commercial licence | 20% | Written permission for a public product |
| Price at 1k / 10k / 100k MAU | 15% | Quote in writing |
| Reliability and support | 10% | Uptime history, response time |
| Data fields available | 5% | Platform, coach position, PNR support |

Keep the adapter interface so a provider can be replaced in a day.

### 8.2 Compliance and trust
- Sprint 2: privacy notice, terms, advisory disclaimer, consent screens.
- Sprint 3: written terms from the chosen data provider.
- Sprint 4: web-push consent; data-retention rule (delete after journey).
- Before any SMS/WhatsApp feature: DLT registration and WhatsApp Business verification (only if B-13 is approved).

### 8.3 Cost control
- Google Cloud **budget alerts and API quotas** on day one of using the key.
- Monthly review of the Cost Planning Document against the actual bill.
- Cache-hit-rate dashboard; alert if hit rate drops below 50%.

### 8.4 Working with AI tools (v0.dev, Replit, Claude)
- Ask for the **tests first**, then the function, then the UI wiring.
- Keep the engine free of UI and network code so an AI can regenerate the UI without touching rules.
- Paste real error messages and the relevant file, not descriptions.
- Review every generated dependency and every place a secret could leak.
- Re-run the full test suite after every generated change.

---

## 9. Environments, delivery pipeline and feature flags

| Environment | Purpose | Deployed from |
|---|---|---|
| Local | Development and unit tests | your machine |
| Preview | One per pull request, shared for review | Vercel preview |
| Production | Live users | `main` branch |

**Branching:** short-lived feature branches → pull request → CI must pass → merge to `main` → auto-deploy. Tag each milestone (`v1.0.0`, `v2.0.0`, …).

**Feature flags (environment variables):** `FLAG_LIVE_TRAIN`, `FLAG_GATES`, `FLAG_PUSH`, `FLAG_ARRIVAL`, `FLAG_CATERING`, `FLAG_PWA`, `FLAG_AGGREGATOR`. Unfinished features ship dark and are switched on per environment.

---

## 10. Test strategy and quality gates

| Level | What | Tooling (suggested) | Runs |
|---|---|---|---|
| Unit | Engine vectors (buffer, luggage, status, badges, delay, gates, links) | Vitest / Jest | Every commit |
| Contract | Provider adapters against recorded responses; schema validation | Vitest + fixtures | Every commit |
| Integration | Server routes, cache and fallback behaviour | Vitest / pytest | Every pull request |
| End-to-end | Complete journeys on mobile and desktop viewports | Playwright | Every pull request |
| Accessibility | Automated checks + manual keyboard/screen-reader pass | axe, manual | Every milestone |
| Performance | Lighthouse budgets; API load test | Lighthouse CI, k6 | Every milestone |
| Link checks | Nightly check of web deep links (app schemes tested manually) | Scheduled job | Nightly |
| Resilience | Provider down, slow, wrong data, stale data | Fault-injection in tests | Each sprint touching live data |
| **Field tests** | Real trips from Ghatkesar | You and volunteers | Every milestone |

**Feature acceptance test matrix**

| Feature | Key test |
|---|---|
| V1-02 | Toggle hides/shows IRCTC and Flights cards; no page reload |
| V1-03 | Flights URL contains the chosen date; links open in a new tab safely |
| V1-05 | Bad PNR shows a message but never blocks *Plan last mile* |
| V1-08 | Trolley or heavy bags disqualify Rapido Bike instantly; backpack + solo re-enables |
| V1-09/10 | All Appendix B vectors and boundaries pass |
| V1-11 | No disqualified option has a badge; fares show *estimate* |
| V1-12 | Desktop Rapido never yields a dead link |
| V1-13 | Routing failure → *"Using typical travel time"* |
| B-01 | 45-minute simulated delay moves LeaveBy by 45 minutes; stale data never extends it |
| B-02 | Platform 1 → main entrance; platform 8 → Chilkalguda; unmapped → confirm flag |
| B-04 | DigiYatra toggle shifts LeaveBy by 45 minutes |
| B-05 | Card appears at live-ETA minus 60 minutes |
| B-06 | Reminder at T−90 minutes, delay-adjusted |
| B-07 | Airplane mode: plan loads and recalculates; data age shown |

**Definition of Done (every feature):** acceptance criteria met · unit tests written and passing · no console errors · accessible · works on mobile and desktop · config values not hard-coded · error and fallback states designed · analytics event added (no PII) · documentation updated.

---

## 11. Launch and operations

### 11.1 Launch stages
1. **Alpha:** you and 2–3 people on real trips (end of Sprint 2).
2. **Soft launch:** 10–50 users from personal networks; feedback form in the app.
3. **Public launch:** after M2 (live train data proven for at least 2 weeks).

### 11.2 Monitoring
Uptime check on `/v1/health`; error rate; provider success rate; cache hit rate; Google Routes daily spend; push-delivery rate; p95 API latency.

### 11.3 Runbooks (write in Sprint 8, draft earlier)
| Event | First response |
|---|---|
| Train provider down | Automatic fallback to timetable with a banner; switch provider through configuration |
| Google Routes cost spike | Lower the quota, lengthen the cache TTL, fall back to lookup table |
| Wrong data reported by a user | Log the report, capture the provider payload, correct the config, message affected users if needed |
| Bad release | Roll back to the previous Vercel deployment; flip the feature flag off |
| Suspected key leak | Rotate the key, redeploy, review logs |

### 11.4 Feedback loop
In-app "Report a wrong estimate" button capturing predicted vs actual (no PII). Review weekly; adjust `rules.json` values (pickup waits, station allowance) from real outcomes.

---

## 12. Implementation risks

| ID | Risk | Mitigation | Owner / when |
|---|---|---|---|
| IR1 | Train-data provider unreliable or unlicensed | Scorecard, 14-day trial, adapter, written terms | You / Sprint 3 |
| IR2 | Prototype differs from the feature list | Sprint 0 audit and rebuild of gaps | You / Sprint 0 |
| IR3 | Scope creep | Only catalogue IDs enter sprints; backlog for the rest | You / continuous |
| IR4 | AI-generated code quality and hidden secrets | Tests first, code review, secret scanning in CI | You / continuous |
| IR5 | Festival-season load or provider throttling | Cache per train, load test, quotas | Sprint 4, 8 |
| IR6 | Platform/gate map wrong | Field verification and manual override | Sprint 0, 4 |
| IR7 | Deep links break after an app update | Central link builder, manual smoke test per release | Each release |
| IR8 | iOS web-push limitations | Installed-app guidance and in-app fallbacks | Sprint 4, 7 |
| IR9 | Costs exceed expectations | Budget alerts, caching, quarterly cost review | Sprint 2 onward |
| IR10 | Privacy issue with PNR/location | Device-only storage, consent, deletion, no PII in logs | Sprint 2 onward |
| IR11 | Underestimated effort | Buffer week; re-plan at each retrospective | Each sprint |

---

## 13. Decisions needed and effort summary

### 13.1 Decisions (from the Project Development Document)

| ID | Decision | Needed by |
|---|---|---|
| O-01 | Backend location (engine in app + thin data API recommended) | Sprint 0 |
| O-02 | Train-data provider | Sprint 3 |
| O-03 | Include WhatsApp/SMS alerts? (recommended: not yet) | Sprint 3 |
| O-04 | Monetisation (affects Vercel plan, weather licence, legal) | Sprint 2 |
| O-05 | More origins after V1 | After M2 |
| O-06 | Platform → gate map | Sprint 0 field work |
| O-07 | Accept proposals P-02…P-05 | Sprint 0 |

### 13.2 Effort summary

| Milestone | Sprints | Effort (hours) |
|---|---|---:|
| Foundation | S0 | 15–20 |
| M1 — V1 launch | S1–S2 | 65–85 |
| M2 — Real-time | S3–S4 | 65–85 |
| M3 — Long-haul | S5–S6 | 50–70 |
| M4 — Resilience | S7–S8 | 60–80 |
| **Total** | | **255–340** |

At 15–20 hours a week this is roughly 14–20 weeks, consistent with the 17-week plan plus buffer.

---

## 14. Appendices

### Appendix A — V1 audit checklist (fill in during Sprint 0)

| ID | Feature | Present in prototype? (present / partial / missing / placeholder) | Notes |
|---|---|---|---|
| V1-01 | Journey intake | | |
| V1-02 | Need-to-Book / Already-Booked toggle | | |
| V1-03 | IRCTC and Google Flights hand-off | | |
| V1-04 | Door-to-door comparison | | |
| V1-05 | Confirmed-ticket dashboard | | |
| V1-06 | Trunk train card (Demo) | | |
| V1-07 | Luggage and passenger selector | | |
| V1-08 | Luggage rule engine | | |
| V1-09 | Multimodal feasibility engine | | |
| V1-10 | Dynamic buffer with breakdown | | |
| V1-11 | Multi-provider comparison and badges | | |
| V1-12 | Cross-platform booking handler | | |
| V1-13 | Route-time service | | |
| V1-14 | Responsive UI, light/dark | | |
| V1-15 | Trust layer | | |
| V1-16 | Monitoring and analytics | | |
| V1-17 | Config files | | |

### Appendix B — Suggested repository layout

```
bestvay/
├─ app/                      # Next.js routes and pages
│  └─ api/route, api/weather # V1 server routes
├─ components/               # UI components
├─ lib/
│  └─ engine/                # buffer, luggageRules, feasibility, badges, delay, gates, links, airport, arrival, catering
├─ config/                   # rules.json, stations.json, trains.json, providers.json
├─ tests/                    # unit, contract, e2e
├─ services/
│  └─ api/                   # FastAPI service (from Sprint 3): adapters, poller, push
├─ docs/                     # the four documents + DECISIONS.md
└─ .github/workflows/        # CI
```

### Appendix C — Environment variables

| Variable | Used by | Notes |
|---|---|---|
| `GOOGLE_ROUTES_API_KEY` | Server | Restricted by API and quota; never in client code |
| `WEATHER_API_KEY` | Server | Needed for the commercial weather plan |
| `TRAIN_PROVIDER_A_KEY`, `TRAIN_PROVIDER_B_KEY` | FastAPI | From Sprint 3 |
| `REDIS_URL`, `DATABASE_URL` | FastAPI | From Sprint 3 |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Push | From Sprint 4 |
| `SENTRY_DSN` | App and API | Errors without PII |
| `FLAG_*` | App | Feature flags (Section 9) |

### Appendix D — Release checklist

- [ ] All tests green in CI; Lighthouse budgets met.
- [ ] Config values reviewed (buffers, gates, providers).
- [ ] Deep links smoke-tested on Android, iOS and desktop.
- [ ] Spend alerts and quotas confirmed on every paid API.
- [ ] Privacy notice and terms current; consent screens reviewed.
- [ ] Rollback plan and previous deployment identified.
- [ ] Release notes written; documents updated; milestone tag created.
