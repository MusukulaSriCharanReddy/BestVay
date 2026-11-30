# data/india — universal location data

Used by the server (never shipped to the browser) so BestVay works for **any** two places in India.

| File | What | Source / licence |
|---|---|---|
| `stations.json` | 8,697 railway stations: `[code, name, state, lat, lng, haltingTrains, intercityTrains]` | datameet/railways (CC0) |
| `trains.json` | 5,070 trains with halts: `{n, name, type, cls, s: [[code, arrMin, depMin, day, km]]}` | datameet/railways (CC0) |
| `airports.json` | 116 Indian airports with scheduled flights: `[iata, name, city, lat, lng, size]` | OurAirports (public domain) |

The railway timetable is a **2016 snapshot**. Train numbers, timings and halts may have changed —
the UI says so and links to IRCTC / NTES for confirmation.

Rebuild: clone `github.com/datameet/railways` and `github.com/davidmegginson/ourairports-data` into one folder, then
`python3 scripts/build-india-data.py <that-folder> data/india`.
