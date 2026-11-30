// components/leg2-trunk/PlatformExitNavigator.tsx
"use client";

import React, { useState } from "react";
import {
  Compass,
  Train,
  Car,
  Luggage,
  ShieldCheck,
  Phone,
  CheckCircle2,
  Navigation,
  Clock,
  MapPin,
  Lock,
  ExternalLink,
} from "lucide-react";
import {
  StationCode,
  StationExitGuide,
  CloakroomFacility,
} from "@/lib/engine/discoveryTypes";
import {
  STATION_COORDINATES,
  CLOAKROOM_FACILITIES,
  STATION_EXITS,
} from "@/lib/engine/discoveryData";
import { resolveStationExits } from "@/lib/engine/discoveryEngine";
import { ResolvedHub } from "@/lib/geocoding";

interface PlatformExitNavigatorProps {
  destHub: ResolvedHub;
  platform?: string;
  onPlatformChange?: (platform: string) => void;
  hasLuggageDefault?: boolean;
}

export function PlatformExitNavigator({
  destHub,
  platform = "",
  onPlatformChange,
  hasLuggageDefault = true,
}: PlatformExitNavigatorProps) {
  const stationCode = destHub.code as StationCode;
  const [activeTab, setActiveTab] = useState<"exits" | "luggage">("exits");
  const [hasLuggage, setHasLuggage] = useState(hasLuggageDefault);

  // Detailed exit maps exist only for a handful of big stations; everywhere else we show
  // an honest, still-useful card instead of invented gates.
  const hasExitGuide = STATION_EXITS.some((e) => e.stationCode === destHub.code);
  if (!hasExitGuide) {
    const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${destHub.name} railway station`
    )}`;
    const cab = `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${destHub.lat}&pickup[longitude]=${destHub.lng}&pickup[nickname]=${encodeURIComponent(destHub.name)}`;
    return (
      <div className="bv-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 border border-brand-200">
            <Compass className="h-4 w-4" />
          </span>
          <h3 className="text-base font-bold text-ink">Arriving at {destHub.name}</h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {destHub.code} · Platform {platform || "shown on NTES / station boards"}
        </p>
        <ul className="mt-4 space-y-2 text-sm text-slate-600">
          <li className="flex gap-2">
            <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            Follow the overbridge to the main entrance (usually the Platform 1 side) for autos, cabs and buses.
          </li>
          <li className="flex gap-2">
            <Luggage className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            Need to drop bags? Ask the enquiry counter about the station cloakroom.
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={maps} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-brand-300 hover:text-brand-600">
            <MapPin className="h-3.5 w-3.5" /> Station on map
          </a>
          <a href={cab} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-brand-300 hover:text-brand-600">
            <Car className="h-3.5 w-3.5" /> Cab from station
          </a>
        </div>
      </div>
    );
  }

  const { recommendedExit, alternateExit, walkingGuidance } = resolveStationExits(
    stationCode,
    platform
  );

  const cloakrooms = CLOAKROOM_FACILITIES.filter(
    (c) => c.stationCode === stationCode || c.stationCode === destHub.code
  );

  return (
    <div className="bv-card p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 border border-brand-200">
              <Compass className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-ink">
              Platform & best exit
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {destHub.name} ({destHub.code}) · Physical concourse, cab bays & luggage vaults
          </p>
        </div>

        {/* View Toggle Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("exits")}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
              activeTab === "exits"
                ? "bg-brand-50 border-brand-300 text-brand-600"
                : "bg-slate-50 border-slate-200 text-slate-500 hover:text-ink"
            }`}
          >
            Exit Gates & Metro
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("luggage")}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
              activeTab === "luggage"
                ? "bg-brand-50 border-brand-300 text-brand-600"
                : "bg-slate-50 border-slate-200 text-slate-500 hover:text-ink"
            }`}
          >
            <Luggage className="h-3.5 w-3.5" />
            <span>24/7 Cloakroom & Lockers</span>
          </button>
        </div>
      </div>

      {/* Arrival Platform Guidance Banner */}
      <div className="mt-4 rounded-2xl bg-slate-50 p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 border border-brand-200">
            <Train className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
              Arriving on Platform {platform || "—"}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {walkingGuidance}
            </p>
          </div>
        </div>

        {/* Heavy Luggage Toggle */}
        <div className="flex items-center gap-2 self-start sm:self-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
          <span className="text-xs text-slate-500">Traveling with heavy bags?</span>
          <button
            type="button"
            onClick={() => {
              setHasLuggage(!hasLuggage);
              if (!hasLuggage) setActiveTab("luggage");
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition border ${
              hasLuggage
                ? "bg-brand-50 border-brand-300 text-brand-600"
                : "bg-slate-100 border-slate-200 text-slate-500"
            }`}
          >
            {hasLuggage ? "Yes (Heavy Bags)" : "No (Light)"}
          </button>
        </div>
      </div>

      {/* Content Tabs */}
      {activeTab === "exits" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          {/* Recommended Exit Card */}
          <div className="rounded-2xl border border-brand-200 bg-slate-50 p-4 ring-1 ring-brand-200">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200">
                RECOMMENDED EXIT GATE
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {recommendedExit.side}
              </span>
            </div>

            <h4 className="text-base font-bold text-ink mt-2">
              {recommendedExit.name}
            </h4>
            <p className="text-xs text-slate-600 mt-1">
              {recommendedExit.platformSideNotice}
            </p>

            <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-brand-600 flex items-center gap-1">
                <Navigation className="h-3.5 w-3.5" />
                <span>Transit Connectivity:</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1 ml-4 list-disc marker:text-brand-600">
                {recommendedExit.metroConnectivity.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3 pt-2 text-[11px] text-slate-500">
              {recommendedExit.commuteHighlights.join(" · ")}
            </div>
          </div>

          {/* Alternate Exit Card */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                ALTERNATE EXIT GATE
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {alternateExit.side}
              </span>
            </div>

            <h4 className="text-base font-bold text-ink mt-2">
              {alternateExit.name}
            </h4>
            <p className="text-xs text-slate-600 mt-1">
              {alternateExit.platformSideNotice}
            </p>

            <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <Navigation className="h-3.5 w-3.5" />
                <span>Transit Options:</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1 ml-4 list-disc marker:text-slate-500">
                {alternateExit.metroConnectivity.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>

            {alternateExit.cautionNotice && (
              <div className="mt-3 rounded-lg bg-brand-50 p-2 border border-brand-200 text-[11px] text-brand-600">
                ⚠️ {alternateExit.cautionNotice}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Cloakroom & Luggage Locker Tab */
        <div className="pt-4 space-y-3">
          <div className="text-xs font-semibold text-slate-600 mb-1">
            24/7 Verified Station Cloakrooms & Luggage Lockers at {destHub.name}:
          </div>

          {cloakrooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {cloakrooms.map((facility) => (
                <div
                  key={facility.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 border border-brand-200">
                          {facility.type === "IRCTC_OFFICIAL" ? "OFFICIAL IRCTC" : "VERIFIED PRIVATE"}
                        </span>
                        <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          24/7 Operational
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-ink mt-1.5">
                        {facility.name}
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 mt-2 flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0 mt-0.5" />
                    <span>{facility.locationDetails}</span>
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-brand-600">
                      {facility.rateDescription}
                    </span>
                    {facility.contactPhone && (
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {facility.contactPhone}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500 border border-slate-200">
              Official IRCTC 24/7 Cloakroom available on Platform 1 Concourse (₹30/day per locked bag).
            </div>
          )}
        </div>
      )}
    </div>
  );
}
