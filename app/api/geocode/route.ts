// app/api/geocode/route.ts — autocomplete suggestions for any place in India.
import { NextRequest, NextResponse } from "next/server";
import { suggestPlaces } from "@/lib/universal/geocode";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams.get("q") || "";
  const suggestions = await suggestPlaces(q);
  return NextResponse.json({ suggestions });
}
