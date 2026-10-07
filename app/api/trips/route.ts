// app/api/trips/route.ts
import { NextResponse } from "next/server";

interface SavedTripItem {
  id: string;
  pnr?: string;
  origin: string;
  destination: string;
  mode: "RAIL" | "AIR";
  travelDate: string;
  departureTime: string;
  selectedFeeder: string;
  leaveHomeBy: string;
  gate: string;
  platformOrTerminal: string;
  passengers: number;
  luggage: string;
  createdAt: string;
}

// In-memory server-side storage for active trips
const tripsDatabase: Map<string, SavedTripItem> = new Map();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tripId = searchParams.get("id");

  if (tripId) {
    const trip = tripsDatabase.get(tripId);
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }
    return NextResponse.json({ data: trip });
  }

  return NextResponse.json({
    data: Array.from(tripsDatabase.values()),
    count: tripsDatabase.size,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const id = body.id || `trip_${Date.now()}`;
    const newTrip: SavedTripItem = {
      id,
      pnr: body.pnr,
      origin: body.origin || "Ghatkesar",
      destination: body.destination || "New Delhi (NDLS)",
      mode: body.mode || "RAIL",
      travelDate: body.travelDate || new Date().toISOString().split("T")[0],
      departureTime: body.departureTime || "06:25 AM",
      selectedFeeder: body.selectedFeeder || "Uber Go",
      leaveHomeBy: body.leaveHomeBy || "04:55 AM",
      gate: body.gate || "Bhoiguda Entrance",
      platformOrTerminal: body.platformOrTerminal || "Platform 1",
      passengers: body.passengers || 1,
      luggage: body.luggage || "BACKPACK",
      createdAt: new Date().toISOString(),
    };

    tripsDatabase.set(id, newTrip);

    return NextResponse.json({
      message: "Trip saved successfully",
      data: newTrip,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid trip payload" },
      { status: 400 }
    );
  }
}
