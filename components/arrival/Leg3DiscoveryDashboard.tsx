// components/arrival/Leg3DiscoveryDashboard.tsx
"use client";

import React, { useState, useMemo } from "react";
import {
  Compass,
  MapPin,
  CheckCircle2,
  Sparkles,
  Sliders,
  Filter,
  Luggage,
  Calendar,
  Mountain,
  Car,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Layers,
  ArrowRight,
  Landmark,
  Trees,
  Building2,
  ShoppingBag,
  Utensils,
  Check,
  Star,
} from "lucide-react";
import {
  StationCode,
  DiscoveryCategory,
  PointOfInterest,
  GearShop,
  VehicleRentalOption,
} from "@/lib/engine/discoveryTypes";
import {
  STATION_COORDINATES,
  DISCOVERY_CATEGORIES,
  POINTS_OF_INTEREST,
  GEAR_SHOPS,
  VEHICLE_RENTAL_OPTIONS,
} from "@/lib/engine/discoveryData";
import {
  resolveDestinationStation,
  rankPointsOfInterest,
  filterGearShops,
  filterVehicleRentals,
} from "@/lib/engine/discoveryEngine";
import { StationExitNavigator } from "./StationExitNavigator";
import { DraggableRadiusMap } from "./DraggableRadiusMap";
import { AttractionCard } from "./AttractionCard";
import { GearHubSection } from "./GearHubSection";
import { VehicleRentalSection } from "./VehicleRentalSection";
import { MultiStopDayPlanTimeline } from "./MultiStopDayPlanTimeline";

interface Leg3DiscoveryDashboardProps {
  trainNumber?: string;
  trainName?: string;
  initialPlatform?: string;
  originStationName?: string;
  hasLuggageDefault?: boolean;
}

// 7 primary preference categories requested in Step 2
const PRIMARY_CATEGORY_IDS: DiscoveryCategory[] = [
  "NATURE_PARKS",
  "HISTORICAL",
  "MUSEUMS",
  "MARKETS",
  "FOOD_STREETS",
  "SPIRITUAL",
  "OUTDOOR_ADVENTURE",
];

