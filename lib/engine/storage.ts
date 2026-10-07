// lib/engine/storage.ts

export interface SavedTripState {
  id: string;
  origin: string;
  destination: string;
  travelDate: string;
  ticketState: "book" | "confirmed";
  pnr?: string;
  trainNumber?: string;
  luggage: string;
  passengers: string;
  savedAt: string;
}

export interface TripOutcomeLog {
  timestamp: string;
  mode: string;
  predictedDurationMin: number;
  actualDurationMin: number;
  trafficVarianceMin: number;
  isPeak: boolean;
  isRaining: boolean;
}

const STORAGE_KEY_TRIP = "bestvay_active_trip";
const STORAGE_KEY_VAULT = "bestvay_offline_vault";
const STORAGE_KEY_OUTCOMES = "bestvay_trip_outcomes";

export function saveTripLocally(trip: SavedTripState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_TRIP, JSON.stringify(trip));
  } catch {
    // Local storage quota exceeded or disabled
  }
}

export function loadSavedTrip(): SavedTripState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRIP);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveOfflineVaultSnapshot(snapshot: any): void {
  if (typeof window === "undefined") return;
  try {
    const payload = {
      savedAt: new Date().toISOString(),
      data: snapshot,
    };
    localStorage.setItem(STORAGE_KEY_VAULT, JSON.stringify(payload));
  } catch {
    // Ignore
  }
}

export function getOfflineVaultSnapshot(): { savedAt: string; data: any } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VAULT);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function logTripOutcome(outcome: TripOutcomeLog): void {
  if (typeof window === "undefined") return;
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_OUTCOMES) || "[]");
    existing.push(outcome);
    localStorage.setItem(STORAGE_KEY_OUTCOMES, JSON.stringify(existing.slice(-20))); // keep last 20
  } catch {
    // Ignore
  }
}
