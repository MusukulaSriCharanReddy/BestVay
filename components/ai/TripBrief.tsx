// components/ai/TripBrief.tsx — "Your trip in brief": three calm lines (Gemini or template).
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

export interface BriefFacts {
  origin: string;
  destination: string;
  day: string;
  leaveBy?: string | null;
  ride?: string;
  boardingStation?: string;
  alightingStation?: string;
  train?: { name: string; number: string; departs: string; arrives: string; changeAt?: string | null } | null;
  flight?: { from: string; to: string; departs: string } | null;
  rain?: string | null;
  topPlaces?: string[];
}

export function TripBrief({ facts }: { facts: BriefFacts }) {
  const [lines, setLines] = useState<string[] | null>(null);
  const [source, setSource] = useState<"gemini" | "template" | null>(null);
  const key = JSON.stringify(facts);
  const reqId = useRef(0);

  useEffect(() => {
    const id = ++reqId.current;
    setLines(null);
    // small debounce: facts settle (places load, rain check) before we ask
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/ai/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: key,
        });
        const data = await res.json();
        if (id !== reqId.current) return;
        setLines(Array.isArray(data.lines) ? data.lines : []);
        setSource(data.source === "gemini" ? "gemini" : "template");
      } catch {
        if (id === reqId.current) setLines([]);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [key]);

  if (lines && lines.length === 0) return null;

  return (
    <div className="bv-card relative overflow-hidden p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-sm font-black text-ink">
          <Sparkles className="size-4 text-brand-500" />
          Your trip in brief
        </span>
        {source === "gemini" && (
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">Gemini</span>
        )}
      </div>
      {lines ? (
        <ol className="mt-3 space-y-2">
          {lines.map((l, i) => (
            <li
              key={`${i}-${l}`}
              className="bv-row-in flex gap-2.5 text-sm leading-relaxed text-slate-700"
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
              {l}
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-3 space-y-2">
          {[92, 80, 70].map((w) => (
            <div key={w} className="h-3.5 animate-pulse rounded bg-slate-100" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}
    </div>
  );
}
