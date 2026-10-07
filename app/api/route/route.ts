// app/api/route/route.ts
import { NextResponse } from "next/server";

interface RouteCacheEntry {
  durationMin: number;
  distanceKm: number;
  trafficDelayMin: number;
  fetchedAt: number;
  source: "google_routes" | "geospatial_traffic_engine";
}

const routeCache: Record<string, RouteCacheEntry> = {};
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

// Haversine formula to calculate great-circle distance between two points in km
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightLineKm = R * c;
  // Road network distance is ~1.28x straight line distance in Hyderabad urban/suburban grid
  return +(straightLineKm * 1.28).toFixed(1);
}

// Mode speeds in km/h (off-peak vs peak)
const MODE_SPEEDS: Record<string, { offPeakKmH: number; peakKmH: number; baseWaitMin: number; baseFare: number; perKm: number }> = {
  car: { offPeakKmH: 34, peakKmH: 22, baseWaitMin: 6, baseFare: 80, perKm: 18 },
  auto: { offPeakKmH: 28, peakKmH: 18, baseWaitMin: 4, baseFare: 40, perKm: 14 },
  bike: { offPeakKmH: 38, peakKmH: 28, baseWaitMin: 3, baseFare: 25, perKm: 9 },
  bus: { offPeakKmH: 20, peakKmH: 14, baseWaitMin: 12, baseFare: 20, perKm: 4 },
  mmts: { offPeakKmH: 45, peakKmH: 45, baseWaitMin: 15, baseFare: 10, perKm: 1 },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = (searchParams.get("mode") || "car").toLowerCase();
  const originLat = parseFloat(searchParams.get("originLat") || "17.456"); // Default Ghatkesar
  const originLon = parseFloat(searchParams.get("originLon") || "78.682");
  const destLat = parseFloat(searchParams.get("destLat") || "17.4334"); // Default SC
  const destLon = parseFloat(searchParams.get("destLon") || "78.5017");
  const isRainingParam = searchParams.get("raining") === "true";

  const cacheKey = `${mode}_${originLat.toFixed(3)}_${originLon.toFixed(3)}_${destLat.toFixed(3)}_${destLon.toFixed(3)}_${isRainingParam}`;

  // 1. Check in-memory cache
  const cached = routeCache[cacheKey];
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json({
      data: {
        mode,
        duration_min: cached.durationMin,
        distance_km: cached.distanceKm,
        traffic_delay_min: cached.trafficDelayMin,
      },
      meta: {
        source: cached.source,
        fetched_at: new Date(cached.fetchedAt).toISOString(),
        age_s: Math.round((Date.now() - cached.fetchedAt) / 1000),
        stale: false,
      },
    });
  }

  // 2. Determine peak window (IST 08:00-10:30, 17:00-20:30)
  const now = new Date();
  const utcHours = now.getUTCHours();
  const utcMinutes = now.getUTCMinutes();
  const istMinutes = (utcHours * 60 + utcMinutes + 330) % 1440;
  const isPeak =
    (istMinutes >= 480 && istMinutes <= 630) ||
    (istMinutes >= 1020 && istMinutes <= 1230);

  const apiKey = process.env.GOOGLE_ROUTES_API_KEY;

  // 3. Attempt Google Routes API if key is present
  if (apiKey) {
    try {
      const response = await fetch(
        "https://routes.googleapis.com/directions/v2:computeRoutes",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "routes.duration,routes.distanceMeters,routes.staticDuration",
          },
          body: JSON.stringify({
            origin: { location: { latLng: { latitude: originLat, longitude: originLon } } },
            destination: { location: { latLng: { latitude: destLat, longitude: destLon } } },
            travelMode: mode === "bike" ? "TWO_WHEELER" : "DRIVE",
            routingPreference: "TRAFFIC_AWARE",
          }),
        }
      );

      if (response.ok) {
        const json = await response.json();
        const route = json.routes?.[0];
        if (route) {
          const durationSec = parseInt(route.duration.replace("s", ""), 10);
          const staticSec = parseInt(route.staticDuration.replace("s", ""), 10);
          const distanceMeters = route.distanceMeters || 22000;

          let durationMin = Math.round(durationSec / 60);
          if (isRainingParam) durationMin += 8; // Rain impact on road
          const trafficDelayMin = Math.max(
            0,
            Math.round((durationSec - staticSec) / 60)
          );
          const distanceKm = +(distanceMeters / 1000).toFixed(1);

          const result: RouteCacheEntry = {
            durationMin,
            distanceKm,
            trafficDelayMin,
            fetchedAt: Date.now(),
            source: "google_routes",
          };

          routeCache[cacheKey] = result;

          return NextResponse.json({
            data: {
              mode,
              duration_min: durationMin,
              distance_km: distanceKm,
              traffic_delay_min: trafficDelayMin,
            },
            meta: {
              source: "google_routes",
              fetched_at: new Date(result.fetchedAt).toISOString(),
              age_s: 0,
              stale: false,
            },
          });
        }
      }
    } catch {
      // Fall through to calculation engine below
    }
  }

  // 4. Geospatial Traffic & Navigation Calculation Engine
  const distanceKm = calculateDistanceKm(originLat, originLon, destLat, destLon);
  const modeSpec = MODE_SPEEDS[mode] || MODE_SPEEDS.car;
  const effectiveSpeed = isPeak ? modeSpec.peakKmH : modeSpec.offPeakKmH;
  
  let baseDurationMin = Math.round((distanceKm / effectiveSpeed) * 60);
  let trafficDelayMin = isPeak ? Math.round(baseDurationMin * 0.35) : 0;
  
  // Rain adds additional road slowdown
  if (isRainingParam) {
    baseDurationMin += Math.round(baseDurationMin * 0.2);
    trafficDelayMin += 6;
  }

  const durationMin = Math.max(8, baseDurationMin);
  const fareEstimate = Math.round(modeSpec.baseFare + distanceKm * modeSpec.perKm * (isPeak ? 1.25 : 1.0));

  const entry: RouteCacheEntry = {
    durationMin,
    distanceKm,
    trafficDelayMin,
    fetchedAt: Date.now(),
    source: "geospatial_traffic_engine",
  };

  routeCache[cacheKey] = entry;

  return NextResponse.json({
    data: {
      mode,
      duration_min: durationMin,
      distance_km: distanceKm,
      traffic_delay_min: trafficDelayMin,
      estimated_fare_inr: fareEstimate,
      pickup_wait_min: modeSpec.baseWaitMin,
      is_peak: isPeak,
    },
    meta: {
      source: "geospatial_traffic_engine",
      fetched_at: new Date(entry.fetchedAt).toISOString(),
      age_s: 0,
      stale: false,
    },
  });
}
