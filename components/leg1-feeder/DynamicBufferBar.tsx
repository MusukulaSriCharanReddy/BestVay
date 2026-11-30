// components/leg1-feeder/DynamicBufferBar.tsx
"use client";

import React from "react";
import {
  Clock,
  ShieldCheck,
  CloudRain,
  Users,
  Luggage,
  MapPin,
  Mountain,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { BufferBreakdown } from "@/lib/engine/types";

interface DynamicBufferBarProps {
  buffer: BufferBreakdown;
  trainDepartureTime: string; // e.g. "06:25 AM" or "06:25"
  trainDelayMin?: number;
  roadTravelDurationMin: number;
  leaveByTime: string;
  isMountainous?: boolean;
  isRaining?: boolean;
  isPeak?: boolean;
  hasHeavyLuggage?: boolean;
  isSeniorOrGroup?: boolean;
  onToggleRain?: () => void;
  onToggleLuggage?: () => void;
  onToggleGroup?: () => void;
}

export function DynamicBufferBar({
  buffer,
  trainDepartureTime,
  trainDelayMin = 0,
  roadTravelDurationMin,
  leaveByTime,
  isMountainous = false,
  isRaining = false,
  isPeak = false,
  hasHeavyLuggage = false,
  isSeniorOrGroup = false,
  onToggleRain,
  onToggleLuggage,
  onToggleGroup,
}: DynamicBufferBarProps) {
  const totalBuffer = buffer.requiredTotal;
  const terrainMultiplier = buffer.terrainMultiplier || (isMountainous ? 1.35 : 1.0);

  return (
    <div className="bv-card p-5 sm:p-6">
      {/* Header with Leave By Alarm */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 border border-brand-200">
              <Clock className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-ink">
              When to leave
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Includes traffic, station walking time and any train delay
          </p>
        </div>

        {/* Departure Alarm Pill */}
        <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-2.5 border border-brand-200 ">
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
              Leave home at
            </div>
            <div className="text-xl font-extrabold text-brand-600">
              {leaveByTime}
            </div>
          </div>
          <div className="h-8 w-px bg-brand-50" />
          <div className="text-left text-[11px] text-slate-600">
            <div>Train Dep: <span className="font-semibold text-ink">{trainDepartureTime}</span></div>
            {trainDelayMin > 0 && (
              <div className="text-emerald-700 font-semibold">
                Shifted +{trainDelayMin}m for live delay
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Visual Buffer Breakdown Stacked Bar */}
      <div className="py-5">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span className="text-slate-600 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Required Total Safety Buffer:
            <span className="text-ink font-bold text-sm ml-1">{totalBuffer} mins</span>
          </span>
          {isMountainous && (
            <span className="inline-flex items-center gap-1 text-[11px] text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
              <Mountain className="h-3 w-3" />
              1.35x Terrain Multiplier Applied
            </span>
          )}
        </div>

        {/* Segmented Progress Bar */}
        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-50 p-0.5 ring-1 ring-slate-200">
          {/* Base Buffer */}
          <div
            style={{ width: `${(buffer.base / totalBuffer) * 100}%` }}
            className="h-full bg-emerald-500 rounded-l-full transition-all duration-300"
            title={`Base Buffer: ${buffer.base}m`}
          />
          {/* Traffic / Peak Delay */}
          {(buffer.peak > 0 || (buffer.trafficDelay || 0) > 0) && (
            <div
              style={{
                width: `${
                  ((buffer.trafficDelay || buffer.peak) / totalBuffer) * 100
                }%`,
              }}
              className="h-full bg-brand-500 transition-all duration-300"
              title={`Traffic Delay Margin: ${buffer.trafficDelay || buffer.peak}m`}
            />
          )}
          {/* Weather Buffer */}
          {buffer.weather > 0 && (
            <div
              style={{ width: `${(buffer.weather / totalBuffer) * 100}%` }}
              className="h-full bg-brand-500 transition-all duration-300"
              title={`Weather Precipitation: ${buffer.weather}m`}
            />
          )}
          {/* Station Gate Walk */}
          <div
            style={{ width: `${(buffer.station / totalBuffer) * 100}%` }}
            className="h-full bg-brand-500 transition-all duration-300"
            title={`Station Gate Walk: ${buffer.station}m`}
          />
          {/* Luggage / Profile Extra */}
          {buffer.profileExtra > 0 && (
            <div
              style={{ width: `${(buffer.profileExtra / totalBuffer) * 100}%` }}
              className="h-full bg-brand-500 rounded-r-full transition-all duration-300"
              title={`Luggage / Group Penalty: ${buffer.profileExtra}m`}
            />
          )}
        </div>

        {/* Legend Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 text-[11px]">
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Base: <strong>{buffer.base}m</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            <span>
              Traffic: <strong>{buffer.trafficDelay || buffer.peak}m</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            <span>Weather: <strong>{buffer.weather}m</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            <span>Gate Walk: <strong>{buffer.station}m</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            <span>Luggage/Party: <strong>{buffer.profileExtra}m</strong></span>
          </div>
        </div>
      </div>

      {/* Interactive Condition Toggles */}
      <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 mr-2">
          Dynamic Condition Modifiers:
        </span>

        {/* Rain Toggle */}
        <button
          type="button"
          onClick={onToggleRain}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition border ${
            isRaining
              ? "bg-brand-50 border-brand-300 text-brand-600"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
          }`}
        >
          <CloudRain className="h-3.5 w-3.5" />
          <span>Heavy Rain (+15m)</span>
        </button>

        {/* Heavy Luggage Toggle */}
        <button
          type="button"
          onClick={onToggleLuggage}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition border ${
            hasHeavyLuggage
              ? "bg-brand-50 border-brand-300 text-brand-600"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
          }`}
        >
          <Luggage className="h-3.5 w-3.5" />
          <span>Heavy Bags (+10m)</span>
        </button>

        {/* Group / Senior Toggle */}
        <button
          type="button"
          onClick={onToggleGroup}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition border ${
            isSeniorOrGroup
              ? "bg-brand-50 border-brand-300 text-brand-600"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Traveling with Seniors / Family (+10m)</span>
        </button>
      </div>
    </div>
  );
}
