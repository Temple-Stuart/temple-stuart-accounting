/**
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE WORDS a live stop's page is drawn in: a stop after the trip log's last, read from the Time
 * sheet's own rows (src/lib/liveStops.ts) and drawn in the trip post's format (src/components/trip/LiveStopView.tsx). PURE, as
 * src/lib/tripPostPageWords.ts is: no clock, no locale call, no fetch, no React. Every NEW word of the page is typed ONCE, here, and
 * the view's JSX types none. A word the trip post already holds is read from its home (tripPostWords.ts, tripPostPageWords.ts,
 * wasHereWords.ts); every date is the one date module's (experienceWords.ts); every amount the one money formatter's
 * (books/functionalCurrency.ts functionalMoneyWords, with its cents, as the trip posts print); a row's went is the sheet's own word
 * (operations/ledger.ts). DAYS-03 (2026-12-07): a row's under or over and its stars (operations/ledger.ts) and a tag's @ (operations/planVendor.ts) were the row cards' words, and left with them.
 *
 * No word drawn on the page holds a long dash: a name and its detail sit on two lines or are joined by JOIN. The browser title
 * alone keeps the typed stops' form. A day's meals and activities are "places" or "things"; the word "stop" means a stop of the trip.
 *
 *   liveCountWords(n)                "twenty-one" · "one hundred four" — 1 to 999, or thrown by name
 *   liveTitleWords(stop)             "Nine days in Port Lark, Gull Coast." — worked out from the days its journal shows (BLOG-FORMAT-01), never typed
 *   livePlaceLine(place)             "Port Lark, Gull Coast, Lowland"
 *   liveDatesWords(stop)             "Mar 4–13, 2027"
 *   liveStateWords(stop)             the state's line, and its count: "0 of 12 filled in." — STOPPAGE-02 (Alex, 2026-12-21): the page draws the line no more; the words stay, read by a test alone (a later cleanup)
 *   liveTileWords(stop)              the four figures: Flight · Stay · Ground transport · Fixed bookings — STOPPAGE-01 (Alex, 2026-12-21): each its Budget and its Actual, stacked, and its bubble, under or over or on plan, over its rows that paid with a budget; NOT_IN_LOG with neither. UNTIL THEN: each its total, its daily amount in the grey line under it: the stay a night, ground transport a day averaged, the fixed bookings a day (MYTIME-01, 2026-12-08: LIVE_TILE_LABELS, the live page's own; the typed pages' Stay / night and Ground transport / day, each its rate, until then), the reader's figures (BLOG-FORMAT-01; Duration · Places · Budget · Budget / day until then)
 *   liveRowAmount(row)               a cost row's amount — ONE rule, read by the words and by the reader's four figures (BLOG-FORMAT-01)
 *   liveSectionWords(key, stop)      a section's tab, small heading, title and intro — BLOG-01 (Alex, 2026-12-20): the events' asked with what the section holds (liveSectionWords(key, stop, holds)); and LIVE_EVENTS_* · liveEventsIntroWords · livePlaceMoneyWords · livePlacePlanWords · livePlanWords · liveVisitsWords · livePlacesCountWords, the events section's words — its tab, small heading, one title (BLOG-02, 2026-12-20: three by what it holds, with liveEventsTitleWords, until then) and its intro by what it holds; Join me; a place's money, "$14.00 · plan $12.00" with "$2.00 over", or its plan alone, "plan $12.00" (BLOG-02); "$3.00 under plan"; "1 visit"; "2 places"; "Coming up" (BLOG-02); "Map ↗" (CARDS-01, 2026-12-21: LIVE_EVENTS_MAP names a Join me card's map pin now, for a screen reader) — a place's money its type alone from the reader (LiveStopPlaceMoney, on the reader's import line); ITIN-01 (Alex, 2026-12-20): and LIVE_ITINERARY_WORDS, the days section's own tab, small heading, title and line — the typed post's journal words (tripPostPageWords.ts), which the typed posts read still, until then
 *   liveClockWords · liveSpanWords   "6pm" · "6:30pm" · "10am–1pm" · "1–6pm" · "9pm–midnight"
 *   LIVE_TIME_TITLE · LIVE_TIME_INTRO · livePercentWords · liveHoursKeyWords · liveHoursBarWords · liveHoursWords   the day's title and its line, no hour count ("How I spend my time."); a type's share of the stay's hours ("12%", "under 1%" for a sliver); a key line, a TYPE and its share ("Tide walk · 12%"); the bar's words, the key's lines; hours and minutes in words (MYTIME-01, 2026-12-08: an average day's hours in the title with LIVE_ROUTINE_TITLE_TAIL, liveDayMinutes and a type's minutes a day, until then — ACCTYPE-01, 2026-12-08: by account and TYPE, from the reader's hours; liveRoutineKey · liveRoutineKeyWords · liveRoutineBarWords, one line per category, before that — DAYBAR-01, 2026-12-07: livePartKeyWords, a part's key line, before that)
 *   liveRowLabel · liveRowWhenWords · liveWordLines · liveWordItemOf   a day row's label and its when-line; a row's own words as typed — its WHY alone (ITIN-01, Alex 2026-12-20; its WHY, NOTES and WHAT until then) — and a recorded item of a day in them: its TYPE, its name, its clock, its state (MYWORDS-01, 2026-12-08; a day's chip, liveChipWords — a place marked went, under its part of the day — DAYS-03, 2026-12-07, until then)
 *                                    DAYS-03 (2026-12-07): a day row's card until then — its name, its state and its foot (liveRowNameWords · liveRowStateWords · liveRowFootWords), with a tag's link and a place's map link (liveTagHref · liveMapHref); they went with the cards
 *   liveWeekWords(week)              "Week 1 · Mar 4–10, 2027"
 *   liveLedgerWords · LIVE_NO_AMOUNT_MARK · liveSpentOfWords · liveShareWords   the two costs cards — the ledger, each account and each TYPE with its budget and its actual, a dash where none, then the whole stop's; the budget by category, by account (ACCTYPE-01, 2026-12-08; liveCostWords · livePartCostWords · liveTotalWords, the cost rows, the day's parts and the total, until then) — STOPPAGE-02 (Alex, 2026-12-21): its total and each account's, beside the rate a day and each account's, and its two modes' words (LIVE_SHARE_MODES); the note under the rate, each account's sum over the days and what it spent of it until then — liveSpentOfWords, the spent line's, stays, read by a test alone (a later cleanup)
 *   liveStopsAround(typed, stops, at)   the stop before and the stop after: the typed log's last before the first live stop
 *   liveReadWords(readAt)            "Read from my trip sheet Mar 2, 2027. It updates by itself as I fill the sheet in."
 *   liveMetadataWords(stop)          the browser title and the description
 */
