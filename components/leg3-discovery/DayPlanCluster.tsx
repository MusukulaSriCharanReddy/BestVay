// components/leg3-discovery/DayPlanCluster.tsx
// Day planner: always visible. Pick places (or let BestVay pick), and it orders them to avoid
// backtracking, times each visit from your arrival, and opens the whole loop in Google Maps.
"use client";

import React from "react";
import { CalendarDays, Clock, MapPin, Navigation, Sparkles, Trash2, X, Car, Flag } from "lucide-react";
import type { NationalCategory, NationalPOI } from "@/lib/data/national-pois";
import { calculateDistanceKm } from "@/lib/geocoding";
import { parseClock } from "@/lib/universal/dates";

export const DAY_PLAN_MAX = 5;

const VISIT_MIN: Record<NationalCategory, number> = {
  "Historical & Heritage": 90,
  "Museums & Galleries": 75,
  "Nature & Parks": 75,
  "Spiritual & Religious": 45,
  "Markets & Street Bazaars": 60,
  "Food Streets & Culinary": 60,
  "Outdoor & Adventure": 120,
  "Art & Cultural Centers": 60,
  "Modern City & Nightlife": 60,
};

function travelMin(km: number) {
  return Math.round(((km * 1.3) / 25) * 60 + 5);
}
function clock(min: number) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  let h = Math.floor(m / 60);
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${String(m % 60).padStart(2, "0")} ${ap}`;
}
function dur(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
}

interface DayPlanClusterProps {
  selectedPlaces: NationalPOI[];
  stationCode: string;
  stationName: string;
  stationLat: number;
  stationLng: number;
  /** Train arrival clock, e.g. "10:35 AM" — the plan starts an hour after it */
  arrivalClock?: string | null;
  canAutoPlan?: boolean;
  onAutoPlan?: () => void;
  onRemovePlace: (placeId: string) => void;
  onClearPlan: () => void;
}

export function DayPlanCluster({
  selectedPlaces,
  stationCode,
  stationName,
  stationLat,
  stationLng,
  arrivalClock,
  canAutoPlan = true,
  onAutoPlan,
  onRemovePlace,
  onClearPlan,
}: DayPlanClusterProps) {
  // Start: an hour after arrival if that's a sensible daytime start, otherwise 9 AM
  const arr = arrivalClock ? parseClock(arrivalClock.replace(/\s*\(\+\d+d\)$/, "")) : null;
  const startsAfterArrival = arr != null && arr >= 5 * 60 && arr <= 15 * 60;
  const startMin = startsAfterArrival ? Math.ceil((arr! + 60) / 15) * 15 : 9 * 60;

  // Order stops nearest-next from the station (no backtracking)
  const remaining = [...selectedPlaces];
  const ordered: { poi: NationalPOI; legKm: number; legMin: number; arrive: number; leave: number }[] = [];
  let lat = stationLat;
  let lng = stationLng;
  let t = startMin;
  while (remaining.length) {
    let bi = 0;
    let bd = Infinity;
    remaining.forEach((p, i) => {
      const d = calculateDistanceKm(lat, lng, p.coordinates.lat, p.coordinates.lng);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    const poi = remaining.splice(bi, 1)[0];
    const legMin = travelMin(bd);
    const arrive = t + legMin;
    const leave = arrive + (VISIT_MIN[poi.category] ?? 60);
    ordered.push({ poi, legKm: bd, legMin, arrive, leave });
    t = leave;
    lat = poi.coordinates.lat;
    lng = poi.coordinates.lng;
  }
  const backKm = ordered.length ? calculateDistanceKm(lat, lng, stationLat, stationLng) : 0;
  const backMin = ordered.length ? travelMin(backKm) : 0;
  const endMin = t + backMin;

  const mapsUrl = ordered.length
    ? `https://www.google.com/maps/dir/?api=1&origin=${stationLat},${stationLng}&destination=${stationLat},${stationLng}` +
      `&waypoints=${encodeURIComponent(ordered.map((o) => `${o.poi.coordinates.lat},${o.poi.coordinates.lng}`).join("|"))}&travelmode=driving`
    : "";

  return (
    <div className="bv-card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-black text-ink">Your day plan</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {ordered.length
                ? `${ordered.length} stop${ordered.length > 1 ? "s" : ""} · ${clock(startMin)} – ${clock(endMin)} · back at ${stationName}`
                : `Add up to ${DAY_PLAN_MAX} places with + below, or let BestVay plan it.`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAutoPlan && (
            <button
              type="button"
              onClick={onAutoPlan}
              disabled={!canAutoPlan}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-brand-100 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {ordered.length ? "Re-plan for me" : "Plan my day"}
            </button>
          )}
          {ordered.length > 0 && (
            <>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-ink transition hover:border-brand-300 hover:text-brand-600"
              >
                <Navigation className="h-3.5 w-3.5" /> Open route in Google Maps
              </a>
              <button
                type="button"
                onClick={onClearPlan}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:text-red-600"
                title="Clear plan"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {ordered.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-500">
          <MapPin className="mx-auto mb-2 h-6 w-6 text-slate-300" />
          Tap <b className="text-ink">+</b> on any place in the map list or the top places, and your day appears here — in the best order,
          with times.
        </div>
      ) : (
        <ol className="relative p-5">
          {/* start */}
          <li className="flex gap-3 pb-4">
            <TimelineDot icon={<Flag className="h-3.5 w-3.5" />} />
            <div className="min-w-0">
              <p className="text-sm font-black text-ink">
                {clock(startMin)} · Start at {stationName} ({stationCode})
              </p>
              <p className="text-xs text-slate-500">
                {startsAfterArrival ? `An hour after your train arrives (${arrivalClock?.replace(/\s*\(\+\d+d\)$/, "")})` : "A fresh morning start"}
              </p>
            </div>
          </li>

          {ordered.map((o, i) => (
            <React.Fragment key={o.poi.id}>
              <li className="flex gap-3 pb-2 pl-0.5">
                <span className="flex w-7 justify-center">
                  <span className="h-full w-px bg-slate-200" />
                </span>
                <p className="flex items-center gap-1 py-1 text-[11px] text-slate-500">
                  <Car className="h-3 w-3" /> {dur(o.legMin)} · {o.legKm.toFixed(1)} km
                </p>
              </li>
              <li className="bv-row-in flex gap-3 pb-2" style={{ animationDelay: `${i * 60}ms` }}>
                <TimelineDot label={String(i + 1)} active />
                <div className="flex min-w-0 flex-1 items-start justify-between gap-2 rounded-xl border border-slate-200 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-ink">{o.poi.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {clock(o.arrive)} – {clock(o.leave)}
                      </span>
                      <span>· {o.poi.category}</span>
                    </p>
                    {o.poi.optimalWindow && o.poi.optimalWindow !== "Check local timings" && (
                      <p className="mt-1 text-[11px] text-slate-500">{o.poi.optimalWindow}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePlace(o.poi.id)}
                    className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-ink"
                    aria-label={`Remove ${o.poi.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            </React.Fragment>
          ))}

          <li className="flex gap-3 pb-2 pl-0.5">
            <span className="flex w-7 justify-center">
              <span className="h-full w-px bg-slate-200" />
            </span>
            <p className="flex items-center gap-1 py-1 text-[11px] text-slate-500">
              <Car className="h-3 w-3" /> {dur(backMin)} · {backKm.toFixed(1)} km
            </p>
          </li>
          <li className="flex gap-3">
            <TimelineDot icon={<Flag className="h-3.5 w-3.5" />} />
            <p className="text-sm font-black text-ink">
              {clock(endMin)} · Back at {stationName}
            </p>
          </li>
        </ol>
      )}
    </div>
  );
}

function TimelineDot({ label, icon, active }: { label?: string; icon?: React.ReactNode; active?: boolean }) {
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
        active ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-500"
      }`}
    >
      {label ?? icon}
    </span>
  );
}
