// lib/engine/gates.ts
import stationsConfig from "@/config/stations.json";

export interface StationGateInfo {
  gateId: string;
  gateName: string;
  lat: number;
  lon: number;
  recommendation: string;
}

export function resolveStationGate(
  stationCode: string = "SC",
  platformNumber?: number | string | null,
): StationGateInfo {
  const station = (stationsConfig as Record<string, any>)[stationCode] || stationsConfig.SC;
  const num = platformNumber != null ? Number(platformNumber) : 1;

  const matchedGate = station.gates?.find((gate: any) =>
    gate.platforms.includes(num)
  );

  if (matchedGate) {
    return {
      gateId: matchedGate.id,
      gateName: matchedGate.name,
      lat: matchedGate.lat,
      lon: matchedGate.lon,
      recommendation: `Platform ${num} connects directly to ${matchedGate.name}.`,
    };
  }

  // Fallback to primary entrance
  const primaryGate = station.gates?.[0] || {
    id: "MAIN_ENTRANCE",
    name: `${station.name} Main Entrance`,
    lat: station.lat,
    lon: station.lon,
  };

  return {
    gateId: primaryGate.id,
    gateName: primaryGate.name,
    lat: primaryGate.lat,
    lon: primaryGate.lon,
    recommendation: "Please confirm live platform on arrival at the station.",
  };
}
