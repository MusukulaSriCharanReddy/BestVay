// components/intake/DoorToDoorComparison.tsx
import React from "react";
import { TrainFront, Plane, ExternalLink, Clock, IndianRupee, Check } from "lucide-react";
import { buildFlightsSearchUrl } from "@/lib/engine/links";

interface DoorToDoorComparisonProps {
  tripDate: string;
  onCopyStationCode: (code: "SC" | "NDLS") => void;
  copiedStation: "SC" | "NDLS" | null;
  activeMode?: "RAIL" | "AIR";
  onModeSelect?: (mode: "RAIL" | "AIR") => void;
}

export function DoorToDoorComparison({
  tripDate,
  onCopyStationCode,
  copiedStation,
  activeMode = "RAIL",
  onModeSelect,
}: DoorToDoorComparisonProps) {
  const flightUrl = buildFlightsSearchUrl(tripDate);

  return (
    <div className="mt-5 flex flex-col gap-4">
      {/* Side-by-side Door-to-Door Metric Summary Card (AFR V1-04) */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <span className="font-bold text-white text-sm">
            Door-to-Door Modality Comparison (Click to Switch)
          </span>
          <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
            Real-Time Estimates
          </span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {/* Train Breakdown */}
          <div
            onClick={() => onModeSelect?.("RAIL")}
            className={`rounded-xl border p-3.5 transition cursor-pointer ${
              activeMode === "RAIL"
                ? "border-amber-400 bg-amber-400/[0.08] ring-1 ring-amber-400/50 shadow-md"
                : "border-white/5 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between text-amber-300 font-bold mb-2">
              <span className="flex items-center gap-1.5 text-sm">
                <TrainFront className="size-4" /> Rail Express (SC ➔ NDLS)
              </span>
              <div className="flex items-center gap-2">
                <span>≈ 27h 15m</span>
                {activeMode === "RAIL" && (
                  <span className="rounded-full bg-amber-400 p-0.5 text-slate-950">
                    <Check className="size-3" />
                  </span>
                )}
              </div>
            </div>
            <ul className="space-y-1 text-slate-400 text-[11px]">
              <li className="flex justify-between">
                <span>Feeder (Doorstep ➔ SC):</span>
                <span className="text-slate-200 font-medium">35–50 min</span>
              </li>
              <li className="flex justify-between">
                <span>Station Safety Buffer:</span>
                <span className="text-slate-200 font-medium">40–55 min</span>
              </li>
              <li className="flex justify-between">
                <span>Train Run Time:</span>
                <span className="text-slate-200 font-medium">25h 40m</span>
              </li>
              <li className="flex justify-between border-t border-white/10 pt-1.5 mt-1.5 text-slate-300">
                <span className="flex items-center gap-1">
                  <IndianRupee className="size-3 text-slate-400" /> Indicative Fare:
                </span>
                <span className="font-bold text-emerald-300">₹700 – ₹2,800</span>
              </li>
            </ul>
          </div>

          {/* Flight Breakdown */}
          <div
            onClick={() => onModeSelect?.("AIR")}
            className={`rounded-xl border p-3.5 transition cursor-pointer ${
              activeMode === "AIR"
                ? "border-sky-400 bg-sky-400/[0.08] ring-1 ring-sky-400/50 shadow-md"
                : "border-white/5 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between text-sky-300 font-bold mb-2">
              <span className="flex items-center gap-1.5 text-sm">
                <Plane className="size-4" /> Direct Flight (HYD ➔ DEL)
              </span>
              <div className="flex items-center gap-2">
                <span>≈ 6h 30m</span>
                {activeMode === "AIR" && (
                  <span className="rounded-full bg-sky-400 p-0.5 text-slate-950">
                    <Check className="size-3" />
                  </span>
                )}
              </div>
            </div>
            <ul className="space-y-1 text-slate-400 text-[11px]">
              <li className="flex justify-between">
                <span>Feeder (Doorstep ➔ RGIA):</span>
                <span className="text-slate-200 font-medium">65–80 min</span>
              </li>
              <li className="flex justify-between">
                <span>Airport Terminal Buffer:</span>
                <span className="text-slate-200 font-medium">75–120 min</span>
              </li>
              <li className="flex justify-between">
                <span>Flight Time:</span>
                <span className="text-slate-200 font-medium">2h 15m</span>
              </li>
              <li className="flex justify-between border-t border-white/10 pt-1.5 mt-1.5 text-slate-300">
                <span className="flex items-center gap-1">
                  <IndianRupee className="size-3 text-slate-400" /> Indicative Fare:
                </span>
                <span className="font-bold text-emerald-300">₹4,200 – ₹7,500</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Booking Hand-off Action Cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* IRCTC Card */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 transition hover:border-amber-400/50">
          <a
            href="https://www.irctc.co.in/nget/train-search"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold text-white">
                <TrainFront className="size-4 text-amber-400" />
                IRCTC Official Rail Portal
              </span>
              <ExternalLink className="size-4 text-slate-400 hover:text-white" />
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Direct official booking for Secunderabad to New Delhi corridor
            </p>
          </a>
          <div className="mt-3 flex flex-wrap gap-2" aria-label="IRCTC station codes">
            <button
              type="button"
              onClick={() => onCopyStationCode("SC")}
              className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-300/20"
            >
              {copiedStation === "SC" ? "Copied! ✓" : "SC (Secunderabad)"}
            </button>
            <button
              type="button"
              onClick={() => onCopyStationCode("NDLS")}
              className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-300/20"
            >
              {copiedStation === "NDLS" ? "Copied! ✓" : "NDLS (New Delhi)"}
            </button>
          </div>
        </div>

        {/* Google Flights Card */}
        <a
          href={flightUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 transition hover:border-sky-400/50 block"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold text-white">
              <Plane className="size-4 text-sky-400" />
              Google Flights Aggregator
            </span>
            <ExternalLink className="size-4 text-slate-400 hover:text-white" />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Compare non-stop flights (HYD ➔ DEL) for {tripDate}
          </p>
          <p className="mt-3 text-[11px] font-semibold text-sky-300">
            Departs from RGIA Hyderabad (HYD) ✈️
          </p>
        </a>
      </div>
    </div>
  );
}
