# BestVay — Intelligent Multimodal Travel Assistant

> Real-time journey orchestration across the **Ghatkesar → Secunderabad → New Delhi** transit corridor.

[![Live App](https://img.shields.io/badge/Live-phase--1--bestvay.vercel.app-blue?style=flat&logo=vercel)](https://phase-1-bestvay.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-phase--1--bestvay-181717?style=flat&logo=github)](https://github.com/MusukulaSriCharanReddy/phase-1-bestvay)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat&logo=next.js)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)

BestVay is a multimodal corridor trip planner designed to eliminate missed transit connections. Instead of treating first-mile feeder transport and long-distance trunk transit as disconnected events, BestVay dynamically synchronizes road commutes from suburban Ghatkesar with long-distance rail schedules departing from Secunderabad Junction (SC).

**Live Application:** [https://phase-1-bestvay.vercel.app/](https://phase-1-bestvay.vercel.app/)

---

## Overview & Architecture

The system operates across two core journey legs:

1. **Leg 1 (Feeder Transit):** Ghatkesar → Secunderabad Junction (SC)
   - Evaluates on-demand rides (Uber Auto, Rapido Cab, Rapido Bike) and public transit (MMTS Local Trains, TSRTC City Buses).
   - Enforces dynamic safety buffers, pickup latency, and luggage eligibility rules.
2. **Leg 2 (Trunk Journey):** Secunderabad Junction → New Delhi / Hazrat Nizamuddin (`NDLS` / `NZM`)
   - Tracks long-distance express services, schedules, gate entrances, intermediate meal halts, and delay status.
   - Back-propagates trunk delays into feeder departure deadlines.

---

## Core Features

### Leg 1: Feeder Orchestration (Ghatkesar → Secunderabad)
- **Luggage & Passenger Engine:** Instant mode disqualification based on passenger luggage constraints (e.g., trolleys eliminate bike taxis; multi-bag configurations disqualify auto-rickshaws).
- **Dynamic Safety Buffer Engine:** Computes an adaptive departure buffer:
  $$\text{Total Buffer} = \text{Base (30m)} + \text{Weather (0--15m)} + \text{Station Gate (10m)} + \text{Party Size (10m)}$$
- **Multimodal Evaluation Matrix:** Ranks transit options with algorithmic tags: `FASTEST`, `CHEAPEST`, `SAFEST`, and `RISKY`.
- **Cross-Platform Booking Dispatcher:**
  - Desktop: Intercepts mobile-only deep links (e.g., Rapido) to display QR/web modal fallbacks or route to web options (`m.uber.com`).
  - Mobile: Deep-linking directly into native booking applications.

### Leg 2: Trunk Travel (Secunderabad → New Delhi)
- **Multi-Train Timetable Selector:** Instant switching between key corridor trains:
  - `12723` — Telangana Express (Dep: 06:25 AM | SC → NDLS)
  - `12437` — Secunderabad Rajdhani Express (Dep: 12:45 PM | SC → NZM)
  - `22691` — SBC–NZM Rajdhani Express (Dep: 07:15 AM | SC → NZM)
  - `12721` — Dakshin Express (Dep: 11:25 PM | SC → NZM)
- **Platform & Gate Drop-Off Optimizer:**
  - Maps platform assignments to physical station entrances:
    - **Platforms 1–5:** Bhoiguda Entrance (Main Side)
    - **Platforms 6–10:** Chilkalguda Entrance (Rear Side)
  - Directs feeder cabs to drop off on the correct station side, preventing 15+ minute pedestrian overbridge bottlenecks.
- **Interactive Halt & IRCTC e-Catering Tracker:**
  - Chronological intermediate milestone view (Kazipet, Balharshah, Nagpur, Bhopal, Jhansi, Agra).
  - Meal ordering shortcuts directly linked to IRCTC e-Catering for major lunch and dinner halts.
- **Booking Hand-Off & One-Tap Chips:**
  - One-click station code copy chips (`SC`, `NDLS`) for quick IRCTC searches.
  - Date-parameterized Google Flights integration (`HYD` → `DEL`).

---

## Backend API Routes

BestVay runs dedicated Next.js API routes with in-memory caching and fallback baselines:

### 1. `/api/train` — Train Status & Platform Allocation
- **Live Endpoint:** `https://phase-1-bestvay.vercel.app/api/train?trainNo=12723`
- **Query Parameter:** `trainNo` (e.g., `12723`, `12437`)
- **Cache:** 5-minute TTL in-memory cache.
- **Functionality:** Queries real-time NTES / RapidAPI status; falls back to verified station timetables during upstream outages.
- **Sample Response:**
  ```json
  {
    "data": {
      "trainNumber": "12723",
      "trainName": "Telangana Express",
      "sourceStation": "SC",
      "destStation": "NDLS",
      "scheduledDeparture": "06:25",
      "delayMin": 0,
      "expectedDeparture": "06:25",
      "platform": "1",
      "status": "ON_TIME"
    },
    "meta": {
      "source": "cached_timetable",
      "fetched_at": "2026-10-06T05:12:00.000Z",
      "age_s": 0,
      "stale": false
    }
  }
