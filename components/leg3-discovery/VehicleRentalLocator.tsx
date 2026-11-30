// components/leg3-discovery/VehicleRentalLocator.tsx
"use client";

import React from "react";
import { Car, Bike, ShieldCheck, MapPin, CheckCircle2, Key } from "lucide-react";
import { NationalVehicleRental } from "@/lib/data/national-pois";

interface VehicleRentalLocatorProps {
  rentals: NationalVehicleRental[];
  cityName: string;
}

export function VehicleRentalLocator({
  rentals,
  cityName,
}: VehicleRentalLocatorProps) {
  if (rentals.length === 0) return null;

  return (
    <div className="bv-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-brand-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 border border-brand-200">
            <Key className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200">
                SELF-DRIVE MOBILITY
              </span>
              <span className="text-xs text-slate-500">
                Hourly & Daily Rental Stations
              </span>
            </div>
            <h3 className="text-base font-bold text-ink mt-0.5">
              Car & scooter rentals ({cityName})
            </h3>
          </div>
        </div>
      </div>

      {/* Rental Hubs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
        {rentals.map((rental) => (
          <div
            key={rental.id}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-ink">
                  {rental.name}
                </h4>
                <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3 text-brand-600" />
                  <span>
                    {rental.hubLocation || `${rental.distanceKm} km from arrival station`}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold text-brand-600">
                  {rental.rate24h || "From ₹350/day"}
                </span>
              </div>
            </div>

            {/* Vehicles Available */}
            <div className="mt-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">
                Available Fleet:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {rental.vehicles.map((v, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-white px-2 py-0.5 text-[10px] text-brand-600 border border-brand-200"
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>

            {/* Deposit and KYC Info */}
            <div className="mt-3.5 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-1 text-[11px] text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{rental.deposit}</span>
              </div>
              {rental.rate12h && (
                <span className="text-[10px] text-slate-500">
                  12h: {rental.rate12h}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
