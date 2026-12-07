/**
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE WORDS a live stop's page is drawn in: a stop after the trip log's last, read from the Time
 * sheet's own rows (src/lib/liveStops.ts) and drawn in the trip post's format (src/components/trip/LiveStopView.tsx). PURE, as
 * src/lib/tripPostPageWords.ts is: no clock, no locale call, no fetch, no React. Every NEW word of the page is typed ONCE, here, and
 * the view's JSX types none. A word the trip post already holds is read from its home (tripPostWords.ts, tripPostPageWords.ts,
 * wasHereWords.ts); every date is the one date module's (experienceWords.ts); every amount the one money formatter's
 * (books/functionalCurrency.ts functionalMoneyWords, with its cents, as the trip posts print); a row's under or over and its stars
 * are the sheet's own (operations/ledger.ts); a tag's @ is the vendors' (operations/planVendor.ts).
 *
 * No word drawn on the page holds a long dash: a name and its detail sit on two lines or are joined by JOIN. The browser title
 * alone keeps the typed stops' form. A day's meals and activities are "places" or "things"; the word "stop" means a stop of the trip.
 *
 *   liveCountWords(n)                "twenty-one" · "one hundred four" — 1 to 999, or thrown by name
 *   liveTitleWords(stop)             "Nine days in Port Lark, Gull Coast." — worked out from the days its journal shows (BLOG-FORMAT-01), never typed
 *   livePlaceLine(place)             "Port Lark, Gull Coast, Lowland"
 *   liveDatesWords(stop)             "Mar 4–13, 2027"
 *   liveStateWords(stop)             the state's line, and its count: "0 of 12 filled in."
 *   liveTileWords(stop)              the four figures: Flight · Stay / night · Ground transport / day · Fixed bookings — the typed pages' labels, the reader's figures (BLOG-FORMAT-01; Duration · Places · Budget · Budget / day until then)
 *   liveRowAmount(row)               a cost row's amount — ONE rule, read by the words and by the reader's four figures (BLOG-FORMAT-01)
 *   liveSectionWords(key, stop)      a section's tab, small heading, title and intro
 *   liveClockWords · liveSpanWords   "6pm" · "6:30pm" · "10am–1pm" · "1–6pm" · "9pm–midnight"
 *   liveHoursWords · LIVE_ROUTINE_TITLE_TAIL · liveRoutineKey · liveRoutineKeyWords · liveRoutineBarWords   the day's title — its hours and the typed post's tail ("12 hours 30 minutes. Intentionally spent."); its key, one line per category with its parts' minutes summed ("Trip Outings · 1h 30m"); the bar's words, the key's lines (DAYBAR-01, 2026-12-07: livePartKeyWords, a part's key line, until then)
 *   liveRowLabel · liveRowWhenWords · liveRowNameWords · liveRowStateWords · liveRowFootWords · liveChipWords   a day row's card
 *   liveTagHref · liveMapHref        a tag's link and a place's map link — fixed hosts, the text only inside the path or the query
 *   liveWeekWords(week)              "Week 1 · Mar 4–10, 2027"
 *   liveCostWords · livePartCostWords · liveTotalWords · liveShareWords   the two costs cards
 *   liveStopsAround(typed, stops, at)   the stop before and the stop after: the typed log's last before the first live stop
 *   liveReadWords(readAt)            "Read from my trip sheet Mar 2, 2027. It updates by itself as I fill the sheet in."
 *   liveMetadataWords(stop)          the browser title and the description
 */

import type { LiveStop, LiveStopCost, LiveStopFigureSaid, LiveStopPart, LiveStopPlace, LiveStopRow, LiveStopState, LiveStopWeek } from './liveStops';
import type { WasHereRow } from './wasHere';
import { dateWords, dayWords } from './experienceWords';
import { LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS, PLACE_JOIN, stopWords, titlePlace } from './wasHereWords';
import { NOT_IN_LOG, STOP_COST_LABELS, tripPostHref } from './tripPostWords';
import { JOIN, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TILE_LABELS, daysWords, daysUnit, nightsWords, spreadWords, type StopAround, type TileWords } from './tripPostPageWords';
import { footerStoryLinks, storyLinkParts } from './footerWords';
import { rateCents } from './tripFigures';
import { functionalMoneyWords } from './books/functionalCurrency';
import { WENT_WORD, ledgerStarsWords, underOverWords } from './operations/ledger'; import { SKIPPED_WORD } from './operations/stopRecord'; // BLOG-LIVE-01b (2026-12-06): the sheet's skipped word, for the name line — on this line, so no line below moves
import { instagramTagWords } from './operations/planVendor';
import { minutesText } from './activities/products'; // DAYBAR-01 (2026-12-07): a key line's hours — "9h" · "1h 30m" · "45m" — the activity cards' own, which the browser already loads

export class LiveStopWordsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LiveStopWordsError';
  }
}

// ── A COUNT IN WORDS ───────────────────────────────────────────────────────────────────────────────────────────

const ONES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'] as const;
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'] as const;
const HUNDRED = 'hundred';

/** A count in words, 1 to 999: "one" · "thirteen" · "twenty-one" · "one hundred four". Anything else is refused by name. */
export function liveCountWords(n: number): string {
  if (!Number.isSafeInteger(n) || n < 1 || n > 999) throw new LiveStopWordsError(`liveCountWords: ${String(n)} is not a whole number from 1 to 999`);
  const under = (m: number): string => (m < 20 ? ONES[m - 1] : m % 10 === 0 ? TENS[m / 10 - 2] : `${TENS[Math.floor(m / 10) - 2]}-${ONES[(m % 10) - 1]}`);
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return under(rest);
  return rest === 0 ? `${ONES[hundreds - 1]} ${HUNDRED}` : `${ONES[hundreds - 1]} ${HUNDRED} ${under(rest)}`;
}

