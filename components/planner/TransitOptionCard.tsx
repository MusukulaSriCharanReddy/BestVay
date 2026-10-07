// components/planner/TransitOptionCard.tsx
import React from "react";
import { TrainFront, BusFront, Bike, CarFront } from "lucide-react";
import { TransitEvaluationResult } from "@/lib/engine";

interface TransitOptionCardProps {
  result: TransitEvaluationResult;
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

export function TransitOptionCard({ result, onBook }: TransitOptionCardProps) {
  const isDisqualified = result.status === "DISQUALIFIED";
  const isWarning = result.status === "WARNING";

  return (
    <article
      className={`rounded-2xl border p-4 transition ${
        isDisqualified
          ? "border-red-400/15 bg-red-400/[0.04] opacity-75"
          : isWarning
          ? "border-amber-300/20 bg-amber-300/[0.04]"
          : "border-white/10 bg-white/[0.025] hover:border-emerald-300/30"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-slate-300">
            {modeIcon(result.mode)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-white">{result.name}</h3>
              {result.badges.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200"
                >
                  {badge}
                </span>
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {result.provider} · {result.mode}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="text-right">
            <p className="text-lg font-semibold text-white">₹{result.fareInr}</p>
            <p className="text-[10px] text-slate-500">estimated fare</p>
          </div>
          <button
            type="button"
            onClick={() => onBook(result)}
            disabled={isDisqualified}
            className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-[#07111f] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Book
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs sm:grid-cols-4">
        <div>
          <p className="text-slate-500">Travel Duration</p>
          <p className="mt-1 font-medium text-slate-200">{result.durationMin} min</p>
        </div>
        <div>
          <p className="text-slate-500">Pickup Wait</p>
          <p className="mt-1 font-medium text-slate-200">{result.pickupWaitMin} min</p>
        </div>
        <div>
          <p className="text-slate-500">Station ETA</p>
          <p className="mt-1 font-medium text-slate-200">{timeLabel(result.etaAtStation)}</p>
        </div>
        <div>
          <p className="text-slate-500">Leave By</p>
          <p
            className={`mt-1 font-medium ${
              result.leaveByTime ? "text-emerald-300" : "text-slate-500"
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
