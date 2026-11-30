/**
 * stay — THE STAY'S RULES, PURE (STAY-01, 2026-10-12).
 *
 * A stay is where the user is from a first day to a last day, inclusive —
 * "Chiang Mai, Oct 20 → Nov 2", "Los Angeles, Nov 3 → Feb 2". Calendar DAYS
 * ('YYYY-MM-DD'), never instants, never a zone. One user's stays never overlap
 * (the migration's trigger holds it; the routes refuse it by name first).
 *
 * Here: what the routes accept (stayInput — the one rule for a place and two
 * days), whether two spans meet (overlaps), which stay covers a day
 * (coveringStay), where a day sits in its stay (stayDay — "DAY 3 OF 14"), the
 * last day a length gives (endsOnFor — a week, a month, three months or N days),
 * and the words. No fetch, no clock, no Prisma — the tests drive every rule.
 */
import { isIsoDay } from '@/lib/budget/days';

/** A stay as the routes answer it: both days 'YYYY-MM-DD'. */
export interface StayRow {
  readonly id: string;
  readonly place: string;
  readonly starts_on: string;
  readonly ends_on: string;
}

export interface StaySpan {
  readonly startsOn: string;
  readonly endsOn: string;
}

export interface StayValues extends StaySpan {
  readonly place: string;
}

/** A row's days as 'YYYY-MM-DD' — @db.Date is UTC midnight. */
export const stayRowOf = (row: { readonly id: string; readonly place: string; readonly starts_on: Date; readonly ends_on: Date }): StayRow => ({
  id: row.id,
  place: row.place,
  starts_on: row.starts_on.toISOString().slice(0, 10),
  ends_on: row.ends_on.toISOString().slice(0, 10),
});

/** A 'YYYY-MM-DD' day as the @db.Date value Prisma writes — UTC midnight. */
export const asDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/** The fixed tag the migration's trigger raises with; the routes read it back as a 409. */
export const OVERLAP_TAG = 'STAY_OVERLAP';
export const PLACE_MAX = 80;

export type StayField = 'place' | 'starts_on' | 'ends_on';

export type StayInputResult =
  | { readonly ok: true; readonly value: StayValues }
  | { readonly ok: false; readonly field: StayField; readonly message: string };

/** HANDOFF-01 (2026-11-30): THE ONE READING OF A PLACE — trimmed, its inner spaces one. stayInput reads a place by it; placeKey adds only that letters' case is ignored. */
export const cleanPlace = (place: string): string => place.trim().replace(/\s+/g, ' ');
/** HANDOFF-01: two places are the same place when their keys are — read as stayInput reads a place, letters' case ignored. */
export const placeKey = (place: string): string => cleanPlace(place).toLowerCase();

/**
 * ROWPLACE-01 (Alex, 2026-11-30): THE ONE PLACE RULE — what a place is, wherever one is typed: a trip's (stayInput, below) and a row's own
 * CITY · REGION · COUNTRY (operations_routines.place — the routines routes, the sheet's three boxes). Null, absent, or blank once read as
 * cleanPlace reads a place → none. Text → the place as cleanPlace reads it, its control characters and its length refused in stayInput's own
 * words (lifted here unchanged). Anything else → refused by name (PLACE_TEXT_WORDS). The caller names the field.
 */
export type PlaceRead = { readonly ok: true; readonly place: string | null } | { readonly ok: false; readonly message: string };
export const PLACE_TEXT_WORDS = 'a place is text — or null, or blank, for none';
export function readPlace(raw: unknown): PlaceRead {
  if (raw === null || raw === undefined) return { ok: true, place: null };
  if (typeof raw !== 'string') return { ok: false, message: PLACE_TEXT_WORDS };
  const place = cleanPlace(raw);
  if (place.length === 0) return { ok: true, place: null };
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(place)) return { ok: false, message: 'control characters are not a place' };
  if (place.length > PLACE_MAX) return { ok: false, message: `at most ${PLACE_MAX} characters (${place.length} given)` };
  return { ok: true, place };
}

/**
 * The one rule for what a stay is given: place a string, trimmed, 1–80
 * characters (the migration's CHECK and VARCHAR(80)); starts_on and ends_on
 * real 'YYYY-MM-DD' days; the last day on or after the first (the CHECK).
 * Refuses the first bad field by name; never fills one in.
 */
