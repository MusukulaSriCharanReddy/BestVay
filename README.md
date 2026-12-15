<p align="center">
  <img src="docs/assets/hero.svg" width="100%" alt="BestVay — a small train gliding past hills">
</p>

# BestVay — door-to-door train trip planner for India

Type any two places in India: a village, a college, an address. BestVay finds the best station near you, the right train, exactly when to leave home, and the best things to do when you get there. It plans the whole trip, door to door, not just station to station.

**Plan the whole trip, not just the ticket.**

[![Live demo](https://img.shields.io/badge/Live-bestvay--india.vercel.app-008cff?style=flat-square)](https://bestvay-india.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev)
[![Vercel](https://img.shields.io/badge/hosted_on-Vercel-000000?style=flat-square&logo=vercel)](https://vercel.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)](LICENSE)

## Demo

https://github.com/user-attachments/assets/04030ec7-32f0-4a5c-836a-41006d44d00f

**[Download the video (MP4)](docs/assets/bestvay-promo.mp4)** · **[Try it yourself →](https://bestvay-india.vercel.app)**

## What it does

1. **Type where you are and where you're going.** Any two places in India. Two or three letters are enough (`ram` → Ramgundam · RDM).
2. **Get the whole trip.** The best station near you, a cab or auto to get there, the right train (direct or one change), and the exact minute to leave home.
3. **Explore when you arrive.** Real places on a map around your destination, a day plan built in one tap, and where to rent a bike or gear.

No sign-up and no API keys needed. Open it and plan.

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <b>Search any place</b><br><br>
      <a href="docs/assets/screen-search.png"><img src="docs/assets/screen-search.png" width="100%" alt="Station search"></a>
    </td>
    <td width="50%" valign="top">
      <b>Trip at a glance</b><br><br>
      <a href="docs/assets/screen-overview.png"><img src="docs/assets/screen-overview.png" width="100%" alt="Trip brief and when to leave"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Getting to the station</b><br><br>
      <a href="docs/assets/screen-leave-ride.png"><img src="docs/assets/screen-leave-ride.png" width="100%" alt="Leave time and ride options"></a>
    </td>
    <td width="50%" valign="top">
      <b>Trains ranked door to door</b><br><br>
      <a href="docs/assets/screen-trains.png"><img src="docs/assets/screen-trains.png" width="100%" alt="Train options"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Explore with a 5–500 km radius</b><br><br>
      <a href="docs/assets/screen-map.png"><img src="docs/assets/screen-map.png" width="100%" alt="Map"></a>
    </td>
    <td width="50%" valign="top">
      <b>Satellite view</b><br><br>
      <a href="docs/assets/screen-satellite.png"><img src="docs/assets/screen-satellite.png" width="100%" alt="Satellite"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Plan my day</b><br><br>
      <a href="docs/assets/screen-day-plan.png"><img src="docs/assets/screen-day-plan.png" width="100%" alt="Day plan"></a>
    </td>
    <td width="50%" valign="top">
      <b>What to carry and where to rent</b><br><br>
      <a href="docs/assets/screen-rentals.png"><img src="docs/assets/screen-rentals.png" width="100%" alt="Rentals"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>Would flying be faster?</b><br><br>
      <a href="docs/assets/screen-flight.png"><img src="docs/assets/screen-flight.png" width="100%" alt="Flight comparison"></a>
    </td>
    <td width="50%" valign="top">
      <b>Top places, with photos</b><br><br>
      <a href="docs/assets/screen-places.png"><img src="docs/assets/screen-places.png" width="100%" alt="Top places"></a>
    </td>
  </tr>
</table>

<sub>Taken on the live site, planning Ramagundam → Hampi.</sub>

## How it's different

Most travel apps stop at the ticket: station to station. BestVay plans the parts they leave to you.

- **Door to door, not station to station.** It starts at your home and ends at the places you'll visit, so it plans the ride to the station and the day after you arrive.
- **Trains ranked by your real travel time.** Every option is ranked by total time from your door to your destination, including the cab and the wait for a change. Sometimes the best station isn't the closest one.
- **One-change connections.** When no direct train exists, it finds the best change (45 min to 10 h layover) and tells you to book both legs.
- **It tells you when to leave home.** Spare time for traffic, gate walk, luggage and family is planned in, and rain is checked from the forecast.
- **Train vs flight, compared honestly.** Flying is shown only when it actually saves time, door to door.
- **The trip continues after the train.** A 5–500 km explorer with satellite view, a one-tap day plan in the best order, and gear and vehicle rentals based on the terrain (snow, hills, beach or city).
- **Just describe it.** "Weekend from Pune to a waterfall within 300 km" turns into a planned trip.
- **Works for anywhere.** No fixed routes: 8,697 stations, 5,070 trains and 116 airports are bundled with the app.

## How the whole trip is planned

```mermaid
flowchart LR
  A[Your two places] --> B[Geocode<br/>Nominatim · Photon · offline]
  B --> C[Stations near each end]
  C --> D[Direct + one-change trains]
  D --> E[Rank by door-to-door time]
  E --> F[Leave-home time<br/>traffic · bags · rain]
  E --> G{Flight faster?}
  F --> H[Trip brief]
  E --> I[Explore destination<br/>5–500 km · day plan · rentals]
```

The trip engine lives in plain TypeScript functions under `lib/universal/`, so it can be tested without the UI.

## Tech stack

| Layer | Tools |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, Lucide icons, Lato font |
| Maps | Leaflet + OpenStreetMap, Esri World Imagery (satellite), Google Maps JS (optional) |
| Data | Bundled JSON: stations, trains, airports, sights |
| Live APIs | Nominatim, Photon, Wikipedia, Overpass, Open-Meteo |
| AI (optional) | Gemini, for the trip brief and plain-language search (rule-based fallback without a key) |
| Quality | Vitest, TypeScript strict |
| Hosting | Vercel |

## Getting started

```bash
git clone https://github.com/MusukulaSriCharanReddy/BestVay.git
cd BestVay
pnpm install
pnpm dev            # http://localhost:3000
```

On Windows you can just double-click `run.bat`.

Checks:

```bash
pnpm test           # engine tests
pnpm build          # production build
```

Optional keys go in `.env.local` (see `.env.example`). Everything works without them.

| Key | Adds |
|---|---|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps instead of OpenStreetMap |
| `GEMINI_API_KEY` | Smarter trip brief and plain-language search |

## Project at a glance

| | |
|---|---|
| Stations | 8,697 |
| Trains | 5,070 |
| Airports | 116 |
| Trip legs planned | 3 (home → station, train, explore) |
| Code | ~12,000 lines of TypeScript |

```
app/              page + API routes (corridor, places, weather, ai)
components/       UI, grouped by trip leg
lib/universal/    the trip engine: places, stations, trains, sights, dates
data/india/       stations, trains, airports, sights
tests/            engine tests
```

## Data and credits

- **Railway timetable:** [datameet/railways](https://github.com/datameet/railways) (CC0). This is a 2016 snapshot, so always confirm timings on IRCTC or NTES before you travel.
- **Airports:** [OurAirports](https://ourairports.com) (public domain).
- **Places and photos:** Wikipedia and Wikidata (CC BY-SA), and © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL).
- **Search:** Nominatim and Photon, built on OpenStreetMap.
- **Satellite imagery:** Esri World Imagery (Esri, Maxar, Earthstar Geographics).
- **Weather:** [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
- **Font:** Lato (SIL Open Font License).

BestVay is not affiliated with Indian Railways, IRCTC, Uber, Ola, Royal Brothers or Zoomcar. Booking buttons only open their websites.

## Security

Please don't open a public issue for security problems. See [SECURITY.md](SECURITY.md) for how to report one privately.

## License

[MIT](LICENSE) © 2026 Sri Charan Reddy Musukula
