// tests/engine.test.ts
import { describe, it, expect } from "vitest";
import {
  calculateRequiredBuffer,
  checkLuggageConstraint,
  isPeakHour,
  evaluateAllOptions,
  resolveStationGate,
  processTrainDelay,
  calculateAirportBuffer,
  computeAirportDoorToDoor,
  getNewDelhiArrivalGuidance,
  CORRIDOR_CATERING_HALTS,
  buildEcateringUrl,
  TransitOptionInput,
} from "../lib/engine";

describe("AFR Appendix B: Buffer & Feasibility Engine Vectors", () => {
  it("Scenario S1: Dry, off-peak, no delay -> B_req = 40m", () => {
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
    expect(uber.availableBufferMin).toBe(57);
    expect(uber.leaveByTime).toBeTruthy();

    const bike = results.find((r) => r.id === "rapido-bike")!;
    expect(bike.status).toBe("FEASIBLE");
    expect(bike.availableBufferMin).toBe(65);

    const bus = results.find((r) => r.id === "tsrtc-bus")!;
    expect(bus.availableBufferMin).toBe(10);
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
    expect(bike.badges).toEqual([]);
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
    expect(uber.status).toBe("FEASIBLE");
    expect(uber.availableBufferMin).toBe(57);
  });

  it("Scenario S3: Raining + 35m delay -> Ref arrival shifts by 35m", () => {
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
    expect(uber.availableBufferMin).toBe(92);
  });

  it("Boundary Tests: 14m, 15m, B_req-1, B_req", () => {
    const currentTime = new Date("2026-10-08T04:30:00+05:30");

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
    const gate1 = resolveStationGate("SC", 1);
    expect(gate1.gateId).toBe("BHOIGUDA_MAIN");
    expect(gate1.gateName).toContain("Bhoiguda");

    const gate5 = resolveStationGate("SC", 5);
    expect(gate5.gateId).toBe("BHOIGUDA_MAIN");

    const gate10 = resolveStationGate("SC", 10);
    expect(gate10.gateId).toBe("CHILKALGUDA");
    expect(gate10.gateName).toContain("Chilkalguda");
  });
});

describe("Roadmap Features (B-01 through B-06)", () => {
  it("B-01: Delay Propagation & Hysteresis Engine", () => {
    const now = Date.now();

    // 1. Initial 45 min delay reading (>= 30m -> accepted)
    const state1 = processTrainDelay({ delayMin: 45, fetchedAt: now }, null, now);
    expect(state1.effectiveDelayMin).toBe(45);
    expect(state1.downstreamAlert).toBe(false); // < 60 min

    // 2. Delay increases to 75 min (>= 60m -> downstream alert + hotel notice)
    const state2 = processTrainDelay({ delayMin: 75, fetchedAt: now }, state1, now);
    expect(state2.effectiveDelayMin).toBe(75);
    expect(state2.downstreamAlert).toBe(true);
    expect(state2.hotelMessage).toContain("running 75 minutes late");

    // 3. Single improving reading (train makes up time: 75 -> 40 min)
    // Hysteresis rule: Do NOT immediately pull earlier! Hold previous effective delay
    const state3 = processTrainDelay({ delayMin: 40, fetchedAt: now }, state2, now);
    expect(state3.consecutiveImprovingCount).toBe(1);
    expect(state3.effectiveDelayMin).toBe(75); // remains 75!

    // 4. Second consecutive improving reading (agrees on 40 min)
    // Now hysteresis permits moving earlier
    const state4 = processTrainDelay({ delayMin: 40, fetchedAt: now }, state3, now);
    expect(state4.effectiveDelayMin).toBe(40);
  });

  it("B-04: DigiYatra Airport Terminal Buffer Math", () => {
    // Standard terminal buffer: 120 min
    const standard = calculateAirportBuffer(false, false, false);
    expect(standard.terminalBuffer).toBe(120);
    expect(standard.totalBuffer).toBe(120);

    // DigiYatra biometric gate: 75 min (exactly 45 min savings)
    const digi = calculateAirportBuffer(true, false, false);
    expect(digi.terminalBuffer).toBe(75);
    expect(digi.savingsMinutes).toBe(45);
    expect(standard.totalBuffer - digi.totalBuffer).toBe(45);

    // Door-to-door air computation
    const flightDep = new Date("2026-10-08T18:00:00+05:30");
    const plan = computeAirportDoorToDoor(flightDep, true, false, false);
    expect(plan.destinationAirport).toContain("RGIA");
    expect(plan.roadDistanceKm).toBe(48.5);
    expect(plan.totalDoorToDoorMin).toBeGreaterThan(200);
  });

  it("B-05: New Delhi Arrival Companion Exit Routing", () => {
    // Arrival on Platform 12 (Ajmeri Gate side)
    const guidance12 = getNewDelhiArrivalGuidance(12);
    expect(guidance12.recommendedExit.name).toContain("Ajmeri Gate");
    expect(guidance12.avoidExit.name).toContain("Paharganj");
    expect(guidance12.metroGuidance.lines).toContain("Yellow Line (Line 2)");
    expect(guidance12.metroGuidance.lines).toContain("Airport Express (Orange Line)");

    // Arrival on Platform 2
    const guidance2 = getNewDelhiArrivalGuidance(2);
    expect(guidance2.recommendedExit.name).toContain("Ajmeri Gate");
    expect(guidance2.avoidExit.warning).toContain("congestion");
  });

  it("B-06: In-Transit Meal & Catering Halts", () => {
    expect(CORRIDOR_CATERING_HALTS.length).toBeGreaterThanOrEqual(4);
    const balharshah = CORRIDOR_CATERING_HALTS.find((h) => h.stationCode === "BPQ")!;
    expect(balharshah.mealType).toBe("LUNCH");
    expect(balharshah.scheduledArrival).toBe("11:55 AM");

    const bhopal = CORRIDOR_CATERING_HALTS.find((h) => h.stationCode === "BPL")!;
    expect(bhopal.mealType).toBe("DINNER");

    // e-Catering URL generation with PNR
    const urlWithPnr = buildEcateringUrl("1234567890");
    expect(urlWithPnr).toBe("https://www.ecatering.irctc.co.in/pnr/1234567890");
  });
});
