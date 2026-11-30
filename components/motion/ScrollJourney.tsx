// components/motion/ScrollJourney.tsx
// A slim rail line fixed at the bottom of the screen. A small train moves along it
// as you scroll through the trip, passing a station dot for each leg.
"use client";

import React, { useEffect, useRef, useState } from "react";

interface Stop {
  /** element id of the section this station stands for */
  id: string;
  label: string;
}

interface ScrollJourneyProps {
  stops: Stop[];
  /** Element whose top marks the start of the journey (the results area) */
  startId: string;
}

const TRACK_W = 520;

function MiniTrain() {
  return (
    <svg width="46" height="16" viewBox="0 0 46 16" aria-hidden="true">
      <rect x="0.5" y="3" width="20" height="9" rx="2" fill="#fff" stroke="#008cff" />
      <rect x="3" y="5" width="4" height="3" rx="0.6" fill="#008cff" />
      <rect x="9" y="5" width="4" height="3" rx="0.6" fill="#008cff" />
      <rect x="15" y="5" width="3.5" height="3" rx="0.6" fill="#008cff" />
      <path d="M22.5 3h14c4.5 0 8 4 8.5 9h-22.5z" fill="#008cff" />
      <path d="M33 5h3.5c2 0 3.8 1.4 4.6 3H33z" fill="#fff" opacity=".9" />
      <circle cx="5" cy="13.5" r="1.6" fill="#051b33" />
      <circle cx="16" cy="13.5" r="1.6" fill="#051b33" />
      <circle cx="27" cy="13.5" r="1.6" fill="#051b33" />
      <circle cx="39" cy="13.5" r="1.6" fill="#051b33" />
    </svg>
  );
}

export function ScrollJourney({ stops, startId }: ScrollJourneyProps) {
  const trainRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [stopPos, setStopPos] = useState<{ id: string; label: string; at: number; passed: boolean }[]>([]);

  useEffect(() => {
    let raf = 0;
    let lastKey = "";

    const measure = () => {
      raf = 0;
      const start = document.getElementById(startId);
      const docH = document.documentElement.scrollHeight;
      const viewH = window.innerHeight;
      if (!start || docH - viewH < 200) {
        setVisible(false);
        return;
      }
      const startY = start.getBoundingClientRect().top + window.scrollY - viewH * 0.5;
      const endY = docH - viewH;
      const span = Math.max(1, endY - startY);
      const progress = Math.min(1, Math.max(0, (window.scrollY - startY) / span));

      // move the train (direct style writes: no re-render per frame)
      const x = progress * TRACK_W;
      if (trainRef.current) trainRef.current.style.transform = `translate3d(${x - 23}px, 0, 0)`;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${progress})`;

      // station dots where each section begins
      const positions = stops
        .map((s) => {
          const el = document.getElementById(s.id);
          if (!el) return null;
          const y = el.getBoundingClientRect().top + window.scrollY - viewH * 0.5;
          const at = Math.min(1, Math.max(0, (y - startY) / span));
          return { id: s.id, label: s.label, at, passed: progress >= at - 0.001 };
        })
        .filter(Boolean) as { id: string; label: string; at: number; passed: boolean }[];
      const key = positions.map((p) => `${p.id}:${p.at.toFixed(3)}:${p.passed}`).join("|");
      if (key !== lastKey) {
        lastKey = key;
        setStopPos(positions);
      }
      setVisible(window.scrollY > startY - viewH * 0.1 && positions.length > 0);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // content height changes (places loading, tabs) -> re-measure
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(document.body);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [stops, startId]);

  return (
    <div
      aria-hidden="true"
      data-visible={visible}
      className="bv-journey pointer-events-none fixed bottom-4 left-1/2 z-40 hidden sm:block"
      style={{ width: TRACK_W + 48 }}
    >
      <div className="rounded-full bg-white/90 px-6 py-3 shadow-card backdrop-blur">
        <div className="relative h-4" style={{ width: TRACK_W }}>
          {/* rail */}
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-slate-200" />
          <div
            ref={fillRef}
            className="absolute inset-x-0 top-1/2 h-[2px] origin-left -translate-y-1/2 rounded-full"
            style={{ background: "linear-gradient(90deg,#53b2fe,#065af3)", transform: "scaleX(0)", transition: "transform 180ms ease-out" }}
          />
          {/* stations */}
          {stopPos.map((s) => (
            <div key={s.id} className="absolute top-1/2" style={{ left: `${s.at * 100}%` }}>
              <span
                data-passed={s.passed}
                className="bv-journey-stop absolute left-0 top-0 block h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-300 bg-white"
              />
              <span
                className={`absolute left-0 top-3 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold transition-colors duration-300 ${
                  s.passed ? "text-brand-600" : "text-slate-400"
                }`}
              >
                {s.label}
              </span>
            </div>
          ))}
          {/* train */}
          <div ref={trainRef} className="absolute -top-[5px] left-0 will-change-transform"
            style={{ transform: "translate3d(-23px,0,0)", transition: "transform 180ms ease-out" }}>
            <MiniTrain />
          </div>
        </div>
        <div className="h-3" />
      </div>
    </div>
  );
}