export function stayInput(body: unknown): StayInputResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, field: 'place', message: 'the body must be an object with place, starts_on and ends_on' };
  }
  const b = body as Record<string, unknown>;
  if (typeof b.place !== 'string') return { ok: false, field: 'place', message: 'required (a string — the place as you name it)' };
  // ROWPLACE-01 (2026-11-30): the place read by the one place rule (readPlace, above) — cleanPlace, then its control characters and its length,
  // refused in these same words; a blank, which that rule reads as none, is no stay's place. HANDOFF-01's cleanPlace, and these checks, stood here until then.
  const read = readPlace(b.place);
  if (!read.ok) return { ok: false, field: 'place', message: read.message };
  if (read.place === null) return { ok: false, field: 'place', message: 'required (a blank is no place)' };
  const place = read.place;
  if (!isIsoDay(b.starts_on)) return { ok: false, field: 'starts_on', message: `starts_on ${JSON.stringify(b.starts_on)} is not a 'YYYY-MM-DD' day` };
  if (!isIsoDay(b.ends_on)) return { ok: false, field: 'ends_on', message: `ends_on ${JSON.stringify(b.ends_on)} is not a 'YYYY-MM-DD' day` };
  if (b.ends_on < b.starts_on) return { ok: false, field: 'ends_on', message: `ends_on ${b.ends_on} is before starts_on ${b.starts_on}` };
  return { ok: true, value: { place, startsOn: b.starts_on, endsOn: b.ends_on } };
}

/** Two spans meet when they share a day — both ends inclusive (the trigger's test). */
export const overlaps = (a: StaySpan, b: StaySpan): boolean => a.startsOn <= b.endsOn && a.endsOn >= b.startsOn;

const spanOf = (s: StayRow): StaySpan => ({ startsOn: s.starts_on, endsOn: s.ends_on });

/** The stay a day falls in, or null. One user's stays never overlap, so there is at most one. */
export function coveringStay(stays: readonly StayRow[], day: string): StayRow | null {
  const found = stays.filter((s) => s.starts_on <= day && day <= s.ends_on);
  if (found.length > 1) throw new Error(`stay: ${found.length} stays cover ${day} — the database holds one (${found.map((s) => s.id).join(', ')})`);
  return found.length === 1 ? found[0] : null;
}

/** The stays that meet `span`, other than `exceptId` (the row being edited). */
export const meeting = (stays: readonly StayRow[], span: StaySpan, exceptId: string | null = null): StayRow[] =>
  stays.filter((s) => s.id !== exceptId && overlaps(spanOf(s), span));

const DAY_MS = 86_400_000;
const utc = (day: string): number => Date.parse(`${day}T00:00:00.000Z`);
const isoOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/**
 * HANDOFF-01 (Alex, 2026-11-30 — "those cells should not have locked"): A NEW TRIP TAKES ITS HAND-OFF DAY. A trip asked for from `startsOn` to
 * `endsOn`, read against the caller's trips:
 *   · plain   — no trip covers startsOn (coveringStay): the stays POST's own create, as ever (an overlap refused there);
 *   · same    — the covering trip's place is the place (placeKey): nothing is written, the row joins it;
 *   · shorten — startsOn is the covering trip's last day, and it started before: it ends the day before, then the new trip is created;
 *   · replace — the covering trip is one day, startsOn: it becomes the new trip — its place and its last day, its id kept;
 *   · refused — any other day of a trip (its first day of several, or its middle), by name (HANDOFF_INSIDE_WORDS).
 * After the shorten or the replace the new span must meet no other trip — over the trips with the covering one as it would stand, as the dated
 * move does (routineMove.ts) — else refused in overlapWords. Pure: the stays POST decides by it, and the "+ expense" row says it first.
 */
export type HandOff =
  | { readonly kind: 'plain' }
  | { readonly kind: 'same'; readonly stay: StayRow }
  | { readonly kind: 'shorten'; readonly from: StayRow; readonly shorten: { readonly id: string; readonly ends_on: string }; readonly create: { readonly place: string; readonly starts_on: string; readonly ends_on: string }; readonly words: string }
  | { readonly kind: 'replace'; readonly from: StayRow; readonly id: string; readonly to: { readonly place: string; readonly starts_on: string; readonly ends_on: string }; readonly words: string }
  | { readonly kind: 'refused'; readonly words: string };

/** The day before a 'YYYY-MM-DD' day. */
const dayBeforeOf = (day: string): string => isoOf(utc(day) - DAY_MS);

