// components/leg3-discovery/GearRentalLocator.tsx
"use client";

import React from "react";
import { Mountain, Phone, Clock, MapPin, CheckCircle2, ShieldCheck } from "lucide-react";
import { NationalGearShop } from "@/lib/data/national-pois";

interface GearRentalLocatorProps {
  gearShops: NationalGearShop[];
  cityName: string;
}

export function GearRentalLocator({
  gearShops,
  cityName,
}: GearRentalLocatorProps) {
  if (gearShops.length === 0) return null;

  return (
    <div className="bv-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Mountain className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                EXPEDITION OUTFITTERS
              </span>
              <span className="text-xs text-slate-500">
                Verified Outdoor Gear Partners
              </span>
            </div>
            <h3 className="text-base font-bold text-ink mt-0.5">
              Gear rentals ({cityName})
            </h3>
          </div>
        </div>
      </div>

      {/* Gear Shops Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
        {gearShops.map((shop) => {
          const isRental = shop.serviceType === "RENTAL AVAILABLE";

          return (
            <div
              key={shop.id}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                      isRental
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-brand-50 text-brand-600 border-brand-200"
                    }`}
                  >
                    {shop.serviceType}
                  </span>
                  <h4 className="text-sm font-bold text-ink mt-1.5">
                    {shop.name}
                  </h4>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 text-emerald-700" />
                    <span>{shop.area} · ~{shop.distanceKm} km from station</span>
                  </div>
                </div>
              </div>

              {/* Inventory Badges */}
              <div className="mt-3">
                <div className="text-[11px] font-semibold text-slate-600 mb-1">
                  Equipment Inventory:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shop.inventory.map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-white px-2 py-0.5 text-[10px] text-emerald-700 border border-emerald-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Contact and Hours */}
              <div className="mt-3.5 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 text-slate-600">
                  <Phone className="h-3 w-3 text-emerald-700" />
                  <span>{shop.phone}</span>
                </div>
                {shop.operatingHours && (
                  <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                    <Clock className="h-3 w-3" />
                    <span>{shop.operatingHours}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
