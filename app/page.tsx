"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { JourneyIntake } from "@/components/intake/JourneyIntake";
import { DoorToDoorComparison } from "@/components/intake/DoorToDoorComparison";
import { TrainTrackerCard } from "@/components/train/TrainTrackerCard";
import { ConstraintControls } from "@/components/planner/ConstraintControls";
import { BufferBreakdownCard } from "@/components/planner/BufferBreakdownCard";
import { TransitOptionCard } from "@/components/planner/TransitOptionCard";
import { RapidoDesktopModal } from "@/components/modals/RapidoDesktopModal";
import {
  evaluateAllOptions,
  resolveStationGate,
  type LuggageType,
  type PassengerType,
  type TransitEvaluationResult,
  type TransitOptionInput,
} from "@/lib/engine";
import trainsConfig from "@/config/trains.json";
import providersConfig from "@/config/providers.json";

function tomorrowDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().split("T")[0];
}

function timeTo24Hour(value: string) {
  const [clock, meridiem] = value.split(" ");
  let [hours, minutes] = clock.split(":").map(Number);
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`;
}

export default function Page() {
  const [tripDate, setTripDate] = useState(tomorrowDate);
  const [ticketState, setTicketState] = useState<"book" | "confirmed">("book");
  const [luggage, setLuggage] = useState<LuggageType>("BACKPACK");
  const [passengers, setPassengers] = useState<PassengerType>("SOLO");
  const [isRaining, setIsRaining] = useState(false);
  const [pnr, setPnr] = useState("");
  const [liveOptions, setLiveOptions] = useState<TransitOptionInput[]>(
    providersConfig.feeders as TransitOptionInput[]
  );
  const [weatherSync, setWeatherSync] = useState<{
    source: string;
    ageS: number;
    isRaining: boolean;
  } | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [rapidoModalOpen, setRapidoModalOpen] = useState(false);
  const [copiedStation, setCopiedStation] = useState<"SC" | "NDLS" | null>(null);
  const [simulatedDelayMin, setSimulatedDelayMin] = useState(0);
  const [selectedTrainNumber, setSelectedTrainNumber] = useState("12723");
  const [liveTrain, setLiveTrain] = useState<{
    number?: string;
    name?: string;
    platform?: number | string;
    departure?: string;
    status?: string;
    delayMin?: number;
    source?: string;
  } | null>(null);

  const selectedTrain =
    trainsConfig.trains.find((train) => train.number === selectedTrainNumber) ??
    trainsConfig.trains[0];

  const activeTrain = liveTrain
    ? {
        ...selectedTrain,
        number: liveTrain.number ?? selectedTrain.number,
        name: liveTrain.name ?? selectedTrain.name,
        departure: liveTrain.departure ?? selectedTrain.departure,
      }
    : selectedTrain;

  const platform =
    liveTrain?.platform != null
      ? String(liveTrain.platform)
      : selectedTrain.defaultPlatform || "1";
  const trainStatus = liveTrain?.status ?? "ON_TIME";
  const trainSource = liveTrain?.source ?? "Lookup Table / Cached";

  const resolvedGate = useMemo(
    () => resolveStationGate("SC", platform),
    [platform]
  );

  // Sync train live status
  useEffect(() => {
    let active = true;
    async function syncTrain() {
      try {
        const response = await fetch(
          `/api/train?trainNo=${encodeURIComponent(selectedTrainNumber)}`,
          { cache: "no-store" }
        );
        if (!response.ok) throw new Error("API unavailable");
        const data = await response.json();
        if (!active) return;
        const delayMin = Number(
          data.data?.delayMin ?? data.delayMin ?? 0
        );
        const normalizedStatus = String(
          data.data?.status ?? data.status ?? (delayMin > 0 ? "DELAYED" : "ON_TIME")
        ).toUpperCase();

        setLiveTrain({
          number: String(data.data?.trainNumber ?? selectedTrainNumber),
          name: data.data?.trainName ?? selectedTrain.name,
          platform: data.data?.platform ?? selectedTrain.defaultPlatform,
          departure: data.data?.scheduledDeparture ?? selectedTrain.departure,
          status: normalizedStatus === "DELAYED" ? "DELAYED" : "ON_TIME",
          delayMin: Number.isFinite(delayMin) && delayMin > 0 ? delayMin : 0,
          source: data.meta?.source ?? "NTES / Live",
        });

        if (delayMin > 0) setSimulatedDelayMin(delayMin);
      } catch {
        // Fallback to static timetable
      }
    }
    void syncTrain();
    return () => {
      active = false;
    };
  }, [selectedTrainNumber, selectedTrain]);

  // Viewport detection
  useEffect(() => {
    const updateViewport = () =>
      setIsDesktop(
        window.innerWidth >= 768 &&
          !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
      );
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  // Sync weather and duration estimates
  useEffect(() => {
    let active = true;

    async function syncWeather() {
      try {
        const response = await fetch("/api/weather", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (!active) return;
        const raining = Boolean(data.data?.is_raining ?? data.is_raining);
        setIsRaining(raining);
        setWeatherSync({
          source: data.meta?.source ?? "Open-Meteo",
          ageS: Number.isFinite(Number(data.meta?.age_s)) ? Number(data.meta.age_s) : 0,
          isRaining: raining,
        });
      } catch {
        // Keep planner usable with defaults
      }
    }

    async function syncDurations() {
      const modes = ["car", "auto", "bike"] as const;
      const updates = await Promise.all(
        modes.map(async (mode) => {
          try {
            const response = await fetch(`/api/route?mode=${mode}`, {
              cache: "no-store",
            });
            if (!response.ok) return null;
            const data = await response.json();
            const duration = Number(data.data?.duration_min ?? data.duration_min);
            return Number.isFinite(duration) && duration > 0
              ? { mode, duration }
              : null;
          } catch {
            return null;
          }
        })
      );
      if (!active) return;
      const durationByMode = new Map(
        updates.filter(Boolean).map((u) => [u!.mode, u!.duration])
      );
      setLiveOptions(
        (providersConfig.feeders as TransitOptionInput[]).map((option) => {
          const routeMode =
            option.mode === "CAB"
              ? "car"
              : option.mode === "AUTO"
              ? "auto"
              : option.mode === "BIKE"
              ? "bike"
              : null;
          const duration = routeMode
            ? durationByMode.get(routeMode)
            : undefined;
          return duration ? { ...option, durationMin: duration } : option;
        })
      );
    }

    void syncWeather();
    void syncDurations();
    return () => {
      active = false;
    };
  }, []);

  // Feasibility evaluation
  const evaluation = useMemo(() => {
    const plannedDate = new Date(
      `${tripDate}T${timeTo24Hour(activeTrain.refArrival)}`
    );
    plannedDate.setMinutes(plannedDate.getMinutes() + simulatedDelayMin);
    const planningTime = new Date(`${tripDate}T04:30:00`);

    return evaluateAllOptions({
      currentTime: planningTime,
      referenceTrainArrival: plannedDate,
      isRaining,
      luggage,
      passengers,
      isDesktop,
      options: liveOptions,
      dropoffCoordinates: {
        lat: resolvedGate.lat,
        lon: resolvedGate.lon,
        name: resolvedGate.gateName,
      },
    });
  }, [
    tripDate,
    isRaining,
    luggage,
    passengers,
    isDesktop,
    liveOptions,
    simulatedDelayMin,
    activeTrain,
    resolvedGate,
  ]);

  async function copyStationCode(code: "SC" | "NDLS") {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedStation(code);
      window.setTimeout(
        () => setCopiedStation((curr) => (curr === code ? null : curr)),
        2000
      );
    } catch {
      // Clipboard fallback
    }
  }

  function handleBook(result: TransitEvaluationResult) {
    if (result.provider === "Rapido" && isDesktop) {
      setRapidoModalOpen(true);
      return;
    }
    window.open(result.bookingAction.url, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-[#07111f] text-slate-100">
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
        <Header />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 items-start py-7">
          {/* Left Column: Intake & Configuration */}
          <section className="flex flex-col gap-6">
            <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 shadow-2xl shadow-black/10 sm:p-6">
              <JourneyIntake
                tripDate={tripDate}
                onTripDateChange={setTripDate}
                ticketState={ticketState}
                onTicketStateChange={setTicketState}
              />

              {ticketState === "book" ? (
                <DoorToDoorComparison
                  tripDate={tripDate}
                  onCopyStationCode={copyStationCode}
                  copiedStation={copiedStation}
                />
              ) : (
                <TrainTrackerCard
                  pnr={pnr}
                  onPnrChange={setPnr}
                  selectedTrainNumber={selectedTrainNumber}
                  onTrainSelect={setSelectedTrainNumber}
                  activeTrain={activeTrain}
                  platform={platform}
                  trainStatus={trainStatus}
                  trainSource={trainSource}
                  simulatedDelayMin={simulatedDelayMin}
                  onDelayChange={setSimulatedDelayMin}
                />
              )}
            </div>

            {/* Feeder Constraints Control */}
            <ConstraintControls
              luggage={luggage}
              onLuggageChange={setLuggage}
              passengers={passengers}
              onPassengersChange={setPassengers}
              isRaining={isRaining}
              onToggleWeather={() => setIsRaining(!isRaining)}
            />
          </section>

          {/* Right Column: Dynamic Buffer & Recommendations */}
          <section className="flex flex-col gap-6">
            <BufferBreakdownCard breakdown={evaluation.breakdown} />

            <div className="rounded-3xl border border-white/10 bg-[#0d1a2b] p-5 sm:p-6 shadow-2xl">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                    Recommended feeders
                  </p>
                  <h2 className="text-xl font-semibold text-white">
                    Get to Secunderabad on time
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Evaluated against your {evaluation.breakdown.requiredTotal}-min dynamic buffer.
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {evaluation.results.length} options checked
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {evaluation.results.map((result) => (
                  <TransitOptionCard
                    key={result.id}
                    result={result}
                    onBook={handleBook}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Advisory Notice Banner (AFR V1-15) */}
        <aside className="mb-5 rounded-2xl border border-amber-300/15 bg-amber-300/[0.05] p-4 text-xs leading-5 text-slate-400">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              <span className="font-semibold text-amber-200">Advisory Notice:</span>{" "}
              Travel times, fares, and platform allocations are calibrated estimates. Buffers account for peak corridor congestion, but always verify live platform announcements at Secunderabad Junction.
            </p>
            <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
              {weatherSync ? "Live Sync Active" : "Lookup Table / Cached"}
            </span>
          </div>
        </aside>

        {/* Footer */}
        <footer className="flex flex-col gap-2 border-t border-white/10 py-5 text-center text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <span>
            BestVay checks time, comfort, luggage fit, and booking access before you leave.
          </span>
          <span aria-live="polite">
            Live sync: {weatherSync?.source ?? "defaults"} (
            {weatherSync?.ageS ?? 0}s ago) • Rain:{" "}
            {weatherSync?.isRaining ? "Yes (+15m)" : "Clear"}
          </span>
        </footer>
      </div>

      <RapidoDesktopModal
        isOpen={rapidoModalOpen}
        onClose={() => setRapidoModalOpen(false)}
      />
    </main>
  );
}