// STOPPAGE-01 (2026-12-21): LiveStopFigure below, a figure's three facts — LiveStopFigureSaid, the notes' word's key, until then
import type { LiveDayItem, LiveStop, LiveStopCost, LiveStopFigure, LiveStopHours, LiveStopHoursType, LiveStopPlace, LiveStopPlaceMoney, LiveStopRow, LiveStopState, LiveStopWeek } from './liveStops';
import type { WasHereRow } from './wasHere';
import { dateWords, dayWords } from './experienceWords';
import { LIVE_COST_HEADS, LIVE_WHOLE_STOP_LABEL, PLACE_JOIN, stopWords, titlePlace } from './wasHereWords'; // DAYS-03 (2026-12-07): LIVE_BUDGET_LABEL left with the row cards' foot, its one reader here · ACCTYPE-01 (2026-12-08): the front door card's two heads and its whole stop's label, the ledger's · STOPPAGE-01 (2026-12-21): LIVE_FIGURE_SAID_WORDS left with the notes, SAID_WORDS its one reader here
import { NOT_IN_LOG, STOP_COST_LABELS, tripPostHref } from './tripPostWords'; // STOPPAGE-01 (2026-12-21): nightsWords and TileWords left the next line's list with the notes — the stay's nights a note said, and the tile a figure was
import { JOIN, REST_LABEL, ROUTINE_INTRO, SECTION_WORDS, TILE_LABELS, daysUnit, type StopAround /* STOPPAGE-02 (2026-12-21): daysWords and spreadWords left this list in place — the note's days and an account's sum over them, their one reader here, went */ } from './tripPostPageWords';
import { footerStoryLinks, storyLinkParts } from './footerWords';
import { rateCents } from './tripFigures';
import { functionalMoneyWords } from './books/functionalCurrency';
import { OVER_WORDS, PLANNED_WORD, UNDER_WORDS, WENT_WORD, headWordOf, varianceSignWords } from './operations/ledger'; import { SKIPPED_WORD } from './operations/stopRecord'; // ITIN-01 (2026-12-20): `import { TIME_NOTES_LABEL, TIME_WHAT_LABEL } from './hub/timeBox';` stood before this note until then — the calendar Time box's two labels left with LIVE_NOTES_LABEL and LIVE_WHAT_LABEL // SHOWALL-01 (2026-12-09): and PLANNED_WORD, the Time tab's own word, the state of an item not recorded // MYWORDS-01 (2026-12-08): stopRecord's SKIPPED_WORD again, a recorded item's state, and the calendar Time box's two labels, a row's NOTES and WHAT — DAYS-03 (2026-12-07): the went word alone — ledgerStarsWords and underOverWords (a card's state and foot), stopRecord's SKIPPED_WORD (its name line) and planVendor's instagramTagWords (its tag) were the row cards' and left with them
// MYTIME-01 (2026-12-08): minutesText (src/lib/activities/products.ts), a key line's hours — "9h" · "1h 30m" · "45m" — was imported on this line from DAYBAR-01 (2026-12-07) until then; a key line says its type's share of the stay's hours now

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

/**
 * MYTIME-01 (2026-12-08): the live page's own four labels — the head draws each figure's total now, so the stay's and ground transport's are their own
 * words, not a rate's: 'Stay' and 'Ground transport', the typed pages' own cost words (src/lib/tripPostWords.ts STOP_COST_LABELS), read, never typed
 * again; the flight's and the fixed bookings' the typed pages' tiles' (TILE_LABELS). TILE_LABELS stays as it is for the typed pages.
 */
export const LIVE_TILE_LABELS = { flight: TILE_LABELS.flight, stay: STOP_COST_LABELS.stay, ground: STOP_COST_LABELS.moto, fixed: TILE_LABELS.fixed } as const;

// ACCTYPE-01 (2026-12-08): placesUnit, bookingsUnit, placesWords, spentSoFarWords and budgetNoteWords stood here — the old costs card's words (a part's line, its total's
// note, a share row's spent line); nothing else read them, and they went with it.

// STOPPAGE-01 (Alex, 2026-12-21): SAID_WORDS — a figure's note's first word, Budget · Paid · Part paid (src/lib/wasHereWords.ts LIVE_FIGURE_SAID_WORDS, read) — stood here, its keys checked against LiveStopFigureSaid by SameKeys (the next line);
// the notes went, and the two with them. LIVE_FIGURE_SAID_WORDS stays where it is typed, read by nothing in src now — a later cleanup's, with the other words this step left unread.
/** STOPPAGE-01 (Alex, 2026-12-21): a figure's Budget or its Actual — its word (LIVE_COST_HEADS'), its amount in the one money formatter's words or LIVE_NO_AMOUNT_MARK, and whether it holds none (from the cents, never from the words: ledgerAmountOf). */
export interface LiveFigureLine { word: string; text: string; none: boolean }
// STOPPAGE-01 (2026-12-21): NAMES_JOIN, ' + ' between the names of the cost rows the fixed bookings' note listed, stood here; it went with the notes.

/** STOPPAGE-01 (Alex, 2026-12-21): a figure's bubble — its sign, the sheet's own word (operations/ledger.ts varianceSignWords: under · over · even), which its colour reads; its arrow, down under and up over, none on plan; what it shows, the amount unsigned or LIVE_EVENTS_ON_PLAN; and its name for a screen reader (differenceWords): "$2.50 under" · "$27.50 over" · "on plan". */
export interface LiveFigureBubble { sign: string; arrow: 'down' | 'up' | null; text: string; name: string }
// STOPPAGE-01 (2026-12-21): noAmountWords, "2 with no amount" — how many cost rows the fixed bookings' note said held none — stood here; it went with the notes.

