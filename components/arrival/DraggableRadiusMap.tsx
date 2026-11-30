// components/arrival/DraggableRadiusMap.tsx
"use client";

import React, { useRef, useState, useCallback, useMemo } from "react";
import {
  Compass,
  MapPin,
  Sliders,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Sparkles,
  Info,
} from "lucide-react";
import { StationCode, PointOfInterest } from "@/lib/engine/discoveryTypes";
import { STATION_COORDINATES } from "@/lib/engine/discoveryData";

interface DraggableRadiusMapProps {
  stationCode: StationCode;
  radiusKm: number;
  onRadiusChange: (radius: number) => void;
  pois: PointOfInterest[];
  selectedPoiId?: string | null;
  onSelectPoi?: (poi: PointOfInterest) => void;
}

export function DraggableRadiusMap({
  stationCode,
  radiusKm,
  onRadiusChange,
  pois,
  selectedPoiId,
  onSelectPoi,
}: DraggableRadiusMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredPoi, setHoveredPoi] = useState<PointOfInterest | null>(null);

  const station = STATION_COORDINATES[stationCode];

  // Map viewport dimensions
  const viewBoxSize = 400;
  const center = viewBoxSize / 2; // 200, 200
  const maxMapRangeKm = 36; // Outer edge corresponds to 36 km
  const scale = (viewBoxSize / 2 - 20) / maxMapRangeKm; // Pixels per km

  // Convert distance and bearing from station to SVG x,y
  const getCoordinatesForPoi = useCallback(
    (lat: number, lon: number) => {
      // 1 deg lat ~ 111 km, 1 deg lon at lat 28.6 ~ 97.4 km
      const dyKm = (lat - station.lat) * 111.0;
      const dxKm = (lon - station.lon) * 97.4;

      const svgX = center + dxKm * scale;
      // In SVG, positive y is downward (south), while positive dyKm is northward
      const svgY = center - dyKm * scale;

      return { x: svgX, y: svgY, distKm: Math.sqrt(dxKm * dxKm + dyKm * dyKm) };
    },
    [center, scale, station.lat, station.lon]
  );

  const radiusPixels = radiusKm * scale;

  // Handle dragging the circle radius directly on the SVG map
  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    updateRadiusFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    updateRadiusFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  };

  const updateRadiusFromPointer = (clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgPointX = ((clientX - rect.left) / rect.width) * viewBoxSize;
    const svgPointY = ((clientY - rect.top) / rect.height) * viewBoxSize;

    const dx = svgPointX - center;
    const dy = svgPointY - center;
    const distancePx = Math.sqrt(dx * dx + dy * dy);

    const calculatedKm = Math.round(distancePx / scale);
    const clampedKm = Math.min(30, Math.max(5, calculatedKm));
    onRadiusChange(clampedKm);
  };

  // Quick preset radius buttons (5 km to 30 km)
  const presets = [5, 10, 15, 20, 25, 30];

  return (
    <div
      id="spatial-radius-map-filter"
      className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border border-amber-400/20">
              Step 3: Distance Radius Filter
            </span>
            <span className="text-xs text-slate-400">
              Centered on {station.fullName} ({station.name})
            </span>
          </div>
          <h3 className="mt-1 text-lg sm:text-xl font-bold text-white">
            How far are you willing to travel?
          </h3>
          <p className="text-xs text-slate-400">
            Interactive map centered on arrival station with draggable circle boundary (5 km to 30 km). Dragging the circle dynamically filters attractions to fit strictly within radius.
          </p>
        </div>

        {/* Live Radius Value Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-2">
          <Sliders className="size-4 text-amber-300" />
          <div className="text-right">
            <span className="block text-[10px] font-semibold uppercase text-slate-400">
              Active Radius
            </span>
            <span className="text-base font-extrabold text-amber-300">
              {radiusKm} km
            </span>
          </div>
        </div>
      </div>

      {/* Preset Chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400 font-medium">Quick radius:</span>
        {presets.map((p) => (
          <button
            suppressHydrationWarning
            key={p}
            type="button"
            id={`preset-radius-${p}km`}
            onClick={() => onRadiusChange(p)}
            className={`rounded-xl px-3 py-1 font-semibold transition ${
              radiusKm === p
                ? "bg-amber-400 text-slate-950 shadow-sm"
                : "border border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-400/40 hover:text-white"
            }`}
          >
            {p} km
          </button>
        ))}
      </div>

      {/* Interactive Map Viewport */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#07111f] shadow-inner">
        {/* Radar Map Grid Background */}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
          className="size-full max-h-[380px] w-full cursor-crosshair select-none touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setIsDragging(false)}
        >
          {/* Subtle Grid Lines */}
          <line
            x1={center}
            y1={0}
            x2={center}
            y2={viewBoxSize}
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="4 4"
          />
          <line
            x1={0}
            y1={center}
            x2={viewBoxSize}
            y2={center}
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="4 4"
          />

          {/* Concentric Reference Rings (5, 10, 20, 30, 35 km) */}
          {[5, 10, 20, 30].map((ringKm) => {
            const rPx = ringKm * scale;
            return (
              <g key={ringKm}>
                <circle
                  cx={center}
                  cy={center}
                  r={rPx}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={center + 6}
                  y={center - rPx + 11}
                  fill="rgba(148,163,184,0.45)"
                  fontSize="8"
                  fontWeight="600"
                >
                  {ringKm}km
                </text>
              </g>
            );
          })}

          {/* Dynamic Draggable Radius Area Overlay */}
          <circle
            cx={center}
            cy={center}
            r={radiusPixels}
            fill="rgba(251,191,36,0.08)"
            stroke="rgba(251,191,36,0.6)"
            strokeWidth="2"
            strokeDasharray="6 4"
            className="transition-[r] duration-100 ease-out"
          />

          {/* Draggable Circle Perimeter Handle (East side) */}
          <g transform={`translate(${center + radiusPixels}, ${center})`}>
            <circle
              r="9"
              fill="#fbbf24"
              stroke="#07111f"
              strokeWidth="2.5"
              className="cursor-ew-resize drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]"
            />
            <circle r="3" fill="#07111f" />
          </g>

          {/* POI Pins */}
          {pois.map((poi) => {
            const coords = getCoordinatesForPoi(poi.lat, poi.lon);
            const isInside = coords.distKm <= radiusKm;
            const isSelected = selectedPoiId === poi.id;
            const isHovered = hoveredPoi?.id === poi.id;

            return (
              <g
                key={poi.id}
                transform={`translate(${coords.x}, ${coords.y})`}
                className="cursor-pointer transition-transform hover:scale-125"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPoi?.(poi);
                }}
                onMouseEnter={() => setHoveredPoi(poi)}
                onMouseLeave={() => setHoveredPoi(null)}
              >
                {/* Glow ring if selected or hovered */}
                {(isSelected || isHovered) && (
                  <circle
                    r="12"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    className="animate-ping"
                  />
                )}

                {/* Pin Circle */}
                <circle
                  r={isSelected ? "7" : isInside ? "5" : "3.5"}
                  fill={
                    isSelected
                      ? "#38bdf8"
                      : isInside
                      ? poi.crowdLevel === "LOW"
                        ? "#34d399"
                        : poi.crowdLevel === "MODERATE"
                        ? "#fbbf24"
                        : "#f87171"
                      : "rgba(100,116,139,0.3)"
                  }
                  stroke="#07111f"
                  strokeWidth="1.5"
                  opacity={isInside ? 1 : 0.35}
                />

                {/* Label on Hover or Selected */}
                {(isSelected || isHovered) && (
                  <text
                    x="0"
                    y="-11"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="9"
                    fontWeight="700"
                    className="drop-shadow-md select-none"
                  >
                    {poi.name} ({coords.distKm.toFixed(1)} km)
                  </text>
                )}
              </g>
            );
          })}

          {/* Center Station Hub Pin */}
          <g transform={`translate(${center}, ${center})`}>
            {/* Radar wave ping */}
            <circle
              r="14"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.5"
              className="animate-ping opacity-40"
            />
            <circle
              r="6.5"
              fill="#fbbf24"
              stroke="#07111f"
              strokeWidth="2"
              className="drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]"
            />
            <text
              x="0"
              y="16"
              textAnchor="middle"
              fill="#fbbf24"
              fontSize="9"
              fontWeight="800"
              className="select-none tracking-wider"
            >
              {station.name}
            </text>
          </g>
        </svg>

        {/* Legend Overlay */}
        <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded-xl bg-slate-950/80 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-md border border-white/5">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-emerald-400" /> Low Footfall
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-amber-400" /> Moderate
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-rose-400" /> Peak Rush
          </span>
        </div>

        {/* Hovered POI Info Banner */}
        {hoveredPoi && (
          <div className="absolute top-2 right-2 rounded-xl bg-slate-900/90 p-2 text-xs text-white border border-white/10 shadow-lg backdrop-blur-md max-w-[200px]">
            <p className="font-bold truncate text-amber-300">{hoveredPoi.name}</p>
            <p className="text-[10px] text-slate-300">
              {hoveredPoi.categoryLabel} · {hoveredPoi.optimalVisitingWindow}
            </p>
          </div>
        )}
      </div>

      {/* Slider Control for Precise Fine-tuning (5 km to 30 km) */}
      <div className="mt-4 flex items-center gap-3">
        <span className="text-xs font-semibold text-slate-400">5 km</span>
        <input
          id="radius-range-slider"
          type="range"
          min="5"
          max="30"
          step="1"
          value={radiusKm}
          onChange={(e) => onRadiusChange(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-amber-400"
        />
        <span className="text-xs font-semibold text-slate-400">30 km</span>
      </div>
    </div>
  );
}
