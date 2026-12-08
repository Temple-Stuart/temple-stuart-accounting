/**
 * TRIPPOST-01 (Alex, 2026-11-05) — THE WORDS a stop's page and its card are shown in. PURE: no
 * clock, no locale call, no fetch, no React. It takes the stop's row, its costs and its post as
 * arguments and never looks one up. It imports the leaves with `import type` ONLY — so the
 * landing (a client component) can import this file without pulling a post body into its
 * JavaScript. The dates come from the one date module (src/lib/experienceWords.ts), the stay and
 * the stop number from src/lib/wasHereWords.ts, every dollar figure from the one money formatter
 * (src/lib/books/functionalCurrency.ts functionalMoneyWords — integer cents in, "$708.14" out).
 *
 * TRIPCARDS-01 (Alex, 2026-11-05): every stop has a page, and its card is the stop and what it
 * cost — the stay, the motorbike, the flight in, from src/lib/tripCosts.ts.
 *
 *   tripPostHref(id)              "/my-trip/canggu-2026-07" — the stop's page
 *   stopNumber(rows, id)          the row's place in tripOrder, 1-based
 *   postEyebrow(n)                "My trip · Stop 1"
 *   stopHeading(row)              "Canggu, Bali, Indonesia" — the page's h1 while the stop is not
 *                                 written up (a written one's h1 is its post's title)
 *   postMeta(row)                 ["Canggu, Bali, Indonesia", "Jul 1–30, 2026"]
 *   stopCostRows(costs)           Stay · Ground transport · Flight in: the name and the amount — a stop
 *                                 with none says NOT_APPLICABLE, one not in his log NOT_IN_LOG,
 *                                 never $0 — and, beside the words, the line's own kind (paid ·
 *                                 none · unknown), which the card paints by (TRIPCARDS-03). HOME-LIVE-01 (2026-12-05): liveStopCostRows(card), at the foot of this file, is a live stop’s card’s lines in the same shape — the stay, the flight in when it has one, its budget. BLOG-LIVE-01b (2026-12-06): read from its four figures — the stay, ground transport when it holds a ground row, the flight in when it has one, each with its word, then the budget. HOME-LIVE-02 (2026-12-06): a shape of its own (LiveCostRowWords) — each booking by its category and its type, its budget beside its actual, then the whole stop's.
 *   costRows(costs, post)         the stop's three, then the post's own costs, in order
 *   unwrittenLine(row)            a stop not written up says so: booked ahead ("Coming up …")
 *                                 or lived and not yet written
 *   dayLabel(date)                "Wed Jul 1"
 *   weekEyebrow(n, week)          "Week 1 · Jul 1–7, 2026"
 *   weekCount(week)               "7 days" · "1 day"
 *   chipLabel(kind)               "Brunch" · "Dinner" · "Activity" · "Entertainment"
 *   bookLine(row)                 "Going to Canggu, Bali? Book the stay and the flight here."
 *   writtenLine(post)             "Written Nov 5, 2026"
 */

import type { WasHereRow } from './wasHere';
import type { TripCostLine, TripCosts } from './tripCosts';
import type { TripPost, TripPostChipKind, TripPostWeek } from './tripPosts';
import { dateWords, dayWords, shortDayWords, weekdayWords } from './experienceWords';
import { NO_AMOUNT_MARK, stayWords, stopWords, tripOrder } from './wasHereWords'; // HOME-LIVE-03 (2026-12-09): LIVE_WHOLE_STOP_LABEL left the line with the card's Whole stop line — the stop page's ledger reads it still (src/lib/liveStopWords.ts)
import { functionalMoneyWords } from './books/functionalCurrency';

export class TripPostWordsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TripPostWordsError';
  }
}

