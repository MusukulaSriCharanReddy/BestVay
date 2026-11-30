// lib/engine/buffer.ts
import rulesConfig from "@/config/rules.json";
import { BufferBreakdown } from "./types";

export function isPeakHour(date: Date = new Date()): boolean {
  const timeVal = date.getHours() * 60 + date.getMinutes();
  const windows = rulesConfig.peak_windows; // [["08:00", "10:30"], ["17:00", "20:30"]]

  return windows.some(([start, end]) => {
    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);
    const startVal = startH * 60 + startM;
    const endVal = endH * 60 + endM;
    return timeVal >= startVal && timeVal <= endVal;
  });
}

/**
 * Dynamic Buffer Formula (Phase 2):
 * Total Buffer = Base (30m) + Traffic Delay Margin * k_terrain + Weather Buffer (0-15m) + Station Gate Walk (10-15m) + Luggage Penalty (10m)
 * Where k_terrain = 1.35 for mountainous/hilly routes, 1.0 for plains/urban.
 */
export function calculateRequiredBuffer(
  isRaining: boolean,
  isPeak: boolean,
  isSeniorOrGroup: boolean,
  isMajorStation: boolean = false,
  isMountainous: boolean = false,
  trafficDelayMargin: number = 0,
  hasHeavyLuggage: boolean = false
): BufferBreakdown {
  const base = rulesConfig.buffer.base || 30;
  const weather = isRaining ? rulesConfig.buffer.weather || 15 : 0;
  const peak = isPeak ? rulesConfig.buffer.peak || 15 : 0;
  const station = isMajorStation ? 15 : rulesConfig.buffer.station || 10;
  const luggagePenalty = hasHeavyLuggage ? 10 : 0;
  const profileExtra =
    (isSeniorOrGroup ? rulesConfig.profile.group_extra || 10 : 0) +
    luggagePenalty;

  const terrainMultiplier = isMountainous ? 1.35 : 1.0;
  const trafficDelay = Math.round((trafficDelayMargin + peak) * terrainMultiplier);

  // If trafficDelayMargin was explicitly provided, use trafficDelay; otherwise use peak
  const effectiveTraffic = trafficDelayMargin > 0 ? trafficDelay : peak;
  const total = base + weather + effectiveTraffic + station + profileExtra;

  return {
    base,
    weather,
    peak: effectiveTraffic,
    station,
    profileExtra,
    trafficDelay: effectiveTraffic,
    luggagePenalty,
    terrainMultiplier,
    requiredTotal: total,
  };
}

export interface DynamicBufferInput {
  isRaining?: boolean;
  weatherDelayMin?: number;
  isPeak?: boolean;
  trafficDelayMargin?: number;
  hasHeavyLuggage?: boolean;
  isSeniorOrGroup?: boolean;
  isMajorStation?: boolean;
  isMountainous?: boolean;
}

export function calculateDynamicSafetyBuffer(options: DynamicBufferInput): BufferBreakdown {
  return calculateRequiredBuffer(
    !!options.isRaining,
    !!options.isPeak,
    !!options.isSeniorOrGroup,
    !!options.isMajorStation,
    !!options.isMountainous,
    options.trafficDelayMargin || 0,
    !!options.hasHeavyLuggage
  );
}
