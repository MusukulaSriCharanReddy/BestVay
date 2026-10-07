// components/train/TrainTrackerCard.tsx
import React from "react";
import { Check } from "lucide-react";
import trainsConfig from "@/config/trains.json";

interface TrainTrackerCardProps {
  pnr: string;
  onPnrChange: (pnr: string) => void;
  selectedTrainNumber: string;
  onTrainSelect: (trainNo: string) => void;
  activeTrain: {
    number: string;
    name: string;
    from: string;
    to: string;
    departure: string;
    arrival: string;
    refArrival: string;
    origin?: boolean;
  };
  platform: string;
  trainStatus: string;
  trainSource: string;
  simulatedDelayMin: number;
  onDelayChange: (delay: number) => void;
}

export function TrainTrackerCard({
  pnr,
  onPnrChange,
  selectedTrainNumber,
  onTrainSelect,
  activeTrain,
  platform,
  trainStatus,
  trainSource,
  simulatedDelayMin,
  onDelayChange,
}: TrainTrackerCardProps) {
  const platformNumber = platform ? Number(platform) : null;
  const gateSide =
    platformNumber && platformNumber <= 5
      ? "Bhoiguda Entrance / Main Side (Platform 1 side)"
      : platformNumber && platformNumber <= 10
      ? "Chilkalguda Entrance / Rear Side (Platform 10 side)"
      : "Secunderabad Junction Main Side";

  return (
    <div className="mt-5 flex flex-col gap-3">
      {/* Confirmed Ticket Header & Local PNR Input */}
      <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
            <Check aria-hidden="true" className="size-5" />
          </div>
          <div>
            <p className="font-medium text-emerald-100">
              Onward Ticket Confirmed
            </p>
            <p className="text-xs text-emerald-200/60">
              We&apos;ll synchronize your feeder departure around your live train.
            </p>
          </div>
        </div>
        <label className="mt-4 flex flex-col gap-2 text-xs font-medium text-emerald-100/70">
          Train Number / PNR (Stored on device only)
          <input
            value={pnr}
            onChange={(event) => onPnrChange(event.target.value)}
            placeholder="e.g. 12723 or 10-digit PNR"
            className="rounded-xl border border-emerald-400/20 bg-[#091522]/70 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-emerald-300"
          />
        </label>
      </div>

      {/* Train Selector & Status Information */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <label className="flex flex-col gap-2 text-xs font-medium text-slate-400">
          Select Confirmed Corridor Service
          <select
            aria-label="Select confirmed train"
            value={selectedTrainNumber}
            onChange={(event) => onTrainSelect(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#091522] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-amber-300"
          >
            {trainsConfig.trains.map((train) => (
              <option key={train.number} value={train.number}>
                {train.number} — {train.name} (to {train.to})
              </option>
            ))}
          </select>
        </label>

        {/* Live / Timetable Status Card */}
        <div className="mt-4 rounded-2xl border border-sky-300/20 bg-sky-300/[0.06] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-white">
                {activeTrain.number} — {activeTrain.name} ({activeTrain.from} → {activeTrain.to})
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Scheduled Departure from SC: {activeTrain.departure}
              </p>
              {platform && (
                <p className="mt-2 text-sm font-medium text-sky-100">
                  Boarding Platform {platform} ({gateSide})
                </p>
              )}
            </div>
            <span
              className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${
                trainStatus === "DELAYED"
                  ? "border-amber-300/30 bg-amber-300/10 text-amber-200"
                  : "border-emerald-300/20 bg-emerald-300/10 text-emerald-200"
              }`}
            >
              {trainStatus}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            NTES Status: {trainStatus} • Platform {platform ?? "—"} • Data: {trainSource}
          </p>
        </div>

        {/* Originating vs Transit Halt Notice */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span
              className={`inline-block rounded-full border px-2 py-1 text-[10px] font-semibold ${
                activeTrain.origin
                  ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-200"
                  : "border-amber-300/20 bg-amber-300/10 text-amber-200"
              }`}
            >
              {activeTrain.origin
                ? "Originating Train — Rake parked early at SC"
                : "Transit Halt — Strict 5–10 min boarding window"}
            </span>
          </div>
          <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            Demo mode — Simulated delay
          </span>
        </div>

        <p className="mt-4 text-xs leading-5 text-slate-400">
          Feeder Target Cutoff: {activeTrain.refArrival} IST{" "}
          <span className="text-slate-600">|</span> Departure: {activeTrain.departure} · Arrival: {activeTrain.arrival}
        </p>

        {/* Demo Delay Controls (AFR V1-06) */}
        <div
          className="mt-4 flex flex-wrap gap-2"
          role="group"
          aria-label="Simulated train delay"
        >
          <span className="self-center text-[11px] font-medium text-slate-500">
            Simulated Delay:
          </span>
          {([0, 15, 35, 60] as const).map((delay) => (
            <button
              key={delay}
              type="button"
              onClick={() => onDelayChange(delay)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                simulatedDelayMin === delay
                  ? "border-amber-300 bg-amber-300/15 text-amber-200"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {delay === 0 ? "On Time (0m)" : `+${delay}m`}
            </button>
          ))}
        </div>

        {/* 60+ min delay alert banner (AFR §4.5) */}
        {simulatedDelayMin >= 60 && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 py-2.5 text-xs leading-5 text-amber-100"
          >
            ⚠️ <strong>Train delayed by 60+ mins:</strong> Estimated New Delhi arrival is pushed back. We recommend notifying your hotel or onward transport of a late arrival.
          </div>
        )}
      </div>
    </div>
  );
}
