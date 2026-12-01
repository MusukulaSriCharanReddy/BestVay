// app/api/ai/brief/route.ts
// Three calm lines summarising the trip. Gemini writes them when configured; every time or
// number it uses must come from the facts we computed — otherwise we use the built-in template.
import { NextRequest, NextResponse } from "next/server";
import { geminiJSON } from "@/lib/universal/gemini";

export const runtime = "nodejs";

interface BriefFacts {
  origin: string;
  destination: string;
  day: string; // "Tue, 2 Dec"
  leaveBy?: string | null; // "05:40 AM"
  ride?: string;
  boardingStation?: string;
  alightingStation?: string;
  train?: { name: string; number: string; departs: string; arrives: string; changeAt?: string | null } | null;
  flight?: { from: string; to: string; departs: string } | null;
  rain?: string | null;
  topPlaces?: string[];
}

function template(f: BriefFacts): string[] {
  const lines: string[] = [];
  if (f.flight && f.leaveBy) {
    lines.push(`Leave ${f.origin} by ${f.leaveBy} on ${f.day} and take ${f.ride || "a cab"} to ${f.flight.from} airport.`);
    lines.push(`Your flight to ${f.flight.to} departs at ${f.flight.departs} — check in about two hours before.`);
  } else if (f.train && f.leaveBy) {
    lines.push(`Leave ${f.origin} by ${f.leaveBy} on ${f.day} and take ${f.ride || "a cab"} to ${f.boardingStation}.`);
    lines.push(
      `Board the ${f.train.name} at ${f.train.departs}` +
        (f.train.changeAt ? `, change at ${f.train.changeAt},` : "") +
        ` and reach ${f.alightingStation} at ${f.train.arrives}.`
    );
  } else {
    lines.push(`No train fits this trip well — compare the flight option for ${f.day}.`);
  }
  if (f.topPlaces?.length) {
    lines.push(
      `In ${f.destination}, start with ${f.topPlaces[0]}${f.topPlaces[1] ? `, then ${f.topPlaces[1]}` : ""}.` +
        (f.rain ? " Keep an umbrella handy." : "")
    );
  } else if (f.rain) {
    lines.push("Rain is likely when you set out, so keep an umbrella handy.");
  }
  return lines.slice(0, 3);
}

const SYSTEM = `You write a calm, friendly 3-line trip brief for a traveller in India.
Use ONLY the facts provided. Never invent or change times, dates, train names, numbers, stations or places.
Each line under 22 words, plain language, no emojis, no markdown. Reply as JSON: {"lines": ["...", "...", "..."]}`;

/** Every clock time in the output must appear in the facts */
function grounded(lines: string[], f: BriefFacts): boolean {
  const factText = JSON.stringify(f);
  const times = lines.join(" ").match(/\b\d{1,2}:\d{2}\s?(?:AM|PM)?\b/gi) || [];
  return times.every((t) => factText.includes(t.replace(/\s?(AM|PM)$/i, "").padStart(5, "0")) || factText.includes(t));
}

export async function POST(req: NextRequest) {
  let facts: BriefFacts;
  try {
    facts = await req.json();
  } catch {
    return NextResponse.json({ error: "facts required" }, { status: 400 });
  }
  if (!facts?.origin || !facts?.destination) return NextResponse.json({ error: "facts required" }, { status: 400 });

  const ai = await geminiJSON<{ lines?: unknown }>(SYSTEM, JSON.stringify(facts), 12000);
  const lines = Array.isArray(ai?.lines)
    ? (ai!.lines as unknown[]).filter((l): l is string => typeof l === "string" && l.trim().length > 0).slice(0, 3)
    : [];
  if (lines.length >= 2 && grounded(lines, facts)) {
    return NextResponse.json({ lines, source: "gemini" });
  }
  return NextResponse.json({ lines: template(facts), source: "template" });
}
