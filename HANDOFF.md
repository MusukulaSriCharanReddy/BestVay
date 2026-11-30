# BestVay — Master Project Handoff & Architecture Context Document (Antigravity 2.0)

**Project Name:** BestVay (Smart Multimodal Door-to-Door Trip Planner)  
**Primary Corridor:** Ghatkesar (Home) → Secunderabad Junction (SC) / RGIA (HYD) → New Delhi Railway Station (NDLS) / Hazrat Nizamuddin (NZM) / Indira Gandhi International Airport (DEL)  
**Target Environment:** Antigravity 2.0  
**Current Date:** October 2026  
**Status:** V1 Launch Scope Complete · Roadmap Features B-01 to B-07 Implemented · Leg 3 Destination Discovery Engine Integrated · 22/22 Automated Tests Passing  

---

## 1. Executive Summary & Project Purpose

**BestVay** is an advisory-first, door-to-door smart transit planner designed specifically for Indian multimodal long-distance corridors. It bridges the critical reliability gap between local first-mile feeder commutes (cabs, autos, bikes, MMTS suburban rail, city buses) and long-distance trunk journeys (superfast/Rajdhani express trains and domestic commercial flights).

### Core Problem Solved
Traditional transit apps (Google Maps, IRCTC, Uber, Ola) operate in silos:
1. Google Maps provides transit times without understanding station boarding buffer realities (security queues, platform walking overbridges, luggage overhead, rain surges).
2. IRCTC provides train schedules but ignores how passengers get to the station or handle platform exits at their destination.
3. Ride-hailing apps provide immediate pickups but cannot plan backward from a train departure cutoff with safety hysteresis.
4. Passengers miss trains because they compute travel time linearly or panic and leave 3 hours early.

### The BestVay Guarantee: Single "Leave Home By" Truth
BestVay reverses the calculation:
$$\text{Leave Home By} = \text{Trunk Departure} - (\text{Feeder Transit} + \text{Pickup Wait} + \text{Dynamic Safety Buffer})$$

Where the safety buffer dynamically expands or contracts based on luggage weight, passenger demographics (seniors/groups), live weather precipitation, station platform footbridge distance, and verified train delay hysteresis.

---

## 2. Corridor Topology & Multimodal Architecture

BestVay models the entire journey across three synchronized legs:

```mermaid
graph LR
    subgraph Leg 1: First-Mile Feeder
        A["Origin: Ghatkesar (Home)"] --> B["Uber / Ola / Rapido / MMTS / TSRTC"]
        B --> C["Secunderabad Jn (SC) / RGIA Airport (HYD)"]
    end
    subgraph Leg 2: Trunk Corridor
        C --> D["Train 12723 / 12437 / 22691 / 12721 OR Flight"]
        D --> E["New Delhi Station (NDLS) / NZM / DEL Airport"]
    end
    subgraph Leg 3: Destination Discovery
        E --> F["Station Exit Guide & Cloakrooms"]
        F --> G["Dynamic Radius Exploration & Day Itinerary"]
    end
```

### Leg 1: First-Mile Feeder (Ghatkesar to SC / RGIA)
- **Origin:** Ghatkesar, Medchal-Malkajgiri, Hyderabad (`17.456° N, 78.682° E`)
- **Trunk Terminals:**
  - Secunderabad Junction (`SC`): Platforms 1–5 via Bhoiguda Gate (`17.4344° N, 78.5018° E`); Platforms 6–10 via Chilkalguda Gate (`17.4332° N, 78.5042° E`)
  - Rajiv Gandhi International Airport (`HYD` / RGIA, Shamshabad via ORR)
- **Feeder Modes Evaluated:**
  - `Uber Go` (Sedan / Hatchback)
  - `Rapido Auto` (3-Wheeler Auto-rickshaw)
  - `Rapido Bike` (Two-wheeler taxi)
  - `TSRTC Bus` (Line 280 / City Express via Uppal corridor)
  - `South Central Railway MMTS` (Suburban Rail via Ghatkesar / Moula Ali / Secunderabad)

### Leg 2: Trunk Corridor (Secunderabad to New Delhi)
- **Rail Services:**
  - **#12723 Telangana Express:** SC dep 06:25 (arr 06:20) → NDLS arr 07:40 (+1 day). Reference cutoff is **06:20 arrival** due to 5-minute halt rule.
  - **#12437 Secunderabad Rajdhani Express:** SC dep 12:45 → NZM arr 10:30 (+1 day).
  - **#22691 KSR Bengaluru - NZM Rajdhani:** SC dep 07:15 → NZM arr 05:30 (+1 day).
  - **#12721 Dakshin Express:** SC dep 23:25 → NZM arr 03:40 (+2 days).
