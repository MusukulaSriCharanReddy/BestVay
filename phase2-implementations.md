# Phase 2 Implementations: Universal Pan-India Multimodal Travel Engine

## 1. System Architecture & Core Paradigm Shift

Phase 2 expands BestVay from a fixed single-corridor prototype into a universal, nationwide multimodal routing graph supporting arbitrary origins and destinations across India. Any journey is structured into three continuous dynamic stages:

$$\text{Any Doorstep (Origin)} \xrightarrow{\text{Leg 1: Feeder}} \text{Gateway Hub} \xrightarrow{\text{Leg 2: Trunk}} \text{Destination Hub} \xrightarrow{\text{Leg 3: Discovery}} \text{Destination POIs}$$

```text
+-----------------------------------------------------------------------------------+
|                        UNIVERSAL TRANSIT GRAPH PIPELINE                           |
+-----------------------------------------------------------------------------------+
| 1. Geocoding & Hub Discovery:                                                     |
|    [Origin Input]      -> Reverse Geocode -> Nearest Rail Junction / Airport      |
|    [Destination Input] -> Reverse Geocode -> Primary Arrival Terminal             |
+-----------------------------------------------------------------------------------+
| 2. Leg 1: Dynamic First-Mile Feeder:                                              |
|    Doorstep -> Gateway Hub (Cabs, Autos, State Buses, Suburban Rail)              |
|    Dynamic Buffer Formula: Base (30m) + Weather + Traffic Latency + Gate Time     |
+-----------------------------------------------------------------------------------+
| 3. Leg 2: Nationwide Trunk Route Engine:                                          |
|    Source Hub -> Destination Hub (12,000+ IRCTC Trains / Domestic Flights / Buses)|
|    Live Delay Propagation -> Shifts Leg 1 Departure Deadlines                     |
+-----------------------------------------------------------------------------------+
| 4. Leg 3: Universal Destination Arrival & Discovery:                              |
|    Arrival Terminal Exit Mapping -> Zero-Click Top 10 Recommendations             |
|    Category Refinement -> Draggable Radius Map -> Gear & Vehicle Rental Hubs      |
+-----------------------------------------------------------------------------------+
```

---

## 2. Universal Intake & Hub Resolver

### 2.1 Dynamic Geocoding Engine

- **Universal Origin & Destination Search Inputs:**
  - Replaces fixed inputs with free-text autocomplete inputs accepting any Indian address, village, town, metro area, or PIN code (e.g., *Munnar, Kerala*; *Indiranagar, Bengaluru*; *Hanamkonda, Warangal*; *Gulmarg, Jammu & Kashmir*; *Kanyakumari, Tamil Nadu*).
  - Resolves raw strings to geographic coordinates using OpenStreetMap Nominatim or Google Places API restricted to `country:IN`.
  - Standardized payload: `{ lat: number, lng: number, formattedAddress: string, state: string, pincode: string }`.

### 2.2 Nearest Gateway Hub Discovery Algorithm

- **Rail Gateway Nodes:** Spatial query identifies the top 2 nearest categorized Indian Railways junctions (NSG 1 to NSG 4 category stations).
- **Air Gateway Nodes:** Identifies the nearest active domestic airport (IATA code) if road distance to the railway hub exceeds 120 km or if total intercity distance exceeds 800 km.
- **Selection State:** Resolves origin coordinates to `SourceHub` (e.g., *Munnar* $\to$ *Aluva [AWY] / Ernakulam [ERS]*) and destination coordinates to `DestHub` (e.g., *Gulmarg* $\to$ *Srinagar [SINA] / Jammu Tawi [JAT]*).

---

## 3. Dynamic Leg 1 Feeder Engine

### 3.1 Doorstep-to-Hub Multimodal Evaluator

- Evaluates real-time routes from the user's geocoded origin to the resolved `SourceHub` across available modes:
  - **On-Demand Cabs & Taxis:** Uber, Ola, Rapido, and local pre-paid taxi stands.
  - **Auto-Rickshaws & Two-Wheelers:** Auto and bike taxis (restricted by passenger luggage constraints).
  - **Regional Transit:** State Road Transport Corporations (TSRTC, KSRTC, MSRTC, UPSRTC, etc.) and suburban rail (MMTS, Mumbai Suburban, Chennai Suburban).

### 3.2 Dynamic Safety Buffer Engine

- Adaptive buffer formula accounting for local road terrain, congestion, and passenger load:

$$\text{Departure Time} = \text{Train Departure} - \text{Road Travel Time} - \text{Total Buffer}$$

$$\text{Total Buffer} = \text{Base Buffer (30m)} + \text{Traffic Delay Margin} + \text{Precipitation Buffer (0--15m)} + \text{Station Gate Walk (10--15m)} + \text{Luggage/Party Penalty (10m)}$$

- **Terrain Calibration Factor:** Automatically scales the traffic buffer by $1.35\times$ for mountainous or rural corridors to handle winding roads and elevation variations.

---

## 4. Nationwide Trunk Route Engine (Leg 2)

### 4.1 Rail & Flight Trunk Options

