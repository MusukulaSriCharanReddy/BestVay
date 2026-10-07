// app/api/train/route.ts
import { NextResponse } from "next/server";

interface TrainStatus {
  trainNumber: string;
  trainName: string;
  sourceStation: string;
  destStation: string;
  scheduledDeparture: string;
  delayMin: number;
  expectedDeparture: string;
  platform: string;
  status: "ON_TIME" | "DELAYED" | "CANCELLED";
  fetchedAt: number;
  source: "rapidapi_ntes" | "cached_timetable";
}

// In-memory cache keyed by train number (5-minute TTL)
const trainCache: Record<string, TrainStatus> = {};
const CACHE_TTL_MS = 5 * 60 * 1000;

// Fallback timetable specifications for SC -> NDLS/NZM corridor
const TIMETABLE_FALLBACKS: Record<string, Omit<TrainStatus, "fetchedAt" | "source">> = {
  "12723": {
    trainNumber: "12723",
    trainName: "Telangana Express",
    sourceStation: "SC",
    destStation: "NDLS",
    scheduledDeparture: "06:25",
    delayMin: 0,
    expectedDeparture: "06:25",
    platform: "1",
    status: "ON_TIME",
  },
  "12437": {
    trainNumber: "12437",
    trainName: "Secunderabad Rajdhani",
    sourceStation: "SC",
    destStation: "NZM",
    scheduledDeparture: "12:45",
    delayMin: 0,
    expectedDeparture: "12:45",
    platform: "10",
    status: "ON_TIME",
  },
  "22691": {
    trainNumber: "22691",
    trainName: "SBC Rajdhani Express",
    sourceStation: "SC",
    destStation: "NZM",
    scheduledDeparture: "07:15",
    delayMin: 0,
    expectedDeparture: "07:15",
    platform: "10",
    status: "ON_TIME",
  },
  "12721": {
    trainNumber: "12721",
    trainName: "Dakshin Express",
    sourceStation: "SC",
    destStation: "NZM",
    scheduledDeparture: "23:25",
    delayMin: 0,
    expectedDeparture: "23:25",
    platform: "1",
    status: "ON_TIME",
  },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const trainNo = searchParams.get("trainNo") || "12723";

  // 1. Check in-memory cache
  const cached = trainCache[trainNo];
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json({
      data: cached,
      meta: {
        source: cached.source,
        fetched_at: new Date(cached.fetchedAt).toISOString(),
        age_s: Math.round((Date.now() - cached.fetchedAt) / 1000),
        stale: false,
      },
    });
  }

  const apiKey = process.env.RAPIDAPI_IRCTC_KEY;

  // 2. Fetch live running status if RapidAPI key exists
  if (apiKey) {
    try {
      const res = await fetch(
        `https://irctc1.p.rapidapi.com/api/v1/liveTrainStatus?trainNo=${trainNo}&startDay=1`,
        {
          headers: {
            "x-rapidapi-key": apiKey,
            "x-rapidapi-host": "irctc1.p.rapidapi.com",
          },
        }
      );

      if (res.ok) {
        const json = await res.json();
        const delayMin = json.data?.delay_in_minutes ?? 0;
        const platform = json.data?.platform_number ?? "1";

        const statusEntry: TrainStatus = {
          trainNumber: trainNo,
          trainName: json.data?.train_name ?? (TIMETABLE_FALLBACKS[trainNo]?.trainName || "Express Train"),
          sourceStation: "SC",
          destStation: TIMETABLE_FALLBACKS[trainNo]?.destStation || "NDLS",
          scheduledDeparture: TIMETABLE_FALLBACKS[trainNo]?.scheduledDeparture || "06:25",
          delayMin,
          expectedDeparture: TIMETABLE_FALLBACKS[trainNo]?.scheduledDeparture || "06:25",
          platform: String(platform),
          status: delayMin > 15 ? "DELAYED" : "ON_TIME",
          fetchedAt: Date.now(),
          source: "rapidapi_ntes",
        };

        trainCache[trainNo] = statusEntry;

        return NextResponse.json({
          data: statusEntry,
          meta: {
            source: "rapidapi_ntes",
            fetched_at: new Date(statusEntry.fetchedAt).toISOString(),
            age_s: 0,
            stale: false,
          },
        });
      }
    } catch {
      // Fallback on network/API failure
    }
  }

  // 3. Fallback to calibrated timetable database
  const fallback = TIMETABLE_FALLBACKS[trainNo] || TIMETABLE_FALLBACKS["12723"];
  const fallbackEntry: TrainStatus = {
    ...fallback,
    fetchedAt: Date.now(),
    source: "cached_timetable",
  };
  trainCache[trainNo] = fallbackEntry;

  return NextResponse.json({
    data: fallbackEntry,
    meta: {
      source: "cached_timetable",
      fetched_at: new Date(fallbackEntry.fetchedAt).toISOString(),
      age_s: 0,
      stale: false,
    },
  });
}
