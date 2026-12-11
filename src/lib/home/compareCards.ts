/**
 * compareCards — PERSONAL · HOMEBASE NEXT TO PERSONAL · TRAVEL, AT THE TOP OF /home, PURE (COMPARE-01, Alex, 2026-12-11).
 *
 * Two cards, each from ONE read of the Time sheet over its own dates (GET /api/operations/ledger?from=&to= — ledgerReads.ts
 * readLedger, the Time tab's own read). Every figure is the sheet's, summed by the Time tab's own TOTAL rule (ledger.ts
 * ledgerTotals); this file only picks the rows, places and words them.
 *
 * THE ROWS: the sheet's rows whose book is BOOK_WORDS.personal and whose LOCATION is the card's place or Fixed. A row with no
 *   book is no Personal row. A Fixed row is on BOTH cards — a cost paid wherever its owner is (locationClass.ts).
 * THE GROUPS, in order: Fixed, then the card's place. A group's lines are ledgerSummary(rows, 'coa') — one line per category,
 *   in the sheet's order, each line's figures ledgerTotals'. A line with neither figure is not drawn; a group with no line is
 *   not drawn; a card with no line says NOTHING_IN_DATES_WORDS in place of the ledger.
 * A LINE'S NAME (ruled, Alex, 2026-12-11): the chart's name for its account — the CATEGORY cell's words (ledger.ts
 *   accountNameCellWords); an account the chart gives no name prints its account code, so two unnamed accounts never read
 *   alike; the rows with no account are one line and print BLANK. The summary's own key (coaWords — the code, then the name)
 *   keeps the grouping and the order and is never printed.
 * THE FIGURES are ledgerTotals over the card's rows: Budget is the rows' BUDGET summed, Actual their actuals summed, each null
 *   when no row holds one — never 0. A STAY (row.covers not null) counts its whole price on its own row — as the Time tab
 *   counts it with a filter on (ledger.ts totalBudgetOf): the card's rows are a filter of the sheet, and a stay's price is one
 *   figure of one row, not a share of each night. A card whose rows hold a stay says STAY_ON_ITS_ROW_WORDS.
 * THE TAB'S NAME ON SCREEN (ruled, Alex, 2026-12-11): every sentence these cards print names it "your Time tab", as the
 *   intro does — the stay sentence too, and never "the Time tab": in code those three words open the Calendar's registry
 *   why, and calOpen01.test.ts holds that no other file under src/lib types them.
 * THE HEADLINE: the Whole period budget as a month — budget × 365 ÷ (12 × days), half up in whole cents by integer arithmetic
 *   (ledger.ts dailyCostCentsOf's way) — and its unit COMPARE_CARD_UNIT; with no budget, NO_BUDGET_DATES_WORDS and no unit.
 *   The line under it: the budget a day (budget ÷ days, half up), the budget over the period, what is spent so far; with no
 *   actual, NOTHING_SPENT_WORDS in place of the spent part; with no budget, the spent part alone. The days are the read's own
 *   from → to, both ends counted (ledger.ts spanDays).
 * UNLOCATED: the Personal rows whose LOCATION is null are on neither card; each card says how many there are.
 * THE BAR AND THE DOTS are the month cards' (monthCards.ts): MONTH_CARD_INKS at the part's slot modulo five over the lines
 *   with a budget above 0, in drawn order; a part's size is its budget.
 * THE DATES are held in the URL, one pair a card — COMPARE_PARAMS. A card with neither of its params starts on today's month,
 *   its first day to its last (period.ts periodOfDay). Otherwise each of its two params must be a day: one that is missing, or
 *   there and not a day, is named by its own name and the card reads nothing — never filled in from this month. From after To
 *   is said (FROM_AFTER_TO_WORDS) and the card reads nothing. A span past the route's own limit is the route's to refuse, in
 *   its own words.
 * THE MONEY: every figure through functionalMoneyWords, a null figure as BLANK — monthCards.ts's way; this directory is in
 *   the books currency lane (scripts/assert-tool-registry.ts, the books currency law).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every word is a constant here but the
 * book's and the locations' (ledger.ts BOOK_WORDS, locationClass.ts LOCATION_WORDS).
 */
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { periodOfDay } from '@/lib/books/period';
import { isIsoDay } from '@/lib/budget/days';
import type { IsoDay } from '@/lib/budget/report';
import { BOOK_WORDS, accountNameCellWords, coaWords, ledgerSummary, ledgerTotals, spanDays, type LedgerSheetRow } from '@/lib/operations/ledger';
import { LOCATION_WORDS, type LocationClass } from '@/lib/operations/locationClass';
import { BLANK } from '@/lib/table/words';
import { MONTH_CARD_INKS, NOTE_JOIN, type MonthCardAmount, type MonthCardInk, type MonthCardPart, type MonthCardRow, type MonthCardTotal } from '@/lib/home/monthCards';

