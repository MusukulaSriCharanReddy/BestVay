<p align="center">
  <img src="docs/assets/hero.svg" width="880" alt="bestvay — a small train gliding past hills">
</p>

<p align="center">
  Type any two places in India. BestVay finds the station, the train, when to leave home,<br>
  and the best things to do when you arrive.
</p>

<p align="center">
  <img src="docs/assets/journey.svg" width="660" alt="Home → Station → Train → Explore">
</p>

## What it does

- **Any two places.** A village, a college, an address — not a fixed route.
- **The right train.** Direct trains, or one change, ranked by total door-to-door time.
- **When to leave home.** On your travel date, with traffic, luggage and rain buffers. Rain is checked from the forecast.
- **Explore on arrival.** Real places on an interactive map with a 5–500 km radius.
- **Just describe it.** “Weekend from Pune to a waterfall within 300 km” — and it plans the rest.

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
