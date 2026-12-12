// components/banner/LeaveHomeCountdownBanner.tsx
// Trip summary: when to leave home (on the chosen travel date) with a live countdown.
"use client";

import React, { useEffect, useState } from "react";
import { Clock, AlertTriangle, CheckCircle2, Navigation, CloudRain, CalendarDays } from "lucide-react";
import { formatClock, toISODate, todayISO, formatDay } from "@/lib/universal/dates";

interface LeaveHomeCountdownBannerProps {
  /** Exact moment to leave home; null when there is no train to plan around */
  leaveAt: Date | null;
  selectedOptionName: string;
  delayMin: number;
  trainName: string;
  originName?: string;
  hubName?: string;
  /** e.g. "Rain likely around 06:00 (70%) · +15 min added" */
  weatherNote?: string | null;
  children?: React.ReactNode;
}

function countdownParts(totalSec: number): [string, string][] {
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const parts: [string, string][] = [];
  if (d > 0) parts.push([String(d), d === 1 ? "day" : "days"]);
  parts.push([pad(h), "hr"], [pad(m), "min"]);
  if (d === 0) parts.push([pad(s), "sec"]);
  return parts;
}

export function LeaveHomeCountdownBanner({
  leaveAt,
  selectedOptionName,
  delayMin,
  trainName,
  originName = "home",
  hubName = "the station",
  weatherNote,
  children,
}: LeaveHomeCountdownBannerProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const secondsRemaining = leaveAt && now != null ? Math.floor((leaveAt.getTime() - now) / 1000) : null;
  const isExpired = secondsRemaining != null && secondsRemaining <= 0;
  const isUrgent = secondsRemaining != null && secondsRemaining > 0 && secondsRemaining <= 15 * 60;

  const tone = !leaveAt
    ? { ring: "border-slate-200", chip: "bg-slate-100 text-slate-600", text: "text-slate-500", label: "No train" }
    : isExpired
    ? { ring: "border-red-200", chip: "bg-red-50 text-red-700", text: "text-red-600", label: "Time to go" }
    : isUrgent
    ? { ring: "border-orange-200", chip: "bg-orange-50 text-orange-700", text: "text-orange-600", label: "Leaving soon" }
    : { ring: "border-emerald-200", chip: "bg-emerald-50 text-emerald-700", text: "text-emerald-600", label: "On track" };

  const StatusIcon = !leaveAt ? Clock : isExpired ? AlertTriangle : isUrgent ? Clock : CheckCircle2;
  const leaveDayISO = leaveAt ? toISODate(leaveAt) : null;
  const dayLabel = leaveDayISO ? (leaveDayISO === todayISO() ? "Today" : formatDay(leaveDayISO)) : null;

  return (
    <div className={`bv-card overflow-hidden border-t-4 ${tone.ring}`}>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <span className="bv-label">Leave by</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${tone.chip}`}>
            <StatusIcon className="size-3.5" />
            {tone.label}
          </span>
        </div>

        {leaveAt ? (
          <>
            <p className="mt-2 text-4xl font-black tracking-tight text-ink">{formatClock(leaveAt)}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-700">
              <CalendarDays className="size-3.5 text-slate-400" />
              {dayLabel}
            </p>
            <p className="mt-0.5 text-sm text-slate-500">
              {originName} → {hubName}
            </p>
            <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-xs text-slate-500">{isExpired ? "Status" : "Time left"}</p>
              <p className={`mt-0.5 flex items-baseline gap-2 tabular-nums ${tone.text}`}>
                {secondsRemaining == null ? (
                  <span className="text-xl font-black">…</span>
                ) : isExpired ? (
                  <span className="text-xl font-black">Leave now</span>
                ) : (
                  countdownParts(secondsRemaining).map(([n, unit]) => (
                    <span key={unit} className="whitespace-nowrap">
                      <span className="text-xl font-black text-ink">{n}</span>
                      <span className="ml-0.5 text-xs font-bold text-slate-500">{unit}</span>
                    </span>
                  ))
                )}
              </p>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-500">Pick a train to see when to leave home.</p>
        )}

        {weatherNote && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700">
            <CloudRain className="mt-px size-3.5 shrink-0" />
            {weatherNote}
          </p>
        )}
      </div>

      <dl className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <dt className="flex items-center gap-2 text-slate-500">
            <Navigation className="size-4" /> Ride
          </dt>
          <dd className="min-w-0 truncate text-right font-bold text-ink">{selectedOptionName}</dd>
        </div>
        <div className="flex items-start justify-between gap-3 px-5 py-3">
          <dt className="shrink-0 text-slate-500">Train</dt>
          <dd className="min-w-0 text-right font-bold leading-snug text-ink [overflow-wrap:anywhere]">{trainName}</dd>
        </div>
        {delayMin > 0 && (
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <dt className="text-slate-500">Expected delay</dt>
            <dd className="font-bold text-orange-600">+{delayMin} min (included)</dd>
          </div>
        )}
      </dl>
      {children && <div className="border-t border-slate-100 p-3">{children}</div>}
    </div>
  );
}
