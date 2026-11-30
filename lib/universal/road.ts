// lib/universal/road.ts — shared by server and browser.

/** Rough door-to-station road time (minutes) for a straight-line distance in km. */
export function roadMinutes(crowKm: number, terrainMultiplier = 1): number {
  const roadKm = crowKm * 1.3;
  const cityKm = Math.min(roadKm, 20);
  const highwayKm = Math.max(roadKm - 20, 0);
  return Math.round((10 + (cityKm / 25) * 60 + (highwayKm / 45) * 60) * terrainMultiplier);
}
