// components/arrival/AttractionCard.tsx
"use client";

import React from "react";
import {
  Star,
  Clock,
  AlertTriangle,
  Sun,
  ShieldCheck,
  Plus,
  Check,
  Navigation,
  Compass,
} from "lucide-react";
import { PointOfInterest } from "@/lib/engine/discoveryTypes";

interface AttractionCardProps {
  poi: PointOfInterest;
  isSelectedForPlan: boolean;
  onTogglePlan: (poi: PointOfInterest) => void;
  canSelectMore: boolean;
}

export function AttractionCard({
  poi,
  isSelectedForPlan,
  onTogglePlan,
  canSelectMore,
}: AttractionCardProps) {
  // Live crowd status pill styling: Low, Moderate, Busy
  const crowdConfig = {
    LOW: {
      status: "Low",
      label: "🟢 Low",
      badgeClass: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
    },
    MODERATE: {
      status: "Moderate",
      label: "🟡 Moderate",
      badgeClass: "bg-amber-400/15 text-amber-300 border-amber-400/30",
    },
    PEAK: {
      status: "Busy",
      label: "🔴 Busy",
      badgeClass: "bg-rose-400/15 text-rose-300 border-rose-400/30",
    },
  }[poi.crowdLevel];

  // Weather comfort tag
  const isIndoor = poi.climateTag === "INDOOR_CLIMATE_CONTROLLED";

  return (
    <div
      id={`attraction-card-${poi.id}`}
      className={`group relative flex flex-col justify-between rounded-2xl border p-4.5 transition-all duration-200 ${
        isSelectedForPlan
          ? "border-amber-400/60 bg-amber-400/[0.06] shadow-lg shadow-amber-400/5 ring-1 ring-amber-400/40"
          : "border-white/10 bg-slate-900/70 hover:border-white/20 hover:bg-slate-800/60"
      }`}
    >
      <div>
        {/* Top Badges & Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
              {poi.categoryLabel}
            </span>
            <span className="text-[11px] font-bold text-amber-300">
              • {poi.distanceKm?.toFixed(1) ?? "—"} km from station
            </span>
            {poi.trafficDelayMin !== undefined && (
              <span className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-400">
                +{poi.trafficDelayMin}m traffic delay
              </span>
            )}
          </div>

          {/* Live Crowd Status Pill (Low, Moderate, Busy) */}
          <span
            id={`crowd-status-${poi.id}`}
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${crowdConfig.badgeClass}`}
          >
            {crowdConfig.label}
          </span>
        </div>

        {/* Name and Rating */}
        <div className="mt-2.5 flex items-start justify-between gap-2">
          <h4 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
            {poi.name}
          </h4>
          <div className="flex items-center gap-1 shrink-0 rounded-lg bg-white/[0.05] px-1.5 py-0.5 text-xs text-amber-300 font-semibold">
            <Star className="size-3 fill-amber-300" />
            <span>{poi.rating.toFixed(1)}</span>
          </div>
        </div>

        <p className="mt-1 text-xs text-slate-300 leading-relaxed line-clamp-2">
          {poi.description}
        </p>

        {/* Optimal Visiting Window */}
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-950/60 p-2.5 text-xs text-slate-300 border border-white/5">
          <Clock className="size-3.5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
              Best Time to Visit
            </span>
            <span className="font-medium text-[11px] text-slate-200">
              {poi.optimalVisitingWindow}
            </span>
          </div>
        </div>

        {/* Operating Warnings & Weather Comfort Tag */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {/* Closure Warning */}
          {poi.closureDayNotice && (
            <span className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-300">
              <AlertTriangle className="size-2.5 text-rose-400" />
              {poi.closureDayNotice}
            </span>
          )}

          {/* Climate comfort tag */}
          <span
            className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-medium ${
              isIndoor
                ? "bg-sky-400/10 text-sky-300 border border-sky-400/20"
                : "bg-emerald-400/10 text-emerald-300 border border-emerald-400/20"
            }`}
          >
            <Sun className="size-2.5" />
            {isIndoor ? "Indoor Climate-Controlled" : "Open-Air Heritage"}
          </span>

          <span className="text-[10px] text-slate-400 px-1 py-0.5">
            ~{poi.typicalStayDurationMin} min visit
          </span>
        </div>
      </div>

      {/* Action Footer: Add to Day Plan Checkbox */}
      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            poi.name + " Delhi"
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-amber-300 transition"
        >
          <Navigation className="size-3" />
          <span>Maps route</span>
        </a>

        <button
          suppressHydrationWarning
          type="button"
          id={`toggle-plan-${poi.id}`}
          onClick={() => onTogglePlan(poi)}
          disabled={!isSelectedForPlan && !canSelectMore}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
            isSelectedForPlan
              ? "bg-amber-400 text-slate-950 shadow-sm"
              : canSelectMore
              ? "border border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400 hover:text-slate-950"
              : "border border-white/5 bg-white/[0.02] text-slate-500 cursor-not-allowed"
          }`}
          title={
            !isSelectedForPlan && !canSelectMore
              ? "Maximum 3 locations in Day Plan"
              : ""
          }
        >
          {isSelectedForPlan ? (
            <>
              <Check className="size-3.5" />
              <span>In Day Plan</span>
            </>
          ) : (
            <>
              <Plus className="size-3.5" />
              <span>[+] Add to Day Plan</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
