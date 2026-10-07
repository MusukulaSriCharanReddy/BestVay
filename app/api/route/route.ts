// app/api/route/route.ts
import { NextResponse } from "next/server";

interface RouteCacheEntry {
  durationMin: number;
  distanceKm: number;
  trafficDelayMin: number;
  fetchedAt: number;
  source: "google_routes" | "lookup_table";
}

// In-memory cache keyed by "mode" (3-minute TTL)
const routeCache: Record<string, RouteCacheEntry> = {};
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

// Calibrated baseline travel times from Ghatkesar to Secunderabad (~22 km)
function getFallbackDuration(mode: string, isPeak: boolean): RouteCacheEntry {
  const baselines: Record<string, { offPeak: number; peak: number }> = {
    car: { offPeak: 38, peak: 52 },
    auto: { offPeak: 45, peak: 60 },
    bike: { offPeak: 35, peak: 45 },
    bus: { offPeak: 65, peak: 85 },
  };

  const selected = baselines[mode] || baselines.car;
  const durationMin = isPeak ? selected.peak : selected.offPeak;
  const trafficDelayMin = isPeak ? selected.peak - selected.offPeak : 0;

  return {
    durationMin,
    distanceKm: 22.4,
    trafficDelayMin,
    fetchedAt: Date.now(),
    source: "lookup_table",
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = (searchParams.get("mode") || "car").toLowerCase();

  // 1. Check in-memory cache
  const cached = routeCache[mode];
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
  const istMinutes = (utcHours * 60 + utcMinutes + 330) % 1440; // Convert UTC to IST (+5:30)
  const isPeak =
    (istMinutes >= 480 && istMinutes <= 630) ||
    (istMinutes >= 1020 && istMinutes <= 1230);

  const apiKey = process.env.GOOGLE_ROUTES_API_KEY;

  // 3. Query Google Routes API if key is present; otherwise fall back to lookup table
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
            origin: {
              location: {
                latLng: { latitude: 17.456, longitude: 78.682 },
              },
            }, // Ghatkesar
            destination: {
              location: {
                latLng: { latitude: 17.4334, longitude: 78.5017 },
              },
            }, // SC Junction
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

          const durationMin = Math.round(durationSec / 60);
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

          routeCache[mode] = result;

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
      // Upstream failed: fall through to fallback table below
    }
  }

  // 4. Return calibrated lookup table fallback
  const fallback = getFallbackDuration(mode, isPeak);
  routeCache[mode] = fallback;

  return NextResponse.json({
    data: {
      mode,
      duration_min: fallback.durationMin,
      distance_km: fallback.distanceKm,
      traffic_delay_min: fallback.trafficDelayMin,
    },
    meta: {
      source: "lookup_table",
      fetched_at: new Date(fallback.fetchedAt).toISOString(),
      age_s: 0,
      stale: false,
    },
  });
}
