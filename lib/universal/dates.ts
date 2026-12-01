// lib/universal/dates.ts — small, dependency-free date helpers (browser + server).
// All dates are "YYYY-MM-DD" in the traveller's local time.

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function isValidISODate(s: string | null | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = fromISODate(s);
  return !Number.isNaN(d.getTime()) && toISODate(d) === s;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(iso: string, days: number): string {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** "06:25 AM" -> minutes after midnight (null if unparseable) */
export function parseClock(clock: string): number | null {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(clock.trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}

export function formatClock(d: Date): string {
  let h = d.getHours();
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${pad(h)}:${pad(d.getMinutes())} ${ap}`;
}

/** "Tue, 2 Dec" */
export function formatDay(iso: string): string {
  return fromISODate(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/** Local "YYYY-MM-DDTHH:00" key, matching Open-Meteo's hourly timestamps */
export function localHourKey(d: Date): string {
  return `${toISODate(d)}T${pad(d.getHours())}:00`;
}

/**
 * When to leave home: train departure on the travel date, shifted by any expected delay,
 * minus the road time and the safety buffer.
 */
export function computeLeaveAt(
  travelDateISO: string,
  departureClock: string,
  roadMin: number,
  bufferMin: number,
  delayMin = 0
): Date | null {
  const dep = parseClock(departureClock);
  if (dep == null || !isValidISODate(travelDateISO)) return null;
  const d = fromISODate(travelDateISO);
  d.setMinutes(dep + delayMin - roadMin - bufferMin);
  return d;
}

/** Next Saturday (or today if it is Saturday) */
export function nextWeekendISO(from = new Date()): string {
  const d = new Date(from);
  const diff = (6 - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + diff);
  return toISODate(d);
}

/** "18:05" (from <input type="time">) -> "06:05 PM" */
export function clock24To12(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return "10:00 AM";
  let h = Number(m[1]) % 24;
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${m[2]} ${ap}`;
}