/** Where every stop's page lives: src/app/my-trip/[id]/page.tsx. */
export const TRIP_POST_BASE = '/my-trip';
/** A cost whose amount is not in Alex's log says so — never $0, never a guess. */
export const NOT_IN_LOG = 'not in my log yet';
/** A cost he never had ("n/a" in his sheet — no motorbike: he took Grab). */
export const NOT_APPLICABLE = 'n/a';
/** The three a stop's costs name, in Alex's order (2026-11-05): the stay, the motorbike, the flight in. BLOG-FORMAT-01 (Alex, 2026-12-05): ONE NAME — the middle line reads Ground transport ("motorbike reclassified as ground transportation for consistency"; 'Motorbike' until then), and everything that says the line says it by READING this label: the word is typed nowhere a second time as a cost line's name. The key keeps its name, `moto`. */
export const STOP_COST_LABELS = { stay: 'Stay', moto: 'Ground transport', flightIn: 'Flight in' } as const;
/** Under a page's costs when the stop has no post yet. BLOG-FORMAT-01 (2026-12-05): the middle line named from its label, in small letters — "the motorbike" was typed here until then. */
export const UNWRITTEN_COST_NOTE = `These are the stay, the ${STOP_COST_LABELS.moto.toLowerCase()} and the flight in. The rest of what I spent isn’t in my log yet.`;

export function tripPostHref(stopId: string): string {
  return `${TRIP_POST_BASE}/${stopId}`;
}

/** The stop's number in the trip — its place in tripOrder, 1-based; a stop that is not in the log is refused by name. */
export function stopNumber(rows: readonly WasHereRow[], stopId: string): number {
  const index = tripOrder(rows).findIndex((r) => r.id === stopId);
  if (index === -1) throw new TripPostWordsError(`"${stopId}" is not a stop in the trip log`);
  return index + 1;
}

export function postEyebrow(n: number): string {
  return `My trip · ${stopWords(n)}`;
}

/** The place, as the page's heading for a stop not written up yet. */
export function stopHeading(row: WasHereRow): string {
  return `${row.city}, ${row.country}`;
}

export function postMeta(row: WasHereRow): [string, string] {
  return [stopHeading(row), stayWords(row)];
}

export interface CostRowWords {
  what: string;
  /** The stay, the rental or the airline — empty when the stop had none or the log has no figure. */
  detail: string;
  amount: string;
  /**
   * TRIPCARDS-03 (Alex's brief, 2026-11-12): what kind of line the words came from — paid, none or unknown — carried BESIDE
   * them, so the card paints an amount by its line's kind (paid in gold; none and unknown muted) and never reads the kind back
   * out of the words. A stop's own three carry their line's kind; a post's own cost is paid, or unknown while its amountCents
   * is null (not in the log). The stop's page reads what, detail and amount only.
   */
  kind: TripCostLine['kind'];
}

function costLineWords(what: string, line: TripCostLine): CostRowWords {
  switch (line.kind) {
    case 'paid': return { what, detail: line.name, amount: functionalMoneyWords(line.amountCents), kind: line.kind };
    case 'none': return { what, detail: '', amount: NOT_APPLICABLE, kind: line.kind };
    case 'unknown': return { what, detail: '', amount: NOT_IN_LOG, kind: line.kind };
  }
}

/** The stop's own three, in Alex's order: the stay, ground transport (the motorbike — STOP_COST_LABELS.moto), the flight in. */
export function stopCostRows(costs: TripCosts): CostRowWords[] {
  return [
    costLineWords(STOP_COST_LABELS.stay, costs.stay),
    costLineWords(STOP_COST_LABELS.moto, costs.moto),
    costLineWords(STOP_COST_LABELS.flightIn, costs.flightIn),
  ];
}

/** The stop's three, then — when the stop is written up — the post's own costs, in order. */
export function costRows(costs: TripCosts, post: TripPost | null): CostRowWords[] {
  const own = post === null ? [] : post.costs.map((c): CostRowWords => (c.amountCents === null
    ? { what: c.what, detail: c.detail, amount: NOT_IN_LOG, kind: 'unknown' }
    : { what: c.what, detail: c.detail, amount: functionalMoneyWords(c.amountCents), kind: 'paid' }));
  return [...stopCostRows(costs), ...own];
}

/** A stop not written up says which it is: booked ahead (its start after the day it was entered — "stayed", since he may have visited on a day trip; TRIPPHOTO-08), or lived and not yet written. */
export function unwrittenLine(row: WasHereRow): string {
  return row.start > row.writtenOn
    ? `Coming up — booked as of ${dayWords(row.writtenOn)}. I haven’t stayed here yet.`
    : 'I haven’t written this stop up yet.';
}

