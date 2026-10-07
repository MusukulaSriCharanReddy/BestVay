// tests/engine.test.ts
import { describe, it, expect } from "vitest";
import {
  calculateRequiredBuffer,
  checkLuggageConstraint,
  isPeakHour,
  evaluateAllOptions,
  resolveStationGate,
  TransitOptionInput,
} from "../lib/engine";

describe("AFR Appendix B: Buffer & Feasibility Engine Vectors", () => {
  it("Scenario S1: Dry, off-peak, no delay -> B_req = 40m", () => {
    // Current time: 04:30 IST (off-peak)
    const breakdown = calculateRequiredBuffer(false, false, false);
    expect(breakdown.base).toBe(30);
    expect(breakdown.weather).toBe(0);
    expect(breakdown.peak).toBe(0);
    expect(breakdown.station).toBe(10);
    expect(breakdown.requiredTotal).toBe(40);

    const currentTime = new Date("2026-10-08T04:30:00+05:30");
    const refArrival = new Date("2026-10-08T06:20:00+05:30"); // 12723 arrival at SC

    const testOptions: TransitOptionInput[] = [
      {
        id: "uber-auto",
        provider: "Uber",
        mode: "AUTO",
        name: "Uber Auto",
        estimatedFare: 210,
        durationMin: 45,
        pickupWaitMin: 8,
      },
      {
        id: "rapido-bike",
        provider: "Rapido",
        mode: "BIKE",
        name: "Rapido Bike",
        estimatedFare: 140,
        durationMin: 40,
        pickupWaitMin: 5,
      },
      {
        id: "tsrtc-bus",
        provider: "TSRTC",
        mode: "BUS",
        name: "TSRTC Bus",
        estimatedFare: 35,
        durationMin: 85,
        pickupWaitMin: 15,
      },
    ];

    // Solo backpacker test
    const { results } = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: refArrival,
      isRaining: false,
      luggage: "BACKPACK",
      passengers: "SOLO",
      isDesktop: false,
      options: testOptions,
    });

    const uber = results.find((r) => r.id === "uber-auto")!;
    expect(uber.status).toBe("FEASIBLE");
    expect(uber.availableBufferMin).toBe(57); // 110 - 53 = 57 min
    expect(uber.leaveByTime).toBeTruthy();

    const bike = results.find((r) => r.id === "rapido-bike")!;
    expect(bike.status).toBe("FEASIBLE");
    expect(bike.availableBufferMin).toBe(65); // 110 - 45 = 65 min

    const bus = results.find((r) => r.id === "tsrtc-bus")!;
    expect(bus.availableBufferMin).toBe(10); // 110 - 100 = 10 min (< 15m)
    expect(bus.status).toBe("DISQUALIFIED");
    expect(bus.leaveByTime).toBeNull();
  });

  it("Scenario S1 with 1 trolley: Disqualifies Rapido Bike instantly", () => {
    const currentTime = new Date("2026-10-08T04:30:00+05:30");
    const refArrival = new Date("2026-10-08T06:20:00+05:30");

    const { results } = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: refArrival,
      isRaining: false,
      luggage: "ONE_TROLLEY",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        {
          id: "rapido-bike",
          provider: "Rapido",
          mode: "BIKE",
          name: "Rapido Bike",
          estimatedFare: 140,
          durationMin: 40,
          pickupWaitMin: 5,
        },
      ],
    });

    const bike = results[0];
    expect(bike.status).toBe("DISQUALIFIED");
    expect(bike.reason).toContain("Bike taxis cannot accommodate trolley");
    expect(bike.badges).toEqual([]); // Disqualified options never carry badges
  });

  it("Scenario S2: Raining, off-peak -> B_req = 55m", () => {
    const breakdown = calculateRequiredBuffer(true, false, false);
    expect(breakdown.base).toBe(30);
    expect(breakdown.weather).toBe(15);
    expect(breakdown.station).toBe(10);
    expect(breakdown.requiredTotal).toBe(55);

    const currentTime = new Date("2026-10-08T04:30:00+05:30");
    const refArrival = new Date("2026-10-08T06:20:00+05:30");

    const { results } = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: refArrival,
      isRaining: true,
      luggage: "ONE_TROLLEY",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        {
          id: "uber-auto",
          provider: "Uber",
          mode: "AUTO",
          name: "Uber Auto",
          estimatedFare: 210,
          durationMin: 45,
          pickupWaitMin: 8,
        },
      ],
    });

    const uber = results[0];
    expect(uber.status).toBe("FEASIBLE"); // 57 min buffer >= 55 min target
    expect(uber.availableBufferMin).toBe(57);
  });

  it("Scenario S3: Raining + 35m delay -> Ref arrival shifts by 35m", () => {
    // Scheduled 06:20 + 35m delay = 06:55
    const currentTime = new Date("2026-10-08T04:30:00+05:30");
    const refArrivalDelayed = new Date("2026-10-08T06:55:00+05:30");

    const { results } = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: refArrivalDelayed,
      isRaining: true,
      luggage: "ONE_TROLLEY",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        {
          id: "uber-auto",
          provider: "Uber",
          mode: "AUTO",
          name: "Uber Auto",
          estimatedFare: 210,
          durationMin: 45,
          pickupWaitMin: 8,
        },
      ],
    });

    const uber = results[0];
    expect(uber.status).toBe("FEASIBLE");
    expect(uber.availableBufferMin).toBe(92); // (06:55 - 04:30) - 53m = 145 - 53 = 92m
  });

  it("Boundary Tests: 14m, 15m, B_req-1, B_req", () => {
    const currentTime = new Date("2026-10-08T04:30:00+05:30");
    const bReq = 55; // say required is 55m

    // If available buffer = 14m -> DISQUALIFIED (< 15)
    // eta = 04:30 + 40m = 05:10, refArrival = 05:24 -> buffer 14
    const res14 = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: new Date("2026-10-08T05:24:00+05:30"),
      isRaining: true,
      luggage: "BACKPACK",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        { id: "opt1", provider: "Uber", mode: "CAB", name: "Cab", estimatedFare: 200, durationMin: 35, pickupWaitMin: 5 },
      ],
    });
    expect(res14.results[0].availableBufferMin).toBe(14);
    expect(res14.results[0].status).toBe("DISQUALIFIED");

    // If available buffer = 15m -> WARNING (15 <= buffer < 55)
    const res15 = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: new Date("2026-10-08T05:25:00+05:30"),
      isRaining: true,
      luggage: "BACKPACK",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        { id: "opt1", provider: "Uber", mode: "CAB", name: "Cab", estimatedFare: 200, durationMin: 35, pickupWaitMin: 5 },
      ],
    });
    expect(res15.results[0].availableBufferMin).toBe(15);
    expect(res15.results[0].status).toBe("WARNING");

    // If available buffer = 54m (B_req - 1) -> WARNING
    const res54 = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: new Date("2026-10-08T06:04:00+05:30"),
      isRaining: true,
      luggage: "BACKPACK",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        { id: "opt1", provider: "Uber", mode: "CAB", name: "Cab", estimatedFare: 200, durationMin: 35, pickupWaitMin: 5 },
      ],
    });
    expect(res54.results[0].availableBufferMin).toBe(54);
    expect(res54.results[0].status).toBe("WARNING");

    // If available buffer = 55m (B_req) -> FEASIBLE
    const res55 = evaluateAllOptions({
      currentTime,
      referenceTrainArrival: new Date("2026-10-08T06:05:00+05:30"),
      isRaining: true,
      luggage: "BACKPACK",
      passengers: "SOLO",
      isDesktop: false,
      options: [
        { id: "opt1", provider: "Uber", mode: "CAB", name: "Cab", estimatedFare: 200, durationMin: 35, pickupWaitMin: 5 },
      ],
    });
    expect(res55.results[0].availableBufferMin).toBe(55);
    expect(res55.results[0].status).toBe("FEASIBLE");
  });

  it("Luggage Constraints Engine", () => {
    expect(checkLuggageConstraint("BIKE", "BACKPACK", "SOLO").allowed).toBe(true);
    expect(checkLuggageConstraint("BIKE", "ONE_TROLLEY", "SOLO").allowed).toBe(false);
    expect(checkLuggageConstraint("BIKE", "HEAVY_2PLUS", "SOLO").allowed).toBe(false);
    expect(checkLuggageConstraint("BIKE", "BACKPACK", "GROUP").allowed).toBe(false);

    expect(checkLuggageConstraint("AUTO", "ONE_TROLLEY", "SOLO").allowed).toBe(true);
    expect(checkLuggageConstraint("AUTO", "HEAVY_2PLUS", "SOLO").allowed).toBe(false);

    expect(checkLuggageConstraint("CAB", "HEAVY_2PLUS", "GROUP").allowed).toBe(true);
  });

  it("Platform to Gate Resolution", () => {
    // Platforms 1-5 -> Bhoiguda main entrance
    const gate1 = resolveStationGate("SC", 1);
    expect(gate1.gateId).toBe("BHOIGUDA_MAIN");
    expect(gate1.gateName).toContain("Bhoiguda");

    const gate5 = resolveStationGate("SC", 5);
    expect(gate5.gateId).toBe("BHOIGUDA_MAIN");

    // Platforms 6-10 -> Chilkalguda entrance
    const gate10 = resolveStationGate("SC", 10);
    expect(gate10.gateId).toBe("CHILKALGUDA");
    expect(gate10.gateName).toContain("Chilkalguda");
  });
});
