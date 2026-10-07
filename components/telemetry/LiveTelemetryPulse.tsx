// components/telemetry/LiveTelemetryPulse.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Activity, Radio, Train, Car, CloudRain } from "lucide-react";

interface TelemetryData {
  seq: number;
  timestamp: string;
  train: {
    trainNo: string;
    speedKmH: number;
    distanceCoveredKm: number;
    currentDelayMin: number;
    currentLocation: string;
    nextHalt: string;
    signalStatus: string;
  };
  traffic: {
    corridor: string;
    speedIndexKmH: number;
    congestionLevel: string;
    travelTimeCarMin: number;
  };
  weather: {
    isRaining: boolean;
    precipitationMm: number;
    tempC: number;
  };
}

interface LiveTelemetryPulseProps {
  trainNo: string;
  onLiveDelayReceived?: (delayMin: number) => void;
}

export function LiveTelemetryPulse({
  trainNo,
  onLiveDelayReceived,
}: LiveTelemetryPulseProps) {
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastPing, setLastPing] = useState<string>("Connecting...");

  useEffect(() => {
    let eventSource: EventSource | null = null;

    try {
      eventSource = new EventSource(`/api/live-stream?trainNo=${encodeURIComponent(trainNo)}`);

      eventSource.onopen = () => {
        setIsConnected(true);
        setLastPing("Connected");
      };

      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === "TELEMETRY_PULSE") {
            setTelemetry(parsed);
            setIsConnected(true);
            setLastPing(new Date().toLocaleTimeString());
            if (onLiveDelayReceived && typeof parsed.train?.currentDelayMin === "number") {
              onLiveDelayReceived(parsed.train.currentDelayMin);
            }
          }
        } catch {
          // Packet parsing ignore
        }
      };

      eventSource.onerror = () => {
        setIsConnected(false);
        setLastPing("Reconnecting...");
      };
    } catch {
      setIsConnected(false);
    }

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [trainNo]);

  return (
    <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 px-3.5 py-2.5 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            {isConnected ? (
              <>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400"></span>
              </>
            ) : (
              <span className="size-2.5 rounded-full bg-amber-400 animate-pulse"></span>
            )}
          </span>
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Radio className="size-3.5 text-emerald-400" />
            LIVE TELEMETRY STREAM
          </span>
          <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-mono text-emerald-300">
            SSE active · {lastPing}
          </span>
        </div>

        {telemetry && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <div className="flex items-center gap-1">
              <Train className="size-3 text-amber-400" />
              <span>
                NTES: <strong>{telemetry.train.speedKmH} km/h</strong> ({telemetry.train.currentLocation})
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Car className="size-3 text-sky-400" />
              <span>
                Road Index: <strong>{telemetry.traffic.speedIndexKmH} km/h</strong> (
                {telemetry.traffic.congestionLevel})
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
