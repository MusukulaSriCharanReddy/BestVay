// lib/engine/catering.ts

export interface CateringHaltMilestone {
  stationCode: string;
  stationName: string;
  scheduledArrival: string;
  haltMinutes: number;
  mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER" | "TRANSIT";
  orderCutoffWindowMinutes: number; // typically 90 min before arrival
  recommendedRestaurants: string[];
}

export const CORRIDOR_CATERING_HALTS: CateringHaltMilestone[] = [
  {
    stationCode: "KZJ",
    stationName: "Kazipet Junction",
    scheduledArrival: "08:45 AM",
    haltMinutes: 5,
    mealType: "BREAKFAST",
    orderCutoffWindowMinutes: 90,
    recommendedRestaurants: ["Comisum", "IRCTC Jan Aahaar"],
  },
  {
    stationCode: "BPQ",
    stationName: "Balharshah Junction",
    scheduledArrival: "11:55 AM",
    haltMinutes: 10,
    mealType: "LUNCH",
    orderCutoffWindowMinutes: 90,
    recommendedRestaurants: ["Haldiram's", "Rail Bites", "Dominos"],
  },
  {
    stationCode: "NGP",
    stationName: "Nagpur Junction",
    scheduledArrival: "03:20 PM",
    haltMinutes: 10,
    mealType: "SNACKS",
    orderCutoffWindowMinutes: 90,
    recommendedRestaurants: ["Haldiram's Nagpur", "Bikanervala", "Subway"],
  },
  {
    stationCode: "BPL",
    stationName: "Bhopal Junction",
    scheduledArrival: "09:45 PM",
    haltMinutes: 10,
    mealType: "DINNER",
    orderCutoffWindowMinutes: 90,
    recommendedRestaurants: ["Sagar Gaire", "Comisum Bhopal", "Faasos"],
  },
  {
    stationCode: "AGC",
    stationName: "Agra Cantt",
    scheduledArrival: "05:25 AM",
    haltMinutes: 5,
    mealType: "BREAKFAST",
    orderCutoffWindowMinutes: 90,
    recommendedRestaurants: ["Bikanervala Agra", "Petha Express"],
  },
];

export function getUpcomingCateringHalts(
  currentHourIst: number = 7
): CateringHaltMilestone[] {
  // Returns chronological milestones for the passenger journey
  return CORRIDOR_CATERING_HALTS;
}

export function buildEcateringUrl(pnr?: string): string {
  if (pnr && pnr.trim().length === 10) {
    return `https://www.ecatering.irctc.co.in/pnr/${encodeURIComponent(pnr.trim())}`;
  }
  return "https://www.ecatering.irctc.co.in/";
}