export function handOffOf(stays: readonly StayRow[], place: string, startsOn: string, endsOn: string): HandOff {
  if (!isIsoDay(startsOn) || !isIsoDay(endsOn) || endsOn < startsOn) throw new Error(`stay: a hand-off is asked for a span — ${JSON.stringify(startsOn)} to ${JSON.stringify(endsOn)} is not one (stayInput reads it first)`);
  const covering = coveringStay(stays, startsOn);
  if (covering === null) return { kind: 'plain' };
  if (placeKey(covering.place) === placeKey(place)) return { kind: 'same', stay: covering };
  const span = { startsOn, endsOn };
  if (startsOn === covering.ends_on && covering.starts_on < startsOn) {
    const dayBefore = dayBeforeOf(startsOn);
    const met = meeting(stays.map((s) => (s.id === covering.id ? { ...s, ends_on: dayBefore } : s)), span);
    if (met.length > 0) return { kind: 'refused', words: overlapWords(span, met[0]) };
    return { kind: 'shorten', from: covering, shorten: { id: covering.id, ends_on: dayBefore }, create: { place, starts_on: startsOn, ends_on: endsOn }, words: HANDOFF_SHORTEN_WORDS(place, startsOn, endsOn, covering.place, dayBefore) };
  }
  if (covering.starts_on === startsOn && covering.ends_on === startsOn) {
    const met = meeting(stays, span, covering.id);
    if (met.length > 0) return { kind: 'refused', words: overlapWords(span, met[0]) };
    return { kind: 'replace', from: covering, id: covering.id, to: { place, starts_on: startsOn, ends_on: endsOn }, words: HANDOFF_REPLACE_WORDS(place, startsOn, endsOn, covering.place) };
  }
  return { kind: 'refused', words: HANDOFF_INSIDE_WORDS(startsOn, covering) };
}

/** HANDOFF-01: the stays POST's handOff — true, or absent; anything else is refused by name (HANDOFF_FIELD_WORDS). */
export function handOffInput(body: unknown): { readonly ok: true; readonly handOff: boolean } | { readonly ok: false; readonly message: string } {
  if (typeof body !== 'object' || body === null || !Object.prototype.hasOwnProperty.call(body, 'handOff')) return { ok: true, handOff: false };
  return (body as Record<string, unknown>).handOff === true ? { ok: true, handOff: true } : { ok: false, message: HANDOFF_FIELD_WORDS };
}
/** A UTC instant from calendar parts, month 0-based, overflowing like Date.UTC — but never remapping years 0–99 (setUTCFullYear). */
const utcParts = (y: number, m0: number, d: number): number => { const t = new Date(0); t.setUTCFullYear(y, m0, d); return t.getTime(); };

/** How many days a span holds, both ends counted; a span whose last day is before its first is refused, never a negative count. */
export function stayLength(span: StaySpan): number {
  if (span.endsOn < span.startsOn) throw new Error(`stay: ${span.startsOn}..${span.endsOn} ends before it starts`);
  return (utc(span.endsOn) - utc(span.startsOn)) / DAY_MS + 1;
}

/** Where `day` sits in its stay: n (1 on the first day) of the stay's length; null when the day is outside it. */
export function stayDay(stay: StaySpan, day: string): { readonly n: number; readonly of: number } | null {
  if (day < stay.startsOn || day > stay.endsOn) return null;
  return { n: (utc(day) - utc(stay.startsOn)) / DAY_MS + 1, of: stayLength(stay) };
}

export type StayPreset = 'week' | 'month' | 'quarter' | { readonly days: number };

/**
 * The last day a length gives from a first day: a week is 7 days; a month ends
 * the day before the same date next month (Oct 20 → Nov 19), or on that month's
 * last day when it has no such date (Jan 31 → Feb 28); three months likewise
 * (Nov 3 → Feb 2); N days is N days, the first counted. N below 1 throws.
 */
