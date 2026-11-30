// app/api/admin/sights/route.ts
// Open http://localhost:3000/api/admin/sights once before a demo to (re)build the nationwide
// sights list (takes about a minute). Without ?rebuild=1 it just reports what's cached.
import { NextRequest, NextResponse } from "next/server";
import { buildSights, getSights } from "@/lib/universal/sights";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const rebuild = new URL(req.url).searchParams.get("rebuild") === "1";
  const t0 = Date.now();
  const rows = rebuild ? await buildSights() : await getSights();
  const byKind: Record<string, number> = {};
  for (const r of rows) byKind[r[7]] = (byKind[r[7]] ?? 0) + 1;
  return NextResponse.json({ total: rows.length, byKind, seconds: Math.round((Date.now() - t0) / 100) / 10 });
}
