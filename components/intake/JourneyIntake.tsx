// components/intake/JourneyIntake.tsx
"use client";

import React, { useState, useEffect } from "react";
import {
  MapPin,
  Plane,
  Train,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Search,
  Sparkles,
} from "lucide-react";

export interface JourneyLocation {
  id: string;
  name: string;
  category: string;
  code?: string;
  lat: number;
  lon: number;
  address: string;
}

interface JourneyIntakeProps {
  origin: JourneyLocation;
  onOriginChange: (loc: JourneyLocation) => void;
  destination: JourneyLocation;
  onDestinationChange: (loc: JourneyLocation) => void;
  mode: "RAIL" | "AIR";
  onModeChange: (mode: "RAIL" | "AIR") => void;
  tripDate: string;
  onTripDateChange: (date: string) => void;
  ticketState: "book" | "confirmed";
  onTicketStateChange: (state: "book" | "confirmed") => void;
  pnr: string;
  onPnrChange: (pnr: string) => void;
  onVerifyPnr: (pnr: string) => void;
  pnrLoading?: boolean;
}

const POPULAR_ORIGINS: JourneyLocation[] = [
  { id: "ghatkesar", name: "Ghatkesar (Home)", category: "ORIGIN_HYD", lat: 17.456, lon: 78.682, address: "Ghatkesar, Medchal-Malkajgiri" },
  { id: "uppal", name: "Uppal Metro", category: "ORIGIN_HYD", lat: 17.4022, lon: 78.5606, address: "Inner Ring Road, Uppal" },
  { id: "secunderabad", name: "Secunderabad", category: "ORIGIN_HYD", lat: 17.4334, lon: 78.5017, address: "Station Road, Secunderabad" },
  { id: "hitec", name: "HITEC City", category: "ORIGIN_HYD", lat: 17.4474, lon: 78.3762, address: "Cyberabad, Madhapur" },
  { id: "gachibowli", name: "Gachibowli", category: "ORIGIN_HYD", lat: 17.4401, lon: 78.3489, address: "Financial District" },
  { id: "banjara", name: "Banjara Hills", category: "ORIGIN_HYD", lat: 17.4156, lon: 78.4357, address: "Road No. 1, Banjara Hills" },
];

const RAIL_DESTINATIONS: JourneyLocation[] = [
  { id: "ndls", name: "New Delhi (NDLS)", code: "NDLS", category: "DESTINATION_DELHI", lat: 28.6431, lon: 77.2197, address: "Paharganj / Ajmeri Gate" },
  { id: "nzm", name: "Hazrat Nizamuddin (NZM)", code: "NZM", category: "DESTINATION_DELHI", lat: 28.5888, lon: 77.2536, address: "Nizamuddin East" },
  { id: "dli", name: "Old Delhi Junction (DLI)", code: "DLI", category: "DESTINATION_DELHI", lat: 28.6619, lon: 77.228, address: "Chandni Chowk" },
];

const AIR_DESTINATIONS: JourneyLocation[] = [
  { id: "del", name: "Delhi Airport (DEL)", code: "DEL", category: "AIRPORT", lat: 28.5562, lon: 77.1, address: "Indira Gandhi Intl Airport T1/T2/T3" },
];

