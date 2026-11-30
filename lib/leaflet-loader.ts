// lib/leaflet-loader.ts — loads Leaflet from a CDN on demand (no npm install needed).
// Used for the interactive map when no Google Maps API key is configured.
let loader: Promise<any> | null = null;

export function loadLeaflet(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("browser only"));
  const w = window as any;
  if (w.L?.map) return Promise.resolve(w.L);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    css.crossOrigin = "";
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    s.async = true;
    s.crossOrigin = "";
    s.onload = () => resolve(w.L);
    s.onerror = () => {
      loader = null;
      reject(new Error("Couldn't load the map library"));
    };
    document.head.appendChild(s);
  });
  return loader;
}
