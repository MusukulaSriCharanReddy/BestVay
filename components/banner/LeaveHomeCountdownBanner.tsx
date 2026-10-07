// components/banner/LeaveHomeCountdownBanner.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Clock, AlertTriangle, CheckCircle2, Navigation } from "lucide-react";

interface LeaveHomeCountdownBannerProps {
  leaveByTimeStr: string | null;
  selectedOptionName: string;
  delayMin: number;
  trainName: string;
}

export function LeaveHomeCountdownBanner({
  leaveByTimeStr,
  selectedOptionName,
  delayMin,
  trainName,
}: LeaveHomeCountdownBannerProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!leaveByTimeStr) {
      setSecondsRemaining(null);
      return;
    }

    // Parse leaveByTimeStr (format: "HH:MM AM" or "HH:MM PM") for today
    function updateCountdown() {
      const now = new Date();
      const parts = leaveByTimeStr!.split(" ");
      if (parts.length < 2) return;
      const [time, meridiem] = parts;
      let [hours, minutes] = time.split(":").map(Number);
      if (meridiem.toUpperCase() === "PM" && hours !== 12) hours += 12;
      if (meridiem.toUpperCase() === "AM" && hours === 12) hours = 0;

      const target = new Date();
      target.setHours(hours, minutes, 0, 0);

      // If target time already passed today by >12h, assume tomorrow
      if (target.getTime() - now.getTime() < -12 * 3600 * 1000) {
        target.setDate(target.getDate() + 1);
      }

      const diffSec = Math.floor((target.getTime() - now.getTime()) / 1000);
      setSecondsRemaining(diffSec);
    }

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [leaveByTimeStr]);

  if (!leaveByTimeStr) return null;

  const isUrgent = secondsRemaining != null && secondsRemaining > 0 && secondsRemaining <= 15 * 60;
  const isExpired = secondsRemaining != null && secondsRemaining <= 0;

  const formatCountdown = (totalSec: number) => {
    if (totalSec <= 0) return "00:00:00";
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  };

  return (
    <div
      className={`mb-6 rounded-3xl border p-5 shadow-2xl transition-all duration-300 ${
        isExpired
          ? "border-red-400/30 bg-red-950/40 text-red-100"
          : isUrgent
          ? "border-amber-400/40 bg-amber-950/40 text-amber-100 animate-pulse"
          : "border-emerald-400/25 bg-emerald-950/30 text-emerald-100"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
              isExpired
                ? "bg-red-500/20 text-red-300"
                : isUrgent
                ? "bg-amber-500/20 text-amber-300"
                : "bg-emerald-500/20 text-emerald-300"
            }`}
          >
            {isExpired ? (
              <AlertTriangle className="size-6" />
            ) : isUrgent ? (
              <Clock className="size-6" />
            ) : (
              <CheckCircle2 className="size-6" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">
                Master Feeder Deadline
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white">
                {selectedOptionName}
              </span>
              {delayMin > 0 && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  +{delayMin}m Train Delay Synced
                </span>
              )}
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
              Leave Ghatkesar by {leaveByTimeStr} IST
            </h2>
            <p className="text-xs text-slate-300/80 mt-0.5">
              Synchronized with {trainName} boarding cutoff at Secunderabad Junction.
            </p>
          </div>
        </div>

        {/* Live Ticking Countdown Clock */}
        <div className="rounded-2xl border border-white/10 bg-black/40 px-5 py-3 text-center sm:text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {isExpired ? "Status" : "Time Remaining"}
          </p>
          <p
            className={`font-mono text-xl font-extrabold sm:text-2xl ${
              isExpired
                ? "text-red-400"
                : isUrgent
                ? "text-amber-300"
                : "text-emerald-300"
            }`}
          >
            {secondsRemaining != null
              ? isExpired
                ? "LEAVE IMMEDIATELY"
                : formatCountdown(secondsRemaining)
              : "Calculating..."}
          </p>
        </div>
      </div>
    </div>
  );
}
