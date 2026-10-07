// components/train/TrainSearchList.tsx
"use client";

import React, { useState } from "react";
import { Train, Clock, MapPin, CheckCircle, ExternalLink } from "lucide-react";

export interface TrainItem {
  number: string;
  name: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  refArrival: string;
  haltMinutes: number;
  origin: boolean;
  defaultPlatform: string;
}

interface TrainSearchListProps {
  trains: TrainItem[];
  selectedTrainNumber: string;
  onSelectTrain: (trainNumber: string) => void;
  travelDate: string;
}

const FARE_MAP: Record<string, Record<string, number>> = {
  "12723": { "1A": 4120, "2A": 2430, "3A": 1690, SL: 640 },
  "12437": { "1A": 4910, "2A": 3150, "3A": 2240 },
  "22691": { "1A": 4910, "2A": 3150, "3A": 2240 },
  "12721": { "1A": 3950, "2A": 2320, "3A": 1610, SL: 610 },
};

export function TrainSearchList({
  trains,
  selectedTrainNumber,
  onSelectTrain,
  travelDate,
}: TrainSearchListProps) {
  const [selectedClass, setSelectedClass] = useState<Record<string, string>>({
    "12723": "3A",
    "12437": "3A",
    "22691": "3A",
    "12721": "SL",
  });

  const handleClassChange = (trainNo: string, cls: string) => {
    setSelectedClass((prev) => ({ ...prev, [trainNo]: cls }));
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Train className="size-4 text-amber-400" />
            Available Rail Corridors (Secunderabad ➔ New Delhi)
          </h3>
          <p className="text-xs text-slate-400">
            Select a train to synchronize door-to-door departure times and safety buffers.
          </p>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
          {trains.length} Trains Found
        </span>
      </div>

      <div className="space-y-3">
        {trains.map((train) => {
          const isSelected = train.number === selectedTrainNumber;
          const currentCls = selectedClass[train.number] || "3A";
          const fares = FARE_MAP[train.number] || { "3A": 1690 };
          const fare = fares[currentCls] || fares["3A"] || 1690;

          return (
            <div
              key={train.number}
              onClick={() => onSelectTrain(train.number)}
              className={`rounded-xl border p-3.5 transition cursor-pointer ${
                isSelected
                  ? "border-amber-400 bg-amber-400/[0.06] ring-1 ring-amber-400/40"
                  : "border-white/10 bg-slate-950/40 hover:border-white/25 hover:bg-slate-950/80"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-400/20 px-2 py-0.5 text-xs font-mono font-bold text-amber-300">
                      {train.number}
                    </span>
                    <h4 className="font-bold text-white text-sm">{train.name}</h4>
                    {isSelected && (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400">
                        <CheckCircle className="size-3.5" /> Active Choice
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <Clock className="size-3.5 text-slate-400" />
                      <span>Departs: <strong className="text-white">{train.departure}</strong></span>
                    </div>
                    <div>
                      <span>Arrives: <strong className="text-white">{train.arrival}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-slate-400" />
                      <span>Platform: <strong className="text-emerald-400">PF {train.defaultPlatform}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 border-t border-white/5 pt-2 sm:border-0 sm:pt-0">
                  {/* Class Selector */}
                  <div className="flex gap-1">
                    {Object.keys(fares).map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClassChange(train.number, cls);
                        }}
                        className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                          currentCls === cls
                            ? "bg-amber-400 text-slate-950"
                            : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-white">₹{fare}</p>
                    <p className="text-[10px] text-slate-400">IRCTC Fare</p>
                  </div>

                  <a
                    href={`https://www.irctc.co.in/nget/booking/train-list?trainNo=${train.number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-lg bg-white/10 p-2 text-slate-300 hover:bg-amber-400 hover:text-slate-950 transition"
                    title="Book on IRCTC official portal"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
