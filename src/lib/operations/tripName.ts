/**
 * tripName — THE TRIP NAME, READ AS A TRIP (SHEET-01, Alex, 2026-11-28). PURE: no request, no clock, no Prisma.
 *
 * His sheet names each row's trip in its Trip Name column — the place, then the trip's dates in parentheses: "Pine Cove, Lake
 * District, Norland (April 2 - 6, 2028)". A trip is a STAY (src/lib/operations/stay.ts): a place from a first day to a last day,
 * both inclusive, and one user's stays never share a day. Here:
 *   · readTripName — one name: the place by stay.ts stayInput's own place rule, and its two days, in three shapes. Refused by name;
 *     nothing is guessed ("???" is no day).
 * ROWPLACE-01 (Alex, 2026-11-30) — THE PASTE WRITES NO TRIP: a row's Trip Name is that row's place (pasteRows.ts tripPlaceOf reads it here; its
 * dates are not kept). tripsOf (the paste's distinct names, THE SHARED DAY), tripAddsOf (each trip against the stays that stand), firstDayOf
 * and the trips' words — PASTE_TRIPS_WORDS, tripWords, tripAddWords, tripRefusedWords, pasteTripMeetsWords — stood here, with Trip, TripRefused
 * and TripAdd, until then: the save wrote the added trips first.
 */
import { isIsoDay } from '@/lib/budget/days';
import { stayInput } from '@/lib/operations/stay';

// ── 1 · ONE NAME ────────────────────────────────────────────────────────────

export type TripNameRead = { readonly ok: true; readonly place: string; readonly startsOn: string; readonly endsOn: string } | { readonly ok: false; readonly why: string };

export const TRIP_NO_DATES_WORDS = 'no dates in parentheses after the place';
export const tripDatesWords = (dates: string): string => `${JSON.stringify(dates)} is not "Month D - Month D, YYYY"`;
export const tripMonthWords = (word: string): string => `${JSON.stringify(word)} is not a month`;
export const tripDayWords = (day: string): string => `${day} is not a day`;
export const tripBackwardsWords = (startsOn: string, endsOn: string): string => `its last day ${endsOn} is before its first ${startsOn}`;

/** The months by their full English names, in order. */
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'] as const;
/** A month's number (1–12) by its full name, any case — or null. */
const monthOf = (word: string): number | null => {
  const at = MONTHS.indexOf(word.toLowerCase() as (typeof MONTHS)[number]);
  return at < 0 ? null : at + 1;
};
const isoOf = (year: number, month: number, day: number): string => `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** The text cleaned: trimmed, runs of spaces one. */
const cleanOf = (text: string): string => text.trim().replace(/\s+/g, ' ');
/** The place and the dates: the text before the LAST " (", and what stands inside the closing parenthesis that ends the text. */
const splitOf = (text: string): { readonly place: string; readonly dates: string } | null => {
  const open = text.lastIndexOf(' (');
  if (open < 0 || !text.endsWith(')')) return null;
  return { place: text.slice(0, open), dates: text.slice(open + 2, -1) };
};
/** The first day as "Month D" or "Month D, YYYY"; the last as "D, YYYY" or "Month D, YYYY". The dash between, spaces around it optional. */
const FIRST_RE = /^([A-Za-z]+) (\d{1,2})(?:, (\d{4}))?$/;
const LAST_RE = /^(?:([A-Za-z]+) )?(\d{1,2}), (\d{4})$/;

/**
 * ONE NAME, READ. Three shapes: "Month D - D, YYYY", "Month D - Month D, YYYY", "Month D, YYYY - Month D, YYYY". A first day with no
 * year takes the last day's year — or the year before, when its month comes after the last day's. Each day is a real day (days.ts
 * isIsoDay) and the last is on or after the first. Then the place, by stay.ts stayInput's own place rule (its message, prefixed "the
 * place — "). The first refusal is the answer.
 */
export function readTripName(text: string): TripNameRead {
  const split = splitOf(cleanOf(text));
  if (split === null) return { ok: false, why: TRIP_NO_DATES_WORDS };
  const halves = split.dates.split(/ ?- ?/);
  const first = halves.length === 2 ? FIRST_RE.exec(halves[0]) : null;
  const last = halves.length === 2 ? LAST_RE.exec(halves[1]) : null;
  // The three shapes, and no fourth: a first day with its own year needs a last day with its own month.
  if (first === null || last === null || (first[3] !== undefined && last[1] === undefined)) return { ok: false, why: tripDatesWords(split.dates) };
  const firstMonth = monthOf(first[1]);
  if (firstMonth === null) return { ok: false, why: tripMonthWords(first[1]) };
  const lastMonth = last[1] === undefined ? firstMonth : monthOf(last[1]);
  if (lastMonth === null) return { ok: false, why: tripMonthWords(last[1]) };
  const lastYear = Number(last[3]);
  const firstYear = first[3] !== undefined ? Number(first[3]) : firstMonth > lastMonth ? lastYear - 1 : lastYear;
  const startsOn = isoOf(firstYear, firstMonth, Number(first[2]));
  if (!isIsoDay(startsOn)) return { ok: false, why: tripDayWords(startsOn) };
  const endsOn = isoOf(lastYear, lastMonth, Number(last[2]));
  if (!isIsoDay(endsOn)) return { ok: false, why: tripDayWords(endsOn) };
  if (endsOn < startsOn) return { ok: false, why: tripBackwardsWords(startsOn, endsOn) };
  const stay = stayInput({ place: split.place, starts_on: startsOn, ends_on: endsOn });
  if (!stay.ok) {
    if (stay.field !== 'place') throw new Error(`tripName: stay.ts refused ${stay.field} of two days read whole — ${stay.message}`);
    return { ok: false, why: `the place — ${stay.message}` };
  }
  return { ok: true, place: stay.value.place, startsOn, endsOn };
}
