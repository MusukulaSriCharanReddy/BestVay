// components/motion/HeroScenery.tsx
// Quiet background for the hero: layered hills, a thin rail line and a small
// line-art train gliding across. Low contrast so it never competes with content.
"use client";

import React, { useEffect, useRef } from "react";

function TrainArt() {
  // Locomotive + three coaches, outline style. 260 x 30.
  const coach = (x: number) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <rect x="0" y="6" width="58" height="18" rx="3" />
      <rect x="6" y="10" width="9" height="6" rx="1" />
      <rect x="19" y="10" width="9" height="6" rx="1" />
      <rect x="32" y="10" width="9" height="6" rx="1" />
      <rect x="45" y="10" width="7" height="6" rx="1" />
      <circle cx="12" cy="26.5" r="2.2" />
      <circle cx="46" cy="26.5" r="2.2" />
    </g>
  );
  return (
    <svg width="260" height="30" viewBox="0 0 260 30" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      {coach(0)}
      <line x1="58" y1="18" x2="62" y2="18" />
      {coach(62)}
      <line x1="120" y1="18" x2="124" y2="18" />
      {coach(124)}
      <line x1="182" y1="18" x2="186" y2="18" />
      {/* locomotive with a rounded nose, heading right */}
      <g transform="translate(186 0)">
        <path d="M0 6h50c10 0 18 8 20 18H0z" />
        <rect x="8" y="10" width="12" height="6" rx="1" />
        <path d="M40 10h10c4 0 8 3 10 6H40z" />
        <circle cx="12" cy="26.5" r="2.2" />
        <circle cx="50" cy="26.5" r="2.2" />
      </g>
    </svg>
  );
}

export function HeroScenery() {
  const ref = useRef<HTMLDivElement>(null);

  // Feed scroll position to CSS for a gentle parallax (no React re-renders)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.min(window.scrollY, 600);
      el.style.setProperty("--hero-scroll", String(y));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {/* far ridge */}
      <svg
        className="bv-parallax absolute inset-x-0 bottom-0 h-[180px] w-full text-white/[0.05]"
        style={{ ["--depth" as string]: 0.12 }}
        viewBox="0 0 1440 180"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0 120 L120 70 L210 100 L330 40 L450 95 L560 60 L690 110 L820 50 L930 92 L1060 35 L1180 88 L1300 62 L1440 100 V180 H0Z"
        />
      </svg>
      {/* near ridge */}
      <svg
        className="bv-parallax absolute inset-x-0 bottom-0 h-[120px] w-full text-white/[0.06]"
        style={{ ["--depth" as string]: 0.06 }}
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0 90 C160 60 260 80 380 70 S640 40 780 66 S1060 92 1200 70 S1380 58 1440 66 V120 H0Z"
        />
      </svg>

      {/* rail line + sleepers */}
      <div className="absolute inset-x-0 bottom-[22px] h-px bg-white/15" />
      <div
        className="absolute inset-x-0 bottom-[18px] h-[4px] opacity-40"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.18) 0 2px, transparent 2px 14px)" }}
      />

      {/* the train */}
      <div className="bv-scenery-train absolute bottom-[21px] left-0 text-white/30">
        <TrainArt />
      </div>
    </div>
  );
}