- **Rail Connectivity:**
  - Queries real-time schedules across all Indian Railways zones via IRCTC/NTES endpoints.
  - Surfaces direct trains between `SourceHub` and `DestHub`. If no direct service exists, resolves optimal 1-stop interchange stations.
  - Tracks scheduled departure, platform allocation, train classification (`Rajdhani`, `Vande Bharat`, `Superfast`, `Mail/Express`), and live running delays.
- **Flight Alternative:**
  - Triggers an alternate air travel card when rail duration exceeds 18 hours or when origin and destination connect major metro corridors with operational airports.

### 4.2 Delay Back-Propagation

- If a trunk train experiences a confirmed delay (e.g., +45 minutes), the Leg 1 feeder departure deadline shifts forward dynamically, relaxing passenger departure alarms in real time.

---

## 5. Universal Destination Arrival & Discovery Engine (Leg 3)

### 5.1 Terminal Exit & Baggage Handoff Navigator

- **Station Platform & Exit Mapping:**
  - Detects arrival terminal and assigned platform.
  - Directs the user to the correct terminal exit gate (e.g., Main Concourse vs. Metro Connector Side) based on their onward local transit choice.
- **Cloakroom & Locker Finder:**
  - Maps 24/7 station cloakrooms and verified storage hubs within a 1.5 km radius of the arrival terminal for passengers arriving before hotel check-in.

### 5.2 Step 1: Zero-Click Top 10 Recommendations (Default View)

- **Instant Presentation:** Renders the **Top 10 Essential Attractions** for the destination city immediately upon arrival, eliminating cold-start decision friction.
- **Dynamic Ranking Formula:** POIs are ranked by a composite desirability score:

$$\text{Rank Score} = w_1 \cdot \text{Popularity} - w_2 \cdot \text{Traffic Congestion Latency} - w_3 \cdot \text{Current Crowd Density}$$

- **Attraction Card Schema:**
  - Attraction name, primary category tag, and distance from arrival terminal.
  - Live crowd pill: `🟢 Low Footfall`, `🟡 Moderate`, `🔴 Peak Rush`.
  - Optimal visiting window (e.g., *"Best before 10:30 AM"* or *"Best after 4:00 PM"*).
  - Day-closure alert (e.g., *"Closed on Mondays"*).

### 5.3 Step 2: Post-Display Category Refinement

- Multi-select filter chips placed directly above/alongside the Top 10 list to filter recommendations down by preference:
  1. `Historical & Heritage` (Forts, Palaces, UNESCO monuments)
  2. `Nature & Parks` (Botanical gardens, Viewpoints, Waterfalls, Lakes)
  3. `Museums & Galleries` (Art collections, Science centers, Memorials)
  4. `Markets & Bazaars` (Local handicrafts, Flea markets, Street shopping)
  5. `Food Streets & Culinary` (Famous food lanes, Heritage eateries)
  6. `Spiritual & Religious` (Temples, Shrines, Monasteries, Cathedrals)
  7. `Outdoor & Adventure` (Trekking trails, Campsites, River rafting, Paragliding)
  8. `Art & Cultural Centers` (Craft villages, Performing arts auditoriums)
  9. `Modern City & Nightlife` (Promenades, Waterfront decks, Urban hubs)
- Selecting any category chip re-ranks the Top 10 list in place.

### 5.4 Step 3: Interactive Draggable Radius Map Filter

- **Dynamic Map Viewport:** Automatically centers on the coordinates of the destination arrival station.
- **Draggable Circle Control:** Interactive circle boundary overlaid on the map.
- **Live Perimeter Filtering:** Users can drag the circular border or adjust a slider between **2 km and 50 km** (default: 15 km) to recalculate haversine distances and filter candidate POIs in real time.

### 5.5 Step 4: Activity Gear & Outdoor Outfitter Locator (Rent & Buy)

- **Context Trigger:** Activates when selecting outdoor/trekking categories or toggling the gear locator.
- **Directory Listings:** Pinpoints verified outdoor outfitters and gear shops within the selected radius.
- **Filter Badges:**
  - Service Mode: `RENTAL AVAILABLE` vs. `PURCHASE ONLY`.
  - Inventory: Rucksacks, Trekking Poles, Sleeping Bags, Thermal Wear, Snow/Hiking Boots.
  - Direct contact button, operating hours, and Google Maps routing.

### 5.6 Step 5: Local Vehicle Rental Locator (Cars & Scooters)

- **Local Mobility Directory:** Maps verified self-drive car and scooter rental hubs within the user's selected radius.
- **Vehicle Classifications:** `EV Scooter`, `Geared Motorcycle`, `Automatic Hatchback`, `Compact SUV`.
- **Pricing & Policies:** Standardized hourly and 24-hour rate estimates, required security deposit, and accepted IDs (`Aadhaar + DL Required`).

### 5.7 Step 6: Multi-Stop Day Cluster (Mini-Itinerary Optimizer)

