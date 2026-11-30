// lib/geocoding.ts
import { INDIAN_HUBS, TransitHub } from "./data/indian-hubs";

export interface ResolvedHub extends TransitHub {
  distanceKm: number;
}

export interface NearestHubsResult {
  primaryRail: ResolvedHub;
  secondaryRail: ResolvedHub;
  primaryAir: ResolvedHub;
  // Aliases for compatibility
  nearestRail: ResolvedHub;
  alternateRail: ResolvedHub;
  nearestAirport: ResolvedHub;
}

/**
 * Calculates great-circle distance between two coordinates using the Haversine formula
 * Earth radius R = 6371 km
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (lat1 === lat2 && lon1 === lon2) return 0;
  const toRad = (angle: number) => (angle * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(6371 * c * 10) / 10;
}

/**
 * Alias for calculateDistanceKm
 */
export const calculateHaversineDistance = calculateDistanceKm;

/**
 * Finds closest transit gateways (primary rail, secondary rail, primary airport)
 */
export function findNearestHubs(lat: number, lng: number): NearestHubsResult {
  const hubsWithDistance = INDIAN_HUBS.map((hub) => ({
    ...hub,
    distanceKm: calculateDistanceKm(lat, lng, hub.lat, hub.lng),
  }));

  const railHubs = hubsWithDistance
    .filter((h) => h.type === "RAIL")
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const airHubs = hubsWithDistance
    .filter((h) => h.type === "AIR")
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const primaryRail = railHubs[0];
  const secondaryRail = railHubs[1] || railHubs[0];
  const primaryAir = airHubs[0];

  return {
    primaryRail,
    secondaryRail,
    primaryAir,
    nearestRail: primaryRail,
    alternateRail: secondaryRail,
    nearestAirport: primaryAir,
  };
}

export interface GeocodedLocation {
  name: string;
  lat: number;
  lng: number;
  state?: string;
  isMountainous?: boolean;
}

