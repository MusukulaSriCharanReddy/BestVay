// components/leg3-discovery/GearRentalLocator.tsx
// Gear & equipment at the destination: what to carry for the terrain, real shops we found,
// and one-tap Google Maps searches that always work (ski gear, trekking boots, camping kit…).
"use client";

import React from "react";
import { Mountain, Snowflake, Waves, Footprints, Phone, Clock, MapPin, Search, Check } from "lucide-react";
import type { NationalGearShop } from "@/lib/data/national-pois";

export type Terrain = "snow" | "mountain" | "beach" | "plain";

const KIT: Record<Terrain, { title: string; note: string; items: string[]; searches: string[] }> = {
  snow: {
    title: "Snow & skiing gear",
    note: "Rent heavy snow gear on arrival instead of carrying it.",
    items: ["Snow boots", "Ski / snowboard set", "Waterproof jacket & pants", "Insulated gloves", "Goggles", "Thermal layers"],
    searches: ["ski equipment rental", "snow boots rental", "winter clothes rental", "trekking gear shop"],
  },
  mountain: {
    title: "Trekking & climbing gear",
    note: "Boots with grip and a warm layer make the biggest difference on trails.",
    items: ["Trekking boots", "Trekking poles", "Rain jacket", "Warm fleece", "Headlamp", "Daypack"],
    searches: ["trekking gear rental", "trekking shoes rental", "camping gear rental", "outdoor sports shop"],
  },
  beach: {
    title: "Beach & water gear",
    note: "Most beach shacks rent snorkels and boards by the hour.",
    items: ["Sunscreen", "Swimwear", "Snorkel set", "Water shoes", "Cap & sunglasses", "Dry bag"],
    searches: ["snorkeling gear rental", "water sports", "surf board rental", "sports shop"],
  },
  plain: {
    title: "Day-out essentials",
    note: "Comfortable shoes and water matter more than anything else on city days.",
    items: ["Walking shoes", "Water bottle", "Cap", "Power bank", "Light rain jacket", "ID & cash"],
    searches: ["sports shop", "outdoor gear store", "luggage storage", "pharmacy"],
  },
};

const ICON: Record<Terrain, React.ReactNode> = {
  snow: <Snowflake className="h-5 w-5" />,
  mountain: <Mountain className="h-5 w-5" />,
  beach: <Waves className="h-5 w-5" />,
  plain: <Footprints className="h-5 w-5" />,
};

interface GearRentalLocatorProps {
  gearShops: NationalGearShop[];
  cityName: string;
  terrain: Terrain;
  center: { lat: number; lng: number };
  loading?: boolean;
}

export function GearRentalLocator({ gearShops, cityName, terrain, center, loading }: GearRentalLocatorProps) {
  const kit = KIT[terrain];
  const mapsSearch = (q: string) =>
    `https://www.google.com/maps/search/${encodeURIComponent(`${q} near ${cityName}`)}/@${center.lat},${center.lng},13z`;
  const shops = [...gearShops].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 5);

  return (
    <div className="bv-card flex flex-col overflow-hidden">
      <div className="flex items-start gap-3 border-b border-slate-100 p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">{ICON[terrain]}</span>
        <div>
          <h3 className="text-base font-black text-ink">{kit.title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{kit.note}</p>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {/* What to carry / rent */}
        <div>
          <p className="bv-label mb-2">Carry or rent</p>
          <div className="flex flex-wrap gap-1.5">
            {kit.items.map((it) => (
              <span key={it} className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                <Check className="h-3 w-3 text-emerald-600" /> {it}
              </span>
            ))}
          </div>
        </div>

        {/* Real shops */}
        <div>
          <p className="bv-label mb-2">Shops near {cityName}</p>
          {loading && !shops.length ? (
            <div className="space-y-2">
              {[0, 1].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : shops.length ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {shops.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-ink">{s.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {s.serviceType === "RENTAL AVAILABLE" ? "Rents gear · " : ""}
                      {s.inventory.slice(0, 3).join(", ")}
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {s.distanceKm.toFixed(1)} km
                      </span>
                      {s.operatingHours && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {s.operatingHours}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {s.phone && (
                      <a href={`tel:${s.phone}`} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600" aria-label={`Call ${s.name}`}>
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                    <a
                      href={`https://www.google.com/maps/search/${encodeURIComponent(`${s.name} ${cityName}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      aria-label={`${s.name} on map`}
                    >
                      <MapPin className="h-4 w-4" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
              No gear shops are listed in open map data here yet — the searches below look them up live on Google Maps.
            </p>
          )}
        </div>

        {/* Always-working live searches */}
        <div>
          <p className="bv-label mb-2">Find on Google Maps</p>
          <div className="grid grid-cols-2 gap-2">
            {kit.searches.map((q) => (
              <a
                key={q}
                href={mapsSearch(q)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:text-brand-600"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate first-letter:uppercase">{q}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
