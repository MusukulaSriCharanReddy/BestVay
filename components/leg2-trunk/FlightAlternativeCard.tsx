// components/leg2-trunk/FlightAlternativeCard.tsx
"use client";

import React from "react";
import {
  Plane,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  TrendingDown,
} from "lucide-react";
import { ResolvedHub } from "@/lib/geocoding";

interface FlightAlternativeCardProps {
  sourceAirHub: ResolvedHub | null;
  destAirHub: ResolvedHub | null;
  railDurationHours: number;
  onSelectFlightMode?: () => void;
  isFlightModeActive?: boolean;
}

export function FlightAlternativeCard({
  sourceAirHub,
  destAirHub,
  railDurationHours,
  onSelectFlightMode,
  isFlightModeActive = false,
}: FlightAlternativeCardProps) {
  if (!sourceAirHub || !destAirHub) return null;

  // Approximate flight duration based on airport coordinates
  const distKm = Math.round(
    Math.sqrt(
      Math.pow((sourceAirHub.lat - destAirHub.lat) * 111, 2) +
        Math.pow((sourceAirHub.lng - destAirHub.lng) * 105, 2)
    )
  );

  const flightDurationHours = Math.round((distKm / 650 + 0.5) * 10) / 10;
  const timeSavedHours = Math.max(
    1,
    Math.round((railDurationHours - flightDurationHours) * 10) / 10
  );

  const estimatedAirfare = Math.round(2800 + distKm * 2.8);

  return (
    <div className="bv-card p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-brand-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 border border-brand-200">
            <Plane className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200">
                HIGH-SPEED AIR CORRIDOR
              </span>
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Save ~{timeSavedHours} hours
              </span>
            </div>
            <h3 className="text-base font-bold text-ink mt-0.5">
              Prefer flying? {sourceAirHub.code} → {destAirHub.code}
            </h3>
            <p className="text-xs text-slate-500">
              {sourceAirHub.name} to {destAirHub.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSelectFlightMode}
          className={`self-start md:self-auto flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition shadow-card ${
            isFlightModeActive
              ? "bg-brand-500 text-white "
              : "bg-slate-50 border border-brand-200 text-brand-600 hover:bg-brand-50"
          }`}
        >
          <Plane className="h-4 w-4" />
          <span>{isFlightModeActive ? "Active Mode: AIR" : "Switch Trip to Flight"}</span>
        </button>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4">
        {/* Air Transit Card */}
        <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500">
            Air Travel Time (Nonstop)
          </div>
          <div className="text-lg font-black text-brand-600 mt-0.5">
            ~{flightDurationHours} hrs
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            IndiGo · Air India · Akasa Air
          </div>
        </div>

        {/* Rail Transit Comparison */}
        <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500">
            Trunk Rail Time
          </div>
          <div className="text-lg font-bold text-slate-600 mt-0.5">
            ~{railDurationHours} hrs
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Standard Superfast / Express
          </div>
        </div>

        {/* DigiYatra Smart Security */}
        <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            DigiYatra Express Gate
          </div>
          <div className="text-lg font-black text-emerald-700 mt-0.5">
            20m Airport Buffer
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Facial recognition biometric entry
          </div>
        </div>
      </div>
    </div>
  );
}
