// components/leg3-discovery/Top10Showcase.tsx
"use client";

import React, { useState } from "react";
import {
  Sparkles,
  MapPin,
  Clock,
  AlertCircle,
  Star,
  Plus,
  Check,
  Camera,
  ChevronLeft,
  ChevronRight,
  X,
  ImageIcon,
} from "lucide-react";
import { NationalPOI } from "@/lib/data/national-pois";

interface Top10ShowcaseProps {
  places: (NationalPOI & { isLive?: boolean })[];
  cityName: string;
  status?: "loading" | "ready" | "error";
  source?: string;
  stationCode: string;
  selectedDayPlanIds: string[];
  onToggleDayPlan: (placeId: string) => void;
}

/** Drop pronunciation / native-script asides like "(Kannada: [hɐmpe])" from Wikipedia text */
function cleanDescription(text: string) {
  return text
    .replace(/\s*\([^()]*(?:\[|[\u0250-\u02AF\u0900-\u0DFF]|listen|pronounced)[^()]*\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .trim();
}

export function Top10Showcase({
  places,
  status = "ready",
  source = "",
  cityName,
  stationCode,
  selectedDayPlanIds,
  onToggleDayPlan,
}: Top10ShowcaseProps) {
  // Store user-selected image index for each POI
  const [selectedImageIndices, setSelectedImageIndices] = useState<Record<string, number>>({});
  
  // Image selection modal state
  const [photoPickerPoi, setPhotoPickerPoi] = useState<NationalPOI | null>(null);

  const getCrowdBadge = (status: "LOW" | "MODERATE" | "PEAK") => {
    switch (status) {
      case "LOW":
        return {
          label: "Low Footfall",
          pill: "Quiet",
          className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        };
      case "MODERATE":
        return {
          label: "Moderate",
          pill: "Moderate",
          className: "bg-brand-50 text-brand-600 border-brand-200",
        };
      case "PEAK":
        return {
          label: "Peak Rush",
          pill: "Busy",
          className: "bg-rose-50 text-rose-700 border-rose-200",
        };
    }
  };

  const handleCycleImage = (poiId: string, total: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImageIndices((prev) => ({
      ...prev,
      [poiId]: ((prev[poiId] ?? 0) + 1) % total,
    }));
  };

  const handleSelectSpecificImage = (poiId: string, index: number) => {
    setSelectedImageIndices((prev) => ({
      ...prev,
      [poiId]: index,
    }));
    setPhotoPickerPoi(null);
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-ink">
              Top places in {cityName}
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Ranked by how notable each place is and how close it is to you.{source && source !== "none" ? ` Source: ${source}.` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs rounded-full bg-slate-50 px-3 py-1 border border-slate-200 text-slate-600">
            Showing <span className="font-bold text-brand-600">{places.length}</span> places
          </span>
        </div>
      </div>

      {/* Grid of Visual Attraction Cards */}
      {status === "loading" && places.length === 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 text-sm">
          {status === "error"
            ? "Couldn't load places right now (needs an internet connection). Try again in a moment."
            : "No places found within this radius or category. Try a bigger radius."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
          {places.map((place, index) => {
            const crowd = getCrowdBadge(place.crowdStatus);
            const isAdded = selectedDayPlanIds.includes(place.id);
            const dist = place.distanceKm ?? 0;

            // Resolve available images
            const imagesList =
              place.images && place.images.length > 0
                ? place.images
                : place.imageUrl
                ? [place.imageUrl]
                : [
                    "/placeholder.jpg",
                  ];
            
            const currentImgIndex = (selectedImageIndices[place.id] ?? 0) % imagesList.length;
            const activeImageUrl = imagesList[currentImgIndex];

            return (
              <div
                key={place.id}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl transition-all duration-200 border ${
                  isAdded
                    ? "bg-white border-brand-300 ring-2 ring-brand-200 shadow-card "
                    : "bg-white border-slate-200 shadow-card hover:shadow-card-hover"
                }`}
              >
                {/* Visual Cover Photo Banner */}
                <div className="relative h-48 w-full overflow-hidden bg-white">
                  <img
                    src={activeImageUrl}
                    alt={place.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      // Fallback if image network errors
                      const img = e.target as HTMLImageElement;
                      if (!img.src.endsWith("/placeholder.jpg")) img.src = "/placeholder.jpg";
                    }}
                  />

                  {/* Gradient shade overlays */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                  {/* Top Floating Meta: Rank, Category, Rating & Crowd */}
                  <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-xs font-black text-brand-600 border border-slate-300 shadow-sm">
                        #{index + 1}
                      </span>
                      <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-ink border border-slate-300 shadow-sm">
                        {place.category}
                      </span>
                    </div>

                    {!place.isLive && place.rating > 0 && (
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 border border-brand-200 text-xs font-bold text-brand-600 shadow-sm">
                          <Star className="h-3 w-3 fill-brand-600 text-brand-600" />
                          <span>{place.rating}</span>
                        </div>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-bold border shadow-sm ${crowd.className}`}
                        >
                          {crowd.pill}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Image Toolbar: Photo Selector */}
                  <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5">
                    {imagesList.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => handleCycleImage(place.id, imagesList.length, e)}
                        title="Click to cycle picture"
                        className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-slate-800 border border-slate-300 hover:bg-white hover:text-brand-600 transition"
                      >
                        <Camera className="size-3 text-brand-600" />
                        <span>Photo {currentImgIndex + 1}/{imagesList.length}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPhotoPickerPoi(place)}
                      title="Select picture from gallery"
                      className="rounded-lg bg-white p-1.5 text-slate-600 border border-slate-300 hover:text-ink hover:bg-white transition"
                    >
                      <ImageIcon className="size-3.5" />
                    </button>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="p-4 flex flex-col justify-between flex-1">
                  <div>
                    {/* Place Name and Distance */}
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-bold text-ink group-hover:text-brand-600 transition">
                        {place.name}
                      </h4>
                      <div className="flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{dist} km</span>
                      </div>
                    </div>

                    {/* Highlights & Description */}
                    {place.description && (
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                        {cleanDescription(place.description)}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {place.highlights.filter((h) => h.length <= 32).slice(0, 2).map((h, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600 border border-slate-200"
                        >
                          {h}
                        </span>
                      ))}
                    </div>

                    {/* Optimal Window and Alerts */}
                    <div className="mt-3 space-y-1 pt-2.5 border-t border-slate-200 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                        <Clock className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                        <span>{place.optimalWindow}</span>
                      </div>

                      {place.operatingAlert && (
                        <div className="flex items-center gap-1.5 text-rose-700 text-[11px] font-semibold">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-700" />
                          <span>{place.operatingAlert}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      From {stationCode} {place.trafficDelayMin ? `(+${place.trafficDelayMin}m traffic)` : ""}
                    </span>

                    <button
                      type="button"
                      onClick={() => onToggleDayPlan(place.id)}
                      className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition shadow-sm ${
                        isAdded
                          ? "bg-brand-500 text-white "
                          : "bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100 hover:text-ink"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                          <span>In your day plan</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to day plan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Picture Selector Modal */}
      {photoPickerPoi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 ">
          <div className="relative w-full max-w-xl bv-card p-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-base font-bold text-ink flex items-center gap-2">
                  <Camera className="size-4 text-brand-600" />
                  Select Picture for {photoPickerPoi.name}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose your preferred photo to display on this attraction card.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoPickerPoi(null)}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-80 overflow-y-auto p-1">
              {(photoPickerPoi.images && photoPickerPoi.images.length > 0
                ? photoPickerPoi.images
                : [photoPickerPoi.imageUrl || ""]
              ).map((imgUrl, idx) => {
                const isSelected =
                  ((selectedImageIndices[photoPickerPoi.id] ?? 0) %
                    (photoPickerPoi.images?.length || 1)) === idx;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSpecificImage(photoPickerPoi.id, idx)}
                    className={`group relative aspect-video overflow-hidden rounded-2xl border transition-all ${
                      isSelected
                        ? "border-brand-500 ring-2 ring-brand-400 shadow-card"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Option ${idx + 1}`}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    {isSelected && (
                      <div className="absolute top-2 right-2 rounded-full bg-brand-500 p-1 text-white">
                        <Check className="size-3 stroke-[3]" />
                      </div>
                    )}
                    <span className="absolute bottom-1.5 left-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] text-white font-medium">
                      Photo #{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setPhotoPickerPoi(null)}
                className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-600"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
