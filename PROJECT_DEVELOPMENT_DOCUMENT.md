# Project Development Document (PDD)
## Smart Trip Planner — "BestVay"

| | |
|---|---|
| **Document version** | 1.0 |
| **Date** | 24 September 2026 |
| **Status** | Consolidated baseline — ready for owner review |
| **Product owner** | Project owner (BestVay) |
| **Live prototype** | `bestvay.vercel.app` (frontend on Vercel; backend prototype on Replit) |
| **Companion documents** | `ARCHITECTURE_AND_FEATURE_REPORT.md` · `IMPLEMENTATION_PLAN.md` · `COST_PLANNING_DOCUMENT.md` |

> **How to read this document.** It consolidates everything discussed and approved so far. Every item carries a status: **Approved** (you explicitly chose or confirmed it), **Proposed** (my recommendation, needs your confirmation), **Not selected** (suggested but you did not choose it), or **Open** (a decision is still pending). Section 6 lists the corrections I made while consolidating, so please read it first if you are short on time.

---

## Table of Contents

1. Executive summary
2. Problem statement
3. Vision, goals and non-goals
4. Scope and trip topology
5. Users, personas and journeys
6. Consolidation notes: corrections and discrepancies resolved
7. Project history and decision log
8. Current state of the project
9. Product principles
10. Constraints, assumptions and dependencies
11. Legal, compliance and trust
12. Risks
13. Success metrics
14. Open decisions and items to verify
15. Glossary

---

## 1. Executive summary

**BestVay** is a travel-anxiety-reduction tool for multi-leg journeys in India. It joins two journeys that normal apps treat as unrelated:

- **Leg 1 (suburban feeder):** home in **Ghatkesar** → **Secunderabad Junction (SC)** railway station (or Rajiv Gandhi International Airport for flyers), roughly 20–25 km by road.
- **Leg 2 (intercity trunk):** **Secunderabad → New Delhi (NDLS)** by train (about 1,680 km, roughly 22–26 hours depending on the train), or Hyderabad → Delhi by flight.

The app's core promise: *"Tell us where you're going and when. We tell you exactly when to leave home, which ride will actually work with your luggage, and what to do if something slips."*

BestVay does **not** sell tickets or process payments. For unbooked travellers it hands off to official/recommended booking sites with pre-filled searches. For travellers who already hold a ticket, it skips booking and becomes an active journey companion.

**Status in one line:** a UI prototype exists on Vercel and a Python logic prototype on Replit; the two are not yet connected, and the prototype could not be inspected directly, so build status of individual features is unverified (see Section 8).

---

## 2. Problem statement

| # | Pain point | Why it matters |
|---|---|---|
| P1 | **Missed-connection anxiety.** A delayed or failed feeder ride can cost a non-refundable long-distance ticket. | High financial and emotional cost. |
| P2 | **Mental-math fatigue.** Travellers subtract ride time, cab wait, station walk and safety margin at 4:30 AM. | They arrive too early or race the clock. |
| P3 | **Luggage–vehicle mismatch.** Booking a bike taxi with a trolley bag leads to cancellations and lost minutes. | Avoidable, and predictable from one input. |
| P4 | **Station asymmetry.** Secunderabad has two entrance sides separated by tracks and foot overbridges; New Delhi has a chaotic Paharganj side and an organised Ajmeri Gate side. | 15–20 minutes of luggage hauling; wrong-exit gridlock. |
| P5 | **Broken cross-device booking.** Some ride apps are mobile-only, so a desktop user hits a dead link. | Frustration at the moment of action. |
| P6 | **Short boarding window.** Telangana Express (12723) halts at Secunderabad for only **5 minutes** (arrives 06:20, departs 06:25 per published timetables). | There is almost no slack once the train arrives. |
| P7 | **Long-journey uncertainty.** Delays, food-ordering cut-offs and arrival confusion on a 25-hour trip. | Stress that continues after boarding. |

---

## 3. Vision, goals and non-goals

### 3.1 Vision
The calm, single-screen answer to *"Will I make it, and what do I do next?"* for every leg of a journey.

