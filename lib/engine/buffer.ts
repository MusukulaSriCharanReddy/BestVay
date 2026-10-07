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

export function calculateRequiredBuffer(
  isRaining: boolean,
  isPeak: boolean,
  isSeniorOrGroup: boolean,
): BufferBreakdown {
  const base = rulesConfig.buffer.base; // 30
  const weather = isRaining ? rulesConfig.buffer.weather : 0; // 15
  const peak = isPeak ? rulesConfig.buffer.peak : 0; // 15
  const station = rulesConfig.buffer.station; // 10
  const profileExtra = isSeniorOrGroup
    ? rulesConfig.profile.group_extra || 10
    : 0;

  return {
    base,
    weather,
    peak,
    station,
    profileExtra,
    requiredTotal: base + weather + peak + station + profileExtra,
  };
}
