// tests/phase2.test.ts
import { describe, it, expect } from "vitest";
import { INDIAN_HUBS } from "../lib/data/indian-hubs";
import {
  calculateDistanceKm,
  findNearestHubs,
  geocodeLocation,
  isMountainousTerrain,
} from "../lib/geocoding";
import {
  NATIONAL_POIS,
  NATIONAL_GEAR_SHOPS,
  NATIONAL_VEHICLE_RENTALS,
  NATIONAL_DISCOVERY_CATEGORIES,
} from "../lib/data/national-pois";
import {
  calculateRequiredBuffer,
  calculateDynamicSafetyBuffer,
} from "../lib/engine/buffer";

describe("Phase 2: Major Transit Hubs Dataset", () => {
  it("contains major railway junctions and operational airports across India", () => {
    const codes = INDIAN_HUBS.map((h) => h.code);

    // Telangana / AP
    expect(codes).toContain("SC");
    expect(codes).toContain("HYB");
    expect(codes).toContain("HYD");
    expect(codes).toContain("BZA");

    // Delhi NCR
    expect(codes).toContain("NDLS");
    expect(codes).toContain("NZM");
    expect(codes).toContain("DEL");

    // Karnataka
    expect(codes).toContain("SBC");
    expect(codes).toContain("YPR");
    expect(codes).toContain("BLR");

    // Kerala
    expect(codes).toContain("AWY");
    expect(codes).toContain("ERS");
    expect(codes).toContain("COK");
    expect(codes).toContain("TVC");

    // Tamil Nadu
    expect(codes).toContain("MAS");
    expect(codes).toContain("MDU");
    expect(codes).toContain("CAPE");

    // Jammu & Kashmir
    expect(codes).toContain("JAT");
    expect(codes).toContain("SINA");
    expect(codes).toContain("SXR");

    // Maharashtra
    expect(codes).toContain("CSMT");
    expect(codes).toContain("PUNE");
    expect(codes).toContain("BOM");

    // West Bengal
    expect(codes).toContain("HWH");
    expect(codes).toContain("SDAH");
    expect(codes).toContain("CCU");
  });

  it("ensures every hub has valid geographic coordinates and metadata", () => {
    for (const hub of INDIAN_HUBS) {
      expect(hub.code).toBeDefined();
      expect(hub.name).toBeDefined();
      expect(["RAIL", "AIR"]).toContain(hub.type);
      expect(hub.lat).toBeGreaterThan(6.0);
      expect(hub.lat).toBeLessThan(38.0);
      expect(hub.lng).toBeGreaterThan(68.0);
      expect(hub.lng).toBeLessThan(98.0);
      expect(hub.state).toBeDefined();
    }
  });
});

describe("Phase 2: Spatial Geocoding & Hub Resolver", () => {
  it("calculates accurate Haversine geodesic distance in kilometers", () => {
    // Distance between New Delhi (NDLS) and Hazrat Nizamuddin (NZM) is ~6.5 - 7.5 km
    const ndls = INDIAN_HUBS.find((h) => h.code === "NDLS")!;
    const nzm = INDIAN_HUBS.find((h) => h.code === "NZM")!;
    const dist = calculateDistanceKm(ndls.lat, ndls.lng, nzm.lat, nzm.lng);

    expect(dist).toBeGreaterThan(6.0);
    expect(dist).toBeLessThan(8.0);
  });

  it("finds the nearest transit gateways for Munnar, Kerala", () => {
    // Munnar (10.0889, 77.0595) -> Nearest Rail is Aluva (AWY) or Ernakulam (ERS), Nearest Air is Cochin (COK)
    const munnarGeo = geocodeLocation("Munnar, Kerala");
    const hubs = findNearestHubs(munnarGeo.lat, munnarGeo.lng);

    expect(["AWY", "ERS"]).toContain(hubs.primaryRail.code);
    expect(hubs.primaryAir.code).toBe("COK");
    expect(hubs.primaryAir.distanceKm).toBeLessThan(125);
  });

  it("finds the nearest transit gateways for Gulmarg, J&K", () => {
    // Gulmarg (34.0484, 74.3805) -> Nearest Rail is SINA (Srinagar), Nearest Air is SXR (Srinagar Airport)
    const gulmargGeo = geocodeLocation("Gulmarg, Jammu & Kashmir");
    const hubs = findNearestHubs(gulmargGeo.lat, gulmargGeo.lng);

    expect(hubs.primaryRail.code).toBe("SINA");
    expect(hubs.primaryAir.code).toBe("SXR");
    expect(hubs.primaryRail.distanceKm).toBeLessThan(60);
  });

  it("detects mountainous and hilly terrain accurately", () => {
    expect(isMountainousTerrain(10.0889, 77.0595, "Munnar, Kerala")).toBe(true);
    expect(isMountainousTerrain(34.0484, 74.3805, "Gulmarg, J&K")).toBe(true);
    expect(isMountainousTerrain(34.0837, 74.7973, "Srinagar")).toBe(true);
    expect(isMountainousTerrain(32.2432, 77.1892, "Manali")).toBe(true);

    expect(isMountainousTerrain(17.385, 78.4867, "Hyderabad")).toBe(false);
    expect(isMountainousTerrain(28.6139, 77.209, "New Delhi")).toBe(false);
    expect(isMountainousTerrain(12.9716, 77.5946, "Bengaluru")).toBe(false);
  });
});