/** STOPPAGE-01 (Alex, 2026-12-21): one of the four figures in words — its label, and NOT_IN_LOG when its rows hold neither a budget nor a payment; else its Budget, its Actual and its bubble, or none. */
export type LiveFigureWords = { kind: 'none'; label: string; text: string } | { kind: 'figures'; label: string; budget: LiveFigureLine; actual: LiveFigureLine; bubble: LiveFigureBubble | null };
// STOPPAGE-01 (2026-12-21): saidNote, a figure's note — its said word, then JOIN and what it came from — stood here; it went with the notes.
// STOPPAGE-01 (2026-12-21): notInLogTile and amountTile, a figure as the typed pages' tile (TileWords) — NOT_IN_LOG with no note, or the total with its note — stood on this line and the two below; figureWords, below, draws a figure now.
/** STOPPAGE-01 (Alex, 2026-12-21): a figure's bubble from what its rows that paid with a budget paid less those budgets (the reader's varianceCents, held): its sign by the sheet's one rule, its arrow, what it shows and its name. */
const bubbleOf = (cents: number): LiveFigureBubble => { const sign = varianceSignWords(cents); const away = sign === UNDER_WORDS || sign === OVER_WORDS; return { sign, arrow: sign === UNDER_WORDS ? 'down' : sign === OVER_WORDS ? 'up' : null, text: away ? functionalMoneyWords(Math.abs(cents)) : LIVE_EVENTS_ON_PLAN, name: differenceWords({ differenceCents: cents }) }; };

// STOPPAGE-01 (2026-12-21): partsNote, a figure's note from its parts — its said word, then each part there, joined by JOIN — stood on this line and the four below; it went with the notes.
/** STOPPAGE-01 (Alex, 2026-12-21): a figure in words — NOT_IN_LOG when its rows hold neither a budget nor a payment (as before); else Budget and Actual, each its amount or LIVE_NO_AMOUNT_MARK, and its bubble (bubbleOf) — none when no row of it paid with a budget. */
const figureWords = (label: string, figure: Pick<LiveStopFigure, 'budgetCents' | 'paidCents' | 'varianceCents'>): LiveFigureWords => {
  if (figure.budgetCents === null && figure.paidCents === null) return { kind: 'none', label, text: NOT_IN_LOG };
  return { kind: 'figures', label, budget: { word: LIVE_COST_HEADS.budget, ...ledgerAmountOf(figure.budgetCents) }, actual: { word: LIVE_COST_HEADS.actual, ...ledgerAmountOf(figure.paidCents) }, bubble: figure.varianceCents === null ? null : bubbleOf(figure.varianceCents) };
};
/**
 * The four figures (BLOG-FORMAT-01, Alex, 2026-12-05) — the flight in, the stay, ground transport and the fixed bookings — in the typed pages' order,
 * under the live page's own labels (LIVE_TILE_LABELS). Every number is the reader's (stop.four, src/lib/liveStops.ts): nothing is added up here.
 * STOPPAGE-01 (Alex, 2026-12-21): each figure is its Budget and its Actual, stacked, and its bubble — under, over or on plan — over the rows that paid
 * with a budget (figureWords); a figure whose rows hold neither a budget nor a payment is NOT_IN_LOG, in words, as before. UNTIL THEN, MYTIME-01
 * (2026-12-08): each figure was its TOTAL, and its note — the grey line under it — gave its daily amount: it opened with what its cents were
 * — Budget · Paid · Part paid — then: the flight's vendor; the stay's rate a night, then its nights; ground transport's rate a day, "averaged over"
 * its days; the fixed bookings' rate a day, then the names of the cost rows that held an amount, and how many held none. A figure with no cents was
 * NOT_IN_LOG, in words, with no note. Before that the stay and ground transport drew their rates, their sums in the note ("$360.00 ÷ 9 nights").
 */
export function liveTileWords(stop: Pick<LiveStop, 'four'>): LiveFigureWords[] { // STOPPAGE-01 (2026-12-21): the four alone — `nights` and `costs`, the notes' rates and names, and TileWords, the typed pages' tile, until then
  const { flight, stay, ground, fixed } = stop.four;
  // STOPPAGE-01 (2026-12-21): `names` — the names of the cost rows that held an amount (liveCostName), in small letters, each once, joined by NAMES_JOIN — stood here, for the fixed bookings' note; liveCostName stays: src/lib/stopDays.ts reads it
  // STOPPAGE-01 (2026-12-21): `rateWords` — a rate a night or a day, in words — stood here, for the notes
  return [
    figureWords(LIVE_TILE_LABELS.flight, flight),
    figureWords(LIVE_TILE_LABELS.stay, stay),
    figureWords(LIVE_TILE_LABELS.ground, ground),
    figureWords(LIVE_TILE_LABELS.fixed, fixed),
  ];
}

// ── THE SECTIONS ────────────────────────────────────────────────────────────────────────────────────────────────

/** The five sections a live stop can draw, in the page's order. REELS-01 (2026-12-22): five — the reel series last; four until then. */
export const LIVE_SECTION_KEYS = ['routine', 'picks', 'journal', 'costs', 'reels'] as const; // REELS-01 (Alex, 2026-12-22): five — 'reels', the reel series, last, after what it costs; ['routine', 'picks', 'journal', 'costs'] until then · BLOG-01 (Alex, 2026-12-20): four — 'join' went into 'picks', the events, and the days come before what it costs; ['join', 'routine', 'picks', 'costs', 'journal'] until then (HOST-04, 2026-12-18: 'join' first; the four after it, in their order, before that)
export type LiveSectionKey = (typeof LIVE_SECTION_KEYS)[number];

/** A section's words: its tab (also its name for a screen reader), its small heading, its heading and its line. */
export interface LiveSectionWords {
  tab: string;
  eyebrow: string;
  title: string;
  intro: string;
}
export const LIVE_ITINERARY_WORDS: Readonly<LiveSectionWords> = { tab: 'Trip itinerary', eyebrow: 'The itinerary', title: 'Trip itinerary.', intro: 'Tap a day. Each plan says why I picked it, nothing else.' }; // ITIN-01 (Alex, 2026-12-20): THE DAYS' OWN WORDS on a live stop — the section's tab, small heading, title and line, which liveSectionWords('journal') answers; the typed post's (src/lib/tripPostPageWords.ts SECTION_WORDS.journal and JOURNAL_INTRO), which the typed posts read still, until then. Its key, its id and its hook are as they were

