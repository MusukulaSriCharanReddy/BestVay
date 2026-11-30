// lib/google-maps.ts — loads the Google Maps JavaScript API once, on demand (browser only).
// Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env.local to enable the interactive map.

export const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

let loader: Promise<any> | null = null;

export function loadGoogleMaps(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("browser only"));
  const w = window as any;
  if (w.google?.maps?.Map) return Promise.resolve(w.google);
  if (!GOOGLE_MAPS_KEY) return Promise.reject(new Error("missing key"));
  if (loader) return loader;

  loader = new Promise((resolve, reject) => {
    const cb = "__bestvayGoogleMapsReady";
    w[cb] = () => resolve(w.google);
    // Google calls this when the key is invalid / billing is off
    w.gm_authFailure = () => reject(new Error("Google Maps rejected the API key"));
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_KEY)}&v=weekly&loading=async&callback=${cb}`;
    s.async = true;
    s.onerror = () => {
      loader = null;
      reject(new Error("Couldn't load Google Maps"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

/** Keyless deep links that open the real Google Maps app / site. */
export const gmapsLink = {
  place: (name: string, lat: number, lng: number) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${lat},${lng}`.trim())}`,
  directions: (lat: number, lng: number, fromLat?: number, fromLng?: number) =>
    `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` +
    (fromLat != null && fromLng != null ? `&origin=${fromLat},${fromLng}` : ""),
};
