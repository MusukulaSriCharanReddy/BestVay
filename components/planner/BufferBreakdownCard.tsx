// components/planner/BufferBreakdownCard.tsx
import React from "react";
import { ShieldCheck } from "lucide-react";
import { BufferBreakdown } from "@/lib/engine";

interface BufferBreakdownCardProps {
  breakdown: BufferBreakdown;
}

export function BufferBreakdownCard({ breakdown }: BufferBreakdownCardProps) {
  const gateAndProfile =
    breakdown.peak + breakdown.station + breakdown.profileExtra;

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 sm:p-6 shadow-2xl">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">
            Dynamic Safety Buffer
          </p>
          <p className="mt-1 text-2xl font-semibold text-amber-200">
            {breakdown.requiredTotal}
            <span className="ml-1 text-sm font-normal text-slate-500">
              min required
            </span>
          </p>
        </div>
        <ShieldCheck aria-hidden="true" className="size-7 text-emerald-300" />
      </div>

      {/* Progress Breakdown Bar */}
      <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10">
        <span
          className="bg-slate-400 transition-all duration-300"
          style={{
            width: `${(breakdown.base / breakdown.requiredTotal) * 100}%`,
          }}
          title={`Base: ${breakdown.base}m`}
        />
        <span
          className="bg-sky-300 transition-all duration-300"
          style={{
            width: `${(breakdown.weather / breakdown.requiredTotal) * 100}%`,
          }}
          title={`Weather: ${breakdown.weather}m`}
        />
        <span
          className="bg-amber-300 transition-all duration-300"
          style={{
            width: `${(gateAndProfile / breakdown.requiredTotal) * 100}%`,
          }}
          title={`Gate & Profile: ${gateAndProfile}m`}
        />
      </div>

      {/* Breakdown Legend Tokens */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-2 rounded-full bg-slate-400" />
          Base {breakdown.base}m
        </span>
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-2 rounded-full bg-sky-300" />
          Weather {breakdown.weather}m
        </span>
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-2 rounded-full bg-amber-300" />
          Station & Walking {gateAndProfile}m
        </span>
        <span className="ml-auto font-semibold text-slate-200">
          Total {breakdown.requiredTotal}m
        </span>
      </div>
    </div>
  );
}
