// components/arrival/VehicleRentalSection.tsx
"use client";

import React, { useState } from "react";
import {
  Car,
  Bike,
  ShieldCheck,
  Zap,
  ExternalLink,
  CreditCard,
  FileCheck,
  MapPin,
  Clock,
} from "lucide-react";
import { VehicleRentalOption } from "@/lib/engine/discoveryTypes";

interface VehicleRentalSectionProps {
  rentals: VehicleRentalOption[];
  radiusKm: number;
}

export function VehicleRentalSection({
  rentals,
  radiusKm,
}: VehicleRentalSectionProps) {
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>("ALL");

  const filteredRentals = rentals.filter((r) =>
    selectedClassFilter === "ALL" ? true : r.vehicleClass === selectedClassFilter
  );

  const vehicleClassBadges: Record<
    VehicleRentalOption["vehicleClass"],
    { label: string; icon: React.ReactNode; color: string }
  > = {
    EV_SCOOTER: {
      label: "EV Scooter",
      icon: <Zap className="size-3 text-emerald-400" />,
      color: "bg-emerald-400/10 text-emerald-300 border-emerald-400/30",
    },
    GEARED_MOTORCYCLE: {
      label: "Geared Motorcycle",
      icon: <Bike className="size-3 text-amber-400" />,
      color: "bg-amber-400/10 text-amber-300 border-amber-400/30",
    },
    AUTOMATIC_HATCHBACK: {
      label: "Automatic Hatchback",
      icon: <Car className="size-3 text-sky-400" />,
      color: "bg-sky-400/10 text-sky-300 border-sky-400/30",
    },
    COMPACT_SUV: {
      label: "Compact SUV",
      icon: <Car className="size-3 text-purple-400" />,
      color: "bg-purple-400/10 text-purple-300 border-purple-400/30",
    },
  };

  return (
    <div
      id="vehicle-rental-hubs-section"
      className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-sky-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-400 border border-sky-400/20">
              City Mobility Fleet
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
              {rentals.length} options within {radiusKm} km
            </span>
          </div>
          <h3 className="mt-1 text-lg font-bold text-white">
            Local Vehicle Rental Hubs (Cars & Scooters)
          </h3>
          <p className="text-xs text-slate-400">
            Self-drive hatchbacks, compact SUVs, motorcycles & electric scooters near your station.
          </p>
        </div>

        {/* Filter by vehicle class */}
        <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
          {["ALL", "EV_SCOOTER", "GEARED_MOTORCYCLE", "AUTOMATIC_HATCHBACK", "COMPACT_SUV"].map(
            (cls) => (
              <button
                suppressHydrationWarning
                key={cls}
                type="button"
                onClick={() => setSelectedClassFilter(cls)}
                className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedClassFilter === cls
                    ? "bg-sky-400 text-slate-950 font-bold"
                    : "border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white"
                }`}
              >
                {cls === "ALL"
                  ? "All"
                  : cls === "EV_SCOOTER"
                  ? "EV Scooter"
                  : cls === "GEARED_MOTORCYCLE"
                  ? "Motorcycle"
                  : cls === "AUTOMATIC_HATCHBACK"
                  ? "Hatchback"
                  : "SUV"}
              </button>
            )
          )}
        </div>
      </div>

      {/* Vehicles Grid */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {filteredRentals.map((rental) => {
          const badge = vehicleClassBadges[rental.vehicleClass];
          return (
            <div
              key={rental.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-950/60 p-4"
            >
              <div>
                {/* Header Badge & Provider */}
                <div className="flex items-center justify-between">
                  <span
                    className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.color}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                  <span className="text-xs font-bold text-amber-300">
                    {rental.distanceKm?.toFixed(1)} km from terminal
                  </span>
                </div>

                <h4 className="mt-2 text-sm font-bold text-white">
                  {rental.vehicleModelName}
                </h4>

                <p className="mt-0.5 text-xs text-slate-400 flex items-center gap-1">
                  <MapPin className="size-3 text-slate-500" />
                  {rental.hubName} ({rental.provider})
                </p>

                {/* Rate Structure Grid */}
                <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-white/[0.03] p-2 text-center text-xs">
                  <div>
                    <span className="block text-[10px] text-slate-400">1 Hour</span>
                    <span className="font-bold text-white">₹{rental.hourlyRateInr}</span>
                  </div>
                  <div className="border-x border-white/10">
                    <span className="block text-[10px] text-slate-400">Half-Day</span>
                    <span className="font-bold text-amber-300">₹{rental.halfDayRateInr}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400">24 Hours</span>
                    <span className="font-bold text-emerald-300">₹{rental.fullDayRateInr}</span>
                  </div>
                </div>

                {/* Document & Deposit Badges */}
                <div className="mt-3 space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <FileCheck className="size-3.5 text-sky-400 shrink-0" />
                    <span>{rental.documentRequirements}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <ShieldCheck className="size-3.5 text-emerald-400 shrink-0" />
                    <span>{rental.securityDepositNotice}</span>
                  </div>
                </div>
              </div>

              {/* Booking Action */}
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Instant pickup verification
                </span>
                <a
                  href={rental.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/10 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-400 hover:text-slate-950 transition"
                >
                  <span>Book Vehicle</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
