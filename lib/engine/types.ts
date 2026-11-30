// lib/engine/types.ts
export type LuggageType = "BACKPACK" | "ONE_TROLLEY" | "HEAVY_2PLUS";
export type PassengerType = "SOLO" | "GROUP";

export interface TransitOptionInput {
  id: string;
  provider: "Uber" | "Rapido" | "SCR" | "TSRTC" | string;
  mode: "BIKE" | "AUTO" | "CAB" | "MMTS" | "BUS" | string;
  name: string;
  estimatedFare: number;
  durationMin: number;
  pickupWaitMin: number;
  scheduledArrivalAtStation?: string;
}

export interface BufferBreakdown {
  base: number;
  weather: number;
  peak: number;
  station: number;
  profileExtra: number;
  trafficDelay?: number;
  luggagePenalty?: number;
  terrainMultiplier?: number;
  requiredTotal: number;
}

export interface TransitEvaluationResult {
  id: string;
  provider: string;
  mode: string;
  name: string;
  fareInr: number;
  fareIsEstimate: boolean;
  durationMin: number;
  pickupWaitMin: number;
  etaAtStation: string;
  availableBufferMin: number;
  leaveByTime: string | null;
  status: "FEASIBLE" | "WARNING" | "DISQUALIFIED";
  badges: ("FASTEST" | "CHEAPEST" | "SAFEST" | "BEST VALUE" | "RISKY")[];
  reason: string;
  bookingAction: {
    type: "DEEP_LINK" | "MODAL_REQUIRED" | "EXTERNAL_WEB";
    url: string;
  };
}
