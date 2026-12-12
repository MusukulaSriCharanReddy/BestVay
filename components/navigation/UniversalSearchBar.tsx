// components/navigation/UniversalSearchBar.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRightLeft,
  ChevronDown,
  LocateFixed,
  MapPin,
  Search,
  Mountain,
  Train,
  Plane,
} from "lucide-react";
import type { ResolvedHub } from "@/lib/geocoding";
import { addDays, fromISODate, isValidISODate, todayISO } from "@/lib/universal/dates";

export interface PresetCorridor {
  label: string;
  origin: string;
  destination: string;
  badge?: string;
}

// Just quick-start examples — any two places in India work.
export const POPULAR_CORRIDORS: PresetCorridor[] = [
  { label: "Ghatkesar → New Delhi", origin: "Ghatkesar, Telangana", destination: "Connaught Place, New Delhi" },
  { label: "Hampi → Puri", origin: "Hampi, Karnataka", destination: "Puri, Odisha" },
  { label: "Gokarna → Rishikesh", origin: "Gokarna, Karnataka", destination: "Rishikesh, Uttarakhand" },
  { label: "Kochi → Varanasi", origin: "Fort Kochi, Kerala", destination: "Varanasi, Uttar Pradesh" },
  { label: "Pune → Udaipur", origin: "Kothrud, Pune", destination: "Udaipur, Rajasthan" },
];

export interface PickedPlace {
  name: string;
  lat: number;
  lng: number;
}

interface Suggestion extends PickedPlace {
  state?: string;
  code?: string;
  kind?: "station" | "place";
}

// The traveller's approximate position, used only to rank nearby stations first.
// We read it silently when location permission was already granted; otherwise only after
// they tap "Use my current location".
let knownNear: { lat: number; lng: number } | null = null;
let nearChecked = false;
function primeNear() {
  if (nearChecked || typeof navigator === "undefined" || !navigator.geolocation) return;
  nearChecked = true;
  try {
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((st) => {
        if (st.state === "granted") {
          navigator.geolocation.getCurrentPosition(
            (pos) => (knownNear = { lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => {},
            { maximumAge: 10 * 60 * 1000, timeout: 8000 }
          );
        }
      })
      .catch(() => {});
  } catch {
    /* ignore */
  }
}

interface UniversalSearchBarProps {
  originQuery: string;
  destQuery: string;
  onOriginChange: (val: string) => void;
  onDestChange: (val: string) => void;
  /** Called when the user picks an exact place from the suggestions list */
  onPickOrigin?: (place: PickedPlace | null) => void;
  onPickDest?: (place: PickedPlace | null) => void;
  onResolve: (overrideOrigin?: string, overrideDest?: string) => void;
  isResolving?: boolean;
  error?: { message: string; field?: "origin" | "destination" } | null;
  originHub?: ResolvedHub | null;
  originAirHub?: ResolvedHub | null;
  destHub?: ResolvedHub | null;
  destAirHub?: ResolvedHub | null;
  isMountainous?: boolean;
  /** "YYYY-MM-DD" */
  travelDate: string;
  onTravelDateChange: (iso: string) => void;
}

function DateField({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const valid = isValidISODate(value);
  const d = valid ? fromISODate(value) : null;
  const isToday = value === todayISO();
  const isTomorrow = value === addDays(todayISO(), 1);
  const open = () => {
    const el = ref.current as (HTMLInputElement & { showPicker?: () => void }) | null;
    if (!el) return;
    try {
      el.showPicker ? el.showPicker() : el.focus();
    } catch {
      el.focus();
    }
  };
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open())}
      className="relative block cursor-pointer rounded-xl px-5 py-4 transition hover:bg-brand-50/60 focus-within:bg-brand-50/60"
    >
      <span className="bv-label inline-flex items-center gap-1">
        Travel date <ChevronDown className="h-3 w-3 text-brand-500" />
      </span>
      <p className="mt-1 text-2xl font-black text-ink sm:text-[28px]">
        {d ? (
          <>
            {d.getDate()}{" "}
            <span className="text-lg font-bold">
              {d.toLocaleDateString("en-IN", { month: "short" })}&apos;{String(d.getFullYear()).slice(2)}
            </span>
          </>
        ) : (
          "Pick a date"
        )}
      </p>
      <p className="mt-1 min-h-[18px] text-xs text-slate-500">
        {d ? (isToday ? "Today · " : isTomorrow ? "Tomorrow · " : "") + d.toLocaleDateString("en-IN", { weekday: "long" }) : ""}
      </p>
      {/* Native picker: accessible, mobile-friendly; visually hidden behind the cell */}
      <input
        ref={ref}
        type="date"
        aria-label="Travel date"
        value={valid ? value : ""}
        min={todayISO()}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="pointer-events-none absolute bottom-0 left-5 h-0 w-0 opacity-0"
        tabIndex={-1}
      />
    </div>
  );
}

