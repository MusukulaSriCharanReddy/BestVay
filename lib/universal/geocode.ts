// lib/universal/geocode.ts — server only.
// Turns any Indian place the user types (village, landmark, address, "lat, lng") into coordinates.
// Online: OpenStreetMap (Nominatim, then Photon). Offline: station / airport / known-place names.
// Never silently falls back to a default city — returns null when a place can't be found.
import { INDIAN_LOCATIONS_DIRECTORY, calculateDistanceKm } from "@/lib/geocoding";
import { indiaData } from "./india-data";
import type { PlaceResult } from "./types";

const UA = "BestVay/2.0 (door-to-door India trip planner)";
const INDIA_BBOX = { minLng: 68, minLat: 6, maxLng: 97.5, maxLat: 37.5 };
const cache = new Map<string, PlaceResult | null>();

function inIndia(lat: number, lng: number) {
  return lat >= INDIA_BBOX.minLat && lat <= INDIA_BBOX.maxLat && lng >= INDIA_BBOX.minLng && lng <= INDIA_BBOX.maxLng;
}

function shortName(parts: (string | undefined)[]) {
  const uniq: string[] = [];
  for (const p of parts) if (p && !uniq.includes(p)) uniq.push(p);
  return uniq.slice(0, 2).join(", ");
}

async function nominatim(q: string, limit = 1) {
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=${limit}&q=` +
    encodeURIComponent(q);
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "en" },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`nominatim ${res.status}`);
  const data = (await res.json()) as any[];
  return data.map((d) => {
    const a = d.address || {};
    const local = d.name || a.village || a.town || a.suburb || a.city || a.county;
    const area = a.city || a.town || a.state_district || a.county;
    return {
      name: shortName([local, area !== local ? area : a.state]) || d.display_name,
      lat: parseFloat(d.lat),
      lng: parseFloat(d.lon),
      state: a.state as string | undefined,
    };
  });
}

async function photon(q: string, limit = 6) {
  const { minLng, minLat, maxLng, maxLat } = INDIA_BBOX;
  const url =
    `https://photon.komoot.io/api/?lang=en&limit=${limit}&bbox=${minLng},${minLat},${maxLng},${maxLat}&q=` +
    encodeURIComponent(q);
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`photon ${res.status}`);
  const data = (await res.json()) as { features: any[] };
  return data.features
    .filter((f) => (f.properties?.countrycode || "").toUpperCase() === "IN")
    .map((f) => {
      const p = f.properties;
      const area = p.city || p.county || p.district;
      return {
        name: shortName([p.name, area !== p.name ? area : p.state]),
        lat: f.geometry.coordinates[1] as number,
        lng: f.geometry.coordinates[0] as number,
        state: p.state as string | undefined,
      };
    });
}

/** Offline matches: known places, railway stations, airport cities. */
export function offlineMatches(q: string, limit = 6): Omit<PlaceResult, "query">[] {
  const needle = q.toLowerCase().split(",")[0].trim();
  if (needle.length < 3) return [];
  const out: Omit<PlaceResult, "query">[] = [];

  for (const [key, loc] of Object.entries(INDIAN_LOCATIONS_DIRECTORY)) {
    if (key.startsWith(needle) || loc.name.toLowerCase().startsWith(needle)) {
      out.push({ name: loc.name, lat: loc.lat, lng: loc.lng, state: loc.state, source: "offline" });
    }
  }
  const { stations, airports } = indiaData();
  for (const a of airports) {
    if (a[2].toLowerCase().startsWith(needle)) {
      out.push({ name: a[2], lat: a[3], lng: a[4], source: "offline" });
    }
  }
  // stations are pre-sorted by size, so the big station of a town comes first
  for (const s of stations) {
    const n = s[1].toLowerCase();
    if (n === needle || n.startsWith(needle + " ") || s[0].toLowerCase() === needle) {
      out.push({ name: s[2] ? `${s[1]}, ${s[2]}` : s[1], lat: s[3], lng: s[4], state: s[2] || undefined, source: "offline" });
    }
    if (out.length >= limit * 2) break;
  }
  const seen = new Set<string>();
  return out.filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true))).slice(0, limit);
}