- **Flight Services:**
  - Hyderabad (`HYD`) to Delhi (`DEL`) nonstop flights (IndiGo, Air India) with DigiYatra biometric fast-track buffer integration (75 min vs standard 120 min).

### Leg 3: Destination Arrival & Discovery Engine (New Delhi & NCR)
- **Arrival Station Detection & Platform Binding:** Automatically maps arriving platforms at NDLS (1–16) and NZM (1–7).
- **Station Exit Navigation:**
  - NDLS: Ajmeri Gate Exit (Platform 16 side - Skywalk to Metro Yellow Line & Airport Express, app cab pick-ups) vs Paharganj Exit (Platform 1 side - budget hotels, markets).
  - NZM: Sarai Kale Khan Exit (Pink Line Metro / RRTS) vs Nizamuddin West Exit (Mathura Road, Dargah).
- **Hands-Free Cloakroom & Locker Finder:** Official IRCTC 24/7 cloakroom & private locker locations with hourly rates.
- **Draggable Radius Discovery Map:** 2 km to 35 km dynamic spatial filtering centered at arrival station.
- **9 Curated Discovery Categories:** Historical, Nature/Parks, Museums, Markets/Bazaars, Food Streets, Spiritual, Outdoor/Adventure, Art/Cultural, Modern City.
- **Top 10 Composite Ranking Engine:** Multi-factor score combining road delay, footfall density curves, and category affinity.
- **Outdoor & Activity Gear Hub:** Directory of gear rental & retail outfitters (Paharganj, CP, Decathlon).
- **Vehicle Rental Hubs:** EV scooters, geared motorcycles, self-drive hatchbacks/SUVs with transparent hourly/daily pricing.
- **Multi-Stop Day Plan Builder:** Smart mini-itinerary sequencer (Morning, Afternoon, Sunset) with geographic loop optimization.

---

## 3. Technology Stack & Environment

| Layer | Technology | Details |
|---|---|---|
| **Framework** | Next.js 16.3.3 (App Router) | React 19, Server & Client Components, Route Handlers |
| **Language** | TypeScript 5.7.3 | Strict typing, zero-dependency pure TypeScript engines |
| **Styling** | Tailwind CSS v4.3.3 (`@tailwindcss/postcss`) | Custom dark theme (`#07111f`), glassmorphism, CSS variables |
| **Icons** | Lucide React v1.16.0 | Semantic icons for transit, weather, alerts, and navigation |
| **Testing** | Vitest v5.0.3 | High-speed unit & vector test runner with 22 tests passing |
| **Package Manager** | `pnpm` (Workspace configured: `packageManager: pnpm@12.3.4`) | Also fully executable via `npm` / `node` |
| **Run Scripts** | Unified Launchers | `run.mjs`, `run.bat`, `run.ps1`, `run.sh` |
| **Telemetry** | Server-Sent Events (SSE) | `/api/live-stream` real-time streaming to frontend pulse |
| **Storage & Privacy** | LocalStorage PWA Vault | Zero-PII offline snapshot storage and trip outcome logs |

---

## 4. Architectural Decisions & Key Rules (ADR Log)

