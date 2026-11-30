// components/arrival/DelhiArrivalCompanionCard.tsx
"use client";

import React, { useState } from "react";
import {
  Compass,
  TrainFront,
  CarFront,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  MapPin,
  Sparkles,
} from "lucide-react";
import { StationCode } from "@/lib/engine/discoveryTypes";
import { resolveDestinationStation, resolveStationExits } from "@/lib/engine/discoveryEngine";
import { STATION_COORDINATES } from "@/lib/engine/discoveryData";

interface DelhiArrivalCompanionCardProps {
  platform: string;
  trainNumber?: string;
  trainName?: string;
  onOpenDiscovery?: () => void;
}

export function DelhiArrivalCompanionCard({
  platform,
  trainNumber = "12723",
  trainName = "Telangana Express",
  onOpenDiscovery,
}: DelhiArrivalCompanionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const stationCode: StationCode = resolveDestinationStation(trainNumber);
  const stationInfo = STATION_COORDINATES[stationCode];
  const { recommendedExit, alternateExit, walkingGuidance } = resolveStationExits(
    stationCode,
    platform
  );

  return (
    <div
      id="delhi-arrival-companion-card"
      className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 shadow-2xl sm:p-6"
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Destination Intelligence · Leg 3 Navigator
          </span>
          <h2 className="mt-1 text-xl font-semibold text-white">
            {stationInfo.fullName} ({stationCode})
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Platform {platform} binding · Optimal exit route & rapid transit transfers.
          </p>
        </div>
        <button
          suppressHydrationWarning
          type="button"
          id="toggle-arrival-companion-card"
          onClick={() => setIsExpanded(!isExpanded)}
          className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:text-white"
        >
          {isExpanded ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
        </button>
      </div>

      {/* Quick Summary Banner */}
      <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-xs flex items-center justify-between">
        <span className="font-semibold text-emerald-200">
          Recommended Exit: {recommendedExit.name}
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
            <p>{walkingGuidance}</p>
          </div>

          {/* Recommended vs Alternate Exit */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3">
              <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Compass className="size-4" /> {recommendedExit.name} (Recommended)
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                {recommendedExit.platformSideNotice}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {recommendedExit.commuteHighlights.map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-200"
                  >
                    ✓ {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-3">
              <p className="font-bold text-rose-300 flex items-center gap-1.5">
                <AlertCircle className="size-4" /> {alternateExit.name} (Alternate)
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                {alternateExit.platformSideNotice}
              </p>
              {alternateExit.cautionNotice && (
                <p className="mt-1 text-[10px] text-rose-300 font-medium">
                  {alternateExit.cautionNotice}
                </p>
              )}
            </div>
          </div>

          {/* Onward Booking Shortcuts */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href="https://delhimetrorail.com/"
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
                const url = `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${recommendedExit.uberPickupLat}&pickup[longitude]=${recommendedExit.uberPickupLon}&pickup[nickname]=${encodeURIComponent(
                  stationInfo.name + " " + recommendedExit.name
                )}`;
                window.open(url, "_blank", "noopener,noreferrer");
              }}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-200 hover:border-amber-300 hover:text-white transition"
            >
              <span className="flex items-center gap-2 font-medium">
                <CarFront className="size-4 text-emerald-300" /> Uber {recommendedExit.name}
              </span>
              <ExternalLink className="size-3.5 text-slate-500" />
            </button>
          </div>

          {onOpenDiscovery && (
            <button
              type="button"
              onClick={onOpenDiscovery}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-2.5 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-slate-950 transition"
            >
              <Sparkles className="size-4" />
              <span>Explore Leg 3 Discovery Engine (Attractions & Rentals)</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
