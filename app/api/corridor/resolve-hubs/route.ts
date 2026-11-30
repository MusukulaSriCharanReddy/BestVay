// app/api/corridor/resolve-hubs/route.ts
// Universal corridor resolver: any origin + any destination in India ->
// coordinates, best boarding/alighting stations, direct trains, nearest airports.
import { NextRequest, NextResponse } from "next/server";
import { calculateDistanceKm, isMountainousTerrain } from "@/lib/geocoding";
import { geocodePlace } from "@/lib/universal/geocode";
import { bestStationNear, searchDirectTrains, stationToHub } from "@/lib/universal/rail";
import { indiaData } from "@/lib/universal/india-data";
import { bestAirportNear } from "@/lib/universal/air";
import { warmSights } from "@/lib/universal/sights";
import type { CorridorError, CorridorResponse, PlaceResult } from "@/lib/universal/types";

export const runtime = "nodejs";

function fail(error: string, status: number, field?: CorridorError["field"]) {
  return NextResponse.json<CorridorError>({ success: false, error, field }, { status });
}

async function toPlace(raw: unknown): Promise<PlaceResult | null> {
  if (raw && typeof raw === "object") {
    const o = raw as { name?: string; query?: string; lat?: number; lng?: number; lon?: number };
    const lat = Number(o.lat);
    const lng = Number(o.lng ?? o.lon);
    const name = o.name || o.query || "";
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { query: name, name: name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng, source: "coordinates" };
    }
    return geocodePlace(name);
  }
  return typeof raw === "string" ? geocodePlace(raw) : null;
}

export async function POST(req: NextRequest) {
  // Build the nationwide sights list in the background the first time anyone searches
  warmSights();
  let body: any;
  try {
    body = await req.json();
  } catch {
    return fail("Request body must be JSON with 'origin' and 'destination'.", 400);
  }
  if (!body?.origin || !body?.destination) {
    return fail("Enter both a starting point and a destination.", 400);
  }

  // Sequential on purpose: OpenStreetMap's free geocoder allows ~1 request per second.
  const origin = await toPlace(body.origin);
  if (!origin) return fail(`Couldn't find "${String(body.origin.name ?? body.origin)}" in India. Try adding the district or state.`, 404, "origin");
  const destination = await toPlace(body.destination);
  if (!destination) return fail(`Couldn't find "${String(body.destination.name ?? body.destination)}" in India. Try adding the district or state.`, 404, "destination");

  const oMount = isMountainousTerrain(origin.lat, origin.lng, origin.name);
  const dMount = isMountainousTerrain(destination.lat, destination.lng, destination.name);

  const trains = searchDirectTrains({
    origin,
    destination,
    originTerrain: oMount ? 1.35 : 1,
    destTerrain: dMount ? 1.35 : 1,
  });

  // Hubs follow the best train when there is one, otherwise the most useful station nearby.
  const originRail =
    (trains[0] && bestStationForCode(trains[0].originHubCode, origin)) || bestStationNear(origin.lat, origin.lng);
  const destRail =
    (trains[0] && bestStationForCode(trains[0].destHubCode, destination)) || bestStationNear(destination.lat, destination.lng);
  const originAir = bestAirportNear(origin.lat, origin.lng);
  const destAir = bestAirportNear(destination.lat, destination.lng);

  if (!originRail || !destRail || !originAir || !destAir) {
    return fail("No railway station or airport found near one of these places.", 422);
  }

  const payload: CorridorResponse = {
    success: true,
    origin: { ...origin, isMountainous: oMount },
    destination: { ...destination, isMountainous: dMount },
    originRail,
    destRail,
    originAir,
    destAir,
    trains,
    crowFlyKm: calculateDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng),
    dataNote:
      "Train timings come from an open Indian Railways timetable (2016 snapshot). Always confirm on IRCTC / NTES before you travel.",
  };
  return NextResponse.json(payload);
}

function bestStationForCode(code: string, near: { lat: number; lng: number }) {
  const s = indiaData().stationByCode.get(code);
  return s ? stationToHub(s, near.lat, near.lng) : null;
}
