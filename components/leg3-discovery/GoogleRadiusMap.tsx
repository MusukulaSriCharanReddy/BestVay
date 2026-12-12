// components/leg3-discovery/GoogleRadiusMap.tsx
// Map explorer: 5–500 km radius slider, an animated circle around the destination,
// numbered pins for every place inside it, and a synced list.
// With NEXT_PUBLIC_GOOGLE_MAPS_API_KEY -> interactive Google Maps.
// Without a key -> interactive OpenStreetMap (Leaflet); last resort -> Google Maps embed.
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Navigation, ExternalLink, Plus, Check, KeyRound, Satellite, Map as MapIcon } from "lucide-react";
import type { NationalPOI } from "@/lib/data/national-pois";
import { GOOGLE_MAPS_KEY, gmapsLink, loadGoogleMaps } from "@/lib/google-maps";
import { loadLeaflet } from "@/lib/leaflet-loader";

export const RADIUS_MIN = 5;
export const RADIUS_MAX = 500;
const QUICK_RADII = [5, 10, 25, 50, 100, 250, 500];

type MapPlace = NationalPOI & { distanceKm?: number; isLive?: boolean };

interface GoogleRadiusMapProps {
  center: { lat: number; lng: number };
  centerLabel: string;
  radiusKm: number;
  onRadiusChange: (km: number) => void;
  places: MapPlace[];
  status?: "loading" | "ready" | "error";
  selectedDayPlanIds: string[];
  onToggleDayPlan: (id: string) => void;
}

const BRAND = "#008cff";
const MAP_HEIGHT = 460;
const MAX_PINS = 250;

// Slider is logarithmic so 5–15 km gets as much room as 100–500 km
const SLIDER_STEPS = 1000;
function posToKm(pos: number) {
  const km = RADIUS_MIN * Math.pow(RADIUS_MAX / RADIUS_MIN, pos / SLIDER_STEPS);
  if (km < 20) return Math.round(km);
  if (km < 100) return Math.round(km / 5) * 5;
  return Math.round(km / 10) * 10;
}
function kmToPos(km: number) {
  return Math.round((Math.log(km / RADIUS_MIN) / Math.log(RADIUS_MAX / RADIUS_MIN)) * SLIDER_STEPS);
}

