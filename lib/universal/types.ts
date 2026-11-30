// lib/universal/types.ts
// Shared (client + server) types for the universal, location-agnostic trip engine.
import type { ResolvedHub } from "@/lib/geocoding";

export interface PlaceResult {
  /** What the user typed */
  query: string;
  /** Short display name, e.g. "Panaji, Goa" */
  name: string;
  lat: number;
  lng: number;
  state?: string;
  source: "coordinates" | "osm" | "offline";
}

export interface TrunkTrain {
  number: string;
  name: string;
  originHubCode: string;
  destHubCode: string;
  /** "06:25 AM" */
  departureTime: string;
  /** "09:05 AM (+1d)" */
  arrivalTime: string;
  durationHours: number;
  /** Platform is not in the timetable data — empty string means unknown */
  platform: string;
  classes: string[];
  daysOfRun: string;
  type: string;

  // Universal-engine extras (optional so older callers keep working)
  originName?: string;
  destName?: string;
  originLat?: number;
  originLng?: number;
  destLat?: number;
  destLng?: number;
  durationMin?: number;
  distanceKm?: number;
  /** Road distance (straight-line km) from the user's start point to the boarding station */
  boardingDistanceKm?: number;
  /** From the alighting station to the user's final destination */
  alightingDistanceKm?: number;
  /** Door-to-door estimate in minutes (road + train + road) */
  doorToDoorMin?: number;
  /** Present when the option needs one change of train */
  changeAt?: { code: string; name: string; waitMin: number };
  legs?: TrunkTrain[];
}

export interface CorridorResponse {
  success: true;
  origin: PlaceResult & { isMountainous: boolean };
  destination: PlaceResult & { isMountainous: boolean };
  originRail: ResolvedHub;
  destRail: ResolvedHub;
  originAir: ResolvedHub;
  destAir: ResolvedHub;
  trains: TrunkTrain[];
  /** Straight-line distance between the two places */
  crowFlyKm: number;
  dataNote: string;
}

export interface CorridorError {
  success: false;
  error: string;
  field?: "origin" | "destination";
}
