// components/leg2-trunk/TrainScheduleSelector.tsx
// Lists real trains for the searched route (direct + one-change), ranked door to door.
"use client";

import React, { useState } from "react";
import { Clock, AlertCircle, Repeat, MapPin, Info, ExternalLink, ChevronDown } from "lucide-react";
import { formatDay } from "@/lib/universal/dates";
import { ResolvedHub } from "@/lib/geocoding";
import type { TrunkTrain } from "@/lib/universal/types";

export type { TrunkTrain } from "@/lib/universal/types";

function fmtDuration(min?: number, hours?: number) {
  const m = Math.round(min ?? (hours ?? 0) * 60);
  const h = Math.floor(m / 60);
  return `${h}h ${String(m % 60).padStart(2, "0")}m`;
}

const INITIAL_TRAINS = 4;

/** "09:36 AM (+1d)" -> big time + small day marker, never wraps */
function TimeText({ value }: { value: string }) {
  const m = value.match(/^(.*?)\s*\((\+\d+d)\)\s*$/);
  return (
    <p className="whitespace-nowrap text-lg font-black text-ink sm:text-xl">
      {m ? m[1] : value}
      {m && <sup className="ml-0.5 text-[11px] font-bold text-orange-600">{m[2]}</sup>}
    </p>
  );
}

function stationDistance(km?: number) {
  if (km === undefined) return "";
  return km < 1 ? "at your start" : `${Math.round(km)} km from start`;
}

interface TrainScheduleSelectorProps {
  trains: TrunkTrain[];
  sourceHub: ResolvedHub;
  destHub: ResolvedHub;
  selectedTrainNumber: string;
  onSelectTrain: (train: TrunkTrain) => void;
  simulatedDelayMin: number;
  onSimulateDelay: (delayMin: number) => void;
  dataNote?: string;
  /** "YYYY-MM-DD" shown next to the booking button */
  travelDate?: string;
}

export function TrainScheduleSelector({
  trains,
  sourceHub,
  destHub,
  selectedTrainNumber,
  onSelectTrain,
  simulatedDelayMin,
  onSimulateDelay,
  dataNote,
  travelDate,
}: TrainScheduleSelectorProps) {
  const [showAll, setShowAll] = useState(false);
  const selectedIdx = trains.findIndex((t) => t.number === selectedTrainNumber);
  const visible =
    showAll || trains.length <= INITIAL_TRAINS + 1
      ? trains
      : trains.filter((_, i) => i < INITIAL_TRAINS || i === selectedIdx);
  const hiddenCount = trains.length - visible.length;
  return (
    <div className="bv-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-base font-black text-ink">
            {trains.length ? `${trains.length} train option${trains.length > 1 ? "s" : ""}` : "No train found"}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Near {sourceHub.name} → near {destHub.name} · sorted by total door-to-door time
          </p>
        </div>
        {trains.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
              <Clock className="h-3.5 w-3.5" /> What if it runs late?
            </span>
            {[0, 15, 35, 60].map((delay) => (
              <button
                key={delay}
                type="button"
                onClick={() => onSimulateDelay(delay)}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-bold transition ${
                  simulatedDelayMin === delay
                    ? delay === 0
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-orange-300 bg-orange-50 text-orange-700"
                    : "border-slate-200 bg-white text-slate-500 hover:text-ink"
                }`}
              >
                {delay === 0 ? "On time" : `+${delay}m`}
              </button>
            ))}
          </div>
        )}
      </div>

      {trains.length === 0 ? (
        <div className="p-6 text-sm text-slate-600">
          We couldn&apos;t find a direct train or a single-change connection between stations near these two places.
          Flying (below) or a bus/cab to a bigger station may work better.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visible.map((train) => {
            const isSelected = selectedTrainNumber === train.number;
            return (
              <li key={train.number}>
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  onClick={() => onSelectTrain(train)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectTrain(train);
                    }
                  }}
                  className={`relative block w-full cursor-pointer p-5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${
                    isSelected ? "bg-brand-50/60" : "hover:bg-slate-50"
                  }`}
                >
                  {isSelected && <span className="absolute inset-y-0 left-0 w-1 bg-brand-500" />}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black leading-snug text-ink">{train.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        #{train.number} · {train.type}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {train.classes.map((c) => (
                        <span key={c} className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-bold text-slate-600">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Timing row */}
                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <TimeText value={train.departureTime} />
                      <p className="truncate text-xs text-slate-500">
                        {train.originName ?? train.originHubCode} ({train.originHubCode})
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="whitespace-nowrap text-xs font-bold text-slate-500">{fmtDuration(train.durationMin, train.durationHours)}</p>
                      <div className="relative mx-auto my-1 h-px w-14 bg-slate-300 sm:w-24">
                        {train.changeAt && (
                          <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500" />
                        )}
                      </div>
                      <p className={`text-[11px] font-bold ${train.changeAt ? "text-orange-600" : "text-emerald-600"}`}>
                        {train.changeAt ? "1 change" : "Direct"}
                      </p>
                    </div>
                    <div className="min-w-0 text-right">
                      <TimeText value={train.arrivalTime} />
                      <p className="truncate text-xs text-slate-500">
                        {train.destName ?? train.destHubCode} ({train.destHubCode})
                      </p>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    {train.changeAt && (
                      <span className="inline-flex items-center gap-1 font-bold text-orange-700">
                        <Repeat className="h-3.5 w-3.5" />
                        Change at {train.changeAt.name} ({fmtDuration(train.changeAt.waitMin)} wait)
                      </span>
                    )}
                    {train.boardingDistanceKm !== undefined && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        Station {stationDistance(train.boardingDistanceKm)} · {Math.round(train.alightingDistanceKm ?? 0)} km from destination
                      </span>
                    )}
                    {train.doorToDoorMin && (
                      <span className="font-bold text-slate-700">Door to door ≈ {fmtDuration(train.doorToDoorMin)}</span>
                    )}
                    {isSelected && simulatedDelayMin > 0 && (
                      <span className="inline-flex items-center gap-1 font-bold text-orange-700">
                        <AlertCircle className="h-3.5 w-3.5" /> Planning for +{simulatedDelayMin} min
                      </span>
                    )}
                  </div>

                  {/* Booking */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <p className="text-xs text-slate-500">
                      {(train.legs ?? [train]).map((leg, k) => (
                        <span key={leg.number}>
                          {k > 0 && " · then "}
                          <b className="text-slate-700">
                            {leg.originHubCode} → {leg.destHubCode}
                          </b>
                          {k === 0 && travelDate ? `, ${formatDay(travelDate)}` : ""}
                        </span>
                      ))}
                      {train.legs ? " (book both)" : ""}
                    </p>
                    <a
                      href="https://www.irctc.co.in/nget/train-search"
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="bv-cta inline-flex items-center gap-1.5 px-4 py-1.5 text-xs normal-case tracking-normal"
                    >
                      Book on IRCTC <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
          {hiddenCount > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="flex w-full items-center justify-center gap-1.5 py-3.5 text-sm font-bold text-brand-600 transition hover:bg-brand-50"
              >
                Show {hiddenCount} more train{hiddenCount > 1 ? "s" : ""}
                <ChevronDown className="h-4 w-4" />
              </button>
            </li>
          )}
        </ul>
      )}

      {dataNote && (
        <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50 px-5 py-3 text-[11px] text-slate-500">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" />
          {dataNote}
        </p>
      )}
    </div>
  );
}
