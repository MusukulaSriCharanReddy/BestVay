// components/telemetry/LiveTelemetryPulse.tsx
// Live running status lives with Indian Railways (NTES). Instead of simulating a feed,
// we hand the traveller straight to the official sources for their chosen train.
"use client";

import React from "react";
import { Radio, ExternalLink } from "lucide-react";

interface LiveTelemetryPulseProps {
  trainNo: string;
  trainName?: string;
  /** Kept for backwards compatibility; no simulated delays are pushed any more. */
  onLiveDelayReceived?: (delayMin: number) => void;
}

export function LiveTelemetryPulse({ trainNo, trainName }: LiveTelemetryPulseProps) {
  const numbers = trainNo.split("+").map((n) => n.trim()).filter(Boolean);
  return (
    <div className="bv-card p-4">
      <div className="flex items-center gap-2">
        <Radio className="size-4 text-brand-600" />
        <span className="text-sm font-black text-ink">Live train status</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Check running status and platform for {trainName ? <b className="text-slate-700">{trainName}</b> : "your train"} on the day you travel.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {numbers.map((n) => (
          <a
            key={n}
            href="https://enquiry.indianrail.gov.in/mntes/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 hover:border-brand-300 hover:text-brand-600"
          >
            NTES · #{n} <ExternalLink className="size-3" />
          </a>
        ))}
        <a
          href="https://www.irctc.co.in/nget/train-search"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 hover:border-brand-300 hover:text-brand-600"
        >
          Book on IRCTC <ExternalLink className="size-3" />
        </a>
      </div>
    </div>
  );
}
