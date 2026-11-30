// components/leg3-discovery/DayPlanCluster.tsx
"use client";

import React from "react";
import {
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  X,
  Sparkles,
  Navigation,
  Compass,
} from "lucide-react";
import { NationalPOI } from "@/lib/data/national-pois";
import { calculateDistanceKm } from "@/lib/geocoding";

interface DayPlanClusterProps {
  selectedPlaces: NationalPOI[];
  stationCode: string;
  stationName: string;
  stationLat: number;
  stationLng: number;
  onRemovePlace: (placeId: string) => void;
  onClearPlan: () => void;
}

export function DayPlanCluster({
  selectedPlaces,
  stationCode,
  stationName,
  stationLat,
  stationLng,
  onRemovePlace,
  onClearPlan,
}: DayPlanClusterProps) {
  if (selectedPlaces.length === 0) return null;

  // Multi-Stop Route Optimizer:
  // Sequences stops using greedy nearest-neighbor to prevent traffic backtracking:
  // Station -> Spot 1 (closest to station) -> Spot 2 (closest to Spot 1) -> Spot 3
  const optimizedSequence: (NationalPOI & { legTravelMin: number; legDistanceKm: number })[] = [];
  const remaining = [...selectedPlaces];

  let currentLat = stationLat;
  let currentLng = stationLng;

  while (remaining.length > 0) {
    let closestIndex = 0;
    let closestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const d = calculateDistanceKm(
        currentLat,
        currentLng,
        remaining[i].coordinates.lat,
        remaining[i].coordinates.lng
      );
      if (d < closestDist) {
        closestDist = d;
        closestIndex = i;
      }
    }

    const chosen = remaining.splice(closestIndex, 1)[0];
    const legDistanceKm = closestDist;
    const legTravelMin = Math.round((legDistanceKm / 25) * 60) + (chosen.trafficDelayMin || 5);

    optimizedSequence.push({
      ...chosen,
      legDistanceKm,
      legTravelMin,
    });

    currentLat = chosen.coordinates.lat;
    currentLng = chosen.coordinates.lng;
  }

  const totalTransitMin = optimizedSequence.reduce((sum, p) => sum + p.legTravelMin, 0);

  return (
    <div className="bv-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 border border-brand-200">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200">
                OPTIMIZED DAY CLUSTER
              </span>
              <span className="text-xs text-emerald-700 font-semibold">
                Anti-Backtracking Activated
              </span>
            </div>
            <h3 className="text-base font-bold text-ink mt-0.5">
              Your day plan ({selectedPlaces.length}/3 Spots)
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <span className="text-xs text-slate-500">
            Est. Transit: <strong className="text-ink">~{totalTransitMin} mins</strong>
          </span>
          <button
            type="button"
            onClick={onClearPlan}
            className="text-xs font-semibold text-rose-700 hover:text-rose-700 transition"
          >
            Clear Plan
          </button>
        </div>
      </div>

      {/* Sequential Timeline: Station -> Spot 1 -> Spot 2 -> Spot 3 */}
      <div className="pt-4 space-y-4">
        {/* Origin Hub Start Point */}
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
            0
          </div>
          <div>
            <span className="font-bold text-ink">Start: {stationName} ({stationCode})</span>
            <span className="text-slate-500 ml-2">Arrive & Drop Heavy Bags at Cloakroom</span>
          </div>
        </div>

        {/* Optimized Stops */}
        {optimizedSequence.map((stop, idx) => (
          <div key={stop.id} className="relative pl-10 border-l-2 border-dashed border-brand-200 ml-3.5 space-y-2">
            {/* Transit Leg Indicator */}
            <div className="text-[11px] text-brand-600 flex items-center gap-1 font-semibold">
              <ArrowRight className="h-3 w-3" />
              <span>
                Transit Leg {idx + 1}: ~{stop.legDistanceKm} km ({stop.legTravelMin} mins road travel)
              </span>
            </div>

            {/* Stop Card */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 font-bold border border-brand-200">
                  {idx + 1}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-ink">
                      {stop.name}
                    </h4>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                      {stop.category}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-brand-600" />
                      <span>{stop.optimalWindow}</span>
                    </span>
                    <span>·</span>
                    <span className="text-emerald-700 font-medium">
                      Recommended stay ~60–90m
                    </span>
                  </div>

                  {stop.exitGateGuide && (
                    <div className="text-[11px] text-slate-500 mt-1">
                      💡 {stop.exitGateGuide}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRemovePlace(stop.id)}
                className="text-slate-500 hover:text-rose-700 p-1 transition"
                title="Remove from plan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
