// components/layout/Header.tsx
"use client";

import React from "react";
import { MessageSquarePlus, TrainFront } from "lucide-react";

interface HeaderProps {
  onOpenFeedback?: () => void;
  origin?: string;
  sourceHubName?: string;
  destination?: string;
}

export function Header({ onOpenFeedback }: HeaderProps) {
  return (
    <header className="flex items-center justify-between py-4">
      <a href="#" className="flex items-center gap-2.5" aria-label="BestVay home">
        <span className="flex size-9 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
          <TrainFront aria-hidden="true" className="size-5" />
        </span>
        <span className="text-xl font-black tracking-tight text-white">
          best<span className="text-brand-300">vay</span>
        </span>
      </a>

      <nav className="flex items-center gap-2">
        <a
          href="#leg2-trunk-section"
          className="hidden rounded-lg px-3 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white sm:inline-flex"
        >
          Trains
        </a>
        <a
          href="#leg3-discovery-section"
          className="hidden rounded-lg px-3 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white sm:inline-flex"
        >
          Explore
        </a>
        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/10"
            title="Tell us how long your trip actually took"
          >
            <MessageSquarePlus className="size-4" />
            <span>Feedback</span>
          </button>
        )}
      </nav>
    </header>
  );
}
