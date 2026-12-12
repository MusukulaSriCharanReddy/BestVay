// app/page.tsx
"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import { UniversalSearchBar, type PickedPlace } from "@/components/navigation/UniversalSearchBar";
import { JourneyBreadcrumbs, type JourneyStage } from "@/components/navigation/JourneyBreadcrumbs";
import { DynamicBufferBar } from "@/components/leg1-feeder/DynamicBufferBar";
import { FeederCardList } from "@/components/leg1-feeder/FeederCardList";
import { TrainScheduleSelector } from "@/components/leg2-trunk/TrainScheduleSelector";
import { PlatformExitNavigator } from "@/components/leg2-trunk/PlatformExitNavigator";
import { FlightAlternativeCard } from "@/components/leg2-trunk/FlightAlternativeCard";
import { DestinationDiscoveryEngine } from "@/components/leg3-discovery/DestinationDiscoveryEngine";
import { LeaveHomeCountdownBanner } from "@/components/banner/LeaveHomeCountdownBanner";
import { LiveTelemetryPulse } from "@/components/telemetry/LiveTelemetryPulse";
import { OfflineVaultBanner } from "@/components/offline/OfflineVaultBanner";
import { TripOutcomeFeedbackModal } from "@/components/feedback/TripOutcomeFeedbackModal";
import { RapidoDesktopModal } from "@/components/modals/RapidoDesktopModal";
import type { ResolvedHub } from "@/lib/geocoding";
import { calculateDynamicSafetyBuffer } from "@/lib/engine/buffer";
import { saveTripLocally } from "@/lib/engine/storage";
import type { BufferBreakdown } from "@/lib/engine/types";
import { roadMinutes } from "@/lib/universal/road";
import { Reveal } from "@/components/motion/Reveal";
import { HeroScenery } from "@/components/motion/HeroScenery";
import { ScrollJourney } from "@/components/motion/ScrollJourney";
import type { CorridorError, CorridorResponse, TrunkTrain } from "@/lib/universal/types";
import { clock24To12, computeLeaveAt, formatClock, formatDay, isValidISODate, localHourKey, todayISO } from "@/lib/universal/dates";
import { AskBar, type AskResult } from "@/components/ai/AskBar";
import { TripBrief, type BriefFacts } from "@/components/ai/TripBrief";
import { Share2, Check, History } from "lucide-react";

type PlaceInput = string | PickedPlace;
const placeName = (p: PlaceInput) => (typeof p === "string" ? p : p.name);

interface RecentTrip {
  from: PlaceInput;
  to: PlaceInput;
  label: string;
}
const RECENT_KEY = "bestvay_recent_trips";

