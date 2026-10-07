// components/intake/JourneyIntake.tsx
import React from "react";
import { MapPin, Plane } from "lucide-react";

interface JourneyIntakeProps {
  tripDate: string;
  onTripDateChange: (date: string) => void;
  ticketState: "book" | "confirmed";
  onTicketStateChange: (state: "book" | "confirmed") => void;
}

export function JourneyIntake({
  tripDate,
  onTripDateChange,
  ticketState,
  onTicketStateChange,
}: JourneyIntakeProps) {
  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Leg 2 · Long distance
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Your next destination
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Lock in the onward journey before choosing your feeder.
          </p>
        </div>
        <div className="rounded-2xl bg-white/[0.06] p-3 text-slate-300">
          <Plane aria-hidden="true" className="size-6" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-xs font-medium text-slate-400">
          Destination
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#091522] px-3 py-3 text-sm text-slate-100">
            <MapPin aria-hidden="true" className="size-4 text-amber-300" />
            New Delhi (NDLS / DEL)
          </div>
        </label>
        <label className="flex flex-col gap-2 text-xs font-medium text-slate-400">
          Travel date
          <input
            aria-label="Travel date"
            type="date"
            value={tripDate}
            onChange={(event) => onTripDateChange(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#091522] px-3 py-3 text-sm text-slate-100 outline-none focus:border-amber-300"
          />
        </label>
      </div>

      <div
        className="mt-5 flex rounded-xl bg-[#091522] p-1"
        role="group"
        aria-label="Ticket status"
      >
        <button
          type="button"
          onClick={() => onTicketStateChange("book")}
          className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            ticketState === "book"
              ? "bg-amber-400 text-[#07111f]"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Need to Book
        </button>
        <button
          type="button"
          onClick={() => onTicketStateChange("confirmed")}
          className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            ticketState === "confirmed"
              ? "bg-amber-400 text-[#07111f]"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Ticket Already Confirmed
        </button>
      </div>
    </div>
  );
}
