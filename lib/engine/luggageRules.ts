// lib/engine/luggageRules.ts
import { LuggageType, PassengerType } from "./types";

export function checkLuggageConstraint(
  mode: string,
  luggage: LuggageType,
  passengers: PassengerType,
): { allowed: boolean; reason?: string } {
  if (mode === "BIKE" && (luggage !== "BACKPACK" || passengers === "GROUP")) {
    return {
      allowed: false,
      reason:
        "Disqualified: Bike taxis cannot accommodate trolley luggage or multiple passengers.",
    };
  }

  if (mode === "AUTO" && luggage === "HEAVY_2PLUS") {
    return {
      allowed: false,
      reason:
        "Disqualified: Multiple heavy bags exceed standard auto rickshaw capacity. Cab recommended.",
    };
  }

  return { allowed: true };
}
