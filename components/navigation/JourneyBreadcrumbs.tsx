// components/navigation/JourneyBreadcrumbs.tsx
"use client";

import React from "react";
import { Car, Train, Sparkles } from "lucide-react";

export type JourneyStage = "LEG1" | "LEG2" | "LEG3" | "ALL";

interface JourneyBreadcrumbsProps {
  originName: string;
  sourceHubCode: string;
  destHubCode: string;
  destinationName: string;
  activeStage: JourneyStage;
  onSelectStage: (stage: JourneyStage) => void;
  trainDelayMin?: number;
  feederStatus?: "FEASIBLE" | "WARNING" | "DISQUALIFIED";
}

export function JourneyBreadcrumbs({
  originName,
  sourceHubCode,
  destHubCode,
  destinationName,
  activeStage,
  onSelectStage,
  trainDelayMin = 0,
  feederStatus = "FEASIBLE",
}: JourneyBreadcrumbsProps) {
  const cleanOrigin = originName.split(",")[0];
  const cleanDest = destinationName.split(",")[0];

  const steps: {
    id: JourneyStage;
    step: string;
    title: string;
    subtitle: string;
    status: string;
    tone: "ok" | "warn" | "info";
    icon: typeof Car;
  }[] = [
    {
      id: "LEG1",
      step: "1",
      title: "Get to station",
      subtitle: `${cleanOrigin} → ${sourceHubCode}`,
      status:
        feederStatus === "FEASIBLE"
          ? "On track"
          : feederStatus === "WARNING"
          ? "Tight"
          : "At risk",
      tone: feederStatus === "FEASIBLE" ? "ok" : "warn",
      icon: Car,
    },
    {
      id: "LEG2",
      step: "2",
      title: "Train",
      subtitle: `${sourceHubCode} → ${destHubCode}`,
      status: trainDelayMin > 0 ? `${trainDelayMin}m late` : "On time",
      tone: trainDelayMin > 0 ? "warn" : "ok",
      icon: Train,
    },
    {
      id: "LEG3",
      step: "3",
      title: "At destination",
      subtitle: `${destHubCode} → ${cleanDest}`,
      status: "Top places",
      tone: "info",
      icon: Sparkles,
    },
  ];

  const toneClass = {
    ok: "text-emerald-600",
    warn: "text-orange-600",
    info: "text-brand-600",
  } as const;

  return (
    <nav
      aria-label="Trip legs"
      className="bv-card bv-noscroll flex items-stretch overflow-x-auto"
    >
      <button
        type="button"
        onClick={() => onSelectStage("ALL")}
        className={`relative flex shrink-0 flex-col justify-center px-5 py-3 text-left transition ${
          activeStage === "ALL" ? "text-brand-600" : "text-slate-600 hover:text-ink"
        }`}
      >
        <span className="text-sm font-black">Full trip</span>
        <span className="text-xs text-slate-500">All 3 legs</span>
        {activeStage === "ALL" && (
          <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-brand-500" />
        )}
      </button>

      {steps.map((step) => {
        const isActive = activeStage === step.id;
        const Icon = step.icon;
        return (
          <button
            key={step.id}
            type="button"
            onClick={() => onSelectStage(step.id)}
            className="relative flex min-w-[190px] flex-1 items-center gap-3 border-l border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50"
          >
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                isActive ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className={`block text-sm font-black ${isActive ? "text-brand-600" : "text-ink"}`}>
                {step.title}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {step.subtitle} · <span className={`font-bold ${toneClass[step.tone]}`}>{step.status}</span>
              </span>
            </span>
            {isActive && (
              <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-brand-500" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
