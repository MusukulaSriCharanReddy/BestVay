// lib/engine/arrival.ts
import stationsConfig from "@/config/stations.json";

export interface DelhiArrivalPlan {
  arrivalStation: string;
  recommendedExit: {
    name: string;
    description: string;
    bestFor: string[];
    uberDropoffLat: number;
    uberDropoffLon: number;
  };
  avoidExit: {
    name: string;
    warning: string;
  };
  metroGuidance: {
    stationName: string;
    lines: string[];
    bookingLink: string;
  };
  walkingDirections: string;
}

export function getNewDelhiArrivalGuidance(
  platformNumber?: number | string | null
): DelhiArrivalPlan {
  const pNum = platformNumber != null ? Number(platformNumber) : 1;
  const isAjmeriCloser = pNum >= 7;

  return {
    arrivalStation: "New Delhi Railway Station (NDLS)",
    recommendedExit: {
      name: "Ajmeri Gate (East Side, Platform 16 side)",
      description:
        "Direct skywalk access to Delhi Metro Yellow Line & Airport Express. Designated multi-level app cab pickup zone.",
      bestFor: [
        "Uber / Ola / BluSmart App Cabs",
        "Delhi Metro Yellow Line (towards Rajiv Chowk / Gurugram)",
        "Delhi Metro Airport Express Line",
      ],
      uberDropoffLat: 28.6416,
      uberDropoffLon: 77.2215,
    },
    avoidExit: {
      name: "Paharganj Gate (West Side, Platform 1 side)",
      warning:
        "Heavy pedestrian and auto-rickshaw congestion. App cabs experience 15–25 min pickup gridlock. Avoid during peak evening hours.",
    },
    metroGuidance: {
      stationName: "New Delhi Metro Station",
      lines: ["Yellow Line (Line 2)", "Airport Express (Orange Line)"],
      bookingLink: "https://delhimetrorail.com/",
    },
    walkingDirections: isAjmeriCloser
      ? `You are arriving on Platform ${pNum}. Take the Foot Overbridge (FOB) toward Platform 16 / Ajmeri Gate.`
      : `You are arriving on Platform ${pNum}. Take the central skywalk overbridge towards Platform 16 (Ajmeri Gate side) to avoid Paharganj traffic.`,
  };
}