export type CompareCardsErrorCode = 'bad-span' | 'bad-today' | 'no-row' | 'no-ink';

/** A read whose from → to is no span of days, a today that is no day, a line with no row, or a slot with no ink — refused by name. */
export class CompareCardsError extends Error {
  readonly code: CompareCardsErrorCode;
  constructor(code: CompareCardsErrorCode, message: string) {
    super(`COMPARE CARDS: ${message}`);
    this.name = 'CompareCardsError';
    this.code = code;
  }
}

// ── THE CARDS ───────────────────────────────────────────────────────────────

/** The two cards' places, in their order: Homebase, then Travel. */
export type ComparePlace = Exclude<LocationClass, 'fixed'>;
export const COMPARE_PLACES: readonly ComparePlace[] = ['homebase', 'travel'];
/** The LOCATION whose rows are on both cards. */
export const COMPARE_BOTH: LocationClass = 'fixed';
/** A card's groups, in their order: Fixed, then its place. */
export const compareGroupsOf = (place: ComparePlace): readonly LocationClass[] => [COMPARE_BOTH, place];

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The section's eyebrow: the book both cards read. */
export const COMPARE_EYEBROW = BOOK_WORDS.personal;
/** The section's title: the two places, in the cards' order. */
export const COMPARE_TITLE = `${LOCATION_WORDS.homebase} vs ${LOCATION_WORDS.travel}.`;
export const COMPARE_INTRO = 'Pick the dates for each card. Fixed bills count on both. Budget and Actual come from your Time tab.';
/** Beside the headline: the period's budget, as a month. */
export const COMPARE_CARD_UNIT = 'a month';
/** The headline when the card's rows hold no budget — and no unit beside it. */
export const NO_BUDGET_DATES_WORDS = 'No budget in these dates';
/** In place of the ledger, for a card with no drawn line. */
export const NOTHING_IN_DATES_WORDS = 'Nothing in these dates';
export const WHOLE_PERIOD_WORDS = 'Whole period';
/** Under the totals, on a card whose rows hold a stay — the tab named as the intro names it, "your Time tab". */
export const STAY_ON_ITS_ROW_WORDS = "A stay counts its whole price on its row's date — as your Time tab counts it with a filter on";
/** In place of the spent part, when the card's rows hold no actual. */
export const NOTHING_SPENT_WORDS = 'nothing spent yet';
export const FROM_AFTER_TO_WORDS = 'From is after To';
/** The two date boxes of a card, in their order — and the word between them is the second's. */
export const COMPARE_SIDES = ['from', 'to'] as const;
export type CompareSide = (typeof COMPARE_SIDES)[number];
export const COMPARE_DATES_BETWEEN_WORD: CompareSide = 'to';

/** A card's name: the book, then its place — "Personal · Homebase". */
export const compareCardNameOf = (place: ComparePlace): string => `${BOOK_WORDS.personal}${NOTE_JOIN}${LOCATION_WORDS[place]}`;
/** A date box's name for a screen reader: its card's place, then its side — "Homebase from". */
export const compareBoxNameOf = (place: ComparePlace, side: CompareSide): string => `${LOCATION_WORDS[place]} ${side}`;
/** "1 day" · "31 days". */
export const compareDaysWords = (days: number): string => (days === 1 ? '1 day' : `${days} days`);
/** The Personal rows with no LOCATION, said: they are on neither card. */
export const unlocatedWords = (rows: number): string =>
  rows === 1 ? '1 row in these dates has no LOCATION — it is on neither card' : `${rows} rows in these dates have no LOCATION — they are on neither card`;
/** A URL param that is not a day, named by its own name: "?homeFrom= is not a day (YYYY-MM-DD)". */
export const notADayWords = (param: string): string => `?${param}= is not a day (YYYY-MM-DD)`;
const aDayWords = (cents: number): string => `${functionalMoneyWords(cents)} a day`;
const overThePeriodWords = (cents: number): string => `${functionalMoneyWords(cents)} over the period`;
const spentSoFarWords = (cents: number): string => `spent ${functionalMoneyWords(cents)} so far`;

