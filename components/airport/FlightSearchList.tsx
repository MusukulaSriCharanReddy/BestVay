// components/airport/FlightSearchList.tsx
"use client";

import React, { useState, useEffect } from "react";
import { Plane, Clock, ShieldCheck, ExternalLink, CheckCircle } from "lucide-react";

export interface FlightOption {
  id: string;
  airline: string;
  flightNumber: string;
  airlineLogo: string;
  originAirport: string;
  destAirport: string;
  departureTime: string;
  arrivalTime: string;
  durationHours: string;
  fareInr: number;
  terminal: string;
  digiYatraAvailable: boolean;
  standardCutoffMin: number;
  digiYatraCutoffMin: number;
  bookingUrl: string;
}

interface FlightSearchListProps {
  selectedFlightId: string;
  onSelectFlight: (flight: FlightOption) => void;
  isDigiYatra: boolean;
  onToggleDigiYatra: (enabled: boolean) => void;
  travelDate: string;
}

export function FlightSearchList({
  selectedFlightId,
  onSelectFlight,
  isDigiYatra,
  onToggleDigiYatra,
  travelDate,
}: FlightSearchListProps) {
  const [flights, setFlights] = useState<FlightOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadFlights() {
      try {
        setLoading(true);
        const res = await fetch(`/api/flights?date=${encodeURIComponent(travelDate)}`);
        if (res.ok) {
          const json = await res.json();
          if (active && json.data) {
            setFlights(json.data);
            if (!selectedFlightId && json.data[0]) {
              onSelectFlight(json.data[0]);
            }
          }
        }
      } catch {
        // Fallback handled gracefully
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFlights();
    return () => {
      active = false;
    };
  }, [travelDate]);

  return (
    <div className="rounded-2xl border border-sky-400/20 bg-sky-950/20 p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Plane className="size-4 text-sky-400" />
            Direct Non-Stop Flights (RGIA HYD ➔ DEL)
          </h3>
          <p className="text-xs text-slate-400">
            Average flight time 2h 20m. Door-to-door includes Shamshabad ORR highway commute.
          </p>
        </div>

        {/* DigiYatra Fast-Track Switch */}
        <div
          onClick={() => onToggleDigiYatra(!isDigiYatra)}
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 cursor-pointer transition ${
            isDigiYatra
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
              : "border-white/10 bg-slate-900/60 text-slate-400"
          }`}
        >
          <ShieldCheck className={`size-4 ${isDigiYatra ? "text-emerald-400" : "text-slate-500"}`} />
          <div className="text-left">
            <p className="text-xs font-bold leading-none">DigiYatra Enabled</p>
            <p className="text-[10px] text-emerald-400/90 mt-0.5">Saves 45 min at security</p>
          </div>
          <span
            className={`ml-2 size-2.5 rounded-full ${
              isDigiYatra ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
            }`}
          />
        </div>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-400">Loading live air schedules...</div>
      ) : (
        <div className="space-y-3">
          {flights.map((flight) => {
            const isSelected = flight.id === selectedFlightId;
            const cutoff = isDigiYatra ? flight.digiYatraCutoffMin : flight.standardCutoffMin;

            return (
              <div
                key={flight.id}
                onClick={() => onSelectFlight(flight)}
                className={`rounded-xl border p-3.5 transition cursor-pointer ${
                  isSelected
                    ? "border-sky-400 bg-sky-400/[0.08] ring-1 ring-sky-400/40 shadow-lg shadow-sky-400/5"
                    : "border-white/10 bg-slate-950/40 hover:border-white/25 hover:bg-slate-950/80"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-sky-400/20 px-2 py-0.5 text-xs font-mono font-bold text-sky-300">
                        {flight.flightNumber}
                      </span>
                      <h4 className="font-bold text-white text-sm">{flight.airline}</h4>
                      <span className="text-xs text-slate-400">({flight.terminal})</span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-sky-400">
                          <CheckCircle className="size-3.5" /> Selected Flight
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Clock className="size-3.5 text-slate-400" />
                        <span>Departs: <strong className="text-white">{flight.departureTime}</strong></span>
                      </div>
                      <div>
                        <span>Arrives: <strong className="text-white">{flight.arrivalTime}</strong></span>
                      </div>
                      <div>
                        <span>Duration: <strong className="text-white">{flight.durationHours}</strong></span>
                      </div>
                      <div className="text-emerald-300">
                        <span>Terminal Buffer: <strong>{cutoff} min</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 border-t border-white/5 pt-2 sm:border-0 sm:pt-0">
                    <div className="text-right">
                      <p className="text-base font-bold text-white">₹{flight.fareInr}</p>
                      <p className="text-[10px] text-slate-400">Starting Fare</p>
                    </div>

                    <a
                      href={flight.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300 transition flex items-center gap-1"
                    >
                      Book <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