/** A line's first letter as a capital: "twenty-one" → "Twenty-one". */
const capitalised = (words: string): string => `${words.charAt(0).toUpperCase()}${words.slice(1)}`;

// ── THE HEAD ────────────────────────────────────────────────────────────────────────────────────────────────

// PLACE_JOIN, the join between a place’s parts, is src/lib/wasHereWords.ts’s since HOME-LIVE-01 (2026-12-05): typed once, there, and imported above (`const PLACE_JOIN = ', ';` stood on this line until then).

/** The place line: the place's parts that are not null, joined ", ". */
export function livePlaceLine(place: LiveStopPlace): string {
  return [place.city, place.region, place.country].filter((part): part is string => part !== null).join(PLACE_JOIN);
}

// The title’s place — the city and the region, the region left out when it is null or the same word as the city — is src/lib/wasHereWords.ts titlePlace since HOME-LIVE-01 (2026-12-05):
// moved there whole, so the front door’s card of a live stop reads the ONE function without this file’s own imports behind it. Imported above; the title below reads it as it did.

/**
 * The title, worked out: the stop's days in words, capitalised, "days in" ("day in" at one), the place, a full stop. BLOG-FORMAT-01 (Alex,
 * 2026-12-05): A LIVE STOP'S TITLE COUNTS THE DAYS ITS JOURNAL SHOWS — stop.days, the days the reader builds (every date from `from` up to `to`, and
 * `to` itself when a day row falls on it) — and not stop.nights: a stay of nine nights with a row on its last morning is "Ten days in …". Until then
 * it counted the nights.
 */
export function liveTitleWords(stop: Pick<LiveStop, 'days' | 'place'>): string {
  const days = stop.days.length;
  return `${capitalised(liveCountWords(days))} ${daysUnit(days)} in ${titlePlace(stop.place)}.`;
}

/** The stay's dates, by the one date module. */
export function liveDatesWords(stop: Pick<LiveStop, 'from' | 'to'>): string {
  return dateWords(stop.from, stop.to);
}

/** The state's line, by state. */
export const LIVE_STATE_WORDS: Readonly<Record<LiveStopState, string>> = {
  next: 'Coming up. This fills in as I go.',
  now: 'I’m here now. This fills in as I go.',
  past: 'I’ve left. I’m still filling this one in.',
  final: 'Final. Everything is filled in.',
};

/** The state's line and, after it, how many of the rows that take a record are filled in: "0 of 12 filled in." */
export function liveStateWords(stop: Pick<LiveStop, 'state' | 'filled' | 'takes'>): { line: string; count: string } {
  return { line: LIVE_STATE_WORDS[stop.state], count: `${stop.filled} of ${stop.takes} filled in.` };
}

// ── THE FOUR FIGURES ────────────────────────────────────────────────────────────────────────────────────────────

// BLOG-FORMAT-01 (Alex, 2026-12-05): the four figures' labels are the typed pages' own — TILE_LABELS (src/lib/tripPostPageWords.ts), typed ONCE and read by
// both pages. The live page's own list stood on this line until then (LIVE_TILE_LABELS: Duration · Places · Budget · Budget / day), and with it the
// Places figure's note (placesNoteWords — nothing else read it).

const placesUnit = (n: number): string => (n === 1 ? 'place' : 'places');
const bookingsUnit = (n: number): string => (n === 1 ? 'booking' : 'bookings');

/** "8 places" · "1 place". */
const placesWords = (n: number): string => `${n} ${placesUnit(n)}`;

/** "spent $15.27 so far" — a part's and a cost's. */
const spentSoFarWords = (cents: number): string => `spent ${functionalMoneyWords(cents)} so far`;

/** The total's note in the costs card (the Budget figure's too, until BLOG-FORMAT-01): "8 places + 2 bookings" (a side of none left out), what is spent so far, and how many rows hold no budget. Null when there is nothing to say. */
function budgetNoteWords(stop: Pick<LiveStop, 'places' | 'costRows' | 'spentCents' | 'budgetCents' | 'noBudget'>): string | null {
  const sides: string[] = [];
  if (stop.places > 0) sides.push(placesWords(stop.places));
  if (stop.costRows > 0) sides.push(`${stop.costRows} ${bookingsUnit(stop.costRows)}`);
  const parts: string[] = [];
  if (sides.length > 0) parts.push(sides.join(' + '));
  if (stop.spentCents !== null) parts.push(`spent so far ${functionalMoneyWords(stop.spentCents)}`);
  if (stop.budgetCents !== null && stop.noBudget > 0) parts.push(`${stop.noBudget} with no budget`);
  return parts.length === 0 ? null : parts.join(JOIN);
}

