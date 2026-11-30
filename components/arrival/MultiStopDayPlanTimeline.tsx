// components/arrival/MultiStopDayPlanTimeline.tsx
"use client";

import React from "react";
import {
  Compass,
  MapPin,
  Clock,
  Navigation,
  ArrowRight,
  ExternalLink,
  Trash2,
  Calendar,
  Sparkles,
  Route,
} from "lucide-react";
import { PointOfInterest, StationCode, OptimizedDayPlan } from "@/lib/engine/discoveryTypes";
import { optimizeDayCluster } from "@/lib/engine/discoveryEngine";

interface MultiStopDayPlanTimelineProps {
  selectedPois: PointOfInterest[];
  stationCode: StationCode;
  onRemovePoi: (poiId: string) => void;
  onClearPlan: () => void;
}

export function MultiStopDayPlanTimeline({
  selectedPois,
  stationCode,
  onRemovePoi,
  onClearPlan,
}: MultiStopDayPlanTimelineProps) {
  const plan: OptimizedDayPlan = optimizeDayCluster(selectedPois, stationCode);

  if (selectedPois.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
        <Route className="mx-auto size-8 text-amber-400/50 mb-2" />
        <h4 className="text-sm font-bold text-white">
          Smart Day Itinerary Builder (0/3 Selected)
        </h4>
        <p className="mt-1 max-w-md mx-auto text-slate-400">
          Click <span className="text-amber-300 font-semibold">[+] Add to Day Plan</span> on any attraction cards to automatically sequence a traffic-optimized Delhi day tour.
        </p>
      </div>
    );
  }

  return (
    <div
      id="multi-stop-day-plan-timeline"
      className="rounded-3xl border border-amber-400/30 bg-gradient-to-b from-[#0d1f33] to-[#091522] p-5 shadow-2xl backdrop-blur-md sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 border border-amber-400/30">
              Smart Mini-Itinerary Builder
            </span>
            <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {selectedPois.length}/3 Stops Selected
            </span>
          </div>
          <h3 className="mt-1 text-lg font-bold text-white">
            Optimized Continuous Day Loop
          </h3>
          <p className="text-xs text-slate-300">
            Sequenced geographically from {plan.startStationName} to eliminate back-and-forth gridlock.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            suppressHydrationWarning
            type="button"
            id="clear-day-plan-btn"
            onClick={onClearPlan}
            className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-400 hover:text-rose-300 transition"
          >
            <Trash2 className="size-3.5" />
            <span>Clear</span>
          </button>

          <a
            id="open-google-maps-day-route"
            href={plan.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-md hover:bg-amber-300 transition"
          >
            <Navigation className="size-3.5" />
            <span>Open in Google Maps</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-2xl bg-white/[0.03] p-3 text-xs border border-white/5">
        <div>
          <span className="block text-[10px] text-slate-400 font-medium">Total Commute</span>
          <span className="text-sm font-bold text-amber-300">~{plan.totalCommuteMin} mins</span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-400 font-medium">Loop Distance</span>
          <span className="text-sm font-bold text-emerald-300">{plan.totalDistanceKm} km</span>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <span className="block text-[10px] text-slate-400 font-medium">Recommended Start</span>
          <span className="text-sm font-bold text-white">09:00 AM (Post Station De-board)</span>
        </div>
      </div>

      {/* Step-by-Step Timeline Loop */}
      <div className="mt-5 relative space-y-4 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-amber-400 before:via-sky-400 before:to-purple-400">
        {/* Step 0: Departure Terminal */}
        <div className="relative flex items-start gap-3.5 pl-1">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-md">
            <MapPin className="size-3.5" />
          </div>
          <div className="flex-1 rounded-xl border border-white/5 bg-slate-950/60 p-3 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Start Point · Station Arrival
            </span>
            <p className="font-bold text-white text-sm">
              {plan.startStationName} (Terminal De-board)
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Drop luggage at station cloakroom and step into recommended exit.
            </p>
          </div>
        </div>

        {/* Selected Stops */}
        {plan.stops.map((stop, idx) => (
          <div key={stop.poi.id} className="relative flex items-start gap-3.5 pl-1">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-400 text-slate-950 shadow-md">
              <span className="text-xs font-black">{idx + 1}</span>
            </div>

            <div className="flex-1 rounded-xl border border-white/10 bg-slate-950/80 p-3.5 text-xs shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-sky-400/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                    {stop.timeSlot} Leg
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Commute: ~{stop.commuteFromPrevMin} mins
                  </span>
                </div>

                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() => onRemovePoi(stop.poi.id)}
                  className="text-slate-500 hover:text-rose-400 transition p-1"
                  title="Remove from plan"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>

              <h5 className="mt-1.5 text-sm font-bold text-white">
                {stop.poi.name}
              </h5>

              <p className="mt-0.5 text-[11px] text-slate-300 line-clamp-1">
                {stop.poi.description}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-400 border-t border-white/5 pt-2">
                <span className="flex items-center gap-1 text-amber-300 font-semibold">
                  <Clock className="size-2.5" />
                  {stop.poi.optimalVisitingWindow}
                </span>
                <span>•</span>
                <span className="text-emerald-300 font-medium">
                  Suggested Transit: {stop.transitModeRecommendation}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
