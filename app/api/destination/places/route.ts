// app/api/destination/places/route.ts — real places to visit near any point in India.
import { NextRequest, NextResponse } from "next/server";
import { calculateDistanceKm } from "@/lib/geocoding";
import { NATIONAL_POIS, NATIONAL_GEAR_SHOPS, NATIONAL_VEHICLE_RENTALS } from "@/lib/data/national-pois";
import { livePlacesNear, regionalPlacesNear } from "@/lib/universal/places";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const lat = parseFloat(sp.get("lat") || "");
  const lng = parseFloat(sp.get("lng") || "");
  const radius = Math.min(Math.max(parseFloat(sp.get("radius") || "30") || 30, 1), 500);
  const city = sp.get("city") || "";
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "lat and lng are required" }, { status: 400 });
  }

  // Hand-curated places (with crowd + timing notes) where we have them…
  const curated = NATIONAL_POIS.map((p) => ({
    ...p,
    distanceKm: calculateDistanceKm(lat, lng, p.coordinates.lat, p.coordinates.lng),
  })).filter((p) => p.distanceKm <= radius);
  const curatedCodes = new Set(curated.map((p) => p.cityCode));

  // …plus live OpenStreetMap places everywhere.
  // Up to 30 km: detailed local search (Wikipedia + OpenStreetMap). Beyond: notable sights via Wikidata.
  const live = radius <= 30 ? await livePlacesNear(lat, lng, radius, city) : await regionalPlacesNear(lat, lng, radius, city);
  const curatedNames = curated.map((p) => p.name.toLowerCase());
  const liveFiltered = live.places.filter(
    (p) => !curatedNames.some((n) => n.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(n))
  );

  return NextResponse.json({
    places: [...curated, ...liveFiltered],
    rentals: [...NATIONAL_VEHICLE_RENTALS.filter((v) => curatedCodes.has(v.cityCode)), ...live.rentals],
    gear: [...NATIONAL_GEAR_SHOPS.filter((g) => curatedCodes.has(g.cityCode)), ...live.gear],
    source: liveFiltered.length ? "Wikipedia · OpenStreetMap contributors" : curated.length ? "BestVay curated" : "none",
  });
}