/** What a figure's cents are, in words (BLOG-FORMAT-01, 2026-12-05) — a figure's note opens with its word. BLOG-LIVE-01b (Alex, 2026-12-06): the words moved to src/lib/wasHereWords.ts LIVE_FIGURE_SAID_WORDS, typed once there and keyed by the three words, so a live stop's card on the front door reads them too; its 'Budget' is LIVE_BUDGET_LABEL, the word a day row's foot says its budget with (BUDGET_WORD, here, until then). They are read here through SAID_WORDS, whose type the build's type pass holds: the words' keys equal to the reader's LiveStopFigureSaid, both ways. */
type SameKeys<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const SAID_WORDS: SameKeys<keyof typeof LIVE_FIGURE_SAID_WORDS, LiveStopFigureSaid> extends true ? Readonly<Record<LiveStopFigureSaid, string>> : never = LIVE_FIGURE_SAID_WORDS;

/** Between the names of the cost rows a figure holds: "flight in + stay". */
const NAMES_JOIN = ' + ';

/** "2 with no amount" — how many cost rows hold none; said only when one does. */
const noAmountWords = (n: number): string => `${n} with no amount`;

/** A figure's note: its word, then JOIN and what it came from — or the word alone. */
const saidNote = (said: LiveStopFigureSaid, from: string | null): string => (from === null ? SAID_WORDS[said] : `${SAID_WORDS[said]}${JOIN}${from}`);

/** A figure that cannot be worked out says why in words, with no note — never $0. */
const notInLogTile = (label: string): TileWords => ({ label, value: { kind: 'words', text: NOT_IN_LOG }, note: null });
const amountTile = (label: string, cents: number, note: string): TileWords => ({ label, value: { kind: 'figure', text: functionalMoneyWords(cents), unit: null }, note });

/**
 * The four figures (BLOG-FORMAT-01, Alex, 2026-12-05) — the flight in, the stay a night, ground transport a day, the fixed bookings — in the typed
 * pages' order and under their labels. Every number is the reader's (stop.four, src/lib/liveStops.ts): nothing is added up here. A figure's note
 * opens with what its cents are — Budget · Paid · Part paid — then: the flight's vendor (the word alone when the row holds none); the stay's amount
 * over the nights; the ground rows' sum over the stop's days; the names of the cost rows that hold an amount, in small letters, each once, in the
 * rows' order — and, only when a cost row holds none, how many do. A figure with no cents is NOT_IN_LOG, in words, with no note.
 */
export function liveTileWords(stop: Pick<LiveStop, 'four' | 'nights' | 'costs'>): TileWords[] {
  const { flight, stay, ground, fixed } = stop.four;
  const names = [...new Set(stop.costs.filter((cost) => liveRowAmount(cost.row) !== null).map((cost) => liveCostName(cost).toLowerCase()))].join(NAMES_JOIN);
  return [
    flight.cents === null ? notInLogTile(TILE_LABELS.flight) : amountTile(TILE_LABELS.flight, flight.cents, saidNote(flight.said, flight.vendor)),
    stay.cents === null || stay.rateCents === null ? notInLogTile(TILE_LABELS.stay) : amountTile(TILE_LABELS.stay, stay.rateCents, saidNote(stay.said, spreadWords(stay.cents, stop.nights, 'nights'))),
    ground.cents === null || ground.rateCents === null ? notInLogTile(TILE_LABELS.moto) : amountTile(TILE_LABELS.moto, ground.rateCents, saidNote(ground.said, spreadWords(ground.cents, stop.nights, 'days'))),
    fixed.cents === null ? notInLogTile(TILE_LABELS.fixed) : amountTile(TILE_LABELS.fixed, fixed.cents, saidNote(fixed.said, fixed.noAmount > 0 ? `${names}${JOIN}${noAmountWords(fixed.noAmount)}` : names)),
  ];
}

// ── THE SECTIONS ────────────────────────────────────────────────────────────────────────────────────────────────

/** The four sections a live stop can draw, in the page's order. */
export const LIVE_SECTION_KEYS = ['routine', 'picks', 'costs', 'journal'] as const;
export type LiveSectionKey = (typeof LIVE_SECTION_KEYS)[number];

/** A section's words: its tab (also its name for a screen reader), its small heading, its heading and its line. */
export interface LiveSectionWords {
  tab: string;
  eyebrow: string;
  title: string;
  intro: string;
}

/**
 * The tail of the day's heading — the typed post's own (src/lib/tripPostPageWords.ts SECTION_WORDS.routine.title, '24 hours.
 * Intentionally spent.', which does not change); a live stop's heading puts its own hours before it (DAYBAR-01, 2026-12-07).
 */
export const LIVE_ROUTINE_TITLE_TAIL = 'Intentionally spent.';

/**
 * Hours and minutes in words (DAYBAR-01, 2026-12-07): "9 hours" · "1 hour" · "12 hours 30 minutes" · "1 hour 1 minute" · "30 minutes". Anything that
 * is not a whole number of minutes above 0 is refused by name.
 */
export function liveHoursWords(minutes: number): string {
  if (!Number.isSafeInteger(minutes) || minutes <= 0) throw new LiveStopWordsError(`liveHoursWords: ${String(minutes)} is not a whole number of minutes above 0`);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const words: string[] = [];
  if (hours > 0) words.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  if (rest > 0) words.push(`${rest} ${rest === 1 ? 'minute' : 'minutes'}`);
  return words.join(' ');
}

/**
 * One section's words — asked for a section that is drawn. The day's heading has two states (DAYBAR-01, 2026-12-07): when the parts hold minutes, their
 * sum and the typed post's tail ("12 hours 30 minutes. Intentionally spent."); when they hold none, the count of the parts in words
 * ("Four things a day."), as it was until then — and a stop with no part has no such heading: asked all the same, it is refused by
 * name (liveCountWords). Neither state stands in for the other.
 */
