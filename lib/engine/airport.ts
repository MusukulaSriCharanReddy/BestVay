// lib/engine/airport.ts
import rulesConfig from "@/config/rules.json";

export interface AirportBufferBreakdown {
  terminalBuffer: number;
  weather: number;
  peak: number;
  totalBuffer: number;
  isDigiYatra: boolean;
  savingsMinutes: number;
}

export interface AirportDoorToDoorPlan {
  destinationAirport: string;
  roadDistanceKm: number;
  roadDurationMin: number;
  terminalBufferMin: number;
  flightDurationMin: number;
  onwardCabMin: number;
  totalDoorToDoorMin: number;
  leaveByTime: string;
}

export function calculateAirportBuffer(
  isDigiYatra: boolean,
  isRaining: boolean,
  isPeak: boolean
): AirportBufferBreakdown {
  const terminalBuffer = isDigiYatra
    ? rulesConfig.airport.terminal_buffer_digiyatra // 75m
    : rulesConfig.airport.terminal_buffer_standard; // 120m

  const weather = isRaining ? rulesConfig.buffer.weather : 0;
  const peak = isPeak ? rulesConfig.buffer.peak : 0;

  const totalBuffer = terminalBuffer + weather + peak;
  const savingsMinutes = isDigiYatra ? 45 : 0; // 120 - 75 = 45m

  return {
    terminalBuffer,
    weather,
    peak,
    totalBuffer,
    isDigiYatra,
    savingsMinutes,
  };
}

export function computeAirportDoorToDoor(
  flightDeparture: Date,
  isDigiYatra: boolean,
  isRaining: boolean,
  isPeak: boolean
): AirportDoorToDoorPlan {
  const bufferBreakdown = calculateAirportBuffer(isDigiYatra, isRaining, isPeak);
  const roadDurationMin = isPeak ? 80 : 65; // Ghatkesar to RGIA via ORR (~48 km)
  const flightDurationMin = 135; // ~2h 15m
  const onwardCabMin = 45; // DEL airport to central Delhi

  const leaveByTimestamp =
    flightDeparture.getTime() -
    (roadDurationMin + bufferBreakdown.totalBuffer) * 60 * 1000;

  const leaveByDate = new Date(leaveByTimestamp);
  const leaveByTime = leaveByDate.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const totalDoorToDoorMin =
    roadDurationMin +
    bufferBreakdown.terminalBuffer +
    flightDurationMin +
    onwardCabMin;

  return {
    destinationAirport: "RGIA (HYD) → DEL",
    roadDistanceKm: 48.5,
    roadDurationMin,
    terminalBufferMin: bufferBreakdown.totalBuffer,
    flightDurationMin,
    onwardCabMin,
    totalDoorToDoorMin,
    leaveByTime,
  };
}
