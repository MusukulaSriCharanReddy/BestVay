// lib/engine/discoveryEngine.ts
import {
  StationCode,
  DiscoveryCategory,
  PointOfInterest,
  GearShop,
  VehicleRentalOption,
  StationExitGuide,
  OptimizedDayPlan,
  DayPlanStop,
} from "./discoveryTypes";
import {
  STATION_COORDINATES,
  STATION_EXITS,
  POINTS_OF_INTEREST,
  GEAR_SHOPS,
  VEHICLE_RENTAL_OPTIONS,
} from "./discoveryData";
import trainsConfig from "@/config/stations.json";

/**
 * Calculates real-world spherical distance between two coordinates in kilometers using Haversine formula.
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

/**
 * Automatically binds and detects destination terminal from train number.
 */
export function resolveDestinationStation(trainNumber?: string): StationCode {
  if (!trainNumber) return "NDLS";
  const num = String(trainNumber).trim();
  // Trains terminating at NZM: #12437, #22691, #12721
  if (["12437", "22691", "12721"].includes(num)) {
    return "NZM";
  }
  return "NDLS";
}

/**
 * Validates and clamps platform number for the station.
 * NDLS: 1 to 16
 * NZM: 1 to 7
 */
export function clampPlatformForStation(
  stationCode: StationCode,
  platformNumber: number | string | null | undefined
): number {
  const p = Number(platformNumber) || 1;
  const station = STATION_COORDINATES[stationCode];
  if (p < station.minPlatform) return station.minPlatform;
  if (p > station.maxPlatform) return station.maxPlatform;
  return p;
}

/**
 * Resolves station exit recommendations based on arrival platform.
 */
export function resolveStationExits(
  stationCode: StationCode,
  platformNumber: number | string | null | undefined
): {
  recommendedExit: StationExitGuide;
  alternateExit: StationExitGuide;
  walkingGuidance: string;
} {
  const p = clampPlatformForStation(stationCode, platformNumber);
  const exits = STATION_EXITS.filter((e) => e.stationCode === stationCode);

  if (stationCode === "NDLS") {
    const isAjmeriCloser = p >= 8;
    const ajmeri = exits.find((e) => e.id === "ndls_ajmeri_gate") || exits[0];
    const paharganj = exits.find((e) => e.id === "ndls_paharganj") || exits[1];

    const walkingGuidance = isAjmeriCloser
      ? `Arriving on Platform ${p}. Walk eastward up to the direct skywalk concourse toward Platform 16 / Ajmeri Gate Exit.`
      : `Arriving on Platform ${p}. Take the central skywalk overbridge directly across to Platform 16 (Ajmeri Gate Side) for fast Metro & app cab access.`;

    return {
      recommendedExit: ajmeri,
      alternateExit: paharganj,
      walkingGuidance,
    };
  } else if (stationCode === "NZM") {
    const isSaraiKaleKhanCloser = p >= 4;
    const saraiKaleKhan = exits.find((e) => e.id === "nzm_sarai_kale_khan") || exits[0];
    const westExit = exits.find((e) => e.id === "nzm_west") || exits[1];

    const walkingGuidance = isSaraiKaleKhanCloser
      ? `Arriving on Platform ${p}. Take the foot overbridge toward Platform 7 / Sarai Kale Khan Exit for Pink Line Metro & RRTS.`
      : `Arriving on Platform ${p}. You are on the main station hall side (Nizamuddin West). Head toward Platform 7 overbridge for rapid Ring Road/Pink Line transit.`;

    return {
      recommendedExit: saraiKaleKhan,
      alternateExit: westExit,
      walkingGuidance,
    };
  } else {
    // Pan-India stations (SBC, SINA, CAPE, AWY, SC, etc.)
    const recommended = exits.find((e) => e.isRecommended) || exits[0] || {
      id: `${stationCode}_main`,
      stationCode,
      name: "Main Station Concourse",
      side: "Platform 1 Side",
      platformSideNotice: "Direct access to main city exit and taxi stand.",
      metroConnectivity: ["Public Transit & Metro connectivity"],
      commuteHighlights: ["Prepaid Auto Booths", "Dedicated App Cab pickup"],
      recommendedFor: ["City center commuters"],
      isRecommended: true,
      uberPickupLat: STATION_COORDINATES[stationCode]?.lat || 28.6415,
      uberPickupLon: STATION_COORDINATES[stationCode]?.lon || 77.2194,
    };
    const alternate = exits.find((e) => e.id !== recommended.id) || exits[1] || recommended;
    const walkingGuidance = `Arriving on Platform ${p}. Follow station foot-overbridge signage toward ${recommended.name}.`;

    return {
      recommendedExit: recommended,
      alternateExit: alternate,
      walkingGuidance,
    };
  }
}

/**
 * Top 10 Dynamic Ranking Engine (Crowd & Traffic-Aware).
 * Evaluates all POIs matching selected categories within the defined radius.
 */
