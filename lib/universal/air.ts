// lib/universal/air.ts — server only.
import { calculateDistanceKm, type ResolvedHub } from "@/lib/geocoding";
import { indiaData } from "./india-data";

/** Nearest airport with scheduled flights; bigger airports win when only slightly farther. */
export function bestAirportNear(lat: number, lng: number): ResolvedHub | null {
  const { airports } = indiaData();
  const scored = airports
    .map((a) => {
      const d = calculateDistanceKm(lat, lng, a[3], a[4]);
      const bonus = a[5] === "large" ? 40 : a[5] === "medium" ? 15 : 0;
      return { a, d, score: d - bonus };
    })
    .sort((x, y) => x.score - y.score);
  const top = scored[0];
  if (!top) return null;
  const [iata, name, city, alat, alng] = top.a;
  return {
    code: iata,
    name,
    type: "AIR",
    lat: alat,
    lng: alng,
    state: "",
    city: city || name.replace(/ (International )?Airport$/i, ""),
    distanceKm: top.d,
  };
}