export function Leg3DiscoveryDashboard({
  trainNumber = "12723",
  trainName = "Telangana Express",
  initialPlatform = "1",
  originStationName = "Secunderabad",
  hasLuggageDefault = true,
}: Leg3DiscoveryDashboardProps) {
  // Automatically detects destination station from confirmed Leg 2 train
  const stationCode: StationCode = resolveDestinationStation(trainNumber);
  const stationInfo = STATION_COORDINATES[stationCode];

  // Platform override state
  const [platform, setPlatform] = useState<string>(initialPlatform);

  // Completion & Journey status toggle
  const [hasArrived, setHasArrived] = useState<boolean>(true);

  // Step 3: Radius state (5 to 30 km, default 20 km to encompass premier Delhi attractions)
  const [radiusKm, setRadiusKm] = useState<number>(20);

  // Step 2: Category filter state.
  // Empty array [] indicates "All Categories" (Zero-Click Default View for Step 1 Top 10)
  const [selectedCategories, setSelectedCategories] = useState<DiscoveryCategory[]>([]);

  // Gear & vehicle manual toggle overlays
  const [showGearHubExplicit, setShowGearHubExplicit] = useState<boolean>(false);
  const [showVehicleRentals, setShowVehicleRentals] = useState<boolean>(true);

  // Multi-stop Day Plan selection state (max 3)
  const [selectedPlanPoiIds, setSelectedPlanPoiIds] = useState<string[]>([]);
  const [activePoiId, setActivePoiId] = useState<string | null>(null);

  // Ranking Engine: Evaluates all POIs matching selected categories within radius
  // Automatically ranked by road traffic delay, footfall crowd level, and proximity
  const rankedPois = useMemo(() => {
    return rankPointsOfInterest(
      POINTS_OF_INTEREST,
      selectedCategories,
      stationInfo.lat,
      stationInfo.lon,
      radiusKm
    );
  }, [selectedCategories, stationInfo.lat, stationInfo.lon, radiusKm]);

  // Step 1: Zero-Click Instant Top 10 recommendations
  const top10Pois = useMemo(() => rankedPois.slice(0, 10), [rankedPois]);

  // Count available POIs for each category within active radius
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    PRIMARY_CATEGORY_IDS.forEach((catId) => {
      const matchingInRadius = POINTS_OF_INTEREST.filter((p) => {
        if (p.category !== catId) return false;
        const res = rankPointsOfInterest(
          [p],
          [],
          stationInfo.lat,
          stationInfo.lon,
          radiusKm
        );
        return res.length > 0;
      });
      counts[catId] = matchingInRadius.length;
    });
    return counts;
  }, [stationInfo.lat, stationInfo.lon, radiusKm]);

  // Gear shops (contextually triggered if OUTDOOR_ADVENTURE is selected or toggled)
  const isOutdoorAdventureSelected = selectedCategories.includes("OUTDOOR_ADVENTURE");
  const isGearHubVisible = isOutdoorAdventureSelected || showGearHubExplicit;

  const filteredGearShops = useMemo(() => {
    return filterGearShops(stationInfo.lat, stationInfo.lon, radiusKm, GEAR_SHOPS);
  }, [stationInfo.lat, stationInfo.lon, radiusKm]);

  // Vehicle rentals within radius
  const filteredVehicleRentals = useMemo(() => {
    return filterVehicleRentals(
      stationInfo.lat,
      stationInfo.lon,
      radiusKm,
      VEHICLE_RENTAL_OPTIONS
    );
  }, [stationInfo.lat, stationInfo.lon, radiusKm]);

  // Selected POI objects for day plan
  const selectedPlanPois = useMemo(() => {
    return POINTS_OF_INTEREST.filter((p) => selectedPlanPoiIds.includes(p.id));
  }, [selectedPlanPoiIds]);

  // Category Selection / Refinement
  const handleSelectCategory = (catId: DiscoveryCategory) => {
    setSelectedCategories((prev) => {
      if (prev.length === 1 && prev[0] === catId) {
        // Toggle off back to All
        return [];
      }
      return [catId];
    });
  };

  const handleResetToAll = () => {
    setSelectedCategories([]);
  };

  // Toggle POI in Day Plan
  const togglePoiInPlan = (poi: PointOfInterest) => {
    setSelectedPlanPoiIds((prev) => {
      if (prev.includes(poi.id)) {
        return prev.filter((id) => id !== poi.id);
      }
      if (prev.length >= 3) {
        return prev; // limit to 3
      }
      return [...prev, poi.id];
    });
  };

  const removePoiFromPlan = (poiId: string) => {
    setSelectedPlanPoiIds((prev) => prev.filter((id) => id !== poiId));
  };

  const clearDayPlan = () => {
    setSelectedPlanPoiIds([]);
  };

  // Icon mapping for Step 2 category chips
  const getCategoryIcon = (id: DiscoveryCategory) => {
    switch (id) {
      case "NATURE_PARKS":
        return <Trees className="size-4 shrink-0 text-emerald-400" />;
      case "HISTORICAL":
        return <Landmark className="size-4 shrink-0 text-amber-400" />;
      case "MUSEUMS":
        return <Building2 className="size-4 shrink-0 text-blue-400" />;
      case "MARKETS":
        return <ShoppingBag className="size-4 shrink-0 text-rose-400" />;
      case "FOOD_STREETS":
        return <Utensils className="size-4 shrink-0 text-orange-400" />;
      case "SPIRITUAL":
        return <Sparkles className="size-4 shrink-0 text-cyan-400" />;
      case "OUTDOOR_ADVENTURE":
        return <Mountain className="size-4 shrink-0 text-teal-400" />;
      default:
        return <Compass className="size-4 shrink-0 text-slate-400" />;
    }
  };

  const primaryCategories = DISCOVERY_CATEGORIES.filter((c) =>
    PRIMARY_CATEGORY_IDS.includes(c.id)
  );

  return (
    <div
      id="leg-3-destination-arrival-discovery-engine"
      className="space-y-6"
    >
      {/* =========================================================================
          1. ARRIVAL MILESTONE
          ========================================================================= */}
      <div
        id="arrival-milestone-banner"
        className="relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-r from-[#0b1728] via-[#0e223d] to-[#0b1728] p-5 shadow-2xl backdrop-blur-md sm:p-6"
      >
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 border border-emerald-400/30">
                {hasArrived ? "Milestone Reached" : "En Route to Destination"}
              </span>
              <span className="text-xs text-amber-300 font-semibold">
                Train #{trainNumber} {trainName}
              </span>
            </div>

            {/* Exact Required Milestone Heading */}
            <h2 className="mt-2 text-xl sm:text-2xl font-black text-white tracking-tight">
              Journey Completed — Welcome to New Delhi
            </h2>

            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Arrival from {originStationName} at {stationInfo.fullName} (Platform {platform}). Start exploring Delhi below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              suppressHydrationWarning
              type="button"
              id="simulate-arrival-toggle-btn"
              onClick={() => setHasArrived(!hasArrived)}
              className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition border ${
                hasArrived
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"
                  : "border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20"
              }`}
            >
              <RefreshCw className="size-3.5" />
              <span>{hasArrived ? "Status: Arrived at Terminal" : "Simulate Arrival"}</span>
            </button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-10 -bottom-10 size-48 rounded-full bg-emerald-400/10 blur-3xl" />
      </div>

      {/* Terminal Arrival Station Exit Navigator & Cloakrooms */}
      <StationExitNavigator
        stationCode={stationCode}
        platform={platform}
        onPlatformChange={setPlatform}
        hasLuggageDefault={hasLuggageDefault}
      />

      {/* =========================================================================
          STEPS 1 & 2: INSTANT TOP 10 RECOMMENDATIONS & CATEGORY PREFERENCES (REFINEMENT)
          - Step 1: Zero-click presentation of Top 10 attractions in Delhi
          - Step 2: Shown alongside/directly after Top 10 for instant vibe filtering
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* STEP 1: Main Top 10 Recommendations Column */}
        <div
          id="top-10-attractions-section"
          className="lg:col-span-8 space-y-4 rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
        >
          {/* Section Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 border border-emerald-400/20">
                  Step 1: Instant Top 10 Recommendations
                </span>
                <span className="text-xs text-amber-300 font-semibold">
                  Zero-Click Default View
                </span>
              </div>
              <h3 className="mt-1 text-lg sm:text-xl font-bold text-white">
                {selectedCategories.length === 0
                  ? `Top 10 Tourist Attractions in Delhi`
                  : `Top Recommendations — ${
                      primaryCategories.find((c) => c.id === selectedCategories[0])?.label ?? "Selected Vibe"
                    }`}
              </h3>
              <p className="text-xs text-slate-400">
                Automatically ranked by current road traffic from {stationInfo.name} and real-time off-peak crowd levels.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-300">
                {top10Pois.length} of {rankedPois.length} places (within {radiusKm} km)
              </span>
            </div>
          </div>

          {/* Quick Mobile Category Strip (< lg view) */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            <button
              suppressHydrationWarning
              type="button"
              id="mobile-category-all-btn"
              onClick={handleResetToAll}
              className={`shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                selectedCategories.length === 0
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"
              }`}
            >
              <Sparkles className="size-3.5" />
              <span>All Top 10</span>
            </button>
            {primaryCategories.map((cat) => {
              const isSelected = selectedCategories.includes(cat.id);
              return (
                <button
                  suppressHydrationWarning
                  key={`mobile-${cat.id}`}
                  type="button"
                  id={`mobile-category-chip-${cat.id.toLowerCase()}`}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
                    isSelected
                      ? "border-amber-400/80 bg-amber-400/15 text-amber-300 shadow-sm ring-1 ring-amber-400/40"
                      : "border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {getCategoryIcon(cat.id)}
                  <span>{cat.label}</span>
                  <span className="rounded-md bg-white/10 px-1.5 py-0.2 text-[10px] text-slate-400">
                    {categoryCounts[cat.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Grid of Top 10 Attraction Cards */}
          {top10Pois.length === 0 ? (
            <div className="rounded-2xl border border-white/5 bg-slate-950/40 p-8 text-center text-xs text-slate-400">
              <Compass className="mx-auto size-8 text-slate-500 mb-2" />
              <p className="font-semibold text-slate-300 text-sm">
                No attractions match your active criteria within {radiusKm} km.
              </p>
              <p className="mt-1">
                Try expanding the travel radius in Step 3 or switching category vibes.
              </p>
              <button
                suppressHydrationWarning
                type="button"
                onClick={handleResetToAll}
                className="mt-3 inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm"
              >
                Reset to All Top 10
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {top10Pois.map((poi) => (
                <AttractionCard
                  key={poi.id}
                  poi={poi}
                  isSelectedForPlan={selectedPlanPoiIds.includes(poi.id)}
                  onTogglePlan={togglePoiInPlan}
                  canSelectMore={selectedPlanPoiIds.length < 3}
                />
              ))}
            </div>
          )}
        </div>

        {/* STEP 2: Category Preferences (Refinement) Column (Shown alongside Top 10 on Desktop) */}
        <div
          id="category-preferences-refinement"
          className="lg:col-span-4 space-y-4 rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
        >
          {/* Header */}
          <div className="border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border border-amber-400/20">
                Step 2: Category Preferences
              </span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-white">
              Filter by Vibe & Preference
            </h3>
            <p className="text-xs text-slate-400">
              Want a specific vibe? Select below to instantly repopulate and re-rank the recommendations.
            </p>
          </div>

          {/* Reset / All Attractions Option */}
          <button
            suppressHydrationWarning
            type="button"
            id="category-chip-all"
            onClick={handleResetToAll}
            className={`w-full flex items-center justify-between rounded-2xl border p-3 transition-all duration-200 text-left ${
              selectedCategories.length === 0
                ? "border-amber-400/60 bg-amber-400/[0.1] shadow-md ring-1 ring-amber-400/30"
                : "border-white/5 bg-slate-950/60 text-slate-400 hover:border-white/15 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className={`size-4 ${selectedCategories.length === 0 ? "text-amber-300" : "text-slate-400"}`} />
              <div>
                <span className={`text-xs font-bold block ${selectedCategories.length === 0 ? "text-amber-300" : "text-white"}`}>
                  All Tourist Attractions (Default)
                </span>
                <span className="text-[11px] text-slate-400">
                  Comprehensive Top 10 across all of Delhi
                </span>
              </div>
            </div>
            {selectedCategories.length === 0 && (
              <span className="size-2 rounded-full bg-amber-400" />
            )}
          </button>

          {/* 7 Curated Category Options */}
          <div className="space-y-2">
            {primaryCategories.map((cat) => {
              const isSelected = selectedCategories.includes(cat.id);
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <button
                  suppressHydrationWarning
                  key={cat.id}
                  type="button"
                  id={`category-chip-${cat.id.toLowerCase()}`}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`w-full flex items-center justify-between rounded-2xl border p-3 transition-all duration-200 text-left ${
                    isSelected
                      ? "border-amber-400/60 bg-amber-400/[0.1] shadow-md ring-1 ring-amber-400/30"
                      : "border-white/5 bg-slate-950/60 text-slate-400 hover:border-white/15 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5">{getCategoryIcon(cat.id)}</div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-xs font-bold ${
                            isSelected ? "text-amber-300" : "text-white"
                          }`}
                        >
                          {cat.label}
                        </span>
                        <span className="rounded-md bg-white/[0.08] px-1.5 py-0.2 text-[10px] text-slate-400">
                          {count}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                        {cat.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`size-2 shrink-0 rounded-full ${
                      isSelected ? "bg-amber-400" : "bg-slate-700"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-white/5 bg-slate-950/40 p-3 text-[11px] text-slate-400 flex items-start gap-2">
            <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Selecting any vibe instantly repopulates and re-ranks the Top 10 list on the left with zero delay.
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          STEP 3: DRAGGABLE DISTANCE RADIUS MAP
          - Asks: "How far are you willing to travel?"
          - Draggable boundary circle (5 km to 30 km) centered at arrival station
          - Dynamically filters the places to fit strictly within the selected radius
          ========================================================================= */}
      <DraggableRadiusMap
        stationCode={stationCode}
        radiusKm={radiusKm}
        onRadiusChange={setRadiusKm}
        pois={POINTS_OF_INTEREST}
        selectedPoiId={activePoiId}
        onSelectPoi={(poi) => setActivePoiId(poi.id)}
      />

      {/* Multi-Stop Day Plan Timeline (Mini-Itinerary Builder) */}
      <MultiStopDayPlanTimeline
        selectedPois={selectedPlanPois}
        stationCode={stationCode}
        onRemovePoi={removePoiFromPlan}
        onClearPlan={clearDayPlan}
      />

      {/* Activity & Outdoor Gear Hub (Rent & Buy) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            suppressHydrationWarning
            type="button"
            id="toggle-gear-hub-view-btn"
            onClick={() => setShowGearHubExplicit(!showGearHubExplicit)}
            className="flex items-center gap-2 text-xs font-bold text-teal-300 hover:text-white transition"
          >
            <Mountain className="size-4 text-teal-400" />
            <span>
              {isGearHubVisible
                ? "Outdoor Gear & Outfitter Hubs (Active)"
                : "Need Trekking Gear? View Rental & Buy Hubs"}
            </span>
            {showGearHubExplicit ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </button>
        </div>

        {isGearHubVisible && (
          <GearHubSection
            gearShops={filteredGearShops}
            radiusKm={radiusKm}
          />
        )}
      </div>

      {/* Local Vehicle Rental Hubs (Cars & Scooters) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            suppressHydrationWarning
            type="button"
            id="toggle-vehicle-rentals-view-btn"
            onClick={() => setShowVehicleRentals(!showVehicleRentals)}
            className="flex items-center gap-2 text-xs font-bold text-sky-300 hover:text-white transition"
          >
            <Car className="size-4 text-sky-400" />
            <span>
              {showVehicleRentals
                ? "Self-Drive Vehicle Rentals (Active)"
                : "Looking for Self-Drive? View Rental Hubs"}
            </span>
            {showVehicleRentals ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </button>
        </div>

        {showVehicleRentals && (
          <VehicleRentalSection
            rentals={filteredVehicleRentals}
            radiusKm={radiusKm}
          />
        )}
      </div>
    </div>
  );
}
