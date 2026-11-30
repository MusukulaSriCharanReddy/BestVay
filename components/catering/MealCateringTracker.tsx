// components/catering/MealCateringTracker.tsx
"use client";

import React, { useState } from "react";
import { Utensils, ExternalLink, Clock, Copy, Check, ChevronDown, ChevronUp } from "lucide-react";
import { CORRIDOR_CATERING_HALTS, buildEcateringUrl } from "@/lib/engine/catering";

interface MealCateringTrackerProps {
  pnr?: string;
}

export function MealCateringTracker({ pnr }: MealCateringTrackerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedPnr, setCopiedPnr] = useState(false);

  const ecateringUrl = buildEcateringUrl(pnr);

  const copyPnr = async () => {
    if (!pnr) return;
    try {
      await navigator.clipboard.writeText(pnr);
      setCopiedPnr(true);
      setTimeout(() => setCopiedPnr(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Journey Logistics (AFR B-06)
          </span>
          <h2 className="mt-1 text-xl font-semibold text-white">
            In-Transit Meal & Catering Tracker
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pre-order hygiene meals from top brands at scheduled railway halts.
          </p>
        </div>
        <button
          suppressHydrationWarning
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:text-white"
        >
          {isExpanded ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
        </button>
      </div>

      {/* Summary Action */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs">
        <div className="flex items-center gap-2 text-amber-200">
          <Utensils className="size-4" />
          <span>Major halts: Balharshah (Lunch 11:55 AM) · Bhopal (Dinner 09:45 PM)</span>
        </div>
        <div className="flex items-center gap-2">
          {pnr && (
            <button
              suppressHydrationWarning
              type="button"
              onClick={copyPnr}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              {copiedPnr ? <Check className="size-3 text-emerald-300" /> : <Copy className="size-3" />}
              {copiedPnr ? "PNR Copied" : "Copy PNR"}
            </button>
          )}
          <a
            href={ecateringUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 font-bold text-[#07111f] hover:bg-amber-300 transition"
          >
            IRCTC e-Catering <ExternalLink className="size-3" />
          </a>
        </div>
      </div>

      {/* Expandable Milestones Timeline */}
      {isExpanded && (
        <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 text-xs">
          <p className="text-[11px] font-medium text-slate-400">
            * IRCTC orders must be placed at least <strong>90 minutes</strong> before train arrival at the respective junction.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {CORRIDOR_CATERING_HALTS.map((halt) => (
              <div
                key={halt.stationCode}
                className="rounded-xl border border-white/5 bg-[#091522] p-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      {halt.stationName} ({halt.stationCode})
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      {halt.mealType}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-400 text-[11px]">
                    Expected: {halt.scheduledArrival} ({halt.haltMinutes}m halt)
                  </p>
                </div>
                <div className="mt-2 pt-2 border-t border-white/5 flex flex-wrap gap-1 text-[10px] text-slate-400">
                  <span>Brands:</span>
                  {halt.recommendedRestaurants.map((brand, i) => (
                    <span key={i} className="text-slate-300 font-medium">
                      {brand}{i < halt.recommendedRestaurants.length - 1 ? "," : ""}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
