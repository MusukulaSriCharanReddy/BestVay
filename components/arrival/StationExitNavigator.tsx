// components/arrival/StationExitNavigator.tsx
"use client";

import React, { useState } from "react";
import {
  Compass,
  TrainFront,
  CarFront,
  AlertCircle,
  ExternalLink,
  Luggage,
  ShieldCheck,
  Phone,
  CheckCircle2,
  Navigation,
  Clock,
  MapPin,
  Lock,
} from "lucide-react";
import {
  StationCode,
  StationExitGuide,
  CloakroomFacility,
} from "@/lib/engine/discoveryTypes";
import {
  STATION_COORDINATES,
  CLOAKROOM_FACILITIES,
} from "@/lib/engine/discoveryData";
import { resolveStationExits } from "@/lib/engine/discoveryEngine";

interface StationExitNavigatorProps {
  stationCode: StationCode;
  platform: string;
  onPlatformChange?: (platform: string) => void;
  hasLuggageDefault?: boolean;
}

export function StationExitNavigator({
  stationCode,
  platform,
  onPlatformChange,
  hasLuggageDefault = true,
}: StationExitNavigatorProps) {
  const [hasLuggage, setHasLuggage] = useState(hasLuggageDefault);
  const [activeTab, setActiveTab] = useState<"exits" | "luggage">("exits");

  const stationInfo = STATION_COORDINATES[stationCode];
  const { recommendedExit, alternateExit, walkingGuidance } = resolveStationExits(
    stationCode,
    platform
  );

  const cloakrooms = CLOAKROOM_FACILITIES.filter(
    (c) => c.stationCode === stationCode
  );

  const availablePlatforms = Array.from(
    { length: stationInfo.maxPlatform - stationInfo.minPlatform + 1 },
    (_, i) => String(stationInfo.minPlatform + i)
  );

  return (
    <div
      id="station-exit-navigator"
      className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
    >
      {/* Header & Station / Platform Binding */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border border-amber-400/20">
              Leg 3 · Arrival Navigator
            </span>
            <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-400/20">
              Station {stationCode}
            </span>
          </div>
          <h3 className="mt-1 text-xl font-bold text-white">
            {stationInfo.fullName} ({stationCode})
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Physical exit strategy, platform connections & hands-free luggage drop.
          </p>
        </div>

        {/* Platform Selector */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-slate-800/80 p-1.5 rounded-2xl border border-white/10">
          <span className="text-[11px] font-semibold text-slate-400 pl-2">
            Arrival Platform:
          </span>
          <select
            suppressHydrationWarning
            id="arrival-platform-select"
            value={platform}
            onChange={(e) => onPlatformChange?.(e.target.value)}
            className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-bold text-amber-300 border border-amber-400/30 focus:outline-none focus:ring-1 focus:ring-amber-400"
          >
            {availablePlatforms.map((p) => (
              <option key={p} value={p}>
                Pf {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Walking Guidance Banner */}
      <div className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5 text-xs text-amber-200/90 flex items-start gap-2.5">
        <Navigation className="size-4 shrink-0 mt-0.5 text-amber-400" />
        <div className="flex-1">
          <p className="font-semibold text-amber-300">Fast Platform De-boarding Route</p>
          <p className="mt-0.5 text-[11px] text-slate-300 leading-relaxed">
            {walkingGuidance}
          </p>
        </div>
      </div>

      {/* Navigator Sub-Tabs */}
      <div className="mt-5 flex items-center gap-2 border-b border-white/10 pb-3">
        <button
          suppressHydrationWarning
          type="button"
          id="tab-station-exits"
          onClick={() => setActiveTab("exits")}
          className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            activeTab === "exits"
              ? "bg-amber-400 text-slate-950 shadow-md font-bold"
              : "bg-white/[0.04] text-slate-400 hover:text-white"
          }`}
        >
          <Compass className="size-3.5" />
          Physical Station Exits
        </button>

        <button
          suppressHydrationWarning
          type="button"
          id="tab-cloakroom-lockers"
          onClick={() => setActiveTab("luggage")}
          className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            activeTab === "luggage"
              ? "bg-amber-400 text-slate-950 shadow-md font-bold"
              : "bg-white/[0.04] text-slate-400 hover:text-white"
          }`}
        >
          <Luggage className="size-3.5" />
          Cloakroom & Lockers
          {hasLuggage && (
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* TAB 1: Station Exits Decision Guide */}
      {activeTab === "exits" && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {/* Recommended Exit Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.05] p-4.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                  Recommended Exit
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {recommendedExit.side}
                </span>
              </div>

              <h4 className="mt-2 text-base font-bold text-white flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-400" />
                {recommendedExit.name}
              </h4>

              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                {recommendedExit.platformSideNotice}
              </p>

              {/* Transit Connectivity */}
              <div className="mt-3 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Direct Transit Links:
                </p>
                {recommendedExit.metroConnectivity.map((conn, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-xs text-slate-200"
                  >
                    <TrainFront className="size-3.5 text-amber-300 shrink-0" />
                    <span>{conn}</span>
                  </div>
                ))}
              </div>

              {/* Commute Highlights */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {recommendedExit.commuteHighlights.map((hl, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-emerald-400/10 px-2 py-1 text-[11px] text-emerald-200 border border-emerald-400/15"
                  >
                    ✓ {hl}
                  </span>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-4 pt-3 border-t border-emerald-400/20 flex flex-wrap gap-2">
              <a
                id="book-metro-qr-link"
                href="https://delhimetrorail.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-300 hover:text-white transition"
              >
                <TrainFront className="size-3.5 text-amber-300" />
                <span>Delhi Metro QR</span>
                <ExternalLink className="size-3 text-slate-500" />
              </a>

              <a
                id="book-app-cab-pickup-link"
                href={`https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${recommendedExit.uberPickupLat}&pickup[longitude]=${recommendedExit.uberPickupLon}&pickup[nickname]=${encodeURIComponent(
                  stationInfo.name + " " + recommendedExit.name
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-300 hover:text-white transition"
              >
                <CarFront className="size-3.5 text-emerald-400" />
                <span>Set Uber Pickup Zone</span>
                <ExternalLink className="size-3 text-slate-500" />
              </a>
            </div>
          </div>

          {/* Alternate Exit Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-950/60 p-4.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-slate-700/40 px-2 py-0.5 text-[10px] font-semibold text-slate-300 border border-white/10">
                  Alternate Exit
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {alternateExit.side}
                </span>
              </div>

              <h4 className="mt-2 text-base font-bold text-white flex items-center gap-1.5">
                <Compass className="size-4 text-slate-400" />
                {alternateExit.name}
              </h4>

              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                {alternateExit.platformSideNotice}
              </p>

              {/* Transit Connectivity */}
              <div className="mt-3 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Corridor Access:
                </p>
                {alternateExit.metroConnectivity.map((conn, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-xs text-slate-300"
                  >
                    <TrainFront className="size-3.5 text-slate-400 shrink-0" />
                    <span>{conn}</span>
                  </div>
                ))}
              </div>

              {/* Highlights */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {alternateExit.commuteHighlights.map((hl, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 border border-white/5"
                  >
                    • {hl}
                  </span>
                ))}
              </div>

              {/* Caution Notice if any */}
              {alternateExit.cautionNotice && (
                <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-2.5 text-xs text-rose-300/90 flex items-start gap-2">
                  <AlertCircle className="size-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    {alternateExit.cautionNotice}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10">
              <a
                href={`https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${alternateExit.uberPickupLat}&pickup[longitude]=${alternateExit.uberPickupLon}&pickup[nickname]=${encodeURIComponent(
                  stationInfo.name + " " + alternateExit.name
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-1.5 px-3 text-xs font-semibold text-slate-300 hover:text-white transition"
              >
                <CarFront className="size-3.5 text-slate-400" />
                <span>Pickup from {alternateExit.name}</span>
                <ExternalLink className="size-3 text-slate-500" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: "Hands-Free Day" Cloakroom & Locker Finder */}
      {activeTab === "luggage" && (
        <div className="mt-4 space-y-4">
          {/* Interactive Luggage Prompt */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 p-4 gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-400">
                <Luggage className="size-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Traveling with heavy luggage?
                </p>
                <p className="text-xs text-slate-400">
                  Drop your bags at station cloakrooms or nearby locker pods for a hands-free day.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                suppressHydrationWarning
                type="button"
                id="luggage-yes-btn"
                onClick={() => setHasLuggage(true)}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                  hasLuggage
                    ? "bg-emerald-400 text-slate-950 shadow-md"
                    : "bg-white/[0.05] text-slate-400 hover:text-white"
                }`}
              >
                Yes
              </button>
              <button
                suppressHydrationWarning
                type="button"
                id="luggage-no-btn"
                onClick={() => setHasLuggage(false)}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                  !hasLuggage
                    ? "bg-slate-700 text-white"
                    : "bg-white/[0.05] text-slate-400 hover:text-white"
                }`}
              >
                No
              </button>
            </div>
          </div>

          {hasLuggage ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {cloakrooms.map((facility) => (
                <div
                  key={facility.id}
                  className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          facility.type === "IRCTC_OFFICIAL"
                            ? "bg-amber-400/15 text-amber-300 border border-amber-400/25"
                            : "bg-sky-400/15 text-sky-300 border border-sky-400/25"
                        }`}
                      >
                        {facility.type === "IRCTC_OFFICIAL"
                          ? "Official IRCTC 24/7"
                          : "Verified Private Locker Hub"}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                        <Clock className="size-3" />
                        {facility.operatingHours}
                      </span>
                    </div>

                    <h5 className="mt-2 text-sm font-bold text-white flex items-center gap-1.5">
                      <Lock className="size-3.5 text-amber-400" />
                      {facility.name}
                    </h5>

                    <p className="mt-1 text-xs text-slate-300 flex items-start gap-1">
                      <MapPin className="size-3 text-slate-400 mt-0.5 shrink-0" />
                      <span>{facility.locationDetails}</span>
                    </p>

                    <div className="mt-2 rounded-xl bg-white/[0.03] p-2 text-xs font-medium text-amber-200">
                      Rate: {facility.rateDescription}
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {facility.securityFeatures.map((sec, idx) => (
                        <span
                          key={idx}
                          className="flex items-center gap-1 rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300"
                        >
                          <ShieldCheck className="size-2.5 text-emerald-400" />
                          {sec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-xs">
                    {facility.contactPhone && (
                      <a
                        href={`tel:${facility.contactPhone}`}
                        className="flex items-center gap-1 text-slate-400 hover:text-amber-300 transition"
                      >
                        <Phone className="size-3" />
                        <span>{facility.contactPhone}</span>
                      </a>
                    )}

                    {facility.bookingActionUrl && (
                      <a
                        href={facility.bookingActionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 font-semibold text-sky-400 hover:underline"
                      >
                        <span>Reserve Locker</span>
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/5 bg-slate-950/40 p-6 text-center text-xs text-slate-400">
              <CheckCircle2 className="mx-auto size-7 text-emerald-400 mb-2" />
              <p className="font-semibold text-slate-200 text-sm">
                Ready for Hands-Free Delhi Discovery!
              </p>
              <p className="mt-1 max-w-md mx-auto">
                No luggage storage needed. You can proceed directly to metro or cab stands to start exploring Delhi.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