export function liveSectionWords(key: LiveSectionKey, stop: Pick<LiveStop, 'parts' | 'state'>): LiveSectionWords {
  switch (key) {
    case 'routine': {
      const minutes = stop.parts.reduce((sum, part) => sum + part.minutes, 0);
      const things = stop.parts.length;
      const title = minutes > 0 ? `${liveHoursWords(minutes)}. ${LIVE_ROUTINE_TITLE_TAIL}` : `${capitalised(liveCountWords(things))} ${things === 1 ? 'thing' : 'things'} a day.`;
      return { tab: SECTION_WORDS.routine.tab, eyebrow: SECTION_WORDS.routine.eyebrow, title, intro: ROUTINE_INTRO };
    }
    case 'picks': return { tab: 'Places', eyebrow: 'The experience first hand', title: 'Every place I went.', intro: 'Why I went, how it went and what I got done, one line each. Tap a place to see its day.' }; // PLACES-02 (2026-12-07): every place whose lines are published; 'My picks', 'The places', 'Places I picked.' and 'Every place on the plan. Tap a place to see its day.' until then
    case 'costs': return {
      tab: 'Costs',
      eyebrow: SECTION_WORDS.costs.eyebrow,
      title: stop.state === 'next' ? 'What I think it’ll cost.' : 'What it costs.',
      intro: 'Budget is what I plan to spend. Spent is what I really paid, once I’ve been.',
    };
    case 'journal': return { tab: 'Daily plan', eyebrow: SECTION_WORDS.journal.eyebrow, title: 'The daily plan.', intro: 'Pick a day to see where I’m going, when, and what it costs.' };
  }
}

// ── A CLOCK, SHORT ──────────────────────────────────────────────────────────────────────────────────────────────

const CLOCK = /^(\d{2}):(\d{2})$/;
const AM = 'am';
const PM = 'pm';
const MIDNIGHT = 'midnight';
/** Between a span's two clocks: an en dash, no spaces. */
const SPAN_DASH = '–';

interface Clock { readonly hour: number; readonly minute: number }

/** 'HH:MM' → its hour and minute; null for a text that is no clock. */
function clockOf(text: string): Clock | null {
  const m = CLOCK.exec(text);
  if (m === null) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour > 23 || minute > 59 ? null : { hour, minute };
}

const halfOf = (c: Clock): string => (c.hour < 12 ? AM : PM);
const faceOf = (c: Clock): string => {
  const hour = c.hour % 12 === 0 ? 12 : c.hour % 12;
  return c.minute === 0 ? String(hour) : `${hour}:${String(c.minute).padStart(2, '0')}`;
};
/** An end at midnight: '00:00', or the last minute of the day. */
const endsAtMidnight = (end: string): boolean => end === '00:00' || end === '23:59';

/** A clock, short: '18:00' → "6pm" · '18:30' → "6:30pm" · '12:00' → "12pm" · '00:00' → "12am". A text that is no clock is refused by name. */
export function liveClockWords(clock: string): string {
  const c = clockOf(clock);
  if (c === null) throw new LiveStopWordsError(`liveClockWords: ${JSON.stringify(clock)} is not a clock (HH:MM)`);
  return `${faceOf(c)}${halfOf(c)}`;
}

/**
 * A row's hours: "10am–1pm"; both in one half of the day, the half said once — "1–6pm"; an end at midnight — "9pm–midnight".
 * A start that is no clock prints as it is. A row with one clock says it alone. None → null: nothing is drawn.
 */
export function liveSpanWords(start: string | null, end: string | null): string | null {
  const s = start === null ? null : clockOf(start);
  const e = end === null ? null : clockOf(end);
  if (start !== null && s === null) return start;
  if (s === null) return e === null || end === null ? null : endsAtMidnight(end) ? MIDNIGHT : `${faceOf(e)}${halfOf(e)}`;
  if (e === null || end === null) return `${faceOf(s)}${halfOf(s)}`;
  if (endsAtMidnight(end)) return `${faceOf(s)}${halfOf(s)}${SPAN_DASH}${MIDNIGHT}`;
  return halfOf(s) === halfOf(e) ? `${faceOf(s)}${SPAN_DASH}${faceOf(e)}${halfOf(e)}` : `${faceOf(s)}${halfOf(s)}${SPAN_DASH}${faceOf(e)}${halfOf(e)}`;
}

/** A label and, after JOIN, its hours — the label alone where there are none. */
const withSpan = (label: string, start: string | null, end: string | null): string => {
  const span = liveSpanWords(start, end);
  return span === null ? label : `${label}${JOIN}${span}`;
};

/** A line of the day's key (DAYBAR-01, 2026-12-07): a category, and the minutes of the parts that hold it, summed. */
export interface LiveRoutineKeyLine {
  category: string;
  minutes: number;
}

/**
 * The day's key (DAYBAR-01, 2026-12-07): each category once, in the order the parts first hold it, with the minutes of its parts summed — `categories`
 * is the stop's, one per part, in the parts' order (src/lib/liveStops.ts livePartCategories). A part with no minutes adds nothing,
 * and a category whose parts hold no minutes is not keyed. Pure; a list of categories that is not one per part is refused by name.
 * One line per part — livePartKeyWords, its label and its hours — until then.
 */
