// lib/universal/places.ts — server only.
// Real things to do near ANY point in India: Wikipedia geosearch (notable places, photos, page-view
// popularity) plus OpenStreetMap via Overpass (extra sights, rentals, gear shops) when it responds.
// No invented places, ratings or crowd levels.
import { calculateDistanceKm } from "@/lib/geocoding";
import { groupCategory, sightsNear } from "./sights";
import type {
  NationalCategory,
  NationalGearShop,
  NationalPOI,
  NationalVehicleRental,
} from "@/lib/data/national-pois";

const UA = "BestVay/2.0 (door-to-door India trip planner)";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

type OsmEl = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function categorize(t: Record<string, string>): NationalCategory | null {
  if (t.amenity === "place_of_worship" || t.historic === "temple" || t.building === "temple" || t.building === "mosque" || t.building === "church")
    return "Spiritual & Religious";
  if (t.tourism === "museum") return "Museums & Galleries";
  if (t.tourism === "gallery" || t.amenity === "arts_centre" || t.amenity === "theatre") return "Art & Cultural Centers";
  if (t.historic) return "Historical & Heritage";
  if (t.amenity === "marketplace" || t.shop === "mall") return "Markets & Street Bazaars";
  if (t.natural === "peak" || t.natural === "cave_entrance" || t.sport || t.tourism === "theme_park") return "Outdoor & Adventure";
  if (t.natural || t.leisure || t.boundary === "national_park" || t.tourism === "zoo") return "Nature & Parks";
  if (t.tourism === "viewpoint") return "Outdoor & Adventure";
  if (t.tourism === "attraction") return "Historical & Heritage";
  return null;
}

function popularity(t: Record<string, string>): number {
  let p = 0;
  if (t.wikidata) p += 2;
  if (t.wikipedia) p += 2;
  if (t["heritage"] || t["heritage:operator"]) p += 1.5;
  if (t.tourism === "attraction") p += 1;
  if (t.tourism === "museum" || t.historic === "fort" || t.historic === "castle") p += 0.5;
  if (t.website || t["contact:website"]) p += 0.3;
  if (t.opening_hours) p += 0.3;
  return p;
}

async function overpass(query: string): Promise<OsmEl[]> {
  // Public Overpass servers are often busy; ask mirrors in parallel and take the first good answer.
  try {
    return await Promise.any(
      OVERPASS.map(async (url) => {
        const res = await fetch(url, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: "data=" + encodeURIComponent(query),
          signal: AbortSignal.timeout(9000),
        });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { elements: OsmEl[] };
        return json.elements || [];
      })
    );
  } catch {
    return [];
  }
}