// Built-in verified coordinates directory for instant fallback geocoding
export const INDIAN_LOCATIONS_DIRECTORY: Record<string, GeocodedLocation> = {
  munnar: {
    name: "Munnar, Kerala",
    lat: 10.0889,
    lng: 77.0595,
    state: "Kerala",
    isMountainous: true,
  },
  gulmarg: {
    name: "Gulmarg, Jammu & Kashmir",
    lat: 34.0484,
    lng: 74.3805,
    state: "Jammu & Kashmir",
    isMountainous: true,
  },
  srinagar: {
    name: "Srinagar, Jammu & Kashmir",
    lat: 34.0837,
    lng: 74.7973,
    state: "Jammu & Kashmir",
    isMountainous: true,
  },
  ghatkesar: {
    name: "Ghatkesar, Hyderabad",
    lat: 17.456,
    lng: 78.682,
    state: "Telangana",
    isMountainous: false,
  },
  hyderabad: {
    name: "Hyderabad, Telangana",
    lat: 17.385,
    lng: 78.4867,
    state: "Telangana",
    isMountainous: false,
  },
  secunderabad: {
    name: "Secunderabad, Telangana",
    lat: 17.4399,
    lng: 78.4983,
    state: "Telangana",
    isMountainous: false,
  },
  "new delhi": {
    name: "New Delhi, Delhi NCR",
    lat: 28.6139,
    lng: 77.209,
    state: "Delhi NCR",
    isMountainous: false,
  },
  delhi: {
    name: "Delhi NCR",
    lat: 28.6139,
    lng: 77.209,
    state: "Delhi NCR",
    isMountainous: false,
  },
  bengaluru: {
    name: "Bengaluru, Karnataka",
    lat: 12.9716,
    lng: 77.5946,
    state: "Karnataka",
    isMountainous: false,
  },
  bangalore: {
    name: "Bengaluru, Karnataka",
    lat: 12.9716,
    lng: 77.5946,
    state: "Karnataka",
    isMountainous: false,
  },
  kanyakumari: {
    name: "Kanyakumari, Tamil Nadu",
    lat: 8.0883,
    lng: 77.5385,
    state: "Tamil Nadu",
    isMountainous: false,
  },
  kochi: {
    name: "Kochi, Kerala",
    lat: 9.9312,
    lng: 76.2673,
    state: "Kerala",
    isMountainous: false,
  },
  cochin: {
    name: "Kochi, Kerala",
    lat: 9.9312,
    lng: 76.2673,
    state: "Kerala",
    isMountainous: false,
  },
  aluva: {
    name: "Aluva, Kerala",
    lat: 10.1082,
    lng: 76.357,
    state: "Kerala",
    isMountainous: false,
  },
  mumbai: {
    name: "Mumbai, Maharashtra",
    lat: 19.076,
    lng: 72.8777,
    state: "Maharashtra",
    isMountainous: false,
  },
  pune: {
    name: "Pune, Maharashtra",
    lat: 18.5204,
    lng: 73.8567,
    state: "Maharashtra",
    isMountainous: false,
  },
  chennai: {
    name: "Chennai, Tamil Nadu",
    lat: 13.0827,
    lng: 80.2707,
    state: "Tamil Nadu",
    isMountainous: false,
  },
  kolkata: {
    name: "Kolkata, West Bengal",
    lat: 22.5726,
    lng: 88.3639,
    state: "West Bengal",
    isMountainous: false,
  },
  howrah: {
    name: "Howrah, West Bengal",
    lat: 22.5958,
    lng: 88.2636,
    state: "West Bengal",
    isMountainous: false,
  },
  jaipur: {
    name: "Jaipur, Rajasthan",
    lat: 26.9124,
    lng: 75.7873,
    state: "Rajasthan",
    isMountainous: false,
  },
  vijayawada: {
    name: "Vijayawada, Andhra Pradesh",
    lat: 16.5062,
    lng: 80.648,
    state: "Andhra Pradesh",
    isMountainous: false,
  },
  madurai: {
    name: "Madurai, Tamil Nadu",
    lat: 9.9252,
    lng: 78.1198,
    state: "Tamil Nadu",
    isMountainous: false,
  },
  jammu: {
    name: "Jammu, Jammu & Kashmir",
    lat: 32.7266,
    lng: 74.857,
    state: "Jammu & Kashmir",
    isMountainous: false,
  },
  goa: {
    name: "Panaji, Goa",
    lat: 15.2993,
    lng: 74.124,
    state: "Goa",
    isMountainous: false,
  },
  manali: {
    name: "Manali, Himachal Pradesh",
    lat: 32.2432,
    lng: 77.1892,
    state: "Himachal Pradesh",
    isMountainous: true,
  },
  shimla: {
    name: "Shimla, Himachal Pradesh",
    lat: 31.1048,
    lng: 77.1734,
    state: "Himachal Pradesh",
    isMountainous: true,
  },
  ooty: {
    name: "Ooty, Tamil Nadu",
    lat: 11.4102,
    lng: 76.695,
    state: "Tamil Nadu",
    isMountainous: true,
  },
  rishikesh: {
    name: "Rishikesh, Uttarakhand",
    lat: 30.0869,
    lng: 78.2676,
    state: "Uttarakhand",
    isMountainous: true,
  },
  amritsar: {
    name: "Amritsar, Punjab",
    lat: 31.634,
    lng: 74.8723,
    state: "Punjab",
    isMountainous: false,
  },
  varanasi: {
    name: "Varanasi, Uttar Pradesh",
    lat: 25.3176,
    lng: 82.9739,
    state: "Uttar Pradesh",
    isMountainous: false,
  },
  agra: {
    name: "Agra, Uttar Pradesh",
    lat: 27.1767,
    lng: 78.0081,
    state: "Uttar Pradesh",
    isMountainous: false,
  },
  colaba: {
    name: "Colaba, Mumbai",
    lat: 18.9067,
    lng: 72.8147,
    state: "Maharashtra",
    isMountainous: false,
  },
  panaji: {
    name: "Panaji, Goa",
    lat: 15.4909,
    lng: 73.8278,
    state: "Goa",
    isMountainous: false,
  },
  madgaon: {
    name: "Madgaon, Goa",
    lat: 15.2832,
    lng: 73.9681,
    state: "Goa",
    isMountainous: false,
  },
  indiranagar: {
    name: "Indiranagar, Bengaluru",
    lat: 12.9784,
    lng: 77.6408,
    state: "Karnataka",
    isMountainous: false,
  },
  "c-scheme": {
    name: "C-Scheme, Jaipur",
    lat: 26.9075,
    lng: 75.795,
    state: "Rajasthan",
    isMountainous: false,
  },
  ahmedabad: {
    name: "Ahmedabad, Gujarat",
    lat: 23.0225,
    lng: 72.5714,
    state: "Gujarat",
    isMountainous: false,
  },
  surat: {
    name: "Surat, Gujarat",
    lat: 21.1702,
    lng: 72.8311,
    state: "Gujarat",
    isMountainous: false,
  },
  lucknow: {
    name: "Lucknow, Uttar Pradesh",
    lat: 26.8467,
    lng: 80.9462,
    state: "Uttar Pradesh",
    isMountainous: false,
  },
  kanpur: {
    name: "Kanpur, Uttar Pradesh",
    lat: 26.4499,
    lng: 80.3319,
    state: "Uttar Pradesh",
    isMountainous: false,
  },
  bhopal: {
    name: "Bhopal, Madhya Pradesh",
    lat: 23.2599,
    lng: 77.4126,
    state: "Madhya Pradesh",
    isMountainous: false,
  },
  indore: {
    name: "Indore, Madhya Pradesh",
    lat: 22.7196,
    lng: 75.8577,
    state: "Madhya Pradesh",
    isMountainous: false,
  },
  patna: {
    name: "Patna, Bihar",
    lat: 25.5941,
    lng: 85.1376,
    state: "Bihar",
    isMountainous: false,
  },
  nagpur: {
    name: "Nagpur, Maharashtra",
    lat: 21.1458,
    lng: 79.0882,
    state: "Maharashtra",
    isMountainous: false,
  },
  chandigarh: {
    name: "Chandigarh",
    lat: 30.7333,
    lng: 76.7794,
    state: "Chandigarh",
    isMountainous: false,
  },
  guwahati: {
    name: "Guwahati, Assam",
    lat: 26.1445,
    lng: 91.7362,
    state: "Assam",
    isMountainous: false,
  },
  bhubaneswar: {
    name: "Bhubaneswar, Odisha",
    lat: 20.2961,
    lng: 85.8245,
    state: "Odisha",
    isMountainous: false,
  },
  ranchi: {
    name: "Ranchi, Jharkhand",
    lat: 23.3441,
    lng: 85.3096,
    state: "Jharkhand",
    isMountainous: false,
  },
  raipur: {
    name: "Raipur, Chhattisgarh",
    lat: 21.2514,
    lng: 81.6296,
    state: "Chhattisgarh",
    isMountainous: false,
  },
  dehradun: {
    name: "Dehradun, Uttarakhand",
    lat: 30.3165,
    lng: 78.0322,
    state: "Uttarakhand",
    isMountainous: true,
  },
  haridwar: {
    name: "Haridwar, Uttarakhand",
    lat: 29.9457,
    lng: 78.1642,
    state: "Uttarakhand",
    isMountainous: false,
  },
  udaipur: {
    name: "Udaipur, Rajasthan",
    lat: 24.5854,
    lng: 73.7125,
    state: "Rajasthan",
    isMountainous: false,
  },
  jodhpur: {
    name: "Jodhpur, Rajasthan",
    lat: 26.2389,
    lng: 73.0243,
    state: "Rajasthan",
    isMountainous: false,
  },
  visakhapatnam: {
    name: "Visakhapatnam, Andhra Pradesh",
    lat: 17.6868,
    lng: 83.2185,
    state: "Andhra Pradesh",
    isMountainous: false,
  },
  tirupati: {
    name: "Tirupati, Andhra Pradesh",
    lat: 13.6288,
    lng: 79.4192,
    state: "Andhra Pradesh",
    isMountainous: false,
  },
  mysuru: {
    name: "Mysuru, Karnataka",
    lat: 12.2958,
    lng: 76.6394,
    state: "Karnataka",
    isMountainous: false,
  },
  coimbatore: {
    name: "Coimbatore, Tamil Nadu",
    lat: 11.0168,
    lng: 76.9558,
    state: "Tamil Nadu",
    isMountainous: false,
  },
  thiruvananthapuram: {
    name: "Thiruvananthapuram, Kerala",
    lat: 8.5241,
    lng: 76.9366,
    state: "Kerala",
    isMountainous: false,
  },
  bandra: {
    name: "Bandra, Mumbai",
    lat: 19.0596,
    lng: 72.8295,
    state: "Maharashtra",
    isMountainous: false,
  },
  koramangala: {
    name: "Koramangala, Bengaluru",
    lat: 12.9352,
    lng: 77.6245,
    state: "Karnataka",
    isMountainous: false,
  },
  whitefield: {
    name: "Whitefield, Bengaluru",
    lat: 12.9698,
    lng: 77.7499,
    state: "Karnataka",
    isMountainous: false,
  },
  "salt lake": {
    name: "Salt Lake, Kolkata",
    lat: 22.5867,
    lng: 88.4178,
    state: "West Bengal",
    isMountainous: false,
  },
};