export function endsOnFor(startsOn: string, preset: StayPreset): string {
  if (!isIsoDay(startsOn)) throw new Error(`stay: the first day ${JSON.stringify(startsOn)} is not a 'YYYY-MM-DD' day`);
  if (typeof preset === 'object') {
    if (!Number.isInteger(preset.days) || preset.days < 1) throw new Error(`stay: a stay is at least 1 day, not ${preset.days}`);
    return isoOf(utc(startsOn) + (preset.days - 1) * DAY_MS);
  }
  if (preset === 'week') return isoOf(utc(startsOn) + 6 * DAY_MS);
  const months = preset === 'month' ? 1 : 3;
  const [y, m, d] = startsOn.split('-').map(Number);
  const targetLast = utcParts(y, m - 1 + months + 1, 0); // day 0 of the month after = the target month's last day
  const sameDate = utcParts(y, m - 1 + months, d); // overflows past the target month when it has no such date
  // The day before the same date `months` on — or the target month's last day when that date does not exist there.
  return isoOf(sameDate > targetLast ? targetLast : sameDate - DAY_MS);
}

/**
 * LEDGER-01 (Alex, 2026-10-16): THE ONE SPLIT OF A PLACE — the city before the
 * place's FIRST comma, the country after it, each trimmed. No comma: the whole
 * place is the city and there is no country (null — never a guessed one). The
 * caption's tags (day/dayCard.ts captionTags) and the ledger's CITY and COUNTRY
 * read it; a second split would let the two disagree.
 *
 * COALEVELS-01 (Alex, 2026-11-27): THE PLACE HAS THREE PARTS — city, REGION,
 * country. No comma: the city alone (region and country null). ONE comma: the
 * city and the country, no region — as it always read. MORE: the city before the
 * FIRST comma, the country after the LAST, and the region what stands between,
 * trimmed (a place of four parts keeps its two middle ones together, comma and
 * all). The ledger's REGION reads it, and the caption tags it.
 */
export interface PlaceParts {
  readonly city: string;
  readonly region: string | null;
  readonly country: string | null;
}

export function placeParts(place: string): PlaceParts {
  const first = place.indexOf(',');
  if (first < 0) return { city: place.trim(), region: null, country: null };
  const last = place.lastIndexOf(',');
  return { city: place.slice(0, first).trim(), region: last === first ? null : place.slice(first + 1, last).trim(), country: place.slice(last + 1).trim() };
}

// ── WORDS ───────────────────────────────────────────────────────────────────

export const NO_STAY_WORDS = 'NO STAY';
export const STAY_NOT_READ_WORDS = 'STAY NOT READ';
/** "day 3 of 14" — the bar's lowercase twin of stayDayWords. */
export const stayAtWords = (n: number, of: number): string => `day ${n} of ${of}`;
export const otherStaysWords = (shown: boolean, n: number): string => `${shown ? 'hide' : 'show'} ${n === 1 ? '1 other stay' : `${n} other stays`}`;
export const STAY_LOADING_WORDS = 'loading the stay…';
export const RACE_WORDS = (startsOn: string, endsOn: string): string => `${startsOn} to ${endsOn} meets another stay (written moments ago)`;
export const deleteStayQuestion = (s: StayRow): string => `Delete the stay "${s.place}" (${s.starts_on} to ${s.ends_on})? The audit log keeps it; the card forgets it.`;
export const stayDayWords = (n: number, of: number): string => `DAY ${n} OF ${of}`;
export const stayLengthWords = (of: number): string => (of === 1 ? '1 day' : `${of} days`);
export const overlapWords = (span: StaySpan, other: StayRow): string =>
  `${span.startsOn} to ${span.endsOn} meets the stay "${other.place}" (${other.starts_on} to ${other.ends_on})`;
/** HANDOFF-01 (Alex, 2026-11-30): a new place typed on any other day of a trip — its first day of several, or its middle. */
export const HANDOFF_INSIDE_WORDS = (day: string, trip: StayRow): string =>
  `${day} is inside the trip "${trip.place}" (${trip.starts_on} → ${trip.ends_on}) — a trip's first day or middle is changed on Home's stay bar`;
/** HANDOFF-01: the new trip takes the covering trip's last day — it ends the day before. */
export const HANDOFF_SHORTEN_WORDS = (place: string, startsOn: string, endsOn: string, old: string, dayBefore: string): string => `${place} takes ${startsOn} → ${endsOn} · ${old} ends ${dayBefore}`;
/** HANDOFF-01: a one-day trip on the day becomes the new trip. */
export const HANDOFF_REPLACE_WORDS = (place: string, startsOn: string, endsOn: string, old: string): string => `${place} takes ${startsOn} → ${endsOn} · the one-day trip ${old} on ${startsOn} becomes it`;
/** HANDOFF-01: the stays POST's handOff, anything but true or absent. */
export const HANDOFF_FIELD_WORDS = 'handOff is true, or absent';
