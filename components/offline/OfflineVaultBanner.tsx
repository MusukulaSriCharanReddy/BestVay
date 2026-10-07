// components/offline/OfflineVaultBanner.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Wifi, WifiOff, DownloadCloud, Check } from "lucide-react";
import { saveOfflineVaultSnapshot, getOfflineVaultSnapshot } from "@/lib/engine/storage";

interface OfflineVaultBannerProps {
  currentTripData: any;
}

export function OfflineVaultBanner({ currentTripData }: OfflineVaultBannerProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [savedTime, setSavedTime] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const snapshot = getOfflineVaultSnapshot();
    if (snapshot) {
      setSavedTime(new Date(snapshot.savedAt).toLocaleTimeString("en-IN"));
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleSaveOffline = () => {
    saveOfflineVaultSnapshot(currentTripData);
    const nowStr = new Date().toLocaleTimeString("en-IN");
    setSavedTime(nowStr);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d1a2b] px-4 py-2.5 text-xs">
      <div className="flex items-center gap-2">
        {isOnline ? (
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <Wifi className="size-3.5" /> Network Connected
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-amber-300 font-bold">
            <WifiOff className="size-3.5" /> Offline Vault Active (PWA Mode)
          </span>
        )}
        {savedTime && (
          <span className="text-slate-400">
            • Vault cached at {savedTime}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleSaveOffline}
        className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1 font-semibold text-slate-200 hover:border-amber-300 hover:text-white transition"
      >
        {justSaved ? (
          <>
            <Check className="size-3.5 text-emerald-300" />
            <span>Itinerary Saved Offline!</span>
          </>
        ) : (
          <>
            <DownloadCloud className="size-3.5 text-amber-300" />
            <span>Save Itinerary Offline</span>
          </>
        )}
      </button>
    </div>
  );
}
