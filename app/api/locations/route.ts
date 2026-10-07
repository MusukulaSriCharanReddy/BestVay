// app/api/locations/route.ts
import { NextResponse } from "next/server";

export interface LocationItem {
  id: string;
  name: string;
  category: "ORIGIN_HYD" | "STATION_RAIL" | "AIRPORT" | "DESTINATION_DELHI" | "CITY";
  code?: string;
  lat: number;
  lon: number;
  address: string;
  popular?: boolean;
}

const PRESET_LOCATIONS: LocationItem[] = [
  // Hyderabad Origins
  {
    id: "loc_ghatkesar",
    name: "Ghatkesar (Home)",
    category: "ORIGIN_HYD",
    lat: 17.456,
    lon: 78.682,
    address: "Ghatkesar, Medchal-Malkajgiri, Hyderabad, Telangana",
    popular: true,
  },
  {
    id: "loc_uppal",
    name: "Uppal Metro Station",
    category: "ORIGIN_HYD",
    lat: 17.4022,
    lon: 78.5606,
    address: "Inner Ring Road, Uppal, Hyderabad, Telangana",
    popular: true,
  },
  {
    id: "loc_secunderabad",
    name: "Secunderabad Station Area",
    category: "ORIGIN_HYD",
    lat: 17.4334,
    lon: 78.5017,
    address: "Station Road, Secunderabad, Telangana",
    popular: true,
  },
  {
    id: "loc_hitec",
    name: "HITEC City / Madhapur",
    category: "ORIGIN_HYD",
    lat: 17.4474,
    lon: 78.3762,
    address: "HITEC City, Hyderabad, Telangana",
    popular: true,
  },
  {
    id: "loc_gachibowli",
    name: "Gachibowli",
    category: "ORIGIN_HYD",
    lat: 17.4401,
    lon: 78.3489,
    address: "Financial District / Gachibowli, Hyderabad, Telangana",
    popular: true,
  },
  {
    id: "loc_banjara",
    name: "Banjara Hills",
    category: "ORIGIN_HYD",
    lat: 17.4156,
    lon: 78.4357,
    address: "Road No. 1, Banjara Hills, Hyderabad, Telangana",
    popular: true,
  },
  {
    id: "loc_kukatpally",
    name: "Kukatpally Housing Board (KPHB)",
    category: "ORIGIN_HYD",
    lat: 17.4938,
    lon: 78.3995,
    address: "KPHB Colony, Kukatpally, Hyderabad, Telangana",
    popular: false,
  },

  // Transit Hubs (Hyderabad)
  {
    id: "hub_sc",
    name: "Secunderabad Junction (SC)",
    category: "STATION_RAIL",
    code: "SC",
    lat: 17.4334,
    lon: 78.5017,
    address: "Secunderabad Railway Station, Bhoiguda / Chilkalguda Gates",
    popular: true,
  },
  {
    id: "hub_hyb",
    name: "Hyderabad Deccan (Nampally - HYB)",
    category: "STATION_RAIL",
    code: "HYB",
    lat: 17.3922,
    lon: 78.4697,
    address: "Nampally Station Road, Hyderabad, Telangana",
    popular: false,
  },
  {
    id: "hub_rgia",
    name: "Rajiv Gandhi International Airport (RGIA - HYD)",
    category: "AIRPORT",
    code: "HYD",
    lat: 17.2403,
    lon: 78.4294,
    address: "Shamshabad, Hyderabad, Telangana",
    popular: true,
  },

  // Destinations (Delhi & Beyond)
  {
    id: "dest_ndls",
    name: "New Delhi Railway Station (NDLS)",
    category: "DESTINATION_DELHI",
    code: "NDLS",
    lat: 28.6431,
    lon: 77.2197,
    address: "Paharganj / Ajmeri Gate, New Delhi, Delhi",
    popular: true,
  },
  {
    id: "dest_nzm",
    name: "Hazrat Nizamuddin (NZM)",
    category: "DESTINATION_DELHI",
    code: "NZM",
    lat: 28.5888,
    lon: 77.2536,
    address: "Nizamuddin East, New Delhi, Delhi",
    popular: true,
  },
  {
    id: "dest_del",
    name: "Indira Gandhi International Airport (DEL)",
    category: "AIRPORT",
    code: "DEL",
    lat: 28.5562,
    lon: 77.1000,
    address: "Terminal 1/2/3, Palam, New Delhi, Delhi",
    popular: true,
  },
  {
    id: "dest_dli",
    name: "Old Delhi Junction (DLI)",
    category: "DESTINATION_DELHI",
    code: "DLI",
    lat: 28.6619,
    lon: 77.2280,
    address: "Chandni Chowk, Old Delhi, Delhi",
    popular: false,
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = searchParams.get("category");

  let results = PRESET_LOCATIONS;

  if (category) {
    results = results.filter((loc) => loc.category === category);
  }

  if (q) {
    results = results.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        (loc.code && loc.code.toLowerCase().includes(q))
    );
  }

  return NextResponse.json({
    data: results,
    total: results.length,
    timestamp: new Date().toISOString(),
  });
}
