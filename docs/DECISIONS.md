# BestVay Architecture Decision Record (ADR)

**Project:** BestVay (Smart Trip Planner)  
**Corridor:** Ghatkesar → Secunderabad Junction → New Delhi  
**Status:** Approved & Formally Adopted  
**Date:** 07 October 2026  

---

## 1. Decision O-01 & Proposal P-01: Execution Engine Location
- **Decision:** **Adopt Proposal P-01.** The core journey decision engine (buffer calculation, luggage constraints, feasibility classification, leave-by times, and deep-link generation) runs in pure TypeScript on the client/device. A thin backend (Next.js server routes in V1, FastAPI in V2+) supplies live facts (traffic route durations, train status, weather).
- **Rationale:** 
  1. Guarantees zero latency on user interactions (e.g. changing luggage immediately updates feasibility without network roundtrip).
  2. Enables offline-first operation (PWA vault in V2).
  3. Avoids maintaining duplicated rule logic in two languages.
  4. Keeps external API keys securely encapsulated on the server.

---

## 2. Decision O-07 & Proposals P-02 through P-05

### P-02: Simulated Delay Demo Mode in V1
- **Decision:** Adopt P-02. V1 includes a visible "Demo mode" simulated train delay slider (+0m, +15m, +35m, +60m) alongside timetable fallback to prove downstream buffer adjustments, while V2 introduces real-time poller sync.

### P-03: Boarding Station Arrival Time as Buffer Reference
- **Decision:** Adopt P-03 (Correction C2). For trains with a short station halt (< 10 minutes, such as Telangana Express 12723 with a 5-minute halt at SC: arr 06:20 / dep 06:25), the reference cutoff time is the **scheduled arrival at the boarding station (06:20)**, minus safety platform margins, not the departure time.

### P-04: Senior & Group Public Transit Constraints
- **Decision:** Adopt P-04. The senior/group profile adds a +10 minute station/walking allowance and marks public transit (crowded MMTS / buses) down to `WARNING` or `DISQUALIFIED` to prioritize safety.

### P-05: Delay Propagation & Hysteresis
- **Decision:** Adopt P-05. A verified train delay $\ge 30$ minutes shifts the leave-by time later. A delay $\ge 60$ minutes triggers downstream guidance (hotel late arrival notice, Delhi ETA). Improving readings (train recovering time) only move leave-by earlier after two consecutive consistent readings to prevent hazardous flip-flopping.

---

## 3. Configuration Over Code (Principle 2)
- **Decision:** All buffer constants, peak windows, station gates, train schedules, and provider templates must live in externalized JSON configuration files in `/config` (`rules.json`, `stations.json`, `trains.json`, `providers.json`), rather than hardcoded in TypeScript functions.
