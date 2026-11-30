// lib/universal/sights.ts — server only.
// A nationwide list of notable sights (Wikidata, CC0), fetched type-by-type once and cached on
// disk at data/india/sights.json. Large-radius searches then run locally and instantly.
import fs from "node:fs";
import path from "node:path";
import { calculateDistanceKm } from "@/lib/geocoding";
import type { NationalCategory } from "@/lib/data/national-pois";

const UA = "BestVay/2.0 (door-to-door India trip planner)";
const FILE = path.join(process.cwd(), "data", "india", "sights.json");
const MAX_AGE_MS = 30 * 24 * 3600 * 1000;

interface Group {
  key: string;
  types: string[];
  minSitelinks: number;
  category: NationalCategory;
}

// Wikidata classes (P31) — queried per group so each query stays small and fast
const GROUPS: Group[] = [
  { key: "waterfall", types: ["Q34038"], minSitelinks: 1, category: "Nature & Parks" },
  { key: "beach", types: ["Q40080"], minSitelinks: 1, category: "Nature & Parks" },
  { key: "lake", types: ["Q23397"], minSitelinks: 2, category: "Nature & Parks" },
  { key: "hills", types: ["Q2393184"], minSitelinks: 1, category: "Outdoor & Adventure" },
  { key: "mountain", types: ["Q8502"], minSitelinks: 3, category: "Outdoor & Adventure" },
  { key: "cave", types: ["Q35509"], minSitelinks: 1, category: "Outdoor & Adventure" },
  { key: "wildlife", types: ["Q46169", "Q473972", "Q158454", "Q1377575"], minSitelinks: 2, category: "Nature & Parks" },
  { key: "garden", types: ["Q1107656", "Q22698"], minSitelinks: 2, category: "Nature & Parks" },
  { key: "hindu-temple", types: ["Q842402"], minSitelinks: 3, category: "Spiritual & Religious" },
  { key: "temple", types: ["Q44539", "Q44613", "Q160742"], minSitelinks: 2, category: "Spiritual & Religious" },
  { key: "mosque", types: ["Q32815"], minSitelinks: 3, category: "Spiritual & Religious" },
  { key: "church", types: ["Q16970", "Q2977"], minSitelinks: 3, category: "Spiritual & Religious" },
  { key: "ghat", types: ["Q1010155"], minSitelinks: 1, category: "Spiritual & Religious" },
  { key: "fort", types: ["Q57821", "Q1785071", "Q23413"], minSitelinks: 2, category: "Historical & Heritage" },
  { key: "palace", types: ["Q16560"], minSitelinks: 2, category: "Historical & Heritage" },
  { key: "tomb", types: ["Q381885", "Q162875"], minSitelinks: 2, category: "Historical & Heritage" },
  { key: "archaeology", types: ["Q839954", "Q9259"], minSitelinks: 1, category: "Historical & Heritage" },
  { key: "monument", types: ["Q4989906", "Q179700", "Q1473950"], minSitelinks: 2, category: "Historical & Heritage" },
  { key: "museum", types: ["Q33506", "Q207694"], minSitelinks: 2, category: "Museums & Galleries" },
  { key: "attraction", types: ["Q570116"], minSitelinks: 1, category: "Historical & Heritage" },
];

/** [qid, name, description, lat, lng, sitelinks, image|null, groupKey] */
export type SightRow = [string, string, string, number, number, number, string | null, string];

async function sparql(query: string): Promise<any[] | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query), {
        headers: { "User-Agent": UA, Accept: "application/sparql-results+json" },
        signal: AbortSignal.timeout(55000),
      });
      if (res.ok) return ((await res.json()) as any).results?.bindings ?? [];
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  return null;
}

