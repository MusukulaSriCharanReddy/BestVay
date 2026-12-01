// components/leg3-discovery/VehicleRentalLocator.tsx
// Getting around at the destination: real rental shops we found, plus live Google Maps searches
// and the big rental apps — so there is always a way to book a bike, scooter or car.
"use client";

import React from "react";
import { Bike, Car, MapPin, Search, ExternalLink, IdCard } from "lucide-react";
import type { NationalVehicleRental } from "@/lib/data/national-pois";

interface VehicleRentalLocatorProps {
  rentals: NationalVehicleRental[];
  cityName: string;
  center: { lat: number; lng: number };
  stationName: string;
  loading?: boolean;
}

const SEARCHES = [
  { q: "bike rental", label: "Bike rental", icon: <Bike className="h-3.5 w-3.5" /> },
  { q: "scooty rental", label: "Scooter rental", icon: <Bike className="h-3.5 w-3.5" /> },
  { q: "self drive car rental", label: "Self-drive car", icon: <Car className="h-3.5 w-3.5" /> },
  { q: "taxi service", label: "Taxi / cab", icon: <Car className="h-3.5 w-3.5" /> },
];

const APPS = [
  { name: "Royal Brothers", url: "https://www.royalbrothers.com/", what: "Bikes & scooters" },
  { name: "Zoomcar", url: "https://www.zoomcar.com/", what: "Self-drive cars" },
];

export function VehicleRentalLocator({ rentals, cityName, center, stationName, loading }: VehicleRentalLocatorProps) {
  const mapsSearch = (q: string) =>
    `https://www.google.com/maps/search/${encodeURIComponent(`${q} near ${stationName}`)}/@${center.lat},${center.lng},13z`;
  const list = [...rentals].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 5);

  return (
    <div className="bv-card flex flex-col overflow-hidden">
      <div className="flex items-start gap-3 border-b border-slate-100 p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Bike className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-black text-ink">Rent a bike, scooter or car</h3>
          <p className="mt-0.5 text-xs text-slate-500">Explore {cityName} at your own pace.</p>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <p className="bv-label mb-2">Rental shops near {cityName}</p>
          {loading && !list.length ? (
            <div className="space-y-2">
              {[0, 1].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : list.length ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {list.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-ink">{r.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {r.vehicles.slice(0, 3).join(", ")}
                      {r.rate24h ? ` · ${r.rate24h}/day` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {r.distanceKm.toFixed(1)} km{r.hubLocation ? ` · ${r.hubLocation}` : ""}
                      {r.deposit && r.deposit !== "Ask at counter" ? ` · deposit ${r.deposit}` : ""}
                    </p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/${encodeURIComponent(`${r.name} ${cityName}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                    aria-label={`${r.name} on map`}
                  >
                    <MapPin className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
              No rental shops are listed in open map data here yet — use the live searches or apps below.
            </p>
          )}
        </div>

        <div>
          <p className="bv-label mb-2">Find on Google Maps</p>
          <div className="grid grid-cols-2 gap-2">
            {SEARCHES.map((s) => (
              <a
                key={s.q}
                href={mapsSearch(s.q)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:text-brand-600"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {s.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="bv-label mb-2">Book on an app</p>
          <div className="grid grid-cols-2 gap-2">
            {APPS.map((a) => (
              <a
                key={a.name}
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-slate-200 px-3 py-2 transition hover:border-brand-300"
              >
                <span className="flex items-center gap-1 text-xs font-black text-ink">
                  {a.name} <ExternalLink className="h-3 w-3 text-slate-400" />
                </span>
                <span className="text-[11px] text-slate-500">{a.what}</span>
              </a>
            ))}
          </div>
        </div>

        <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
          <IdCard className="mt-px h-3.5 w-3.5 shrink-0" />
          Carry your driving licence and an ID — most rentals also take a refundable deposit.
        </p>
      </div>
    </div>
  );
}
