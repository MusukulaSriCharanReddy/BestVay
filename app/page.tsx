// app/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { JourneyIntake, type JourneyLocation } from "@/components/intake/JourneyIntake";
import { DoorToDoorComparison } from "@/components/intake/DoorToDoorComparison";
import { TrainTrackerCard, type PnrVerifiedData } from "@/components/train/TrainTrackerCard";
import { TrainSearchList } from "@/components/train/TrainSearchList";
import { FlightSearchList, type FlightOption } from "@/components/airport/FlightSearchList";
import { ConstraintControls } from "@/components/planner/ConstraintControls";
import { BufferBreakdownCard } from "@/components/planner/BufferBreakdownCard";
import { TransitOptionCard } from "@/components/planner/TransitOptionCard";
import { RapidoDesktopModal } from "@/components/modals/RapidoDesktopModal";
import { LeaveHomeCountdownBanner } from "@/components/banner/LeaveHomeCountdownBanner";
import { DoorToDoorItineraryTimeline } from "@/components/itinerary/DoorToDoorItineraryTimeline";
import { InteractiveRouteVisualizer } from "@/components/itinerary/InteractiveRouteVisualizer";
import { LiveTelemetryPulse } from "@/components/telemetry/LiveTelemetryPulse";
import { DelhiArrivalCompanionCard } from "@/components/arrival/DelhiArrivalCompanionCard";
import { MealCateringTracker } from "@/components/catering/MealCateringTracker";
import { OfflineVaultBanner } from "@/components/offline/OfflineVaultBanner";
import { TripOutcomeFeedbackModal } from "@/components/feedback/TripOutcomeFeedbackModal";
import {
  evaluateAllOptions,
  resolveStationGate,
  processTrainDelay,
  saveTripLocally,
  type LuggageType,
  type PassengerType,
  type TransitEvaluationResult,
  type TransitOptionInput,
  type DelayState,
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

const DEFAULT_ORIGIN: JourneyLocation = {
  id: "ghatkesar",
  name: "Ghatkesar (Home)",
  category: "ORIGIN_HYD",
  lat: 17.456,
  lon: 78.682,
  address: "Ghatkesar, Medchal-Malkajgiri, Hyderabad",
};

const DEFAULT_DEST_RAIL: JourneyLocation = {
  id: "ndls",
  name: "New Delhi Railway Station (NDLS)",
  code: "NDLS",
  category: "DESTINATION_DELHI",
  lat: 28.6431,
  lon: 77.2197,
  address: "Paharganj / Ajmeri Gate, New Delhi",
};

const DEFAULT_DEST_AIR: JourneyLocation = {
  id: "del",
  name: "Indira Gandhi International Airport (DEL)",
  code: "DEL",
  category: "AIRPORT",
  lat: 28.5562,
  lon: 77.1,
  address: "Terminal 1/2/3, New Delhi",
};

export default function Page() {
  // Navigation & Location State
  const [origin, setOrigin] = useState<JourneyLocation>(DEFAULT_ORIGIN);
  const [destination, setDestination] = useState<JourneyLocation>(DEFAULT_DEST_RAIL);
  const [mode, setMode] = useState<"RAIL" | "AIR">("RAIL");
  const [tripDate, setTripDate] = useState(tomorrowDate);
  const [ticketState, setTicketState] = useState<"book" | "confirmed">("book");

  // Constraints State
  const [luggage, setLuggage] = useState<LuggageType>("BACKPACK");
  const [passengers, setPassengers] = useState<PassengerType>("SOLO");
  const [isRaining, setIsRaining] = useState(false);

  // Train & PNR State
  const [selectedTrainNumber, setSelectedTrainNumber] = useState("12723");
  const [pnr, setPnr] = useState("4215896321");
  const [pnrData, setPnrData] = useState<PnrVerifiedData | null>(null);
  const [pnrLoading, setPnrLoading] = useState(false);
  const [simulatedDelayMin, setSimulatedDelayMin] = useState(0);
  const [liveTrain, setLiveTrain] = useState<{
    number?: string;
    name?: string;
    platform?: number | string;
    departure?: string;
    status?: string;
    delayMin?: number;
    source?: string;
  } | null>(null);

  // Flight State
  const [selectedFlight, setSelectedFlight] = useState<FlightOption | null>(null);
  const [isDigiYatra, setIsDigiYatra] = useState(true);

  // Feeder Selection State
  const [selectedFeederId, setSelectedFeederId] = useState<string>("uber_go");
  const [liveOptions, setLiveOptions] = useState<TransitOptionInput[]>(
    providersConfig.feeders as TransitOptionInput[]
  );

  // Environment & UI State
  const [weatherSync, setWeatherSync] = useState<{
    source: string;
    ageS: number;
    isRaining: boolean;
  } | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [rapidoModalOpen, setRapidoModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [copiedStation, setCopiedStation] = useState<"SC" | "NDLS" | null>(null);
  const [delayState, setDelayState] = useState<DelayState | null>(null);

  // Active Train Resolution
  const selectedTrain =
    trainsConfig.trains.find((t) => t.number === selectedTrainNumber) ??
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
  const trainSource = liveTrain?.source ?? "NTES / Timetable";

  const resolvedGate = useMemo(
    () => resolveStationGate("SC", platform),
    [platform]
  );

  // PNR Live Verification
  const verifyPnr = async (targetPnr: string) => {
    if (!targetPnr || targetPnr.length !== 10) return;
    try {
      setPnrLoading(true);
      const res = await fetch(`/api/pnr?pnr=${encodeURIComponent(targetPnr)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setPnrData(json.data);
          if (json.data.trainNumber) {
            setSelectedTrainNumber(json.data.trainNumber);
          }
        }
      }
    } catch {
      // Offline fallback
    } finally {
      setPnrLoading(false);
    }
  };

  // Auto-verify default demo PNR on first load if in confirmed state
  useEffect(() => {
    if (ticketState === "confirmed" && pnr.length === 10 && !pnrData) {
      verifyPnr(pnr);
    }
  }, [ticketState]);

  // Process train delay with hysteresis engine (AFR B-01)
  useEffect(() => {
    const rawDelay = Math.max(simulatedDelayMin, liveTrain?.delayMin ?? 0);
    const processed = processTrainDelay(
      {
        delayMin: rawDelay,
        fetchedAt: new Date(),
        confidence: "HIGH",
        source: trainSource,
      },
      delayState
    );
    setDelayState(processed);
  }, [simulatedDelayMin, liveTrain?.delayMin, trainSource]);

  // Sync live train running status from backend
  useEffect(() => {
    let active = true;
    async function syncTrain() {
      try {
        const response = await fetch(
          `/api/train?trainNo=${encodeURIComponent(selectedTrainNumber)}&simulatedDelay=${simulatedDelayMin}`,
          { cache: "no-store" }
        );
        if (!response.ok) return;
        const data = await response.json();
        if (!active) return;
        const delayMin = Number(data.data?.delayMin ?? data.delayMin ?? 0);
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
      } catch {
        // Retain current state
      }
    }
    void syncTrain();
    return () => {
      active = false;
    };
  }, [selectedTrainNumber, selectedTrain, simulatedDelayMin]);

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

  // Sync live weather and dynamic multi-modal route durations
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
          source: data.meta?.source ?? "Open-Meteo Live",
          ageS: Number.isFinite(Number(data.meta?.age_s)) ? Number(data.meta.age_s) : 0,
          isRaining: raining,
        });
      } catch {
        // Fallback default
      }
    }

    async function syncDurations() {
      const destLat = mode === "AIR" ? 17.2403 : resolvedGate.lat; // RGIA vs SC
      const destLon = mode === "AIR" ? 78.4294 : resolvedGate.lon;
      const modes = ["car", "auto", "bike", "bus", "mmts"] as const;

      const updates = await Promise.all(
        modes.map(async (m) => {
          try {
            const response = await fetch(
              `/api/route?mode=${m}&originLat=${origin.lat}&originLon=${origin.lon}&destLat=${destLat}&destLon=${destLon}&raining=${isRaining}`,
              { cache: "no-store" }
            );
            if (!response.ok) return null;
            const data = await response.json();
            const duration = Number(data.data?.duration_min ?? data.duration_min);
            const fare = Number(data.data?.estimated_fare_inr);
            const wait = Number(data.data?.pickup_wait_min);
            return Number.isFinite(duration) && duration > 0
              ? { mode: m, duration, fare, wait }
              : null;
          } catch {
            return null;
          }
        })
      );

      if (!active) return;
      const durationByMode = new Map(
        updates.filter(Boolean).map((u) => [u!.mode, u!])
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
              : option.mode === "BUS"
              ? "bus"
              : option.mode === "MMTS"
              ? "mmts"
              : null;

          const updated = routeMode ? durationByMode.get(routeMode) : undefined;
          if (updated) {
            return {
              ...option,
              durationMin: updated.duration,
              fareInr: updated.fare || option.fareInr,
              pickupWaitMin: updated.wait || option.pickupWaitMin,
            };
          }
          return option;
        })
      );
    }

    void syncWeather();
    void syncDurations();
    return () => {
      active = false;
    };
  }, [origin.lat, origin.lon, mode, resolvedGate.lat, resolvedGate.lon, isRaining]);

  // Feasibility evaluation
  const evaluation = useMemo(() => {
    const plannedDate = new Date(
      `${tripDate}T${timeTo24Hour(
        mode === "AIR"
          ? selectedFlight?.departureTime || "06:00 AM"
          : activeTrain.refArrival
      )}`
    );

    const effectiveDelay =
      mode === "RAIL" ? delayState?.effectiveDelayMin ?? simulatedDelayMin : 0;
    plannedDate.setMinutes(plannedDate.getMinutes() + effectiveDelay);

    // If Air, adjust for airport terminal buffer (DigiYatra 75m vs Standard 120m)
    if (mode === "AIR") {
      const airportTerminalBuffer = isDigiYatra ? 75 : 120;
      plannedDate.setMinutes(plannedDate.getMinutes() - airportTerminalBuffer);
    }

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
        lat: mode === "AIR" ? 17.2403 : resolvedGate.lat,
        lon: mode === "AIR" ? 78.4294 : resolvedGate.lon,
        name: mode === "AIR" ? "RGIA Departure Ramp" : resolvedGate.gateName,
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
    delayState?.effectiveDelayMin,
    activeTrain,
    resolvedGate,
    mode,
    selectedFlight,
    isDigiYatra,
  ]);

  // Selected Feeder resolution
  const activeSelectedFeeder = useMemo(() => {
    const found = evaluation.results.find((r) => r.id === selectedFeederId);
    if (found && found.status !== "DISQUALIFIED") return found;
    // Fallback to top feasible recommendation
    return (
      evaluation.results.find((r) => r.badges.includes("FASTEST") && r.status === "FEASIBLE") ||
      evaluation.results.find((r) => r.status === "FEASIBLE") ||
      evaluation.results[0] ||
      null
    );
  }, [evaluation, selectedFeederId]);

  // Persist trip locally and synchronize to backend
  useEffect(() => {
    saveTripLocally({
      id: "active_trip",
      origin: origin.name,
      destination: destination.name,
      travelDate: tripDate,
      ticketState,
      pnr,
      trainNumber: selectedTrainNumber,
      luggage,
      passengers,
      savedAt: new Date().toISOString(),
    });

    // Sync to backend trips API
    void fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "active_trip",
        pnr,
        origin: origin.name,
        destination: destination.name,
        mode,
        travelDate: tripDate,
        departureTime: mode === "RAIL" ? activeTrain.departure : selectedFlight?.departureTime,
        selectedFeeder: activeSelectedFeeder?.name,
        leaveHomeBy: activeSelectedFeeder?.leaveByTime,
        gate: resolvedGate.gateName,
        platformOrTerminal: mode === "RAIL" ? `Platform ${platform}` : selectedFlight?.terminal,
        passengers: passengers === "SOLO" ? 1 : 3,
        luggage,
      }),
    }).catch(() => {});
  }, [
    origin.name,
    destination.name,
    tripDate,
    ticketState,
    pnr,
    selectedTrainNumber,
    luggage,
    passengers,
    mode,
    activeTrain.departure,
    selectedFlight?.departureTime,
    selectedFlight?.terminal,
    activeSelectedFeeder?.name,
    activeSelectedFeeder?.leaveByTime,
    resolvedGate.gateName,
    platform,
  ]);

  const copyStationCode = async (code: "SC" | "NDLS") => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedStation(code);
      window.setTimeout(
        () => setCopiedStation((curr) => (curr === code ? null : curr)),
        2000
      );
    } catch {
      // Ignore
    }
  };

  const handleBook = (result: TransitEvaluationResult) => {
    if (result.provider === "Rapido" && isDesktop) {
      setRapidoModalOpen(true);
      return;
    }
    window.open(result.bookingAction.url, "_blank", "noopener,noreferrer");
  };

  return (
    <main className="min-h-screen bg-[#07111f] text-slate-100 transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Header onOpenFeedback={() => setFeedbackModalOpen(true)} />

        {/* Real-time SSE Telemetry Pulse Monitor */}
        <div className="mt-5">
          <LiveTelemetryPulse
            trainNo={selectedTrainNumber}
            onLiveDelayReceived={(delay) => {
              if (delay > 0 && simulatedDelayMin === 0) {
                // Keep simulated sync clean
              }
            }}
          />
        </div>

        {/* Offline Vault Indicator & 1-Click Snapshot */}
        <div className="mt-4">
          <OfflineVaultBanner
            currentTripData={{
              tripDate,
              ticketState,
              activeTrain,
              topRecommendation: activeSelectedFeeder,
              evaluation,
            }}
          />
        </div>

        {/* Master "Leave Home By" Live Countdown Banner */}
        <LeaveHomeCountdownBanner
          leaveByTimeStr={activeSelectedFeeder?.leaveByTime ?? null}
          selectedOptionName={activeSelectedFeeder?.name ?? "Uber Go"}
          delayMin={mode === "RAIL" ? delayState?.effectiveDelayMin ?? simulatedDelayMin : 0}
          trainName={mode === "RAIL" ? activeTrain.name : `${selectedFlight?.airline ?? "Flight"} (${selectedFlight?.flightNumber ?? "RGIA"})`}
        />

        {/* Main 2-Column Responsive Workspace */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Intake, Train/Flight Selection, Logistics */}
          <section className="flex flex-col gap-6">
            {/* Interactive Journey Intake */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <JourneyIntake
                origin={origin}
                onOriginChange={setOrigin}
                destination={destination}
                onDestinationChange={setDestination}
                mode={mode}
                onModeChange={(m) => {
                  setMode(m);
                  if (m === "AIR") {
                    setDestination(DEFAULT_DEST_AIR);
                  } else {
                    setDestination(DEFAULT_DEST_RAIL);
                  }
                }}
                tripDate={tripDate}
                onTripDateChange={setTripDate}
                ticketState={ticketState}
                onTicketStateChange={setTicketState}
                pnr={pnr}
                onPnrChange={setPnr}
                onVerifyPnr={verifyPnr}
                pnrLoading={pnrLoading}
              />

              {/* Mode-Specific Content */}
              {mode === "RAIL" ? (
                ticketState === "book" ? (
                  <div className="mt-5 space-y-4">
                    <TrainSearchList
                      trains={trainsConfig.trains}
                      selectedTrainNumber={selectedTrainNumber}
                      onSelectTrain={setSelectedTrainNumber}
                      travelDate={tripDate}
                    />
                    <DoorToDoorComparison
                      tripDate={tripDate}
                      onCopyStationCode={copyStationCode}
                      copiedStation={copiedStation}
                      activeMode={mode}
                      onModeSelect={setMode}
                    />
                  </div>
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
                    pnrData={pnrData}
                  />
                )
              ) : (
                <div className="mt-5 space-y-4">
                  <FlightSearchList
                    selectedFlightId={selectedFlight?.id || ""}
                    onSelectFlight={setSelectedFlight}
                    isDigiYatra={isDigiYatra}
                    onToggleDigiYatra={setIsDigiYatra}
                    travelDate={tripDate}
                  />
                  <DoorToDoorComparison
                    tripDate={tripDate}
                    onCopyStationCode={copyStationCode}
                    copiedStation={copiedStation}
                    activeMode={mode}
                    onModeSelect={setMode}
                  />
                </div>
              )}
            </div>

            {/* Constraints Control */}
            <ConstraintControls
              luggage={luggage}
              onLuggageChange={setLuggage}
              passengers={passengers}
              onPassengersChange={setPassengers}
              isRaining={isRaining}
              onToggleWeather={() => setIsRaining(!isRaining)}
            />

            {/* Interactive Route & Gate Schematic Visualizer */}
            <InteractiveRouteVisualizer
              originName={origin.name}
              destinationName={destination.name}
              mode={mode}
              feederName={activeSelectedFeeder?.name || "Uber Go"}
              gateName={resolvedGate.gateName}
              platform={platform}
              isRaining={isRaining}
            />
          </section>

          {/* Right Column: Dynamic Buffer, Feeder Selection & Complete Itinerary */}
          <section className="flex flex-col gap-6">
            {/* Dynamic Safety Buffer Card */}
            <BufferBreakdownCard breakdown={evaluation.breakdown} />

            {/* Feeder Transit Options List (Selectable) */}
            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border border-amber-400/20">
                    Multimodal Feeder Fleet
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-white">
                    Select Your Feeder Ride
                  </h3>
                  <p className="text-xs text-slate-400">
                    Click any option to select and synchronize the master departure banner.
                  </p>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                  {evaluation.results.length} options evaluated
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {evaluation.results.map((result) => (
                  <TransitOptionCard
                    key={result.id}
                    result={result}
                    isSelected={activeSelectedFeeder?.id === result.id}
                    onSelect={(res) => setSelectedFeederId(res.id)}
                    onBook={handleBook}
                  />
                ))}
              </div>
            </div>

            {/* Synchronized Door-to-Door Itinerary Timeline */}
            <DoorToDoorItineraryTimeline
              originName={origin.name}
              destinationName={destination.name}
              mode={mode}
              selectedFeeder={activeSelectedFeeder}
              trainName={activeTrain.name}
              trainNumber={activeTrain.number}
              platform={platform}
              gateName={resolvedGate.gateName}
              departureTime={mode === "RAIL" ? activeTrain.departure : selectedFlight?.departureTime}
              delayMin={mode === "RAIL" ? delayState?.effectiveDelayMin ?? simulatedDelayMin : 0}
              flightNumber={selectedFlight?.flightNumber}
              airline={selectedFlight?.airline}
              terminal={selectedFlight?.terminal}
              isDigiYatra={isDigiYatra}
            />

            {/* Delhi Arrival Companion Card */}
            <DelhiArrivalCompanionCard platform={platform} />

            {/* Meal Catering Tracker (if Rail) */}
            {mode === "RAIL" && <MealCateringTracker pnr={pnr} />}
          </section>
        </div>

        {/* Enterprise Advisory Notice */}
        <aside className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-4 text-xs leading-relaxed text-slate-400 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              <strong className="text-amber-300">Enterprise Logistics Notice:</strong>{" "}
              Live road travel durations, NTES railway status, and DigiYatra security metrics are evaluated dynamically. Buffers are tuned to prevent missed departures on the Hyderabad corridor.
            </p>
            <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
              Live Data Exchange Active
            </span>
          </div>
        </aside>

        {/* Footer */}
        <footer className="mt-6 flex flex-col gap-2 border-t border-white/10 py-5 text-center text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <span>
            BestVay: Door-to-Door Multimodal Journey Planner · Zero-PII Offline Vault
          </span>
          <span aria-live="polite">
            Live telemetry sync: {weatherSync?.source ?? "Open-Meteo"} · Rain:{" "}
            {isRaining ? "Yes (+15m)" : "Clear"}
          </span>
        </footer>
      </div>

      <RapidoDesktopModal
        isOpen={rapidoModalOpen}
        onClose={() => setRapidoModalOpen(false)}
      />

      <TripOutcomeFeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        predictedDurationMin={activeSelectedFeeder?.durationMin ?? 45}
        mode={activeSelectedFeeder?.name ?? "Uber Go"}
      />
    </main>
  );
}