export function rankPointsOfInterest(
  pois: PointOfInterest[] = POINTS_OF_INTEREST,
  selectedCategories: DiscoveryCategory[],
  centerLat: number,
  centerLon: number,
  radiusKm: number
): PointOfInterest[] {
  const scored = pois
    .map((poi) => {
      const distanceKm = calculateHaversineDistanceKm(
        centerLat,
        centerLon,
        poi.lat,
        poi.lon
      );

      // Distance filtering
      if (distanceKm > radiusKm) {
        return null;
      }

      // Category matching
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(poi.category);

      if (!matchesCategory) {
        return null;
      }

      // Dynamic Composite Score Formula:
      // Base score from rating (e.g. 4.8 * 20 = 96)
      const baseRatingScore = poi.rating * 20;

      // Traffic Congestion Latency penalty (-2.5 points per min road delay)
      const trafficPenalty = (poi.trafficDelayMin ?? 5) * 2.5;

      // Footfall Density bonus/penalty
      let crowdWeight = 0;
      if (poi.crowdLevel === "LOW") {
        crowdWeight = 15; // crowd bonus
      } else if (poi.crowdLevel === "MODERATE") {
        crowdWeight = 5;
      } else {
        crowdWeight = -10; // peak rush penalty
      }

      // Distance convenience bonus (closer is higher)
      const proximityBonus = Math.max(0, 25 - distanceKm * 0.8);

      // Category match boost
      const categoryMatchWeight =
        selectedCategories.length > 0 &&
        selectedCategories.includes(poi.category)
          ? 20
          : 0;

      const rankScore = Math.round(
        baseRatingScore - trafficPenalty + crowdWeight + proximityBonus + categoryMatchWeight
      );

      return {
        ...poi,
        distanceKm,
        rankScore,
      };
    })
    .filter((p): p is PointOfInterest & { distanceKm: number; rankScore: number } => p !== null);

  // Sort descending by composite rank score
  return scored.sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0));
}

/**
 * Filter gear shops within radius.
 */
export function filterGearShops(
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  shops: GearShop[] = GEAR_SHOPS
): GearShop[] {
  return shops
    .map((shop) => ({
      ...shop,
      distanceKm: calculateHaversineDistanceKm(centerLat, centerLon, shop.lat, shop.lon),
    }))
    .filter((shop) => shop.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Filter vehicle rental options within radius.
 */
export function filterVehicleRentals(
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  rentals: VehicleRentalOption[] = VEHICLE_RENTAL_OPTIONS
): VehicleRentalOption[] {
  return rentals
    .map((rental) => ({
      ...rental,
      distanceKm: calculateHaversineDistanceKm(centerLat, centerLon, rental.lat, rental.lon),
    }))
    .filter((rental) => rental.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * Multi-Stop Day Cluster (Smart Mini-Itinerary Builder).
 * Analyzes geographic coordinates of selected spots (up to 3) relative to the arrival terminal,
 * and sequences stops in a continuous loop to avoid back-and-forth crisscrossing.
 */
export function optimizeDayCluster(
  selectedPois: PointOfInterest[],
  stationCode: StationCode
): OptimizedDayPlan {
  const station = STATION_COORDINATES[stationCode];

  if (selectedPois.length === 0) {
    return {
      stops: [],
      totalDistanceKm: 0,
      totalCommuteMin: 0,
      startStationName: station.fullName,
      googleMapsUrl: "",
    };
  }

  // Permute selected POIs to find the minimal travelling sequence starting at Station
  const pois = [...selectedPois].slice(0, 3);
  let bestSequence: PointOfInterest[] = pois;
  let minTotalDist = Infinity;

  const permutations = getPermutations(pois);
  for (const seq of permutations) {
    let dist = calculateHaversineDistanceKm(
      station.lat,
      station.lon,
      seq[0].lat,
      seq[0].lon
    );
    for (let i = 0; i < seq.length - 1; i++) {
      dist += calculateHaversineDistanceKm(
        seq[i].lat,
        seq[i].lon,
        seq[i + 1].lat,
        seq[i + 1].lon
      );
    }
    if (dist < minTotalDist) {
      minTotalDist = dist;
      bestSequence = seq;
    }
  }

  const timeSlots: Array<"Morning" | "Afternoon" | "Sunset"> =
    bestSequence.length === 1
      ? ["Morning"]
      : bestSequence.length === 2
      ? ["Morning", "Afternoon"]
      : ["Morning", "Afternoon", "Sunset"];

  let totalCommuteMin = 0;
  const stops: DayPlanStop[] = bestSequence.map((poi, idx) => {
    const prevLat = idx === 0 ? station.lat : bestSequence[idx - 1].lat;
    const prevLon = idx === 0 ? station.lon : bestSequence[idx - 1].lon;
    const legDist = calculateHaversineDistanceKm(prevLat, prevLon, poi.lat, poi.lon);

    // Approximate Delhi commute time: ~3.5 min/km + 6 min traffic buffer
    const commuteMin = Math.round(legDist * 3.5 + 6);
    totalCommuteMin += commuteMin;

    const transitModeRecommendation =
      legDist < 2.5
        ? "Auto Rickshaw / Walking"
        : legDist < 8
        ? "Delhi Metro Direct / Quick Cab"
        : "App Cab (Uber / BluSmart) via Ring Road";

    return {
      poi,
      timeSlot: timeSlots[idx],
      commuteFromPrevMin: commuteMin,
      transitModeRecommendation,
    };
  });

  // Construct Google Maps direction URL
  const originCoord = `${station.lat},${station.lon}`;
  const destCoord = `${bestSequence[bestSequence.length - 1].lat},${bestSequence[bestSequence.length - 1].lon}`;
  const waypoints = bestSequence
    .slice(0, bestSequence.length - 1)
    .map((p) => `${p.lat},${p.lon}`)
    .join("|");

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${originCoord}&destination=${destCoord}${
    waypoints ? `&waypoints=${waypoints}` : ""
  }&travelmode=driving`;

  return {
    stops,
    totalDistanceKm: Math.round(minTotalDist * 10) / 10,
    totalCommuteMin,
    startStationName: station.name,
    googleMapsUrl,
  };
}

function getPermutations<T>(arr: T[]): T[][] {
  if (arr.length <= 1) return [arr];
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const current = arr[i];
    const remaining = [...arr.slice(0, i), ...arr.slice(i + 1)];
    const subPerms = getPermutations(remaining);
    for (const sub of subPerms) {
      result.push([current, ...sub]);
    }
  }
  return result;
}
