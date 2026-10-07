// components/planner/TransitOptionCard.tsx
import React from "react";
import { TrainFront, BusFront, Bike, CarFront, Check, ExternalLink } from "lucide-react";
import { TransitEvaluationResult } from "@/lib/engine";

interface TransitOptionCardProps {
  result: TransitEvaluationResult;
  isSelected?: boolean;
  onSelect: (result: TransitEvaluationResult) => void;
  onBook: (result: TransitEvaluationResult) => void;
}

function modeIcon(mode: string) {
  if (mode === "MMTS") return <TrainFront aria-hidden="true" className="size-5" />;
  if (mode === "BUS") return <BusFront aria-hidden="true" className="size-5" />;
  if (mode === "BIKE") return <Bike aria-hidden="true" className="size-5" />;
  return <CarFront aria-hidden="true" className="size-5" />;
}

function timeLabel(value: string | null) {
  return value
    ? value
        .replace(" ", " ")
        .toLowerCase()
        .replace(/^./, (letter) => letter.toUpperCase())
    : "—";
}

export function TransitOptionCard({
  result,
  isSelected = false,
  onSelect,
  onBook,
}: TransitOptionCardProps) {
  const isDisqualified = result.status === "DISQUALIFIED";
  const isWarning = result.status === "WARNING";

  return (
    <article
      onClick={() => {
        if (!isDisqualified) onSelect(result);
      }}
      className={`relative cursor-pointer rounded-2xl border p-4 transition-all duration-200 ${
        isDisqualified
          ? "border-red-400/15 bg-red-400/[0.04] opacity-75 cursor-not-allowed"
          : isSelected
          ? "border-amber-400 bg-amber-400/[0.08] shadow-lg shadow-amber-400/5 ring-1 ring-amber-400/50"
          : isWarning
          ? "border-amber-300/20 bg-amber-300/[0.04] hover:border-amber-300/40"
          : "border-white/10 bg-white/[0.025] hover:border-emerald-300/40 hover:bg-white/[0.04]"
      }`}
    >
      {/* Selected Ribbon */}
      {isSelected && (
        <div className="absolute -top-2.5 right-4 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950 flex items-center gap-1 shadow-md">
          <Check className="size-3" /> Selected Feeder
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition ${
              isSelected
                ? "bg-amber-400 text-slate-950 font-bold"
                : "bg-white/[0.07] text-slate-300"
            }`}
          >
            {modeIcon(result.mode)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-white text-base">{result.name}</h3>
              {result.badges.map((badge) => (
                <span
                  key={badge}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    badge === "FASTEST"
                      ? "bg-emerald-400/15 text-emerald-300 border border-emerald-400/30"
                      : badge === "CHEAPEST"
                      ? "bg-sky-400/15 text-sky-300 border border-sky-400/30"
                      : "bg-amber-300/10 text-amber-200 border border-amber-300/20"
                  }`}
                >
                  {badge}
                </span>
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {result.provider} · {result.mode}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="text-right">
            <p className="text-lg font-bold text-white">₹{result.fareInr}</p>
            <p className="text-[10px] text-slate-400">estimated fare</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(result);
              }}
              disabled={isDisqualified}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isSelected
                  ? "bg-amber-400 text-slate-950 font-bold"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {isSelected ? "Active" : "Select"}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBook(result);
              }}
              disabled={isDisqualified}
              title="Open provider app / web booking"
              className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <ExternalLink className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs sm:grid-cols-4">
        <div>
          <p className="text-slate-400">Travel Duration</p>
          <p className="mt-0.5 font-semibold text-slate-200">{result.durationMin} min</p>
        </div>
        <div>
          <p className="text-slate-400">Pickup Wait</p>
          <p className="mt-0.5 font-semibold text-slate-200">{result.pickupWaitMin} min</p>
        </div>
        <div>
          <p className="text-slate-400">Station ETA</p>
          <p className="mt-0.5 font-semibold text-slate-200">{timeLabel(result.etaAtStation)}</p>
        </div>
        <div>
          <p className="text-slate-400">Leave Home By</p>
          <p
            className={`mt-0.5 font-bold ${
              result.leaveByTime ? "text-emerald-300 text-sm" : "text-slate-500"
            }`}
          >
            {timeLabel(result.leaveByTime)}
          </p>
        </div>
      </div>

      {/* Reason / Status Flag */}
      <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
        <span
          className={`mt-1 size-2 shrink-0 rounded-full ${
            result.status === "FEASIBLE"
              ? "bg-emerald-300"
              : result.status === "WARNING"
              ? "bg-amber-300"
              : "bg-red-400"
          }`}
        />
        <span>{result.reason}</span>
      </div>
    </article>
  );
}