// DAYBAR-01 (2026-12-07) — MYTIME-01 (2026-12-08): LIVE_ROUTINE_TITLE_TAIL ('Intentionally spent.', the typed post's own tail of its routine title) stood
// here — a live stop's heading put its own hours before it; the heading names no hours now, and nothing else read it.

/** MYTIME-01 (2026-12-08): the day's heading and its line when the stop's hours hold minutes — how the time goes across the whole stay, no hour count. */
export const LIVE_TIME_TITLE = 'How I spend my time.';
export const LIVE_TIME_INTRO = 'Where my hours go across the whole stay, by type.';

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

// ACCTYPE-01 (2026-12-08) — MYTIME-01 (2026-12-08): titleMinutes, an average day's minutes as the heading said them (to the nearest whole hour), stood here; the
// heading names no hours now, and nothing else read it.

// ── THE EVENTS ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * BLOG-01 (Alex, 2026-12-20): THE EVENTS SECTION — the places on the stop's plan and the joins, one section, the 'picks' key's. Its tab and small heading;
 * its one title (BLOG-02, Alex 2026-12-20: whatever it holds — by what it held until then); its intro by what it holds; the first bubble, Join me — the day bars' JOIN mark says it too; the map
 * link's words; a place's money and the plan words a TYPE's and the section's money is said in, under and over the sheet's own words
 * (operations/ledger.ts UNDER_WORDS, OVER_WORDS, by its one sign rule, varianceSignWords) and "on plan" at the plan exactly (Alex's ruling,
 * 2026-12-20); a place's plan alone, where it holds no actual against it (BLOG-02); a place's visits, the places counted and the tag of a place still ahead (BLOG-02); and the row's two arrows, named for a screen reader. Money in the one money
 * formatter's words, a stay's nights in the trip post's (nightsWords). No word holds a long dash (the header of this file).
 */
export const LIVE_EVENTS_TAB = 'Events';
export const LIVE_EVENTS_EYEBROW = 'The events';
/** What the events section holds: a place on the stop's plan (BLOG-02, 2026-12-20: a place I'd been until then), a join — each, or both. */
export interface LiveEventsHolds { places: boolean; joins: boolean }
export const LIVE_EVENTS_TITLE = 'Past & Upcoming Events.'; // BLOG-02 (Alex, 2026-12-20): THE SECTION'S ONE TITLE, whatever it holds — LIVE_EVENTS_TITLES, 'Past & Upcoming Events.' with both, 'Past Events.' with places alone and 'Upcoming Events.' with joins alone, chosen by what it held (liveEventsTitleWords), until then
/** The places' line — BLOG-02 (Alex, 2026-12-20): every place on the stop, without "Tap one to see its day."; 'Every place I’ve been on this stop, one kind at a time, with what it cost against my plan. Tap one to see its day.' until then (BLOG-01, Alex's words: a comma where the brief's long dash stood). */
export const LIVE_EVENTS_INTRO = 'Every place on this stop, one kind at a time, with what it cost against my plan.';
export const LIVE_EVENTS_JOIN_INTRO = 'Join me holds what’s coming up that you can join.'; // Join me's line — BLOG-02 (2026-12-20): with no space of its own, so a section that holds joins alone opens with it; the intro sets a space between its lines (liveEventsIntroWords). ' Join me holds …', its space typed first, until then
export const LIVE_EVENTS_JOIN = 'Join me';
// CARDS-01 (2026-12-21): LIVE_EVENTS_MAP, 'Map ↗' — a place card's map link's words, read by nothing since BLOG-04 took the link away — stood here until then; the name is a Join me card's pin's now, beside the arrows' (below)
export const LIVE_EVENTS_PLAN = 'plan';
export const LIVE_EVENTS_ON_PLAN = 'on plan';
export const LIVE_EVENTS_EARLIER = 'Previous';
export const LIVE_EVENTS_LATER = 'Next'; /** CARDS-01 (Alex, 2026-12-21): a Join me card's map pin, named for a screen reader (src/lib/livePlaces.ts) — Alex's to change; on this line, so no line below moves. */ export const LIVE_EVENTS_MAP = 'Open in Google Maps'; /** STOPPAGE-01 (Alex, 2026-12-21): a Join me card's WhatsApp button's words, after WhatsApp's mark (src/lib/livePlaces.ts, src/components/trip/LivePlaces.tsx) — on this line, so no line below moves. */ export const LIVE_EVENTS_WHATSAPP = 'WhatsApp';
/** BLOG-02 (Alex, 2026-12-20): the tag on a place whose first day is after the page's day (src/lib/livePlaces.ts). */
export const LIVE_EVENTS_COMING_UP = 'Coming up';

/** The section's intro, by what it holds — BLOG-02 (Alex, 2026-12-20): liveEventsTitleWords — the section's title by what it held: both, the places alone, the joins alone; refused by name with neither — stood above it until then; the section has one title now (LIVE_EVENTS_TITLE). The places' line when it holds a place, Join me's line after it, a space between, when it holds a join; a section that holds joins alone opens with Join me's line alone. A section that holds neither is not drawn: asked all the same, it is refused by name. Until then the places' line always, Join me's after it with a join. */
export function liveEventsIntroWords(holds: LiveEventsHolds): string {
  if (!holds.places && !holds.joins) throw new LiveStopWordsError('liveEventsIntroWords: the events section holds no place and no join, and is not drawn');
  return [...(holds.places ? [LIVE_EVENTS_INTRO] : []), ...(holds.joins ? [LIVE_EVENTS_JOIN_INTRO] : [])].join(' ');
}

/** A difference in words: its amount, unsigned, then the sheet's word for its sign — "$2.50 under" · "$2.50 over"; at the plan exactly, "on plan". */
const differenceWords = (money: Pick<LiveStopPlaceMoney, 'differenceCents'>): string => { // STOPPAGE-01 (2026-12-21): the difference alone — a figure's bubble names itself by it too (bubbleOf); the whole money until then
  const sign = varianceSignWords(money.differenceCents);
  return sign === UNDER_WORDS || sign === OVER_WORDS ? `${functionalMoneyWords(Math.abs(money.differenceCents))} ${sign}` : LIVE_EVENTS_ON_PLAN;
};