/**
 * Determines whether a location or coordinate pair represents mountainous or hilly terrain
 */
export function isMountainousTerrain(
  lat: number,
  lng: number,
  locationName?: string
): boolean {
  if (locationName) {
    const lower = locationName.toLowerCase();
    const mountainKeywords = [
      "munnar",
      "gulmarg",
      "srinagar",
      "manali",
      "shimla",
      "ooty",
      "rishikesh",
      "kodaikanal",
      "darjeeling",
      "leh",
      "ladakh",
      "mussoorie",
      "nainital",
      "gangtok",
      "pahalgam",
      "sonamarg",
      "ghat",
      "hills",
    ];
    if (mountainKeywords.some((k) => lower.includes(k))) return true;
  }

  // Western Ghats ridge (Munnar / Idukki / Wayanad)
  if (lat >= 9.5 && lat <= 12.0 && lng >= 76.5 && lng <= 77.5) return true;
  // Himalayas / Kashmir / Himachal / Uttarakhand
  if (lat >= 30.0 && lat <= 36.0 && lng >= 74.0 && lng <= 80.0) return true;

  return false;
}

/**
 * Resolves a query string (location name or "lat, lng") into coordinates
 */
export function geocodeLocation(query: string | any): GeocodedLocation {
  const clean =
    typeof query === "string"
      ? query.trim()
      : query && typeof query === "object" && typeof query.name === "string"
      ? query.name.trim()
      : query && typeof query === "object" && typeof query.query === "string"
      ? query.query.trim()
      : "";

  // If query is empty or invalid, return default
  if (!clean) {
    return {
      name: "New Delhi, Delhi NCR",
      lat: 28.6139,
      lng: 77.209,
      state: "Delhi NCR",
      isMountainous: false,
    };
  }

  // 1. Check if raw coordinates like "10.0889, 77.0595" or "10.0889,77.0595"
  const coordMatch = clean.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lng = parseFloat(coordMatch[2]);
    return {
      name: `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      lat,
      lng,
      isMountainous: isMountainousTerrain(lat, lng),
    };
  }

  const normalized = clean.toLowerCase();

  // 2. Exact or substring match in built-in directory
  for (const [key, loc] of Object.entries(INDIAN_LOCATIONS_DIRECTORY)) {
    if (normalized === key || normalized.includes(key) || key.includes(normalized)) {
      return loc;
    }
  }

  // 3. Token-based word split matching (e.g. "Bandra West, Mumbai" -> matches "bandra" or "mumbai")
  const tokens = normalized.split(/[\s,.-]+/);
  for (const token of tokens) {
    if (token.length >= 3) {
      if (INDIAN_LOCATIONS_DIRECTORY[token]) {
        return INDIAN_LOCATIONS_DIRECTORY[token];
      }
      for (const [key, loc] of Object.entries(INDIAN_LOCATIONS_DIRECTORY)) {
        if (key.includes(token) || loc.name.toLowerCase().includes(token)) {
          return loc;
        }
      }
    }
  }

  // 4. Fallback: check against TransitHub names and codes
  const matchedHub = INDIAN_HUBS.find(
    (h) =>
      h.code.toLowerCase() === normalized ||
      h.name.toLowerCase().includes(normalized) ||
      h.city.toLowerCase().includes(normalized) ||
      tokens.some((t: string) => t.length >= 3 && (h.name.toLowerCase().includes(t) || h.city.toLowerCase().includes(t)))
  );

  if (matchedHub) {
    return {
      name: `${matchedHub.name}, ${matchedHub.state}`,
      lat: matchedHub.lat,
      lng: matchedHub.lng,
      state: matchedHub.state,
      isMountainous: isMountainousTerrain(matchedHub.lat, matchedHub.lng, matchedHub.name),
    };
  }

  // 4. Default fallback to New Delhi if unknown
  return {
    name: clean || "New Delhi",
    lat: 28.6139,
    lng: 77.209,
    state: "Delhi NCR",
    isMountainous: false,
  };
}