### 3.2 Goals
1. Give travellers a single **"Leave home by HH:MM"** answer that reflects luggage, weather, traffic, station walking time and train delay.
2. Rank ride options by feasibility (FEASIBLE / WARNING / DISQUALIFIED) with plain-language reasons.
3. Hand off to booking (train, flight, cab) in one tap, adapted to desktop or mobile.
4. Keep working when signal is poor (offline-first, later phase).
5. Stay lightweight and legally simple: no payments, no ticketing.

### 3.3 Non-goals (for now)
- Selling or reselling tickets, handling payments, refunds or cancellations.
- Replacing IRCTC, ride apps or navigation apps.
- Guaranteeing that a traveller will make a connection. The app is **advisory**.
- Routes other than Ghatkesar → Secunderabad → New Delhi (generalisation is a later idea).

---

## 4. Scope and trip topology

```
 TRIP TOPOLOGY

 [ LEG 1: SUBURBAN FEEDER ]                        [ LEG 2: INTERCITY TRUNK ]
 Ghatkesar ───────────► Secunderabad Jn (SC)       Secunderabad (SC) ───────► New Delhi (NDLS)
 (home / origin)         (boarding hub)             (boarding station)         (destination)
       │                       │  \
       │                       │   └──► (alt) Rajiv Gandhi Intl Airport (RGIA) ──► Delhi (DEL)   [flight branch]
       │                                            ▲
       └────────◄── BACKWARD DELAY SYNC ────────────┘
            (a delayed train shifts the "Leave home by" time)
```

| | Leg 1 — Suburban feeder | Leg 2 — Intercity trunk |
|---|---|---|
| **Route** | Ghatkesar → Secunderabad Jn (≈20–25 km via NH 163 / Uppal); alt: → RGIA (≈48 km via ORR) | Secunderabad → New Delhi; alt: Hyderabad → Delhi by air |
| **Domain** | Hyper-local transit, live traffic, vehicle/luggage suitability, station gate routing | Booking hand-off, live train status, onboard catering, destination arrival |
| **Goal** | Doorstep to the right platform at the right minute, without panic | Long-haul logistics and calm arrival in Delhi |

---

## 5. Users, personas and journeys

### 5.1 Personas (Approved)
1. **The time-critical solo traveller** — backpack only, values speed; comfortable with bike taxis or MMTS if the buffer allows.
2. **The heavy-luggage family or group** — several trolley bags, possibly senior citizens; needs four-wheeler cabs; vulnerable to footbridge bottlenecks.
3. **The intercity business traveller** — flexible between a premium train and a flight; cares about DigiYatra, desktop booking and door-to-door time.

### 5.2 Core journeys

**J1 — Planning a trip ("Need to Book")**
1. Enter destination (default *New Delhi*) and travel date.
2. Choose **Need to Book**.
3. See the door-to-door comparison (train vs flight).
4. Tap **Book via IRCTC** (pre-filled with `SC` → `NDLS`) or **Search Flights** (Google Flights, `HYD` → `DEL`, chosen date).

**J2 — Already ticketed ("Already Booked")**
1. Enter date and, optionally, train number / PNR / flight code.
2. Booking links disappear; a **Ticket Confirmed / Active Trip** card appears.
3. Tap **Plan Last-Mile Transit from Ghatkesar**.
4. Set luggage and passenger profile; see ranked ride options with buffers; book through a deep link.

> *Clarification you gave, recorded here:* "ignoring" a booked ticket means **skipping the booking search step**, not leaving the traveller alone. The app flips into an active journey state.

**J3 — Travel day (later phases)**
Countdown banner → live train delay adjusts the countdown → correct station gate → onboard meal reminders → arrival companion pointing to the right New Delhi exit.

### 5.3 Trip lifecycle states
`DRAFT → PLANNING (need to book) | BOOKED → PRE_DEPARTURE → LEAVE_WINDOW → IN_TRANSIT_LEG1 → AT_STATION → ONBOARD → APPROACHING_DESTINATION → ARRIVED → CLOSED`

---

## 6. Consolidation notes: corrections and discrepancies resolved

While merging the earlier drafts I found places where they disagreed with each other or with published data. This is how each was resolved. **Please confirm or overrule.**

