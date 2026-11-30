// lib/universal/intent.ts — turns plain-language trip requests into search fields.
// Rule-based so it works offline; Gemini (if configured) is tried first by the API route.
import { addDays, isValidISODate, nextWeekendISO, toISODate } from "./dates";

export type Interest =
  | "waterfall"
  | "beach"
  | "temple"
  | "fort"
  | "lake"
  | "hills"
  | "wildlife"
  | "museum"
  | "trek"
  | "heritage";

export interface TripIntent {
  origin?: string;
  destination?: string;
  radiusKm?: number;
  interest?: Interest;
  date?: string; // YYYY-MM-DD
}

export const INTERESTS: Record<Interest, { label: string; words: RegExp; match: RegExp }> = {
  waterfall: { label: "waterfalls", words: /\bwater\s?falls?\b|\bfalls\b/i, match: /water\s?fall|\bfalls\b/i },
  beach: { label: "beaches", words: /\bbeach(es)?\b|\bseaside\b|\bcoast\b/i, match: /beach/i },
  temple: { label: "temples", words: /\btemples?\b|\bpilgrimage\b|\bshrines?\b/i, match: /temple|shrine|math\b|mandir|jyotirlinga/i },
  fort: { label: "forts", words: /\bforts?\b|\bcastles?\b/i, match: /\bfort\b|fortress|\bdurg\b|\bgarh\b|qila/i },
  lake: { label: "lakes", words: /\blakes?\b/i, match: /lake|sarovar|\btal\b|reservoir/i },
  hills: { label: "hill stations", words: /\bhill\s?stations?\b|\bhills?\b|\bmountains?\b/i, match: /hill station|hills?\b|peak|mountain|ghat/i },
  wildlife: { label: "wildlife", words: /\bwildlife\b|\bsafari\b|\bnational parks?\b|\btigers?\b|\bsanctuar(y|ies)\b/i, match: /national park|wildlife|sanctuary|tiger reserve|reserve/i },
  museum: { label: "museums", words: /\bmuseums?\b/i, match: /museum/i },
  trek: { label: "treks", words: /\btreks?\b|\btrekking\b|\bhikes?\b|\bhiking\b/i, match: /peak|trek|mountain|hill/i },
  heritage: { label: "heritage sites", words: /\bheritage\b|\bhistoric(al)?\b|\bruins\b|\bmonuments?\b|\bpalaces?\b/i, match: /heritage|fort|palace|ruins|monument|tomb|archaeolog|unesco/i },
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const STOP = "(?:on|this|next|for|with|under|within|around|upto|up\\s+to|less|tomorrow|today|by|during|somewhere|anywhere|near|in\\s+\\d)";

function clean(place: string | undefined): string | undefined {
  if (!place) return undefined;
  let p = place.replace(/^(?:the|a|an)\s+/i, "").replace(/[.,!?]+$/g, "").trim();
  if (!p || /^(somewhere|anywhere|some\s?place|a\s+place|any\s?place)\b/i.test(p)) return undefined;
  // "a waterfall" / "beaches" etc. are interests, not destinations
  if (Object.values(INTERESTS).some((i) => i.words.test(p) && p.split(/\s+/).length <= 3)) return undefined;
  if (p.length < 2) return undefined;
  return p;
}

function parseDate(text: string, today: Date): string | undefined {
  const t = text.toLowerCase();
  if (/\bday after tomorrow\b/.test(t)) return addDays(toISODate(today), 2);
  if (/\btomorrow\b/.test(t)) return addDays(toISODate(today), 1);
  if (/\btoday\b|\btonight\b/.test(t)) return toISODate(today);
  if (/\bweekend\b|\bsaturday\b/.test(t)) return nextWeekendISO(today);
  if (/\bsunday\b/.test(t)) return addDays(nextWeekendISO(today), 1);
  // "12 dec", "12th december", "dec 12"
  const a = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/.exec(t);
  const b = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b/.exec(t);
  const day = a ? Number(a[1]) : b ? Number(b[2]) : null;
  const mon = a ? MONTHS.indexOf(a[2]) : b ? MONTHS.indexOf(b[1]) : -1;
  if (day && mon >= 0) {
    let d = new Date(today.getFullYear(), mon, day);
    if (d.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
      d = new Date(today.getFullYear() + 1, mon, day);
    }
    const iso = toISODate(d);
    return isValidISODate(iso) ? iso : undefined;
  }
  return undefined;
}

export function parseIntentRules(text: string, today = new Date()): TripIntent {
  const t = text.replace(/\s+/g, " ").trim();
  const intent: TripIntent = {};

  const fromTo = new RegExp(`\\bfrom\\s+(.+?)\\s+to\\s+(.+?)(?=\\s+${STOP}\\b|[,.!?]|$)`, "i").exec(t);
  const plainTo = new RegExp(`^(?:go(?:ing)?\\s+|trip\\s+|travel(?:ling)?\\s+)?(.+?)\\s+to\\s+(.+?)(?=\\s+${STOP}\\b|[,.!?]|$)`, "i").exec(t);
  const fromOnly = new RegExp(`\\bfrom\\s+(.+?)(?=\\s+(?:to|somewhere|anywhere|${STOP})\\b|[,.!?]|$)`, "i").exec(t);
  const toOnly = new RegExp(`\\bto\\s+(.+?)(?=\\s+${STOP}\\b|[,.!?]|$)`, "i").exec(t);

  if (fromTo) {
    intent.origin = clean(fromTo[1]);
    intent.destination = clean(fromTo[2]);
  } else if (fromOnly) {
    intent.origin = clean(fromOnly[1]);
    if (toOnly && toOnly.index > fromOnly.index) intent.destination = clean(toOnly[1]);
  } else if (plainTo) {
    intent.origin = clean(plainTo[1].replace(/^(?:weekend|trip|a trip|plan)\s+/i, ""));
    intent.destination = clean(plainTo[2]);
  }

  if (!intent.origin) {
    const near = new RegExp(`\\b(?:near|around|close to|starting at|starting from)\\s+(?!\\d)(.+?)(?=\\s+${STOP}\\b|[,.!?]|$)`, "i").exec(t);
    if (near) intent.origin = clean(near[1]);
  }

  const r = /(?:under|within|less than|up\s?to|around|max(?:imum)?)\s*(\d{1,4})\s*(?:km|kms|kilomet)/i.exec(t) || /\b(\d{1,4})\s*(?:km|kms)\b/i.exec(t);
  if (r) intent.radiusKm = Math.min(500, Math.max(5, Number(r[1])));

  for (const [key, def] of Object.entries(INTERESTS) as [Interest, (typeof INTERESTS)[Interest]][]) {
    if (def.words.test(t)) {
      intent.interest = key;
      break;
    }
  }

  intent.date = parseDate(t, today);
  return intent;
}

/** Validate/normalise whatever Gemini returned */
export function sanitizeIntent(raw: any): TripIntent | null {
  if (!raw || typeof raw !== "object") return null;
  const out: TripIntent = {};
  if (typeof raw.origin === "string" && raw.origin.trim()) out.origin = clean(raw.origin);
  if (typeof raw.destination === "string" && raw.destination.trim()) out.destination = clean(raw.destination);
  const rk = Number(raw.radiusKm);
  if (Number.isFinite(rk) && rk > 0) out.radiusKm = Math.min(500, Math.max(5, Math.round(rk)));
  if (typeof raw.interest === "string" && raw.interest in INTERESTS) out.interest = raw.interest as Interest;
  if (typeof raw.date === "string" && isValidISODate(raw.date)) out.date = raw.date;
  return out;
}
