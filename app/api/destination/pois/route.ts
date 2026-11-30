// app/api/destination/pois/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  NATIONAL_POIS,
  NATIONAL_GEAR_SHOPS,
  NATIONAL_VEHICLE_RENTALS,
  NationalPOI,
  NationalCategory,
} from "@/lib/data/national-pois";
import { INDIAN_HUBS } from "@/lib/data/indian-hubs";
import { calculateDistanceKm, geocodeLocation } from "@/lib/geocoding";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const cityParam = (
      searchParams.get("city") ||
      searchParams.get("cityCode") ||
      "NDLS"
    ).toUpperCase();
    const radiusKm = parseFloat(searchParams.get("radius") || searchParams.get("radiusKm") || "20");
    const categoriesParam = searchParams.get("categories") || searchParams.get("category") || "all";

    // 1. Resolve reference center coordinates for the city/hub
    let centerLat = 28.6415;
    let centerLng = 77.2194;
    let matchedHub = INDIAN_HUBS.find(
      (h) => h.code.toUpperCase() === cityParam || h.city.toUpperCase().includes(cityParam)
    );

    if (matchedHub) {
      centerLat = matchedHub.lat;
      centerLng = matchedHub.lng;
    } else {
      // Check query param lat/lng
      const qLat = parseFloat(searchParams.get("lat") || "");
      const qLng = parseFloat(searchParams.get("lng") || searchParams.get("lon") || "");
      if (!isNaN(qLat) && !isNaN(qLng)) {
        centerLat = qLat;
        centerLng = qLng;
      } else {
        const geo = geocodeLocation(cityParam);
        centerLat = geo.lat;
        centerLng = geo.lng;
      }
    }

    // 2. Parse category filters
    const selectedCategories: string[] =
      categoriesParam.toLowerCase() === "all" || !categoriesParam
        ? []
        : categoriesParam.split(",").map((c) => c.trim().toLowerCase());

    // 3. Filter POIs by radius and category, calculate exact distances
    const candidatePlaces: (NationalPOI & { rankScore: number; roadTravelMin: number })[] = [];

    for (const poi of NATIONAL_POIS) {
      const dist = calculateDistanceKm(
        centerLat,
        centerLng,
        poi.coordinates.lat,
        poi.coordinates.lng
      );

      // Distance radius filter (Haversine)
      if (dist > radiusKm) continue;

      // Category filter (if not "all")
      if (selectedCategories.length > 0) {
        const poiCatLower = poi.category.toLowerCase();
        const matchesCategory = selectedCategories.some(
          (sc) => poiCatLower.includes(sc) || sc.includes(poiCatLower)
        );
        if (!matchesCategory) continue;
      }

      // Estimate road transit time in minutes: based on 25 km/h urban average speed + extra traffic delay
      const roadTravelMin = Math.round((dist / 25) * 60) + (poi.trafficDelayMin || 0);

      // Crowd Penalty: LOW = 0, MODERATE = 1.5, PEAK = 3.0
      let crowdPenalty = 0;
      if (poi.crowdStatus === "MODERATE") crowdPenalty = 1.5;
      if (poi.crowdStatus === "PEAK") crowdPenalty = 3.0;

      // Rank Score: w1 * Rating - w2 * (Traffic Delay / 10) - w3 * Crowd Penalty
      // w1 = 1.0, w2 = 0.4, w3 = 0.6
      const rankScore =
        1.0 * poi.rating - 0.4 * (roadTravelMin / 10) - 0.6 * crowdPenalty;

      candidatePlaces.push({
        ...poi,
        distanceKm: dist,
        roadTravelMin,
        rankScore: Math.round(rankScore * 100) / 100,
      });
    }

    // Sort by Rank Score descending (Top recommendations first)
    candidatePlaces.sort((a, b) => b.rankScore - a.rankScore);

    // Limit default return to top 10
    const topPlaces = candidatePlaces.slice(0, 10);

    // Filter relevant gear shops and vehicle rentals
    const relevantGear = NATIONAL_GEAR_SHOPS.filter(
      (g) =>
        g.cityCode.toUpperCase() === cityParam ||
        g.cityName.toUpperCase().includes(cityParam) ||
        calculateDistanceKm(centerLat, centerLng, centerLat, centerLng) <= radiusKm
    ).slice(0, 4);

    const relevantRentals = NATIONAL_VEHICLE_RENTALS.filter(
      (v) =>
        v.cityCode.toUpperCase() === cityParam ||
        v.cityName.toUpperCase().includes(cityParam)
    ).slice(0, 4);

    return NextResponse.json({
      success: true,
      cityCode: cityParam,
      cityName: matchedHub ? matchedHub.city : cityParam,
      radiusKm,
      totalMatches: candidatePlaces.length,
      places: topPlaces,
      gearOutfitters: relevantGear,
      vehicleRentals: relevantRentals,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch destination POIs" },
      { status: 500 }
    );
  }
}