| # | Issue in earlier drafts | Resolution used in these documents |
|---|---|---|
| C1 | Sample data showed Train 12723 "departing Secunderabad 06:00". Published timetables show the train **starts at Hyderabad Deccan (HYB) at 06:00**, reaches **Secunderabad at 06:20, departs 06:25, 5-minute halt**. | Use SC arrival **06:20** / departure **06:25**. Delay is tracked **at SC**, not at the origin. |
| C2 | With a 5-minute halt, treating *departure* as the deadline is risky. | **Proposed:** for trains with a halt under 10 minutes, use **arrival at the boarding station** as the reference time in the buffer maths. |
| C3 | Drafts said Telangana Express uses "Platform 1" in one place and "Platform 10" in another. Public live-status pages sampled for 12723 show **PF 1** at SC, but platforms change day to day. | Gate choice is **data-driven from the live platform**, with a configurable platform→gate map. Coordinates in earlier drafts are **unverified** and must be checked on site. |
| C4 | Buffer example showed a **55-minute** target, but the formula (30 + 15 + 15 + 10) gives up to **70**. | 55 is one scenario (rain, off-peak, station allowance). The **formula is canonical**; the UI shows the component breakdown. |
| C5 | Train delay threshold was **30 min** in one draft and **> 60 min** in another. | **≥ 30 min** shifts the "Leave home by" countdown; **> 60 min** additionally triggers downstream prompts (hotel, onward cab). |
| C6 | UI prompt said "Hotel Check-In Notified" as if the app contacts hotels. No hotel integration was ever specified. | Reworded to a **suggestion with a pre-written message** the traveller can send. Automated hotel contact is not in scope. |
| C7 | Journey time quoted as "22–24 h". Telangana Express is about **25 h 40 min** on published schedules. | Quote "≈22–26 h depending on the train". |
| C8 | Catering halts were inconsistent (Balharshah "dinner 9:30 PM" vs "lunch"). Timetable: Balharshah ≈ 11:55, Nagpur ≈ 15:20, Bhopal ≈ 21:45, Jhansi ≈ 01:16. | Use the timetable. **Agra Cantt time in the earlier draft is unverified**; pull from live data. |
| C9 | The **winter-fog predictor** and **WhatsApp/SMS alerts** were slotted into the v2 roadmap in the earlier draft, but you did not choose them. | Moved to **"Not selected / candidate backlog"**. |
| C10 | Earlier cost plan assumed **₹83 per US$**, a Google Maps **US$200 free credit**, and about **500 free train-API calls**. In 2026 the rate is about **₹95**; Google replaced the pooled credit with **per-SKU free caps** in March 2025; and free train-API tiers are very small. | Cost plan rebuilt with current figures. |
| C11 | "Live fares from Rapido, Ola, Namma Yatri" was listed as a plain feature. I found **no public, self-serve partner APIs** confirming this for those providers. | V1 shows **estimated** fares/ETAs with deep-link booking; live aggregation is **conditional** on partner access. |
| C12 | Fares and durations such as "flight ₹4,500–7,000, train ₹1,600–3,200, ≈5.5 h door-to-door by air" are illustrative. | Labelled **indicative**; must come from live data before launch claims. |
| C13 | DigiYatra numbers did not add up: one draft said the buffer drops by **35 min**, another used **120 → 75 min** (a 45-minute drop), and the door-to-door total was quoted as "3h15m → 4h15m" although 75 + 120 = 195 min (3h15m) and 75 + 75 = 150 min (2h30m). | Use **120 min (standard) / 75 min (DigiYatra)** and compute totals from the formula. |
| C14 | Drafts said the IRCTC search and e-Catering pages would be "pre-filled". I found **no documented URL parameters** for either. | Show `SC` / `NDLS` chips and a **copy PNR** button; treat true pre-fill as unsupported until tested. |
| C15 | Drafts assumed **Rapido has no web booking**. Some evidence suggests a mobile web app may exist. A disqualified bike taxi was also given a "CHEAPEST" badge in a sample. | Rapido web support is **[VERIFY]**; disqualified options **never carry badges**. |

