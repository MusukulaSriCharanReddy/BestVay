# Architecture and Feature Report
## Smart Trip Planner — "BestVay"

| | |
|---|---|
| **Version** | 1.0 |
| **Date** | 24 September 2026 |
| **Audience** | Product owner, developers, and any future collaborator |
| **Companions** | `PROJECT_DEVELOPMENT_DOCUMENT.md` (the "why", decisions, corrections C1–C15) · `IMPLEMENTATION_PLAN.md` (the "when") · `COST_PLANNING_DOCUMENT.md` (the "how much") |

> **Reading guide.** Parts 1–3 describe the architecture. Part 4 holds the algorithms and data contracts. **Part 5 is the feature catalogue, split into "Version 1" and "Later".** Part 6 maps features to components. References like *C4* point to the correction table in the Project Development Document. Items marked **[VERIFY]** are assumptions carried over from earlier drafts that I could not confirm.

---

## Contents

1. Architecture overview
2. Technology stack
3. Components, data and integrations
4. Algorithms, rules and data contracts
5. **Feature catalogue: Version 1 vs Later**
6. Traceability and leg segregation
7. Non-functional requirements, security and privacy
8. Appendices (contract, test vectors, configuration, screens)

---

# Part 1 — Architecture overview

## 1.1 Principles

| # | Principle | Consequence |
|---|---|---|
| 1 | **Decisions on the device, data from the server.** All rules (buffers, luggage, statuses) run in the app; the backend only supplies facts (traffic time, train delay, weather). | Works offline (PWA); one copy of the rules; API keys stay on the server. *(Proposal P-01)* |
| 2 | **Configuration over code.** Buffer numbers, platform→gate map, pickup waits and provider links live in JSON config files. | Tuning after field tests needs no redeploy of logic. |
| 3 | **Every fact carries its age and source.** Live, cached, timetable, estimate and manual values are labelled. | No stale value is shown as live. |
| 4 | **Degrade, never dead-end.** Each external source has a fallback (cache → timetable → estimate → ask the user). | The planner always returns an answer. |
| 5 | **No payments, no credentials.** BestVay only redirects. | Small legal and security surface. |
| 6 | **Adapter pattern for every provider.** Train data, routing, weather and cab providers sit behind interfaces. | Providers can be swapped when terms, prices or reliability change. |

## 1.2 System context

```
                                ┌───────────────────────────────┐
                                │           TRAVELLER            │
                                │  phone (mobile web / PWA) or   │
                                │  laptop (desktop web)          │
                                └───────────────┬───────────────┘
                                                │ HTTPS
                                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                      BESTVAY WEB APP  (Next.js / React on Vercel)            │
│                                                                              │
│  UI layer         Intake · Need-to-Book · Already-Booked · Planner · Banners │
│  ENGINE (TypeScript, pure functions, runs offline)                           │
│    buffer · feasibility · luggage rules · badges · leave-by · gate resolver  │
│    · delay propagation · booking-link builder                                │
│  Local storage    IndexedDB (trips) · Service worker (offline vault, later)  │
└───────────────┬───────────────────────────────────────────┬──────────────────┘
                │ JSON over HTTPS (data only)               │ Deep links / redirects
                ▼                                           ▼
┌────────────────────────────────────┐        ┌──────────────────────────────────┐
│  DATA API (thin backend)           │        │  EXTERNAL BOOKING SURFACES       │
│  V1: Next.js server routes         │        │  IRCTC · Google Flights ·        │
│  V2+: FastAPI service + workers    │        │  Uber · Rapido · Ola · e-Catering │
│  cache (Redis) · pollers · push    │        │  · Delhi Metro ticketing         │
└───────┬────────────┬───────────┬───┘        └──────────────────────────────────┘
        ▼            ▼           ▼
 ┌────────────┐ ┌───────────┐ ┌───────────┐
 │ Routing    │ │ Train     │ │ Weather   │        Database (V2+): Postgres (Supabase)
 │ Google     │ │ status    │ │ Open-Meteo│        train snapshots · push subscriptions
 │ Routes /   │ │ provider  │ │           │
 │ OSRM       │ │ (adapter) │ │           │
 └────────────┘ └───────────┘ └───────────┘
```

## 1.3 Evolution across versions

| Layer | **V1** (launch) | **V2.x** | **V3+** |
|---|---|---|---|
| Frontend | Next.js/React on Vercel; responsive; light/dark | + PWA shell, web push, arrival/countdown banners | + optional native wrapper, localisation |
| Engine | TypeScript module with unit tests | + delay propagation, gate resolver, DigiYatra branch | + learned buffers from history |
| Backend | **Next.js server routes** (route time, weather) with a small cache | **FastAPI service** on Render/Railway: train poller, Redis cache, push sender | Container cluster, autoscaling (see Cost Plan Tier 3) |
| Data | None server-side (device only) | Postgres (Supabase) for train snapshots and push subscriptions | Read replicas, analytics store |
| Live sources | Route time (Google Routes), weather (Open-Meteo) | + train status provider | + partner ride APIs if approved |
| Alerts | In-app only | Web push | Optional WhatsApp/SMS (not yet approved) |

> **Decision O-01 (open):** the earlier plan had a Python "engine" on Replit emitting a full plan as JSON. That still works as a prototype, but I recommend keeping decisions in the app and using Python only for live-data workers. If you prefer the Python-engine route, the contract in Appendix A stays the same and only the *location* of the engine changes.

