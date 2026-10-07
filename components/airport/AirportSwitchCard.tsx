// components/airport/AirportSwitchCard.tsx
"use client";

import React from "react";
import { Plane, Zap, ShieldCheck, Clock } from "lucide-react";
import { calculateAirportBuffer } from "@/lib/engine/airport";

interface AirportSwitchCardProps {
  isAirBranch: boolean;
  onToggleAirBranch: (isAir: boolean) => void;
  isDigiYatra: boolean;
  onToggleDigiYatra: (digi: boolean) => void;
  isRaining: boolean;
}

export function AirportSwitchCard({
  isAirBranch,
  onToggleAirBranch,
  isDigiYatra,
  onToggleDigiYatra,
  isRaining,
}: AirportSwitchCardProps) {
  const bufferBreakdown = calculateAirportBuffer(isDigiYatra, isRaining, false);

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Corridor Branch (AFR B-04)
            </span>
          </div>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Transit Hub Mode
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Switch between Secunderabad Rail Terminal and RGIA Hyderabad Airport.
          </p>
        </div>
        <Plane aria-hidden="true" className="size-6 text-sky-300" />
      </div>

      {/* Mode Selector */}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#091522] p-1">
        <button
          type="button"
          onClick={() => onToggleAirBranch(false)}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            !isAirBranch
              ? "bg-amber-400 text-[#07111f]"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Secunderabad Jn (Train)
        </button>
        <button
          type="button"
          onClick={() => onToggleAirBranch(true)}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            isAirBranch
              ? "bg-sky-400 text-[#07111f]"
              : "text-slate-400 hover:text-white"
          }`}
        >
          RGIA Shamshabad (Air)
        </button>
      </div>

      {/* Airport Branch Specific Controls */}
      {isAirBranch && (
        <div className="mt-4 rounded-2xl border border-sky-400/20 bg-sky-400/[0.05] p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sky-200 flex items-center gap-1.5">
              <Zap className="size-4 text-amber-300" /> DigiYatra Biometric Gate
            </span>
            <button
              type="button"
              onClick={() => onToggleDigiYatra(!isDigiYatra)}
              className={`rounded-full px-3 py-1 font-bold text-[11px] transition ${
                isDigiYatra
                  ? "bg-emerald-400 text-[#07111f]"
                  : "bg-white/10 text-slate-300"
              }`}
            >
              {isDigiYatra ? "DigiYatra Active (-45m)" : "Standard Gate (120m)"}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-300">
            <div>
              <p className="text-slate-500">Route via ORR</p>
              <p className="font-medium text-white">48.5 km (~70 min)</p>
            </div>
            <div>
              <p className="text-slate-500">Terminal Buffer</p>
              <p className="font-medium text-amber-300">
                {bufferBreakdown.terminalBuffer} min
              </p>
            </div>
            <div>
              <p className="text-slate-500">Time Saved</p>
              <p className="font-medium text-emerald-300">
                {isDigiYatra ? "45 min saved!" : "None"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