/** A place's money: its line — what it cost, JOIN, the plan — "$14.00 · plan $12.00"; its chip — "$2.00 over" · "$3.00 under" · "on plan"; and its sign, the sheet's own word (under · over · even), which the chip's colour reads. */
export function livePlaceMoneyWords(money: LiveStopPlaceMoney): { line: string; chip: string; sign: string } {
  return { line: `${functionalMoneyWords(money.actualCents)}${JOIN}${LIVE_EVENTS_PLAN} ${functionalMoneyWords(money.budgetCents)}`, chip: differenceWords(money), sign: varianceSignWords(money.differenceCents) };
}

/** BLOG-02 (Alex, 2026-12-20): a place that holds no actual against its plan — none of its rows went with both — said by its plan alone: "plan $12.00", and no chip. */
export const livePlacePlanWords = (planCents: number): string => `${LIVE_EVENTS_PLAN} ${functionalMoneyWords(planCents)}`;

/** A TYPE's or the section's money against the plan: "$3.00 under plan" · "$2.00 over plan" · "on plan". */
export const livePlanWords = (money: LiveStopPlaceMoney): string => (varianceSignWords(money.differenceCents) === UNDER_WORDS || varianceSignWords(money.differenceCents) === OVER_WORDS ? `${differenceWords(money)} ${LIVE_EVENTS_PLAN}` : LIVE_EVENTS_ON_PLAN);

/** A place's visits: "1 visit" · "3 visits". */
export const liveVisitsWords = (n: number): string => `${n} ${n === 1 ? 'visit' : 'visits'}`;

/** The places counted: "1 place" · "4 places". */
export const livePlacesCountWords = (n: number): string => `${n} ${n === 1 ? 'place' : 'places'}`;

/**
 * One section's words — asked for a section that is drawn. The day's heading has two states (DAYBAR-01, 2026-12-07): when the stop's hours hold minutes,
 * MYTIME-01 (2026-12-08): LIVE_TIME_TITLE and its line, LIVE_TIME_INTRO — no hour count (an average day's hours to the nearest whole hour and the typed
 * post's tail, "8 hours. Intentionally spent.", with ROUTINE_INTRO, ACCTYPE-01's, until then); when they hold none, the count of the parts in words
 * ("Four things a day.") and ROUTINE_INTRO, as it was — and a stop with no part has no such heading: asked all the same, it is refused by name
 * (liveCountWords). Neither state stands in for the other.
 */
