// components/leg3-discovery/DestinationDiscoveryEngine.tsx
"use client";

import React, { useState, useMemo, useDeferredValue, useEffect, useRef } from "react";
import {
  Sparkles,
  MapPin,
  Compass,
  CheckCircle2,
  Sliders,
  Layers,
  Mountain,
  Car,
  Calendar,
} from "lucide-react";
import { ResolvedHub, calculateDistanceKm } from "@/lib/geocoding";
import type {
  NationalPOI,
  NationalCategory,
  NationalGearShop,
  NationalVehicleRental,
} from "@/lib/data/national-pois";

type LivePlace = NationalPOI & { distanceKm?: number; popularity?: number; isLive?: boolean };
import { CategoryFilterChips } from "./CategoryFilterChips";
import { GoogleRadiusMap } from "./GoogleRadiusMap";
import { Reveal } from "@/components/motion/Reveal";
import { Top10Showcase } from "./Top10Showcase";
import { GearRentalLocator } from "./GearRentalLocator";
import { VehicleRentalLocator } from "./VehicleRentalLocator";
import { DayPlanCluster } from "./DayPlanCluster";

interface DestinationDiscoveryEngineProps {
  destHub: ResolvedHub;
  destinationName: string;
  /** The traveller's actual destination (places are centred here, not on the station) */
  destPoint?: { lat: number; lng: number };
  /** Reports the names of the top-ranked places (used by the trip brief) */
  onTopPlaces?: (names: string[]) => void;
}