async function fetchGroup(g: Group): Promise<SightRow[] | null> {
  const q = `SELECT ?place ?placeLabel ?placeDescription ?loc ?sl ?img WHERE {
  VALUES ?type { ${g.types.map((t) => `wd:${t}`).join(" ")} }
  ?place wdt:P31 ?type ; wdt:P17 wd:Q668 ; wdt:P625 ?loc ; wikibase:sitelinks ?sl .
  FILTER(?sl >= ${g.minSitelinks})
  OPTIONAL { ?place wdt:P18 ?img }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
  const rows = await sparql(q);
  if (!rows) return null;
  const out: SightRow[] = [];
  const seen = new Set<string>();
  for (const b of rows) {
    const qid = String(b.place?.value || "").split("/").pop() || "";
    const name: string = b.placeLabel?.value || "";
    if (!qid || seen.has(qid) || !name || /^Q\d+$/.test(name)) continue;
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(b.loc?.value || "");
    if (!m) continue;
    seen.add(qid);
    const img = b.img?.value ? `${String(b.img.value).replace(/^http:/, "https:")}?width=800` : null;
    out.push([qid, name, b.placeDescription?.value || "", +parseFloat(m[2]).toFixed(5), +parseFloat(m[1]).toFixed(5), parseInt(b.sl?.value || "0", 10), img, g.key]);
  }
  return out;
}

let memory: { rows: SightRow[]; loadedAt: number } | null = null;
let building: Promise<SightRow[]> | null = null;

function readFile(): { rows: SightRow[]; mtime: number } | null {
  try {
    const stat = fs.statSync(FILE);
    const rows = JSON.parse(fs.readFileSync(FILE, "utf8")) as SightRow[];
    return Array.isArray(rows) && rows.length ? { rows, mtime: stat.mtimeMs } : null;
  } catch {
    return null;
  }
}

/** Build (or refresh) the nationwide sights file. Keeps old rows for any group that fails. */
export async function buildSights(): Promise<SightRow[]> {
  const previous = readFile()?.rows ?? [];
  const byGroup = new Map<string, SightRow[]>();
  for (const r of previous) byGroup.set(r[7], [...(byGroup.get(r[7]) ?? []), r]);

  // 3 at a time — polite to the public query service
  const queue = [...GROUPS];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length) {
        const g = queue.shift()!;
        const rows = await fetchGroup(g);
        if (rows && rows.length) byGroup.set(g.key, rows);
      }
    })
  );

  const all: SightRow[] = [];
  const seen = new Set<string>();
  for (const rows of byGroup.values())
    for (const r of rows)
      if (!seen.has(r[0])) {
        seen.add(r[0]);
        all.push(r);
      }
  if (all.length) {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify(all));
    } catch {
      // read-only filesystem (e.g. serverless) — keep it in memory
    }
  }
  return all;
}

/** Load sights; builds them the first time (takes ~1 minute once), refreshes monthly in the background. */
export async function getSights(): Promise<SightRow[]> {
  if (memory) return memory.rows;
  const file = readFile();
  if (file) {
    memory = { rows: file.rows, loadedAt: Date.now() };
    if (Date.now() - file.mtime > MAX_AGE_MS && !building) {
      building = buildSights()
        .then((rows) => {
          if (rows.length) memory = { rows, loadedAt: Date.now() };
          return rows;
        })
        .finally(() => (building = null));
    }
    return file.rows;
  }
  if (!building) {
    building = buildSights()
      .then((rows) => {
        if (rows.length) memory = { rows, loadedAt: Date.now() };
        return rows;
      })
      .finally(() => (building = null));
  }
  return building;
}

/** Start building in the background without waiting (call on first search). */
export function warmSights() {
  if (!memory && !building) void getSights().catch(() => {});
}

export function groupCategory(key: string): NationalCategory {
  return GROUPS.find((g) => g.key === key)?.category ?? "Historical & Heritage";
}

/** Sights within a radius, nearest-agnostic: sorted by fame (sitelinks). */
export async function sightsNear(lat: number, lng: number, radiusKm: number) {
  const rows = await getSights();
  const out: { row: SightRow; distanceKm: number }[] = [];
  // cheap bounding box first (1° lat ≈ 111 km)
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  for (const r of rows) {
    if (Math.abs(r[3] - lat) > dLat || Math.abs(r[4] - lng) > dLng) continue;
    const d = calculateDistanceKm(lat, lng, r[3], r[4]);
    if (d <= radiusKm) out.push({ row: r, distanceKm: d });
  }
  return out.sort((a, b) => b.row[5] - a.row[5]);
}
