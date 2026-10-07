// lib/engine/feasibility.ts
import { calculateRequiredBuffer, isPeakHour } from "./buffer";
import { checkLuggageConstraint } from "./luggageRules";
import { getBookingAction } from "./links";
import {
  BufferBreakdown,
  LuggageType,
  PassengerType,
  TransitEvaluationResult,
  TransitOptionInput,
} from "./types";

export function evaluateAllOptions(params: {
  currentTime: Date;
  referenceTrainArrival: Date;
  isRaining: boolean;
  luggage: LuggageType;
  passengers: PassengerType;
  isDesktop: boolean;
  options: TransitOptionInput[];
  dropoffCoordinates?: { lat: number; lon: number; name?: string };
}): { breakdown: BufferBreakdown; results: TransitEvaluationResult[] } {
  const {
    currentTime,
    referenceTrainArrival,
    isRaining,
    luggage,
    passengers,
    isDesktop,
    options,
    dropoffCoordinates,
  } = params;

  const breakdown = calculateRequiredBuffer(
    isRaining,
    isPeakHour(currentTime),
    passengers === "GROUP"
  );

  const evaluated = options.map((option) => {
    const luggageCheck = checkLuggageConstraint(
      option.mode,
      luggage,
      passengers
    );
    const transitMinutes = option.pickupWaitMin + option.durationMin;
    const etaDate = new Date(currentTime.getTime() + transitMinutes * 60000);
    const availableBufferMin = Math.round(
      (referenceTrainArrival.getTime() - etaDate.getTime()) / 60000
    );
    const leaveByDate = new Date(
      referenceTrainArrival.getTime() -
        (transitMinutes + breakdown.requiredTotal) * 60000
    );

    const formatTime = (date: Date) =>
      date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

    let status: TransitEvaluationResult["status"] = "FEASIBLE";
    let reason = `Safe arrival with ${availableBufferMin} min buffer (exceeds ${breakdown.requiredTotal} min target).`;

    if (!luggageCheck.allowed) {
      status = "DISQUALIFIED";
      reason = luggageCheck.reason!;
    } else if (availableBufferMin < 15) {
      status = "DISQUALIFIED";
      reason = `Disqualified: Buffer of ${availableBufferMin} min is critically below 15-minute margin.`;
    } else if (availableBufferMin < breakdown.requiredTotal) {
      status = "WARNING";
      reason = `Tight timing: ${availableBufferMin} min buffer is below dynamic target of ${breakdown.requiredTotal} min.`;
    }

    return {
      id: option.id,
      provider: option.provider,
      mode: option.mode,
      name: option.name,
      fareInr: option.estimatedFare,
      fareIsEstimate: true,
      durationMin: option.durationMin,
      pickupWaitMin: option.pickupWaitMin,
      etaAtStation: formatTime(etaDate),
      availableBufferMin,
      leaveByTime: status === "DISQUALIFIED" ? null : formatTime(leaveByDate),
      status,
      badges: [] as TransitEvaluationResult["badges"],
      reason,
      bookingAction: getBookingAction(
        option.provider,
        option.mode,
        isDesktop,
        dropoffCoordinates
      ),
    };
  });

  // Assign objective badges (never to DISQUALIFIED options)
  const available = evaluated.filter(
    (option) => option.status !== "DISQUALIFIED"
  );

  if (available.length > 0) {
    const fastest = [...available].sort(
      (a, b) => b.availableBufferMin - a.availableBufferMin
    )[0];
    fastest.badges.push("FASTEST");

    const cheapest = [...available].sort((a, b) => a.fareInr - b.fareInr)[0];
    if (!cheapest.badges.includes("FASTEST")) {
      cheapest.badges.push("CHEAPEST");
    }

    const safest =
      available.find(
        (option) => option.mode === "MMTS" && option.status === "FEASIBLE"
      ) ??
      [...available]
        .filter((opt) => opt.status === "FEASIBLE")
        .sort((a, b) => b.availableBufferMin - a.availableBufferMin)[0] ??
      fastest;

    if (!safest.badges.includes("SAFEST")) {
      safest.badges.push("SAFEST");
    }
  }

  evaluated.forEach((option) => {
    if (option.status === "WARNING" && !option.badges.includes("RISKY")) {
      option.badges.push("RISKY");
    }
  });

  return { breakdown, results: evaluated };
}
