/**
 * WASHERE-01 (Alex, 2026-10-31) — THE WORDS a trip-log row is shown in. PURE: no
 * clock, no locale call, no fetch, no React. It imports the leaf's types and the
 * ONE dateWords / dayWords from experienceWords.ts — never a second.
 *
 *   stopStatus(row, today)   TRIPCARDS-01: 'next' before the stop starts · 'now' from its start
 *                            up to (not including) its end — the travel day is the next
 *                            stop's — or from its start on while end is null · 'past' after
 *   stopLabel(row, today)    "I'M HERE" (now) · "COMING UP" (next) · null (past — Alex,
 *                            2026-11-05: a stop he has left carries no label)
 *   stayWords(row)           end null → "Since Oct 22, 2026" · end set → dateWords(start, end)
 *   tripOrder(rows)          the rows by start, ascending — trip order, derived, a copy
 *                            (WASHERE-03; newestFirst left with it — no caller)
 *   stopWords(n)             "Stop 1", "Stop 2" … — n is the row's place in tripOrder, derived (WASHERE-03)
 *   listWords(items)         the items joined by " · " — DID (WASHERE-03)
 *
 * WASHERE-02 (2026-10-31) — the stops' events. WASHERE-03 cut the near-miss words:
 * daysBetween, missedWords and missedPill left with their fixtures (no caller).
 * BLOG-FORMAT-01 (Alex, 2026-12-05): the stop page's "What was on" section is cut, and the three words it alone
 * read left with it — stopEventLine, stopEventPlace and onPill, which read both (and the source words they
 * joined). A row's `events`, and the log's own law on them, stay in the leaf (src/lib/wasHere.ts).
 */

import type { WasHereRow } from './wasHere';
import { dateWords, dayWords } from './experienceWords';

export type StopStatus = 'past' | 'now' | 'next';

/** Where a stop sits against the server's day (`today`, 'YYYY-MM-DD') — string compares, no clock. */
export function stopStatus(row: Pick<WasHereRow, 'start' | 'end'>, today: string): StopStatus { // HOME-LIVE-01 (2026-12-05): the parameter narrows to what is read — a start and an end — so a live stop’s from and to are handed in too: one status rule, no second
  if (today < row.start) return 'next';
  if (row.end !== null && today >= row.end) return 'past';
  return 'now';
}

/** The card's label: "I'M HERE" while he is there, "COMING UP" before — and none once he has left. */
export function stopLabel(row: Pick<WasHereRow, 'start' | 'end'>, today: string): string | null { // HOME-LIVE-01 (2026-12-05): narrowed as stopStatus is
  switch (stopStatus(row, today)) {
    case 'now': return 'I\'M HERE';
    case 'next': return 'COMING UP';
    case 'past': return null;
  }
}

export function stayWords(row: Pick<WasHereRow, 'start' | 'end'>): string { // HOME-LIVE-01 (2026-12-05): narrowed as stopStatus is
  return row.end === null ? `Since ${dayWords(row.start)}` : dateWords(row.start, row.end);
}

/** The rows in trip order — by start, ascending; a copy. */
export function tripOrder(rows: readonly WasHereRow[]): WasHereRow[] {
  return [...rows].sort((a, b) => a.start.localeCompare(b.start));
}

/** The stop's number in the trip, from its place in tripOrder: "Stop 1". */
export function stopWords(n: number): string {
  return `Stop ${n}`;
}

/** DID: the items, joined by JOIN (below) — BLOG-LIVE-01b (2026-12-06): " · " is typed once, there; it was typed here until then. */
export function listWords(items: readonly string[]): string {
  return items.join(JOIN);
}