function loadRecent(): RecentTrip[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? raw.slice(0, 5) : [];
  } catch {
    return [];
  }
}
function saveRecent(trip: RecentTrip) {
  try {
    const list = [trip, ...loadRecent().filter((t) => t.label !== trip.label)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage may be disabled */
  }
}

/** ?from=Hampi&to=Puri&date=2026-12-12&fll=15.33,76.46&tll=19.81,85.83 */
function tripUrl(from: PlaceInput, to: PlaceInput, date: string) {
  const qs = new URLSearchParams({ from: placeName(from), to: placeName(to) });
  if (isValidISODate(date)) qs.set("date", date);
  if (typeof from !== "string") qs.set("fll", `${from.lat.toFixed(5)},${from.lng.toFixed(5)}`);
  if (typeof to !== "string") qs.set("tll", `${to.lat.toFixed(5)},${to.lng.toFixed(5)}`);
  return `${window.location.origin}${window.location.pathname}?${qs}`;
}
function readPoint(name: string | null, ll: string | null): PlaceInput | null {
  if (!name) return null;
  const m = ll ? /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(ll) : null;
  return m ? { name, lat: parseFloat(m[1]), lng: parseFloat(m[2]) } : name;
}

export default function Page() {
  // Search inputs — nothing is pre-set; any two places in India work.
  const [originQuery, setOriginQuery] = useState("");
  const [destQuery, setDestQuery] = useState("");
  const [originPick, setOriginPick] = useState<PickedPlace | null>(null);
  const [destPick, setDestPick] = useState<PickedPlace | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [searchError, setSearchError] = useState<{ message: string; field?: "origin" | "destination" } | null>(null);

  // Result of the universal corridor search
  const [corridor, setCorridor] = useState<CorridorResponse | null>(null);

  // Stepper / Tab State
  const [activeStage, setActiveStage] = useState<JourneyStage>("ALL");

  // Travel date ("" until mounted, so server and browser render the same)
  const [travelDate, setTravelDate] = useState("");

  // Weather: forecast sets rain automatically; a manual toggle overrides it
  const [rainForecast, setRainForecast] = useState<{ rainLikely: boolean; probability: number | null; hour: string } | null>(null);
  const [rainOverride, setRainOverride] = useState<boolean | null>(null);
  const isRaining = rainOverride ?? rainForecast?.rainLikely ?? false;

  // Share / recent / places for the brief
  const [copied, setCopied] = useState(false);
  const [recentTrips, setRecentTrips] = useState<RecentTrip[]>([]);
  const [topPlaces, setTopPlaces] = useState<string[]>([]);

  // Constraints
  const [hasHeavyLuggage, setHasHeavyLuggage] = useState(false);
  const [isSeniorOrGroup, setIsSeniorOrGroup] = useState(false);

  // Leg 2
  const [selectedTrainNumber, setSelectedTrainNumber] = useState("");
  const [simulatedDelayMin, setSimulatedDelayMin] = useState(0);
  const [isFlightModeActive, setIsFlightModeActive] = useState(false);
  const [flightClock, setFlightClock] = useState("10:00");

  // Leg 1
  const [selectedFeederId, setSelectedFeederId] = useState("uber_go");

  // Modals
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [rapidoModalOpen, setRapidoModalOpen] = useState(false);

  // Latest travel date for callbacks
  const travelDateRef = useRef("");
  useEffect(() => {
    travelDateRef.current = travelDate;
  }, [travelDate]);

  const handleResolveCorridor = useCallback(
    async (overrideOrigin?: PlaceInput, overrideDest?: PlaceInput) => {
      const typedO = originQuery.trim();
      const typedD = destQuery.trim();
      // Use exact coordinates when the place was picked from suggestions
      const originBody: PlaceInput | "" =
        overrideOrigin ?? (originPick && originPick.name === typedO ? originPick : typedO);
      const destBody: PlaceInput | "" = overrideDest ?? (destPick && destPick.name === typedD ? destPick : typedD);
      const o = originBody ? placeName(originBody).trim() : "";
      const d = destBody ? placeName(destBody).trim() : "";
      if (!o || !d) {
        setSearchError({
          message: "Enter where you're starting from and where you're going.",
          field: !o ? "origin" : "destination",
        });
        return;
      }

      setIsResolving(true);
      setSearchError(null);
      try {
        const res = await fetch("/api/corridor/resolve-hubs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origin: originBody, destination: destBody }),
        });
        const data = (await res.json()) as CorridorResponse | CorridorError;
        if (!res.ok || !data.success) {
          const err = data as CorridorError;
          setSearchError({ message: err.error || "Something went wrong. Please try again.", field: err.field });
          return;
        }
        setCorridor(data);
        setSelectedTrainNumber(data.trains[0]?.number ?? "");
        setSimulatedDelayMin(0);
        setIsFlightModeActive(data.trains.length === 0);
        setActiveStage("ALL");
        setRainOverride(null);
        setRainForecast(null);
        setTopPlaces([]);

        // Remember it + make the address bar shareable
        const label = `${o.split(",")[0]} → ${d.split(",")[0]}`;
        saveRecent({ from: originBody, to: destBody, label });
        setRecentTrips(loadRecent());
        try {
          window.history.replaceState(null, "", tripUrl(originBody, destBody, travelDateRef.current));
        } catch {
          /* ignore */
        }

        requestAnimationFrame(() =>
          document.getElementById("trip-results")?.scrollIntoView({ behavior: "smooth", block: "start" })
        );
      } catch {
        setSearchError({ message: "Couldn't reach the planner. Check your internet connection and try again." });
      } finally {
        setIsResolving(false);
      }
    },
    [originQuery, destQuery, originPick, destPick]
  );

  // On first load: today's date, recent trips, and any shared trip in the URL
  const bootedRef = useRef(false);
  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    setRecentTrips(loadRecent());
    const sp = new URLSearchParams(window.location.search);
    const date = sp.get("date");
    const startDate = isValidISODate(date) && date >= todayISO() ? date : todayISO();
    setTravelDate(startDate);
    travelDateRef.current = startDate;
    const from = readPoint(sp.get("from"), sp.get("fll"));
    const to = readPoint(sp.get("to"), sp.get("tll"));
    if (from && to) {
      setOriginQuery(placeName(from));
      setDestQuery(placeName(to));
      setOriginPick(typeof from === "string" ? null : from);
      setDestPick(typeof to === "string" ? null : to);
      handleResolveCorridor(from, to);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the shared URL's date in step with the picker
  useEffect(() => {
    if (!corridor || !travelDate) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("date", travelDate);
      window.history.replaceState(null, "", url.toString());
    } catch {
      /* ignore */
    }
  }, [travelDate, corridor]);

  const handleAskPlan = useCallback(
    (r: AskResult) => {
      const from: PlaceInput = r.originPoint ?? r.origin;
      const to: PlaceInput = r.destinationPoint ?? r.destination ?? "";
      if (!placeName(to)) return;
      setOriginQuery(placeName(from));
      setDestQuery(placeName(to));
      setOriginPick(typeof from === "string" ? null : from);
      setDestPick(typeof to === "string" ? null : to);
      if (r.date && isValidISODate(r.date) && r.date >= todayISO()) {
        setTravelDate(r.date);
        travelDateRef.current = r.date;
      }
      handleResolveCorridor(from, to);
    },
    [handleResolveCorridor]
  );

  const handleShare = useCallback(async () => {
    if (!corridor) return;
    const from: PlaceInput = originPick && originPick.name === originQuery ? originPick : corridor.origin.query || corridor.origin.name;
    const to: PlaceInput = destPick && destPick.name === destQuery ? destPick : corridor.destination.query || corridor.destination.name;
    const url = tripUrl(from, to, travelDate);
    const title = `BestVay: ${corridor.origin.name.split(",")[0]} → ${corridor.destination.name.split(",")[0]}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
    } catch {
      /* user cancelled share sheet — fall back to copy */
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }, [corridor, originPick, destPick, originQuery, destQuery, travelDate]);

  // ---------- Derived trip state ----------
  const activeTrain: TrunkTrain | null = useMemo(() => {
    if (!corridor) return null;
    return corridor.trains.find((t) => t.number === selectedTrainNumber) ?? corridor.trains[0] ?? null;
  }, [corridor, selectedTrainNumber]);

  const isMountainous = !!corridor && (corridor.origin.isMountainous || corridor.destination.isMountainous);

  // Boarding / alighting stations follow the selected train
  const sourceRailHub: ResolvedHub | null = useMemo(() => {
    if (!corridor) return null;
    if (activeTrain && activeTrain.originLat != null && activeTrain.originLng != null) {
      return {
        code: activeTrain.originHubCode,
        name: activeTrain.originName ?? activeTrain.originHubCode,
        type: "RAIL",
        lat: activeTrain.originLat,
        lng: activeTrain.originLng,
        state: "",
        city: activeTrain.originName ?? "",
        category: corridor.originRail.code === activeTrain.originHubCode ? corridor.originRail.category : undefined,
        distanceKm: activeTrain.boardingDistanceKm ?? corridor.originRail.distanceKm,
      };
    }
    return corridor.originRail;
  }, [corridor, activeTrain]);

  const destRailHub: ResolvedHub | null = useMemo(() => {
    if (!corridor) return null;
    if (activeTrain && activeTrain.destLat != null && activeTrain.destLng != null) {
      return {
        code: activeTrain.destHubCode,
        name: activeTrain.destName ?? activeTrain.destHubCode,
        type: "RAIL",
        lat: activeTrain.destLat,
        lng: activeTrain.destLng,
        state: "",
        city: activeTrain.destName ?? "",
        distanceKm: activeTrain.alightingDistanceKm ?? corridor.destRail.distanceKm,
      };
    }
    return corridor.destRail;
  }, [corridor, activeTrain]);

  const sourceAirHub = corridor?.originAir ?? null;
  const destAirHub = corridor?.destAir ?? null;

  const dynamicBuffer: BufferBreakdown = useMemo(
    () =>
      calculateDynamicSafetyBuffer({
        isRaining,
        isPeak: true,
        trafficDelayMargin: isMountainous ? 15 : 10,
        hasHeavyLuggage,
        isSeniorOrGroup,
        isMajorStation: sourceRailHub?.category === "Major",
        isMountainous,
      }),
    [isRaining, hasHeavyLuggage, isSeniorOrGroup, sourceRailHub?.category, isMountainous]
  );

  // Leg 1 goes to the airport when the traveller chose to fly
  const flying = isFlightModeActive && !!sourceAirHub;
  const firstMileHub: ResolvedHub | null = flying ? sourceAirHub : sourceRailHub;
  const doorstepDistanceKm = firstMileHub?.distanceKm ?? 0;
  const roadTravelDurationMin = roadMinutes(doorstepDistanceKm, isMountainous ? 1.35 : 1);
  const departureClock = flying ? clock24To12(flightClock) : activeTrain?.departureTime ?? null;

  const leaveAt: Date | null = useMemo(() => {
    if (!departureClock || !travelDate) return null;
    if (flying) {
      // report ~2 h before a domestic flight; traffic/luggage buffers are covered by that window
      return computeLeaveAt(travelDate, departureClock, roadTravelDurationMin, 120, 0);
    }
    return computeLeaveAt(travelDate, departureClock, roadTravelDurationMin, dynamicBuffer.requiredTotal, simulatedDelayMin);
  }, [departureClock, flying, travelDate, roadTravelDurationMin, dynamicBuffer.requiredTotal, simulatedDelayMin]);
  const leaveHomeByTime = leaveAt ? formatClock(leaveAt) : null;

  // Forecast for the hour you'd set out. Uses a fixed 30-min buffer so the rain buffer
  // itself never moves the hour we check (no feedback loop).
  const forecastHour = useMemo(() => {
    if (!departureClock || !travelDate) return null;
    const base = computeLeaveAt(travelDate, departureClock, roadTravelDurationMin, flying ? 120 : 30, 0);
    return base ? localHourKey(base) : null;
  }, [departureClock, flying, travelDate, roadTravelDurationMin]);

  useEffect(() => {
    if (!corridor || !forecastHour) {
      setRainForecast(null);
      return;
    }
    let cancelled = false;
    const qs = new URLSearchParams({
      lat: String(corridor.origin.lat),
      lng: String(corridor.origin.lng),
      at: forecastHour,
    });
    fetch(`/api/weather?${qs}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((w) => {
        if (cancelled) return;
        setRainForecast(w?.available ? { rainLikely: !!w.rainLikely, probability: w.probability ?? null, hour: forecastHour } : null);
      })
      .catch(() => !cancelled && setRainForecast(null));
    return () => {
      cancelled = true;
    };
  }, [corridor, forecastHour]);

  const weatherNote = useMemo(() => {
    if (rainOverride === false) return null;
    if (rainOverride === true) return "Rain buffer on · 15 min extra added";
    if (!rainForecast?.rainLikely) return null;
    const hour = rainForecast.hour.slice(11, 16);
    const pct = rainForecast.probability != null ? ` (${rainForecast.probability}%)` : "";
    return `Rain likely around ${hour}${pct} · 15 min extra added`;
  }, [rainOverride, rainForecast]);

  // Keep the latest plan on this device (for the offline vault)
  useEffect(() => {
    if (!corridor) return;
    saveTripLocally({
      id: "active_trip",
      origin: corridor.origin.name,
      destination: corridor.destination.name,
      travelDate: travelDate || todayISO(),
      ticketState: "book",
      trainNumber: activeTrain?.number,
      luggage: hasHeavyLuggage ? "HEAVY_2PLUS" : "BACKPACK",
      passengers: isSeniorOrGroup ? "GROUP" : "SOLO",
      savedAt: new Date().toISOString(),
    });
  }, [corridor, activeTrain?.number, hasHeavyLuggage, isSeniorOrGroup, travelDate]);

  // Facts for the AI trip brief — only things BestVay computed
  const briefFacts: BriefFacts | null = useMemo(() => {
    if (!corridor || !travelDate) return null;
    return {
      origin: corridor.origin.name.split(",")[0],
      destination: corridor.destination.name.split(",")[0],
      day: formatDay(travelDate),
      leaveBy: leaveHomeByTime,
      ride: selectedFeederId === "uber_go" ? "a cab" : selectedFeederId === "ola_prime" ? "a cab" : selectedFeederId === "local_auto" ? "an auto" : "a bus",
      boardingStation: activeTrain?.originName,
      alightingStation: activeTrain?.destName,
      flight:
        flying && sourceAirHub && destAirHub
          ? { from: sourceAirHub.city || sourceAirHub.name, to: destAirHub.city || destAirHub.name, departs: clock24To12(flightClock) }
          : null,
      train: activeTrain && !flying
        ? {
            name: activeTrain.name,
            number: activeTrain.number,
            departs: activeTrain.departureTime,
            arrives: activeTrain.arrivalTime,
            changeAt: activeTrain.changeAt?.name ?? null,
          }
        : null,
      rain: weatherNote,
      topPlaces: topPlaces.slice(0, 3),
    };
  }, [corridor, travelDate, leaveHomeByTime, selectedFeederId, activeTrain, weatherNote, topPlaces, flying, sourceAirHub, destAirHub, flightClock]);

  const originShort = corridor?.origin.name.split(",")[0].trim() || "home";
  const destShort = corridor?.destination.name.split(",")[0].trim() || "your destination";
  const feederName =
    selectedFeederId === "uber_go"
      ? "Uber Go / Sedan"
      : selectedFeederId === "ola_prime"
      ? "Ola Prime"
      : selectedFeederId === "local_auto"
      ? "Auto Rickshaw"
      : "Local bus";

  const showFlight =
    !!corridor &&
    !!sourceAirHub &&
    !!destAirHub &&
    sourceAirHub.code !== destAirHub.code &&
    corridor.crowFlyKm > 150;

  return (
    <main className="min-h-screen bg-page text-ink">
      {/* Hero: header + search card */}
      <div className="bv-hero pb-24">
        <HeroScenery />
        <div className="relative z-40 mx-auto max-w-6xl px-4 sm:px-6">
          <Header onOpenFeedback={() => setFeedbackModalOpen(true)} />
          <div className="bv-enter pb-6 pt-6 sm:pt-10">
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Your whole trip, door to door.
            </h1>
            <p className="mt-1 text-sm text-white/70">
              Any two places in India — we find the station, the train and the best things to do when you land.
            </p>
          </div>
          <div className="bv-enter" style={{ ["--enter-delay" as string]: "80ms" }}>
            <AskBar onPlan={handleAskPlan} />
          </div>
          <div className="bv-enter" style={{ ["--enter-delay" as string]: "140ms" }}>
          <UniversalSearchBar
            originQuery={originQuery}
            destQuery={destQuery}
            onOriginChange={setOriginQuery}
            onDestChange={setDestQuery}
            onPickOrigin={setOriginPick}
            onPickDest={setDestPick}
            onResolve={handleResolveCorridor}
            isResolving={isResolving}
            error={searchError}
            originHub={sourceRailHub}
            originAirHub={sourceAirHub}
            destHub={destRailHub}
            destAirHub={destAirHub}
            isMountainous={isMountainous}
            travelDate={travelDate}
            onTravelDateChange={setTravelDate}
          />
          </div>
        </div>
      </div>

      <div id="trip-results" className={`mx-auto max-w-6xl scroll-mt-4 px-4 pt-12 sm:px-6 ${corridor ? "pb-10 sm:pb-32" : ""}`}>
        {!corridor || !sourceRailHub || !destRailHub || !sourceAirHub || !destAirHub ? (
          <Reveal>
            <EmptyState
              recent={recentTrips}
              onPick={(t) => {
                setOriginQuery(placeName(t.from));
                setDestQuery(placeName(t.to));
                setOriginPick(typeof t.from === "string" ? null : t.from);
                setDestPick(typeof t.to === "string" ? null : t.to);
                handleResolveCorridor(t.from, t.to);
              }}
            />
          </Reveal>
        ) : (
          <>
            <div className="sticky top-0 z-30 -mx-4 bg-page/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
              <JourneyBreadcrumbs
                originName={corridor.origin.name}
                sourceHubCode={sourceRailHub.code}
                destHubCode={destRailHub.code}
                destinationName={corridor.destination.name}
                activeStage={activeStage}
                onSelectStage={setActiveStage}
                trainDelayMin={simulatedDelayMin}
                feederStatus="FEASIBLE"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 pt-3 lg:grid-cols-[minmax(0,1fr)_340px]">
              {/* Trip summary sidebar */}
              <aside className="space-y-4 lg:order-2">
                <div className="bv-enter space-y-4 lg:sticky lg:top-28" style={{ ["--enter-delay" as string]: "150ms" }}>
                  <LeaveHomeCountdownBanner
                    leaveAt={leaveAt}
                    selectedOptionName={feederName}
                    delayMin={simulatedDelayMin}
                    originName={originShort}
                    hubName={flying && sourceAirHub ? sourceAirHub.name : sourceRailHub.name}
                    trainName={
                      flying && sourceAirHub && destAirHub
                        ? `Flight ${sourceAirHub.code} → ${destAirHub.code} · ${clock24To12(flightClock)}`
                        : activeTrain
                        ? `${activeTrain.name} (#${activeTrain.number})`
                        : "—"
                    }
                    weatherNote={weatherNote}
                  >
                    <button
                      type="button"
                      onClick={handleShare}
                      className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm font-bold text-brand-600 transition hover:bg-brand-50"
                    >
                      {copied ? <Check className="size-4" /> : <Share2 className="size-4" />}
                      {copied ? "Link copied" : "Share this trip"}
                    </button>
                  </LeaveHomeCountdownBanner>
                  {!activeTrain && !flying && (
                    <div className="bv-card p-5 text-sm text-slate-600">
                      No train found for this trip — compare the flight option, or try a nearby bigger town.
                    </div>
                  )}
                  <div className="hidden space-y-4 lg:block">
                    {activeTrain && <LiveTelemetryPulse trainNo={activeTrain.number} trainName={activeTrain.name} />}
                    <OfflineVaultBanner
                      currentTripData={{
                        tripDate: new Date().toISOString().split("T")[0],
                        ticketState: "book",
                        origin: corridor.origin.name,
                        destination: corridor.destination.name,
                        activeTrain,
                        topRecommendation: { name: feederName, leaveByTime: leaveHomeByTime },
                      }}
                    />
                  </div>
                </div>
              </aside>

              {/* Main content */}
              <div className="min-w-0 space-y-10 lg:order-1">
                {briefFacts && (
                  <Reveal>
                    <TripBrief facts={briefFacts} />
                  </Reveal>
                )}
                {(activeStage === "ALL" || activeStage === "LEG1") && (
                  <section id="leg1-feeder-section" className="scroll-mt-28 space-y-4">
                    <Reveal>
<SectionTitle
                      step="1"
                      title={flying ? "Get to the airport" : "Get to the station"}
                      subtitle={`${originShort} → ${(firstMileHub ?? sourceRailHub).name} · ${Math.round(doorstepDistanceKm)} km`}
                    />
</Reveal>
                    {activeTrain && leaveHomeByTime && !flying && (
                      <Reveal delay={80}>
                      <DynamicBufferBar
                        buffer={dynamicBuffer}
                        trainDepartureTime={activeTrain.departureTime}
                        trainDelayMin={simulatedDelayMin}
                        roadTravelDurationMin={roadTravelDurationMin}
                        leaveByTime={leaveHomeByTime}
                        isMountainous={isMountainous}
                        isRaining={isRaining}
                        isPeak={true}
                        hasHeavyLuggage={hasHeavyLuggage}
                        isSeniorOrGroup={isSeniorOrGroup}
                        onToggleRain={() => setRainOverride(!isRaining)}
                        onToggleLuggage={() => setHasHeavyLuggage(!hasHeavyLuggage)}
                        onToggleGroup={() => setIsSeniorOrGroup(!isSeniorOrGroup)}
                      />
                      </Reveal>
                    )}
                    <Reveal delay={120}>
<FeederCardList
                      originName={corridor.origin.name}
                      targetHub={firstMileHub ?? sourceRailHub}
                      distanceKm={doorstepDistanceKm}
                      selectedFeederId={selectedFeederId}
                      onSelectFeeder={setSelectedFeederId}
                      requiredBufferMin={flying ? 120 : dynamicBuffer.requiredTotal}
                      trainDepartureTime={departureClock ?? "12:00 PM"}
                      trainDelayMin={simulatedDelayMin}
                      isMountainous={isMountainous}
                    />
</Reveal>
                  </section>
                )}

                {(activeStage === "ALL" || activeStage === "LEG2") && (
                  <section id="leg2-trunk-section" className="scroll-mt-28 space-y-4">
                    <Reveal>
<SectionTitle
                      step="2"
                      title="Your train"
                      subtitle={`${sourceRailHub.code} → ${destRailHub.code} · ${Math.round(corridor.crowFlyKm)} km as the crow flies`}
                    />
</Reveal>
                    <Reveal delay={80}>
<TrainScheduleSelector
                      trains={corridor.trains}
                      sourceHub={sourceRailHub}
                      destHub={destRailHub}
                      selectedTrainNumber={activeTrain?.number ?? ""}
                      onSelectTrain={(t) => {
                        setSelectedTrainNumber(t.number);
                        setIsFlightModeActive(false);
                      }}
                      simulatedDelayMin={simulatedDelayMin}
                      onSimulateDelay={setSimulatedDelayMin}
                      dataNote={corridor.dataNote}
                      travelDate={travelDate}
                    />
</Reveal>
                    {activeTrain && (
                      <Reveal>
                        <PlatformExitNavigator destHub={destRailHub} platform="" hasLuggageDefault={hasHeavyLuggage} />
                      </Reveal>
                    )}
                    {showFlight && (
                      <Reveal>
                      <FlightAlternativeCard
                        sourceAirHub={sourceAirHub}
                        destAirHub={destAirHub}
                        railDoorMin={activeTrain?.doorToDoorMin ?? null}
                        travelDate={travelDate}
                        flightClock={flightClock}
                        onFlightClockChange={setFlightClock}
                        onSelectFlightMode={() => setIsFlightModeActive(!isFlightModeActive)}
                        isFlightModeActive={isFlightModeActive}
                      />
                      </Reveal>
                    )}
                  </section>
                )}

                {(activeStage === "ALL" || activeStage === "LEG3") && (
                  <section id="leg3-discovery-section" className="scroll-mt-28 space-y-4">
                    <Reveal>
<SectionTitle step="3" title={`Explore ${destShort}`} subtitle={`Real places near ${corridor.destination.name}`} />
</Reveal>
                    <DestinationDiscoveryEngine
                      destHub={destRailHub}
                      destinationName={corridor.destination.name}
                      destPoint={{ lat: corridor.destination.lat, lng: corridor.destination.lng }}
                      onTopPlaces={setTopPlaces}
                      arrivalClock={flying ? null : activeTrain?.arrivalTime ?? null}
                    />
                  </section>
                )}
                <div className="space-y-4 lg:hidden">
                  {activeTrain && <LiveTelemetryPulse trainNo={activeTrain.number} trainName={activeTrain.name} />}
                  <OfflineVaultBanner
                    currentTripData={{
                      tripDate: new Date().toISOString().split("T")[0],
                      ticketState: "book",
                      origin: corridor.origin.name,
                      destination: corridor.destination.name,
                      activeTrain,
                      topRecommendation: { name: feederName, leaveByTime: leaveHomeByTime },
                    }}
                  />
                </div>
              </div>
            </div>
            <ScrollJourney startId="trip-results" stops={JOURNEY_STOPS} />
          </>
        )}

        <footer className="mt-14 flex flex-col gap-1 border-t border-slate-200 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="font-black text-ink">bestvay</span> · plan every leg, stress-free
          </span>
          <span>
            Rail data: datameet (CC0) · Airports: OurAirports · Places &amp; maps: © OpenStreetMap contributors
          </span>
        </footer>
      </div>

      <RapidoDesktopModal isOpen={rapidoModalOpen} onClose={() => setRapidoModalOpen(false)} />
      <TripOutcomeFeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        predictedDurationMin={roadTravelDurationMin}
        mode={selectedFeederId}
      />
    </main>
  );
}

