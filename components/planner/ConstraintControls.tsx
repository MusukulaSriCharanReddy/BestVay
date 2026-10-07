// components/planner/ConstraintControls.tsx
import React from "react";
import { Luggage, UserRound, Users, CloudRain } from "lucide-react";
import { LuggageType, PassengerType } from "@/lib/engine";

interface ConstraintControlsProps {
  luggage: LuggageType;
  onLuggageChange: (luggage: LuggageType) => void;
  passengers: PassengerType;
  onPassengersChange: (passengers: PassengerType) => void;
  isRaining: boolean;
  onToggleWeather: () => void;
}

export function ConstraintControls({
  luggage,
  onLuggageChange,
  passengers,
  onPassengersChange,
  isRaining,
  onToggleWeather,
}: ConstraintControlsProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Leg 1 · Feeder setup
          </p>
          <h2 className="text-xl font-semibold text-white">
            Tune your constraints
          </h2>
        </div>
        <Luggage aria-hidden="true" className="text-slate-500 size-6" />
      </div>

      <div className="flex flex-col gap-5">
        {/* Luggage Profile (AFR V1-07) */}
        <div>
          <p className="mb-2 text-xs font-medium text-slate-400">Luggage Profile</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["BACKPACK", "Backpack"],
                ["ONE_TROLLEY", "1 Trolley"],
                ["HEAVY_2PLUS", "2+ Heavy"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => onLuggageChange(value)}
                className={`rounded-xl border px-2 py-3 text-xs font-medium transition ${
                  luggage === value
                    ? "border-amber-300 bg-amber-300/10 text-amber-200"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Passenger Profile */}
        <div>
          <p className="mb-2 text-xs font-medium text-slate-400">Party Size</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["SOLO", "Solo (1)", UserRound],
                ["GROUP", "Group / Family", Users],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => onPassengersChange(value)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-2 py-3 text-xs font-medium transition ${
                  passengers === value
                    ? "border-amber-300 bg-amber-300/10 text-amber-200"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                }`}
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Weather Override Toggle (AFR V1-10) */}
        <button
          type="button"
          onClick={onToggleWeather}
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
            isRaining
              ? "border-sky-300/40 bg-sky-300/10 text-sky-200"
              : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20"
          }`}
        >
          <span className="flex items-center gap-2">
            {isRaining ? (
              <CloudRain aria-hidden="true" className="size-5 text-sky-300" />
            ) : (
              <span className="size-2 rounded-full bg-emerald-300" />
            )}
            Weather: {isRaining ? "Rain (+15m buffer)" : "Clear Sky"}
          </span>
          <span className="text-xs text-slate-500">
            {isRaining ? "Buffer adjusted" : "Tap to toggle"}
          </span>
        </button>
      </div>
    </div>
  );
}
