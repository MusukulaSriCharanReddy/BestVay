// lib/engine/delay.ts

export interface TrainDelayReading {
  delayMin: number;
  fetchedAt: Date | string | number;
  confidence?: "HIGH" | "MEDIUM" | "LOW";
  source?: string;
}

export interface DelayState {
  effectiveDelayMin: number;
  consecutiveImprovingCount: number;
  lastReadingDelayMin: number;
  lastFetchedAt: number;
  downstreamAlert: boolean;
  hotelMessage: string | null;
  delhiEtaNote: string | null;
  warningNote: string | null;
  isStale: boolean;
}

export function processTrainDelay(
  reading: TrainDelayReading,
  previousState?: DelayState | null,
  now: number = Date.now()
): DelayState {
  const fetchedTime = new Date(reading.fetchedAt).getTime();
  const ageMinutes = (now - fetchedTime) / (60 * 1000);
  const isStale = ageMinutes > 5 || reading.confidence === "LOW";

  // If stale, maintain previous effective delay or fallback to 0
  if (isStale) {
    return {
      effectiveDelayMin: previousState?.effectiveDelayMin ?? 0,
      consecutiveImprovingCount: previousState?.consecutiveImprovingCount ?? 0,
      lastReadingDelayMin: reading.delayMin,
      lastFetchedAt: fetchedTime,
      downstreamAlert: (previousState?.effectiveDelayMin ?? 0) >= 60,
      hotelMessage: previousState?.hotelMessage ?? null,
      delhiEtaNote: previousState?.delhiEtaNote ?? null,
      warningNote: "Live status is stale (>5 min old). Using timetable fallback.",
      isStale: true,
    };
  }

  const currentDelay = Math.max(0, reading.delayMin);
  const prevEffective = previousState?.effectiveDelayMin ?? 0;
  let newEffective = prevEffective;
  let improvingCount = previousState?.consecutiveImprovingCount ?? 0;

  if (currentDelay >= prevEffective) {
    // Delay worsening or first reading: immediately accept if >= 30m threshold
    newEffective = currentDelay >= 30 ? currentDelay : 0;
    improvingCount = 0;
  } else {
    // Delay improving (train making up time):
    // AFR §4.5 Hysteresis: Apply earlier shift only after 2 consecutive improving readings
    improvingCount += 1;
    if (improvingCount >= 2) {
      newEffective = currentDelay >= 30 ? currentDelay : 0;
      improvingCount = 0;
    }
  }

  const downstreamAlert = newEffective >= 60;
  const hotelMessage = downstreamAlert
    ? `Dear Hotel Desk, My train (Telangana Express) from Secunderabad is currently running ${newEffective} minutes late. Please hold my reservation for late check-in. Thank you.`
    : null;

  const delhiEtaNote = downstreamAlert
    ? `Estimated arrival in New Delhi shifted by +${newEffective} min.`
    : null;

  let warningNote: string | null = null;
  if (newEffective > 180) {
    warningNote =
      "Train delay exceeds 3 hours. Please confirm with NTES/Railway helpline before relying on this estimate.";
  }

  return {
    effectiveDelayMin: newEffective,
    consecutiveImprovingCount: improvingCount,
    lastReadingDelayMin: currentDelay,
    lastFetchedAt: fetchedTime,
    downstreamAlert,
    hotelMessage,
    delhiEtaNote,
    warningNote,
    isStale: false,
  };
}