---

# Part 2 — Technology stack

| Concern | Choice | Notes |
|---|---|---|
| Frontend framework | **Next.js 14+ / React**, TypeScript | Generated with v0.dev, then owned in GitHub |
| Styling / icons | **Tailwind CSS**, **Lucide React** | Explicit green / amber / red status badges |
| State | React state + a small store (Zustand or context) | Engine is stateless |
| Engine | `/lib/engine` TypeScript module | Unit-tested with Vitest/Jest |
| Local storage | IndexedDB (via `idb`) + `localStorage` for preferences | PNR stored only with consent |
| PWA (V2.3) | Service worker (Workbox), Web App Manifest | iOS push requires an installed web app |
| Hosting | **Vercel** (frontend + V1 server routes) | Hobby is non-commercial; Pro at first revenue |
| Backend (V2+) | **FastAPI (Python 3.12)** + a scheduler/worker | Render or Railway; container-ready |
| Cache | Redis (managed) | 3-minute TTL for live route/traffic |
| Database (V2+) | Postgres on **Supabase** | Free tier pauses when idle; use Pro in production |
| Routing | **Google Routes API** for live traffic; **OSRM** (self-hosted) for static baselines at scale | See Cost Plan |
| Weather | **Open-Meteo** | Commercial licence needed for commercial use |
| Monitoring | Sentry (errors), uptime monitor | No PII in logs |
| CI/CD | GitHub → Vercel previews; GitHub Actions for tests | Secrets in Vercel/Render env |

---

# Part 3 — Components, data and integrations

## 3.1 Engine modules (all pure functions)

| Module | Responsibility |
|---|---|
| `buffer.ts` | Computes required buffer and its component breakdown |
| `luggageRules.ts` | Applies luggage/passenger/profile rules per mode |
| `feasibility.ts` | Available buffer, status, leave-by for each option |
| `badges.ts` | Assigns FASTEST / CHEAPEST / SAFEST / BEST VALUE / RISKY |
| `delay.ts` | Turns a train-status reading into a shifted reference time (with hysteresis) |
| `gates.ts` | Maps a platform to a station gate and drop-off coordinates |
| `links.ts` | Builds deep links per provider and device |
| `airport.ts` | DigiYatra vs standard terminal buffer (V2.1) |
| `arrival.ts` | New Delhi exit guidance and onward-connection prompts (V2.1) |
| `catering.ts` | Halt milestones and pre-order reminders (V2.2) |

## 3.2 Client data model (IndexedDB)

```ts
type Trip = {
  id: string;
  createdAt: string;                 // ISO 8601, +05:30
  origin: "GHATKESAR";
  destination: "NDLS" | "DEL";
  travelDate: string;                // YYYY-MM-DD
  bookingState: "NEED_TO_BOOK" | "ALREADY_BOOKED";
  trunk?: { mode: "TRAIN" | "FLIGHT"; number?: string; pnr?: string; /* pnr only with consent */ };
  profile: { luggage: "BACKPACK" | "ONE_TROLLEY" | "HEAVY_2PLUS"; passengers: "SOLO" | "GROUP"; senior: boolean };
  digiYatra?: boolean;               // flights only (V2.1)
  lastPlan?: Plan;                   // cached for offline use (V2.3)
  lastFetchedAt?: string;
};
```

## 3.3 Server data model (V2+, Postgres)

| Table | Key columns | Purpose |
|---|---|---|
| `train_schedule` | train_no, station, arr, dep, halt_min, day_offset | Static timetable cache |
| `train_status_snapshot` | train_no, run_date, station, delay_min, platform, fetched_at, source | Shared by all users of that train (poll once, serve many) |
| `push_subscription` | id, endpoint, keys, trip_ref, created_at | Web push targets (no name or phone) |
| `alert_log` | id, subscription_id, type, sent_at | De-duplication and audit |

> Design note: polling cost depends on the **number of trains tracked**, not the number of users, because status is cached per train and date.

## 3.4 External integrations

| Integration | Purpose | Access method | Risk | Fallback |
|---|---|---|---|---|
| **IRCTC train search** | Book a train | Link to `https://www.irctc.co.in/nget/train-search` | I found no documented parameters to pre-fill the search **[VERIFY]** | Show `SC` / `NDLS` chips with copy buttons |
| **Google Flights** | Search flights | `https://www.google.com/travel/flights?q=Flights+from+HYD+to+DEL+on+YYYY-MM-DD` | Format may change | Link to Google Flights home |
| **Uber** | Book a ride | Web: `https://m.uber.com/ul/?action=setPickup&…`; mobile: `uber://?action=setPickup&…` | Deep-link behaviour differs by OS | Web link |
| **Rapido** | Book a ride | Mobile: `rapido://booking?…` (from earlier draft, **[VERIFY]**) | Scheme unconfirmed; earlier draft assumed no web booking, but Rapido may offer a mobile web app **[VERIFY]** | Open Rapido store page / show instructions |
| **Ola / Namma Yatri** | Compare fares | No public self-serve API found | Cannot promise live fares | Estimates + "check in app" |
| **Route time** | Leg 1 duration | Google Routes API (traffic-aware) via server; OSRM baseline later | Cost grows with users | 3-min cache; time-of-day lookup table |
| **Train status** | Delay, platform | Third-party provider behind an adapter | No official public API; free tiers tiny; terms vary | Timetable + "status unavailable" |
| **Weather** | Rain flag | Open-Meteo (server-side) | Commercial licence | Manual "Raining?" toggle |
| **IRCTC e-Catering** | Order food | Link to `https://www.ecatering.irctc.co.in/` | PNR prefill unconfirmed **[VERIFY]** | Copy PNR button |
| **Delhi Metro ticketing** | Onward travel | DMRC app / WhatsApp ticketing link **[VERIFY]** | Link formats | Open DMRC site |

