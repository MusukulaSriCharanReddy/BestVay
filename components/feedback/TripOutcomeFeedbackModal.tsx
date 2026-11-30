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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 "
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-card text-slate-800"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2 font-semibold">
            <MessageSquarePlus className="size-5 text-brand-600" />
            <h3 id="feedback-title">Report Actual Travel Time (B-09)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 mb-3">
              <Check className="size-6" />
            </div>
            <p className="font-semibold text-ink">Thank You for Your Telemetry!</p>
            <p className="mt-1 text-xs text-slate-500">
              Your feedback helps us make future time estimates more accurate.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4 text-xs">
            <p className="text-slate-600">
              Help calibrate the predictive buffer engine. We predicted{" "}
              <strong>{predictedDurationMin} min</strong> for {mode}. How long did your trip actually take?
            </p>

            <label className="flex flex-col gap-1.5 font-medium text-slate-500">
              Actual Door-to-Station Time (Minutes)
              <input
                type="number"
                min="10"
                max="180"
                value={actualMin}
                onChange={(e) => setActualMin(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand-500"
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
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600 transition"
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
