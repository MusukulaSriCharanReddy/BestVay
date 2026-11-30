// lib/engine/discoveryTypes.ts

export type StationCode =
  | "NDLS"
  | "NZM"
  | "SINA"
  | "SBC"
  | "CAPE"
  | "AWY"
  | "ERS"
  | "SC"
  | "HYB"
  | "CSMT"
  | "HWH"
  | (string & {});

export type DiscoveryCategory =
  | "HISTORICAL"
  | "NATURE_PARKS"
  | "MUSEUMS"
  | "MARKETS"
  | "FOOD_STREETS"
  | "SPIRITUAL"
  | "OUTDOOR_ADVENTURE"
  | "ART_CULTURAL"
  | "MODERN_CITY";

export interface CategoryMetadata {
  id: DiscoveryCategory;
  label: string;
  shortLabel: string;
  iconName: string;
  description: string;
  color: string;
}

export type CrowdLevel = "LOW" | "MODERATE" | "PEAK";

export type ClimateComfortTag = "INDOOR_CLIMATE_CONTROLLED" | "OPEN_AIR_HERITAGE";

export interface PointOfInterest {
  id: string;
  name: string;
  category: DiscoveryCategory;
  categoryLabel: string;
  lat: number;
  lon: number;
  description: string;
  highlights: string[];
  crowdLevel: CrowdLevel;
  optimalVisitingWindow: string;
  closureDayNotice: string | null; // e.g. "Closed on Mondays"
  isClosedOnMonday: boolean;
  climateTag: ClimateComfortTag;
  typicalStayDurationMin: number;
  rating: number; // 1-5
  reviewCount: number;
  trafficDelayMin?: number; // extra road delay from station
  distanceKm?: number;
  rankScore?: number;
}

export interface CloakroomFacility {
  id: string;
  stationCode: StationCode;
  type: "IRCTC_OFFICIAL" | "VERIFIED_PRIVATE";
  name: string;
  locationDetails: string;
  rateDescription: string;
  operatingHours: string;
  securityFeatures: string[];
  bookingActionUrl?: string;
  contactPhone?: string;
}

export interface StationExitGuide {
  id: string;
  stationCode: StationCode;
  name: string;
  side: string;
  platformSideNotice: string;
  metroConnectivity: string[];
  commuteHighlights: string[];
  recommendedFor: string[];
  isRecommended: boolean;
  cautionNotice?: string;
  uberPickupLat: number;
  uberPickupLon: number;
}

export interface GearShop {
  id: string;
  name: string;
  area: string;
  lat: number;
  lon: number;
  serviceType: "RENTAL_AVAILABLE" | "PURCHASE_ONLY";
  inventoryCategories: string[];
  operatingHours: string;
  phone: string;
  distanceKm?: number;
}

export interface VehicleRentalOption {
  id: string;
  provider: string;
  hubName: string;
  lat: number;
  lon: number;
  vehicleClass: "EV_SCOOTER" | "GEARED_MOTORCYCLE" | "AUTOMATIC_HATCHBACK" | "COMPACT_SUV";
  vehicleModelName: string;
  hourlyRateInr: number;
  halfDayRateInr: number;
  fullDayRateInr: number;
  documentRequirements: string;
  securityDepositNotice: string;
  bookingUrl: string;
  distanceKm?: number;
}

export interface DayPlanStop {
  poi: PointOfInterest;
  timeSlot: "Morning" | "Afternoon" | "Sunset";
  commuteFromPrevMin: number;
  transitModeRecommendation: string;
}

export interface OptimizedDayPlan {
  stops: DayPlanStop[];
  totalDistanceKm: number;
  totalCommuteMin: number;
  startStationName: string;
  googleMapsUrl: string;
}