const JOURNEY_STOPS = [
  { id: "leg1-feeder-section", label: "Station" },
  { id: "leg2-trunk-section", label: "Train" },
  { id: "leg3-discovery-section", label: "Explore" },
];

function EmptyState({ recent, onPick }: { recent: RecentTrip[]; onPick: (t: RecentTrip) => void }) {
  const steps = [
    { n: "1", t: "Type any two places", d: "A village, a college, an address — anywhere in India." },
    { n: "2", t: "We pick the station & train", d: "Direct trains or one change, ranked by total door-to-door time." },
    { n: "3", t: "Land and explore", d: "When to leave home, how to reach the station, and real places nearby." },
  ];
  return (
    <div className="space-y-4">
      {recent.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <History className="size-3.5" /> Recent
          </span>
          {recent.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => onPick(t)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600 transition hover:border-brand-300 hover:text-brand-600"
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
    <div className="bv-card grid gap-6 p-6 sm:grid-cols-3">
      {steps.map((s) => (
        <div key={s.n} className="flex gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-black text-brand-600">
            {s.n}
          </span>
          <div>
            <p className="font-black text-ink">{s.t}</p>
            <p className="mt-0.5 text-sm text-slate-500">{s.d}</p>
          </div>
        </div>
      ))}
    </div>
    </div>
  );
}

function SectionTitle({ step, title, subtitle }: { step: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-black text-white">
        {step}
      </span>
      <div className="min-w-0">
        <h2 className="text-xl font-black tracking-tight text-ink">{title}</h2>
        <p className="truncate text-sm text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}