export function dayLabel(date: string): string {
  return `${weekdayWords(date)} ${shortDayWords(date)}`;
}

export function weekEyebrow(n: number, week: TripPostWeek): string {
  if (week.days.length === 0) throw new TripPostWordsError(`week ${n} has no days`);
  return `Week ${n} · ${dateWords(week.days[0].date, week.days[week.days.length - 1].date)}`;
}

export function weekCount(week: TripPostWeek): string {
  return week.days.length === 1 ? '1 day' : `${week.days.length} days`;
}

const CHIP_LABELS: Readonly<Record<TripPostChipKind, string>> = {
  brunch: 'Brunch',
  dinner: 'Dinner',
  activity: 'Activity',
  entertainment: 'Entertainment',
};

export function chipLabel(kind: TripPostChipKind): string {
  return CHIP_LABELS[kind];
}

export function bookLine(row: Pick<WasHereRow, 'city'>): string { // BLOG-LIVE-01 (2026-12-04): its parameter narrows to what it reads, the city — a live stop's page hands its own
  return `Going to ${row.city}? Book the stay and the flight here.`;
}

export function writtenLine(post: TripPost): string {
  return `Written ${dayWords(post.writtenOn)}`;
}

/** HOME-LIVE-02 (Alex, 2026-12-06): a live card's line, a shape of its own — what, and its two amounts, budget then actual, each its words and whether it is none: `none` comes from the cents (null), never from the words. HOME-LIVE-03 (Alex, 2026-12-09): what is one of the three labels (STOP_COST_LABELS), and there is no name — a booking's category and its TYPE as `name` (nothing on the whole stop's) until then. A typed card's lines keep CostRowWords. */
export interface LiveCostRowWords {
  readonly what: string;
  readonly budget: { readonly text: string; readonly none: boolean };
  readonly actual: { readonly text: string; readonly none: boolean };
}

/** HOME-LIVE-03 (Alex, 2026-12-09): one of a card's three lines as these words read it, typed by shape (src/lib/liveStopCards.ts LiveStopCardLine) — its budget and what it paid, each null when none. */
type LiveCardLineCents = { readonly budgetCents: number | null; readonly actualCents: number | null };

/**
 * HOME-LIVE-01 (Alex, 2026-12-05): a live stop's card's cost lines.
 * HOME-LIVE-03 (Alex, 2026-12-09): exactly three, in STOP_COST_LABELS' order — Stay, Ground transport, Flight in — from the card's three
 * lines (src/lib/liveStopCards.ts), each its budget and its actual (what it paid). An amount's text is the one money formatter's words,
 * or NO_AMOUNT_MARK when its cents are null — never $0 — and its `none` comes from the cents, never from the words. No vendor, no said
 * word, no type and no whole stop's line. HOME-LIVE-02 (Alex, 2026-12-06), until then: in the sheet's own words — one line for each of
 * the card's costs, in its order (what its category, name its TYPE, then its budget and its actual), then the stop's line (what
 * LIVE_WHOLE_STOP_LABEL, no name, the stop's budget and what it spent). Until HOME-LIVE-02: the stay, ground transport and the flight in
 * under the typed cards' labels, each detail its word and its name, in the typed lines' shape (CostRowWords), then the stop's budget alone.
 */
export function liveStopCostRows(card: { readonly costs: { readonly stay: LiveCardLineCents; readonly ground: LiveCardLineCents; readonly flightIn: LiveCardLineCents } }): LiveCostRowWords[] {
  const amount = (cents: number | null): LiveCostRowWords['budget'] => (cents === null ? { text: NO_AMOUNT_MARK, none: true } : { text: functionalMoneyWords(cents), none: false });
  const line = (what: string, cents: LiveCardLineCents): LiveCostRowWords => ({ what, budget: amount(cents.budgetCents), actual: amount(cents.actualCents) });
  return [line(STOP_COST_LABELS.stay, card.costs.stay), line(STOP_COST_LABELS.moto, card.costs.ground), line(STOP_COST_LABELS.flightIn, card.costs.flightIn)];
}
