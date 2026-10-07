// components/train/TrainTrackerCard.tsx
"use client";

import React, { useState } from "react";
import { Check, Train, MapPin, AlertTriangle, UserCheck, Shield } from "lucide-react";
import trainsConfig from "@/config/trains.json";

export interface PnrVerifiedData {
  pnr: string;
  trainNumber: string;
  trainName: string;
  platform: string;
  chartPrepared: boolean;
  class: string;
  passengers: Array<{
    number: number;
    coach: string;
    berth: string;
    berthType: string;
    bookingStatus: string;
  }>;
}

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
  pnrData?: PnrVerifiedData | null;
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
  pnrData,
}: TrainTrackerCardProps) {
  const platformNumber = platform ? Number(platform) : null;
  const gateSide =
    platformNumber && platformNumber <= 5
      ? "Bhoiguda Entrance / Main Side (Platform 1 side)"
      : platformNumber && platformNumber <= 10
      ? "Chilkalguda Entrance / Rear Side (Platform 10 side)"
      : "Secunderabad Junction Main Side";

  const userCoach = pnrData?.passengers?.[0]?.coach || "B3";

  return (
    <div className="mt-5 flex flex-col gap-4">
      {/* Verified PNR Passenger Card */}
      {pnrData && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.08] p-4 shadow-lg shadow-emerald-500/5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/20 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="size-5 text-emerald-400" />
              <div>
                <p className="text-sm font-bold text-white">IRCTC Verified Booking</p>
                <p className="text-xs font-mono text-emerald-300">PNR: {pnrData.pnr}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-400/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                {pnrData.chartPrepared ? "Chart Prepared" : "Chart Under Prep"}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                Class {pnrData.class}
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            {pnrData.passengers.map((p) => (
              <div key={p.number} className="rounded-xl bg-slate-900/60 p-2.5 border border-white/5">
                <p className="text-[10px] text-slate-400">Passenger {p.number}</p>
                <p className="text-sm font-bold text-white mt-0.5">
                  Coach {p.coach} · Berth {p.berth}
                </p>
                <p className="text-[10px] text-emerald-400 font-medium">
                  {p.berthType} ({p.bookingStatus})
                </p>
              </div>
            ))}
          </div>

          {/* Coach Layout Visualizer */}
          <div className="mt-3.5 border-t border-emerald-400/15 pt-3">
            <p className="text-[11px] font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Train className="size-3.5 text-emerald-400" /> Platform Coach Layout (SC Platform {platform})
            </p>
            <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] font-mono scrollbar-thin">
              {["LOCO", "SLR", "GS", "S1", "S2", "S3", "B1", "B2", "B3", "B4", "A1", "A2", "H1", "SLR"].map(
                (c, i) => (
                  <span
                    key={i}
                    className={`rounded px-1.5 py-1 font-bold whitespace-nowrap transition ${
                      c === userCoach
                        ? "bg-emerald-400 text-slate-950 ring-2 ring-emerald-300 font-extrabold animate-pulse"
                        : "bg-slate-800 text-slate-300 border border-white/10"
                    }`}
                  >
                    {c}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Train Selector & Status Information */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
        <label className="flex flex-col gap-2 text-xs font-medium text-slate-300">
          Select Confirmed Corridor Service
          <select
            aria-label="Select confirmed train"
            value={selectedTrainNumber}
            onChange={(event) => onTrainSelect(event.target.value)}
            className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm font-medium text-white outline-none focus:border-amber-400 cursor-pointer"
          >
            {trainsConfig.trains.map((train) => (
              <option key={train.number} value={train.number}>
                {train.number} — {train.name} (to {train.to})
              </option>
            ))}
          </select>
        </label>

        {/* Live / Timetable Status Card */}
        <div className="mt-4 rounded-xl border border-sky-400/20 bg-sky-950/25 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold text-white text-base">
                {activeTrain.number} — {activeTrain.name} ({activeTrain.from} ➔ {activeTrain.to})
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Scheduled Departure from SC: <strong className="text-white">{activeTrain.departure}</strong>
              </p>
              {platform && (
                <p className="mt-2 text-xs font-semibold text-sky-200 flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-sky-400 shrink-0" />
                  Boarding Platform {platform} · {gateSide}
                </p>
              )}
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                trainStatus === "DELAYED"
                  ? "border-amber-400/30 bg-amber-400/15 text-amber-300"
                  : "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
              }`}
            >
              {trainStatus}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-slate-400 border-t border-sky-400/10 pt-2">
            NTES Live Status: {trainStatus} • Platform {platform ?? "—"} • Telemetry Source: {trainSource}
          </p>
        </div>

        {/* Originating vs Transit Halt Notice */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
              activeTrain.origin
                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                : "border-amber-400/20 bg-amber-400/10 text-amber-300"
            }`}
          >
            {activeTrain.origin
              ? "Originating Train — Rake parked early at SC"
              : "Transit Halt — Strict 5–10 min boarding window"}
          </span>

          <span className="text-xs text-slate-400">
            Target Cutoff: <strong className="text-white">{activeTrain.refArrival}</strong>
          </span>
        </div>

        {/* Demo Delay Simulator Controls */}
        <div
          className="mt-4 rounded-xl bg-slate-950/60 p-3 border border-white/5"
          role="group"
          aria-label="Simulated train delay"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-300">
              Interactive Delay Simulator & Propagation Engine:
            </span>
            <span className="text-[11px] font-mono text-amber-400 font-bold">
              Current: +{simulatedDelayMin}m
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {([0, 15, 35, 60, 120] as const).map((delay) => (
              <button
                key={delay}
                type="button"
                onClick={() => onDelayChange(delay)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  simulatedDelayMin === delay
                    ? "border-amber-400 bg-amber-400/20 text-amber-300 shadow-sm"
                    : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                {delay === 0 ? "On Time (0m)" : `+${delay}m`}
              </button>
            ))}
          </div>
        </div>

        {/* 60+ min delay alert banner */}
        {simulatedDelayMin >= 60 && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100 flex items-start gap-2.5"
          >
            <AlertTriangle className="size-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>Train delayed by {simulatedDelayMin}+ mins:</strong> Estimated arrival at New Delhi is significantly pushed back. BestVay recommends notifying your hotel or onward transport of a delayed arrival.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
