// tests/universal.test.ts — the universal trip engine: language, dates, stations, trains.
import { describe, it, expect } from "vitest";
import { parseIntentRules } from "@/lib/universal/intent";
import { computeLeaveAt, formatClock, nextWeekendISO, parseClock } from "@/lib/universal/dates";
import { bestStationNear, searchDirectTrains } from "@/lib/universal/rail";
import { bestAirportNear } from "@/lib/universal/air";
import { stationMatches } from "@/lib/universal/geocode";

const today = new Date(2026, 10, 30); // Mon 30 Nov 2026

describe("plain-language trip parsing", () => {
  it("understands origin, interest, distance and weekend", () => {
    expect(parseIntentRules("Weekend from Pune somewhere with waterfalls under 300 km", today)).toEqual({
      origin: "Pune",
      radiusKm: 300,
      interest: "waterfall",
      date: "2026-12-05",
    });
  });

  it("understands from/to with a date", () => {
    expect(parseIntentRules("from Ghatkesar to Hampi on 12 Dec", today)).toMatchObject({
      origin: "Ghatkesar",
      destination: "Hampi",
      date: "2026-12-12",
    });
  });

  it("treats 'a fort' as an interest, not a destination", () => {
    const i = parseIntentRules("from Jaipur to a fort", today);
    expect(i.origin).toBe("Jaipur");
    expect(i.destination).toBeUndefined();
    expect(i.interest).toBe("fort");
  });

  it("reads 'near X' as the starting point", () => {
    expect(parseIntentRules("temples near Madurai under 100 km", today)).toMatchObject({
      origin: "Madurai",
      radiusKm: 100,
      interest: "temple",
    });
  });
});

describe("dates", () => {
  it("parses 12-hour clocks", () => {
    expect(parseClock("06:25 AM")).toBe(385);
    expect(parseClock("12:05 AM")).toBe(5);
    expect(parseClock("12:30 PM")).toBe(750);
  });

  it("can tell you to leave the evening before an early train", () => {
    const leave = computeLeaveAt("2026-12-02", "12:30 AM", 60, 45, 0)!;
    expect(leave.getDate()).toBe(1);
    expect(formatClock(leave)).toBe("10:45 PM");
  });

  it("finds the coming Saturday", () => {
    expect(nextWeekendISO(today)).toBe("2026-12-05");
  });
});

describe("rail engine (any two places)", () => {
  it("picks a sensible station near Ghatkesar", () => {
    const s = bestStationNear(17.4504, 78.6838)!;
    expect(["SC", "KCG", "HYB", "GT"]).toContain(s.code);
  });

  it("finds direct trains Ghatkesar -> New Delhi, ranked door to door", () => {
    const trains = searchDirectTrains({ origin: { lat: 17.4504, lng: 78.6838 }, destination: { lat: 28.6139, lng: 77.209 } });
    expect(trains.length).toBeGreaterThan(0);
    expect(trains[0].changeAt).toBeUndefined();
    expect(trains.every((t) => (t.doorToDoorMin ?? 0) > t.durationMin!)).toBe(true);
  });

  it("suggests a one-change connection when there is no direct train", () => {
    const trains = searchDirectTrains({ origin: { lat: 14.5479, lng: 74.3188 }, destination: { lat: 30.0869, lng: 78.2676 } });
    expect(trains.length).toBeGreaterThan(0);
    expect(trains.some((t) => t.changeAt)).toBe(true);
  });

  it("finds the nearest airport", () => {
    expect(bestAirportNear(17.4504, 78.6838)?.code).toBe("HYD");
  });
});

describe("station search from a few letters", () => {
  const hyderabad = { lat: 17.385, lng: 78.4867 };

  it("'ram' near Telangana suggests Ramagundam (RDM) first", () => {
    expect(stationMatches("ram", hyderabad)[0].code).toBe("RDM");
  });

  it("tolerates spelling ('ramagundam' finds the 'Ramgundam' station)", () => {
    expect(stationMatches("ramagundam")[0].code).toBe("RDM");
  });

  it("matches station codes and partial names", () => {
    expect(stationMatches("SC")[0].code).toBe("SC");
    expect(stationMatches("secu")[0].code).toBe("SC");
    expect(stationMatches("madg")[0].code).toBe("MAO");
  });
});