export function JourneyIntake({
  origin,
  onOriginChange,
  destination,
  onDestinationChange,
  mode,
  onModeChange,
  tripDate,
  onTripDateChange,
  ticketState,
  onTicketStateChange,
  pnr,
  onPnrChange,
  onVerifyPnr,
  pnrLoading = false,
}: JourneyIntakeProps) {
  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const [showDestPicker, setShowDestPicker] = useState(false);
  const [customOriginInput, setCustomOriginInput] = useState(origin.name);

  useEffect(() => {
    setCustomOriginInput(origin.name);
  }, [origin.name]);

  const handleSwap = () => {
    // When swapping, retain safe defaults
    const prevOrigin = origin;
    onOriginChange(destination);
    onDestinationChange(prevOrigin);
  };

  const handleSelectOrigin = (loc: JourneyLocation) => {
    onOriginChange(loc);
    setShowOriginPicker(false);
  };

  const handleSelectDest = (loc: JourneyLocation) => {
    onDestinationChange(loc);
    setShowDestPicker(false);
  };

  const setDateToday = () => {
    const today = new Date().toISOString().split("T")[0];
    onTripDateChange(today);
  };

  const setDateTomorrow = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    onTripDateChange(d.toISOString().split("T")[0]);
  };

  const currentDestinations = mode === "AIR" ? AIR_DESTINATIONS : RAIL_DESTINATIONS;

  return (
    <div className="relative">
      {/* Header and Mode Selector */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border border-amber-400/20">
              Corridor Hub
            </span>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
              Hyderabad ➔ Delhi Door-to-Door
            </p>
          </div>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
            Where are you traveling today?
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Interactive multi-modal planning with real-time transit & live delay exchange.
          </p>
        </div>

        {/* Rail vs Air Segmented Control */}
        <div className="flex rounded-xl bg-slate-900/90 p-1 border border-white/10 shadow-inner">
          <button
            type="button"
            onClick={() => {
              onModeChange("RAIL");
              if (destination.category === "AIRPORT") {
                onDestinationChange(RAIL_DESTINATIONS[0]);
              }
            }}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              mode === "RAIL"
                ? "bg-amber-400 text-slate-950 shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Train className="size-4" />
            Rail (SC / HYB)
          </button>
          <button
            type="button"
            onClick={() => {
              onModeChange("AIR");
              onDestinationChange(AIR_DESTINATIONS[0]);
            }}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              mode === "AIR"
                ? "bg-sky-400 text-slate-950 shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Plane className="size-4" />
            Flight (RGIA)
          </button>
        </div>
      </div>

      {/* Origin, Swap, and Destination Grid */}
      <div className="grid gap-3 lg:grid-cols-[1fr,auto,1fr]">
        {/* Origin Selector */}
        <div className="relative">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Starting Location / Doorstep
          </label>
          <div className="flex items-center rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 transition focus-within:border-amber-400">
            <MapPin className="size-4 text-emerald-400 shrink-0" />
            <input
              suppressHydrationWarning
              type="text"
              value={customOriginInput}
              onChange={(e) => {
                setCustomOriginInput(e.target.value);
                onOriginChange({
                  ...origin,
                  name: e.target.value,
                  address: e.target.value,
                });
              }}
              onFocus={() => setShowOriginPicker(true)}
              placeholder="Enter pickup address or choose below"
              className="ml-2 w-full bg-transparent text-sm font-medium text-white placeholder-slate-500 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowOriginPicker(!showOriginPicker)}
              className="ml-1 text-[11px] font-semibold text-amber-400 hover:underline shrink-0"
            >
              Presets
            </button>
          </div>

          {/* Quick Origin Chips */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {POPULAR_ORIGINS.slice(0, 4).map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectOrigin(loc)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  origin.id === loc.id
                    ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40"
                    : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200"
                }`}
              >
                {loc.name}
              </button>
            ))}
          </div>

          {/* Preset Popup */}
          {showOriginPicker && (
            <div className="absolute z-30 mt-1 w-full rounded-xl border border-white/15 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between px-2 py-1 border-b border-white/10 text-xs font-semibold text-slate-400">
                <span>Select Origin In Hyderabad</span>
                <button
                  type="button"
                  onClick={() => setShowOriginPicker(false)}
                  className="text-slate-500 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <div className="mt-1 max-h-48 overflow-y-auto space-y-1">
                {POPULAR_ORIGINS.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectOrigin(loc)}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs hover:bg-white/10 transition flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-white">{loc.name}</p>
                      <p className="text-[10px] text-slate-400">{loc.address}</p>
                    </div>
                    {origin.id === loc.id && (
                      <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Swap Button */}
        <div className="flex items-end justify-center pb-2">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap Origin and Destination"
            className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-slate-800/80 text-slate-300 hover:bg-amber-400 hover:text-slate-950 transition hover:rotate-180 duration-300 shadow-md"
          >
            <ArrowRightLeft className="size-4" />
          </button>
        </div>

        {/* Destination Selector */}
        <div className="relative">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Destination ({mode === "RAIL" ? "Railway Station" : "Airport Terminal"})
          </label>
          <div
            onClick={() => setShowDestPicker(!showDestPicker)}
            className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 transition cursor-pointer hover:border-amber-400"
          >
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white">{destination.name}</p>
                <p className="text-[10px] text-slate-400">{destination.address}</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-amber-400">Change</span>
          </div>

          {/* Quick Destination Chips */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {currentDestinations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectDest(loc)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  destination.id === loc.id
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                    : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200"
                }`}
              >
                {loc.name}
              </button>
            ))}
          </div>

          {/* Destination Dropdown */}
          {showDestPicker && (
            <div className="absolute z-30 mt-1 w-full rounded-xl border border-white/15 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between px-2 py-1 border-b border-white/10 text-xs font-semibold text-slate-400">
                <span>Choose Destination</span>
                <button
                  type="button"
                  onClick={() => setShowDestPicker(false)}
                  className="text-slate-500 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <div className="mt-1 space-y-1">
                {currentDestinations.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectDest(loc)}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs hover:bg-white/10 transition flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-white">{loc.name}</p>
                      <p className="text-[10px] text-slate-400">{loc.address}</p>
                    </div>
                    {destination.id === loc.id && (
                      <CheckCircle2 className="size-4 text-amber-400 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Date Picker & Ticket State */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* Date Row */}
        <div>
          <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-300">
            <span className="flex items-center gap-1.5">
              <Calendar className="size-3.5 text-amber-400" />
              Travel Date
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={setDateToday}
                className="rounded px-2 py-0.5 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
              >
                Today
              </button>
              <button
                type="button"
                onClick={setDateTomorrow}
                className="rounded px-2 py-0.5 text-[10px] font-semibold text-amber-400 hover:bg-amber-400/10"
              >
                Tomorrow
              </button>
            </div>
          </label>
          <input
            suppressHydrationWarning
            type="date"
            value={tripDate}
            onChange={(e) => onTripDateChange(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2.5 text-sm font-medium text-white outline-none focus:border-amber-400"
          />
        </div>

        {/* Ticket Intake State */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Booking & Reservation Status
          </label>
          <div className="flex rounded-xl bg-slate-900/80 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => onTicketStateChange("book")}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                ticketState === "book"
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Need to Book
            </button>
            <button
              type="button"
              onClick={() => onTicketStateChange("confirmed")}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                ticketState === "confirmed"
                  ? "bg-emerald-400 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Ticket Confirmed
            </button>
          </div>
        </div>
      </div>

      {/* PNR Verification Panel if Confirmed */}
      {ticketState === "confirmed" && mode === "RAIL" && (
        <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.04] p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-400" />
                Confirmed Railway PNR Verification
              </p>
              <p className="text-[11px] text-slate-400">
                Enter your 10-digit Indian Railways PNR to sync live coach, berth & platform.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onPnrChange("4215896321");
                  onVerifyPnr("4215896321");
                }}
                className="rounded-lg bg-emerald-400/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-400/25 transition flex items-center gap-1"
              >
                <Sparkles className="size-3" /> Demo PNR (4215896321)
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <input
                suppressHydrationWarning
                type="text"
                maxLength={10}
                placeholder="Enter 10-digit PNR (e.g. 4215896321)"
                value={pnr}
                onChange={(e) => onPnrChange(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-xl border border-emerald-400/30 bg-slate-900/90 px-3 py-2 text-sm font-mono tracking-wider text-white placeholder-slate-500 outline-none focus:border-emerald-400"
              />
            </div>
            <button
              type="button"
              disabled={pnr.length !== 10 || pnrLoading}
              onClick={() => onVerifyPnr(pnr)}
              className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              {pnrLoading ? (
                <>Verifying...</>
              ) : (
                <>
                  <Search className="size-3.5" /> Verify Live
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