## 3.5 Cross-platform booking behaviour

| Situation | Desktop browser | Mobile browser |
|---|---|---|
| Uber | Open `m.uber.com` link in a new tab with drop-off set | Try `uber://` then fall back to the web link |
| Rapido | Show an informational modal explaining it is app-first and offer Uber Web instead | Try `rapido://`; on failure open the store page |
| IRCTC / Flights | New tab | New tab (or app if installed) |

Device detection uses `navigator.userAgent` plus `pointer: coarse` media checks, wrapped in one function so it can be tested.

---

# Part 4 — Algorithms, rules and data contracts

All times are IST (UTC+05:30). Overnight trips use full ISO timestamps, never bare "HH:MM".

## 4.1 Reference time (Proposal P-03, see C2)

```
R = scheduled ARRIVAL at the boarding station     if halt_minutes < 10
R = scheduled DEPARTURE                            otherwise
R_live = R + delay_at_boarding_station             (Section 4.5)
```
For Train 12723 at Secunderabad: arrival 06:20, departure 06:25, halt 5 min → **R = 06:20**.

## 4.2 Required buffer (canonical, see C4)

```
B_req = 30                       base
      + 15  if raining           weather   (forecast for the ride window, or manual toggle)
      + 15  if peak hour         08:00–10:30 or 17:00–20:30, judged at the ride's start time
      + 10                       station allowance (gate walk, footbridge, security)
      + profile_extra            e.g. +10 for senior/group on public transit (Proposal P-04)
```
Maximum with no profile extra: **70 minutes**. Example breakdown shown in the UI: *Base 30 + Weather 15 + Station 10 = 55*.

**Airport branch (V2.1):** replace `base + station` with the terminal buffer: **75 min** with DigiYatra, **120 min** without; keep weather and peak add-ons. *(See C13: 120→75 is a 45-minute saving; earlier drafts quoted 35.)*

## 4.3 Feasibility per option

```
P_m  pickup wait: bike 5 · auto 8 [proposed] · cab 10 · MMTS 15 · bus 15 [proposed]   (minutes)
D_m  door-to-station duration for mode m (live or cached)

AvailableBuffer(m) = R_live − (now + P_m + D_m)
LeaveBy(m)         = R_live − (P_m + D_m + B_req)

Status(m):
  DISQUALIFIED  if a luggage/passenger rule fails  OR  AvailableBuffer < 15
  WARNING       if 15 ≤ AvailableBuffer < B_req
  FEASIBLE      if AvailableBuffer ≥ B_req
```
Timetable modes (MMTS) use the scheduled arrival at SC instead of `now + P + D`.

## 4.4 Luggage, passenger and profile rules

| Rule | Effect |
|---|---|
| Luggage ≠ backpack **or** passengers > 1 | **Bike taxi → DISQUALIFIED**, reason "Exceeds two-wheeler luggage/passenger capacity" |
| Luggage = 2+ heavy bags | **Auto → DISQUALIFIED**, message "Cab only" |
| Group larger than a cab seats | Cab → WARNING "May need a larger vehicle" *(proposed)* |
| Senior or group profile | MMTS/bus → downgraded to at most WARNING and `+10` walking allowance *(P-04)* |
| Heavy luggage on MMTS/bus | WARNING "Crowding and footbridge risk" |

Disqualified options are shown (greyed, with reason) so the user understands *why*, but they **never carry a badge** (the earlier sample gave a disqualified bike a "CHEAPEST" tag; fixed).

## 4.5 Delay propagation and hysteresis (Proposal P-05, see C5)

```
Input: reading { delay_min, fetched_at, confidence, source }

if reading is older than 5 min or confidence is low:
      keep the timetable value, show "Live status unavailable", do not extend the countdown
if delay_min ≥ 30:
      R_live = R + delay_min ; recompute LeaveBy (moves LATER)
if delay_min ≥ 60:
      also show downstream prompts (message for hotel / onward transport) and a revised Delhi ETA
Improving readings (LeaveBy would move EARLIER): apply only after two consecutive readings agree
Cap: if delay_min > 180, show "Delay is large – confirm with the railway before relying on this estimate"
```
Delhi ETA estimate = scheduled arrival + the latest delay seen (delays may shrink or grow en route; label as an estimate).

## 4.6 Badges (objective definitions)

| Badge | Rule |
|---|---|
| FASTEST | Highest available buffer among non-disqualified options |
| CHEAPEST | Lowest fare among non-disqualified options |
| SAFEST | Rail (MMTS) if FEASIBLE; otherwise the FEASIBLE cab with the largest buffer |
| BEST VALUE | Lowest-fare FEASIBLE option not already tagged above |
| RISKY | Status = WARNING |

