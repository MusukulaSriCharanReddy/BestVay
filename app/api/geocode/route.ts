// app/api/geocode/route.ts — autocomplete suggestions for any place in India.
import { NextRequest, NextResponse } from "next/server";
import { suggestPlaces } from "@/lib/universal/geocode";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q") || "";
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(sp.get("near") || "");
  const near = m ? { lat: parseFloat(m[1]), lng: parseFloat(m[2]) } : null;
  const suggestions = await suggestPlaces(q, near);
  return NextResponse.json({ suggestions });
}