export function liveRoutineKey(parts: readonly Pick<LiveStopPart, 'minutes'>[], categories: readonly string[]): LiveRoutineKeyLine[] {
  if (categories.length !== parts.length) throw new LiveStopWordsError(`liveRoutineKey: ${categories.length} categories for ${parts.length} parts, where one per part is asked`);
  const order = [...new Set(categories)];
  return order
    .map((category) => ({ category, minutes: parts.reduce((sum, part, at) => (categories[at] === category ? sum + part.minutes : sum), 0) }))
    .filter((line) => line.minutes > 0);
}

/** A key line's words (DAYBAR-01, 2026-12-07): its category, JOIN, its hours as the activity cards write them — "Trip Outings · 1h 30m". */
export function liveRoutineKeyWords(line: LiveRoutineKeyLine): string {
  return `${line.category}${JOIN}${minutesText(line.minutes)}`;
}

/** The day's bar, for a screen reader: the key's lines (DAYBAR-01, 2026-12-07: the parts' key lines until then). */
export function liveRoutineBarWords(key: readonly LiveRoutineKeyLine[]): string {
  return key.map(liveRoutineKeyWords).join(PLACE_JOIN);
}

// ── A DAY ROW'S CARD ────────────────────────────────────────────────────────────────────────────────────────────

/** A day row's name when no place is picked for it. */
export const LIVE_NOTHING_PICKED = 'Nothing picked yet';
/** A row that went with no amount typed says so — never 0. */
export const LIVE_NO_AMOUNT = 'no amount typed';
export const LIVE_MAP_WORDS = 'Map';
/** A day with no day row. */
export const LIVE_NO_ROWS_WORDS = 'Nothing planned for this day yet.';
const SPENT_WORD = 'Spent';

/** A day row's label: its ITEMS, else its kind. */
export function liveRowLabel(row: Pick<LiveStopRow, 'items' | 'kind'>): string {
  return row.items === null ? row.kind : row.items;
}

/** A day row's when-line: its label, JOIN, its hours. */
export function liveRowWhenWords(row: Pick<LiveStopRow, 'items' | 'kind' | 'start' | 'end'>): string {
  return withSpan(liveRowLabel(row), row.start, row.end);
}

/** A day row's name: its vendor; none, that nothing is picked yet while the row holds no record. BLOG-LIVE-01b (Alex, 2026-12-06): with no vendor and a record — its WENT the sheet's went or skipped, the reader's own test of a filled row — it has no name line: null ("nothing picked yet" until then). A row with no record says planned or not recorded in its WENT, as the sheet does, and keeps the words. */
export function liveRowNameWords(row: Pick<LiveStopRow, 'vendor' | 'went'>): string | null {
  return row.vendor !== null ? row.vendor : row.went === WENT_WORD || row.went === SKIPPED_WORD ? null : LIVE_NOTHING_PICKED;
}

/** DAYNOTES-01 (Alex, 2026-12-05): a day row's two said lines, each under its label — the record's notes (how it went) and its what (what got done), drawn as typed. */
export const LIVE_NOTES_LABEL = 'How it went';
export const LIVE_WHAT_LABEL = 'What I got done';
/** FOCUS-01 (Alex, 2026-12-06): the labels of the stop's two cards under its day. SUMMARY-02 (2026-12-06): the cards are its published summaries now — The focus sums up every what (what got done), The life every notes (how it went) — and the owner's panel's two rows wear the same labels. */
export const LIVE_FOCUS_LABEL = 'The focus';
export const LIVE_LIFE_LABEL = 'The life';

/**
 * SUMMARY-02 (Alex, 2026-12-06): THE OWNER'S PANEL'S WORDS (src/components/trip/StopSummaryPanel.tsx) — its note, its why row's
 * label, what each row sums up, how many entries are typed, its states and its three buttons, and what a write's answer says when it
 * is not the route's own words (the owner's ruling, 2026-12-06). A time is said as the page's read line says one: its day
 * (dayWords of liveReadDay, as liveReadWords does).
 */
export const LIVE_SUMMARY_NOTE = 'Only you see this';
export const LIVE_SUMMARY_WHY_LABEL = 'The line under the title';
export const LIVE_SUMMARY_SUMS_UP: Readonly<Record<'why' | 'focus' | 'life', string>> = { why: 'Sums up every WHY', focus: 'Sums up every WHAT', life: 'Sums up every NOTES' };
/** How many entries the stop holds now for a row: "3 typed"; none — "Nothing typed yet". */
export const liveSummaryCountWords = (n: number): string => (n === 0 ? 'Nothing typed yet' : `${n} typed`);
export const LIVE_SUMMARY_NOT_PUBLISHED = 'Not published';
/** "Published Dec 6, 2026" — its instant's day. */
export const liveSummaryPublishedWords = (at: string): string => `Published ${dayWords(liveReadDay(at))}`;
/** "Draft written Dec 6, 2026" — its instant's day. */
export const liveSummaryDraftWords = (at: string): string => `Draft written ${dayWords(liveReadDay(at))}`;
export const LIVE_SUMMARY_WRITE = 'Write';
export const LIVE_SUMMARY_REWRITE = 'Rewrite';
export const LIVE_SUMMARY_PUBLISH = 'Publish';
/** The draft's two boxes, named for a screen reader. */
export const LIVE_SUMMARY_TITLE_BOX = 'Title';
export const LIVE_SUMMARY_TEXT_BOX = 'Text';
/** A write answered by a redirect or a 401: the owner's session ended. */
export const LIVE_SUMMARY_SIGNED_OUT = 'signed out — sign in again';
/** A request that never reached the server. */
export const LIVE_SUMMARY_UNREACHED = 'no connection: the request did not reach the server';
/** An answer that is no JSON, or that lacks its status's field: said as such, with its status — never another field in its place. */
export const liveSummaryNoWords = (status: number): string => `the route answered ${status} with no words`;
/**
 * PLACES-02 (Alex, 2026-12-07): THE PLACES — the owner's places panel's label, what it sums up and how many places are marked went
 * (src/components/trip/StopPlacesPanel.tsx; its note, states, buttons and refusals are the summary panel's words above), and the
 * page's list of every place he went: its head's first column word, and why I went — LIVE_NOTES_LABEL and LIVE_WHAT_LABEL are its
 * other two.
 */
