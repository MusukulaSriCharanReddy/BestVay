// app/api/weather/route.ts
// Hourly forecast for ANY place in India at a given local hour (Open-Meteo, free, no key).
// GET /api/weather?lat=..&lng=..&at=YYYY-MM-DDTHH:00   (local time, Asia/Kolkata)
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface WeatherAnswer {
  available: boolean;
  rainLikely: boolean;
  probability: number | null;
  precipitationMm: number | null;
  hour: string | null;
  reason?: string;
}

const cache = new Map<string, { at: number; data: WeatherAnswer }>();
const TTL = 30 * 60 * 1000;

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const lat = parseFloat(sp.get("lat") || "");
  const lng = parseFloat(sp.get("lng") || "");
  const at = sp.get("at") || "";
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(at)) {
    return NextResponse.json({ error: "lat, lng and at=YYYY-MM-DDTHH:00 are required" }, { status: 400 });
  }

  const key = `${lat.toFixed(2)},${lng.toFixed(2)},${at}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.data);

  const date = at.slice(0, 10);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&hourly=precipitation_probability,precipitation,weather_code&timezone=Asia%2FKolkata` +
    `&start_date=${date}&end_date=${date}`;

  let data: WeatherAnswer = { available: false, rainLikely: false, probability: null, precipitationMm: null, hour: null };
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      // Open-Meteo answers 400 for dates outside its ~16-day forecast window
      data.reason = res.status === 400 ? "No forecast yet for this date" : "Forecast unavailable";
    } else {
      const json = (await res.json()) as any;
      const times: string[] = json.hourly?.time || [];
      const i = times.indexOf(at);
      if (i >= 0) {
        // look at the hour you leave and the next one (you're on the road)
        const idx = [i, Math.min(i + 1, times.length - 1)];
        const probs = idx.map((k) => json.hourly.precipitation_probability?.[k]).filter((v: any) => typeof v === "number");
        const mm = idx.map((k) => json.hourly.precipitation?.[k]).filter((v: any) => typeof v === "number");
        const codes = idx.map((k) => json.hourly.weather_code?.[k]).filter((v: any) => typeof v === "number");
        const probability = probs.length ? Math.max(...probs) : null;
        const precipitationMm = mm.length ? Math.max(...mm) : null;
        const wetCode = codes.some((c: number) => c >= 51 && c <= 99);
        data = {
          available: true,
          rainLikely: (probability ?? 0) >= 50 || (precipitationMm ?? 0) >= 0.5 || wetCode,
          probability,
          precipitationMm,
          hour: at,
        };
      } else {
        data.reason = "No forecast for that hour";
      }
    }
  } catch {
    data.reason = "Forecast unavailable";
  }

  cache.set(key, { at: Date.now(), data });
  return NextResponse.json(data);
}