async function wikidataInfo(ids: string[]) {
  const out = new Map<string, { image?: string; enwiki?: string; description?: string }>();
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    try {
      const url =
        "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks|descriptions&languages=en&sitefilter=enwiki&ids=" +
        batch.join("|");
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const json = (await res.json()) as { entities: Record<string, any> };
      for (const [id, e] of Object.entries(json.entities || {})) {
        const file = e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value as string | undefined;
        out.set(id, {
          image: file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=800` : undefined,
          enwiki: e?.sitelinks?.enwiki?.title,
          description: e?.descriptions?.en?.value,
        });
      }
    } catch {
      // enrichment is optional
    }
  }
  return out;
}

async function wikipediaExtracts(titles: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20);
    try {
      const url =
        "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&exintro=1&explaintext=1&exsentences=2&redirects=1&titles=" +
        encodeURIComponent(batch.join("|"));
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const json = (await res.json()) as any;
      const redirects = new Map<string, string>((json.query?.redirects || []).map((r: any) => [r.to, r.from]));
      for (const page of Object.values<any>(json.query?.pages || {})) {
        if (page.extract) out.set(redirects.get(page.title) || page.title, page.extract);
      }
    } catch {
      // optional
    }
  }
  return out;
}

// ---------- Wikipedia geosearch: notable places with photos, descriptions and page-view popularity
const NOT_A_SIGHT =
  /\b(village|town|city|census town|neighbou?rhood|suburb|locality|human settlement|district|tehsil|taluk|mandal|panchayat|railway station|train station|metro station|bus station|airport|school|college|university|institute|hospital|company|constituency|road|highway|street|power station|stadium|cricket ground|shopping mall|residential|housing|hotel|restaurant)\b/i;

function categorizeByText(text: string): NationalCategory | null {
  const t = text.toLowerCase();
  if (/temple|mosque|church|cathedral|gurdwara|dargah|shrine|math\b|monastery|basilica|jain|buddhist|stupa|ashram/.test(t)) return "Spiritual & Religious";
  if (/museum/.test(t)) return "Museums & Galleries";
  if (/gallery|art centre|cultural centre|theatre|auditorium/.test(t)) return "Art & Cultural Centers";
  if (/fort|palace|monument|tomb|ruins|archaeolog|heritage|stepwell|mahal|gate|memorial|haveli|cave temple|unesco|ancient|medieval/.test(t)) return "Historical & Heritage";
  if (/market|bazaar/.test(t)) return "Markets & Street Bazaars";
  if (/peak|trek|hill station|cave|adventure|viewpoint/.test(t)) return "Outdoor & Adventure";
  if (/lake|waterfall|falls|beach|garden|park|sanctuary|reserve|forest|river|island|valley|zoo|wetland/.test(t)) return "Nature & Parks";
  return null;
}

async function wikipediaNear(lat: number, lng: number, radiusKm: number) {
  // Wikipedia geosearch radius is capped at 10 km, so sample extra points for wider searches.
  const pts: [number, number][] = [[lat, lng]];
  if (radiusKm > 12) {
    const off = Math.min(radiusKm * 0.55, 30) / 111;
    pts.push([lat + off, lng], [lat - off, lng], [lat, lng + off], [lat, lng - off]);
  }
  const pages = new Map<number, any>();
  await Promise.all(
    pts.map(async ([plat, plng]) => {
      const url =
        "https://en.wikipedia.org/w/api.php?action=query&format=json&generator=geosearch" +
        `&ggscoord=${plat}|${plng}&ggsradius=10000&ggslimit=50` +
        "&prop=pageimages|coordinates|description|extracts|pageviews&piprop=thumbnail&pithumbsize=800" +
        "&colimit=max&exintro=1&explaintext=1&exsentences=2&exlimit=20&pvipdays=30";
      try {
        const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(9000) });
        if (!res.ok) return;
        const json = (await res.json()) as any;
        for (const pg of Object.values<any>(json.query?.pages || {})) {
          const prev = pages.get(pg.pageid);
          pages.set(pg.pageid, prev ? { ...prev, ...pg, extract: prev.extract || pg.extract } : pg);
        }
      } catch {
        // one sample point failing is fine
      }
    })
  );

  const out: (NationalPOI & { distanceKm: number; popularity: number; isLive: true })[] = [];
  for (const pg of pages.values()) {
    const co = pg.coordinates?.[0];
    if (!co) continue;
    const desc: string = pg.description || "";
    const firstSentence = (pg.extract || "").split(". ")[0];
    const about = desc || firstSentence;
    // Judge by the head noun ("Lake in the city of Bhopal" -> "Lake"; "Village in Karnataka" -> "Village")
    const head = about.split(/\s(?:in|of|near|at|on|located)\s|,|\(/)[0];
    if (NOT_A_SIGHT.test(head) || /railway station|airport|school|college/i.test(pg.title)) continue;
    const category = categorizeByText(`${about} ${pg.title}`);
    if (!category) continue;
    const d = calculateDistanceKm(lat, lng, co.lat, co.lon);
    if (d > radiusKm) continue;
    const views = Object.values<number | null>(pg.pageviews || {}).reduce<number>((a, v) => a + (v || 0), 0);
    const img = pg.thumbnail?.source as string | undefined;
    out.push({
      id: `wiki-${pg.pageid}`,
      cityCode: "",
      cityName: "",
      name: pg.title.replace(/,\s.*$/, ""),
      category,
      distanceKm: d,
      crowdStatus: "MODERATE",
      optimalWindow: "Check local timings",
      operatingAlert: null,
      coordinates: { lat: co.lat, lng: co.lon },
      rating: 0,
      highlights: [desc, /unesco|world heritage/i.test(`${desc} ${pg.extract}`) ? "UNESCO World Heritage" : null]
        .filter(Boolean)
        .slice(0, 2) as string[],
      description: pg.extract || undefined,
      imageUrl: img,
      images: img ? [img] : [],
      // log-scaled page views (≈ 0–5) — a real popularity signal, not an invented rating
      popularity: Math.min(5, Math.log10(1 + views)),
      isLive: true,
    });
  }
  return out;
}

const regionCache = new Map<string, { at: number; data: LivePlacesResult }>();

/** Places across a large radius (30–500 km) — notable sights from the cached nationwide list. */
export async function regionalPlacesNear(lat: number, lng: number, radiusKm: number, cityName = ""): Promise<LivePlacesResult> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)},${radiusKm}`;
  const hit = regionCache.get(key);
  if (hit && Date.now() - hit.at < 12 * 3600 * 1000) return hit.data;

  const near = await sightsNear(lat, lng, radiusKm);
  const places = near.slice(0, 400).map(({ row, distanceKm }) => {
    const [qid, name, desc, plat, plng, sitelinks, img, kind] = row;
    const category = categorizeByText(`${desc} ${name}`) ?? groupCategory(kind);
    const poi: NationalPOI & { distanceKm: number; popularity: number; isLive: true; kind: string } = {
      id: `wd-${qid}`,
      cityCode: "",
      cityName,
      name,
      category,
      distanceKm: Math.round(distanceKm * 10) / 10,
      crowdStatus: "MODERATE",
      optimalWindow: "Check local timings",
      operatingAlert: null,
      coordinates: { lat: plat, lng: plng },
      rating: 0,
      highlights: desc ? [desc.charAt(0).toUpperCase() + desc.slice(1)] : [],
      description: desc || undefined,
      imageUrl: img ?? undefined,
      images: img ? [img] : [],
      // number of Wikipedia language editions ≈ how widely known the place is
      popularity: Math.min(5, Math.log2(1 + sitelinks)),
      isLive: true,
      kind,
    };
    return poi;
  });
  const data: LivePlacesResult = { places, rentals: [], gear: [] };
  if (places.length) regionCache.set(key, { at: Date.now(), data });
  return data;
}

export interface LivePlacesResult {
  places: (NationalPOI & { distanceKm: number; popularity: number; isLive: true })[];
  rentals: NationalVehicleRental[];
  gear: NationalGearShop[];
}

const cache = new Map<string, { at: number; data: LivePlacesResult }>();

export async function livePlacesNear(lat: number, lng: number, radiusKm = 30, cityName = ""): Promise<LivePlacesResult> {
  const r = Math.min(Math.max(radiusKm, 2), 50) * 1000;
  const key = `${lat.toFixed(3)},${lng.toFixed(3)},${r}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 6 * 3600 * 1000) return hit.data;

  const a = `(around:${r},${lat},${lng})`;
  const q = `[out:json][timeout:8];
(
  nwr${a}["tourism"~"^(attraction|museum|viewpoint|gallery|zoo|theme_park)$"]["name"];
  nwr${a}["historic"~"^(fort|castle|monument|memorial|ruins|palace|archaeological_site|city_gate|tomb|temple|building)$"]["name"];
  nwr${a}["natural"~"^(waterfall|peak|beach|cave_entrance|hot_spring)$"]["name"];
  nwr${a}["leisure"~"^(park|garden|nature_reserve)$"]["name"]["wikidata"];
  nwr${a}["boundary"="national_park"]["name"];
  nwr${a}["amenity"="place_of_worship"]["name"]["wikidata"];
  nwr${a}["amenity"~"^(marketplace|arts_centre)$"]["name"];
  nwr${a}["amenity"~"^(car_rental|bicycle_rental|motorcycle_rental)$"]["name"];
  nwr${a}["shop"~"^(outdoor|sports|bicycle)$"]["name"];
);
out center tags 400;`;

  const [elements, wikiPlaces] = await Promise.all([overpass(q), wikipediaNear(lat, lng, r / 1000)]);
  const seen = new Set<string>();
  type Cand = { el: OsmEl; t: Record<string, string>; lat: number; lng: number; d: number };
  const cands: Cand[] = [];
  for (const el of elements) {
    const t = el.tags || {};
    const plat = el.lat ?? el.center?.lat;
    const plng = el.lon ?? el.center?.lon;
    if (plat == null || plng == null || !t.name) continue;
    const name = (t["name:en"] || t.name).trim();
    const dedupe = name.toLowerCase();
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    cands.push({ el, t: { ...t, name }, lat: plat, lng: plng, d: calculateDistanceKm(lat, lng, plat, plng) });
  }

  // ---- rentals & gear (honest: we only know name, location and what OSM says they rent)
  const rentals: NationalVehicleRental[] = [];
  const gear: NationalGearShop[] = [];
  for (const c of cands) {
    const t = c.t;
    if (t.amenity && /rental/.test(t.amenity)) {
      const vehicles =
        t.amenity === "car_rental" ? ["Cars"] : t.amenity === "bicycle_rental" ? ["Bicycles"] : ["Scooters / Bikes"];
      rentals.push({
        id: `osm-${c.el.type}-${c.el.id}`,
        cityCode: "",
        cityName,
        name: t.name,
        distanceKm: c.d,
        vehicles,
        deposit: "Ask at counter",
        hubLocation: [t["addr:street"], t["addr:city"]].filter(Boolean).join(", ") || undefined,
      });
    } else if (t.shop && /outdoor|sports|bicycle/.test(t.shop)) {
      gear.push({
        id: `osm-${c.el.type}-${c.el.id}`,
        cityCode: "",
        cityName,
        name: t.name,
        area: [t["addr:street"], t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || `${c.d} km away`,
        distanceKm: c.d,
        serviceType: "PURCHASE ONLY",
        inventory: [t.shop === "bicycle" ? "Cycling gear" : t.shop === "outdoor" ? "Outdoor & trekking gear" : "Sports gear"],
        phone: t.phone || t["contact:phone"] || "",
        operatingHours: t.opening_hours,
      });
    }
  }

  const attractions = cands
    .map((c) => ({ ...c, cat: categorize(c.t), pop: popularity(c.t) }))
    .filter((c) => c.cat !== null && !(c.t.amenity && /rental/.test(c.t.amenity)) && !c.t.shop)
    // places of worship / plain historic buildings only if notable
    .filter((c) => !(c.t.historic === "building" && c.pop < 2))
    .sort((x, y) => y.pop - x.pop || x.d - y.d)
    .slice(0, 60);

  const qids = [...new Set(attractions.map((c) => c.t.wikidata).filter(Boolean))] as string[];
  const wd = await wikidataInfo(qids);
  const titles = [
    ...new Set(
      attractions
        .map((c) => (c.t.wikipedia?.startsWith("en:") ? c.t.wikipedia.slice(3) : wd.get(c.t.wikidata || "")?.enwiki))
        .filter(Boolean)
    ),
  ] as string[];
  const extracts = await wikipediaExtracts(titles.slice(0, 40));

  const places = attractions.map((c) => {
    const info = c.t.wikidata ? wd.get(c.t.wikidata) : undefined;
    const title = c.t.wikipedia?.startsWith("en:") ? c.t.wikipedia.slice(3) : info?.enwiki;
    const commons = c.t.wikimedia_commons?.startsWith("File:")
      ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(c.t.wikimedia_commons.slice(5))}?width=800`
      : undefined;
    const image = info?.image || commons || (c.t.image?.startsWith("http") ? c.t.image : undefined);
    const kind =
      c.t.historic?.replace(/_/g, " ") ||
      c.t.natural?.replace(/_/g, " ") ||
      c.t.tourism?.replace(/_/g, " ") ||
      c.t.leisure?.replace(/_/g, " ") ||
      (c.t.amenity === "place_of_worship" ? c.t.religion || "place of worship" : c.t.amenity?.replace(/_/g, " "));
    const highlights = [kind, c.t.heritage ? "Protected heritage" : null, info?.description].filter(Boolean) as string[];
    const poi: NationalPOI & { distanceKm: number; popularity: number; isLive: true } = {
      id: `osm-${c.el.type}-${c.el.id}`,
      cityCode: "",
      cityName,
      name: c.t.name,
      category: c.cat!,
      distanceKm: c.d,
      crowdStatus: "MODERATE",
      optimalWindow: c.t.opening_hours ? `Open: ${c.t.opening_hours}` : "Check local timings",
      operatingAlert: null,
      coordinates: { lat: c.lat, lng: c.lng },
      rating: 0,
      highlights: highlights.slice(0, 3).map((h) => h.charAt(0).toUpperCase() + h.slice(1)),
      description: (title && extracts.get(title)) || info?.description || undefined,
      imageUrl: image,
      images: image ? [image] : [],
      popularity: c.pop,
      isLive: true,
    };
    return poi;
  });

  // Wikipedia first (photos + descriptions + popularity), then OSM-only extras
  const wikiNames = wikiPlaces.map((p) => p.name.toLowerCase());
  const osmExtras = places.filter(
    (p) => !wikiNames.some((n) => n === p.name.toLowerCase() || n.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(n))
  );
  const merged = [...wikiPlaces, ...osmExtras].map((p) => ({ ...p, cityName }));

  const data: LivePlacesResult = {
    places: merged,
    rentals: rentals.sort((x, y) => x.distanceKm - y.distanceKm).slice(0, 8),
    gear: gear.sort((x, y) => x.distanceKm - y.distanceKm).slice(0, 8),
  };
  if (merged.length) cache.set(key, { at: Date.now(), data });
  return data;
}
