// app/api/weather/route.ts
import { NextResponse } from "next/server";

interface WeatherCacheEntry {
  isRaining: boolean;
  precipitationMm: number;
  weatherCode: number;
  fetchedAt: number;
  source: "open_meteo" | "fallback";
}

let weatherCache: WeatherCacheEntry | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10-minute cache

export async function GET() {
  // 1. Check in-memory cache
  if (weatherCache && Date.now() - weatherCache.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json({
      data: {
        is_raining: weatherCache.isRaining,
        precipitation_mm: weatherCache.precipitationMm,
        weather_code: weatherCache.weatherCode,
      },
      meta: {
        source: weatherCache.source,
        fetched_at: new Date(weatherCache.fetchedAt).toISOString(),
        age_s: Math.round((Date.now() - weatherCache.fetchedAt) / 1000),
        stale: false,
      },
    });
  }

  // 2. Query Open-Meteo for live precipitation at Ghatkesar coordinates
  try {
    const res = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=17.44&longitude=78.58&current=precipitation,rain,weather_code&timezone=Asia%2FKolkata",
      { next: { revalidate: 600 } }
    );

    if (res.ok) {
      const json = await res.json();
      const current = json.current;
      const precipitationMm = current?.precipitation ?? 0;
      const weatherCode = current?.weather_code ?? 0;

      // Codes >= 51 indicate drizzle, rain, or thunderstorms
      const isRaining = precipitationMm > 0.1 || (weatherCode >= 51 && weatherCode <= 99);

      weatherCache = {
        isRaining,
        precipitationMm,
        weatherCode,
        fetchedAt: Date.now(),
        source: "open_meteo",
      };

      return NextResponse.json({
        data: {
          is_raining: isRaining,
          precipitation_mm: precipitationMm,
          weather_code: weatherCode,
        },
        meta: {
          source: "open_meteo",
          fetched_at: new Date(weatherCache.fetchedAt).toISOString(),
          age_s: 0,
          stale: false,
        },
      });
    }
  } catch {
    // Upstream network error: proceed to fallback
  }

  // 3. Fallback (default clear)
  weatherCache = {
    isRaining: false,
    precipitationMm: 0,
    weatherCode: 0,
    fetchedAt: Date.now(),
    source: "fallback",
  };

  return NextResponse.json({
    data: {
      is_raining: false,
      precipitation_mm: 0,
      weather_code: 0,
    },
    meta: {
      source: "fallback",
      fetched_at: new Date().toISOString(),
      age_s: 0,
      stale: false,
    },
  });
}
