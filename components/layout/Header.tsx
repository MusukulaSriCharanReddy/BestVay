// components/layout/Header.tsx
import React from "react";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";

export function Header() {
  return (
    <header className="flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-amber-400 text-[#07111f] shadow-[0_0_28px_rgba(251,191,36,0.18)]">
          <MapPin aria-hidden="true" className="size-6" />
        </div>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight text-white">
              BestVay
            </h1>
            <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Smart trip planner
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <span>Ghatkesar</span>
            <ArrowRight aria-hidden="true" className="size-3" />
            <span>Secunderabad</span>
            <ArrowRight aria-hidden="true" className="size-3" />
            <span>New Delhi</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
        <CalendarDays aria-hidden="true" className="size-4 text-amber-300" />
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Reference time
          </p>
          <p className="text-sm font-medium text-slate-200">
            04:30 AM <span className="text-slate-500">IST</span>
          </p>
        </div>
      </div>
    </header>
  );
}