- Checkbox toggle on each attraction card: `[+] Add to Day Plan` (maximum 3 locations).
- Computes an optimized Traveling Salesperson Route (TSP) from the arrival terminal through selected spots to minimize backtracking across congested roads.
- Renders a timeline summary with intermediate travel durations.

---

## 6. API Architecture & Data Contracts

### 6.1 `POST /api/corridor/resolve-hubs`

Resolves origin/destination coordinates to their nearest transit hubs.

**Request:**

```json
{
  "origin": { "lat": 10.0889, "lng": 77.0595, "name": "Munnar, Kerala" },
  "destination": { "lat": 34.0484, "lng": 74.3805, "name": "Gulmarg, J&K" }
}
```

**Response:**

```json
{
  "source": {
    "railHub": { "code": "AWY", "name": "Aluva Railway Station", "distanceKm": 108.2 },
    "airHub": { "code": "COK", "name": "Cochin International Airport", "distanceKm": 105.4 }
  },
  "destination": {
    "railHub": { "code": "JAT", "name": "Jammu Tawi", "distanceKm": 320.0 },
    "airHub": { "code": "SXR", "name": "Srinagar International Airport", "distanceKm": 56.1 }
  }
}
```

### 6.2 `GET /api/destination/pois`

Fetches categorized, crowd-scored attractions for any coordinate set within a variable radius.

**Query Parameters:**

- `lat` (float), `lng` (float): Destination terminal coordinates.
- `radiusKm` (number): Selected radius (e.g., `20`).
- `categories` (comma-separated string): e.g., `heritage,nature`.

**Sample Response:**

```json
{
  "center": { "lat": 28.6415, "lng": 77.2194, "terminal": "New Delhi (NDLS)" },
  "radiusKm": 20,
  "resultsCount": 10,
  "pois": [
    {
      "id": "poi_01",
      "name": "Humayun's Tomb",
      "category": "Historical & Heritage",
      "distanceKm": 6.8,
      "crowdStatus": "LOW",
      "optimalWindow": "Best before 10:30 AM",
      "operatingAlert": null,
      "coordinates": { "lat": 28.5933, "lng": 77.2507 }
    }
  ]
}
```

---

## 7. UI/UX Component Hierarchy

```text
app/
├── (routes)/
│   ├── page.tsx                           # Master Journey Orchestrator & View Switcher
│   └── globals.css                        # Tailwind Design System & Theme Variables
├── components/
│   ├── navigation/
│   │   ├── JourneyBreadcrumbs.tsx         # Stepper: [Origin] -> [Hub 1] -> [Hub 2] -> [Destination]
│   │   └── UniversalSearchBar.tsx         # Pan-India Autocomplete Search Inputs
│   ├── leg1-feeder/
│   │   ├── FeederCardList.tsx             # Ranked First-Mile Feeder Options
│   │   └── DynamicBufferBar.tsx           # Real-Time Visual Breakdown of Safety Buffers
│   ├── leg2-trunk/
│   │   ├── TrainScheduleSelector.tsx      # Pan-India Rail Timetable & Live Delay Cards
│   │   └── FlightAlternativeCard.tsx      # Flight Switcher for Long-Distance Corridors
│   └── leg3-discovery/
│       ├── TerminalExitCard.tsx           # Platform & Gate Drop-Off Directions
│       ├── Top10Showcase.tsx              # Zero-Click Ranked Recommendations Feed
│       ├── CategoryFilterChips.tsx        # 9 Multi-Select Theme Chips
│       ├── DraggableRadiusMap.tsx         # Interactive Mapbox/Leaflet Circle Radius Filter
│       ├── GearRentalLocator.tsx          # Outdoor Equipment Rentals/Purchase Shop Cards
│       ├── VehicleRentalLocator.tsx       # Local Car/Scooter Rental Providers
│       └── DayPlanCluster.tsx             # Optimized Mini-Itinerary Summary
└── lib/
    ├── geocoding.ts                       # Address to Coordinates & Gateway Resolver
    ├── routing-engine.ts                  # Multi-Modal Feeder & Dynamic Buffer Logic
    └── poi-engine.ts                      # Nationwide POI Filtering & Haversine Distance Scorer
```

---

## 8. Implementation Roadmap

| Milestone | Scope of Work | Deliverables |
| --- | --- | --- |
| **Milestone 1** | Universal Geocoding & Hub Resolver | Autocomplete inputs for any Indian address; spatial solver for nearest Rail/Air hubs. |
| **Milestone 2** | Dynamic Leg 1 Adaptation | Configurable distance matrix routing; dynamic safety buffer scaling by road terrain. |
| **Milestone 3** | Leg 2 Trunk Expansion | Multi-train lookup across all Indian Railway zones; live delay propagation to feeder buffer. |
| **Milestone 4** | Leg 3 Zero-Click Engine | Instant Top 10 attraction generator for any arrival city; crowd and traffic weighting. |
| **Milestone 5** | Spatial Radius & Categorization | Interactive draggable map overlay; 9 category filters; haversine perimeter filtering. |
| **Milestone 6** | Rentals & Mini-Itinerary | Gear outfitter locator (rent/buy); vehicle rental directory; multi-stop route optimizer. |
