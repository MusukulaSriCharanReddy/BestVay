// components/leg3-discovery/CategoryFilterChips.tsx
"use client";

import React from "react";
import {
  Landmark,
  Trees,
  Building2,
  ShoppingBag,
  Utensils,
  Sparkles,
  Mountain,
  Layers,
  Compass,
  Check,
} from "lucide-react";
import { NationalCategory, NATIONAL_DISCOVERY_CATEGORIES } from "@/lib/data/national-pois";

interface CategoryFilterChipsProps {
  selectedCategories: NationalCategory[];
  onToggleCategory: (category: NationalCategory) => void;
  onClearAll: () => void;
}

const CATEGORY_ICONS: Record<NationalCategory, React.ComponentType<{ className?: string }>> = {
  "Historical & Heritage": Landmark,
  "Nature & Parks": Trees,
  "Museums & Galleries": Building2,
  "Markets & Street Bazaars": ShoppingBag,
  "Food Streets & Culinary": Utensils,
  "Spiritual & Religious": Sparkles,
  "Outdoor & Adventure": Mountain,
  "Art & Cultural Centers": Layers,
  "Modern City & Nightlife": Compass,
};

export function CategoryFilterChips({
  selectedCategories,
  onToggleCategory,
  onClearAll,
}: CategoryFilterChipsProps) {
  const isAll = selectedCategories.length === 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Category Refinement (9 Themes)
          </span>
          <span className="text-[11px] text-slate-500">
            {isAll ? "· Zero-Click Top 10 Active" : `· ${selectedCategories.length} selected`}
          </span>
        </div>

        {!isAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-brand-600 hover:text-brand-600 transition"
          >
            Reset to All Categories
          </button>
        )}
      </div>

      {/* Chips Carousel / Wrap */}
      <div className="flex flex-wrap gap-2 pt-1">
        {/* All / Default Pill */}
        <button
          type="button"
          onClick={onClearAll}
          className={`group flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-200 border ${
            isAll
              ? "bg-brand-50 border-brand-300 text-brand-600 shadow-sm "
              : "bg-slate-50 border-slate-200 text-slate-500 hover:text-ink hover:bg-slate-100"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-brand-600" />
          <span>All Top 10 (Zero-Click)</span>
        </button>

        {NATIONAL_DISCOVERY_CATEGORIES.map((cat) => {
          const isSelected = selectedCategories.includes(cat.id);
          const Icon = CATEGORY_ICONS[cat.id] || Compass;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onToggleCategory(cat.id)}
              className={`group flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 border ${
                isSelected
                  ? "bg-brand-50 border-brand-300 text-brand-600 shadow-sm "
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:text-ink hover:bg-slate-100 hover:border-slate-300"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${
                  isSelected ? "text-brand-600" : "text-slate-500 group-hover:text-slate-800"
                }`}
              />
              <span>{cat.label}</span>
              {isSelected && (
                <Check className="h-3 w-3 ml-0.5 text-brand-600 stroke-[3]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
