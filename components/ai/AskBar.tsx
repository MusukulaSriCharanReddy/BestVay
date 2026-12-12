// components/ai/AskBar.tsx — plain-language trip search with grounded destination suggestions.
"use client";

import React, { useState } from "react";
import { Sparkles, ArrowRight, MapPin, X } from "lucide-react";
import { todayISO } from "@/lib/universal/dates";

export interface AskResult {
  origin: string;
  destination?: string;
  destinationPoint?: { name: string; lat: number; lng: number };
  originPoint?: { name: string; lat: number; lng: number };
  date?: string;
}

interface Suggestion {
  name: string;
  description: string;
  distanceKm: number;
  lat: number;
  lng: number;
  imageUrl: string | null;
}

const EXAMPLES = [
  "Weekend from Pune to a waterfall within 300 km",
  "From Ghatkesar to Hampi on 12 Dec",
  "Beach trip from Bengaluru this weekend",
];

export function AskBar({ onPlan }: { onPlan: (r: AskResult) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [ctx, setCtx] = useState<{ origin: { name: string; lat: number; lng: number }; date?: string } | null>(null);

  const ask = async (q = text) => {
    const query = q.trim();
    if (!query || busy) return;
    setBusy(true);
    setMessage(null);
    setSuggestions([]);
    try {
      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: query, today: todayISO() }),
      });
      const data = await res.json();
      if (data.action === "search" && data.intent?.origin && data.intent?.destination) {
        onPlan({ origin: data.intent.origin, destination: data.intent.destination, date: data.intent.date });
      } else if (data.action === "suggest") {
        setCtx({ origin: data.origin, date: data.intent?.date });
        setSuggestions(data.suggestions || []);
        setMessage(data.message || null);
      } else {
        setMessage(data.message || "Tell me where you're starting from and where you'd like to go.");
      }
    } catch {
      setMessage("Couldn't reach the planner. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const choose = (s: Suggestion) => {
    if (!ctx) return;
    onPlan({
      origin: ctx.origin.name,
      originPoint: ctx.origin,
      destination: s.name,
      destinationPoint: { name: s.name, lat: s.lat, lng: s.lng },
      date: ctx.date,
    });
    setSuggestions([]);
    setMessage(null);
  };

  return (
    <div className="mb-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
        className="flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-4 pr-1.5 ring-1 ring-white/15 transition focus-within:bg-white/15 focus-within:ring-white/30"
      >
        <Sparkles className="size-4 shrink-0 text-brand-300" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or describe it: “weekend waterfall trip from Pune”"
          aria-label="Describe your trip"
          className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className="flex h-8 items-center gap-1 rounded-full bg-white px-3 text-xs font-black text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
        >
          {busy ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          ) : (
            <>
              Plan <ArrowRight className="size-3.5" />
            </>
          )}
        </button>
      </form>

      {!message && !suggestions.length && !busy && (
        <div className="bv-noscroll mt-2 flex gap-1.5 overflow-x-auto pl-1 sm:flex-wrap sm:overflow-visible">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setText(ex);
                ask(ex);
              }}
              className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] text-white/60 ring-1 ring-white/10 transition hover:text-white hover:ring-white/25"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {busy && <p className="mt-2 pl-1 text-xs text-white/70">Thinking… finding real places can take a few seconds.</p>}

      {message && (
        <div className="bv-row-in mt-3 rounded-2xl bg-white p-4 shadow-float">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-black text-ink">{message}</p>
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                setMessage(null);
                setSuggestions([]);
              }}
              className="text-slate-400 hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          {suggestions.length > 0 && (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((s, i) => (
                <li key={s.name} className="bv-row-in" style={{ animationDelay: `${i * 60}ms` }}>
                  <button
                    type="button"
                    onClick={() => choose(s)}
                    className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-2 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                  >
                    {s.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.imageUrl} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                        <MapPin className="size-5" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-black text-ink">{s.name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {s.distanceKm} km{s.description ? ` · ${s.description}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
