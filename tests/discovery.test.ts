// tests/discovery.test.ts
import { describe, it, expect } from "vitest";
import {
  calculateHaversineDistanceKm,
  resolveDestinationStation,
  clampPlatformForStation,
  resolveStationExits,
  rankPointsOfInterest,
  filterGearShops,
  filterVehicleRentals,
  optimizeDayCluster,
  STATION_COORDINATES,
  POINTS_OF_INTEREST,
  GEAR_SHOPS,
  VEHICLE_RENTAL_OPTIONS,
} from "../lib/engine";

describe("Destination Discovery Engine — Haversine & Station Mapping", () => {
  it("calculates haversine distance accurately", () => {
    // NDLS to Humayun's Tomb is approx 6.0 - 7.0 km
    const dist = calculateHaversineDistanceKm(
      STATION_COORDINATES.NDLS.lat,
      STATION_COORDINATES.NDLS.lon,
      28.5933,
      77.2507
    );
    expect(dist).toBeGreaterThan(5.5);
    expect(dist).toBeLessThan(7.5);

    // Distance from identical points is 0
    expect(calculateHaversineDistanceKm(28.6415, 77.2194, 28.6415, 77.2194)).toBe(0);
  });

  it("binds Leg 2 confirmed train to the correct destination terminal", () => {
    expect(resolveDestinationStation("12723")).toBe("NDLS"); // Telangana Express -> NDLS
    expect(resolveDestinationStation("12437")).toBe("NZM");  // Secunderabad Rajdhani -> NZM
    expect(resolveDestinationStation("22691")).toBe("NZM");  // SBC-NZM Rajdhani -> NZM
    expect(resolveDestinationStation("12721")).toBe("NZM");  // Dakshin Express -> NZM
    expect(resolveDestinationStation(undefined)).toBe("NDLS");
  });

  it("clamps platform within legal station boundaries", () => {
    // NDLS has platforms 1-16
    expect(clampPlatformForStation("NDLS", 0)).toBe(1);
    expect(clampPlatformForStation("NDLS", 1)).toBe(1);
    expect(clampPlatformForStation("NDLS", 16)).toBe(16);
    expect(clampPlatformForStation("NDLS", 20)).toBe(16);

    // NZM has platforms 1-7
    expect(clampPlatformForStation("NZM", 0)).toBe(1);
    expect(clampPlatformForStation("NZM", 4)).toBe(4);
    expect(clampPlatformForStation("NZM", 7)).toBe(7);
    expect(clampPlatformForStation("NZM", 12)).toBe(7);
  });

  it("recommends correct physical exits for NDLS and NZM", () => {
    // NDLS: Ajmeri Gate is always recommended for Metro/Cabs
    const ndlsPf16 = resolveStationExits("NDLS", 16);
    expect(ndlsPf16.recommendedExit.name).toContain("Ajmeri Gate");
    expect(ndlsPf16.recommendedExit.isRecommended).toBe(true);
    expect(ndlsPf16.alternateExit.name).toContain("Paharganj");
    expect(ndlsPf16.walkingGuidance).toContain("Platform 16");

    // NZM: Sarai Kale Khan is recommended for Pink Line & RRTS
    const nzmPf7 = resolveStationExits("NZM", 7);
    expect(nzmPf7.recommendedExit.name).toContain("Sarai Kale Khan");
    expect(nzmPf7.recommendedExit.isRecommended).toBe(true);
    expect(nzmPf7.alternateExit.name).toContain("Nizamuddin West");
  });
});