export function DestinationDiscoveryEngine({
  destHub,
  destinationName,
  destPoint,
  onTopPlaces,
}: DestinationDiscoveryEngineProps) {
  // Map radius: 5–500 km slider (default 10 km)
  const [radiusKm, setRadiusKm] = useState<number>(10);
  // Deferred so the list/pins update smoothly
  const deferredRadiusKm = useDeferredValue(radiusKm);

  // Step 2: 9 Multi-Select Categories ([] represents All / Zero-Click default)
  const [selectedCategories, setSelectedCategories] = useState<NationalCategory[]>([]);

  // Step 6: Day Plan Selected Place IDs (up to 3)
  const [selectedDayPlanIds, setSelectedDayPlanIds] = useState<string[]>([]);

  // Toggles for gear and vehicle sections
  const [showGearExplicit, setShowGearExplicit] = useState<boolean>(false);
  const [showVehicleExplicit, setShowVehicleExplicit] = useState<boolean>(false);

  // Live places for ANY destination (curated + OpenStreetMap), fetched from our API
  const center = useMemo(
    () => ({ lat: destPoint?.lat ?? destHub.lat, lng: destPoint?.lng ?? destHub.lng }),
    [destPoint?.lat, destPoint?.lng, destHub.lat, destHub.lng]
  );
  const cityLabel = (destinationName || destHub.city || destHub.name).split(",")[0].trim();
  // Fetch in buckets: detailed local search up to 30 km, notable sights beyond (up to 500 km)
  const fetchRadius = deferredRadiusKm <= 30 ? 30 : deferredRadiusKm <= 100 ? 100 : deferredRadiusKm <= 250 ? 250 : 500;
  const loadedRef = useRef<{ key: string; buckets: Set<number> }>({ key: "", buckets: new Set() });
  const [pool, setPool] = useState<LivePlace[]>([]);
  const [gearPool, setGearPool] = useState<NationalGearShop[]>([]);
  const [rentalPool, setRentalPool] = useState<NationalVehicleRental[]>([]);
  const [placesStatus, setPlacesStatus] = useState<"loading" | "ready" | "error">("loading");
  const [placesSource, setPlacesSource] = useState("");

  useEffect(() => {
    const key = `${center.lat},${center.lng}`;
    const loaded = loadedRef.current;
    if (loaded.key !== key) {
      // new destination: start fresh
      loadedRef.current = { key, buckets: new Set() };
      setPool([]);
      setGearPool([]);
      setRentalPool([]);
    } else if (loaded.buckets.has(fetchRadius)) {
      return;
    }
    let cancelled = false;
    setPlacesStatus("loading");
    const qs = new URLSearchParams({
      lat: String(center.lat),
      lng: String(center.lng),
      radius: String(fetchRadius),
      city: cityLabel,
    });
    fetch(`/api/destination/places?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        if (cancelled || loadedRef.current.key !== key) return;
        loadedRef.current.buckets.add(fetchRadius);
        // merge with what we already have (local detail + regional sights)
        const merge = <T extends { id: string; name: string }>(prev: T[], next: T[]) => {
          const names = new Set(prev.map((x) => x.name.toLowerCase()));
          return [...prev, ...next.filter((x) => !names.has(x.name.toLowerCase()))];
        };
        setPool((prev) => merge(prev, data.places || []));
        setGearPool((prev) => merge(prev, data.gear || []));
        setRentalPool((prev) => merge(prev, data.rentals || []));
        setPlacesSource(data.source || "");
        setPlacesStatus("ready");
      })
      .catch(() => !cancelled && setPlacesStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [center.lat, center.lng, fetchRadius, cityLabel]);

  // Reset the day plan when the destination changes
  useEffect(() => setSelectedDayPlanIds([]), [center.lat, center.lng]);

  const rankedPlaces = useMemo(() => {
    return pool
      .map((p) => {
        const dist =
          p.distanceKm ?? calculateDistanceKm(center.lat, center.lng, p.coordinates.lat, p.coordinates.lng);
        // Curated places carry a rating; live OSM places carry a popularity signal instead.
        const quality = p.rating > 0 ? 1.2 * p.rating : 1.2 * (4 + Math.min(p.popularity ?? 0, 5) * 0.17);
        const iconic = p.highlights.some((h) => /unesco|world heritage|fort|palace|heritage|waterfall|lake/i.test(h));
        let crowdMod = 0;
        if (!p.isLive && p.crowdStatus === "LOW") crowdMod = 0.25;
        if (!p.isLive && p.crowdStatus === "PEAK") crowdMod = -0.35;
        const rankScore = quality + (iconic ? 0.6 : 0) + crowdMod - dist * 0.07 - (p.trafficDelayMin || 0) * 0.03;
        return { ...p, distanceKm: dist, rankScore: Math.round(rankScore * 100) / 100 };
      })
      .filter((p) => p.distanceKm <= deferredRadiusKm)
      .filter((p) => selectedCategories.length === 0 || selectedCategories.includes(p.category))
      .sort((a, b) => b.rankScore - a.rankScore);
  }, [pool, center.lat, center.lng, deferredRadiusKm, selectedCategories]);

  // Share the top 3 names (only when they actually change)
  const topKey = rankedPlaces.slice(0, 3).map((p) => p.name).join("|");
  useEffect(() => {
    onTopPlaces?.(topKey ? topKey.split("|") : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topKey]);

  // Handle Category Toggle
  const handleToggleCategory = (category: NationalCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  // Handle Day Plan Toggle (up to 3)
  const handleToggleDayPlan = (placeId: string) => {
    setSelectedDayPlanIds((prev) => {
      if (prev.includes(placeId)) {
        return prev.filter((id) => id !== placeId);
      }
      if (prev.length >= 3) {
        // Replace oldest or alert
        return [...prev.slice(1), placeId];
      }
      return [...prev, placeId];
    });
  };

  // Selected Places Objects for Day Plan
  const selectedDayPlaces = useMemo(() => {
    return pool.filter((p) => selectedDayPlanIds.includes(p.id));
  }, [pool, selectedDayPlanIds]);

  const relevantGear = gearPool;
  const relevantRentals = rentalPool;

  const isAdventureSelected = selectedCategories.includes("Outdoor & Adventure");

  return (
    <div className="space-y-6">
      {/* Milestone Arrival Banner */}
      <div className="relative overflow-hidden bv-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 border border-brand-200 ">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                  You’ve arrived
                </span>
                <span className="text-xs text-slate-500">
                  
                </span>
              </div>
              <h2 className="text-xl font-black text-ink mt-1">
                Welcome to {destinationName.split(",")[0]}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Arrival Gateway: {destHub.name} ({destHub.code})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setShowGearExplicit(!showGearExplicit)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
                showGearExplicit
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:text-ink"
              }`}
            >
              Gear Outfitters {relevantGear.length > 0 && `(${relevantGear.length})`}
            </button>
            <button
              type="button"
              onClick={() => setShowVehicleExplicit(!showVehicleExplicit)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
                showVehicleExplicit
                  ? "bg-brand-50 border-brand-300 text-brand-600"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:text-ink"
              }`}
            >
              Vehicle Rentals {relevantRentals.length > 0 && `(${relevantRentals.length})`}
            </button>
          </div>
        </div>
      </div>

      <Reveal>
      {/* Step 2: 9 Category Multi-Select Filters */}
      <div className="bv-card p-5">
        <CategoryFilterChips
          selectedCategories={selectedCategories}
          onToggleCategory={handleToggleCategory}
          onClearAll={() => setSelectedCategories([])}
        />
      </div>
      </Reveal>

      {/* Map explorer with 5–500 km radius */}
      <Reveal>
      <GoogleRadiusMap
        center={center}
        centerLabel={cityLabel}
        radiusKm={radiusKm}
        onRadiusChange={setRadiusKm}
        places={rankedPlaces}
        status={placesStatus}
        selectedDayPlanIds={selectedDayPlanIds}
        onToggleDayPlan={handleToggleDayPlan}
      />
      </Reveal>

      {/* Step 6: Multi-Stop Day Cluster (Mini-Itinerary Optimizer) */}
      <DayPlanCluster
        selectedPlaces={selectedDayPlaces}
        stationCode={destHub.code}
        stationName={destHub.name}
        stationLat={destHub.lat}
        stationLng={destHub.lng}
        onRemovePlace={handleToggleDayPlan}
        onClearPlan={() => setSelectedDayPlanIds([])}
      />

      {/* Step 4: Activity & Outdoor Gear Rental Hub (Active if Adventure selected or toggled) */}
      {(isAdventureSelected || showGearExplicit) && (
        <GearRentalLocator
          gearShops={relevantGear}
          cityName={destinationName.split(",")[0]}
        />
      )}

      {/* Step 5: Local Vehicle Rental Locator */}
      {showVehicleExplicit && (
        <VehicleRentalLocator
          rentals={relevantRentals}
          cityName={destinationName.split(",")[0]}
        />
      )}

      {/* Step 1: Zero-Click Top 10 Attractions Showcase */}
      <Reveal>
      <Top10Showcase
        places={rankedPlaces.slice(0, 10)}
        status={placesStatus}
        source={placesSource}
        cityName={destinationName.split(",")[0]}
        stationCode={destHub.code}
        selectedDayPlanIds={selectedDayPlanIds}
        onToggleDayPlan={handleToggleDayPlan}
      />
      </Reveal>
    </div>
  );
}