// ── THE ARITHMETIC ──────────────────────────────────────────────────────────

/** n ÷ d, half up, in whole units by integer arithmetic — ledger.ts dailyCostCentsOf's way: ⌊(2n + d) ÷ 2d⌋. */
const halfUp = (n: number, d: number): number => Math.floor((2 * n + d) / (2 * d));
/** A period's budget as a month: budget × 365 ÷ (12 × days), half up in whole cents. */
export const monthCentsOf = (budgetCents: number, days: number): number => halfUp(budgetCents * 365, 12 * days);
/** A period's budget a day: budget ÷ days, half up in whole cents. */
export const dayCentsOf = (budgetCents: number, days: number): number => halfUp(budgetCents, days);

// ── THE ROWS ────────────────────────────────────────────────────────────────

/** The sheet's Personal rows — a row with no book is none. */
const personalRowsOf = (sheet: readonly LedgerSheetRow[]): LedgerSheetRow[] => sheet.filter((row) => row.book === BOOK_WORDS.personal);
/** A card's rows: the Personal rows whose LOCATION is its place, or Fixed. */
export const compareRowsOf = (sheet: readonly LedgerSheetRow[], place: ComparePlace): LedgerSheetRow[] =>
  personalRowsOf(sheet).filter((row) => row.location === place || row.location === COMPARE_BOTH);
/** The Personal rows with no LOCATION — on neither card. */
export const unlocatedRowsOf = (sheet: readonly LedgerSheetRow[]): LedgerSheetRow[] => personalRowsOf(sheet).filter((row) => row.location === null);

/**
 * A line's name (ruled, Alex, 2026-12-11): the chart's name for its account (the CATEGORY cell's words); an account the chart
 * gives no name prints its account code — never BLANK, so two unnamed accounts never read alike; a row with no account prints BLANK.
 */
export function compareLineNameOf(row: Pick<LedgerSheetRow, 'coa'>): string {
  if (row.coa === null) return BLANK;
  return row.coa.name === null ? row.coa.account : accountNameCellWords(row);
}

// ── THE ANSWER ──────────────────────────────────────────────────────────────

/** What a card reads of one answer of the Time sheet's read (ledgerReads.ts LedgerAnswer is one): the span it answered, and its rows. */
export interface CompareRead {
  readonly from: string;
  readonly to: string;
  readonly sheet: readonly LedgerSheetRow[];
}

export interface CompareCardGroup {
  /** The LOCATION the group's rows hold: Fixed, or the card's place. */
  readonly key: LocationClass;
  readonly name: string;
  readonly rows: readonly MonthCardRow[];
}

export interface CompareCard {
  readonly place: ComparePlace;
  /** The card's name: the book, then its place. */
  readonly label: string;
  /** The read's own span, and its days — both ends counted. */
  readonly from: IsoDay;
  readonly to: IsoDay;
  readonly days: number;
  /** The card's own figures, in cents: ledgerTotals over its rows — null is blank, never 0 — and the budget as a month and a day. */
  readonly budgetCents: number | null;
  readonly actualCents: number | null;
  readonly monthCents: number | null;
  readonly dayCents: number | null;
  /** The headline: the budget as a month, or NO_BUDGET_DATES_WORDS. */
  readonly big: string;
  /** COMPARE_CARD_UNIT beside a budget; null with none. */
  readonly unit: string | null;
  /** The line under the headline. */
  readonly note: string;
  readonly parts: readonly MonthCardPart[];
  readonly groups: readonly CompareCardGroup[];
  /** One row: WHOLE_PERIOD_WORDS — the card's Budget and Actual. */
  readonly totals: readonly MonthCardTotal[];
  /** NOTHING_IN_DATES_WORDS, in place of the ledger, when no line is drawn; null otherwise. */
  readonly nothing: string | null;
  /** STAY_ON_ITS_ROW_WORDS when the card's rows hold a stay; null with none. */
  readonly stay: string | null;
  /** How many Personal rows in these dates have no LOCATION, and the line that says so — null with none. */
  readonly unlocatedRows: number;
  readonly unlocated: string | null;
}

// ── THE WORKINGS ────────────────────────────────────────────────────────────