Fares are **estimates** in V1 and marked `fare_is_estimate: true` (see C11).

## 4.7 Station gate resolution (V2.0, see C3)

```
gate = config.stations.SC.gates.find(g => g.platforms.includes(platform))
if not found (e.g. platforms 5–6) → default to main entrance and flag "confirm on site"
dropoff = { lat, lon, nickname: gate.name }  → injected into Uber/Rapido links
```
Example configuration (coordinates **[VERIFY]** on site):

```json
{
  "SC": {
    "gates": [
      { "id": "BHOIGUDA_MAIN", "name": "Secunderabad Jn – Main Entrance (Bhoiguda, Platform 1 side)",
        "lat": 17.4334, "lon": 78.5017, "platforms": [1, 2, 3, 4] },
      { "id": "CHILKALGUDA",   "name": "Secunderabad Jn – Chilkalguda / Rathifile side (Platform 10 side)",
        "lat": 17.4349, "lon": 78.5042, "platforms": [7, 8, 9, 10] }
    ]
  }
}
```

## 4.8 Master "Leave Home Now" countdown (V2.0)

```
LeaveBy = R_live − (D + P + B_req)      for the selected option
Countdown = LeaveBy − now
```
Recomputed when traffic, weather or train status changes. Shifts **earlier** if road time grows; **later** only under the delay rules in 4.5.

## 4.9 Arrival companion and catering (V2.1 / V2.2)

- **Arrival companion** activates 60 minutes before the *live* estimated arrival at NDLS. Default exit guidance: **Ajmeri Gate side** for app cabs and Metro (Yellow Line, Airport Express); **Paharganj side** flagged as congested. Platform→exit mapping is configuration (earlier drafts disagreed on which platforms belong to which side, so it must be verified **[VERIFY]**).
- **Catering milestones** come from the timetable: Balharshah ≈ 11:55, Nagpur ≈ 15:20, Bhopal ≈ 21:45, Jhansi ≈ 01:16 (Agra Cantt to be taken from live data, see C8). A reminder fires **90 minutes** before a chosen halt. The order cut-off is configurable (default to be confirmed with IRCTC **[VERIFY]**).

## 4.10 Data contracts

### Server responses (all include provenance)

```json
{ "data": { }, "meta": { "source": "google_routes|osrm|provider_x|timetable|estimate|manual",
                          "fetched_at": "2026-09-25T04:30:12+05:30", "age_s": 12, "stale": false } }
```
Errors use `{ "error": { "code": "UPSTREAM_TIMEOUT", "message": "…", "retry_after_s": 30 } }`.

### Endpoints

| Version | Endpoint | Returns |
|---|---|---|
| V1 (Next.js routes) | `GET /api/route?from=lat,lng&to=SC_GATE&mode=car\|bike\|auto&depart=ISO` | duration, distance, traffic delay |
| V1 | `GET /api/weather?lat=&lng=&at=ISO` | rain flag, precipitation probability |
| V2 (FastAPI) | `GET /v1/trains/{no}/status?date=YYYY-MM-DD&station=SC` | scheduled/expected times, delay, platform, confidence |
| V2 | `GET /v1/trains/{no}/schedule` | timetable and halts |
| V2 | `GET /v1/stations/{code}/gates` | gate configuration |
| V2.3 | `POST /v1/push/subscribe`, `DELETE /v1/push/{id}` | Web-push subscription management |
| all | `GET /v1/health` | Liveness for monitoring |

Rate limit: 60 requests/minute per IP; responses cacheable for 3 minutes for route data, 60 seconds for train status near departure.

---

# Part 5 — Feature catalogue

Status key: **Approved** = you selected it. **Required** = needed to make an approved feature real. **Not selected** = suggested but not chosen.

## CATEGORY A — VERSION 1 FEATURES (launch scope)

> V1 delivers a **real, useful planner** for the Ghatkesar → Secunderabad → New Delhi trip with static timetable data, live road and weather inputs, and deep-link booking. Live train delay, station gates, countdown alerts and offline mode arrive in later versions.

### A1. Leg 2 — journey intake and booking

| ID | Feature | Origin of requirement |
|---|---|---|
| **V1-01** | **Journey intake.** Origin fixed to *Ghatkesar / Hyderabad*; destination field prefilled *New Delhi (NDLS / DEL)*; date picker defaulting to tomorrow. | Approved (A-04) |
| **V1-02** | **Dual-state toggle.** Segmented control *Need to Book* / *Already Booked* that switches views instantly without reload. | Approved (A-04) |
| **V1-03** | **Booking hand-off (Need to Book).** Train card opens the IRCTC search page with `SC` and `NDLS` helper chips (copy buttons); flight card opens Google Flights for `HYD → DEL` on the chosen date. | Approved (A-05) |
| **V1-04** | **Door-to-door comparison.** Side-by-side train vs flight: on-track/in-air time, road leg to the station or airport, buffer, total. Values labelled *indicative*. | Approved (A-05) |
| **V1-05** | **Confirmed-ticket dashboard (Already Booked).** Hides all purchase links; shows a green *TICKET CONFIRMED / ACTIVE TRIP* badge, route, date with a countdown to travel day, an optional train number/PNR field, and the button **Plan Last-Mile Transit from Ghatkesar**. | Approved (A-06) |
| **V1-06** | **Trunk train card (Demo).** Shows Train 12723's timetable at Secunderabad (arr 06:20 / dep 06:25) with a *simulated delay* control and a visible **Demo** label. Real delay arrives in V2.0. | Proposed (P-02) |

