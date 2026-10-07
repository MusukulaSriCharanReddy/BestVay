// components/itinerary/InteractiveRouteVisualizer.tsx
"use client";

import React, { useState } from "react";
import { Navigation, MapPin, Train, Plane, Shield, Zap, Car } from "lucide-react";

interface InteractiveRouteVisualizerProps {
  originName: string;
  destinationName: string;
  mode: "RAIL" | "AIR";
  feederName: string;
  gateName: string;
  platform: string;
  trafficStatus?: string;
  isRaining?: boolean;
}

export function InteractiveRouteVisualizer({
  originName,
  destinationName,
  mode,
  feederName,
  gateName,
  platform,
  trafficStatus = "NORMAL",
  isRaining = false,
}: InteractiveRouteVisualizerProps) {
  const [activeNode, setActiveNode] = useState<string>("gate");

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-md">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="text-base font-bold text-white">
              Interactive Route & Station Gate Schematic
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Click any waypoint to inspect platform walking paths, gate drops, and road congestion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-800 border border-white/10 px-2.5 py-1 text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
            <Car className="size-3 text-amber-400" />
            Road: <strong className={isRaining ? "text-amber-400" : "text-emerald-400"}>{isRaining ? "Wet (+15m)" : "Smooth"}</strong>
          </span>
          <span className="rounded-full bg-slate-800 border border-white/10 px-2.5 py-1 text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
            <Zap className="size-3 text-sky-400" />
            Signal: <strong className="text-emerald-400">Green</strong>
          </span>
        </div>
      </div>

      {/* Schematic Nodes Bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 mt-2">
        {/* Node 1: Origin */}
        <button
          type="button"
          onClick={() => setActiveNode("origin")}
          className={`rounded-xl p-3 text-left transition border ${
            activeNode === "origin"
              ? "border-emerald-400 bg-emerald-500/15"
              : "border-white/10 bg-slate-950/40 hover:bg-slate-950/80"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <MapPin className="size-3.5" /> Origin
          </div>
          <p className="mt-1 text-xs font-bold text-white truncate">{originName}</p>
          <p className="text-[10px] text-slate-400">Doorstep Pickup</p>
        </button>

        {/* Node 2: Feeder Road */}
        <button
          type="button"
          onClick={() => setActiveNode("road")}
          className={`rounded-xl p-3 text-left transition border ${
            activeNode === "road"
              ? "border-amber-400 bg-amber-500/15"
              : "border-white/10 bg-slate-950/40 hover:bg-slate-950/80"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
            <Car className="size-3.5" /> Road Leg
          </div>
          <p className="mt-1 text-xs font-bold text-white truncate">{feederName}</p>
          <p className="text-[10px] text-slate-400">NH163 Corridor</p>
        </button>

        {/* Node 3: Gate Drop */}
        <button
          type="button"
          onClick={() => setActiveNode("gate")}
          className={`rounded-xl p-3 text-left transition border ${
            activeNode === "gate"
              ? "border-sky-400 bg-sky-500/15"
              : "border-white/10 bg-slate-950/40 hover:bg-slate-950/80"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
            <Navigation className="size-3.5" /> Gate & Platform
          </div>
          <p className="mt-1 text-xs font-bold text-white truncate">
            {mode === "RAIL" ? `PF ${platform}` : "Terminal 1"}
          </p>
          <p className="text-[10px] text-slate-400 truncate">
            {mode === "RAIL" ? gateName.split(" ")[0] : "RGIA Shamshabad"}
          </p>
        </button>

        {/* Node 4: Destination */}
        <button
          type="button"
          onClick={() => setActiveNode("destination")}
          className={`rounded-xl p-3 text-left transition border ${
            activeNode === "destination"
              ? "border-purple-400 bg-purple-500/15"
              : "border-white/10 bg-slate-950/40 hover:bg-slate-950/80"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-400">
            {mode === "RAIL" ? <Train className="size-3.5" /> : <Plane className="size-3.5" />} Trunk Leg
          </div>
          <p className="mt-1 text-xs font-bold text-white truncate">{destinationName}</p>
          <p className="text-[10px] text-slate-400">Delhi Terminus</p>
        </button>
      </div>

      {/* Node Detail Box */}
      <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/60 p-4">
        {activeNode === "origin" && (
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="size-4 text-emerald-400" /> Doorstep Departure: {originName}
            </h4>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Feeder driver dispatch will target this exact pickup pin. Estimated driver arrival wait is 4 to 8 minutes. Always ensure luggage is staged near the entrance before dispatching.
            </p>
          </div>
        )}

        {activeNode === "road" && (
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Car className="size-4 text-amber-400" /> Feeder Road Transit via {feederName}
            </h4>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Standard transit from Ghatkesar takes Warangal Highway (NH163) through Uppal Ring Road and Tarnaka to Secunderabad. Real-time traffic monitoring ensures an extra 15-minute buffer is automatically added during rush hours.
            </p>
          </div>
        )}

        {activeNode === "gate" && (
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Navigation className="size-4 text-sky-400" /> Optimized Drop-off Gate: {gateName}
            </h4>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              {mode === "RAIL"
                ? `Your train departs from Platform ${platform}. BestVay routes your driver specifically to the ${gateName} to save you up to 10 minutes walking across the foot overbridge with luggage.`
                : "Your flight departs from RGIA. Vehicles enter via the elevated departure ramp. Passengers using DigiYatra can proceed directly to the designated biometric e-gates on the far right."}
            </p>
          </div>
        )}

        {activeNode === "destination" && (
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Train className="size-4 text-purple-400" /> Delhi Arrival Companion: {destinationName}
            </h4>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Upon arrival in New Delhi, take the <strong>Ajmeri Gate Exit</strong>. This gives you direct escalators down to the Delhi Metro Yellow Line and Airport Express Line, avoiding the heavy vehicular gridlock of the Paharganj side.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
