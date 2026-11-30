// lib/universal/india-data.ts — server only.
// Loads the bundled open datasets in data/india (see data/india/README.md).
import fs from "node:fs";
import path from "node:path";

export type StationRow = [code: string, name: string, state: string, lat: number, lng: number, halts: number, intercity: number];
export type StopRow = [code: string, arrMin: number, depMin: number, day: number, km: number];
export interface TrainRow { n: string; name: string; type: string; cls: string[]; s: StopRow[] }
export type AirportRow = [iata: string, name: string, city: string, lat: number, lng: number, size: string];

const DIR = path.join(process.cwd(), "data", "india");

function load<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")) as T;
}

let cache: {
  stations: StationRow[];
  stationByCode: Map<string, StationRow>;
  trains: TrainRow[];
  /** station code -> list of [trainIndex, stopIndex] */
  stopsAt: Map<string, [number, number][]>;
  airports: AirportRow[];
} | null = null;

export function indiaData() {
  if (cache) return cache;
  const stations = load<StationRow[]>("stations.json");
  const trains = load<TrainRow[]>("trains.json");
  const airports = load<AirportRow[]>("airports.json");
  const stationByCode = new Map(stations.map((s) => [s[0], s]));
  const stopsAt = new Map<string, [number, number][]>();
  trains.forEach((t, ti) =>
    t.s.forEach((stop, si) => {
      const list = stopsAt.get(stop[0]);
      if (list) list.push([ti, si]);
      else stopsAt.set(stop[0], [[ti, si]]);
    })
  );
  cache = { stations, stationByCode, trains, stopsAt, airports };
  return cache;
}
