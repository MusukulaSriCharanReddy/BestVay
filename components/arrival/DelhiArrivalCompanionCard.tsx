// components/arrival/DelhiArrivalCompanionCard.tsx
"use client";

import React, { useState } from "react";
import { Compass, TrainFront, CarFront, AlertCircle, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { getNewDelhiArrivalGuidance } from "@/lib/engine/arrival";

interface DelhiArrivalCompanionCardProps {
  platform: string;
}

export function DelhiArrivalCompanionCard({
  platform,
}: DelhiArrivalCompanionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const guidance = getNewDelhiArrivalGuidance(platform);

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Destination Intelligence (AFR B-05)
          </span>
          <h2 className="mt-1 text-xl font-semibold text-white">
            New Delhi (NDLS) Arrival Companion
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Avoid station bottlenecks on arrival at New Delhi Railway Station.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:text-white"
        >
          {isExpanded ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
        </button>
      </div>

      {/* Quick Summary Banner */}
      <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-xs flex items-center justify-between">
        <span className="font-semibold text-emerald-200">
          Recommended Exit: {guidance.recommendedExit.name}
        </span>
        <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
          Optimal Path
        </span>
      </div>

      {isExpanded && (
        <div className="mt-4 flex flex-col gap-4 text-xs">
          {/* Walking Direction Note */}
          <div className="rounded-xl border border-white/5 bg-[#091522] p-3 text-slate-300">
            <p className="font-semibold text-amber-300 mb-1">Walking Route</p>
            <p>{guidance.walkingDirections}</p>
          </div>

          {/* Recommended vs Avoid Exit */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3">
              <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Compass className="size-4" /> Ajmeri Gate (Recommended)
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                {guidance.recommendedExit.description}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {guidance.recommendedExit.bestFor.map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-200"
                  >
                    ✓ {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-red-400/20 bg-red-400/[0.04] p-3">
              <p className="font-bold text-red-300 flex items-center gap-1.5">
                <AlertCircle className="size-4" /> Paharganj Gate (Congested)
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                {guidance.avoidExit.warning}
              </p>
            </div>
          </div>

          {/* Onward Booking Shortcuts */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href={guidance.metroGuidance.bookingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-200 hover:border-amber-300 hover:text-white transition"
            >
              <span className="flex items-center gap-2 font-medium">
                <TrainFront className="size-4 text-amber-300" /> Delhi Metro QR
              </span>
              <ExternalLink className="size-3.5 text-slate-500" />
            </a>

            <button
              type="button"
              onClick={() => {
                const url = `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${guidance.recommendedExit.uberDropoffLat}&pickup[longitude]=${guidance.recommendedExit.uberDropoffLon}&pickup[nickname]=NDLS%20Ajmeri%20Gate`;
                window.open(url, "_blank", "noopener,noreferrer");
              }}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-200 hover:border-amber-300 hover:text-white transition"
            >
              <span className="flex items-center gap-2 font-medium">
                <CarFront className="size-4 text-emerald-300" /> Uber Ajmeri Gate
              </span>
              <ExternalLink className="size-3.5 text-slate-500" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