describe("Phase 2: Dynamic Buffer Engine & Safety Formulations", () => {
  it("computes dynamic buffer with 1.35x terrain multiplier for mountainous corridors", () => {
    const plainsBuffer = calculateDynamicSafetyBuffer({
      isRaining: false,
      isPeak: true,
      trafficDelayMargin: 10,
      isMajorStation: false,
      isMountainous: false,
      hasHeavyLuggage: false,
    });

    const mountainBuffer = calculateDynamicSafetyBuffer({
      isRaining: false,
      isPeak: true,
      trafficDelayMargin: 10,
      isMajorStation: false,
      isMountainous: true,
      hasHeavyLuggage: false,
    });

    expect(mountainBuffer.terrainMultiplier).toBe(1.35);
    expect(mountainBuffer.requiredTotal).toBeGreaterThan(plainsBuffer.requiredTotal);
  });

  it("allocates extra buffer for major junctions (15m) vs standard stations (10m)", () => {
    const standardStation = calculateRequiredBuffer(false, false, false, false);
    const majorStation = calculateRequiredBuffer(false, false, false, true);

    expect(standardStation.station).toBe(10);
    expect(majorStation.station).toBe(15);
    expect(majorStation.requiredTotal).toBe(standardStation.requiredTotal + 5);
  });

  it("applies luggage and weather penalties appropriately", () => {
    const luggageOnly = calculateDynamicSafetyBuffer({
      hasHeavyLuggage: true,
    });
    expect(luggageOnly.luggagePenalty).toBe(10);

    const rainOnly = calculateDynamicSafetyBuffer({
      isRaining: true,
    });
    expect(rainOnly.weather).toBe(15);
  });
});

describe("Phase 2: Destination Discovery & National POIs", () => {
  it("contains all 9 multi-select discovery categories", () => {
    expect(NATIONAL_DISCOVERY_CATEGORIES.length).toBe(9);
    const categoryLabels = NATIONAL_DISCOVERY_CATEGORIES.map((c) => c.id);

    expect(categoryLabels).toContain("Historical & Heritage");
    expect(categoryLabels).toContain("Nature & Parks");
    expect(categoryLabels).toContain("Museums & Galleries");
    expect(categoryLabels).toContain("Markets & Street Bazaars");
    expect(categoryLabels).toContain("Food Streets & Culinary");
    expect(categoryLabels).toContain("Spiritual & Religious");
    expect(categoryLabels).toContain("Outdoor & Adventure");
    expect(categoryLabels).toContain("Art & Cultural Centers");
    expect(categoryLabels).toContain("Modern City & Nightlife");
  });

  it("includes attractions for Pan-India destination hubs", () => {
    const cityCodes = Array.from(new Set(NATIONAL_POIS.map((p) => p.cityCode)));
    expect(cityCodes).toContain("NDLS");
    expect(cityCodes).toContain("SINA");
    expect(cityCodes).toContain("SBC");
    expect(cityCodes).toContain("CAPE");
    expect(cityCodes).toContain("AWY");
    expect(cityCodes).toContain("SC");
  });

  it("includes outdoor gear shops tagged with RENTAL AVAILABLE and PURCHASE ONLY", () => {
    const rentalTypes = NATIONAL_GEAR_SHOPS.map((g) => g.serviceType);
    expect(rentalTypes).toContain("RENTAL AVAILABLE");
    expect(rentalTypes).toContain("PURCHASE ONLY");

    for (const shop of NATIONAL_GEAR_SHOPS) {
      expect(shop.inventory.length).toBeGreaterThan(0);
      expect(shop.phone).toBeDefined();
    }
  });

  it("includes local vehicle rentals with rates and deposit details", () => {
    expect(NATIONAL_VEHICLE_RENTALS.length).toBeGreaterThan(0);
    for (const rental of NATIONAL_VEHICLE_RENTALS) {
      expect(rental.vehicles.length).toBeGreaterThan(0);
      expect(rental.deposit).toBeDefined();
    }
  });
});
