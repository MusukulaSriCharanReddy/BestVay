// components/leg2-trunk/FlightAlternativeCard.tsx
// Honest flight comparison: door-to-door estimate vs the train, a real flight search link,
// and "Plan with flight" which works out when to leave for the airport.
"use client";

import React from "react";
import { Plane, ExternalLink, Clock, Check } from "lucide-react";
import { ResolvedHub, calculateDistanceKm } from "@/lib/geocoding";
import { roadMinutes } from "@/lib/universal/road";
import { clock24To12 } from "@/lib/universal/dates";

const CHECKIN_MIN = 120; // airlines ask you to report ~2 h before domestic departures
const ARRIVAL_MIN = 30; // deplane + baggage

function fmt(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

interface FlightAlternativeCardProps {
  sourceAirHub: ResolvedHub | null;
  destAirHub: ResolvedHub | null;
  /** Door-to-door minutes of the selected train (null when there is no train) */
  railDoorMin?: number | null;
  travelDate?: string;
  /** "HH:MM" 24-hour, from the time picker */
  flightClock: string;
  onFlightClockChange: (hhmm: string) => void;
  onSelectFlightMode?: () => void;
  isFlightModeActive?: boolean;
  /** kept for older callers */
  railDurationHours?: number;
}

export function FlightAlternativeCard({
  sourceAirHub,
  destAirHub,
  railDoorMin,
  travelDate,
  flightClock,
  onFlightClockChange,
  onSelectFlightMode,
  isFlightModeActive = false,
}: FlightAlternativeCardProps) {
  if (!sourceAirHub || !destAirHub || sourceAirHub.code === destAirHub.code) return null;

  const airKm = calculateDistanceKm(sourceAirHub.lat, sourceAirHub.lng, destAirHub.lat, destAirHub.lng);
  const flightMin = Math.round((airKm / 700) * 60 + 35);
  const toAirport = roadMinutes(sourceAirHub.distanceKm);
  const fromAirport = roadMinutes(destAirHub.distanceKm);
  const doorMin = toAirport + CHECKIN_MIN + flightMin + ARRIVAL_MIN + fromAirport;
  const diff = railDoorMin ? railDoorMin - doorMin : null;

  const q = `Flights from ${sourceAirHub.code} to ${destAirHub.code}${travelDate ? ` on ${travelDate}` : ""}`;
  const searchUrl = `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=INR&hl=en`;

  return (
    <div className={`bv-card overflow-hidden ${isFlightModeActive ? "ring-2 ring-brand-300" : ""}`}>
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Plane className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-black text-ink">
              Fly instead? {sourceAirHub.code} → {destAirHub.code}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {sourceAirHub.city || sourceAirHub.name} ({Math.round(sourceAirHub.distanceKm)} km from start) →{" "}
              {destAirHub.city || destAirHub.name} ({Math.round(destAirHub.distanceKm)} km from destination)
            </p>
          </div>
        </div>
        {diff != null && (
          <span
            className={`self-start rounded-full px-3 py-1 text-xs font-bold ${
              diff > 60 ? "bg-emerald-50 text-emerald-700" : diff < -60 ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            {diff > 60 ? `Saves about ${fmt(diff)}` : diff < -60 ? `Train is ${fmt(-diff)} quicker` : "About the same as the train"}
          </span>
        )}
      </div>

      {/* Door-to-door breakdown */}
      <div className="grid grid-cols-2 gap-px border-y border-slate-100 bg-slate-100 sm:grid-cols-4">
        {[
          ["To airport", fmt(toAirport)],
          ["Check-in & security", fmt(CHECKIN_MIN)],
          ["Flight (est.)", fmt(flightMin)],
          ["Door to door", fmt(doorMin)],
        ].map(([k, v], i) => (
          <div key={k} className="bg-white px-4 py-3">
            <p className="text-[11px] text-slate-500">{k}</p>
            <p className={`text-base font-black ${i === 3 ? "text-brand-600" : "text-ink"}`}>{v}</p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 p-5">
        <a
          href={searchUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-sm font-bold text-ink transition hover:border-brand-300 hover:text-brand-600"
        >
          Search real flights <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={onSelectFlightMode}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${
            isFlightModeActive ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-100"
          }`}
        >
          {isFlightModeActive ? <Check className="h-4 w-4" /> : <Plane className="h-4 w-4" />}
          {isFlightModeActive ? "Planning with flight" : "Plan with flight"}
        </button>

        {isFlightModeActive && (
          <label className="inline-flex items-center gap-2 text-sm text-slate-600">
            <Clock className="h-4 w-4 text-slate-400" />
            Flight departs
            <input
              type="time"
              value={flightClock}
              onChange={(e) => e.target.value && onFlightClockChange(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 font-bold text-ink focus:border-brand-400 focus:outline-none"
              aria-label="Flight departure time"
            />
            <span className="hidden text-xs text-slate-400 sm:inline">({clock24To12(flightClock)})</span>
          </label>
        )}
      </div>
      <p className="border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-[11px] text-slate-500">
        Estimates. Check the search for real flights, prices and timings — smaller airports may have only a few routes.
      </p>
    </div>
  );
}
