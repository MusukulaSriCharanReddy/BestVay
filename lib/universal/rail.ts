// lib/universal/rail.ts — server only.
// Universal rail engine: nearest stations + direct-train search between ANY two points in India,
// using the open datameet timetable (data/india/trains.json).
import { calculateDistanceKm, type ResolvedHub } from "@/lib/geocoding";
import { indiaData, type StationRow } from "./india-data";
import type { TrunkTrain } from "./types";
import { roadMinutes } from "./road";

const TYPE_LABEL: Record<string, string> = {
  SF: "Superfast",
  EXP: "Express",
  MAIL: "Mail",
  RAJ: "Rajdhani",
  SHTB: "Shatabdi",
  JSHTB: "Jan Shatabdi",
  DRNT: "Duronto",
  GR: "Garib Rath",
  DUR: "Duronto",
  PASS: "Passenger",
  MEMU: "MEMU",
  DEMU: "DEMU",
  SKR: "Sampark Kranti",
  TOY: "Toy Train",
};

export { roadMinutes };

export function stationToHub(s: StationRow, lat: number, lng: number): ResolvedHub {
  return {
    code: s[0],
    name: s[1],
    type: "RAIL",
    lat: s[3],
    lng: s[4],
    state: s[2],
    city: s[1],
    category: s[6] >= 40 ? "Major" : s[6] >= 8 ? "Medium" : "Halt",
    distanceKm: calculateDistanceKm(lat, lng, s[3], s[4]),
  };
}

/** Stations (with at least one halting train) near a point, nearest first. */
export function nearestStations(lat: number, lng: number, maxKm = 50, minCount = 4, cap = 40) {
  const { stations } = indiaData();
  const withDist = stations
    .filter((s) => s[5] > 0)
    .map((s) => ({ s, d: calculateDistanceKm(lat, lng, s[3], s[4]) }))
    .sort((a, b) => a.d - b.d);
  let list = withDist.filter((x) => x.d <= maxKm);
  if (list.length < minCount) list = withDist.filter((x) => x.d <= 250).slice(0, 15);
  return list.slice(0, cap);
}

/** The station a traveller would most likely use near a point (bigger stations win within reason). */
export function bestStationNear(lat: number, lng: number): ResolvedHub | null {
  const near = nearestStations(lat, lng, 60, 1, 60);
  if (!near.length) return null;
  const scored = near
    .map((x) => ({ ...x, score: Math.log2(1 + x.s[6]) * 6 - x.d }))
    .sort((a, b) => b.score - a.score);
  return stationToHub(scored[0].s, lat, lng);
}