describe("Dynamic Ranking Engine — Crowd, Traffic & Radius Filtering", () => {
  it("filters POIs strictly within the selected radius", () => {
    const ndls = STATION_COORDINATES.NDLS;
    // At 5km from NDLS, Qutub Minar (~13.5km away) should be excluded
    const within5km = rankPointsOfInterest(POINTS_OF_INTEREST, [], ndls.lat, ndls.lon, 5);
    expect(within5km.some((p) => p.id === "qutub_minar")).toBe(false);
    expect(within5km.some((p) => p.id === "connaught_place")).toBe(true);

    // At 25km, Qutub Minar should be included
    const within25km = rankPointsOfInterest(POINTS_OF_INTEREST, [], ndls.lat, ndls.lon, 25);
    expect(within25km.some((p) => p.id === "qutub_minar")).toBe(true);
  });

  it("filters by selected category chips", () => {
    const ndls = STATION_COORDINATES.NDLS;
    const historicalOnly = rankPointsOfInterest(
      POINTS_OF_INTEREST,
      ["HISTORICAL"],
      ndls.lat,
      ndls.lon,
      35
    );
    expect(historicalOnly.length).toBeGreaterThan(0);
    expect(historicalOnly.every((p) => p.category === "HISTORICAL")).toBe(true);
  });

  it("applies crowd status penalties and traffic delays to ranking score", () => {
    const ndls = STATION_COORDINATES.NDLS;
    const ranked = rankPointsOfInterest(POINTS_OF_INTEREST, [], ndls.lat, ndls.lon, 35);
    expect(ranked.length).toBeGreaterThan(0);
    // Highest ranked items should have valid rankScore
    expect(ranked[0].rankScore).toBeDefined();
    expect(ranked[0].rankScore).toBeGreaterThan(ranked[ranked.length - 1].rankScore!);
  });

  it("Step 1: delivers instant zero-click Top 10 recommendations with required fields", () => {
    const ndls = STATION_COORDINATES.NDLS;
    // Default view: empty category array [] and 20km radius
    const ranked = rankPointsOfInterest(POINTS_OF_INTEREST, [], ndls.lat, ndls.lon, 20);
    const top10 = ranked.slice(0, 10);

    expect(top10.length).toBe(10);
    top10.forEach((poi) => {
      // Must display place name, distance from station, crowd status, and best time to visit
      expect(poi.name).toBeTruthy();
      expect(poi.distanceKm).toBeDefined();
      expect(poi.distanceKm).toBeLessThanOrEqual(20);
      expect(["LOW", "MODERATE", "PEAK"]).toContain(poi.crowdLevel);
      expect(poi.optimalVisitingWindow).toBeTruthy();
      expect(poi.rating).toBeGreaterThan(0);
    });
  });

  it("Step 2: selecting any of the 7 categories instantly repopulates and re-ranks", () => {
    const ndls = STATION_COORDINATES.NDLS;
    const categoriesToTest = [
      "NATURE_PARKS",
      "HISTORICAL",
      "MUSEUMS",
      "MARKETS",
      "FOOD_STREETS",
      "SPIRITUAL",
      "OUTDOOR_ADVENTURE",
    ] as const;

    categoriesToTest.forEach((cat) => {
      const filtered = rankPointsOfInterest(POINTS_OF_INTEREST, [cat], ndls.lat, ndls.lon, 25);
      expect(filtered.length).toBeGreaterThan(0);
      expect(filtered.every((p) => p.category === cat)).toBe(true);
      // Verify descending order of rankScore
      for (let i = 0; i < filtered.length - 1; i++) {
        expect(filtered[i].rankScore!).toBeGreaterThanOrEqual(filtered[i + 1].rankScore!);
      }
    });
  });

  it("Step 3: dragging radius from 5 km to 30 km strictly bounds places within radius", () => {
    const ndls = STATION_COORDINATES.NDLS;
    [5, 10, 15, 20, 30].forEach((radius) => {
      const places = rankPointsOfInterest(POINTS_OF_INTEREST, [], ndls.lat, ndls.lon, radius);
      expect(places.every((p) => p.distanceKm! <= radius)).toBe(true);
    });
  });
});

describe("Activity Gear & Vehicle Hubs Filtering", () => {
  it("filters gear shops within radius", () => {
    const ndls = STATION_COORDINATES.NDLS;
    const shopsWithin3km = filterGearShops(ndls.lat, ndls.lon, 3);
    expect(shopsWithin3km.length).toBeGreaterThan(0);
    expect(shopsWithin3km.some((s) => s.id === "gear_paharganj_base")).toBe(true);
    expect(shopsWithin3km.every((s) => s.distanceKm! <= 3)).toBe(true);
  });

  it("filters vehicle rental hubs with pricing breakdown", () => {
    const ndls = STATION_COORDINATES.NDLS;
    const rentals = filterVehicleRentals(ndls.lat, ndls.lon, 5);
    expect(rentals.length).toBeGreaterThan(0);
    const ev = rentals.find((r) => r.vehicleClass === "EV_SCOOTER");
    expect(ev).toBeDefined();
    expect(ev?.hourlyRateInr).toBeGreaterThan(0);
    expect(ev?.fullDayRateInr).toBeGreaterThan(0);
  });
});

describe("Multi-Stop Day Cluster (Smart Mini-Itinerary Builder)", () => {
  it("optimizes sequence and builds continuous itinerary loop", () => {
    const selected = POINTS_OF_INTEREST.filter((p) =>
      ["connaught_place", "humayuns_tomb", "india_gate"].includes(p.id)
    );
    expect(selected.length).toBe(3);

    const plan = optimizeDayCluster(selected, "NDLS");
    expect(plan.stops.length).toBe(3);
    expect(plan.stops[0].timeSlot).toBe("Morning");
    expect(plan.stops[1].timeSlot).toBe("Afternoon");
    expect(plan.stops[2].timeSlot).toBe("Sunset");
    expect(plan.totalDistanceKm).toBeGreaterThan(0);
    expect(plan.totalCommuteMin).toBeGreaterThan(0);
    expect(plan.googleMapsUrl).toContain("https://www.google.com/maps/dir/");
  });

  it("handles empty or single stop plans gracefully", () => {
    const emptyPlan = optimizeDayCluster([], "NDLS");
    expect(emptyPlan.stops.length).toBe(0);

    const singleSpot = [POINTS_OF_INTEREST[0]];
    const singlePlan = optimizeDayCluster(singleSpot, "NZM");
    expect(singlePlan.stops.length).toBe(1);
    expect(singlePlan.stops[0].timeSlot).toBe("Morning");
  });
});
