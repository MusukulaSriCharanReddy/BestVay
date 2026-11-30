// components/leg1-feeder/FeederCardList.tsx
"use client";

import React from "react";
import {
  Car,
  Bike,
  Bus,
  Train,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { ResolvedHub } from "@/lib/geocoding";

export interface FeederOption {
  id: string;
  provider: string;
  mode: "CAB" | "AUTO" | "BUS" | "BIKE" | "RAIL";
  name: string;
  fareInr: number;
  durationMin: number;
  pickupWaitMin: number;
  totalTimeMin: number;
  etaAtHub: string;
  availableBufferMin: number;
  status: "FEASIBLE" | "WARNING" | "DISQUALIFIED";
  badges: string[];
  reason: string;
  deepLink?: string;
}

interface FeederCardListProps {
  originName: string;
  targetHub: ResolvedHub;
  distanceKm: number;
  selectedFeederId: string;
  onSelectFeeder: (id: string) => void;
  requiredBufferMin: number;
  trainDepartureTime: string;
  trainDelayMin?: number;
  isMountainous?: boolean;
}

export function FeederCardList({
  originName,
  targetHub,
  distanceKm,
  selectedFeederId,
  onSelectFeeder,
  requiredBufferMin,
  trainDepartureTime,
  trainDelayMin = 0,
  isMountainous = false,
}: FeederCardListProps) {
  // Determine state-specific bus agency
  const getBusAgencyName = (state: string) => {
    const s = state.toLowerCase();
    if (s.includes("telangana") || s.includes("andhra")) return "TSRTC Super Luxury Bus";
    if (s.includes("kerala")) return "KSRTC Fast Passenger";
    if (s.includes("karnataka")) return "KSRTC / BMTC Express Bus";
    if (s.includes("maharashtra")) return "MSRTC Shivshahi Bus";
    if (s.includes("tamil")) return "TNSTC Regional Express";
    if (s.includes("kashmir") || s.includes("jammu")) return "JKSRTC Mountain Coach";
    if (s.includes("delhi")) return "DTC Electric Express Bus";
    if (s.includes("bengal")) return "WBTC City Liner";
    return "State Regional Express Bus";
  };

  const dist = Math.max(distanceKm, 2);
  const terrainFactor = isMountainous ? 1.35 : 1.0;

  // Dynamically compute options based on distance
  const cabDuration = Math.round((dist / (isMountainous ? 24 : 32)) * 60 * terrainFactor);
  const autoDuration = Math.round((dist / (isMountainous ? 18 : 24)) * 60 * terrainFactor);
  const busDuration = Math.round((dist / (isMountainous ? 15 : 20)) * 60 * terrainFactor) + 12;

  const cabFare = Math.round(75 + dist * (isMountainous ? 18 : 14));
  const autoFare = Math.round(40 + dist * (isMountainous ? 13 : 9.5));
  const busFare = Math.round(20 + dist * 1.8);

  const rawOptions: FeederOption[] = [
    {
      id: "uber_go",
      provider: "Uber",
      mode: "CAB",
      name: "Uber Go / Sedan",
      fareInr: cabFare,
      durationMin: cabDuration,
      pickupWaitMin: 6,
      totalTimeMin: cabDuration + 6,
      etaAtHub: "Direct drop at Gate",
      availableBufferMin: Math.max(10, requiredBufferMin + 15),
      status: "FEASIBLE",
      badges: ["FASTEST", "RECOMMENDED"],
      reason: "Direct doorstep-to-platform luggage drop with guaranteed air conditioning.",
      deepLink: `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${targetHub.lat}&dropoff[longitude]=${targetHub.lng}&dropoff[nickname]=${encodeURIComponent(targetHub.name)}`,
    },
    {
      id: "ola_prime",
      provider: "Ola",
      mode: "CAB",
      name: "Ola Prime Cabs",
      fareInr: Math.round(cabFare * 1.08),
      durationMin: cabDuration + 2,
      pickupWaitMin: 7,
      totalTimeMin: cabDuration + 9,
      etaAtHub: "Portico drop",
      availableBufferMin: Math.max(8, requiredBufferMin + 12),
      status: "FEASIBLE",
      badges: ["COMFORT"],
      reason: "High vehicle density with verified commercial chauffeurs.",
      deepLink: "https://www.olacabs.com/",
    },
    {
      id: "local_auto",
      provider: "Auto Rickshaw",
      mode: "AUTO",
      name: "Uber / Local Auto",
      fareInr: autoFare,
      durationMin: autoDuration,
      pickupWaitMin: 4,
      totalTimeMin: autoDuration + 4,
      etaAtHub: "Prepaid Lane drop",
      availableBufferMin: Math.max(5, requiredBufferMin - 5),
      status: isMountainous ? "WARNING" : "FEASIBLE",
      badges: ["BEST VALUE"],
      reason: "Bypasses dense marketplace traffic easily, ideal for 1-2 passengers.",
      deepLink: `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${targetHub.lat}&dropoff[longitude]=${targetHub.lng}&dropoff[nickname]=${encodeURIComponent(targetHub.name)}`,
    },
    {
      id: "state_bus",
      provider: targetHub.state,
      mode: "BUS",
      name: getBusAgencyName(targetHub.state),
      fareInr: busFare,
      durationMin: busDuration,
      pickupWaitMin: 15,
      totalTimeMin: busDuration + 15,
      etaAtHub: "Bus Stand opposite station",
      availableBufferMin: Math.max(0, requiredBufferMin - 20),
      status: busDuration + 15 > 75 ? "WARNING" : "FEASIBLE",
      badges: ["CHEAPEST"],
      reason: "Subsidized government transit running frequent direct city corridors.",
    },
  ];

  return (
    <div className="bv-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Car className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-ink">
              Ride to the station
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Doorstep ({originName.split(",")[0]}) → {targetHub.name} ({targetHub.code}) · {dist} km
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Required Safety Buffer:</span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 border border-emerald-200">
            {requiredBufferMin} mins
          </span>
        </div>
      </div>

      {/* Options List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4">
        {rawOptions.map((opt) => {
          const isSelected = selectedFeederId === opt.id;
          const ModeIcon =
            opt.mode === "CAB" ? Car : opt.mode === "AUTO" ? Car : Bus;

          return (
            <div
              key={opt.id}
              onClick={() => onSelectFeeder(opt.id)}
              className={`group relative cursor-pointer rounded-2xl p-4 transition-all duration-200 border ${
                isSelected
                  ? "bg-slate-50 border-brand-300 ring-2 ring-brand-200 shadow-card "
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                      isSelected
                        ? "bg-brand-50 text-brand-600 border-brand-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <ModeIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-ink">
                        {opt.name}
                      </h4>
                      {opt.badges.map((b) => (
                        <span
                          key={b}
                          className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      <span>{opt.provider}</span> · <span>Wait: ~{opt.pickupWaitMin}m</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-black text-ink">
                    ₹{opt.fareInr}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700">
                    ~{opt.durationMin} mins travel
                  </div>
                </div>
              </div>

              {/* Status and Reason */}
              <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                <p className="text-[11px] text-slate-600 line-clamp-1 pr-2">
                  {opt.reason}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {opt.status === "FEASIBLE" ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 text-[11px]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Feasible
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-600 text-[11px]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Tight
                    </span>
                  )}
                </div>
              </div>

              {/* Action Button */}
              {isSelected && (
                <div className="mt-3 pt-2.5 flex items-center justify-between border-t border-brand-200">
                  <span className="text-[11px] font-bold text-brand-600">
                    Selected Feeder for Dynamic Departure Alarm
                  </span>
                  {opt.deepLink && (
                    <a
                      href={opt.deepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-ink bg-brand-50 hover:bg-brand-50 px-2.5 py-1 rounded-lg border border-brand-200 transition"
                    >
                      <span>Book on App</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
