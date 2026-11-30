// app/api/ai/plan/route.ts
// Plain-language trip search. Understands e.g. "weekend from Pune somewhere with waterfalls under 300 km".
//  - origin + destination  -> { action: "search" } (the page fills the form and searches)
//  - origin only           -> { action: "suggest" } real destinations matching the interest, within the radius
//  - no origin             -> { action: "clarify" }
import { NextRequest, NextResponse } from "next/server";
import { geminiJSON } from "@/lib/universal/gemini";
import { INTERESTS, parseIntentRules, sanitizeIntent, type TripIntent } from "@/lib/universal/intent";
import { geocodePlace } from "@/lib/universal/geocode";
import { regionalPlacesNear } from "@/lib/universal/places";
import { fromISODate, isValidISODate } from "@/lib/universal/dates";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `You convert an Indian traveller's message into search fields. Reply with JSON only:
{"origin": string|null, "destination": string|null, "radiusKm": number|null, "interest": one of ${Object.keys(INTERESTS)
  .map((k) => `"${k}"`)
  .join(", ")} or null, "date": "YYYY-MM-DD"|null}
Rules: copy place names exactly as written (do not guess a destination if the user didn't name one — use null).
"weekend" means the coming Saturday. Resolve relative dates using the given today's date. radiusKm only if a distance is stated.`;

export async function POST(req: NextRequest) {
  let body: { text?: string; today?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ action: "clarify", message: "Tell me where you're starting from and where you'd like to go." });
  }
  const text = (body.text || "").slice(0, 300).trim();
  if (!text) return NextResponse.json({ action: "clarify", message: "Type a trip, e.g. “weekend from Pune to a waterfall within 300 km”." });
  const today = isValidISODate(body.today) ? fromISODate(body.today!) : new Date();

  const rules = parseIntentRules(text, today);
  const ai = sanitizeIntent(
    await geminiJSON(SYSTEM, `Today is ${body.today || today.toDateString()}.\nMessage: ${text}`, 10000)
  );
  // Gemini first, rules fill any gaps
  const intent: TripIntent = { ...rules, ...Object.fromEntries(Object.entries(ai || {}).filter(([, v]) => v != null)) };
  const source = ai ? "gemini" : "rules";

  if (!intent.origin) {
    return NextResponse.json({
      action: "clarify",
      intent,
      source,
      message: "Where are you starting from? e.g. “from Pune to a waterfall within 300 km”.",
    });
  }
  if (intent.destination) {
    return NextResponse.json({ action: "search", intent, source });
  }

  // Origin only: suggest real places that match the interest within the radius
  const origin = await geocodePlace(intent.origin);
  if (!origin) {
    return NextResponse.json({ action: "clarify", intent, source, message: `Couldn't find “${intent.origin}” in India.` });
  }
  const radiusKm = intent.radiusKm ?? 250;
  const { places } = await regionalPlacesNear(origin.lat, origin.lng, radiusKm, "");
  const want = intent.interest ? INTERESTS[intent.interest].match : null;
  const suggestions = places
    .filter((p) => p.distanceKm >= 25 && p.distanceKm <= radiusKm)
    .filter((p) => !want || want.test(`${p.name} ${p.description ?? ""} ${(p as { kind?: string }).kind ?? ""}`))
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 6)
    .map((p) => ({
      name: p.name,
      description: p.description ?? "",
      distanceKm: Math.round(p.distanceKm),
      lat: p.coordinates.lat,
      lng: p.coordinates.lng,
      imageUrl: p.imageUrl ?? null,
    }));

  return NextResponse.json({
    action: "suggest",
    intent: { ...intent, radiusKm },
    source,
    origin: { name: origin.name, lat: origin.lat, lng: origin.lng },
    suggestions,
    message: suggestions.length
      ? `${intent.interest ? INTERESTS[intent.interest].label[0].toUpperCase() + INTERESTS[intent.interest].label.slice(1) : "Places"} within ${radiusKm} km of ${origin.name.split(",")[0]}`
      : `Nothing matching within ${radiusKm} km of ${origin.name.split(",")[0]}. Try a bigger distance.`,
  });
}