export const LIVE_PLACES_LABEL = 'The places';
export const LIVE_PLACES_SUMS_UP = 'One short line each, for every place marked went';
/** How many places are marked went: none — "No place marked went yet"; "1 place marked went"; "3 places marked went". */
export const livePlacesCountWords = (n: number): string => (n === 0 ? 'No place marked went yet' : n === 1 ? '1 place marked went' : `${n} places marked went`);
export const LIVE_WHY_WENT_LABEL = 'Why I went';
export const LIVE_PLACE_HEAD = 'Place';

/** He went: the row's WENT is the sheet's own word for it. */
export const liveRowWent = (row: Pick<LiveStopRow, 'went'>): boolean => row.went === WENT_WORD;

/** A row's state: the sheet's own WENT word, and its stars after it when it has them. Null on a row that takes no record. */
export function liveRowStateWords(row: Pick<LiveStopRow, 'went' | 'stars'>): string | null {
  if (row.went === null) return null;
  return row.stars === null ? row.went : `${row.went} ${ledgerStarsWords(row.stars)}`;
}

/** A tag's page — only for a tag of 1 to 30 letters, digits, dots and underscores; any other tag has no link. */
export function liveTagHref(tag: string): string | null {
  return /^[A-Za-z0-9._]{1,30}$/.test(tag) ? `https://www.instagram.com/${tag}/` : null;
}