function fmtClock(totalMin: number): string {
  const m = ((totalMin % 1440) + 1440) % 1440;
  let h = Math.floor(m / 60);
  const mm = m % 60;
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${ap}`;
}

interface Leg {
  ti: number;
  fromIdx: number;
  toIdx: number;
  /** absolute minutes since day-1 00:00 of the train's own run */
  dep: number;
  arr: number;
}

function legToTrain(leg: Leg, boardKm?: number, alightKm?: number): TrunkTrain {
  const { trains, stationByCode } = indiaData();
  const t = trains[leg.ti];
  const from = t.s[leg.fromIdx];
  const to = t.s[leg.toIdx];
  const ride = leg.arr - leg.dep;
  const dayOffset = Math.floor(leg.arr / 1440) - Math.floor(leg.dep / 1440);
  const fromSt = stationByCode.get(from[0]);
  const toSt = stationByCode.get(to[0]);
  return {
    number: t.n,
    name: t.name,
    originHubCode: from[0],
    destHubCode: to[0],
    originLat: fromSt?.[3],
    originLng: fromSt?.[4],
    destLat: toSt?.[3],
    destLng: toSt?.[4],
    originName: stationByCode.get(from[0])?.[1] ?? from[0],
    destName: stationByCode.get(to[0])?.[1] ?? to[0],
    departureTime: fmtClock(from[2]),
    arrivalTime: fmtClock(to[1]) + (dayOffset > 0 ? ` (+${dayOffset}d)` : ""),
    durationMin: ride,
    durationHours: Math.round((ride / 60) * 10) / 10,
    distanceKm: Math.max(0, to[4] - from[4]),
    platform: "",
    classes: t.cls.length ? t.cls : ["GEN"],
    daysOfRun: "",
    type: TYPE_LABEL[t.type] || t.type || "Train",
    boardingDistanceKm: boardKm,
    alightingDistanceKm: alightKm,
  };
}

const SLOW = new Set(["PASS", "MEMU", "DEMU"]);

export interface TrainSearchInput {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  originTerrain?: number;
  destTerrain?: number;
  limit?: number;
}

/**
 * Trains between ANY two points: direct trains first, plus one-change connections
 * (via a common halt, 45 min – 10 h layover) when direct options are scarce.
 * Ranked by door-to-door time (road + train + layover + road).
 */
export function searchDirectTrains({
  origin,
  destination,
  originTerrain = 1,
  destTerrain = 1,
  limit = 10,
}: TrainSearchInput): TrunkTrain[] {
  const { trains, stopsAt, stationByCode } = indiaData();
  const oCands = nearestStations(origin.lat, origin.lng);
  const dCands = nearestStations(destination.lat, destination.lng);
  const oDist = new Map(oCands.map((x) => [x.s[0], x.d]));
  const dDist = new Map(dCands.map((x) => [x.s[0], x.d]));

  type Option = { score: number; train: TrunkTrain; key: string };
  const options = new Map<string, Option>();
  const keep = (o: Option) => {
    const prev = options.get(o.key);
    if (!prev || prev.score > o.score) options.set(o.key, o);
  };

  // ---------- 1. direct trains ----------
  // Also remember every leg that leaves the origin area (for connections).
  const outLegs: { leg: Leg; oKm: number; oRoad: number }[] = [];
  for (const { s: os, d: od } of oCands) {
    const hits = stopsAt.get(os[0]);
    if (!hits) continue;
    const oRoad = roadMinutes(od, originTerrain);
    for (const [ti, si] of hits) {
      const t = trains[ti];
      const from = t.s[si];
      if (from[2] < 0) continue; // terminates here
      const dep = (from[3] - 1) * 1440 + from[2];
      for (let j = si + 1; j < t.s.length; j++) {
        const to = t.s[j];
        if (to[1] < 0) continue;
        const arr = (to[3] - 1) * 1440 + to[1];
        if (arr - dep <= 0 || arr - dep > 4 * 1440) continue;
        const leg: Leg = { ti, fromIdx: si, toIdx: j, dep, arr };
        const ddKm = dDist.get(to[0]);
        if (ddKm !== undefined) {
          const dRoad = roadMinutes(ddKm, destTerrain);
          const door = oRoad + (arr - dep) + dRoad;
          const train = { ...legToTrain(leg, od, ddKm), doorToDoorMin: door };
          keep({ key: t.n, score: door + (SLOW.has(t.type) ? 20 : 0), train });
        } else {
          outLegs.push({ leg, oKm: od, oRoad });
        }
      }
    }
  }

  // ---------- 2. one-change connections ----------
  const directCount = options.size;
  const directNumbers = new Set(options.keys());
  const bestDirectDoor = Math.min(...[...options.values()].map((o) => o.train.doorToDoorMin ?? Infinity));
  if (directCount < 4) {
    // best arriving legs per interchange station (keep a few distinct trains)
    const arriveAt = new Map<string, { leg: Leg; oKm: number; oRoad: number; cost: number }[]>();
    for (const x of outLegs) {
      const station = trains[x.leg.ti].s[x.leg.toIdx][0];
      const st = stationByCode.get(station);
      if (!st || st[6] < 5) continue; // only change at stations with decent intercity service
      const cost = x.oRoad + (x.leg.arr - x.leg.dep);
      const list = arriveAt.get(station) ?? [];
      list.push({ ...x, cost });
      list.sort((a, b) => a.cost - b.cost);
      if (list.length > 4) list.pop();
      arriveAt.set(station, list);
    }

    for (const { s: ds, d: dd } of dCands) {
      const hits = stopsAt.get(ds[0]);
      if (!hits) continue;
      const dRoad = roadMinutes(dd, destTerrain);
      for (const [ti, sj] of hits) {
        const t = trains[ti];
        const to = t.s[sj];
        if (to[1] < 0) continue;
        const arr2 = (to[3] - 1) * 1440 + to[1];
        for (let i = 0; i < sj; i++) {
          const from = t.s[i];
          if (from[2] < 0 || oDist.has(from[0])) continue;
          const firsts = arriveAt.get(from[0]);
          if (!firsts) continue;
          const dep2 = (from[3] - 1) * 1440 + from[2];
          const ride2 = arr2 - dep2;
          if (ride2 <= 0 || ride2 > 4 * 1440) continue;
          for (const f of firsts) {
            // a change only makes sense if it is genuinely different and faster than going direct
            if (trains[f.leg.ti].n === t.n || directNumbers.has(t.n)) continue;
            // assume trains run daily: wait until the next departure clock time
            const wait = (((from[2] - (f.leg.arr % 1440)) % 1440) + 1440) % 1440;
            if (wait < 45 || wait > 600) continue;
            const ride1 = f.leg.arr - f.leg.dep;
            const total = ride1 + wait + ride2;
            const door = f.oRoad + total + dRoad;
            if (door >= bestDirectDoor - 30) continue;
            const leg1 = legToTrain(f.leg, f.oKm, undefined);
            const leg2 = legToTrain({ ti, fromIdx: i, toIdx: sj, dep: dep2, arr: arr2 }, undefined, dd);
            const startClock = trains[f.leg.ti].s[f.leg.fromIdx][2];
            const endAbs = startClock + total;
            const dayOffset = Math.floor(endAbs / 1440);
            const changeName = stationByCode.get(from[0])?.[1] ?? from[0];
            keep({
              key: `${leg1.number}+${leg2.number}`,
              score: door + 60,
              train: {
                number: `${leg1.number} + ${leg2.number}`,
                name: `${leg1.name} → ${leg2.name}`,
                originHubCode: leg1.originHubCode,
                destHubCode: leg2.destHubCode,
                originLat: leg1.originLat,
                originLng: leg1.originLng,
                destLat: leg2.destLat,
                destLng: leg2.destLng,
                originName: leg1.originName,
                destName: leg2.destName,
                departureTime: leg1.departureTime,
                arrivalTime: fmtClock(endAbs) + (dayOffset > 0 ? ` (+${dayOffset}d)` : ""),
                durationMin: total,
                durationHours: Math.round((total / 60) * 10) / 10,
                distanceKm: (leg1.distanceKm ?? 0) + (leg2.distanceKm ?? 0),
                platform: "",
                classes: leg1.classes.filter((c) => leg2.classes.includes(c)).length
                  ? leg1.classes.filter((c) => leg2.classes.includes(c))
                  : leg1.classes,
                daysOfRun: "",
                type: "1 change",
                boardingDistanceKm: f.oKm,
                alightingDistanceKm: dd,
                doorToDoorMin: door,
                changeAt: { code: from[0], name: changeName, waitMin: wait },
                legs: [leg1, leg2],
              },
            });
          }
        }
      }
    }
  }

  // Direct trains first when they are competitive; connections fill the gaps.
  const all = [...options.values()].sort((a, b) => a.score - b.score);
  const seenChange = new Map<string, number>();
  const picked: TrunkTrain[] = [];
  for (const o of all) {
    if (o.train.changeAt) {
      // avoid 10 near-identical connections through the same pair of trains' station
      const k = o.train.changeAt.code + o.train.legs![0].number;
      const n = seenChange.get(k) ?? 0;
      if (n >= 1) continue;
      seenChange.set(k, n + 1);
    }
    picked.push(o.train);
    if (picked.length >= limit) break;
  }
  return picked;
}
