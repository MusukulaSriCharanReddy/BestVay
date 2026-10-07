// lib/engine/links.ts
import stationsConfig from "@/config/stations.json";
import providersConfig from "@/config/providers.json";
import { TransitEvaluationResult } from "./types";

export function getBookingAction(
  provider: string,
  _mode: string,
  isDesktop: boolean,
  dropoffCoordinates?: { lat: number; lon: number; name?: string }
): TransitEvaluationResult["bookingAction"] {
  const scLat = dropoffCoordinates?.lat ?? stationsConfig.SC.lat;
  const scLng = dropoffCoordinates?.lon ?? stationsConfig.SC.lon;
  const scName = encodeURIComponent(
    dropoffCoordinates?.name ?? stationsConfig.SC.name
  );

  if (provider === "Uber") {
    const desktopUrl = providersConfig.bookingTemplates.uber.desktop
      .replace("{station_name}", scName)
      .replace("{lat}", String(scLat))
      .replace("{lon}", String(scLng));

    const mobileUrl = providersConfig.bookingTemplates.uber.mobile
      .replace("{station_name}", scName)
      .replace("{lat}", String(scLat))
      .replace("{lon}", String(scLng));

    return {
      type: isDesktop ? "EXTERNAL_WEB" : "DEEP_LINK",
      url: isDesktop ? desktopUrl : mobileUrl,
    };
  }

  if (provider === "Rapido") {
    return isDesktop
      ? { type: "MODAL_REQUIRED", url: "#rapido-desktop-modal" }
      : {
          type: "DEEP_LINK",
          url: providersConfig.bookingTemplates.rapido.mobile,
        };
  }

  return {
    type: "EXTERNAL_WEB",
    url: providersConfig.bookingTemplates.irctc,
  };
}

export function buildFlightsSearchUrl(dateIso: string): string {
  return providersConfig.bookingTemplates.flights.replace("{date}", dateIso);
}