---

## 7. Project history and decision log

### 7.1 How the project evolved

| Stage | What happened | Outcome |
|---|---|---|
| 1 | Initial idea reviewed; ten improvement suggestions produced. | You chose suggestions **1–5**. |
| 2 | Product definition, feature list and a basic implementation plan drafted. | Baseline documents created. |
| 3 | Copy-paste prompts issued for **v0.dev / Vercel** (frontend) and **Replit** (Python backend), plus a JSON data contract. | You built on Vercel and Replit; nothing connected yet. |
| 4 | JSON explained; two wiring options offered (logic inside Vercel, or Replit FastAPI). | **No choice recorded** (see O-01). |
| 5 | An attempt to inspect `bestvay.vercel.app` was not possible; you were asked to share code or describe the screen. | Prototype contents **unverified**. |
| 6 | Phase 1 paused; **Phase 2 (Leg 2)** started: intake, date, Need-to-Book / Already-Booked. | Flow refined after your clarification (Section 5.2). |
| 7 | v0 prompt for the Leg 2 intake produced; you said "proceed". | Approved. |
| 8 | Six further Phase 2 ideas proposed; you picked 1, 2, 3, 4 and 6 as the commonly faced problems. | Approved (see 7.2). |
| 9 | Features segregated by leg; two-leg spec written. | Approved structure. |
| 10 | Full documentation set and three-tier cost plan requested (this set). | This document. |

### 7.2 Decision log

**Approved**

| ID | Decision | Notes |
|---|---|---|
| A-01 | Two-leg product: Ghatkesar → Secunderabad → New Delhi | Core topology |
| A-02 | Top-10 suggestions **#1–5** selected | See table below |
| A-03 | Tooling: Vercel (frontend via v0), Replit (Python), GitHub | App name BestVay |
| A-04 | Leg 2 intake: destination + date; **Need to Book / Already Booked** toggle | "Ignore" = skip booking step |
| A-05 | Need to Book: **train → official IRCTC**; **flight → recommended booking site** (Google Flights deep link) | No payments handled |
| A-06 | Already Booked: optional train number / PNR / flight code | Suppresses purchase links |
| A-07 | Phase 2 extras: **station gate optimiser, DigiYatra switch, Leave-Home-Now countdown, New Delhi arrival companion, in-transit meal tracker** | Your picks 1, 2, 3, 4, 6 |
| A-08 | Feature list divided by leg | Leg 1 / Leg 2 |
| A-09 | Deliverables in Markdown; V1 vs later split; costs for three user bands | This document set |

**The five selected suggestions (A-02)**

| # | Suggestion | Summary |
|---|---|---|
| 1 | Cascading train-delay sync | Live status for the long-distance train; a delay shifts the leave-home time and downstream prompts |
| 2 | Predictive / dynamic buffer | Buffer = base + weather + peak traffic + station allowance |
| 3 | Multi-cab meta-aggregator | Compare Rapido / Uber / Ola / Namma Yatri / MMTS / bus |
| 4 | Luggage and passenger constraints | Filters that disqualify unsuitable vehicles |
| 5 | Offline-first PWA vault | Itinerary and station info cached for poor signal |

**Not selected (kept as candidate backlog)**

| Item | Source |
|---|---|
| Winter fog and disruption predictor | Your Phase 2 extras list, item 5 |
| Rescue / panic protocol | Top-10, #6 |
| Station micro-navigation / indoor maps | Top-10, #7 |
| Automated WhatsApp / SMS alerts | Top-10, #8 |
| Expense reconciliation (PDF/CSV) | Top-10, #9 |
| Voice guidance / hands-free status | Top-10, #10 |

**Proposed by me (need your confirmation)**