/** Resolve one place. Returns null if it can't be found anywhere in India. */
export async function geocodePlace(rawQuery: string): Promise<PlaceResult | null> {
  const query = (rawQuery || "").trim();
  if (!query) return null;
  const key = query.toLowerCase();
  if (cache.has(key)) return cache.get(key)!;

  let result: PlaceResult | null = null;

  const coord = query.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (coord) {
    const lat = parseFloat(coord[1]);
    const lng = parseFloat(coord[2]);
    result = inIndia(lat, lng)
      ? { query, name: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng, source: "coordinates" }
      : null;
  } else {
    for (const provider of [() => nominatim(query, 1), () => photon(query, 1)]) {
      try {
        const [hit] = await provider();
        if (hit && inIndia(hit.lat, hit.lng)) {
          result = { query, ...hit, source: "osm" };
          break;
        }
      } catch {
        // try the next provider / offline data
      }
    }
    if (!result) {
      const [off] = offlineMatches(query, 1);
      if (off) result = { query, ...off };
    }
  }

  cache.set(key, result);
  return result;
}

export interface StationSuggestion {
  name: string;
  code: string;
  lat: number;
  lng: number;
  state?: string;
  source: "offline";
  kind: "station";
}

/**
 * Railway stations for 2+ typed letters: matches station codes ("RDM"), name starts ("Ram…"),
 * word starts ("…Ram…") and spelling variants. Bigger stations and stations near `near` rank first.
 */
export function stationMatches(q: string, near?: { lat: number; lng: number } | null, limit = 4): StationSuggestion[] {
  const query = q.trim().toLowerCase().split(",")[0].replace(/\s+(railway\s+)?(station|jn|junction)$/i, "").trim();
  if (query.length < 2) return [];
  // spelling-tolerant prefix: vowels after the first letter are optional ("rama…" ≈ "ram…", "ramagundam" ≈ "ramgundam")
  const fuzzy =
    query.length >= 4 && /^[a-z ]+$/.test(query)
      ? new RegExp("^" + query.replace(/\s+/g, "").split("").map((ch, i) => (i > 0 && "aeiou".includes(ch) ? `${ch}?` : ch)).join(""))
      : null;
  const { stations } = indiaData();
  const scored: { s: (typeof stations)[number]; score: number }[] = [];
  for (const st of stations) {
    if (st[5] === 0 || /\bcabin\b/i.test(st[1])) continue;
    const code = st[0].toLowerCase();
    const name = st[1].toLowerCase();
    let score = 0;
    if (code === query) score = 520;
    else if (name === query) score = 900;
    else if (name.startsWith(query)) score = 500;
    else if (code.startsWith(query) && query.length >= 2) score = 300;
    else if (name.split(/[\s-]+/).some((w) => w.startsWith(query))) score = 200;
    else if (fuzzy && fuzzy.test(name.replace(/\s+/g, ""))) score = 470;
    if (!score) continue;
    score += Math.log2(1 + st[6]) * 20; // bigger stations first
    if (near) {
      const d = calculateDistanceKm(near.lat, near.lng, st[3], st[4]);
      score += Math.max(0, 80 - d / 10); // within ~800 km gets a nudge, nearby a lot
    }
    scored.push({ s: st, score });
  }
  return scored
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map(({ s: st }) => ({
      name: st[1],
      code: st[0],
      lat: st[3],
      lng: st[4],
      state: st[2] || undefined,
      source: "offline" as const,
      kind: "station" as const,
    }));
}

/** Autocomplete suggestions for the search box: stations first (from 2 letters), then places. */
export async function suggestPlaces(
  q: string,
  near?: { lat: number; lng: number } | null
): Promise<(Omit<PlaceResult, "query"> & { code?: string; kind?: "station" | "place" })[]> {
  const query = q.trim();
  if (query.length < 2) return [];
  const stations = stationMatches(query, near, query.length <= 3 ? 5 : 3);
  let places: (Omit<PlaceResult, "query"> & { kind: "place" })[] = [];
  if (query.length >= 3) {
    try {
      const hits = await photon(query, 8);
      const seen = new Set<string>();
      places = hits
        .filter((h) => (seen.has(h.name) ? false : (seen.add(h.name), true)))
        .map((h) => ({ ...h, source: "osm" as const, kind: "place" as const }));
    } catch {
      places = offlineMatches(query, 6).map((p) => ({ ...p, kind: "place" as const }));
    }
  }
  // drop places that are just the same spot as a suggested station
  const filtered = places.filter((p) => !stations.some((s) => calculateDistanceKm(s.lat, s.lng, p.lat, p.lng) < 1.5));
  // If no station is actually named like the query (e.g. "goa"), show the place first
  const qn = query.toLowerCase();
  const stationNamed = stations.some((st) => st.name.toLowerCase().startsWith(qn));
  return (stationNamed ? [...stations, ...filtered] : [...filtered.slice(0, 2), ...stations, ...filtered.slice(2)]).slice(0, 8);
}