/** A place on the map: the host and path fixed, the vendor and the place line only ever inside the encoded query. */
export function liveMapHref(vendor: string, placeLine: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([vendor, placeLine].join(PLACE_JOIN))}`;
}

/** A day row's foot, piece by piece — each null where the row has nothing to say of it. */
export interface LiveRowFootWords {
  /** "Budget $10.00". */
  budget: string | null;
  /** "Spent $12.50" — once it went with an amount. */
  spent: string | null;
  /** "$2.50 over" · "$4.73 under" · "even" — once it went with an amount, against a budget. */
  delta: string | null;
  /** Went, with no amount typed. */
  noAmount: string | null;
  /** The vendor's tag, with its @, and its link where the tag is one. */
  tag: { words: string; href: string | null } | null;
  /** The map link — only on a row with a vendor. */
  map: { words: string; href: string } | null;
}

export function liveRowFootWords(row: Pick<LiveStopRow, 'budgetCents' | 'went' | 'actualCents' | 'varianceCents' | 'tag' | 'vendor'>, placeLine: string): LiveRowFootWords {
  const went = row.went === WENT_WORD;
  const delta = !went || row.actualCents === null || row.varianceCents === null
    ? null
    : row.varianceCents === 0 ? underOverWords(0) : `${functionalMoneyWords(Math.abs(row.varianceCents))} ${underOverWords(row.varianceCents)}`;
  return {
    budget: row.budgetCents === null ? null : `${LIVE_BUDGET_LABEL} ${functionalMoneyWords(row.budgetCents)}`, // BLOG-LIVE-01b (2026-12-06): 'Budget' typed once — LIVE_BUDGET_LABEL; BUDGET_WORD until then
    spent: went && row.actualCents !== null ? `${SPENT_WORD} ${functionalMoneyWords(row.actualCents)}` : null,
    delta,
    noAmount: went && row.actualCents === null ? LIVE_NO_AMOUNT : null,
    tag: row.tag === null ? null : { words: instagramTagWords(row.tag), href: liveTagHref(row.tag) },
    map: row.vendor === null ? null : { words: LIVE_MAP_WORDS, href: liveMapHref(row.vendor, placeLine) },
  };
}

/** A day's chip: the row's label and its vendor — null on a row with no vendor, which draws none. */
export function liveChipWords(row: Pick<LiveStopRow, 'items' | 'kind' | 'vendor'>): { kind: string; value: string } | null {
  return row.vendor === null ? null : { kind: liveRowLabel(row), value: row.vendor };
}

/** A week's line: "Week 1", JOIN, its span of days. */
export function liveWeekWords(week: LiveStopWeek): string {
  return `Week ${week.n}${JOIN}${dateWords(week.first, week.last)}`;
}

// ── THE COSTS ───────────────────────────────────────────────────────────────────────────────────────────────

export const LIVE_BOOKED_LABEL = 'Booked for the whole stay';
export const LIVE_EVERY_DAY_LABEL = 'Every day';
export const LIVE_TOTAL_LABEL = 'Budget for the whole stop';
export const LIVE_SHARE_LABEL = 'Budget by category';
export const LIVE_SHARE_UNIT = 'a day, on average';
export const LIVE_REST_TEXT = 'Every number is a budget, not a bill. What I really spend shows up here after I’ve been.';
const BOOKED_VIA = 'Booked via';
const BOOKED_VIA_AFTER = 'booked via';
const TIMES = ' × ';

/** One line of a costs card: its name, its detail (null where there is none) and its amount — `figure` false where the amount is words. */
export interface LiveCostWords {
  name: string;
  detail: string | null;
  amount: string;
  figure: boolean;
}

/**
 * A COST ROW'S AMOUNT — ONE RULE (BLOG-FORMAT-01, Alex, 2026-12-05): what the row paid once it went with an amount; its budget until then; null when
 * it holds neither. `paid` says which the cents are. Typed ONCE, here, and read by the words of this file (liveCostWords, liveShareWords,
 * liveTileWords) and by the reader's four figures (src/lib/liveStops.ts fourOf). It stands HERE because the reader already imports a value from this
 * file and this file imports only types back: typed in the reader, the words would have had to import a value from it — a cycle. Until then the rule
 * was this file's alone, in two places: paidOf (`row.went === WENT_WORD ? row.actualCents : null`) and, in liveCostWords, `paid !== null ? paid :
 * row.budgetCents`. Every amount those gave is what this gives.
 */
export function liveRowAmount(row: Pick<LiveStopRow, 'went' | 'actualCents' | 'budgetCents'>): { cents: number; paid: boolean } | null {
  if (row.went === WENT_WORD && row.actualCents !== null) return { cents: row.actualCents, paid: true };
  return row.budgetCents === null ? null : { cents: row.budgetCents, paid: false };
}

/** What a cost row paid: its amount once it went with one — null until then. Read from the one rule. HOME-LIVE-02 (Alex, 2026-12-06): exported under this name, so the reader fills each cost's paidCents with it (src/lib/liveStops.ts LiveStopCost); paidOf, this file's alone, until then. */
export function liveRowPaidCents(row: Pick<LiveStopRow, 'went' | 'actualCents' | 'budgetCents'>): number | null {
  const amount = liveRowAmount(row);
  return amount !== null && amount.paid ? amount.cents : null;
}

/** A cost row's name: the flight in, the stay and ground transport by the trip post's own labels; any other by its kind. BLOG-FORMAT-01 (Alex, 2026-12-05): a 'ground' row reads STOP_COST_LABELS.moto — the typed pages' own word — where it read its kind until then. */
export function liveCostName(cost: LiveStopCost): string {
  return cost.role === 'flight' ? STOP_COST_LABELS.flightIn : cost.role === 'stay' ? STOP_COST_LABELS.stay : cost.role === 'ground' ? STOP_COST_LABELS.moto : cost.row.kind;
}

/**
 * A cost row in "Booked for the whole stay": who was paid, its ITEMS, and on the stay alone its nights at their cost a night; its
 * amount the budget. Once it went with an amount: the amount paid, and the budget joined to its detail.
 */
export function liveCostWords(cost: LiveStopCost): LiveCostWords {
  const row = cost.row;
  const parts: string[] = [];
  if (row.vendor !== null && row.via !== null) parts.push(`${row.vendor}${JOIN}${BOOKED_VIA_AFTER} ${row.via}`);
  else if (row.via !== null) parts.push(`${BOOKED_VIA} ${row.via}`);
  else if (row.vendor !== null) parts.push(`${BOOKED_VIA} ${row.vendor}`);
  if (row.items !== null) parts.push(row.items);
  if (cost.role === 'stay' && row.covers !== null && row.dailyCostCents !== null) parts.push(`${nightsWords(row.covers.days)}${TIMES}${functionalMoneyWords(row.dailyCostCents)}`);
  const amount = liveRowAmount(row);
  if (amount !== null && amount.paid && row.budgetCents !== null) parts.push(`of ${functionalMoneyWords(row.budgetCents)} budget`);
  return { name: liveCostName(cost), detail: parts.length === 0 ? null : parts.join(JOIN), amount: amount === null ? NOT_IN_LOG : functionalMoneyWords(amount.cents), figure: amount !== null };
}

/** A part in "Every day": how many at how much each ("9 × $10.00") or how many places, what is spent so far; its amount the part's budget. */
export function livePartCostWords(part: Pick<LiveStopPart, 'label' | 'places' | 'eachCents' | 'spentCents' | 'budgetCents'>): LiveCostWords {
  const parts: string[] = [part.eachCents === null ? placesWords(part.places) : `${part.places}${TIMES}${functionalMoneyWords(part.eachCents)}`];
  if (part.spentCents !== null) parts.push(spentSoFarWords(part.spentCents));
  return { name: part.label, detail: parts.join(JOIN), amount: part.budgetCents === null ? NOT_IN_LOG : functionalMoneyWords(part.budgetCents), figure: part.budgetCents !== null };
}

/** The card's total: its label, its note (budgetNoteWords) and the stop's budget. */
export function liveTotalWords(stop: Pick<LiveStop, 'places' | 'costRows' | 'spentCents' | 'budgetCents' | 'noBudget'>): { label: string; note: string | null; amount: string } {
  return { label: LIVE_TOTAL_LABEL, note: budgetNoteWords(stop), amount: stop.budgetCents === null ? NOT_IN_LOG : functionalMoneyWords(stop.budgetCents) };
}

/** One line of "Budget by category": where it stands among the cost rows or the parts, its name, its sum, its share a day, and the budget its bar grows by. */
export interface LiveShareRow {
  from: 'cost' | 'part';
  at: number;
  name: string;
  sum: string;
  /** BLOG-LIVE-01b (2026-12-06): what is spent of it so far, on a separate line, below the sum — null when nothing is; it stood in the sum, after JOIN, until then. */
  spent: string | null;
  rate: string;
  budgetCents: number;
}

/**
 * "Budget by category": the budget a day, how it was spread, and a line for each cost row and each part that holds a budget — its
 * budget over the stay's days, and what is spent of it so far. Null where the stop has no budget a day. The foot — the rest —
 * stands only while the stop is coming up.
 */
export function liveShareWords(stop: Pick<LiveStop, 'dayShareCents' | 'budgetCents' | 'nights' | 'costs' | 'parts' | 'state'>): {
  label: string; rate: string; unit: string; note: string; bar: string; rows: LiveShareRow[]; rest: { label: string; text: string } | null;
} | null {
  if (stop.dayShareCents === null || stop.budgetCents === null) return null;
  const nights = stop.nights;
  // BLOG-LIVE-01b (2026-12-06): the sum is the spread alone, and what is spent so far a separate line — joined after the sum by JOIN until then
  const spentLineOf = (spentCents: number | null): string | null => (spentCents === null ? null : spentSoFarWords(spentCents));
  const rows: LiveShareRow[] = [];
  stop.costs.forEach((cost, at) => {
    const budgetCents = cost.row.budgetCents;
    if (budgetCents === null) return;
    rows.push({ from: 'cost', at, name: liveCostName(cost), sum: spreadWords(budgetCents, nights, 'days'), spent: spentLineOf(liveRowPaidCents(cost.row)), rate: functionalMoneyWords(rateCents(budgetCents, nights)), budgetCents });
  });
  stop.parts.forEach((part, at) => {
    const budgetCents = part.budgetCents;
    if (budgetCents === null) return;
    rows.push({ from: 'part', at, name: part.label, sum: spreadWords(budgetCents, nights, 'days'), spent: spentLineOf(part.spentCents), rate: functionalMoneyWords(rateCents(budgetCents, nights)), budgetCents });
  });
  return {
    label: LIVE_SHARE_LABEL,
    rate: functionalMoneyWords(stop.dayShareCents),
    unit: LIVE_SHARE_UNIT,
    note: `${functionalMoneyWords(stop.budgetCents)} spread over ${daysWords(nights)}.`,
    bar: rows.map((row) => `${row.name}${JOIN}${row.rate}`).join(PLACE_JOIN),
    rows,
    rest: stop.state === 'next' ? { label: REST_LABEL, text: LIVE_REST_TEXT } : null,
  };
}

// ── THE STOPS AROUND IT ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * The stop before and the stop after a live stop — `at` its place among the live stops, from 0. Before the first live stop stands
 * the typed log's last: the footer's own last entry (footerWords.ts footerStoryLinks, split by storyLinkParts, as the typed pages'
 * stopsAround reads it). Between live stops, the live stop before or after: its stop's words, its place line, its page. None after
 * the last. A place that is no live stop's is refused by name.
 */
export function liveStopsAround(typed: readonly WasHereRow[], stops: readonly Pick<LiveStop, 'id' | 'number' | 'place'>[], at: number): { before: StopAround | null; after: StopAround | null } {
  if (!Number.isInteger(at) || at < 0 || at >= stops.length) throw new LiveStopWordsError(`liveStopsAround: ${String(at)} is no place among ${stops.length} live stop(s)`);
  const beside = (stop: Pick<LiveStop, 'id' | 'number' | 'place'>): StopAround => ({ stop: stopWords(stop.number), place: livePlaceLine(stop.place), href: tripPostHref(stop.id) });
  const story = footerStoryLinks(typed);
  const last = story[story.length - 1];
  return { before: at > 0 ? beside(stops[at - 1]) : { ...storyLinkParts(last.label), href: last.href }, after: at < stops.length - 1 ? beside(stops[at + 1]) : null };
}

// ── THE READ LINE, THE BROWSER TITLE ────────────────────────────────────────────────────────────────────────────────────

const READ_AT = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** The UTC day of the instant the sheet was read ('YYYY-MM-DD'); an instant that is not ISO text in UTC is refused by name. */
export function liveReadDay(readAt: string): string {
  const m = READ_AT.exec(readAt);
  if (m === null) throw new LiveStopWordsError(`liveReadDay: ${JSON.stringify(readAt)} is not an instant in UTC (YYYY-MM-DDTHH:MM:SS.sssZ)`);
  return m[1];
}

/** "Read from my trip sheet Mar 2, 2027. It updates by itself as I fill the sheet in." */
export function liveReadWords(readAt: string): string {
  return `Read from my trip sheet ${dayWords(liveReadDay(readAt))}. It updates by itself as I fill the sheet in.`;
}

/** The browser title's tail — the typed stops' own form (src/app/my-trip/[id]/page.tsx), and the one place a long dash stands. */
export const LIVE_BROWSER_TITLE_TAIL = ' — my trip — Temple Stuart';

/** The page's metadata: the title with the typed stops' tail, and the line under it in a search result. */
export function liveMetadataWords(stop: Pick<LiveStop, 'days' | 'place' | 'number'>): { title: string; description: string } { // BLOG-FORMAT-01 (2026-12-05): the title counts the stop's days — 'nights' | 'place' | 'number' until then
  return { title: `${liveTitleWords(stop)}${LIVE_BROWSER_TITLE_TAIL}`, description: `${stopWords(stop.number)} of my trip: the plan day by day, and what it costs.` };
}