/** A figure in words: functionalMoneyWords, or BLANK for null — never 0 (monthCards.ts's way). */
const amountOf = (cents: number | null): MonthCardAmount => ({ cents, text: cents === null ? BLANK : functionalMoneyWords(cents) });

/** The line under the headline: the budget a day, the budget over the period, the spent part — with no budget, the spent part alone. */
function noteOf(budgetCents: number | null, actualCents: number | null, days: number): string {
  const spent = actualCents === null ? NOTHING_SPENT_WORDS : spentSoFarWords(actualCents);
  if (budgetCents === null) return spent;
  return [aDayWords(dayCentsOf(budgetCents, days)), overThePeriodWords(budgetCents), spent].join(NOTE_JOIN);
}

/**
 * ONE CARD from one read of the Time sheet: the Personal rows of `place` and the Fixed rows, in two groups of category
 * lines, with ledgerTotals' figures. A read whose from → to is not a span of days is refused by name.
 */
export function compareCardOf(answer: CompareRead, place: ComparePlace): CompareCard {
  if (!isIsoDay(answer.from) || !isIsoDay(answer.to) || answer.to < answer.from) {
    throw new CompareCardsError('bad-span', `the read answered ${JSON.stringify(answer.from)} → ${JSON.stringify(answer.to)} — not a from and a to, in order`);
  }
  const days = spanDays(answer.from, answer.to);
  const rows = compareRowsOf(answer.sheet, place);
  const parts: MonthCardPart[] = [];
  const groups: CompareCardGroup[] = [];
  for (const key of compareGroupsOf(place)) {
    const members = rows.filter((row) => row.location === key);
    const lines: MonthCardRow[] = [];
    for (const line of ledgerSummary(members, 'coa')) {
      const { budgetCents, actualCents } = line.totals;
      if (budgetCents === null && actualCents === null) continue;
      // The line's own row — every row of a line shares its account, so the first names it.
      const named = members.find((row) => coaWords(row) === line.key);
      if (named === undefined) throw new CompareCardsError('no-row', `the line ${JSON.stringify(line.key)} of ${LOCATION_WORDS[key]} holds no row`);
      // A line's code is its group, then the summary's key: one account may hold a line in each group.
      const code = `${key}:${line.key}`;
      let ink: MonthCardInk | null = null;
      if (budgetCents !== null && budgetCents > 0) {
        const slotInk = MONTH_CARD_INKS[parts.length % MONTH_CARD_INKS.length];
        if (slotInk === undefined) throw new CompareCardsError('no-ink', `the slot ${parts.length} holds no ink`);
        ink = slotInk;
        parts.push({ code, cents: budgetCents, ink });
      }
      lines.push({ code, name: compareLineNameOf(named), budget: amountOf(budgetCents), actual: amountOf(actualCents), ink });
    }
    if (lines.length > 0) groups.push({ key, name: LOCATION_WORDS[key], rows: lines });
  }
  const { budgetCents, actualCents } = ledgerTotals(rows);
  const monthCents = budgetCents === null ? null : monthCentsOf(budgetCents, days);
  const unlocatedRows = unlocatedRowsOf(answer.sheet).length;
  return {
    place,
    label: compareCardNameOf(place),
    from: answer.from,
    to: answer.to,
    days,
    budgetCents,
    actualCents,
    monthCents,
    dayCents: budgetCents === null ? null : dayCentsOf(budgetCents, days),
    big: monthCents === null ? NO_BUDGET_DATES_WORDS : functionalMoneyWords(monthCents),
    unit: monthCents === null ? null : COMPARE_CARD_UNIT,
    note: noteOf(budgetCents, actualCents, days),
    parts,
    groups,
    totals: [{ name: WHOLE_PERIOD_WORDS, budget: amountOf(budgetCents), actual: amountOf(actualCents) }],
    nothing: groups.length === 0 ? NOTHING_IN_DATES_WORDS : null,
    stay: rows.some((row) => row.covers !== null) ? STAY_ON_ITS_ROW_WORDS : null,
    unlocatedRows,
    unlocated: unlocatedRows === 0 ? null : unlocatedWords(unlocatedRows),
  };
}

// ── THE DATES ───────────────────────────────────────────────────────────────

/** The URL's four params, by card and side. */
export const COMPARE_PARAMS: Readonly<Record<ComparePlace, Readonly<Record<CompareSide, string>>>> = {
  homebase: { from: 'homeFrom', to: 'homeTo' },
  travel: { from: 'travelFrom', to: 'travelTo' },
};

