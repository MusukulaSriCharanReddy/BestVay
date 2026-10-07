// components/intake/DoorToDoorComparison.tsx
import React, { useState } from "react";
import { TrainFront, Plane, ExternalLink, Clock, IndianRupee } from "lucide-react";
import { buildFlightsSearchUrl } from "@/lib/engine/links";

interface DoorToDoorComparisonProps {
  tripDate: string;
  onCopyStationCode: (code: "SC" | "NDLS") => void;
  copiedStation: "SC" | "NDLS" | null;
}

export function DoorToDoorComparison({
  tripDate,
  onCopyStationCode,
  copiedStation,
}: DoorToDoorComparisonProps) {
  const flightUrl = buildFlightsSearchUrl(tripDate);

  return (
    <div className="mt-5 flex flex-col gap-4">
      {/* Side-by-side Door-to-Door Metric Summary Card (AFR V1-04) */}
      <div className="rounded-2xl border border-white/10 bg-[#091522] p-4 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <span className="font-semibold text-slate-300">
            Door-to-Door Comparison
          </span>
          <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
            Indicative Estimates
          </span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {/* Train Breakdown */}
          <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
            <div className="flex items-center justify-between text-amber-300 font-semibold mb-2">
              <span className="flex items-center gap-1.5">
                <TrainFront className="size-3.5" /> Rail (SC → NDLS)
              </span>
              <span>≈ 27h 15m</span>
            </div>
            <ul className="space-y-1 text-slate-400 text-[11px]">
              <li className="flex justify-between">
                <span>Feeder (Ghatkesar → SC):</span>
                <span className="text-slate-200">35–50 min</span>
              </li>
              <li className="flex justify-between">
                <span>Station Safety Buffer:</span>
                <span className="text-slate-200">40–55 min</span>
              </li>
              <li className="flex justify-between">
                <span>Telangana Express (12723):</span>
                <span className="text-slate-200">25h 40m</span>
              </li>
              <li className="flex justify-between border-t border-white/5 pt-1 mt-1 text-slate-300">
                <span className="flex items-center gap-1">
                  <IndianRupee className="size-3 text-slate-400" /> Indicative Fare:
                </span>
                <span className="font-medium text-emerald-300">₹700 – ₹2,800</span>
              </li>
            </ul>
          </div>

          {/* Flight Breakdown */}
          <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
            <div className="flex items-center justify-between text-sky-300 font-semibold mb-2">
              <span className="flex items-center gap-1.5">
                <Plane className="size-3.5" /> Air (HYD → DEL)
              </span>
              <span>≈ 6h 30m</span>
            </div>
            <ul className="space-y-1 text-slate-400 text-[11px]">
              <li className="flex justify-between">
                <span>Feeder (Ghatkesar → RGIA):</span>
                <span className="text-slate-200">65–80 min</span>
              </li>
              <li className="flex justify-between">
                <span>Airport Terminal Buffer:</span>
                <span className="text-slate-200">75–120 min</span>
              </li>
              <li className="flex justify-between">
                <span>Direct Flight Time:</span>
                <span className="text-slate-200">2h 15m</span>
              </li>
              <li className="flex justify-between border-t border-white/5 pt-1 mt-1 text-slate-300">
                <span className="flex items-center gap-1">
                  <IndianRupee className="size-3 text-slate-400" /> Indicative Fare:
                </span>
                <span className="font-medium text-emerald-300">₹4,200 – ₹7,500</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Booking Hand-off Action Cards (AFR V1-03) */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* IRCTC Card */}
        <div className="group rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-amber-300/50 hover:bg-amber-300/[0.06]">
          <a
            href="https://www.irctc.co.in/nget/train-search"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium">
                <TrainFront aria-hidden="true" className="size-4 text-amber-300" />
                IRCTC Trains
              </span>
              <ExternalLink
                aria-hidden="true"
                className="size-4 text-slate-500 transition group-hover:text-amber-300"
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Search trains from Secunderabad to New Delhi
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
          className="group rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-amber-300/50 hover:bg-amber-300/[0.06]"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium">
              <Plane aria-hidden="true" className="size-4 text-amber-300" />
              Google Flights
            </span>
            <ExternalLink
              aria-hidden="true"
              className="size-4 text-slate-500 transition group-hover:text-amber-300"
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Compare non-stop flights (HYD → DEL) for {tripDate}
          </p>
          <p className="mt-3 text-[11px] font-medium text-amber-200/80">
            Target departure: RGIA Hyderabad ✈️
          </p>
        </a>
      </div>
    </div>
  );
}
