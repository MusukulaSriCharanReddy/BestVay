// components/leg3-discovery/DraggableRadiusMap.tsx
"use client";

import React from "react";
import { Sliders, MapPin, Compass, Navigation } from "lucide-react";
import { ResolvedHub } from "@/lib/geocoding";

interface DraggableRadiusMapProps {
  destHub: ResolvedHub;
  radiusKm: number;
  onRadiusChange: (radius: number) => void;
  matchesCount: number;
}

export function DraggableRadiusMap({
  destHub,
  radiusKm,
  onRadiusChange,
  matchesCount,
}: DraggableRadiusMapProps) {
  // Preset quick radius buttons
  const radiusPresets = [5, 10, 15, 25, 40, 50];

  return (
    <div className="bv-card p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Sliders className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-ink">
              How far to explore
            </h4>
            <p className="text-[11px] text-slate-500">
              Center: {destHub.name} ({destHub.code})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-slate-500">Current Radius:</span>
          <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-black text-emerald-700 border border-emerald-200">
            {radiusKm} km
          </span>
          <span className="text-xs text-slate-500">
            ({matchesCount} places within perimeter)
          </span>
        </div>
      </div>

      {/* Interactive Slider & Radar Visualizer */}
      <div className="pt-4 space-y-4">
        {/* Slider Controls */}
        <div className="space-y-2">
          <div className="flex justify-between text-[11px] font-semibold text-slate-500">
            <span>2 km (Station Immediate)</span>
            <span>15 km (City Center)</span>
            <span>30 km (Suburbs)</span>
            <span>50 km (Regional Excursions)</span>
          </div>

          <input
            type="range"
            min={2}
            max={50}
            step={1}
            value={radiusKm}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
            className="w-full h-2.5 bg-slate-50 rounded-lg appearance-none cursor-pointer accent-emerald-400 focus:outline-none"
          />
        </div>

        {/* Quick Radius Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">
            Quick Perimeter:
          </span>
          {radiusPresets.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRadiusChange(r)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition border ${
                radiusKm === r
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:text-ink"
              }`}
            >
              {r} km
            </button>
          ))}
        </div>

        {/* Visual Radar Perimeter Preview */}
        <div className="relative h-28 w-full overflow-hidden rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">
          {/* Concentric Radar Rings */}
          <div className="absolute h-24 w-24 rounded-full border border-emerald-200 animate-ping opacity-20 pointer-events-none" />
          <div className="absolute h-20 w-20 rounded-full border border-emerald-200" />
          <div
            style={{
              width: `${Math.min(220, Math.max(30, (radiusKm / 50) * 220))}px`,
              height: `${Math.min(100, Math.max(30, (radiusKm / 50) * 100))}px`,
            }}
            className="absolute rounded-full border border-emerald-300 bg-emerald-50 transition-all duration-300 flex items-center justify-center shadow-card "
          >
            <span className="text-[10px] font-bold text-emerald-700 bg-white px-1.5 py-0.5 rounded border border-emerald-200">
              {radiusKm} km radius
            </span>
          </div>

          {/* Center Station Pin */}
          <div className="relative z-10 flex items-center gap-1.5 rounded-full bg-white px-3 py-1 border border-slate-200 shadow-sm">
            <MapPin className="h-3.5 w-3.5 text-emerald-700" />
            <span className="text-xs font-bold text-ink">
              {destHub.code} Terminal
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