/** Smoothly animates a number towards its target (easeOutCubic). */
function useTween(target: number, ms = 450) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const valueRef = useRef(target);
  useEffect(() => {
    fromRef.current = valueRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = fromRef.current + (target - fromRef.current) * eased;
      valueRef.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export function GoogleRadiusMap({
  center,
  centerLabel,
  radiusKm,
  onRadiusChange,
  places,
  status = "ready",
  selectedDayPlanIds,
  onToggleDayPlan,
}: GoogleRadiusMapProps) {
  const [mode, setMode] = useState<"google" | "leaflet" | "embed">(GOOGLE_MAPS_KEY ? "google" : "leaflet");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [sliderPos, setSliderPos] = useState(() => kmToPos(radiusKm));

  useEffect(() => setSliderPos(kmToPos(radiusKm)), [radiusKm]);

  const animatedKm = useTween(radiusKm);

  // Places inside the circle, nearest first, numbered to match the pins
  const inside = useMemo(
    () =>
      places
        .filter((p) => (p.distanceKm ?? Infinity) <= radiusKm)
        .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0)),
    [places, radiusKm]
  );
  const pins = useMemo(() => inside.slice(0, MAX_PINS), [inside]);
  const shownCount = Math.round(useTween(inside.length, 500));

  const fillPct = `${(sliderPos / SLIDER_STEPS) * 100}%`;

  return (
    <div className="bv-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-1 p-5 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-base font-black text-ink">Explore around {centerLabel}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {status === "loading" ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                Finding places within {radiusKm} km…
              </span>
            ) : (
              <>
                <b className="text-ink tabular-nums">{shownCount}</b> place{inside.length === 1 ? "" : "s"} within {radiusKm} km
              </>
            )}
          </p>
        </div>
        <p className="text-3xl font-black tabular-nums text-brand-600">
          {animatedKm < 20 ? animatedKm.toFixed(0) : Math.round(animatedKm)}
          <span className="ml-1 text-base text-slate-400">km</span>
        </p>
      </div>

      {/* Radius control */}
      <div className="px-5 pb-4">
        <input
          type="range"
          min={0}
          max={SLIDER_STEPS}
          value={sliderPos}
          aria-label="Search radius in kilometres"
          aria-valuetext={`${posToKm(sliderPos)} km`}
          onChange={(e) => setSliderPos(Number(e.target.value))}
          onPointerUp={() => onRadiusChange(posToKm(sliderPos))}
          onKeyUp={() => onRadiusChange(posToKm(sliderPos))}
          onBlur={() => onRadiusChange(posToKm(sliderPos))}
          className="bv-range w-full"
          style={{ ["--fill" as string]: fillPct }}
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_RADII.map((km) => (
            <button
              key={km}
              type="button"
              onClick={() => onRadiusChange(km)}
              aria-pressed={radiusKm === km}
              className={`rounded-full border px-3 py-1 text-xs font-black transition active:scale-95 ${
                radiusKm === km
                  ? "border-brand-500 bg-brand-500 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-600"
              }`}
            >
              {km} km
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 border-t border-slate-200 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="relative isolate z-0 overflow-hidden border-b border-slate-200 lg:border-b-0 lg:border-r" style={{ height: MAP_HEIGHT }}>
          {mode === "google" && (
            <GoogleMap
              center={center}
              radiusKm={radiusKm}
              animatedKm={animatedKm}
              places={pins}
              activeId={activeId}
              onSelect={setActiveId}
              onFail={() => setMode("leaflet")}
              satellite={satellite}
            />
          )}
          {mode === "leaflet" && (
            <LeafletMap
              center={center}
              radiusKm={radiusKm}
              animatedKm={animatedKm}
              places={pins}
              activeId={activeId}
              onSelect={setActiveId}
              onFail={() => setMode("embed")}
              satellite={satellite}
            />
          )}
          {mode === "embed" && (
            <EmbedMap center={center} radiusKm={radiusKm} places={pins} activeId={activeId} onSelect={setActiveId} satellite={satellite} />
          )}
          <div className="absolute right-3 top-3 z-[1000] flex rounded-full border border-slate-200 bg-white/95 p-0.5 text-[11px] font-bold shadow-card backdrop-blur">
            {([
              { sat: false, label: "Map", Icon: MapIcon },
              { sat: true, label: "Satellite", Icon: Satellite },
            ] as const).map(({ sat, label, Icon }) => (
              <button
                key={label}
                type="button"
                aria-pressed={satellite === sat}
                onClick={() => setSatellite(sat)}
                className={`flex items-center gap-1 rounded-full px-3 py-1.5 transition ${
                  satellite === sat ? "bg-brand-500 text-white" : "text-slate-600 hover:text-brand-600"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
          {status === "loading" && (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] h-1 overflow-hidden bg-brand-100">
              <div className="h-full w-1/3 animate-[bv-row-in_900ms_ease-in-out_infinite_alternate] bg-brand-500" />
            </div>
          )}
        </div>

        <PlaceList
          places={inside}
          status={status}
          activeId={activeId}
          onSelect={setActiveId}
          center={center}
          selectedDayPlanIds={selectedDayPlanIds}
          onToggleDayPlan={onToggleDayPlan}
        />
      </div>

      {mode !== "google" && (
        <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-[11px] text-slate-500">
          <KeyRound className="mt-px h-3.5 w-3.5 shrink-0" />
          {process.env.NODE_ENV === "development" ? (
            <span>
              Developer note: add <code className="font-bold">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to{" "}
              <code className="font-bold">.env.local</code> to switch to Google Maps.
            </span>
          ) : (
            <span>Tap the arrow next to any place to get directions in Google Maps.</span>
          )}
        </p>
      )}
    </div>
  );
}

// ======================= Interactive Google Maps JS =======================
function GoogleMap({
  center,
  radiusKm,
  animatedKm,
  places,
  activeId,
  onSelect,
  onFail,
  satellite,
}: {
  center: { lat: number; lng: number };
  radiusKm: number;
  animatedKm: number;
  places: MapPlace[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onFail: () => void;
  satellite: boolean;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const g = useRef<any>(null);
  const map = useRef<any>(null);
  const circle = useRef<any>(null);
  const centerPin = useRef<any>(null);
  const markers = useRef<Map<string, any>>(new Map());
  const info = useRef<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then((google) => {
        if (cancelled || !divRef.current) return;
        g.current = google;
        map.current = new google.maps.Map(divRef.current, {
          center,
          zoom: 12,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          mapTypeId: satellite ? "hybrid" : "roadmap",
          fullscreenControl: true,
          fullscreenControlOptions: { position: google.maps.ControlPosition.LEFT_BOTTOM },
          clickableIcons: true,
          gestureHandling: "greedy",
        });
        circle.current = new google.maps.Circle({
          map: map.current,
          center,
          radius: radiusKm * 1000,
          strokeColor: BRAND,
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: BRAND,
          fillOpacity: 0.08,
          clickable: false,
        });
        centerPin.current = new google.maps.Marker({
          map: map.current,
          position: center,
          zIndex: 1000,
          title: "Your destination",
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: "#051b33", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 },
        });
        info.current = new google.maps.InfoWindow();
        info.current.addListener("closeclick", () => onSelect(null));
        setReady(true);
      })
      .catch(() => !cancelled && onFail());
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // animated circle growth
  useEffect(() => {
    if (ready) circle.current.setRadius(animatedKm * 1000);
  }, [ready, animatedKm]);

  useEffect(() => {
    if (ready) map.current.setMapTypeId(satellite ? "hybrid" : "roadmap");
  }, [ready, satellite]);

  // re-frame the view when the target radius or center changes
  useEffect(() => {
    if (!ready) return;
    circle.current.setCenter(center);
    centerPin.current.setPosition(center);
    const bounds = new g.current.maps.Circle({ center, radius: radiusKm * 1000 }).getBounds();
    map.current.fitBounds(bounds, 16);
  }, [ready, center.lat, center.lng, radiusKm]); // eslint-disable-line react-hooks/exhaustive-deps

  // numbered pins that drop in
  useEffect(() => {
    if (!ready) return;
    const google = g.current;
    const keep = new Set(places.map((p) => p.id));
    markers.current.forEach((m, id) => {
      if (!keep.has(id)) {
        m.setMap(null);
        markers.current.delete(id);
      }
    });
    let fresh = 0;
    places.forEach((p, i) => {
      const label = { text: String(i + 1), color: "#fff", fontSize: "11px", fontWeight: "700" };
      const existing = markers.current.get(p.id);
      if (existing) {
        existing.setLabel(label);
        return;
      }
      const m = new google.maps.Marker({
        position: { lat: p.coordinates.lat, lng: p.coordinates.lng },
        title: p.name,
        label,
        icon: { path: google.maps.SymbolPath.CIRCLE, scale: 12, fillColor: BRAND, fillOpacity: 1, strokeColor: "#fff", strokeWeight: 2 },
      });
      m.addListener("click", () => onSelect(p.id));
      markers.current.set(p.id, m);
      const delay = Math.min(fresh++, 40) * 25;
      setTimeout(() => {
        if (!markers.current.has(p.id)) return;
        m.setAnimation(google.maps.Animation.DROP);
        m.setMap(map.current);
      }, delay);
    });
  }, [ready, places]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    const google = g.current;
    markers.current.forEach((m, id) => {
      const on = id === activeId;
      m.setIcon({
        path: google.maps.SymbolPath.CIRCLE,
        scale: on ? 15 : 12,
        fillColor: on ? "#ff6d38" : BRAND,
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 2,
      });
      m.setZIndex(on ? 999 : undefined);
    });
    const place = places.find((p) => p.id === activeId);
    const marker = activeId ? markers.current.get(activeId) : null;
    if (!place || !marker) {
      info.current.close();
      return;
    }
    info.current.setContent(infoContent(place));
    info.current.open({ map: map.current, anchor: marker });
    map.current.panTo(marker.getPosition());
  }, [ready, activeId, places]);

  return <div ref={divRef} className="h-full w-full bg-slate-100" />;
}

// ======================= Interactive Leaflet (OpenStreetMap) =======================
function LeafletMap({
  center,
  radiusKm,
  animatedKm,
  places,
  activeId,
  onSelect,
  onFail,
  satellite,
}: {
  center: { lat: number; lng: number };
  radiusKm: number;
  animatedKm: number;
  places: MapPlace[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onFail: () => void;
  satellite: boolean;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const Lref = useRef<any>(null);
  const map = useRef<any>(null);
  const circle = useRef<any>(null);
  const centerPin = useRef<any>(null);
  const markers = useRef<Map<string, any>>(new Map());
  const streetLayer = useRef<any>(null);
  const satLayer = useRef<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !divRef.current) return;
        Lref.current = L;
        const m = L.map(divRef.current, { zoomControl: true, scrollWheelZoom: false, worldCopyJump: true }).setView(
          [center.lat, center.lng],
          11
        );
        streetLayer.current = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        });
        // Satellite = Esri World Imagery + a place-name overlay (no API key needed)
        satLayer.current = L.layerGroup([
          L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
            maxZoom: 19,
            maxNativeZoom: 18,
            attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics",
          }),
          L.tileLayer(
            "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            { maxZoom: 19, maxNativeZoom: 18 }
          ),
        ]);
        (satellite ? satLayer.current : streetLayer.current).addTo(m);
        // wheel-zoom only after the user clicks into the map, so the page still scrolls
        m.on("click", () => m.scrollWheelZoom.enable());
        m.on("mouseout", () => m.scrollWheelZoom.disable());
        circle.current = L.circle([center.lat, center.lng], {
          radius: radiusKm * 1000,
          color: BRAND,
          weight: 2,
          fillColor: BRAND,
          fillOpacity: 0.08,
          interactive: false,
        }).addTo(m);
        centerPin.current = L.marker([center.lat, center.lng], {
          icon: L.divIcon({ className: "bv-pin-wrap", html: '<div class="bv-center"></div>', iconSize: [16, 16] }),
          zIndexOffset: 1000,
          title: "Your destination",
        }).addTo(m);
        map.current = m;
        setReady(true);
        setTimeout(() => m.invalidateSize(), 50);
      })
      .catch(() => !cancelled && onFail());
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) circle.current.setRadius(animatedKm * 1000);
  }, [ready, animatedKm]);

  useEffect(() => {
    if (!ready || !map.current) return;
    const on = satellite ? satLayer.current : streetLayer.current;
    const off = satellite ? streetLayer.current : satLayer.current;
    if (map.current.hasLayer(off)) map.current.removeLayer(off);
    if (!map.current.hasLayer(on)) on.addTo(map.current);
  }, [ready, satellite]);

  useEffect(() => {
    if (!ready) return;
    const L = Lref.current;
    circle.current.setLatLng([center.lat, center.lng]);
    centerPin.current.setLatLng([center.lat, center.lng]);
    const target = L.latLng(center.lat, center.lng).toBounds(radiusKm * 2000);
    map.current.flyToBounds(target, { padding: [16, 16], duration: 0.8 });
  }, [ready, center.lat, center.lng, radiusKm]);

  useEffect(() => {
    if (!ready) return;
    const L = Lref.current;
    const keep = new Set(places.map((p) => p.id));
    markers.current.forEach((mk, id) => {
      if (!keep.has(id)) {
        mk.remove();
        markers.current.delete(id);
      }
    });
    let fresh = 0;
    places.forEach((p, i) => {
      const existing = markers.current.get(p.id);
      const html = (delay: number) =>
        `<div class="bv-pin${p.id === activeId ? " is-active" : ""}" style="animation-delay:${delay}ms">${i + 1}</div>`;
      if (existing) {
        const el = existing.getElement()?.firstChild as HTMLElement | null;
        if (el) el.textContent = String(i + 1);
        return;
      }
      const delay = Math.min(fresh++, 40) * 25;
      const mk = L.marker([p.coordinates.lat, p.coordinates.lng], {
        icon: L.divIcon({ className: "bv-pin-wrap", html: html(delay), iconSize: [24, 24] }),
        title: p.name,
        riseOnHover: true,
      })
        .addTo(map.current)
        .on("click", () => onSelect(p.id));
      mk.bindPopup(() => infoContent(p), { className: "bv-popup", closeButton: true, offset: [0, -8] });
      mk.on("popupclose", () => onSelect(null));
      markers.current.set(p.id, mk);
    });
  }, [ready, places]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    markers.current.forEach((mk, id) => {
      const el = mk.getElement()?.firstChild as HTMLElement | null;
      el?.classList.toggle("is-active", id === activeId);
      mk.setZIndexOffset(id === activeId ? 900 : 0);
    });
    const mk = activeId ? markers.current.get(activeId) : null;
    if (mk) {
      if (!mk.isPopupOpen()) mk.openPopup();
      map.current.panTo(mk.getLatLng(), { animate: true, duration: 0.5 });
    } else {
      map.current.closePopup();
    }
  }, [ready, activeId]);

  return <div ref={divRef} className="h-full w-full bg-slate-100" />;
}

function infoContent(p: MapPlace): HTMLElement {
  const root = document.createElement("div");
  root.style.cssText = "max-width:220px;font-family:inherit";
  if (p.imageUrl) {
    const img = document.createElement("img");
    img.src = p.imageUrl;
    img.alt = "";
    img.style.cssText = "width:100%;height:96px;object-fit:cover;border-radius:8px;margin-bottom:6px";
    root.appendChild(img);
  }
  const title = document.createElement("div");
  title.textContent = p.name;
  title.style.cssText = "font-weight:800;font-size:13px;color:#1a1a1a";
  const meta = document.createElement("div");
  meta.textContent = `${p.category} · ${(p.distanceKm ?? 0).toFixed(1)} km away`;
  meta.style.cssText = "font-size:11px;color:#64748b;margin-top:2px";
  const link = document.createElement("a");
  link.href = gmapsLink.directions(p.coordinates.lat, p.coordinates.lng);
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = "Directions in Google Maps →";
  link.style.cssText = "display:inline-block;margin-top:6px;font-size:12px;font-weight:700;color:#0074e0";
  root.append(title, meta, link);
  return root;
}

// ======================= Keyless Google Maps embed (last resort) =======================
const TILE = 256;
function worldPx(lat: number, lng: number, z: number) {
  const sin = Math.sin((lat * Math.PI) / 180);
  const scale = TILE * 2 ** z;
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}
function metersPerPx(lat: number, z: number) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
}

function EmbedMap({
  center,
  radiusKm,
  places,
  activeId,
  onSelect,
  satellite,
}: {
  center: { lat: number; lng: number };
  radiusKm: number;
  places: MapPlace[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  satellite: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: MAP_HEIGHT });

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pick the integer zoom where the circle fills ~80% of the shorter side
  const minSide = Math.max(200, Math.min(size.w, size.h));
  const zoom = Math.max(
    3,
    Math.min(18, Math.floor(Math.log2((156543.03392 * Math.cos((center.lat * Math.PI) / 180)) / ((radiusKm * 2000) / (minSide * 0.8)))))
  );
  const rPx = (radiusKm * 1000) / metersPerPx(center.lat, zoom);
  const c = worldPx(center.lat, center.lng, zoom);

  const src = `https://maps.google.com/maps?q=${center.lat},${center.lng}&z=${zoom}&hl=en${satellite ? "&t=k" : ""}&output=embed`;

  return (
    <div ref={boxRef} className="relative h-full w-full overflow-hidden bg-slate-100">
      {/* The embed is locked so the overlay stays perfectly aligned */}
      <iframe
        key={src}
        title="Google Map"
        src={src}
        className="pointer-events-none absolute inset-0 h-full w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <circle cx={size.w / 2} cy={size.h / 2} r={rPx} fill={BRAND} fillOpacity={0.08} stroke={BRAND} strokeWidth={2} />
        <circle cx={size.w / 2} cy={size.h / 2} r={7} fill="#051b33" stroke="#fff" strokeWidth={3} />
      </svg>
      {places.map((p, i) => {
        const pt = worldPx(p.coordinates.lat, p.coordinates.lng, zoom);
        const x = size.w / 2 + (pt.x - c.x);
        const y = size.h / 2 + (pt.y - c.y);
        const on = p.id === activeId;
        return (
          <button
            key={p.id}
            type="button"
            title={p.name}
            onClick={() => onSelect(on ? null : p.id)}
            style={{ left: x, top: y }}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white font-black text-white shadow-md transition ${
              on ? "z-20 h-8 w-8 bg-[#ff6d38] text-xs" : "z-10 h-6 w-6 bg-brand-500 text-[11px] hover:scale-110"
            }`}
          >
            {i + 1}
          </button>
        );
      })}
      <a
        href={gmapsLink.place("", center.lat, center.lng)}
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-3 left-3 z-30 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-card hover:text-brand-600"
      >
        Open in Google Maps <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}

// ======================= Synced list =======================
function PlaceList({
  places,
  status,
  activeId,
  onSelect,
  center,
  selectedDayPlanIds,
  onToggleDayPlan,
}: {
  places: MapPlace[];
  status: "loading" | "ready" | "error";
  activeId: string | null;
  onSelect: (id: string | null) => void;
  center: { lat: number; lng: number };
  selectedDayPlanIds: string[];
  onToggleDayPlan: (id: string) => void;
}) {
  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  useEffect(() => {
    if (activeId) itemRefs.current.get(activeId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId]);

  if (status === "loading" && places.length === 0) {
    return (
      <div className="space-y-2 p-4" style={{ maxHeight: MAP_HEIGHT }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }
  if (places.length === 0) {
    return (
      <div className="flex items-center justify-center p-6 text-center text-sm text-slate-500" style={{ minHeight: 160 }}>
        {status === "error"
          ? "Couldn't load places right now. Check your internet connection."
          : "Nothing notable inside this circle yet — drag the slider to widen it."}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-y-auto" style={{ maxHeight: MAP_HEIGHT }}>
      {places.map((p, i) => {
        const on = p.id === activeId;
        const added = selectedDayPlanIds.includes(p.id);
        return (
          <li
            key={p.id}
            ref={(el) => {
              if (el) itemRefs.current.set(p.id, el);
              else itemRefs.current.delete(p.id);
            }}
            className={`bv-row-in flex items-start gap-3 px-4 py-3 transition ${on ? "bg-brand-50" : "hover:bg-slate-50"}`}
            style={{ animationDelay: `${Math.min(i, 15) * 30}ms` }}
          >
            <button
              type="button"
              onClick={() => onSelect(on ? null : p.id)}
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white ${
                  on ? "bg-[#ff6d38]" : "bg-brand-500"
                }`}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-black text-ink">{p.name}</span>
                <span className="block truncate text-xs text-slate-500">
                  {p.category} · {(p.distanceKm ?? 0).toFixed(1)} km
                </span>
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <a
                href={gmapsLink.directions(p.coordinates.lat, p.coordinates.lng, center.lat, center.lng)}
                target="_blank"
                rel="noreferrer"
                title="Directions in Google Maps"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-brand-600"
              >
                <Navigation className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => onToggleDayPlan(p.id)}
                title={added ? "Remove from day plan" : "Add to day plan"}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                  added ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500 hover:border-brand-300 hover:text-brand-600"
                }`}
              >
                {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