All decisions are formally captured in [`docs/DECISIONS.md`](file:///d:/BestVay/docs/DECISIONS.md) and rooted in [`PROJECT_DEVELOPMENT_DOCUMENT.md`](file:///d:/BestVay/PROJECT_DEVELOPMENT_DOCUMENT.md):

### 1. ADR O-01 / Proposal P-01: Pure TypeScript Client Engine
- The decision engine (`buffer.ts`, `feasibility.ts`, `luggageRules.ts`, `delay.ts`, `discoveryEngine.ts`) runs as pure, deterministic TypeScript on the client/device.
- Next.js server route handlers (`/api/*`) are thin adapters that fetch live data (Google Routes, Open-Meteo, NTES, live flights) with in-memory TTL caching and static table fallbacks.
- **Why:** Zero UI latency on slider/toggle changes, full offline execution when cached in PWA vault, and unified typing without dual Python/TS maintenance.

### 2. Proposal P-02: Simulated Delay Demo Mode
- A UI slider (+0m, +15m, +35m, +60m) allows users and testers to simulate train delay scenarios and observe dynamic leave-by time shifts in real time.

### 3. Proposal P-03 / Correction C2: Boarding Station Arrival Time as Buffer Cutoff
- For trains with halts $< 10$ minutes (e.g. Train #12723 with a 5-minute halt at SC: arr 06:20 / dep 06:25), the reference cutoff time is the **scheduled arrival at SC (06:20)**, minus safety platform margins, never the departure time.

### 4. Proposal P-04: Senior & Group Constraints
- Groups and seniors add $+10$ min station walking allowance and demote crowded MMTS or non-AC buses to `WARNING` or `DISQUALIFIED`.

### 5. Proposal P-05: Delay Hysteresis & Downstream Propagation
- Verified train delay $\ge 30$ min shifts leave-by time later.
- Delay $\ge 60$ min triggers downstream alerts (hotel late check-in notification draft and New Delhi shifted ETA).
- **Hysteresis:** Improving readings (train recovering lost time) only shift leave-by time earlier after **2 consecutive consistent readings** to avoid dangerous flip-flopping.

### 6. Principle 2: Configuration Over Code
- All buffer constants, peak windows, station gates, train schedules, and provider templates live in external JSON files in [`config/`](file:///d:/BestVay/config) (`rules.json`, `stations.json`, `trains.json`, `providers.json`), never hardcoded in functions.

---

## 5. File Structure & Complete Codebase Inventory

```
d:\BestVay\
├── app\
│   ├── api\
│   │   ├── flights\route.ts          # Live/mock flight schedules (HYD -> DEL)
│   │   ├── live-stream\route.ts      # Server-Sent Events (SSE) telemetry pulse
│   │   ├── locations\route.ts        # Geocoding & coordinate search
│   │   ├── pnr\route.ts              # 10-digit Indian Railway PNR validation
│   │   ├── route\route.ts            # Route durations with Google Routes + cache
│   │   ├── train\route.ts            # NTES live train running status API
│   │   ├── trips\route.ts            # Active trip persistence API
│   │   └── weather\route.ts          # Open-Meteo live precipitation for Ghatkesar
│   ├── globals.css                   # Tailwind v4 theme, custom scrollbars, animations
│   ├── layout.tsx                    # Root layout, metadata, viewport, service worker hook
│   └── page.tsx                      # Master unified application page & state orchestrator
├── components\
│   ├── airport\
│   │   ├── AirportSwitchCard.tsx     # DigiYatra toggle & airport buffer overview
│   │   └── FlightSearchList.tsx      # Flight schedule list with deep booking links
│   ├── arrival\
│   │   ├── AttractionCard.tsx        # Top 10 POI card with crowd badge & visiting window
│   │   ├── DelhiArrivalCompanionCard.tsx # Arrival exit guide & quick navigation CTA
│   │   ├── DraggableRadiusMap.tsx    # Interactive radius slider (2-35 km) & spatial canvas
│   │   ├── GearHubSection.tsx        # Trekking & outdoor gear rental/retail outfitter cards
│   │   ├── Leg3DiscoveryDashboard.tsx # Master Leg 3 destination discovery hub
│   │   ├── MultiStopDayPlanTimeline.tsx # Sequenced 3-stop day itinerary timeline
│   │   ├── StationExitNavigator.tsx  # Interactive platform-to-gate exit selector
│   │   └── VehicleRentalSection.tsx  # EV scooter, bike, and car rental options & rates
│   ├── banner\
│   │   └── LeaveHomeCountdownBanner.tsx # Dynamic "Leave Home By" live countdown bar
│   ├── catering\
│   │   └── MealCateringTracker.tsx   # Corridor halts meal tracker & IRCTC e-Catering links
│   ├── feedback\
│   │   └── TripOutcomeFeedbackModal.tsx # Trip variance & user feedback logging modal
│   ├── intake\
│   │   ├── DoorToDoorComparison.tsx  # Train vs Flight side-by-side comparison
│   │   └── JourneyIntake.tsx         # Origin/destination selector, date picker, mode toggle
│   ├── itinerary\
│   │   ├── DoorToDoorItineraryTimeline.tsx # Step-by-step door-to-door timeline
│   │   └── InteractiveRouteVisualizer.tsx # Visual journey node graph & path progress
│   ├── layout\
│   │   └── Header.tsx                # Brand header, status indicator, feedback button
│   ├── modals\
│   │   └── RapidoDesktopModal.tsx    # Desktop QR code fallback modal for mobile-only apps
│   ├── offline\
│   │   ├── OfflineVaultBanner.tsx    # Zero-PII offline snapshot indicator & save button
│   │   └── ServiceWorkerRegistration.tsx # Client service worker registration hook
│   ├── planner\
│   │   ├── BufferBreakdownCard.tsx   # Visual progress breakdown of dynamic buffer
│   │   ├── ConstraintControls.tsx    # Luggage & passenger constraint segmented controls
│   │   └── TransitOptionCard.tsx     # Feeder transit card with badges, fares, & booking
│   ├── telemetry\
│   │   └── LiveTelemetryPulse.tsx    # Real-time SSE telemetry monitor bar
│   ├── train\
│   │   ├── TrainSearchList.tsx       # Alternative corridor trains selector
│   │   └── TrainTrackerCard.tsx      # Active train card with delay simulation & PNR input
│   └── ui\                           # Base design primitives
├── config\
│   ├── providers.json                # Feeder transit providers, fares, speeds, URLs
│   ├── rules.json                    # Safety buffer formulas, thresholds, airport buffers
│   ├── stations.json                 # SC, NDLS, NZM station platform-gate mapping
│   └── trains.json                   # Corridor train timetables, halt durations, platforms
├── docs\
│   ├── ARCHITECTURE_AND_FEATURE_REPORT.md # AFR v1.0 specifications
│   ├── DECISIONS.md                  # Architectural Decision Records (O-01 to O-07)
│   ├── HANDOFF_AND_PROGRESS_REPORT.md     # Initial Oct 07 audit report
│   ├── IMPLEMENTATION_PLAN.md        # 17-week implementation roadmap
│   ├── PHASE_1_EVALUATION_AND_PLAN.md     # Phase 1 consolidation evaluation
│   ├── PROJECT_DEVELOPMENT_DOCUMENT.md    # Master PDD v1.0 document
│   └── README.md                     # Docs index
├── lib\
│   ├── engine\
│   │   ├── airport.ts                # DigiYatra & airport door-to-door calculation
│   │   ├── arrival.ts                # NDLS/NZM arrival exit guidance
│   │   ├── buffer.ts                 # Dynamic buffer calculation & peak hour checks
│   │   ├── catering.ts               # IRCTC e-Catering halt milestones & URLs
│   │   ├── delay.ts                  # Delay hysteresis engine & downstream alert generator
│   │   ├── discoveryData.ts          # Curated Delhi POIs, cloakrooms, gear shops, rentals
│   │   ├── discoveryEngine.ts        # Haversine distance, composite ranking, itinerary solver
│   │   ├── discoveryTypes.ts         # TypeScript interfaces for Leg 3 engine
│   │   ├── feasibility.ts            # Multimodal feasibility evaluator & badge assigner
│   │   ├── gates.ts                  # Station platform-to-gate mapping logic
│   │   ├── index.ts                  # Engine barrel export
│   │   ├── links.ts                  # Deep link generators (Uber, Rapido, IRCTC, Flights)
│   │   ├── luggageRules.ts           # Luggage & passenger constraint rules
│   │   ├── storage.ts                # LocalStorage offline vault & trip outcome logger
│   │   └── types.ts                  # Core transit engine types
│   ├── engine.ts                     # Legacy bridge export
│   └── utils.ts                      # Tailwind clsx / twMerge utility
├── public\                           # Static assets & icons
├── tests\
│   ├── discovery.test.ts             # 11 tests for Leg 3 discovery engine
│   └── engine.test.ts                # 11 tests for core transit & buffer engine
├── package.json                      # Next.js 16, React 19, Vitest, Tailwind v4
├── run.bat / run.ps1 / run.sh / run.mjs # Cross-platform single runfile launchers
├── tsconfig.json                     # TypeScript strict configuration
└── vitest.config.mjs                 # Vitest test runner configuration
```

---

## 6. Pure Engine Specifications & Formulas

### 6.1 Dynamic Safety Buffer Formula ([`lib/engine/buffer.ts`](file:///d:/BestVay/lib/engine/buffer.ts))
$$\text{Required Buffer} = B_{\text{base}} + B_{\text{weather}} + B_{\text{peak}} + B_{\text{station}} + B_{\text{profile}}$$

Parameters (configured in [`config/rules.json`](file:///d:/BestVay/config/rules.json)):
- $B_{\text{base}} = 30\text{ min}$ (Mandatory baseline platform access margin)
- $B_{\text{weather}} = 15\text{ min}$ (Applied when rain is detected or toggled)
- $B_{\text{peak}} = 15\text{ min}$ (Applied during IST peak windows: 08:00–11:00 or 17:00–20:30)
- $B_{\text{station}} = 10\text{ min}$ (Platform transit & Foot Overbridge navigation buffer)
- $B_{\text{profile}} = 10\text{ min}$ (Elderly or Group passenger buffer)

### 6.2 Luggage & Passenger Disqualification Rules ([`lib/engine/luggageRules.ts`](file:///d:/BestVay/lib/engine/luggageRules.ts))
- **Bike Taxis (Rapido Bike):**
  - Allowed only for `BACKPACK` and `SOLO` passengers.
  - Automatically `DISQUALIFIED` if `TROLLEY` or `MULTIPLE_BAGS` is selected.
  - Automatically `DISQUALIFIED` if `GROUP` or `SENIOR` is selected.
- **Auto Rickshaws (Rapido Auto):**
  - Allowed for `BACKPACK` and `1 TROLLEY`.
  - Automatically `DISQUALIFIED` if `2+ HEAVY BAGS` or `GROUP (>2 passengers)` is selected.
- **MMTS Suburban Rail & TSRTC Buses:**
  - Allowed for general transit, but marked `WARNING` for `SENIOR` or `GROUP` due to crowding and step-entry safety risks.

### 6.3 Feasibility Classification ([`lib/engine/feasibility.ts`](file:///d:/BestVay/lib/engine/feasibility.ts))
For each feeder option:
1. $\text{Transit Minutes} = \text{Pickup Wait} + \text{Road Duration}$
2. $\text{ETA at Station} = \text{Current Time} + \text{Transit Minutes}$
3. $\text{Available Buffer} = \text{Reference Departure} - \text{ETA at Station}$
4. **Classification:**
   - `DISQUALIFIED`: Luggage check fails OR $\text{Available Buffer} < 15\text{ min}$.
   - `WARNING`: $15\text{ min} \le \text{Available Buffer} < \text{Required Buffer}$ (Tight margin).
   - `FEASIBLE`: $\text{Available Buffer} \ge \text{Required Buffer}$ (Safe arrival).

### 6.4 Delay Hysteresis & Downstream Alerts ([`lib/engine/delay.ts`](file:///d:/BestVay/lib/engine/delay.ts))
- **Threshold for Action:** $\text{Delay} \ge 30\text{ min}$ shifts the leave-by time backward. Delays $< 30\text{ min}$ are absorbed by the safety buffer.
- **Downstream Alert ($\ge 60\text{ min}$):** Automatically generates a pre-formatted WhatsApp/SMS notice for hotel reception and calculates shifted Delhi arrival time.
- **Hysteresis Rule:** If a subsequent reading shows the train has recovered time, the earlier departure time is **not** immediately shifted forward. It requires **2 consecutive consistent improving readings** to prevent passenger stranding.
- **Stale Data Guard:** Readings older than 5 minutes or with `confidence: LOW` automatically revert to timetable fallback.

### 6.5 Leg 3 Spatial & Ranking Engine ([`lib/engine/discoveryEngine.ts`](file:///d:/BestVay/lib/engine/discoveryEngine.ts))
- **Haversine Distance:**
  $$d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$
- **Top 10 Composite Ranking Formula:**
  $$\text{Score} = (\text{Category Match} \times 40) + (\text{Rating} \times 10) - (\text{Distance Km} \times 1.5) - (\text{Traffic Delay Min} \times 1.2) - (\text{Footfall Surge Penalty})$$
  Where footfall penalty is $0$ for `LOW`, $-8$ for `MODERATE`, and $-20$ for `PEAK`.
- **Multi-Stop Day Plan Optimizer:**
  Greedy nearest-neighbor TSP solver from arrival terminal:
  $$\text{Station} \longrightarrow \text{Spot 1 (Morning)} \longrightarrow \text{Spot 2 (Afternoon)} \longrightarrow \text{Spot 3 (Sunset)}$$
  Ensures a continuous geographic loop and prevents zigzagging across Delhi's congested central corridors.

---

## 7. Backend Route Handlers (`app/api/`)

| Route | HTTP Method | Query / Body Params | Behavior & Data Source |
|---|---|---|---|
| `/api/route` | `GET` | `mode`, `originLat`, `originLon`, `destLat`, `destLon`, `raining` | Google Routes API call with 3-minute in-memory cache and calibrated IST peak lookup table fallback. Returns `duration_min`, `estimated_fare_inr`, `pickup_wait_min`. |
| `/api/weather` | `GET` | None | Open-Meteo live API for Ghatkesar coordinates (`17.456, 78.682`). 10-minute cache. Returns `is_raining`, `precipitation_mm`, `temp_c`. |
| `/api/train` | `GET` | `trainNo`, `simulatedDelay` | RapidAPI NTES live running status with timetable fallback for 12723, 12437, 22691, 12721. Returns current delay, platform, next station. |
| `/api/flights` | `GET` | `origin`, `destination`, `date` | Live/catalog schedules for HYD $\rightarrow$ DEL nonstop flights (IndiGo, Air India) with terminal numbers and fares. |
| `/api/pnr` | `GET` | `pnr` | 10-digit PNR validator. Returns confirmed train number, date, coach, berth, status (`CNF`), and chart status. |
| `/api/live-stream`| `GET` | `trainNo` | Server-Sent Events (SSE) stream emitting periodic `TELEMETRY_PULSE` packets for live train speed, next halt, and road corridor congestion. |
| `/api/trips` | `POST` | Trip JSON payload | In-memory / server sync for active trips. |
| `/api/locations` | `GET` | `q` | Geographic location lookup and geocoding for Hyderabad & Delhi hubs. |

---

## 8. Frontend UI Structure & User Flow

The application UI is orchestrated in [`app/page.tsx`](file:///d:/BestVay/app/page.tsx) with four tabbed views:
1. **Full Journey Overview (`ALL`):** Displays the complete door-to-door progression from Ghatkesar to New Delhi discovery.
2. **Leg 1: Departure & Feeder (`LEG1`):** Focuses on intake, mode toggle, luggage constraints, buffer progress bar, and ride selection cards.
3. **Leg 2: Corridor Transit (`LEG2`):** Focuses on train/flight tracking, simulated delay slider, PNR verification, and IRCTC catering.
4. **Leg 3: Destination Discovery (`LEG3`):** Focuses on station exit navigation, cloakrooms, draggable radius map, Top 10 POIs, gear outfitters, vehicle rentals, and day planner.

### Key Interactive Components
- [`LeaveHomeCountdownBanner.tsx`](file:///d:/BestVay/components/banner/LeaveHomeCountdownBanner.tsx): Fixed top banner showing a live ticking countdown to the exact minute the user must leave home.
- [`LiveTelemetryPulse.tsx`](file:///d:/BestVay/components/telemetry/LiveTelemetryPulse.tsx): Live heartbeat indicator connected to `/api/live-stream` showing simulated train location, speed, and road corridor status.
- [`OfflineVaultBanner.tsx`](file:///d:/BestVay/components/offline/OfflineVaultBanner.tsx): 1-click snapshot button that saves the complete journey state to LocalStorage so the user can access it in railway dead-zones.
- [`JourneyIntake.tsx`](file:///d:/BestVay/components/intake/JourneyIntake.tsx): Mode switcher (`RAIL` vs `AIR`), `Need to Book` vs `Ticket Confirmed` toggle, date picker, and station code copy chips (`SC`, `NDLS`).
- [`DoorToDoorComparison.tsx`](file:///d:/BestVay/components/intake/DoorToDoorComparison.tsx): Side-by-side indicative summary comparing Train 12723 (27h 15m total door-to-door, ₹850–₹2,900) vs Flight (6h 15m total door-to-door, ₹4,800–₹7,200).
- [`TrainTrackerCard.tsx`](file:///d:/BestVay/components/train/TrainTrackerCard.tsx): 10-digit PNR input, live status pill, platform badge, and simulated delay buttons (+0m, +15m, +35m, +60m).
- [`BufferBreakdownCard.tsx`](file:///d:/BestVay/components/planner/BufferBreakdownCard.tsx): Visual multi-colored progress bar depicting Base (30m), Weather (15m), Peak (15m), Station (10m), and Profile (10m).
- [`TransitOptionCard.tsx`](file:///d:/BestVay/components/planner/TransitOptionCard.tsx): Displays available buffer, leave-by time, badges (`FASTEST`, `CHEAPEST`, `SAFEST`, `RISKY`), and booking buttons (direct app deep links or Rapido QR modal).
- [`DelhiArrivalCompanionCard.tsx`](file:///d:/BestVay/components/arrival/DelhiArrivalCompanionCard.tsx): Summary arrival card showing platform-specific exit advice (Ajmeri Gate vs Paharganj) with a button jumping directly to Leg 3.
- [`Leg3DiscoveryDashboard.tsx`](file:///d:/BestVay/components/arrival/Leg3DiscoveryDashboard.tsx): Full terminal discovery suite housing station exit guidance, cloakroom finder, 9-category selector, draggable radius map, Top 10 cards, gear hub, vehicle rentals, and multi-stop day plan.

---

## 9. Test Suite & Verification

The project includes an automated test suite executed with Vitest:

```bash
npm test
```

### Passing Tests (22/22)
1. **`tests/engine.test.ts` (11 tests):**
   - Base buffer calculation (30 min base).
   - Dynamic additions for rain (+15m), peak hours (+15m), and groups (+10m).
   - Luggage constraint enforcement (trolley disqualifies bike taxi; 2+ bags disqualify auto).
   - Feasibility classification (`FEASIBLE`, `WARNING`, `DISQUALIFIED`).
   - Leave-by time mathematical correctness against short-halt reference arrival.
   - Platform-to-gate mapping for Secunderabad Junction (Bhoiguda vs Chilkalguda).
   - Delay hysteresis engine (30m threshold, 60m downstream alert, 2-reading improving hysteresis).
   - Airport buffer calculation (75m DigiYatra vs 120m standard).
   - IRCTC e-Catering halt milestones and PNR deep link generation.
   - Zero-PII offline vault serialization and retrieval.
2. **`tests/discovery.test.ts` (11 tests):**
   - Destination terminal auto-binding (NDLS vs NZM based on train number).
   - Platform number clamping (NDLS 1–16, NZM 1–7).
   - Platform-based exit resolution (Ajmeri Gate vs Paharganj walking guidance).
   - Cloakroom and locker filtering by station.
   - Haversine spherical distance calculation accuracy.
   - Draggable radius filtering (excludes POIs outside selected radius).
   - Multi-category interest filtering.
   - Composite ranking engine (top 10 sorting by footfall, traffic delay, and rating).
   - Outdoor gear shops directory filtering (rental vs purchase).
   - Vehicle rental hubs locator (EV scooters, motorcycles, cars).
   - Multi-stop day plan TSP sequencing and loop route generation.

---

## 10. Developer Commands & Run Scripts

The project features unified single-runfile launchers across all operating systems:

```bash
# Start development server
node run.mjs dev
# or on Windows:
.\run.bat dev
.\run.ps1 dev
# or on Linux/macOS:
./run.sh dev

# Run test suite
node run.mjs test
# or:
npm test

# Run full production build
node run.mjs build
# or:
npm run build

# Run check (tests + build verification)
node run.mjs check
```

---

## 11. Current Git Status & Uncommitted Changes

At the start of this handoff, the workspace has the following working modifications and untracked files ready to be reviewed or committed:

### Modified Files:
- [`app/layout.tsx`](file:///d:/BestVay/app/layout.tsx): PWA metadata, theme color, and service worker registration hook.
- [`app/page.tsx`](file:///d:/BestVay/app/page.tsx): Integration of tabbed navigation (`ALL`, `LEG1`, `LEG2`, `LEG3`), Leg 3 discovery dashboard, and live telemetry pulse.
- [`components/arrival/DelhiArrivalCompanionCard.tsx`](file:///d:/BestVay/components/arrival/DelhiArrivalCompanionCard.tsx): Quick jump link to Leg 3 Discovery Engine.
- [`components/catering/MealCateringTracker.tsx`](file:///d:/BestVay/components/catering/MealCateringTracker.tsx): Enhanced corridor halt milestones.
- [`components/intake/JourneyIntake.tsx`](file:///d:/BestVay/components/intake/JourneyIntake.tsx): Enhanced date picker and station chip handlers.
- [`lib/engine/index.ts`](file:///d:/BestVay/lib/engine/index.ts): Barrel export of Leg 3 discovery types, datasets, and engine.

### New Untracked Files:
- [`components/arrival/AttractionCard.tsx`](file:///d:/BestVay/components/arrival/AttractionCard.tsx): POI attraction card with crowd status pills and visiting windows.
- [`components/arrival/DraggableRadiusMap.tsx`](file:///d:/BestVay/components/arrival/DraggableRadiusMap.tsx): Interactive radius slider and coordinate canvas.
- [`components/arrival/GearHubSection.tsx`](file:///d:/BestVay/components/arrival/GearHubSection.tsx): Outdoor adventure & trekking gear outfitter directory.
- [`components/arrival/Leg3DiscoveryDashboard.tsx`](file:///d:/BestVay/components/arrival/Leg3DiscoveryDashboard.tsx): Master destination discovery dashboard.
- [`components/arrival/MultiStopDayPlanTimeline.tsx`](file:///d:/BestVay/components/arrival/MultiStopDayPlanTimeline.tsx): Optimized mini-itinerary timeline card.
- [`components/arrival/StationExitNavigator.tsx`](file:///d:/BestVay/components/arrival/StationExitNavigator.tsx): Interactive terminal platform and exit guide.
- [`components/arrival/VehicleRentalSection.tsx`](file:///d:/BestVay/components/arrival/VehicleRentalSection.tsx): Car and scooter rental directory.
- [`components/offline/ServiceWorkerRegistration.tsx`](file:///d:/BestVay/components/offline/ServiceWorkerRegistration.tsx): Service worker bootstrap component.
- [`lib/engine/discoveryData.ts`](file:///d:/BestVay/lib/engine/discoveryData.ts): Static database of 20+ Delhi POIs, cloakrooms, gear shops, and rentals.
- [`lib/engine/discoveryEngine.ts`](file:///d:/BestVay/lib/engine/discoveryEngine.ts): Spatial distance, ranking, and day plan optimizer.
- [`lib/engine/discoveryTypes.ts`](file:///d:/BestVay/lib/engine/discoveryTypes.ts): TypeScript types for Leg 3 engine.
- [`tests/discovery.test.ts`](file:///d:/BestVay/tests/discovery.test.ts): 11 Vitest tests for Leg 3.

---

## 12. Guidelines & Instructions for Continuing in Antigravity 2.0

When picking up this project in **Antigravity 2.0**, adhere strictly to these principles:

### 1. Respect Next.js 16 Rules (Per AGENTS.md)
- `node_modules/next/dist/docs/` contains the latest breaking changes and API specs.
- Do not import obsolete App Router APIs.
- Keep client components marked `"use client"` where state, hooks, or browser APIs (`localStorage`, `window`, `navigator`) are accessed.
- Keep engine logic pure TypeScript and importable by both client components and server route handlers.

### 2. Preserve Pure Client-Side Engine Performance
- Do not move core mathematical evaluation (buffers, feasibility, ranking, haversine distances) into backend-only APIs.
- Instant user responsiveness when dragging sliders or switching checkboxes is a non-negotiable core principle.

### 3. Maintain "Configuration Over Code"
- Never hardcode new station gates, train numbers, or buffer thresholds directly inside TS files. Add them to [`config/rules.json`](file:///d:/BestVay/config/rules.json), [`config/stations.json`](file:///d:/BestVay/config/stations.json), [`config/trains.json`](file:///d:/BestVay/config/trains.json), or [`config/providers.json`](file:///d:/BestVay/config/providers.json).

### 4. Immediate High-Priority Tasks for Antigravity 2.0
1. **Interactive Map Visual Layer:** Enhance [`DraggableRadiusMap.tsx`](file:///d:/BestVay/components/arrival/DraggableRadiusMap.tsx) with a vector map renderer (e.g. MapLibre GL or Leaflet / OpenStreetMap tiles) for visual pan/zoom.
2. **Service Worker Offline Cache:** Implement the actual `sw.js` script in [`public/sw.js`](file:///d:/BestVay/public) to cache the core application shell and timetable assets for full offline PWA execution.
3. **Live NTES / IRCTC API Credentials:** Wire real API keys via `.env.local` for production train running status in [`app/api/train/route.ts`](file:///d:/BestVay/app/api/train/route.ts).
4. **Git Commit & Tagging:** Stage and commit the uncommitted Leg 3 Discovery Engine files under a descriptive commit message (`feat(leg3): implement destination arrival, station exit navigator, and discovery engine`).

---
*End of Master Handoff Document. BestVay is fully primed for continuation in Antigravity 2.0.*
