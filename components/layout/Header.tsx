// components/layout/Header.tsx
"use client";

import React, { useState, useEffect } from "react";
import { ArrowRight, CalendarDays, MapPin, Moon, Sun, MessageSquarePlus } from "lucide-react";

interface HeaderProps {
  onOpenFeedback?: () => void;
}

export function Header({ onOpenFeedback }: HeaderProps) {
  const [isLightMode, setIsLightMode] = useState(false);

  useEffect(() => {
    // Check initial dark mode preference
    if (typeof document !== "undefined") {
      const isLight = document.documentElement.classList.contains("light");
      setIsLightMode(isLight);
    }
  }, []);

  const toggleTheme = () => {
    if (typeof document === "undefined") return;
    const nextLight = !isLightMode;
    setIsLightMode(nextLight);
    if (nextLight) {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
  };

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

      <div className="flex flex-wrap items-center gap-3">
        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-amber-300 hover:text-white transition"
            title="Report actual duration"
          >
            <MessageSquarePlus className="size-4 text-amber-300" />
            <span className="hidden sm:inline">Feedback</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="flex items-center justify-center size-10 rounded-2xl border border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-300 hover:text-white transition"
          aria-label="Toggle light and dark mode"
        >
          {isLightMode ? (
            <Moon className="size-4 text-amber-300" />
          ) : (
            <Sun className="size-4 text-amber-300" />
          )}
        </button>

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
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
      </div>
    </header>
  );
}
