// app/api/flights/route.ts
import { NextResponse } from "next/server";

export interface FlightOption {
  id: string;
  airline: string;
  flightNumber: string;
  airlineLogo: string;
  originAirport: string;
  destAirport: string;
  departureTime: string;
  arrivalTime: string;
  durationHours: string;
  fareInr: number;
  terminal: string;
  digiYatraAvailable: boolean;
  standardCutoffMin: number;
  digiYatraCutoffMin: number;
  bookingUrl: string;
}

const FLIGHTS_DATABASE: FlightOption[] = [
  {
    id: "fl_6e_2041",
    airline: "IndiGo",
    flightNumber: "6E 2041",
    airlineLogo: "indigo",
    originAirport: "RGIA (HYD)",
    destAirport: "DEL (T1)",
    departureTime: "06:00 AM",
    arrivalTime: "08:15 AM",
    durationHours: "2h 15m",
    fareInr: 4850,
    terminal: "Terminal 1",
    digiYatraAvailable: true,
    standardCutoffMin: 120,
    digiYatraCutoffMin: 75,
    bookingUrl: "https://www.goindigo.in",
  },
  {
    id: "fl_ai_543",
    airline: "Air India",
    flightNumber: "AI 543",
    airlineLogo: "airindia",
    originAirport: "RGIA (HYD)",
    destAirport: "DEL (T3)",
    departureTime: "08:30 AM",
    arrivalTime: "10:55 AM",
    durationHours: "2h 25m",
    fareInr: 5620,
    terminal: "Terminal 3",
    digiYatraAvailable: true,
    standardCutoffMin: 120,
    digiYatraCutoffMin: 75,
    bookingUrl: "https://www.airindia.com",
  },
  {
    id: "fl_uk_830",
    airline: "Vistara",
    flightNumber: "UK 830",
    airlineLogo: "vistara",
    originAirport: "RGIA (HYD)",
    destAirport: "DEL (T3)",
    departureTime: "11:15 AM",
    arrivalTime: "01:30 PM",
    durationHours: "2h 15m",
    fareInr: 6190,
    terminal: "Terminal 3",
    digiYatraAvailable: true,
    standardCutoffMin: 120,
    digiYatraCutoffMin: 75,
    bookingUrl: "https://www.airvistara.com",
  },
  {
    id: "fl_qp_1361",
    airline: "Akasa Air",
    flightNumber: "QP 1361",
    airlineLogo: "akasa",
    originAirport: "RGIA (HYD)",
    destAirport: "DEL (T2)",
    departureTime: "03:45 PM",
    arrivalTime: "06:05 PM",
    durationHours: "2h 20m",
    fareInr: 4420,
    terminal: "Terminal 2",
    digiYatraAvailable: true,
    standardCutoffMin: 120,
    digiYatraCutoffMin: 75,
    bookingUrl: "https://www.akasaair.com",
  },
  {
    id: "fl_6e_5018",
    airline: "IndiGo",
    flightNumber: "6E 5018",
    airlineLogo: "indigo",
    originAirport: "RGIA (HYD)",
    destAirport: "DEL (T1)",
    departureTime: "08:20 PM",
    arrivalTime: "10:40 PM",
    durationHours: "2h 20m",
    fareInr: 5120,
    terminal: "Terminal 1",
    digiYatraAvailable: true,
    standardCutoffMin: 120,
    digiYatraCutoffMin: 75,
    bookingUrl: "https://www.goindigo.in",
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || new Date().toISOString().split("T")[0];

  const enrichedFlights = FLIGHTS_DATABASE.map((f) => ({
    ...f,
    bookingUrl: `https://www.google.com/travel/flights?q=Flights%20to%20DEL%20from%20HYD%20on%20${date}`,
  }));

  return NextResponse.json({
    data: enrichedFlights,
    meta: {
      origin: "HYD",
      destination: "DEL",
      date,
      count: enrichedFlights.length,
      average_duration: "2h 20m",
      digi_yatra_savings_min: 45,
    },
  });
}
