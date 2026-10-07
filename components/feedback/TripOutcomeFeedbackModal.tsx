// components/feedback/TripOutcomeFeedbackModal.tsx
"use client";

import React, { useState } from "react";
import { MessageSquarePlus, Check, X } from "lucide-react";
import { logTripOutcome } from "@/lib/engine/storage";

interface TripOutcomeFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  predictedDurationMin: number;
  mode: string;
}

export function TripOutcomeFeedbackModal({
  isOpen,
  onClose,
  predictedDurationMin,
  mode,
}: TripOutcomeFeedbackModalProps) {
  const [actualMin, setActualMin] = useState(predictedDurationMin);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logTripOutcome({
      timestamp: new Date().toISOString(),
      mode,
      predictedDurationMin,
      actualDurationMin: Number(actualMin),
      trafficVarianceMin: Number(actualMin) - predictedDurationMin,
      isPeak: false,
      isRaining: false,
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d1a2b] p-6 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2 font-semibold">
            <MessageSquarePlus className="size-5 text-amber-300" />
            <h3 id="feedback-title">Report Actual Travel Time (B-09)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300 mb-3">
              <Check className="size-6" />
            </div>
            <p className="font-semibold text-white">Thank You for Your Telemetry!</p>
            <p className="mt-1 text-xs text-slate-400">
              Your feedback helps calibrate future dynamic safety buffers for Ghatkesar.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4 text-xs">
            <p className="text-slate-300">
              Help calibrate the predictive buffer engine. We predicted{" "}
              <strong>{predictedDurationMin} min</strong> for {mode}. How long did your trip actually take?
            </p>

            <label className="flex flex-col gap-1.5 font-medium text-slate-400">
              Actual Door-to-Station Time (Minutes)
              <input
                type="number"
                min="10"
                max="180"
                value={actualMin}
                onChange={(e) => setActualMin(Number(e.target.value))}
                className="rounded-xl border border-white/10 bg-[#091522] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-300"
                required
              />
            </label>

            <p className="text-[11px] text-slate-500">
              * Stored anonymously on your device to refine your local safety buffers.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.04]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#07111f] hover:bg-amber-300 transition"
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