// ── HOME-LIVE-01 (Alex, 2026-12-05) — A LIVE STOP'S CARD ON THE FRONT DOOR ───────────────────────────────────────
// A live stop — a stop after the trip log's last, read from the Time sheet's rows (src/lib/liveStops.ts) — has a card in Our
// Story's row, after the typed stops' (src/components/landing/WasHereSection.tsx). Its three NEW words are typed ONCE, here, and
// the JSX types none. HERE and not in src/lib/liveStopWords.ts: the section is a client component on the public landing, and
// this leaf is the words file it already reads — it imports types and the one date module and nothing else, while the live
// stop page's words import the sheet's own rules, which the landing has no use for and the public pages' import closure does
// not hold. For the same reason the title's place — the function BLOG-LIVE-01's page title uses for a place (liveStopWords.ts
// liveTitleWords) — stands here now, moved whole with its join, and that file imports it back: one function, read by both.

/** The join between a place's parts: "Port Lark, Gull Coast". */
export const PLACE_JOIN = ', ';

/** The title's place: the city, and the region after it — the region left out when it is null or the same word as the city. */
export function titlePlace(place: { readonly city: string; readonly region: string | null }): string {
  return place.region === null || place.region === place.city ? place.city : `${place.city}${PLACE_JOIN}${place.region}`;
}

/** A live stop's card's link while the stop is still to come — its page is the plan; in any other state the link is the cards' own, Read the post →. */
export const SEE_THE_PLAN = 'See the plan →';
/** The word for a budget: a live stop's card's budget column (LIVE_COST_HEADS, below), a live figure's said word and a day row's foot. HOME-LIVE-02 (Alex, 2026-12-06): the last of a live stop's cost lines — the stop's whole budget, with no name — until then. */
export const LIVE_BUDGET_LABEL = 'Budget';
/** HOME-LIVE-02 (Alex, 2026-12-06): the whole stop's line's name — its budget and what it spent, with no name. HOME-LIVE-03 (2026-12-09): no card draws it now (the last of a live stop's card lines until then); the stop page's ledger names its whole stop's row with it (src/lib/liveStopWords.ts liveLedgerWords). */
export const LIVE_WHOLE_STOP_LABEL = 'Whole stop';
/** HOME-LIVE-02: the head of a live stop's card's second amount column — what each booking paid. */
export const LIVE_ACTUAL_LABEL = 'Actual';
/** HOME-LIVE-02: an amount a live stop's card line does not hold yet — a dash, never $0. */
export const NO_AMOUNT_MARK = '—';
/** HOME-LIVE-02: the heads of a live stop's card's two amount columns, in their order — its budget, then its actual. */
export const LIVE_COST_HEADS: Readonly<{ budget: string; actual: string }> = { budget: LIVE_BUDGET_LABEL, actual: LIVE_ACTUAL_LABEL };
/** BLOG-LIVE-01b (Alex, 2026-12-06): what a live stop's figure's cents are, in words, typed once, here — 'budget' when no row in it went with an amount, 'paid' when every row in it that holds one went with one, 'part' otherwise. Keyed by the three words: this leaf names no type of the reader's, and the build's type pass holds the keys equal to the reader's LiveStopFigureSaid where src/lib/liveStopWords.ts reads them. Read there by the live page's figures, and by a live stop's card's lines (src/lib/tripPostWords.ts liveStopCostRows). */
export const LIVE_FIGURE_SAID_WORDS: Readonly<Record<'budget' | 'paid' | 'part', string>> = { budget: LIVE_BUDGET_LABEL, paid: 'Paid', part: 'Part paid' };
/** BLOG-LIVE-01b (Alex, 2026-12-06): between two parts of one line — typed once, here, beside the words it joins on a card's line. src/lib/tripPostPageWords.ts typed it until then; it reads it from here and re-exports it, so its readers do not move. listWords joins with it. */
export const JOIN = ' · ';
/** Where the row stands when the sheet could not be read — PASTLIVE-01 (2026-12-08): the line alone, no card, every trip being read now ('The newest stops could not be read just now.', under the typed stops, until then). */
export const LIVE_STOPS_UNREAD = 'My trip could not be read just now.';