export function liveSectionWords(key: Exclude<LiveSectionKey, 'picks'>, stop: Pick<LiveStop, 'parts' | 'hours' | 'state'>): LiveSectionWords;
export function liveSectionWords(key: LiveSectionKey, stop: Pick<LiveStop, 'parts' | 'hours' | 'state'>, holds: LiveEventsHolds): LiveSectionWords; // BLOG-01 (2026-12-20): the events' words are asked with what the section holds — a key that may be 'picks' hands it
export function liveSectionWords(key: LiveSectionKey, stop: Pick<LiveStop, 'parts' | 'hours' | 'state'>, holds?: LiveEventsHolds): LiveSectionWords {
  switch (key) {
    case 'routine': {
      const timed = stop.hours.some((account) => account.types.some((type) => type.minutes > 0));
      const things = stop.parts.length;
      const title = timed ? LIVE_TIME_TITLE : `${capitalised(liveCountWords(things))} ${things === 1 ? 'thing' : 'things'} a day.`;
      return { tab: SECTION_WORDS.routine.tab, eyebrow: SECTION_WORDS.routine.eyebrow, title, intro: timed ? LIVE_TIME_INTRO : ROUTINE_INTRO };
    }
    case 'picks': { // BLOG-01 (Alex, 2026-12-20): the events — its intro by what it holds (BLOG-02, 2026-12-20: its one title whatever it holds — its title by what it held too until then); asked without it, refused by name. 'My picks', 'The places', 'Places I picked.' and 'Every place on the plan. Tap a place to see its day.' until then, and the join section's case — 'Join me', 'Come along', 'Join me.', 'Things on my plan here that you can come to.' — beside it (HOST-04, 2026-12-18)
      if (holds === undefined) throw new LiveStopWordsError('liveSectionWords: the events section’s words are asked with what it holds, and none was handed');
      return { tab: LIVE_EVENTS_TAB, eyebrow: LIVE_EVENTS_EYEBROW, title: LIVE_EVENTS_TITLE, intro: liveEventsIntroWords(holds) }; // BLOG-02 (2026-12-20): `title: liveEventsTitleWords(holds)` until then
    }
    case 'costs': return {
      tab: 'Costs',
      eyebrow: SECTION_WORDS.costs.eyebrow,
      title: stop.state === 'next' ? 'What I think it’ll cost.' : 'What it costs.',
      intro: 'Budget is what I plan to spend. Spent is what I really paid, once I’ve been.',
    };
    case 'journal': return { ...LIVE_ITINERARY_WORDS }; case 'reels': return { ...LIVE_REELS_WORDS }; // ITIN-01 (Alex, 2026-12-20): the itinerary's own words — `{ tab: SECTION_WORDS.journal.tab, eyebrow: SECTION_WORDS.journal.eyebrow, title: SECTION_WORDS.journal.title, intro: JOURNAL_INTRO }`, the typed post's, until then // DAYS-03 (2026-12-07): the typed post's own tab, title and intro, read from src/lib/tripPostPageWords.ts — the live page's own 'Daily plan', 'The daily plan.' and its line until then · REELS-01 (Alex, 2026-12-22): and 'reels', the reel series' own words (LIVE_REELS_WORDS, at the file's end) — on this line, so no line below moves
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

// DAYBAR-01 (Alex, 2026-12-07) — ACCTYPE-01 (2026-12-08): LiveRoutineKeyLine, liveRoutineKey, liveRoutineKeyWords and liveRoutineBarWords stood here — the day's key, one
// line per category with its parts' minutes summed, and the bar's words; they went when the reader worked the day out by account and TYPE (src/lib/liveStops.ts hours).

// ACCTYPE-01 (2026-12-08) — MYTIME-01 (2026-12-08): liveDayMinutes, an average day's minutes (every type's minutes a day, summed) for the heading's hours, stood
// here; the heading names no hours now, and nothing else read it.

/**
 * MYTIME-01 (2026-12-08): a type's share of the stay's hours in words — "43%" — the reader's whole percent (src/lib/liveStops.ts LiveStopHoursType);
 * a type that holds minutes and whose share rounds to 0 says "under 1%", never "0%". A share that is no whole percent from 0 to 100, or minutes that
 * are no whole number at or above 0, are refused by name.
 */
export function livePercentWords(percent: number, minutes: number): string {
  if (!Number.isSafeInteger(percent) || percent < 0 || percent > 100 || !Number.isSafeInteger(minutes) || minutes < 0) throw new LiveStopWordsError(`livePercentWords: ${String(percent)} of ${String(minutes)} minutes is not a whole percent from 0 to 100 of whole minutes`);
  return percent === 0 && minutes > 0 ? 'under 1%' : `${percent}%`;
}

/** ACCTYPE-01 (2026-12-08): a line of the day's key — a TYPE, JOIN, MYTIME-01 (2026-12-08): its share of the stay's hours, "Tide walk · 12%" (its minutes a day as the activity cards write them, "Tide walk · 1h 30m", until then). */
export function liveHoursKeyWords(type: Pick<LiveStopHoursType, 'kind' | 'minutes' | 'percent'>): string {
  return `${type.kind}${JOIN}${livePercentWords(type.percent, type.minutes)}`;
}

/** ACCTYPE-01 (2026-12-08): the day's bar, for a screen reader — every key line, in the bar's order (every account's types in turn), joined by PLACE_JOIN. */
export function liveHoursBarWords(hours: readonly Pick<LiveStopHours, 'types'>[]): string {
  return hours.flatMap((account) => account.types.map(liveHoursKeyWords)).join(PLACE_JOIN);
}

// ── A DAY ROW ───────────────────────────────────────────────────────────────────────────────────────────────────
// DAYS-03 (2026-12-07): A DAY ROW'S CARD until then. The cards left the days, and with them the words only they read: LIVE_NOTHING_PICKED,
// LIVE_NO_AMOUNT, LIVE_MAP_WORDS, LIVE_NO_ROWS_WORDS and SPENT_WORD; liveRowNameWords, LIVE_NOTES_LABEL and LIVE_WHAT_LABEL; liveRowStateWords,
// liveTagHref, liveMapHref and liveRowFootWords with its LiveRowFootWords. A row's when-line stays, and the label it reads: the day and summary prompts
// read it (src/lib/stopDays.ts, src/lib/stopSummary.ts).

/** A day row's label: its ITEMS, else its kind. */
export function liveRowLabel(row: Pick<LiveStopRow, 'items' | 'kind'>): string {
  return row.items === null ? row.kind : row.items;
}

/** A day row's when-line: its label, JOIN, its hours. */
export function liveRowWhenWords(row: Pick<LiveStopRow, 'items' | 'kind' | 'start' | 'end'>): string {
  return withSpan(liveRowLabel(row), row.start, row.end);
}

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
export const LIVE_SUMMARY_SUMS_UP: Readonly<Record<'why' | 'focus' | 'life', string>> = { why: `Sums up every ${headWordOf('why')}`, focus: `Sums up every ${headWordOf('what')}`, life: `Sums up every ${headWordOf('notes')}` };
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
/** A request answered by a redirect or a 401: the owner's session ended — a write's and, BLOGHOME-01 (2026-12-22), the box's read on Home too (a write's alone until then). */
export const LIVE_SUMMARY_SIGNED_OUT = 'signed out — sign in again';
/** A request that never reached the server. */
export const LIVE_SUMMARY_UNREACHED = 'no connection: the request did not reach the server';
/** An answer that is no JSON, or that lacks its status's field: said as such, with its status — never another field in its place. */
export const liveSummaryNoWords = (status: number): string => `the route answered ${status} with no words`;
/** DAYS-02 (2026-12-07): the calendar's day card (src/components/hub/CalendarDayStory.tsx) — its paragraph box's label, and the box's name for a screen reader. */
export const LIVE_DAY_STORY_LABEL = 'The day’s paragraph';
/** A day of a live stop that holds no record, and no words in a list for it or its week. */
export const LIVE_DAYS_NOTHING_RECORDED = 'Nothing recorded yet';
/** The week title box's name for a screen reader: its week's words, then "title" — "Week 1 · Mar 4–10, 2027: title". */
export const liveWeekTitleBoxWords = (words: string): string => `${words}: title`;

/** MYWORDS-01 (Alex, 2026-12-08): the label a recorded row's own words are drawn under on its day — WHY's, typed here, once (ITIN-01, Alex 2026-12-20: the one line an item carries; NOTES' and WHAT's, the calendar Time box's own, beside it until then). */
export const LIVE_WHY_LABEL = 'Why I picked it';
// ITIN-01 (Alex, 2026-12-20): LIVE_NOTES_LABEL and LIVE_WHAT_LABEL — NOTES' and WHAT's labels, the calendar Time box's own (src/lib/hub/timeBox.ts TIME_NOTES_LABEL, TIME_WHAT_LABEL) — stood here, a line each: a day's item carries its WHY alone now (liveWordLines), so nothing on the page draws them
/** A line of a row's own words (MYWORDS-01): which it is — ITIN-01 (2026-12-20): its WHY, the one line there is ('why' | 'notes' | 'what', which of the three, until then) — its label, and its text exactly as the row holds it. */
export interface LiveWordLine { key: 'why'; label: string; text: string }
const typedLine = (key: LiveWordLine['key'], label: string, text: string | null): LiveWordLine[] => (text !== null && /\S/.test(text) ? [{ key, label, text }] : []);
/** A row's own words on its day, as typed — ITIN-01 (Alex, 2026-12-20): its WHY alone, cut here, the one place an item's lines are made (liveWordItemOf); its NOTES and its WHAT after it until then (MYWORDS-01) — only when its text holds a character that is not white space, and that text exactly as held: nothing trimmed, cut or joined. A row's notes and its what stay on the row: the day paragraphs' writer reads them (src/lib/stopDays.ts). */
export const liveWordLines = (row: Pick<LiveStopRow, 'why'>): LiveWordLine[] => typedLine('why', LIVE_WHY_LABEL, row.why); // ITIN-01 (2026-12-20): `[...typedLine('why', LIVE_WHY_LABEL, row.why), ...typedLine('notes', LIVE_NOTES_LABEL, row.notes), ...typedLine('what', LIVE_WHAT_LABEL, row.what)]` until then
/** An item of a day in its own words (MYWORDS-01): its TYPE, its name, its clock in words, its state and its lines. */
export interface LiveWordItem { kind: string; name: string; when: string | null; state: string | null; lines: LiveWordLine[] }
/** An item of a day — every one (SHOWALL-01, Alex 2026-12-09; a recorded one until then) — (src/lib/liveStops.ts liveDayItemsOf) in its own words (MYWORDS-01): its TYPE, a day row's and a cost row's alike; its vendor, else its label; its clock — a flight's landing, any other row's start (liveSpanWords); its state — none when it went, the skipped word on a skipped row, else the planned word (src/lib/operations/ledger.ts PLANNED_WORD: not recorded, planned or an all-day line alike — SHOWALL-01; none but on a skipped row until then); its lines. A day's chip until then (DAYS-03: liveChipWords, a place marked went — liveRowWent — under its part's label). */
export const liveWordItemOf = (item: LiveDayItem): LiveWordItem => ({ kind: item.row.kind, name: item.row.vendor === null ? liveRowLabel(item.row) : item.row.vendor, when: item.cost?.role === 'flight' ? liveSpanWords(null, item.row.end) : liveSpanWords(item.row.start, null), state: item.row.went === WENT_WORD ? null : item.row.went === SKIPPED_WORD ? SKIPPED_WORD : PLANNED_WORD, lines: liveWordLines(item.row) });

/** A week's line: "Week 1", JOIN, its span of days. */
export function liveWeekWords(week: LiveStopWeek): string {
  return `Week ${week.n}${JOIN}${dateWords(week.first, week.last)}`;
}

// ── THE COSTS ───────────────────────────────────────────────────────────────────────────────────────────────

// ACCTYPE-01 (2026-12-08): LIVE_BOOKED_LABEL, LIVE_EVERY_DAY_LABEL and LIVE_TOTAL_LABEL stood here, with BOOKED_VIA, BOOKED_VIA_AFTER and TIMES and the shape LiveCostWords — the
// old costs card's labels, a cost row's detail words and a line's shape; they went when the ledger, by account and TYPE, took that card.
export const LIVE_SHARE_LABEL = 'Budget by category';
export const LIVE_SHARE_UNIT = 'a day, on average';
/** STOPPAGE-02 (Alex, 2026-12-21): the budget by category's two modes, each its button's word — Total first, the one the card opens on, then Daily. */
export const LIVE_SHARE_MODES = { total: 'Total', daily: 'Daily' } as const;
export const LIVE_REST_TEXT = 'Every number is a budget, not a bill. What I really spend shows up here after I’ve been.';

/**
 * ACCTYPE-01 (2026-12-08): an amount a ledger line does not hold — never $0. An en dash: the page draws no long dash (this file's header), so the
 * front door card's mark (src/lib/wasHereWords.ts NO_AMOUNT_MARK) is not drawn here.
 */
export const LIVE_NO_AMOUNT_MARK = '–';

/** ACCTYPE-01 (2026-12-08): a line of the ledger — its name (a TYPE, or the whole stop's label), its budget and its actual: each its money words, or LIVE_NO_AMOUNT_MARK when its cents are null; `none` comes from the cents, never from the words. */
export interface LiveLedgerLine {
  name: string;
  budget: { text: string; none: boolean };
  actual: { text: string; none: boolean };
}

/** An amount of a ledger line: its money words (functionalMoneyWords), or LIVE_NO_AMOUNT_MARK when its cents are null — `none` from the cents. */
const ledgerAmountOf = (cents: number | null): { text: string; none: boolean } => (cents === null ? { text: LIVE_NO_AMOUNT_MARK, none: true } : { text: functionalMoneyWords(cents), none: false });

/**
 * ACCTYPE-01 (2026-12-08): THE LEDGER'S WORDS — its two heads (LIVE_COST_HEADS, the front door card's own, src/lib/wasHereWords.ts); each account
 * of the ledger by its category, in the ledger's order, its lines its types' in theirs, each its kind, its budget and its actual; and the whole
 * stop's line — LIVE_WHOLE_STOP_LABEL, the stop's budgetCents and spentCents. Every number is the reader's (src/lib/liveStops.ts ledger): nothing is
 * added up here.
 */
export function liveLedgerWords(stop: Pick<LiveStop, 'ledger' | 'budgetCents' | 'spentCents'>): { heads: typeof LIVE_COST_HEADS; accounts: { category: string; lines: LiveLedgerLine[] }[]; whole: LiveLedgerLine } {
  return {
    heads: LIVE_COST_HEADS,
    accounts: stop.ledger.map((account) => ({ category: account.category, lines: account.types.map((type) => ({ name: type.kind, budget: ledgerAmountOf(type.budgetCents), actual: ledgerAmountOf(type.actualCents) })) })),
    whole: { name: LIVE_WHOLE_STOP_LABEL, budget: ledgerAmountOf(stop.budgetCents), actual: ledgerAmountOf(stop.spentCents) },
  };
}

/** ACCTYPE-01 (2026-12-08): what an account spent of its budget — "spent $15.27 of $40.00 so far". */
export function liveSpentOfWords(spentCents: number, budgetCents: number): string {
  return `spent ${functionalMoneyWords(spentCents)} of ${functionalMoneyWords(budgetCents)} so far`;
}

/**
 * A COST ROW'S AMOUNT — ONE RULE (BLOG-FORMAT-01, Alex, 2026-12-05): what the row paid once it went with an amount; its budget until then; null when
 * it holds neither. `paid` says which the cents are. Typed ONCE, here, and read by the words of this file (liveTileWords, and liveRowPaidCents
 * — ACCTYPE-01, 2026-12-08: liveCostWords and liveShareWords too until then) and by the reader's four figures (src/lib/liveStops.ts fourOf). It stands HERE because the reader already imports a value from this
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

// ACCTYPE-01 (2026-12-08): liveCostWords (a cost row's line), livePartCostWords (a part's) and liveTotalWords (the card's total) stood here — the old costs card's lines;
// they went when the ledger, by account and TYPE, took that card (liveLedgerWords, above).

/** One line of "Budget by category" — ACCTYPE-01 (2026-12-08): an account of the ledger that holds a budget: its slot (src/lib/liveStops.ts LIVE_STOP_ACCOUNT_ORDER, its ink's place), its name (its category), its total (STOPPAGE-02, Alex, 2026-12-21: its sum and what it spent of it until then), its share a day, and the budget its bar grows by. A cost row's or a part's, by where it stood among them (`from`, `at`), until then. */
export interface LiveShareRow {
  slot: number;
  name: string;
  /** STOPPAGE-02 (Alex, 2026-12-21): its budget, in money words — what Total draws on its line. `sum`, its budget spread over the stay's days, stood on this line until then. */
  total: string;
  // STOPPAGE-02 (2026-12-21): `spent`, what it spent of its budget so far (liveSpentOfWords) or null — BLOG-LIVE-01b's line under the sum — stood here until then; the line went.
  rate: string;
  budgetCents: number;
}

/**
 * "Budget by category": the budget a day, how it was spread, and — ACCTYPE-01 (2026-12-08) — a line for each account of the ledger that holds a budget:
 * its budget over the stay's days, and what it spent of it, when it spent anything (a line for each cost row and each part that held a budget until then).
 * Null where the stop has no budget a day. The foot — the rest — stands only while the stop is coming up.
 * STOPPAGE-02 (Alex, 2026-12-21): and the whole budget (`total`, the stop's budgetCents), each account's (`total`), and the two modes' words
 * (LIVE_SHARE_MODES) — the card draws the totals or the rates a day, Total first; the note under the rate and each account's sum and spent line
 * until then.
 */
export function liveShareWords(stop: Pick<LiveStop, 'dayShareCents' | 'budgetCents' | 'nights' | 'ledger' | 'state'>): {
  label: string; total: string; rate: string; unit: string; modes: typeof LIVE_SHARE_MODES; bar: string; rows: LiveShareRow[]; rest: { label: string; text: string } | null;
} | null {
  if (stop.dayShareCents === null || stop.budgetCents === null) return null;
  const nights = stop.nights;
  // BLOG-LIVE-01b (2026-12-06): the sum is the spread alone, and what is spent a separate line — joined after the sum by JOIN until then
  // STOPPAGE-02 (2026-12-21): a row's total, its budget in money words — its sum, spreadWords(budgetCents, nights, 'days'), and its spent line, liveSpentOfWords(account.spentCents, budgetCents) or null, until then
  const rows: LiveShareRow[] = stop.ledger.flatMap((account) => {
    const budgetCents = account.budgetCents;
    if (budgetCents === null) return [];
    return [{ slot: account.slot, name: account.category, total: functionalMoneyWords(budgetCents), rate: functionalMoneyWords(rateCents(budgetCents, nights)), budgetCents }];
  });
  return {
    label: LIVE_SHARE_LABEL,
    total: functionalMoneyWords(stop.budgetCents),
    rate: functionalMoneyWords(stop.dayShareCents),
    unit: LIVE_SHARE_UNIT,
    modes: LIVE_SHARE_MODES,
    // STOPPAGE-02 (2026-12-21): `note`, the whole budget spread over the stay's days (daysWords), under the rate, stood here until then
    bar: rows.map((row) => `${row.name}${JOIN}${row.rate}`).join(PLACE_JOIN),
    rows,
    rest: stop.state === 'next' ? { label: REST_LABEL, text: LIVE_REST_TEXT } : null,
  };
}

// ── THE STOPS AROUND IT ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * The stop before and the stop after a stop — `at` its place among the stops, from 0. Before the first stands Stop 0 — PASTLIVE-01 (2026-12-08): the
 * footer's own FIRST entry, Stop 0 | Los Angeles (footerWords.ts footerStoryLinks, split by storyLinkParts, as the typed pages' stopsAround
 * read it), the page the typed log's first stop had before it; the typed log's last, the footer's last entry, until then. Between stops,
 * the stop before or after: its stop's words, its place line, its page. None after the last. A place that is no stop's is refused by name.
 */
export function liveStopsAround(typed: readonly WasHereRow[], stops: readonly Pick<LiveStop, 'id' | 'number' | 'place'>[], at: number): { before: StopAround | null; after: StopAround | null } {
  if (!Number.isInteger(at) || at < 0 || at >= stops.length) throw new LiveStopWordsError(`liveStopsAround: ${String(at)} is no place among ${stops.length} live stop(s)`);
  const beside = (stop: Pick<LiveStop, 'id' | 'number' | 'place'>): StopAround => ({ stop: stopWords(stop.number), place: livePlaceLine(stop.place), href: tripPostHref(stop.id) });
  const first = footerStoryLinks([])[0]; // FOOTER-03 (2026-12-09): Stop 0, the footer's own first link over no card — the same link; footerStoryLinks(typed)[0] until then, and `typed` is read no more (kept, so no caller changes) // PASTLIVE-01 (2026-12-08): Stop 0 — the story list's last link until then
  return { before: at > 0 ? beside(stops[at - 1]) : { ...storyLinkParts(first.label), href: first.href }, after: at < stops.length - 1 ? beside(stops[at + 1]) : null };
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

// ── REELS-01 (Alex, 2026-12-22): THE REEL SERIES' WORDS — after the file's last line, so no line above moves ─────────────────────────

/** REELS-01 (Alex, 2026-12-22): THE REEL SERIES' OWN WORDS — the fifth section's tab, small heading, title and line; its small heading and its line typed as every section's are, and drawn by none (STOPPAGE-01). */
export const LIVE_REELS_WORDS: Readonly<LiveSectionWords> = { tab: 'Reels', eyebrow: 'The reels', title: 'The reel series.', intro: 'A reel a day, in order.' };
/** REELS-01 (2026-12-22): a day's reel by its day — its tile's label on the stop's page, and its link in the box on Home: "Day N". A day is a whole number from 1, or refused by name. */
export function liveReelDayWords(day: number): string {
  if (!Number.isInteger(day) || day < 1) throw new LiveStopWordsError(`liveReelDayWords: ${String(day)} is not a day, a whole number from 1`);
  return `Day ${day}`;
}
/** REELS-01 (2026-12-22): a day's embed frame, named for a screen reader: "Day N on Instagram". */
export function liveReelFrameTitle(day: number): string {
  return `${liveReelDayWords(day)} on Instagram`;
}