Acceptance criteria:
- **V1-02:** toggling to *Already Booked* removes IRCTC and Flights cards within one render; toggling back restores them.
- **V1-03:** the Google Flights URL contains the selected date in `YYYY-MM-DD`; links open in a new tab with `rel="noopener"`.
- **V1-05:** the optional field accepts a 10-digit PNR or a 5-digit train number; invalid entries show a message and never block the "Plan last mile" button.
- **V1-06:** the *Demo* label is always visible; the simulated delay does not persist after reload.

### A2. Leg 1 — last-mile planner

| ID | Feature | Origin of requirement |
|---|---|---|
| **V1-07** | **Luggage and passenger selector.** Luggage: *Backpack only / 1 trolley bag / 2+ heavy bags*. Passengers: *Solo / Group or elderly*. | Approved (suggestion #4) |
| **V1-08** | **Rule engine.** Applies Section 4.4; disqualified options show a red badge and reason, e.g. *"Incompatible with selected luggage"*. | Approved (suggestion #4) |
| **V1-09** | **Multimodal feasibility engine.** Cards for Rapido (Bike, Auto, Cab), Uber (Auto, Cab), MMTS and TSRTC bus with **FEASIBLE (green) / WARNING (amber) / DISQUALIFIED (red)** status, available buffer, and **latest leave-by time** per option (Section 4.3). | Approved (A-01) |
| **V1-10** | **Dynamic safety buffer with breakdown.** Expandable *Buffer Risk Breakdown* showing Base 30, Weather +15, Peak +15, Station +10 and the total. Rain comes from the weather service with a manual *Raining? Auto / Yes / No* override. | Approved (suggestion #2, basic form) |
| **V1-11** | **Multi-provider comparison.** Side-by-side cards for Rapido, Uber, Ola (if included), MMTS and bus with badges (Section 4.6). Fares and ETAs are **estimates**, labelled as such. | Approved (suggestion #3, estimate form) |
| **V1-12** | **Cross-platform booking handler.** Section 3.5: web link or modal on desktop; native deep links on mobile with fallbacks. | Approved (A-03) |
| **V1-13** | **Route-time service (Required).** Server route returns traffic-aware travel time (Google Routes) with a 3-minute cache and a time-of-day lookup table as fallback. Without this, buffers would use only fixed guesses. | Required for V1-09/10 |

Acceptance criteria:
- **V1-08:** selecting *1 trolley bag* or *2+ heavy bags* turns Rapido Bike to DISQUALIFIED **instantly** (no network call); selecting *Backpack only + Solo* re-enables it.
- **V1-09/10:** a unit-test suite of at least the vectors in Appendix B passes; the boundary values 14 / 15 / (B_req − 1) / B_req classify as DISQUALIFIED / WARNING / WARNING / FEASIBLE.
- **V1-11:** no disqualified option carries a badge; every fare shows *"estimate"*.
- **V1-12:** on desktop, tapping Rapido never produces a dead link.
- **V1-13:** if the routing call fails, the UI shows *"Using typical travel time"* and continues.

### A3. Cross-cutting

| ID | Feature | Notes |
|---|---|---|
| **V1-14** | **Responsive UI with light/dark mode**, clean icons and explicit status colours | Required |
| **V1-15** | **Trust layer**: advisory disclaimer, data-age labels, clear error/empty states | Required (Principle 3, 4) |
| **V1-16** | **Error monitoring and privacy-friendly analytics** (no PII, no PNR) | Required |
| **V1-17** | **Config files** for buffers, pickup waits, providers and links | Required (Principle 2) |

---

## CATEGORY B — FEATURES FOR LATER VERSIONS

### B1. Approved for later versions (roadmap)

| ID | Target | Feature | What it adds | Depends on | Acceptance (summary) |
|---|---|---|---|---|---|
| **B-01** | **V2.0** | **Cascading live train-delay sync** *(suggestion #1)* | Live delay at Secunderabad for the booked train; ≥30 min shifts the countdown, >60 min adds a revised Delhi ETA and a ready-to-send message for the hotel/onward transport; hysteresis per 4.5 | Train-status provider, FastAPI poller, Redis | Simulated 45-min delay moves LeaveBy later by exactly 45 min; stale data never extends the countdown |
| **B-02** | **V2.0** | **Station gate and drop-off optimiser** *(Phase 2 pick 1)* | Live platform → correct Secunderabad gate; drop-off coordinates injected in Uber/Rapido links; walking guidance by coach position | B-01 platform data, station config | Platform 1 → Bhoiguda main entrance; platform 8 → Chilkalguda side; unmapped platform shows a "confirm on site" flag |
| **B-03** | **V2.0** | **Master "Leave Home Now" countdown** *(Phase 2 pick 3)* | One persistent banner: *Leave Ghatkesar by HH:MM* with a live countdown | V1-13, B-01 | Countdown reacts to traffic and delay changes within one refresh cycle |
| **B-04** | **V2.1** | **DigiYatra vs standard airport switch** *(Phase 2 pick 2)* | Flight branch: terminal buffer 75 vs 120 min; Leg 1 destination becomes RGIA (~48 km via ORR) | Airport branch of engine | Toggle changes LeaveBy by exactly 45 min |
| **B-05** | **V2.1** | **New Delhi arrival companion** *(Phase 2 pick 4)* | Auto-activates 60 min before live arrival; exit guidance (Ajmeri Gate for app cabs/Metro), Metro ticket link, cab pickup link to the pickup zone | B-01 live ETA; exit config | Card appears at T−60 min of the *live* ETA, not the scheduled one |
| **B-06** | **V2.2** | **In-transit meal and catering tracker** *(Phase 2 pick 6)* | Halt milestones from the timetable; reminder 90 min before a chosen halt; link to IRCTC e-Catering with PNR copy button | Timetable, PNR consent | Reminder fires at T−90 min; works with delay-adjusted times |
| **B-07** | **V2.3** | **Offline-first PWA itinerary vault** *(suggestion #5)* | Installable app; cached itinerary, platform, coach position, helpline numbers; offline banner and *Save itinerary offline* | Service worker, IndexedDB | With network off, the last plan and engine still work; data is labelled with its age |
| **B-08** | **V3.0** | **Live multi-cab aggregator** *(suggestion #3, live form)* | Real fares and ETAs across providers where partner access exists | Partner APIs (unconfirmed) | Only providers with authorised access are shown as "live"; others stay "estimate" |
| **B-09** | **V3.0** | **Predictive buffer v2** *(suggestion #2, full form)* | Learns day-of-week and hour patterns, live queue and weather effects to refine the buffer | Anonymous trip outcomes, analytics | Buffer error decreases against V2 baseline in a controlled comparison |

### B2. Candidate backlog (suggested but **not selected**; not committed)

| ID | Feature | Source | Notes |
|---|---|---|---|
| B-10 | Winter fog and disruption predictor | Phase 2 list, item 5 | Nov–Feb delay risk tag on the Nagpur–Bhopal–Jhansi–Agra corridor |
| B-11 | Rescue / panic protocol | Top-10 #6 | One tap to the fastest alternative when the buffer collapses |
| B-12 | Station micro-navigation / indoor maps | Top-10 #7 | Needs mapping effort at SC and NDLS |
| B-13 | Automated WhatsApp / SMS alerts | Top-10 #8 | Needs backend and consent; costed as an optional add-on in the Cost Plan |
| B-14 | Expense reconciliation (PDF/CSV) | Top-10 #9 | Low dependency; nice for reimbursements |
| B-15 | Voice guidance / hands-free status | Top-10 #10 | Uses the browser speech API |
| B-16 | Telugu and Hindi localisation | My addition | Likely valuable for the Hyderabad user base |
| B-17 | More origins and routes | My addition | Needs geocoding and cost review |
| B-18 | Saved trips with accounts | My addition | Only if server-side alerts are approved |

---

# Part 6 — Traceability and leg segregation

## 6.1 Features by leg

| Leg 1 — Ghatkesar → Secunderabad | Leg 2 — Secunderabad → New Delhi |
|---|---|
| V1-07 Luggage/passenger selector | V1-01 Journey intake |
| V1-08 Rule engine | V1-02 Need-to-Book / Already-Booked toggle |
| V1-09 Feasibility engine | V1-03 Booking hand-off |
| V1-10 Dynamic buffer | V1-04 Door-to-door comparison |
| V1-11 Multi-provider comparison | V1-05 Confirmed-ticket dashboard |
| V1-12 Booking handler | V1-06 Trunk train card (Demo) |
| V1-13 Route-time service | B-01 Live train-delay sync |
| B-02 Gate optimiser | B-04 DigiYatra / airport branch *(Leg 1 destination change, Leg 2 flight)* |
| B-03 Leave-Home-Now countdown | B-05 New Delhi arrival companion |
| B-08 Live cab aggregator | B-06 Meal and catering tracker |
| B-09 Predictive buffer | — |
| **Cross-leg:** B-01 → B-03 (delay shifts countdown) · B-02 uses platform data from B-01 · B-07 offline vault covers both legs |

## 6.2 Feature → component matrix

| Feature | UI | Engine module | Server route | Data source | Storage |
|---|---|---|---|---|---|
| V1-03/04 | Need-to-Book view | `links.ts` | — | — | — |
| V1-05/06 | Already-Booked view, train card | `delay.ts` (demo) | — | Timetable config | IndexedDB trip |
| V1-07/08 | Control bar | `luggageRules.ts` | — | — | IndexedDB profile |
| V1-09/10 | Option cards, breakdown | `feasibility.ts`, `buffer.ts` | `/api/route`, `/api/weather` | Google Routes, Open-Meteo | — |
| V1-11 | Comparison cards | `badges.ts` | — | Estimates config | — |
| V1-12 | Book buttons | `links.ts` | — | Provider config | — |
| B-01 | Train card, banner | `delay.ts` | `/v1/trains/…/status` | Train provider | `train_status_snapshot` |
| B-02 | Drop-off label | `gates.ts` | `/v1/stations/…/gates` | Station config | — |
| B-03 | Top banner | `feasibility.ts` | (uses above) | — | — |
| B-04 | Toggle | `airport.ts` | — | — | IndexedDB |
| B-05 | Arrival card | `arrival.ts` | — | Live ETA | — |
| B-06 | Timeline | `catering.ts` | — | Timetable | — |
| B-07 | PWA shell | all engine modules | — | — | Service worker + IndexedDB |

## 6.3 UI screen inventory

| Screen / component | Version |
|---|---|
| Intake header (origin, destination, date) | V1 |
| Segmented toggle and the two booking views | V1 |
| Control bar (luggage, passengers) | V1 |
| Option cards with badges, buffer, leave-by | V1 |
| Buffer risk breakdown (expandable) | V1 |
| Trunk train card (Demo → Live) | V1 → V2.0 |
| Desktop-Rapido modal | V1 |
| "Leave Ghatkesar by …" master banner | V2.0 |
| Arrival companion | V2.1 |
| Meal timeline | V2.2 |
| Offline banner and *Save itinerary offline* | V2.3 |

---

# Part 7 — Non-functional requirements, security and privacy

## 7.1 Targets

| Area | Target |
|---|---|
| Time to a plan after inputs change | < 300 ms on-device; < 2 s including live route call |
| Largest Contentful Paint (4G) | < 2.5 s |
| Availability | ≥ 99.5% (V1–V2); ≥ 99.9% at Tier 3 |
| Train-status freshness | ≤ 5 min far from departure; ≤ 1 min in the last 2 hours |
| Accessibility | WCAG 2.1 AA; status never conveyed by colour alone |
| Browser support | Current Chrome, Safari (iOS 16.4+ for web push), Firefox, Edge |
| Offline (V2.3) | Last plan and engine usable with no network |

## 7.2 Security and privacy

- Secrets (routing, weather, train-data keys) only in server environment variables; never in client bundles.
- HTTPS everywhere; strict Content-Security-Policy; server-side input validation; rate limiting; dependency scanning in CI.
- **PNR and location are sensitive.** Store PNR only on the device and only with consent; delete after the journey; never write it to logs or analytics.
- Analytics are aggregated and free of personal identifiers.
- Comply with India's DPDP Act, 2023 and Rules; publish a plain-language privacy notice; provide delete-my-data control.
- Web-push subscriptions contain no name, phone or e-mail.

## 7.3 Observability

Structured logs without PII; error tracking; uptime checks on `/v1/health`; alerts on upstream error rate and on Google Routes spend (see Cost Plan for quotas).

---

# Appendices

## Appendix A — Plan JSON contract (corrected sample)

Scenario: it is **04:30 IST**, Train 12723 is **35 minutes late** at Secunderabad, it is raining, off-peak, and the traveller has **one trolley bag**. Reference time R = 06:20 + 35 = **06:55**; required buffer = 30 + 15 + 10 = **55**.

```json
{
  "trip_id": "GHK-NDLS-2026-09-25-001",
  "generated_at": "2026-09-25T04:30:00+05:30",
  "profile": { "luggage": "ONE_TROLLEY", "passengers": "SOLO", "senior": false },
  "trunk_train": {
    "train_number": "12723",
    "train_name": "Telangana Express",
    "boarding_station": "SC",
    "scheduled_arrival": "2026-09-25T06:20:00+05:30",
    "scheduled_departure": "2026-09-25T06:25:00+05:30",
    "halt_minutes": 5,
    "reference_time_rule": "arrival_if_halt_lt_10",
    "live_delay_minutes": 35,
    "reference_time_live": "2026-09-25T06:55:00+05:30",
    "platform": null,
    "status": "DELAYED",
    "meta": { "source": "demo|provider_x", "age_s": 40, "stale": false },
    "downstream": { "delhi_eta_note": "Estimate: scheduled arrival + 35 min",
                    "prompts": ["Send a late-arrival message to your hotel"] }
  },
  "buffer": { "base": 30, "weather": 15, "peak": 0, "station": 10, "profile_extra": 0, "required_total": 55 },
  "leave_by": { "option_id": "uber-auto", "time": "2026-09-25T05:07:00+05:30" },
  "options": [
    { "id": "rapido-cab", "provider": "Rapido", "mode": "CAB", "fare_inr": 310, "fare_is_estimate": true,
      "duration_min": 42, "pickup_wait_min": 10, "eta_at_station": "2026-09-25T05:22:00+05:30",
      "available_buffer_min": 93, "leave_by": "2026-09-25T05:08:00+05:30",
      "status": "FEASIBLE", "badges": ["FASTEST"], "reason": "Plenty of luggage room and a large buffer." },
    { "id": "uber-auto", "provider": "Uber", "mode": "AUTO", "fare_inr": 210, "fare_is_estimate": true,
      "duration_min": 45, "pickup_wait_min": 8, "eta_at_station": "2026-09-25T05:23:00+05:30",
      "available_buffer_min": 92, "leave_by": "2026-09-25T05:07:00+05:30",
      "status": "FEASIBLE", "badges": ["BEST VALUE"], "reason": "Fits one trolley bag; 92 min buffer against a 55 min target." },
    { "id": "rapido-bike", "provider": "Rapido", "mode": "BIKE", "fare_inr": 140, "fare_is_estimate": true,
      "duration_min": 40, "pickup_wait_min": 5, "eta_at_station": "2026-09-25T05:15:00+05:30",
      "available_buffer_min": 100, "leave_by": null,
      "status": "DISQUALIFIED", "badges": [], "reason": "Incompatible with selected luggage." },
    { "id": "mmts", "provider": "SCR", "mode": "MMTS", "fare_inr": 15, "fare_is_estimate": true,
      "scheduled_departure": "2026-09-25T05:10:00+05:30", "eta_at_station": "2026-09-25T05:40:00+05:30",
      "available_buffer_min": 75, "leave_by": null,
      "status": "FEASIBLE", "badges": ["CHEAPEST", "SAFEST"], "reason": "No road-traffic risk. [VERIFY timetable]" },
    { "id": "tsrtc-bus", "provider": "TSRTC", "mode": "BUS", "fare_inr": 35, "fare_is_estimate": true,
      "duration_min": 85, "pickup_wait_min": 15, "eta_at_station": "2026-09-25T06:10:00+05:30",
      "available_buffer_min": 45, "leave_by": "2026-09-25T04:20:00+05:30",
      "status": "WARNING", "badges": ["RISKY"], "reason": "Buffer 45 min is below the 55 min target; the latest leave-by time (04:20) has already passed." }
  ],
  "booking": {
    "uber": { "desktop_url": "https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[nickname]=Secunderabad%20Junction&dropoff[latitude]=17.4334&dropoff[longitude]=78.5017",
              "mobile_url":  "uber://?action=setPickup&pickup=my_location&dropoff[nickname]=Secunderabad%20Junction&dropoff[latitude]=17.4334&dropoff[longitude]=78.5017" },
    "rapido": { "mobile_url": "rapido://booking?pickup=Ghatkesar&dropoff=Secunderabad", "verify": true }
  }
}
```

Corrections against the earlier sample: Secunderabad times (C1); a boarding reference time (C2); no badge on a disqualified option; explicit `fare_is_estimate`; provenance in `meta`; and a booking block that carries gate coordinates.

## Appendix B — Test vectors for the engine

**Scenario S1 — dry, off-peak, no delay.** Now 04:30; R = 06:20; B_req = 30 + 10 = **40**.

| Option | D | P | Arrival | Available buffer | Status | Leave-by |
|---|---:|---:|---|---:|---|---|
| Uber Auto | 45 | 8 | 05:23 | 57 | FEASIBLE | 04:47 |
| Rapido Bike (backpack, solo) | 40 | 5 | 05:15 | 65 | FEASIBLE | 04:55 |
| Rapido Bike (1 trolley) | 40 | 5 | 05:15 | 65 | **DISQUALIFIED (rule)** | — |
| TSRTC bus | 85 | 15 | 06:10 | 10 | **DISQUALIFIED (<15)** | — |

**Scenario S2 — raining, off-peak, no delay.** B_req = 30 + 15 + 10 = **55**. Uber Auto buffer 57 → FEASIBLE (tight); Leave-by = 06:20 − (45 + 8 + 55) = **04:32**.

**Scenario S3 — as S2 with 35-minute delay.** R_live = 06:55; Uber Auto buffer 92; Leave-by = **05:07** (moves 35 minutes later, only if the reading is fresh and confident).

**Boundary checks** (any B_req): buffer 14 → DISQUALIFIED · 15 → WARNING · B_req − 1 → WARNING · B_req → FEASIBLE.

**Other checks:** peak windows evaluated at the ride start (07:59 not peak, 08:00 peak, 10:29 peak, 10:30 not peak); midnight rollover; date change on overnight trains; profile senior + MMTS never FEASIBLE.

## Appendix C — Configuration files

| File | Contents |
|---|---|
| `config/rules.json` | Base buffer, weather/peak/station add-ons, peak windows, thresholds (15 / 30 / 60 / 180), pickup waits, senior extra |
| `config/stations.json` | Gates, coordinates, platform→gate map, New Delhi exits |
| `config/trains.json` | Timetable for tracked trains, halt minutes, catering halts |
| `config/providers.json` | Deep-link templates, fare estimation parameters, enable/disable flags per provider |

```json
{
  "buffer": { "base": 30, "weather": 15, "peak": 15, "station": 10 },
  "peak_windows": [["08:00", "10:30"], ["17:00", "20:30"]],
  "thresholds": { "disqualify_below": 15, "delay_shift_at": 30, "downstream_at": 60, "large_delay_at": 180 },
  "pickup_wait_min": { "BIKE": 5, "AUTO": 8, "CAB": 10, "MMTS": 15, "BUS": 15 },
  "profile": { "senior_public_transit_extra": 10 },
  "airport": { "terminal_buffer_digiyatra": 75, "terminal_buffer_standard": 120 }
}
```

## Appendix D — Items to verify (from this report)

1. IRCTC search page: any supported pre-fill parameters (else keep copy chips).
2. Rapido: deep-link format and whether a mobile web booking exists.
3. Uber deep links on Android and iOS, including drop-off coordinates.
4. Platform numbers actually used by SC-boarding trains and the platform→gate map (including platforms 5–6).
5. Gate coordinates at Secunderabad and New Delhi exits (platform→side mapping).
6. MMTS first-service times and frequency at Ghatkesar.
7. IRCTC e-Catering cut-off rules and PNR prefill.
8. Agra Cantt and other halt times from live data.
9. Delhi Metro ticketing link formats.
