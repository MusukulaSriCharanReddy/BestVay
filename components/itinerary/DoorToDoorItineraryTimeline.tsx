// components/itinerary/DoorToDoorItineraryTimeline.tsx
"use client";

import React from "react";
import {
  MapPin,
  Clock,
  Car,
  ShieldCheck,
  Train,
  Plane,
  Navigation,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { TransitEvaluationResult } from "@/lib/engine";

interface DoorToDoorItineraryTimelineProps {
  originName: string;
  destinationName: string;
  mode: "RAIL" | "AIR";
  selectedFeeder: TransitEvaluationResult | null;
  trainName?: string;
  trainNumber?: string;
  platform?: string;
  gateName?: string;
  departureTime?: string;
  delayMin?: number;
  flightNumber?: string;
  airline?: string;
  terminal?: string;
  isDigiYatra?: boolean;
}

export function DoorToDoorItineraryTimeline({
  originName,
  destinationName,
  mode,
  selectedFeeder,
  trainName = "Telangana Express",
  trainNumber = "12723",
  platform = "1",
  gateName = "Bhoiguda Entrance (Platform 1 side)",
  departureTime = "06:25 AM",
  delayMin = 0,
  flightNumber = "6E 2041",
  airline = "IndiGo",
  terminal = "Terminal 1",
  isDigiYatra = true,
}: DoorToDoorItineraryTimelineProps) {
  if (!selectedFeeder) {
    return null;
  }

  const steps = [
    {
      time: selectedFeeder.leaveByTime || "04:55 AM",
      badge: "STEP 1 · DOORSTEP",
      title: `Leave from ${originName}`,
      desc: `Step out of your doorstep. Pickup wait estimated at ${selectedFeeder.pickupWaitMin} min.`,
      icon: <Clock className="size-4 text-emerald-400" />,
      color: "border-emerald-400 bg-emerald-500/10",
    },
    {
      time: selectedFeeder.etaAtStation || "05:45 AM",
      badge: "STEP 2 · FEEDER TRANSIT",
      title: `${selectedFeeder.name} (${selectedFeeder.provider})`,
      desc: `Travel time ~${selectedFeeder.durationMin} min. Estimated fare ₹${selectedFeeder.fareInr}. Safe buffer allocated: ${(selectedFeeder as any).totalBufferMin ?? selectedFeeder.availableBufferMin} min.`,
      icon: <Car className="size-4 text-amber-400" />,
      color: "border-amber-400 bg-amber-500/10",
    },
    {
      time: "Drop-off",
      badge: "STEP 3 · GATE ARRIVAL",
      title: mode === "RAIL" ? gateName : `RGIA Shamshabad (${terminal})`,
      desc:
        mode === "RAIL"
          ? `Direct drop-off at ${gateName}. Shortest walking path to Platform ${platform}.`
          : `Departure drop-off ramp. ${isDigiYatra ? "DigiYatra e-gate entry (saves 45 min)." : "Standard security queue."}`,
      icon: <Navigation className="size-4 text-sky-400" />,
      color: "border-sky-400 bg-sky-500/10",
    },
    {
      time: departureTime,
      badge: mode === "RAIL" ? "STEP 4 · BOARDING" : "STEP 4 · FLIGHT DEPARTURE",
      title:
        mode === "RAIL"
          ? `${trainNumber} ${trainName} (Platform ${platform})`
          : `${airline} ${flightNumber} (${terminal})`,
      desc:
        mode === "RAIL"
          ? `Scheduled departure at ${departureTime}. ${delayMin > 0 ? `Running with +${delayMin}m delay.` : "On-time departure."}`
          : `Departure scheduled at ${departureTime}. Flight time approx 2h 15m.`,
      icon: mode === "RAIL" ? <Train className="size-4 text-amber-400" /> : <Plane className="size-4 text-sky-400" />,
      color: "border-purple-400 bg-purple-500/10",
    },
    {
      time: "Arrival",
      badge: "STEP 5 · DESTINATION ARRIVAL",
      title: `Arrival at ${destinationName}`,
      desc:
        mode === "RAIL"
          ? "Exit via Ajmeri Gate for instant Delhi Metro (Yellow Line / Airport Express) and app cab pickups."
          : "Arrive at Delhi IGI Airport. Airport Express Metro takes 19 mins to Central Delhi.",
      icon: <MapPin className="size-4 text-rose-400" />,
      color: "border-rose-400 bg-rose-500/10",
    },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-md">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border border-amber-400/20">
            Live Synchronized Itinerary
          </span>
          <h3 className="mt-1 text-lg font-bold text-white">
            Complete Door-to-Door Journey Timeline
          </h3>
          <p className="text-xs text-slate-400">
            Every leg from your doorstep to final destination, synchronized with live traffic & NTES.
          </p>
        </div>

        {((selectedFeeder as any).bookingLink || selectedFeeder.bookingAction?.url) && (
          <a
            href={(selectedFeeder as any).bookingLink || selectedFeeder.bookingAction?.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition shadow-sm"
          >
            Dispatch {selectedFeeder.name} <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>

      {/* Timeline Steps */}
      <div className="relative mt-6 border-l-2 border-white/10 ml-3 pl-6 space-y-6">
        {steps.map((step, idx) => (
          <div key={idx} className="relative group">
            {/* Step Dot */}
            <div
              className={`absolute -left-[35px] top-0 flex size-8 items-center justify-center rounded-full border-2 ${step.color} shadow-md transition group-hover:scale-110`}
            >
              {step.icon}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {step.badge}
                </span>
                <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-mono font-bold text-white">
                  {step.time}
                </span>
              </div>
              <h4 className="mt-1 text-sm font-bold text-white">{step.title}</h4>
              <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