| ID | Proposal | Why |
|---|---|---|
| P-01 | **Engine on the client, backend supplies data.** Decision logic (buffers, luggage rules) runs in TypeScript in the app; a thin backend supplies live traffic, train status and weather. | The offline vault needs the logic to run without network; avoids two copies of the rules; hides API keys. |
| P-02 | V1 uses **static timetable + simulated/manual delay**, clearly labelled *Demo*; live sync arrives in V2. | Real data has no official public API (see 10.2). |
| P-03 | Reference time = **arrival at SC** for short-halt trains (C2). | 5-minute halt. |
| P-04 | Seniors / group profile **penalises crowded public transit** (downgrades to WARNING, adds a walking allowance). | Follows suggestion #4 intent; numbers are mine. |
| P-05 | Hysteresis on delay updates: only move "Leave by" later after fresh, high-confidence data; pull earlier only after two consecutive improving readings. | Prevents dangerous flip-flopping. |

---

## 8. Current state of the project

| Area | State | Confidence |
|---|---|---|
| Frontend | Deployed at `bestvay.vercel.app`; prompts covering luggage filters, train tracker card, buffer breakdown, provider comparison, offline banner, Leg 2 intake and toggle were issued. | **Unverified** — the site and code have not been reviewed. |
| Backend | Python logic prompt issued for Replit (luggage rules, dynamic buffer, simulated train tracker, aggregator schema, JSON output). | **Unverified** |
| Integration | Frontend and backend **not connected**; the frontend shows placeholder data. | Reported by you |
| Live data | None wired (traffic, train status, weather, fares). | — |
| Repository | GitHub linked to Vercel; documentation not yet committed. | Reported by you |

**Recommended first action:** export the v0 code to GitHub and run an audit against the V1 feature list (see Implementation Plan, Sprint 0).

---

## 9. Product principles

1. **Fail-safe buffering** — show realistic safety margins, never theoretical best-case times.
2. **Advisory, not authoritative** — the traveller always sees the reasoning and the data's age.
3. **Device-aware actions** — desktop gets web links or an explanatory modal; mobile gets app deep links.
4. **Cascading synchronisation** — a change in the trunk leg updates the feeder leg automatically.
5. **Graceful degradation** — when a data source fails, say so and fall back to timetable/estimate values; never show stale data as live.
6. **Minimal data** — collect only what is needed; treat PNR and location as sensitive.
7. **One screen, one answer** — the primary output is a single "Leave home by" time.

---

## 10. Constraints, assumptions and dependencies

### 10.1 Assumptions
- V1 covers one origin (Ghatkesar) and one corridor (SC ↔ NDLS; HYD ↔ DEL).
- Users have a smartphone; many will be on patchy networks at stations.
- English first; Telugu/Hindi are candidate later additions.
- Working assumptions for durations and pickup waits (bike 5, cab 10, MMTS 15 minutes; base buffer 30 minutes) come from the approved spec and should be calibrated against real trips.

### 10.2 Dependencies and known constraints
| Dependency | Constraint |
|---|---|
| **Train status / PNR data** | No official public real-time API was found; options are third-party providers whose terms and reliability vary. Free tiers are tiny. |
| **Ride providers** | Uber supports deep links; Rapido, Ola and Namma Yatri partner APIs for live fares were **not confirmed**. Rapido's `rapido://` scheme comes from the earlier draft and is **unverified**. |
| **IRCTC / e-Catering** | Handled by deep links only; no scraping. |
| **Weather** | Open-Meteo is free for non-commercial use; commercial use needs a paid licence. |
| **Vercel** | Hobby plan is non-commercial; Pro is required once the product earns revenue. |
| **MMTS / bus data** | First-service times and frequency at Ghatkesar need validating before recommending them for pre-dawn trains. |

---

## 11. Legal, compliance and trust

- **No payments, no ticketing.** All bookings occur on the provider's own site or app.
- **Disclaimer.** Recommendations are advisory; the traveller remains responsible for timing.
- **Privacy (India).** Handle personal data in line with the **Digital Personal Data Protection Act, 2023** and its Rules; check the current phased effective dates when finalising. Obtain clear consent for location and notifications; keep PNR on the device by default, delete after the journey.
- **Third-party terms.** Review IRCTC, railway-data provider and ride-app terms before using any data feed or brand marks. Use provider names as text only unless permission is granted.
- **Notifications.** SMS in India requires DLT registration; WhatsApp Business requires business verification and opt-in.
- **Accessibility.** Target WCAG 2.1 AA (this is a stressed, hurried audience).