/** One card's two params as the URL holds them: each its text, or null when it is not there. */
export type ComparePair = Readonly<Record<CompareSide, string | null>>;
export type CompareParams = Readonly<Record<ComparePlace, ComparePair>>;

/** The four params, read from a query — `get` is URLSearchParams' own: a param's text, or null when it is not there. */
export function compareParamsOf(query: { get(name: string): string | null }): CompareParams {
  const pairOf = (place: ComparePlace): ComparePair => ({ from: query.get(COMPARE_PARAMS[place].from), to: query.get(COMPARE_PARAMS[place].to) });
  return { homebase: pairOf('homebase'), travel: pairOf('travel') };
}

/** Today's month, its first day to its last — calendar arithmetic on the string (period.ts periodOfDay); a today that is no day refused by name. */
export function monthSpanOf(today: IsoDay): { readonly from: IsoDay; readonly to: IsoDay } {
  if (!isIsoDay(today)) throw new CompareCardsError('bad-today', `today ${JSON.stringify(today)} is not a day`);
  const month = periodOfDay(today);
  return { from: month.period_month, to: month.period_end };
}

export interface CompareDates {
  readonly place: ComparePlace;
  /** What each date box holds: a day — or nothing ('') when its param is not one, which the card says by name. */
  readonly from: string;
  readonly to: string;
  /** The span the card reads; null when it reads nothing. */
  readonly read: { readonly from: IsoDay; readonly to: IsoDay } | null;
  /** "31 days", after the boxes; null when the card reads nothing. */
  readonly daysWords: string | null;
  /** Why the card reads nothing, each in its own words; empty when it reads. */
  readonly refusals: readonly string[];
}

/**
 * ONE CARD'S DATES from its two params. Neither there: today's month. Otherwise both must be days — one that is missing, or
 * there and not a day, is named by its own name and nothing is read; no date is filled in. From after To: said, and nothing read.
 */
export function compareDatesOf(pair: ComparePair, place: ComparePlace, today: IsoDay): CompareDates {
  if (pair.from === null && pair.to === null) {
    const month = monthSpanOf(today);
    return { place, from: month.from, to: month.to, read: month, daysWords: compareDaysWords(spanDays(month.from, month.to)), refusals: [] };
  }
  const from = pair.from !== null && isIsoDay(pair.from) ? pair.from : null;
  const to = pair.to !== null && isIsoDay(pair.to) ? pair.to : null;
  if (from === null || to === null) {
    const refusals = COMPARE_SIDES.filter((side) => (side === 'from' ? from : to) === null).map((side) => notADayWords(COMPARE_PARAMS[place][side]));
    return { place, from: from === null ? '' : from, to: to === null ? '' : to, read: null, daysWords: null, refusals };
  }
  if (from > to) return { place, from, to, read: null, daysWords: null, refusals: [FROM_AFTER_TO_WORDS] };
  return { place, from, to, read: { from, to }, daysWords: compareDaysWords(spanDays(from, to)), refusals: [] };
}

/** Both cards' dates — each from its own pair alone, so one card's dates never move the other's read. */
export function compareDatesByPlace(params: CompareParams, today: IsoDay): Readonly<Record<ComparePlace, CompareDates>> {
  return { homebase: compareDatesOf(params.homebase, 'homebase', today), travel: compareDatesOf(params.travel, 'travel', today) };
}

/**
 * ONE BOX CHANGED: its card's pair with that side replaced by what the box holds. A card on neither param holds today's
 * month — the dates its boxes show — so both are written; a card with a param keeps its other side as it is, missing or
 * not a day included.
 */
export function compareParamsWith(params: CompareParams, place: ComparePlace, side: CompareSide, value: string, today: IsoDay): CompareParams {
  const pair = params[place];
  const held: ComparePair = pair.from === null && pair.to === null ? monthSpanOf(today) : pair;
  return { ...params, [place]: { ...held, [side]: value } };
}

/** A query with the four params written into it: every other param kept as it is; a side that holds null is not in it. */
export function compareSearchOf(search: string, params: CompareParams): string {
  const query = new URLSearchParams(search);
  for (const place of COMPARE_PLACES) {
    for (const side of COMPARE_SIDES) {
      const value = params[place][side];
      if (value === null) query.delete(COMPARE_PARAMS[place][side]);
      else query.set(COMPARE_PARAMS[place][side], value);
    }
  }
  return query.toString();
}
