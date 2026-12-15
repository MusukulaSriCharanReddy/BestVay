<p align="center">
  <img src="docs/assets/hero.svg" width="880" alt="bestvay — a small train gliding past hills">
</p>

<p align="center">
  Type any two places in India. BestVay finds the station, the train, when to leave home,<br>
  and the best things to do when you arrive.
</p>

<p align="center">
  <a href="https://bestvay-india.vercel.app"><b>Try it live →</b></a>
</p>

## 40-second tour

<p align="center">
  <img src="docs/assets/bestvay-demo.gif" width="880" alt="BestVay demo: search, trains, map, satellite view and day plan">
</p>
<p align="center"><sub><a href="docs/assets/bestvay-demo.mp4">Watch in full quality (MP4)</a></sub></p>

<p align="center">
  <img src="docs/assets/journey.svg" width="660" alt="Home → Station → Train → Explore">
</p>

## What it does

- **Any two places.** A village, a college, an address — not a fixed route.
- **The right train.** Direct trains, or one change, ranked by total door-to-door time.
- **When to leave home.** On your travel date, with traffic, luggage and rain buffers. Rain is checked from the forecast.
- **Explore on arrival.** Real places on an interactive map with a 5–500 km radius.
- **Just describe it.** “Weekend from Pune to a waterfall within 300 km” — and it plans the rest.

## Features

### 1 · Search any two places
Type two or three letters — stations show up with their codes (`ram` → Ramgundam · RDM).

<img src="docs/assets/screen-search.jpg" alt="Station search with codes">

### 2 · Your trip at a glance
A short brief, exactly when to leave home, and a live countdown.

<img src="docs/assets/screen-overview.jpg" alt="Trip brief and leave-by time">

### 3 · Getting to the station
Spare time for traffic, weather and bags — and cabs, autos and buses compared.

<img src="docs/assets/screen-leave-ride.jpg" alt="When to leave and ride options">

### 4 · Real trains
Direct or one change, ranked by total door-to-door time, with a Book on IRCTC button.

<img src="docs/assets/screen-trains.jpg" alt="Train options">

### 5 · Would flying be faster?

<img src="docs/assets/screen-flight.jpg" width="640" alt="Flight comparison">

### 6 · Explore around your destination
Slide from 5 km to 500 km, or switch to satellite view.

<table>
  <tr>
    <td><img src="docs/assets/screen-map.jpg" alt="Map with radius and places"></td>
    <td><img src="docs/assets/screen-satellite.jpg" alt="Satellite view"></td>
  </tr>
</table>

### 7 · Plan your day, then pack and rent

<table>
  <tr>
    <td><img src="docs/assets/screen-day-plan.jpg" alt="Day plan timeline"></td>
    <td><img src="docs/assets/screen-rentals.jpg" alt="What to carry and rentals"></td>
  </tr>
</table>

### 8 · Top places, with photos

<img src="docs/assets/screen-places.jpg" width="640" alt="Top places">

## Run it

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm test
```

On Windows you can just double-click `run.bat`.

Optional keys go in `.env.local` (see `.env.example`):

| Key | Adds |
|---|---|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps instead of OpenStreetMap |
| `GEMINI_API_KEY` | Smarter trip brief and plain-language search |

Everything works without them.

## Inside

```
app/              page + API routes (corridor, places, weather, ai)
components/       UI, grouped by trip leg
lib/universal/    the engine: places, stations, trains, sights, dates
data/india/       stations, trains, airports, sights
```

## Data

Railway timetable from [datameet](https://github.com/datameet/railways) (CC0, 2016 snapshot — confirm on IRCTC before you travel) ·
airports from [OurAirports](https://ourairports.com) · places from Wikipedia, Wikidata and © OpenStreetMap contributors · weather from Open-Meteo.

<sub>MIT licensed · built by <a href="https://github.com/MusukulaSriCharanReddy">Charan</a></sub>