---

## 12. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Train data source unreliable or terms forbid use | High | High | Multiple providers behind an adapter; cache; labelled fallback; consider a commercial data agreement early |
| R2 | Wrong advice causes a missed train | Medium | High | Conservative buffers, visible data age, disclaimer, "verify with railway" prompts |
| R3 | Ride-provider deep links change or break | Medium | Medium | Link builder in one file; automated link smoke tests; fallback to app-store or web |
| R4 | Live fare aggregation not possible | High | Medium | Ship estimates with clear labelling; pursue partner access separately |
| R5 | Google Routes costs rise faster than users | Medium | Medium | Aggressive caching, call only near departure, quotas and alerts (see Cost Plan) |
| R6 | Vercel Hobby used for a commercial product | Medium | Medium | Move to Pro at first revenue |
| R7 | Platform/gate mapping is wrong | Medium | Medium | Field-verify at SC; config file; allow user override |
| R8 | Single-person bandwidth | High | Medium | Strict V1 scope; sprint plan with buffers |
| R9 | PNR/location privacy incident | Low | High | Local-first storage, minimal retention, no PII in logs |
| R10 | iOS PWA limitations (push needs an installed web app) | Medium | Low | Detect and guide installation; in-app alerts as fallback |

---

## 13. Success metrics (proposed)

| Area | Metric | Target |
|---|---|---|
| Usability | Time from opening the app to a "Leave home by" answer | < 60 seconds |
| Trust | Share of sessions where a feasible option is shown with a reason | > 95% |
| Engagement | Booking hand-off click-through (IRCTC / flights / cab) | Track, then set baseline |
| Accuracy | Train-delay value within ±5 min of the official status | > 90% of checks |
| Reliability | Availability of core planner | ≥ 99.5% (V1–V2) |
| Performance | Largest Contentful Paint on 4G | < 2.5 s |
| Outcome | Self-reported missed connections among active users | Trend down; report monthly |

---

## 14. Open decisions and items to verify

### Decisions for you
| ID | Question | My recommendation |
|---|---|---|
| O-01 | Where should the engine and backend live? | Engine in the app (TypeScript) + thin data API; use Next.js server routes in V1 and a FastAPI service in V2 (P-01) |
| O-02 | Which train-data provider? | Trial two providers behind an adapter; get a written quote for commercial use |
| O-03 | Should automated WhatsApp/SMS alerts be in scope? | Not yet. Start with in-app and web-push alerts |
| O-04 | Will the product be monetised? | Decide early: it changes Vercel plan, weather licence and legal needs |
| O-05 | Support origins other than Ghatkesar? | After V1; needs geocoding and cost review |
| O-06 | Is the rail-platform → gate map correct for platforms 5–6? | Field check |
| O-07 | Adopt P-02 through P-05 (Section 7.2)? | Yes |

### To verify before launch
- Live-status platform and time values for 12723 and other SC → NDLS trains.
- Station gate coordinates for Secunderabad and New Delhi.
- Rapido and Ola deep-link formats; Uber deep-link behaviour on Android and iOS.
- MMTS first-service time and frequency from Ghatkesar.
- IRCTC e-Catering order cut-off rules.
- Cost-plan estimates flagged as *ESTIMATE* (obtain quotes).

---

## 15. Glossary

| Term | Meaning |
|---|---|
| **BestVay** | Working name of the product |
| **SC / NDLS / HYB** | Secunderabad Junction / New Delhi / Hyderabad Deccan station codes |
| **RGIA / DEL** | Rajiv Gandhi International Airport, Hyderabad / Delhi airport |
| **MMTS** | Multi-Modal Transport System (Hyderabad suburban trains) |
| **TSRTC** | Telangana State Road Transport Corporation (city buses) |
| **PNR** | 10-digit Passenger Name Record for a rail booking |
| **DigiYatra** | Facial-recognition airport entry scheme |
| **PWA** | Progressive Web App — a website that installs and works offline |
| **MAU** | Monthly active users |
| **Buffer** | Spare minutes between arriving at the station and the train's reference time |
| **Deep link** | A URL that opens a specific screen in another app or site |
