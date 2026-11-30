// components/arrival/GearHubSection.tsx
"use client";

import React from "react";
import {
  Compass,
  Phone,
  Clock,
  MapPin,
  ExternalLink,
  ShieldCheck,
  CheckCircle,
  Tag,
  Mountain,
} from "lucide-react";
import { GearShop } from "@/lib/engine/discoveryTypes";

interface GearHubSectionProps {
  gearShops: GearShop[];
  radiusKm: number;
}

export function GearHubSection({ gearShops, radiusKm }: GearHubSectionProps) {
  if (gearShops.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-center text-xs text-slate-400">
        <Mountain className="mx-auto size-7 text-amber-400/60 mb-2" />
        <p className="font-semibold text-white">No Outdoor Gear Hubs within {radiusKm} km</p>
        <p className="mt-1">Try expanding the radius slider to 10–20 km to discover outfitters and rental hubs.</p>
      </div>
    );
  }

  return (
    <div
      id="outdoor-gear-hub-section"
      className="rounded-3xl border border-teal-500/25 bg-slate-900/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-teal-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-300 border border-teal-400/30">
              Activity & Outdoor Gear Hub (Rent & Buy)
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
              {gearShops.length} stores nearby
            </span>
          </div>
          <h3 className="mt-1 text-lg font-bold text-white">
            Trekking Base Outfitters & Rentals
          </h3>
          <p className="text-xs text-slate-400">
            Rent or purchase backpacks, trekking poles, thermal jackets & hiking boots before your expedition.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {gearShops.map((shop) => (
          <div
            key={shop.id}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-950/60 p-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    shop.serviceType === "RENTAL_AVAILABLE"
                      ? "bg-emerald-400/15 text-emerald-300 border border-emerald-400/30"
                      : "bg-sky-400/15 text-sky-300 border border-sky-400/30"
                  }`}
                >
                  {shop.serviceType === "RENTAL_AVAILABLE"
                    ? "RENTAL AVAILABLE"
                    : "PURCHASE ONLY"}
                </span>

                <span className="text-xs font-bold text-amber-300">
                  {shop.distanceKm?.toFixed(1)} km
                </span>
              </div>

              <h4 className="mt-2 text-sm font-bold text-white">
                {shop.name}
              </h4>

              <p className="mt-0.5 text-xs text-slate-400 flex items-center gap-1">
                <MapPin className="size-3 text-slate-500" />
                {shop.area}
              </p>

              {/* Inventory Categories */}
              <div className="mt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Inventory Highlights:
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {shop.inventoryCategories.map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300 border border-white/5"
                    >
                      • {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="size-3 text-slate-500" />
                <span>{shop.operatingHours}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <a
                href={`tel:${shop.phone}`}
                className="flex items-center gap-1.5 font-semibold text-slate-300 hover:text-amber-300 transition"
              >
                <Phone className="size-3.5 text-amber-400" />
                <span>{shop.phone}</span>
              </a>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lon}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-teal-300 hover:underline font-semibold"
              >
                <span>Navigate</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