function PlaceField({
  kind,
  value,
  onChange,
  onPick,
  onEnter,
  hub,
  airHub,
  hasError,
}: {
  kind: "from" | "to";
  value: string;
  onChange: (v: string) => void;
  onPick?: (p: PickedPlace | null) => void;
  onEnter: () => void;
  hub?: ResolvedHub | null;
  airHub?: ResolvedHub | null;
  hasError?: boolean;
}) {
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqId = useRef(0);

  const lookup = (q: string) => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setItems([]);
      return;
    }
    timer.current = setTimeout(async () => {
      const id = ++reqId.current;
      try {
        const near = knownNear ? `&near=${knownNear.lat.toFixed(3)},${knownNear.lng.toFixed(3)}` : "";
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}${near}`);
        const data = await res.json();
        if (id === reqId.current) {
          setItems(data.suggestions || []);
          setHighlight(-1);
        }
      } catch {
        /* suggestions are optional */
      }
    }, 300);
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const [locating, setLocating] = useState(false);
  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        knownNear = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLocating(false);
        pick({ name: "My current location", lat: pos.coords.latitude, lng: pos.coords.longitude, kind: "place" });
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    );
  };

  const pick = (sug: Suggestion) => {
    onChange(sug.name);
    onPick?.({ name: sug.name, lat: sug.lat, lng: sug.lng });
    setOpen(false);
    setItems([]);
  };

  return (
    <div className="relative">
      <label className={`group block cursor-text rounded-xl px-5 py-4 transition hover:bg-brand-50/60 focus-within:bg-brand-50/60 ${hasError ? "bg-red-50/60" : ""}`}>
        <span className="bv-label">{kind === "from" ? "From" : "To"}</span>
        <input
          type="text"
          value={value}
          autoComplete="off"
          role="combobox"
          aria-expanded={open && items.length > 0}
          onChange={(e) => {
            onChange(e.target.value);
            onPick?.(null);
            setOpen(true);
            lookup(e.target.value);
          }}
          onFocus={() => {
            primeNear();
            setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter") {
              if (open && highlight >= 0 && items[highlight]) {
                e.preventDefault();
                pick(items[highlight]);
              } else {
                setOpen(false);
                onEnter();
              }
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder={kind === "from" ? "Town or station" : "Where to?"}
          className="mt-1 block w-full truncate bg-transparent text-2xl font-black text-ink placeholder:text-slate-300 focus:outline-none sm:text-[28px]"
        />
        <span className="mt-1 flex min-h-[18px] flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
          {hub ? (
            <span className="inline-flex items-center gap-1">
              <Train className="h-3 w-3 text-slate-400" />
              <span className="font-bold text-slate-700">{hub.code}</span>
              <span className="truncate">{hub.name}</span>
              <span className="text-slate-400">· {Math.round(hub.distanceKm)} km</span>
            </span>
          ) : (
            <span className="text-slate-400">We&apos;ll find the best station for you</span>
          )}
          {airHub && (
            <span className="inline-flex items-center gap-1">
              <Plane className="h-3 w-3 text-slate-400" />
              <span className="font-bold text-slate-700">{airHub.code}</span>
              <span className="text-slate-400">· {Math.round(airHub.distanceKm)} km</span>
            </span>
          )}
        </span>
      </label>

      {open && (items.length > 0 || (kind === "from" && value.trim().length < 2)) && (
        <ul className="absolute left-2 right-2 top-full z-40 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-float">
          {kind === "from" && value.trim().length < 2 && (
            <li>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={useMyLocation}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-bold text-brand-600 hover:bg-brand-50"
              >
                <LocateFixed className="h-4 w-4" />
                {locating ? "Finding you…" : "Use my current location"}
              </button>
            </li>
          )}
          {items.map((sug, i) => (
            <li key={`${sug.name}-${sug.lat}-${sug.lng}`}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(sug)}
                className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm ${
                  i === highlight ? "bg-brand-50" : "hover:bg-slate-50"
                }`}
              >
                {sug.kind === "station" ? (
                  <Train className="h-4 w-4 shrink-0 text-brand-500" />
                ) : (
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-ink">
                    {sug.name}
                    {sug.kind === "station" && <span className="font-normal text-slate-500"> station</span>}
                  </span>
                  {sug.state && <span className="block truncate text-xs text-slate-500">{sug.state}</span>}
                </span>
                {sug.code && (
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-black text-slate-600">
                    {sug.code}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function UniversalSearchBar({
  originQuery,
  destQuery,
  onOriginChange,
  onDestChange,
  onPickOrigin,
  onPickDest,
  onResolve,
  isResolving = false,
  error,
  originHub,
  originAirHub,
  destHub,
  destAirHub,
  isMountainous = false,
  travelDate,
  onTravelDateChange,
}: UniversalSearchBarProps) {
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const handleSwap = () => {
    const temp = originQuery;
    onOriginChange(destQuery);
    onDestChange(temp);
    onPickOrigin?.(null);
    onPickDest?.(null);
  };

  const applyCorridor = (corridor: PresetCorridor) => {
    setActivePreset(corridor.label);
    onOriginChange(corridor.origin);
    onDestChange(corridor.destination);
    onPickOrigin?.(null);
    onPickDest?.(null);
    onResolve(corridor.origin, corridor.destination);
  };

  return (
    <div className="relative">
      <div className="rounded-2xl bg-white px-3 pb-12 pt-3 shadow-float sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-3">
          <div className="flex items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-2 font-bold text-ink">
              <span className="flex size-4 items-center justify-center rounded-full border-[5px] border-brand-500" />
              Door-to-door trip
            </span>
            <span className="hidden text-slate-400 sm:inline">Anywhere in India · cab → train → explore</span>
          </div>
          {isMountainous && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
              <Mountain className="h-3.5 w-3.5" />
              Hill route · extra travel time added
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 rounded-xl border border-slate-200 lg:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)]">
          <div className="relative grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0">
            <PlaceField
              kind="from"
              value={originQuery}
              onChange={(v) => {
                setActivePreset(null);
                onOriginChange(v);
              }}
              onPick={onPickOrigin}
              onEnter={() => onResolve()}
              hub={originHub}
              airHub={originAirHub}
              hasError={error?.field === "origin"}
            />
            <PlaceField
              kind="to"
              value={destQuery}
              onChange={(v) => {
                setActivePreset(null);
                onDestChange(v);
              }}
              onPick={onPickDest}
              onEnter={() => onResolve()}
              hub={destHub}
              airHub={destAirHub}
              hasError={error?.field === "destination"}
            />

            <button
              type="button"
              onClick={handleSwap}
              title="Swap From and To"
              aria-label="Swap From and To"
              className="absolute right-5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-brand-500 shadow-card transition hover:border-brand-300 active:scale-95 md:left-1/2 md:right-auto md:-translate-x-1/2"
            >
              <ArrowRightLeft className="h-4 w-4 rotate-90 md:rotate-0" />
            </button>
          </div>
          <div className="border-t border-slate-200 lg:border-l lg:border-t-0">
            <DateField value={travelDate} onChange={onTravelDateChange} />
          </div>
        </div>

        {error && (
          <p role="alert" className="mx-2 mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
            {error.message}
          </p>
        )}

        <div className="bv-noscroll -mx-2 flex items-center gap-2 overflow-x-auto px-4 pt-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-2">
          <span className="shrink-0 text-xs font-bold text-slate-500">Try:</span>
          {POPULAR_CORRIDORS.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => applyCorridor(c)}
              title={c.badge}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold transition ${
                activePreset === c.label
                  ? "border-brand-500 bg-brand-50 text-brand-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-600"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 -bottom-6 flex justify-center">
        <button
          type="button"
          onClick={() => onResolve()}
          disabled={isResolving}
          className="bv-cta flex items-center gap-2 px-14 py-3.5 text-lg"
        >
          {isResolving ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Searching
            </>
          ) : (
            <>
              <Search className="h-5 w-5" />
              Search
            </>
          )}
        </button>
      </div>
    </div>
  );
}
