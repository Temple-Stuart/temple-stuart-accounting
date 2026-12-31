/**
 * COMPARE-01 (2026-12-11): PERSONAL · HOMEBASE NEXT TO PERSONAL · TRAVEL AT THE TOP OF /home — each card over its own dates,
 * the Fixed rows on both; and the family reads moved from the rail to the menu behind the top bar. The leaf
 * (src/lib/home/compareCards.ts) picks the Time sheet's own rows, places and words them: every figure is ledgerTotals', every
 * line ledgerSummary's. The host (src/components/home/HomeCompareCards.tsx) keeps each card's dates in the URL and reads each
 * card through the Time tab's own reader; AnswersClient mounts it above the month cards, which draw the Business card alone.
 *   C1 THE ROWS · C2 GROUPS AND LINES · C3 STAYS · C4 FIGURES · C5 DATES · C6 DRAWN · C7 THE HOME, THE RAIL, THE MENU.
 * Made-up everything: the rows, their accounts, names, amounts and days (2031 and 2032) — no row, figure or day of anyone's.
 * INCOME-01 (2026-12-18): each card takes the books' income too and its totals are Total cost, then Net so far; the Income read left the registry and
 * the menu, its page a redirect to /home. Every pin that moved is re-pointed in place below, each with its dated note; the income side itself is held
 * by income01.test.ts.
 * DATES-01 (2026-12-20): both cards read the one Dates bar at the top of Home — the date rule moved to src/lib/home/homeDates.ts, one pair for the
 * page (?from= and ?to=), the four params read nothing, and no card draws a date box. C5, C6 and C7 are re-pointed in place, each with its dated note;
 * the bar itself is held by dates01.test.ts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, functionBody } from '../sourceText';
import {
  BOOKINGS_FILTERED_WORDS, BOOK_WORDS, LEDGER_LOADING_WORDS, ONE_TIME_WORDS, PLANNED_WORD, coaWords, ledgerSummary, ledgerTotals, totalBudgetOf,
  type LedgerCoa, type LedgerPlanRow, type LedgerRow, type LedgerSheetRow,
} from '../operations/ledger';
import { LOCATION_WORDS } from '../operations/locationClass';
import { BLANK } from '../table/words';
import { LIVE_COST_HEADS } from '../wasHereWords';
import { MONTH_CARD_INKS, type MonthCards } from '../home/monthCards';
import {
  COMPARE_BOTH, COMPARE_CARD_UNIT, COMPARE_EYEBROW, COMPARE_INTRO, COMPARE_PLACES, COMPARE_TITLE, // DATES-01 (2026-12-20): COMPARE_DATES_BETWEEN_WORD, COMPARE_PARAMS and COMPARE_SIDES left the leaf — the one Dates bar's words are homeDates.ts's
  CompareCardsError, NET_SO_FAR_WORDS, NO_BUDGET_DATES_WORDS, NO_INCOME_WORDS, NOTHING_IN_DATES_WORDS, NOTHING_SPENT_WORDS, STAY_ON_ITS_ROW_WORDS, TOTAL_COST_WORDS, // INCOME-01 (2026-12-18): WHOLE_PERIOD_WORDS left the leaf — the totals are TOTAL_COST_WORDS then NET_SO_FAR_WORDS, and NO_INCOME_WORDS stands under them
  compareCardNameOf, compareCardOf, compareGroupsOf, compareLineNameOf,
  compareRowsOf, dayCentsOf, monthCentsOf, unlocatedRowsOf, unlocatedWords,
  type CompareCard, type CompareIncome, type ComparePlace, type CompareRead,
} from '../home/compareCards';
// DATES-01 (2026-12-20): the date rule and its words moved to the one Dates bar's leaf — compareDatesOf is homeDatesOf there, over one pair for the page, and
// FROM_AFTER_TO_WORDS, monthSpanOf, notADayWords and the days words (compareDaysWords, homeDaysWords now) went with it; compareBoxNameOf, compareDatesByPlace,
// compareParamsOf, compareParamsWith and compareSearchOf left with the per-card boxes and pairs.
import { FROM_AFTER_TO_WORDS, HOME_DATE_PARAMS, HOME_DATE_SIDES, HomeDatesError, homeDatePairOf, homeDatesOf, homeDaysWords, homePairWith, homeSearchOf, monthSpanOf, notADayWords, type HomeDatePair } from '../home/homeDates';
import { ANSWERS_HOME, ANSWER_READS } from '../answers'; // WORTH-01 (2026-12-20): NET_WORTH_READ left the import with the read
import { navFamilies, navRows } from '../nav';
import { TOOL_GATE } from '../offer';
import { OWNER_UTILITIES } from '../shellMenu';
import { FAMILIES, FAMILY_READS } from '../toolRegistry';
import { CompareCardsView, compareStateOf, type CompareCardView } from '@/components/home/HomeCompareCards';
import { MonthCardBody, MonthCardsView } from '@/components/home/HomeMonthCards';
import { AllToolsList } from '@/components/shell/AllTools'; // FRAME-01 (2026-12-29): the list in the panel the side menu opens — the rail drew it until then
import Rail from '@/components/shell/Rail';
import { RailStateProvider } from '@/components/shell/RailState';
import UtilitiesMenu from '@/components/ui/UtilitiesMenu';

const LEAF = 'src/lib/home/compareCards.ts';
const DATES_LEAF = 'src/lib/home/homeDates.ts'; // DATES-01 (2026-12-20): the one rule for the page's dates, moved here from LEAF
const HOST = 'src/components/home/HomeCompareCards.tsx';
const MONTH_HOST = 'src/components/home/HomeMonthCards.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const RAIL = 'src/components/shell/Rail.tsx';
const MENU = 'src/components/ui/UtilitiesMenu.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

// ── Made-up rows of a made-up sheet ──────────────────────────────────────────

const WAX: LedgerCoa = { account: 'P-9411', name: 'Whistle wax' };
const PAINT: LedgerCoa = { account: 'P-9421', name: 'Anchor paint' };
const KITE: LedgerCoa = { account: 'P-9431', name: 'Kite string' };
const TOKENS: LedgerCoa = { account: 'P-9441', name: 'Ferry tokens' };
const CABIN: LedgerCoa = { account: 'P-9451', name: 'Hill cabin' };
const HUT: LedgerCoa = { account: 'P-9455', name: 'Shore hut' };
const JAR: LedgerCoa = { account: 'P-9460', name: 'Empty jar' };
/** Two accounts the chart gives no name. */
const UNNAMED_A: LedgerCoa = { account: 'P-9710', name: null };
const UNNAMED_B: LedgerCoa = { account: 'P-9720', name: null };
const STALL: LedgerCoa = { account: 'B-9511', name: 'Stall rent' };
const DESK: LedgerCoa = { account: 'T-9610', name: 'Desk fees' };

const AT = '2031-03-05T09:00:00.000Z';
/** A plan line of the sheet with no record: a Personal Homebase row on 2031-03-05 with no figure, unless said otherwise. */
const plan = (name: string, over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2031-03-05', time: '09:00', place: null, book: BOOK_WORDS.personal, location: 'homebase', segments: null, coa: KITE,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // HOST-03 (2026-12-18): and its hosted event — none here
  cents: null, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2031-03-05', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD, ...over,
});
/** A recorded row of the sheet: a Personal Homebase record on 2031-03-05 with no figure, unless said otherwise. */
const record = (name: string, over: Partial<LedgerRow> = {}): LedgerRow => ({
  id: `record-${name}`, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2031-03-05', time: '09:00', place: null, book: BOOK_WORDS.personal, location: 'homebase', segments: null, coa: KITE,
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, notes: null, what: null, // HOST-03 (2026-12-18): and its hosted event — none here
  cents: null, budgetState: 'matched', outcome: 'done', actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2031-03-05', recurring: ONE_TIME_WORDS, frequency: null, covers: null, ...over,
});

/** March 2031 — 31 days. */
const MARCH = { from: '2031-03-01', to: '2031-03-31' } as const;
const readOf = (sheet: readonly LedgerSheetRow[], span: { readonly from: string; readonly to: string } = MARCH): CompareRead => ({ from: span.from, to: span.to, sheet });
// INCOME-01 (2026-12-18): compareCardOf and compareStateOf take the income read too — required, no default. These tests hold the COST side, so each hands in an
// income answer over the read's own span that holds NO line: `cardOf(read, place)` stands at every call that was compareCardOf(read, place) until then (25 of
// them), and every compareStateOf (12 of them) takes a third argument — an income read of `noIncomeOf(span)` in 8, null (no answer yet) in 4. With no income line a card says NO_INCOME_WORDS under its totals
// and its Net so far is — on both sides (NET_BLANK). The income side itself — the lines, the net, the failed reads — is held by income01.test.ts.
const noIncomeOf = (span: { readonly from: string; readonly to: string } = MARCH): CompareIncome => ({ from: span.from, to: span.to, lines: [], total_cents: 0, unclassified: [] });
const cardOf = (read: CompareRead, place: ComparePlace): CompareCard => compareCardOf(read, place, noIncomeOf(read));
const NET_BLANK = { name: 'Net so far', budget: { cents: null, text: BLANK }, actual: { cents: null, text: BLANK } };
const namesOf = (rows: readonly LedgerSheetRow[]): string[] => rows.map((row) => row.description);
type Line = readonly [group: string, name: string, budgetCents: number | null, actualCents: number | null];
const linesOf = (card: CompareCard): Line[] => card.groups.flatMap((g) => g.rows.map((r): Line => [g.name, r.name, r.budget.cents, r.actual.cents]));
const refuses = (run: () => unknown, codeWord: string, what: string): void => {
  assert.throws(run, (e: unknown) => e instanceof CompareCardsError && e.code === codeWord && e.message.startsWith('COMPARE CARDS: '), what);
};

/** The sheet C2 and C6 read: Fixed rows on five accounts (one with no figure, two the chart gives no name), Homebase rows on two accounts and on none. */
const LINES: readonly LedgerSheetRow[] = [
  plan('f-paint', { location: 'fixed', coa: PAINT, cents: 2500 }),
  plan('f-wax-a', { location: 'fixed', coa: WAX, cents: 1000 }),
  record('f-wax-b', { location: 'fixed', coa: WAX, cents: 1200, actualCents: 700, varianceCents: -500 }),
  plan('f-unnamed-b', { location: 'fixed', coa: UNNAMED_B, cents: 300 }),
  record('f-unnamed-a', { location: 'fixed', coa: UNNAMED_A, actualCents: 450 }),
  plan('f-empty', { location: 'fixed', coa: JAR }),
  plan('h-wax', { coa: WAX, cents: 600 }),
  record('h-none-a', { coa: null, budgetState: 'none', actualCents: 120 }),
  record('h-none-b', { coa: null, budgetState: 'none', actualCents: 80 }),
  plan('h-kite', { coa: KITE, cents: 0 }),
];
/** A stay: seven nights from 2031-03-28, four of them in March and three in April. */
const CABIN_STAY = plan('hill-cabin', { location: 'travel', coa: CABIN, cents: 70000, day: '2031-03-28', endDay: '2031-04-04', covers: { from: '2031-03-28', to: '2031-04-04' } });

// ── C1 · THE ROWS ────────────────────────────────────────────────────────────

test('C1 THE ROWS: Personal only; a card takes its place’s rows and the Fixed rows; a Fixed row is on both cards; a Business row, a Trading row and a row with no book are on neither; a Personal row with no LOCATION is on neither and is counted in the unlocated line — 1 and many', () => {
  assert.deepEqual([...COMPARE_PLACES], ['homebase', 'travel'], 'Homebase, then Travel');
  assert.equal(COMPARE_BOTH, 'fixed');
  assert.deepEqual([compareGroupsOf('homebase'), compareGroupsOf('travel')], [['fixed', 'homebase'], ['fixed', 'travel']]);
  const sheet: LedgerSheetRow[] = [
    plan('home-kite', { coa: KITE, cents: 4000 }),
    plan('road-tokens', { location: 'travel', coa: TOKENS, cents: 9000 }),
    plan('both-wax', { location: 'fixed', coa: WAX, cents: 12000 }),
    plan('stall-home', { book: BOOK_WORDS.sole_prop, coa: STALL, cents: 70000 }),
    plan('stall-fixed', { book: BOOK_WORDS.sole_prop, location: 'fixed', coa: STALL, cents: 30000 }),
    plan('desk-road', { book: BOOK_WORDS.trading, location: 'travel', coa: DESK, cents: 5000 }),
    // A record joined to no plan line holds no book — and no LOCATION.
    record('no-line', { book: null, location: null, coa: null, budgetState: 'none', actualCents: 555 }),
    // A row with no book that held a LOCATION all the same would still be no Personal row: the rule reads the book.
    record('no-line-home', { book: null, coa: null, budgetState: 'none', actualCents: 777 }),
    record('no-line-fixed', { book: null, location: 'fixed', coa: null, budgetState: 'none', actualCents: 999 }),
  ];
  assert.deepEqual(namesOf(compareRowsOf(sheet, 'homebase')), ['home-kite', 'both-wax'], 'Homebase: its own row and the Fixed row');
  assert.deepEqual(namesOf(compareRowsOf(sheet, 'travel')), ['road-tokens', 'both-wax'], 'Travel: its own row and the same Fixed row');
  const home = cardOf(readOf(sheet), 'homebase');
  const road = cardOf(readOf(sheet), 'travel');
  assert.deepEqual(linesOf(home), [['Fixed', 'Whistle wax', 12000, null], ['Homebase', 'Kite string', 4000, null]]);
  assert.deepEqual(linesOf(road), [['Fixed', 'Whistle wax', 12000, null], ['Travel', 'Ferry tokens', 9000, null]]);
  assert.deepEqual([home.budgetCents, road.budgetCents], [16000, 21000], 'the Fixed 12000 counts on both; the Business 70000 and 30000 and the Trading 5000 on neither');
  for (const card of [home, road]) {
    const drawn = card.groups.flatMap((g) => g.rows.map((r) => r.name));
    for (const other of ['Stall rent', 'Desk fees', BLANK]) assert.ok(!drawn.includes(other), `${card.label} draws no ${other} line`);
    assert.equal(card.actualCents, null, 'the actuals of the rows with no book (555, 777, 999) are on neither card');
    assert.deepEqual([card.unlocatedRows, card.unlocated], [0, null], 'a row with no book and no LOCATION is not an unlocated Personal row');
  }
  assert.deepEqual([home.place, home.label, road.place, road.label], ['homebase', 'Personal · Homebase', 'travel', 'Personal · Travel']);
  assert.deepEqual([compareCardNameOf('homebase'), compareCardNameOf('travel')], [`${BOOK_WORDS.personal} · ${LOCATION_WORDS.homebase}`, `${BOOK_WORDS.personal} · ${LOCATION_WORDS.travel}`]);

  // ONE Personal row with no LOCATION: on neither card, its figure in neither total, and both cards say so.
  const one: LedgerSheetRow[] = [...sheet, plan('nowhere', { location: null, coa: KITE, cents: 800 })];
  assert.deepEqual(namesOf(unlocatedRowsOf(one)), ['nowhere']);
  for (const place of COMPARE_PLACES) {
    const card = cardOf(readOf(one), place);
    assert.ok(!namesOf(compareRowsOf(one, place)).includes('nowhere'), `the unlocated row is not a row of ${place}`);
    assert.equal(card.budgetCents, place === 'homebase' ? 16000 : 21000, 'its 800 is in neither total');
    assert.deepEqual([card.unlocatedRows, card.unlocated], [1, '1 row in these dates has no Location Context — it is on neither card']); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  }
  // MANY: three, a recorded one among them — and a Business row with no LOCATION is not counted.
  const many: LedgerSheetRow[] = [...one, plan('nowhere-2', { location: null, coa: TOKENS, cents: 100 }), record('nowhere-3', { location: null, coa: WAX, actualCents: 250 }), plan('stall-nowhere', { book: BOOK_WORDS.sole_prop, location: null, coa: STALL, cents: 60 })];
  assert.deepEqual(namesOf(unlocatedRowsOf(many)), ['nowhere', 'nowhere-2', 'nowhere-3']);
  for (const place of COMPARE_PLACES) {
    const card = cardOf(readOf(many), place);
    assert.deepEqual([card.unlocatedRows, card.unlocated], [3, '3 rows in these dates have no Location Context — they are on neither card']); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
    assert.deepEqual([card.budgetCents, card.actualCents], [place === 'homebase' ? 16000 : 21000, null], 'their 900 and their 250 are on neither card');
  }
  assert.deepEqual([unlocatedWords(1), unlocatedWords(2), unlocatedWords(40)], ['1 row in these dates has no Location Context — it is on neither card', '2 rows in these dates have no Location Context — they are on neither card', '40 rows in these dates have no Location Context — they are on neither card']); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
});

// ── C2 · GROUPS AND LINES ────────────────────────────────────────────────────

test('C2 GROUPS AND LINES: Fixed first, then the place; a group’s lines are ledgerSummary(…, coa)’s, in its order — the chart’s; a line prints its account’s name, an account with no name its code (two of them, two codes), the rows with no account one line under —; never the summary’s own "code · name"; a line with neither figure is not drawn; an empty group is not drawn; with no line the card says so', () => {
  assert.equal(BLANK, '—');
  const home = cardOf(readOf(LINES), 'homebase');
  assert.deepEqual(home.groups.map((g) => [g.key, g.name]), [['fixed', 'Fixed'], ['homebase', 'Homebase']], 'Fixed, then the place');
  // The lines, hand-placed: by the summary's key — the account's code first — so Whistle wax (9410) stands before Anchor paint (9420),
  // not after it as the names alone would have it; the account with no figure (Empty jar) is not drawn.
  assert.deepEqual(linesOf(home), [
    ['Fixed', 'Whistle wax', 2200, 700],
    ['Fixed', 'Anchor paint', 2500, null],
    ['Fixed', 'P-9710', null, 450],
    ['Fixed', 'P-9720', 300, null],
    ['Homebase', BLANK, null, 200],
    ['Homebase', 'Whistle wax', 600, null],
    ['Homebase', 'Kite string', 0, null],
  ]);
  assert.ok(namesOf(compareRowsOf(LINES, 'homebase')).includes('f-empty') && !linesOf(home).some(([, name]) => name === 'Empty jar'), 'a line with neither figure is a row of the card and is not drawn');
  // And they are the sheet's own COA grouping of each group's rows, line for line: the key, the order and both figures.
  for (const place of COMPARE_PLACES) {
    const card = cardOf(readOf(LINES), place);
    for (const key of compareGroupsOf(place)) {
      const members = compareRowsOf(LINES, place).filter((row) => row.location === key);
      const summary = ledgerSummary(members, 'coa').filter((line) => line.totals.budgetCents !== null || line.totals.actualCents !== null);
      const group = card.groups.find((g) => g.key === key);
      assert.deepEqual(group === undefined ? [] : group.rows.map((r) => [r.code, r.budget.cents, r.actual.cents]), summary.map((line) => [`${key}:${line.key}`, line.totals.budgetCents, line.totals.actualCents]), `${place} · ${key}`);
    }
    const codes = card.groups.flatMap((g) => g.rows.map((r) => r.code));
    assert.equal(new Set(codes).size, codes.length, 'every line has a code of its own — one account may hold a line in each group');
  }
  // A LINE'S NAME (ruled 2026-12-11): the chart's name; an account with no name, its code; no account, —.
  assert.deepEqual([compareLineNameOf({ coa: WAX }), compareLineNameOf({ coa: UNNAMED_A }), compareLineNameOf({ coa: UNNAMED_B }), compareLineNameOf({ coa: null })], ['Whistle wax', 'P-9710', 'P-9720', BLANK]);
  assert.notEqual(compareLineNameOf({ coa: UNNAMED_A }), compareLineNameOf({ coa: UNNAMED_B }), 'two accounts with no name never read alike');
  assert.equal(coaWords(plan('keyed', { coa: WAX })), 'P-9411 · Whistle wax', 'the summary’s key is the code, then the name');
  for (const [, name] of linesOf(home)) assert.ok(!name.includes(' · '), `the line ${name} does not print the summary’s key`);
  // The words of a figure: the books lane's one formatter; a blank is —, and a real 0 is $0.00.
  const worded = home.groups.flatMap((g) => g.rows.map((r) => [r.name, r.budget.text, r.actual.text]));
  assert.deepEqual(worded, [['Whistle wax', '$22.00', '$7.00'], ['Anchor paint', '$25.00', BLANK], ['P-9710', BLANK, '$4.50'], ['P-9720', '$3.00', BLANK], [BLANK, BLANK, '$2.00'], ['Whistle wax', '$6.00', BLANK], ['Kite string', '$0.00', BLANK]]);

  // THE BAR AND THE DOTS: a part for each line with a budget above 0, in drawn order, its ink by its slot; a dot in its part's ink.
  assert.deepEqual(home.parts, [
    { code: 'fixed:P-9411 · Whistle wax', cents: 2200, ink: 'flight' },
    { code: 'fixed:P-9421 · Anchor paint', cents: 2500, ink: 'stay' },
    { code: 'fixed:P-9720', cents: 300, ink: 'entertainment' },
    { code: 'homebase:P-9411 · Whistle wax', cents: 600, ink: 'meals' },
  ]);
  assert.deepEqual(home.groups.flatMap((g) => g.rows.map((r) => r.ink)), ['flight', 'stay', null, 'entertainment', null, 'meals', null], 'no dot on a line with no budget, or a budget of 0');
  const six = cardOf(readOf(['P-9811', 'P-9812', 'P-9813', 'P-9814', 'P-9815', 'P-9816'].map((account, i) => plan(`part-${i}`, { location: 'fixed', coa: { account, name: null }, cents: 100 * (i + 1) }))), 'travel');
  assert.deepEqual(six.parts.map((p) => p.ink), [...MONTH_CARD_INKS, MONTH_CARD_INKS[0]], 'the sixth part takes the first ink again — the month cards’ five, by slot modulo five');
  assert.deepEqual(six.parts.map((p) => p.cents), [100, 200, 300, 400, 500, 600], 'a part’s size is its budget');

  // AN EMPTY GROUP IS NOT DRAWN: the Travel card of this sheet holds Fixed rows alone; a sheet of Homebase rows alone draws no Fixed group.
  const road = cardOf(readOf(LINES), 'travel');
  assert.deepEqual(road.groups.map((g) => g.name), ['Fixed']);
  assert.deepEqual([road.budgetCents, road.actualCents], [5000, 1150]);
  assert.deepEqual(cardOf(readOf([plan('alone', { cents: 100 })]), 'homebase').groups.map((g) => g.name), ['Homebase']);
  // A group whose rows hold no figure is not drawn either.
  assert.deepEqual(cardOf(readOf([plan('no-figure'), plan('fixed-one', { location: 'fixed', coa: WAX, cents: 100 })]), 'homebase').groups.map((g) => g.name), ['Fixed']);
  // NO LINE AT ALL: no row, or rows with no figure — the card says so in place of the ledger.
  assert.equal(NOTHING_IN_DATES_WORDS, 'Nothing in these dates');
  for (const sheet of [[], [plan('no-figure'), plan('other-card', { location: 'travel', cents: 900 })]]) {
    const card = cardOf(readOf(sheet), 'homebase');
    assert.deepEqual([card.nothing, card.groups, card.parts], [NOTHING_IN_DATES_WORDS, [], []]);
  }
  assert.equal(home.nothing, null, 'a card with a line says nothing in its place');
});

// ── C3 · STAYS ───────────────────────────────────────────────────────────────

test('C3 STAYS: a stay counts its whole BUDGET and its whole ACTUAL on its own row — never a share by its nights in the dates — equal to ledgerTotals over the card’s rows, and to the Time tab’s TOTAL with a filter on; a card whose rows hold a stay says so in STAY_ON_ITS_ROW_WORDS, and a card with none says nothing', () => {
  const hut = record('shore-hut', { location: 'travel', coa: HUT, cents: 30000, actualCents: 28000, varianceCents: -2000, day: '2031-03-02', endDay: '2031-03-05', covers: { from: '2031-03-02', to: '2031-03-05' } });
  const sheet: LedgerSheetRow[] = [CABIN_STAY, hut, plan('road-tokens', { location: 'travel', coa: TOKENS, cents: 9000 }), plan('home-kite', { coa: KITE, cents: 4000 })];
  const road = cardOf(readOf(sheet), 'travel');
  const home = cardOf(readOf(sheet), 'homebase');
  // The cabin's seven nights hold four of March: a share by nights would count 40000 of its 70000, and the card 79000.
  assert.deepEqual([road.budgetCents, road.actualCents], [109000, 28000], 'the whole 70000 and the whole 30000, with the 9000; the hut’s whole 28000');
  assert.deepEqual(linesOf(road), [['Travel', 'Ferry tokens', 9000, null], ['Travel', 'Hill cabin', 70000, null], ['Travel', 'Shore hut', 30000, 28000]], 'each stay’s whole price on its own line');
  const totals = ledgerTotals(compareRowsOf(sheet, 'travel'));
  assert.deepEqual([road.budgetCents, road.actualCents], [totals.budgetCents, totals.actualCents], 'ledgerTotals over the card’s rows');
  assert.deepEqual(totalBudgetOf(compareRowsOf(sheet, 'travel'), [], true, MARCH), { cents: road.budgetCents, line: BOOKINGS_FILTERED_WORDS }, 'the Time tab’s TOTAL BUDGET over the same rows with a filter on: the same figure');
  assert.deepEqual(road.totals, [{ name: 'Total cost', budget: { cents: 109000, text: '$1,090.00' }, actual: { cents: 28000, text: '$280.00' } }, NET_BLANK]); // INCOME-01 (2026-12-18): two rows — 'Total cost' (the one row read 'Whole period' until then), then Net so far, blank with no income line
  // The line is said with a stay, and not without.
  assert.equal(STAY_ON_ITS_ROW_WORDS, "A stay counts its whole price on its row's date — as your Time tab counts it with a filter on");
  // The tab's name on screen (ruled, Alex, 2026-12-11): "your Time tab", as the intro says it — in every sentence the leaf and the host print.
  assert.deepEqual([COMPARE_INTRO, STAY_ON_ITS_ROW_WORDS].map((words) => [count(words, 'Time tab'), count(words, 'your Time tab')]), [[1, 1], [1, 1]], 'the intro and the stay sentence each name the tab once, as yours');
  for (const file of [LEAF, HOST]) assert.equal(count(code(file), 'Time tab'), count(code(file), 'your Time tab'), `${file}: every sentence it prints names the tab "your Time tab"`);
  assert.equal(road.stay, STAY_ON_ITS_ROW_WORDS);
  assert.equal(home.stay, null, 'the Homebase card holds no stay — the Travel card’s is not its');
  // A Fixed stay is on both cards, so both say it; a Business stay, or a Personal one with no LOCATION, is on neither.
  const fixedStay = plan('both-hut', { location: 'fixed', coa: HUT, cents: 500, covers: { from: '2031-03-10', to: '2031-03-12' } });
  assert.deepEqual(COMPARE_PLACES.map((place) => cardOf(readOf([fixedStay]), place).stay), [STAY_ON_ITS_ROW_WORDS, STAY_ON_ITS_ROW_WORDS]);
  const elsewhere: LedgerSheetRow[] = [plan('stall-stay', { book: BOOK_WORDS.sole_prop, location: 'travel', coa: STALL, cents: 500, covers: { from: '2031-03-10', to: '2031-03-12' } }), plan('nowhere-stay', { location: null, coa: HUT, cents: 500, covers: { from: '2031-03-10', to: '2031-03-12' } })];
  assert.deepEqual(COMPARE_PLACES.map((place) => cardOf(readOf(elsewhere), place).stay), [null, null]);
});

// ── C4 · FIGURES ─────────────────────────────────────────────────────────────

test('C4 FIGURES: the headline is the period’s budget as a month — budget × 365 ÷ (12 × days), half up — with its unit; the line under it — a day, over the period, spent so far; with no actual, nothing spent yet; with no budget, the words and the spent part alone; Total cost, then Net so far (INCOME-01, 2026-12-18 — one row, Whole period, until then); the days are the read’s own from → to, both ends counted; a blank is never 0 and a 0 is never blank', () => {
  // The rule, by hand: 310000 over 31 days is 113150000 ÷ 372 = 304166.67 → 304167; a 365-day period's budget is twelve months of it.
  assert.deepEqual([monthCentsOf(310000, 31), monthCentsOf(1200000, 365), monthCentsOf(300000, 30)], [304167, 100000, 304167], 'a month is 365 ÷ 12 days — thirty days of 300000 are not a month of 300000');
  assert.deepEqual([monthCentsOf(5, 365), monthCentsOf(6, 365), monthCentsOf(7, 365), monthCentsOf(18, 365)], [0, 1, 1, 2], 'half up: 0.4167 → 0, 0.5 → 1, 0.5833 → 1, 1.5 → 2');
  assert.deepEqual([dayCentsOf(310000, 31), dayCentsOf(100, 3), dayCentsOf(200, 3), dayCentsOf(1, 2), dayCentsOf(3, 2)], [10000, 33, 67, 1, 2], 'the budget a day, half up');
  assert.deepEqual([COMPARE_CARD_UNIT, NO_BUDGET_DATES_WORDS, NOTHING_SPENT_WORDS, TOTAL_COST_WORDS, NET_SO_FAR_WORDS, NO_INCOME_WORDS], ['a month', 'No budget in these dates', 'nothing spent yet', 'Total cost', 'Net so far', 'No income in your books for these dates']); // INCOME-01 (2026-12-18): WHOLE_PERIOD_WORDS and its 'Whole period' left — the totals' two names, and the line for a card with no income

  const both: LedgerSheetRow[] = [plan('planned', { coa: KITE, cents: 310000 }), record('spent', { coa: TOKENS, actualCents: 123456 })];
  const card = cardOf(readOf(both), 'homebase');
  assert.deepEqual([card.from, card.to, card.days], ['2031-03-01', '2031-03-31', 31]);
  assert.deepEqual([card.budgetCents, card.actualCents, card.monthCents, card.dayCents], [310000, 123456, 304167, 10000]);
  assert.deepEqual([card.big, card.unit, card.note], ['$3,041.67', 'a month', '$100.00 a day · $3,100.00 over the period · spent $1,234.56 so far']);
  assert.deepEqual(card.totals, [{ name: 'Total cost', budget: { cents: 310000, text: '$3,100.00' }, actual: { cents: 123456, text: '$1,234.56' } }, NET_BLANK]); // INCOME-01 (2026-12-18): two rows — 'Total cost' (the one row read 'Whole period' until then), then Net so far, blank with no income line
  // THE DAYS are the read's own span: the same rows over 365 days, and over one day.
  const year = cardOf(readOf(both, { from: '2031-02-10', to: '2032-02-09' }), 'homebase');
  assert.deepEqual([year.days, year.big, year.note], [365, '$258.33', '$8.49 a day · $3,100.00 over the period · spent $1,234.56 so far']);
  const day = cardOf(readOf(both, { from: '2031-03-05', to: '2031-03-05' }), 'homebase');
  assert.deepEqual([day.days, day.big, day.note], [1, '$94,291.67', '$3,100.00 a day · $3,100.00 over the period · spent $1,234.56 so far']);
  const leap = cardOf(readOf(both, { from: '2032-02-01', to: '2032-02-29' }), 'homebase');
  assert.deepEqual([leap.days, leap.monthCents], [29, monthCentsOf(310000, 29)]);
  assert.equal(monthCentsOf(310000, 29), 325144, '113150000 ÷ 348 = 325143.68 → 325144');

  // NO ACTUAL: the spent part gives way to its words.
  const planned = cardOf(readOf([both[0]]), 'homebase');
  assert.deepEqual([planned.actualCents, planned.note], [null, '$100.00 a day · $3,100.00 over the period · nothing spent yet']);
  assert.deepEqual(planned.totals, [{ name: 'Total cost', budget: { cents: 310000, text: '$3,100.00' }, actual: { cents: null, text: BLANK } }, NET_BLANK], 'no actual is —, never $0.00'); // INCOME-01 (2026-12-18): two rows — 'Total cost' (the one row read 'Whole period' until then), then Net so far, blank with no income line
  // NO BUDGET: the words for a headline, no unit, and the spent part alone.
  const spent = cardOf(readOf([record('spent', { coa: TOKENS, actualCents: 1200 })]), 'homebase');
  assert.deepEqual([spent.budgetCents, spent.monthCents, spent.dayCents], [null, null, null], 'no budget is null — never 0');
  assert.deepEqual([spent.big, spent.unit, spent.note], ['No budget in these dates', null, 'spent $12.00 so far']);
  assert.deepEqual(spent.totals, [{ name: 'Total cost', budget: { cents: null, text: BLANK }, actual: { cents: 1200, text: '$12.00' } }, NET_BLANK]); // INCOME-01 (2026-12-18): two rows — 'Total cost' (the one row read 'Whole period' until then), then Net so far, blank with no income line
  // NEITHER.
  const none = cardOf(readOf([]), 'homebase');
  assert.deepEqual([none.budgetCents, none.actualCents, none.big, none.unit, none.note], [null, null, 'No budget in these dates', null, 'nothing spent yet']);
  assert.deepEqual(none.totals, [{ name: 'Total cost', budget: { cents: null, text: BLANK }, actual: { cents: null, text: BLANK } }, NET_BLANK]); // INCOME-01 (2026-12-18): two rows — 'Total cost' (the one row read 'Whole period' until then), then Net so far, blank with no income line
  // A REAL 0 IS A FIGURE: a budget of 0 is drawn as $0.00, with its unit — and a 0 actual is spent $0.00, not nothing.
  const zero = cardOf(readOf([record('free', { coa: KITE, cents: 0, actualCents: 0, varianceCents: 0 })]), 'homebase');
  assert.deepEqual([zero.budgetCents, zero.actualCents, zero.big, zero.unit, zero.note], [0, 0, '$0.00', 'a month', '$0.00 a day · $0.00 over the period · spent $0.00 so far']);
  assert.deepEqual(linesOf(zero), [['Homebase', 'Kite string', 0, 0]]);
  // By source: the leaf turns no blank into a 0, and words every figure through the books lane's one formatter.
  const leaf = code(LEAF);
  assert.doesNotMatch(leaf, /\|\|\s*0(?![.\d])|\?\?\s*0(?![.\d])/, 'no `|| 0`, no `?? 0`');
  assert.match(leaf, /import \{ functionalMoneyWords \} from '@\/lib\/books\/functionalCurrency';/);
  assert.match(leaf, /import \{ BLANK \} from '@\/lib\/table\/words';/);
  assert.doesNotMatch(leaf, /toFixed\(|toLocaleString\(|Intl\.NumberFormat/, 'no formatter of its own');
  // A read that answers no span of days is refused by name — never a card over a guessed span.
  refuses(() => cardOf(readOf([], { from: '2031-03-31', to: '2031-03-01' }), 'homebase'), 'bad-span', 'to before from');
  refuses(() => cardOf(readOf([], { from: 'March', to: '2031-03-01' }), 'homebase'), 'bad-span', 'a from that is no day');
});

// ── C5 · DATES ───────────────────────────────────────────────────────────────

// DATES-01 (2026-12-20): re-pointed in place — both cards read the one Dates bar at the top of Home, the page's pair, ?from= and ?to=, by the
// one rule (src/lib/home/homeDates.ts homeDatesOf, moved there from compareCards.ts compareDatesOf unchanged in substance). Each card read its
// own pair of the four params (?homeFrom=&homeTo=&travelFrom=&travelTo=) through compareParamsOf until then; those four read nothing now.
const pairOf = (query: string): HomeDatePair => homeDatePairOf(new URLSearchParams(query));
const TODAY = '2031-02-14';

test('C5 DATES (DATES-01, 2026-12-20: the one Dates bar’s — one pair, ?from= and ?to=, for both cards; each card its own pair of the four params until then): no params → the current year on both cards (DASH-06, 2026-12-31: the current month until then); the one pair read and written, the four params read nothing; a param that is there and is not a day is named and nothing is read — never today’s month in its place; one param without its partner names the missing one (each of the two, alone); From after To says its words and reads nothing; both cards read the one span', () => {
  assert.deepEqual({ ...HOME_DATE_PARAMS }, { from: 'from', to: 'to' }); // DATES-01 (2026-12-20): one pair — COMPARE_PARAMS, a pair a card, until then
  assert.deepEqual([...HOME_DATE_SIDES], ['from', 'to']);
  // NO PARAMS: today's year, January 1 to December 31, on both. DASH-06 (2026-12-31): re-pointed — the page opens on this year; today's month, 2031-02-01 to 2031-02-28, until then.
  assert.deepEqual(pairOf(''), { from: null, to: null });
  const year = { from: '2031-01-01', to: '2031-12-31', read: { from: '2031-01-01', to: '2031-12-31' }, daysWords: '365 days', refusals: [] };
  assert.deepEqual(homeDatesOf(pairOf(''), TODAY), year);
  assert.deepEqual([monthSpanOf('2032-02-10'), monthSpanOf('2031-11-30'), monthSpanOf('2031-04-01')], [{ from: '2032-02-01', to: '2032-02-29' }, { from: '2031-11-01', to: '2031-11-30' }, { from: '2031-04-01', to: '2031-04-30' }]);
  assert.throws(() => monthSpanOf('today'), (e: unknown) => e instanceof HomeDatesError && e.code === 'bad-today' && e.message.startsWith('HOME DATES: '), 'a today that is no day'); // DATES-01 (2026-12-20): HomeDatesError — CompareCardsError until then
  assert.deepEqual([homeDaysWords(1), homeDaysWords(2), homeDaysWords(40)], ['1 day', '2 days', '40 days']);

  // THE ONE PAIR, READ: other params left alone — and the four params of COMPARE-01 read nothing (DATES-01, 2026-12-20).
  const both = 'date=2031-03-05&from=2031-01-10&to=2031-04-19';
  const read = pairOf(both);
  assert.deepEqual(read, { from: '2031-01-10', to: '2031-04-19' });
  const dates = homeDatesOf(read, TODAY);
  assert.deepEqual(dates, { from: '2031-01-10', to: '2031-04-19', read: { from: '2031-01-10', to: '2031-04-19' }, daysWords: '100 days', refusals: [] }); // 22 + 28 + 31 + 19
  const four = 'date=2031-03-05&homeFrom=2031-01-10&homeTo=2031-04-19&travelFrom=2031-09-05&travelTo=2031-10-04';
  assert.deepEqual(pairOf(four), { from: null, to: null }, 'DATES-01 (2026-12-20): the four params are no pair of the page');
  assert.deepEqual(homeDatesOf(pairOf(four), TODAY), year, 'and read nothing — the year, as with no param'); // DASH-06 (2026-12-31): re-pointed — the month until then
  // WRITTEN: the pair into a query, every other param kept; a side that holds nothing is not in it; and read back, the same.
  assert.equal(homeSearchOf('?date=2031-03-05&view=wide', read), 'date=2031-03-05&view=wide&from=2031-01-10&to=2031-04-19');
  assert.deepEqual(pairOf(homeSearchOf('', read)), read);
  assert.equal(homeSearchOf(`?${both}`, pairOf('')), 'date=2031-03-05', 'neither param leaves none in the URL');
  // ONE BOX CHANGED with neither param: the year the boxes show is written, with that side replaced. DASH-06 (2026-12-31): re-pointed — the month, through 2031-02-28, until then.
  const changed = homePairWith(pairOf(''), 'from', '2031-02-10', TODAY);
  assert.deepEqual(changed, { from: '2031-02-10', to: '2031-12-31' });
  assert.equal(homeSearchOf('', changed), 'from=2031-02-10&to=2031-12-31');
  // With params: that side alone, its partner as it was.
  assert.deepEqual(homePairWith(read, 'to', '2031-09-20', TODAY), { from: '2031-01-10', to: '2031-09-20' });

  // A PARAM THAT IS NOT A DAY: named by its own name, nothing read, its box empty — and no day of today's month anywhere.
  assert.equal(notADayWords('from'), '?from= is not a day (YYYY-MM-DD)');
  for (const bad of ['tomorrow', '2031-02-30', '2031-2-3', '20310203', '']) {
    assert.deepEqual(homeDatesOf({ from: bad, to: '2031-03-31' }, TODAY), { from: '', to: '2031-03-31', read: null, daysWords: null, refusals: ['?from= is not a day (YYYY-MM-DD)'] }, `from=${bad}`);
  }
  assert.deepEqual(homeDatesOf({ from: '2031-09-05', to: 'later' }, TODAY), { from: '2031-09-05', to: '', read: null, daysWords: null, refusals: ['?to= is not a day (YYYY-MM-DD)'] });
  assert.deepEqual(homeDatesOf({ from: 'x', to: 'y' }, TODAY).refusals, ['?from= is not a day (YYYY-MM-DD)', '?to= is not a day (YYYY-MM-DD)'], 'both named, From first');
  // ONE PARAM WITHOUT ITS PARTNER (ruled 2026-12-11): the missing one is named by its own name and nothing is read — each of the two, alone.
  const all: Readonly<Record<string, string>> = { from: '2031-01-10', to: '2031-04-19' };
  const sentences: string[] = [];
  for (const side of HOME_DATE_SIDES) {
    const missing = HOME_DATE_PARAMS[side];
    const partner = HOME_DATE_PARAMS[side === 'from' ? 'to' : 'from'];
    const got = homeDatesOf(pairOf(new URLSearchParams(Object.entries(all).filter(([name]) => name !== missing)).toString()), TODAY);
    assert.deepEqual(got.refusals, [`?${missing}= is not a day (YYYY-MM-DD)`], `${missing} missing alone`);
    assert.deepEqual([got.read, got.daysWords], [null, null], `${missing} missing: nothing read`);
    assert.deepEqual([got[side], got[side === 'from' ? 'to' : 'from']], ['', all[partner]], `${missing} missing: its box is empty — not filled from this month — and its partner keeps its day`);
    sentences.push(got.refusals[0]);
  }
  assert.deepEqual(sentences, ['?from= is not a day (YYYY-MM-DD)', '?to= is not a day (YYYY-MM-DD)']);
  // An emptied box is written as an empty param, which is named the same — on a reload too.
  const emptied = homePairWith(read, 'to', '', TODAY);
  assert.equal(homeSearchOf('', emptied), 'from=2031-01-10&to=');
  assert.deepEqual(homeDatesOf(pairOf(homeSearchOf('', emptied)), TODAY).refusals, ['?to= is not a day (YYYY-MM-DD)']);

  // FROM AFTER TO: said, nothing read, both boxes as typed; the same day twice is one day.
  assert.equal(FROM_AFTER_TO_WORDS, 'From is after Through'); // FRAME-01 (2026-12-29): re-pointed, with the refusal below — the second box is named Through; 'From is after To' until then
  assert.deepEqual(homeDatesOf({ from: '2031-03-10', to: '2031-03-09' }, TODAY), { from: '2031-03-10', to: '2031-03-09', read: null, daysWords: null, refusals: ['From is after Through'] });
  assert.deepEqual(homeDatesOf({ from: '2031-03-10', to: '2031-03-10' }, TODAY), { from: '2031-03-10', to: '2031-03-10', read: { from: '2031-03-10', to: '2031-03-10' }, daysWords: '1 day', refusals: [] });

  // BOTH CARDS, ONE SPAN (DATES-01, 2026-12-20 — each card its own read, on its own pair, until then): what a card's read came to, for the page's dates —
  // refused dates read nothing, whatever is handed in; no answer yet is reading; then the read's own words, or its card, of its own place.
  const answer = { ok: true as const, value: readOf([plan('home-kite', { coa: KITE, cents: 4000 }), plan('road-tokens', { location: 'travel', coa: TOKENS, cents: 9000 })], { from: '2031-01-10', to: '2031-04-19' }) };
  // INCOME-01 (2026-12-18): compareStateOf takes the income read too — here one over the same span that holds no line; and a failed card holds a LIST of
  // words, one for each read that failed (one read's one sentence until then). DATES-01 (2026-12-20): and the card's place, first — the dates are the page's.
  const income = { ok: true as const, value: noIncomeOf({ from: '2031-01-10', to: '2031-04-19' }) };
  const refusedDates = homeDatesOf({ from: '2031-03-10', to: '2031-03-09' }, TODAY);
  assert.deepEqual([compareStateOf('homebase', refusedDates, null, null), compareStateOf('homebase', refusedDates, answer, income), compareStateOf('travel', refusedDates, answer, income)], [{ kind: 'refused' }, { kind: 'refused' }, { kind: 'refused' }]);
  assert.deepEqual(compareStateOf('homebase', dates, null, null), { kind: 'reading' });
  assert.deepEqual(compareStateOf('homebase', dates, { ok: false, words: 'The ledger could not be read — made-up words' }, income), { kind: 'failed', words: ['The ledger could not be read — made-up words'] });
  const ok = compareStateOf('homebase', dates, answer, income);
  assert.ok(ok.kind === 'ok' && ok.card.place === 'homebase' && ok.card.budgetCents === 4000 && ok.card.days === 100, 'the card of its own place, over the span the read answered');
  const okRoad = compareStateOf('travel', dates, answer, income);
  assert.ok(okRoad.kind === 'ok' && okRoad.card.place === 'travel' && okRoad.card.budgetCents === 9000 && okRoad.card.days === 100, 'the other card over the same span');

  // BY SOURCE — the host: one call of the Time tab's reader, in its own hook, hung on its own from and to; both cards' hooks are handed the page's one span
  // (INCOME-01, 2026-12-18: the income read's hook stands beside it — income01.test.ts I4 holds the two reads a card);
  // the dates are read from the URL as it stands and the browser's today on mount; the cards write no URL; nothing is kept in the browser.
  const host = code(HOST);
  assert.equal(count(host, 'readLedger('), 1, 'one call of the Time tab’s reader');
  const hook = host.slice(host.indexOf('function useCompareRead('), host.indexOf('export default function HomeCompareCards'));
  assert.ok(hook.includes('const read = await readLedger(from, to);') && hook.includes('}, [from, to]);'), 'the read hangs on its own from and to alone');
  assert.ok(hook.includes('return held !== null && held.from === from && held.to === to ? held.read : null;'), 'an answer is handed back only under the span it answered');
  assert.ok(host.includes('const homebase = useCompareRead(span);') && host.includes('const travel = useCompareRead(span);'), 'DATES-01 (2026-12-20): the Time sheet’s read of each card, on the page’s one span (each on its own dates until then)'); // INCOME-01 (2026-12-18): 'one read a card' until then — the income read stands beside it now
  assert.ok(host.includes('const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);') && host.includes('const search = useSearchParams();'), 'DATES-01 (2026-12-20): the one pair, read from the URL as it stands (the four params, held in React state from the first draw, until then)');
  assert.match(host, /useEffect\(\(\) => \{\s*setToday\(localToday\(\)\);\s*\}, \[\]\);/, 'the browser’s today, read on mount');
  assert.ok(host.includes('if (today === null || dates === null) return null;'), 'nothing drawn before the day is known');
  assert.equal(count(host, 'replaceState'), 0, 'DATES-01 (2026-12-20): the cards write no URL — the bar does (one replace here until then)');
  assert.doesNotMatch(host, /pushState|useRouter|router\.|scrollTo|scrollIntoView/, 'no new history entry, no navigation, no scroll');
  assert.doesNotMatch(host, /localStorage|sessionStorage|document\.cookie|indexedDB/, 'the dates are kept in the URL alone (and React state, until DATES-01)');
  // By source — the rule: a refused date is never swapped for a default. The pick the page opens on is read in ONE place: neither param. DASH-06 (2026-12-31): re-pointed — monthSpanOf, today's month, until then.
  const datesOf = functionBody(code(DATES_LEAF), 'homeDatesOf') ?? assert.fail('homeDatesOf stands in the dates leaf'); // DATES-01 (2026-12-20): compareDatesOf, in the cards' leaf, until then
  assert.equal(count(datesOf, 'homePickSpanOf('), 1, 'the pick the page opens on is read once');
  assert.match(datesOf, /if \(pair\.from === null && pair\.to === null\) \{\s*const opening = homePickSpanOf\(HOME_OPENING_PICK, today\);/, 'and only with neither param');
});

// ── C6 · DRAWN ───────────────────────────────────────────────────────────────

/** Text as react-dom/server writes it. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const attr = (tag: string, name: string): string => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(tag)?.[1] ?? assert.fail(`no ${name} in <${tag}>`);
/** One card's HTML: from its own marker to the next card's, or the end. */
const cardHtml = (html: string, place: ComparePlace): string => {
  const start = html.indexOf(`data-compare-card="${place}"`);
  assert.ok(start > -1, `the ${place} card is drawn`);
  const next = html.indexOf('data-compare-card="', start + 1);
  return html.slice(start, next === -1 ? html.length : next);
};
const boxesOn = (html: string): Array<{ type: string; label: string; side: string; value: string }> =>
  [...html.matchAll(/<input ([^>]*)\/>/g)].map((m) => ({ type: attr(m[1], 'type'), label: attr(m[1], 'aria-label'), side: attr(m[1], 'data-compare-box'), value: attr(m[1], 'value') }));
const inOrder = (text: string, pieces: readonly string[], what: string): void => {
  let at = -1;
  for (const piece of pieces) {
    const found = text.indexOf(piece, at + 1);
    assert.ok(found > at, `${what}: ${piece} does not stand after what comes before it`);
    at = found;
  }
};
const amountCell = (column: 'budget' | 'actual', text: string): string => `<p class="ts-live-ledger__amount ts-live-ledger__amount--${column}${text === BLANK ? ' ts-live-ledger__amount--none' : ''}" aria-label="${LIVE_COST_HEADS[column]} ${text}">${text}</p>`;
const lineRow = (name: string, ink: string | null, budget: string, actual: string): string =>
  `<div class="ts-live-ledger__row"><p class="ts-live-ledger__type">${ink === null ? '' : `<span aria-hidden="true" class="ts-post-dot ts-post-ink--${ink} mr-2 inline-block"></span>`}${name}</p>${amountCell('budget', budget)}${amountCell('actual', actual)}</div>`;
const groupBlock = (name: string, first: boolean, rows: readonly string[]): string => `<div><p class="ts-post-card__label ts-live-ledger__label${first ? ' ts-live-ledger__label--first' : ''}">${name}</p>${rows.join('')}</div>`;
const HEAD_ROW = `<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--budget">${LIVE_COST_HEADS.budget}</p><p class="ts-live-ledger__col">${LIVE_COST_HEADS.actual}</p></div>`;
// INCOME-01 (2026-12-18): the totals are two rows — 'Total cost' (the one row read 'Whole period' until then), then 'Net so far'. `wholeRow` draws the pair: the
// cost's two figures, then a net that is — on both sides, as it is for an answer with no income line; and such a card says so under its totals (NO_INCOME_LINE).
const totalsRow = (name: string, budget: string, actual: string): string => `<div class="ts-live-ledger__row ts-live-ledger__row--whole"><p class="ts-live-ledger__type">${name}</p>${amountCell('budget', budget)}${amountCell('actual', actual)}</div>`;
const wholeRow = (budget: string, actual: string): string => `${totalsRow('Total cost', budget, actual)}${totalsRow('Net so far', BLANK, BLANK)}`;
const NO_INCOME_LINE = '<p class="mt-4 text-xs leading-relaxed text-text-muted" data-compare-no-income="true">No income in your books for these dates</p>';
// DATES-01 (2026-12-20): noDate — the box handler handed to the view — left with the boxes: the view takes the cards alone.

/** Made-up month cards: one with a bar, two groups, a blank figure and two totals; one with nothing — what MonthCardsView drew of them on main, before its card's inside was lifted out, is pinned below. */
const GOLDEN_CARDS: MonthCards = {
  eyebrow: 'The month', title: 'May 2031.', intro: 'Budget is what you planned. Actual is your books.', heads: { budget: 'Budget', actual: 'Actual' },
  cards: [
    {
      entityId: 'book-one', letter: 'B', label: 'Made-up Book', big: '$1,150.00', unit: 'a month to break even', note: 'revenue $2,500.00 of $1,150.00 so far · spent $550.00 · May 1–10',
      parts: [{ code: '5100', cents: 80000, ink: 'flight' }, { code: '6100', cents: 20000, ink: 'stay' }],
      groups: [
        { key: 'revenue', name: 'Revenue', rows: [{ code: '4100', name: 'Design work', budget: { cents: 500000, text: '$5,000.00' }, actual: { cents: 250000, text: '$2,500.00' }, ink: null }] },
        { key: 'cogs', name: 'Cost of revenue (COGS)', rows: [
          { code: '5100', name: 'Print costs', budget: { cents: 80000, text: '$800.00' }, actual: { cents: null, text: '—' }, ink: 'flight' },
          { code: '6100', name: 'Lantern oil', budget: { cents: 20000, text: '$200.00' }, actual: { cents: 20000, text: '$200.00' }, ink: 'stay' },
        ] },
      ],
      totals: [
        { name: 'Gross margin', budget: { cents: 420000, text: '$4,200.00' }, actual: { cents: null, text: '—' } },
        { name: 'Net', budget: { cents: 400000, text: '$4,000.00' }, actual: { cents: -67000, text: '-$670.00' } },
      ],
      nothing: null,
    },
    { entityId: 'book-two', letter: 'P', label: 'Another Made-up Book', big: 'No budget this month', unit: null, note: 'nothing spent yet', parts: [], groups: [], totals: [], nothing: 'Nothing planned or posted this month.' },
  ],
};

test('C6 DRAWN — the compare cards: CompareCardsView draws the section’s words, the two cards in their order, each its name — and no date box (DATES-01, 2026-12-20: the one Dates bar holds them; its two boxes, named for a screen reader with "to" between and the days after, until then) — the bar, the groups and their lines (a dot on a budgeted line), Total cost and Net so far (INCOME-01, 2026-12-18 — Whole period until then), then the no-income line, the stay line and the unlocated line; a card that is reading or failed draws its name and that state’s words, and a card whose dates are refused its name alone (DATES-01: its boxes and the refusal too, until then)', () => {
  const sheet: LedgerSheetRow[] = [...LINES, CABIN_STAY, plan('nowhere', { location: null, coa: KITE, cents: 800 }), record('nowhere-2', { location: null, coa: WAX, actualCents: 5 })];
  const dates = homeDatesOf(pairOf('from=2031-03-01&to=2031-03-31'), '2031-03-09'); // DATES-01 (2026-12-20): the page's one pair — the Travel card's own pair beside a Homebase card on today's month, both March 2031, until then
  const answer = { ok: true as const, value: readOf(sheet) };
  const noIncome = { ok: true as const, value: noIncomeOf() }; // INCOME-01 (2026-12-18): the income read over the same span, with no line — the third argument of each compareStateOf below that is handed an answer (null where nothing has answered yet)
  const cards: CompareCardView[] = COMPARE_PLACES.map((place) => ({ place, state: compareStateOf(place, dates, answer, noIncome) })); // DATES-01 (2026-12-20): a card is its place and its state — its own dates until then
  const html = renderToStaticMarkup(createElement(CompareCardsView, { cards }));

  // THE SECTION: its words in the month cards' heading classes, then the month cards' own grid. INCOME-01 (2026-12-18): the intro names both reads — the books,
  // then the tab (its last sentence read 'Budget and Actual come from your Time tab.' until then).
  // DATES-01 (2026-12-20): its first sentence says both cards read the dates above — 'Pick the dates for each card.' until then.
  assert.deepEqual([COMPARE_EYEBROW, COMPARE_TITLE, COMPARE_INTRO], ['Personal', 'Homebase vs Travel.', 'Both cards read the dates above. Fixed bills count on both. Income comes from your books. Costs come from your Time tab.']);
  assert.ok(html.startsWith('<section aria-label="Homebase vs Travel." data-home-compare-cards="true"><p class="ts-post-section__eyebrow">Personal</p><h2 class="ts-post-section__title">Homebase vs Travel.</h2><p class="ts-post-section__intro">Both cards read the dates above. Fixed bills count on both. Income comes from your books. Costs come from your Time tab.</p><div class="ts-live"><div class="ts-post-costs"><div class="ts-post-card ts-post-card--stack" data-compare-card="homebase" data-compare-state="ok">'), html.slice(0, 600));
  assert.ok(html.endsWith('</div></div></div></section>'));
  assert.deepEqual([...html.matchAll(/<div class="ts-post-card ts-post-card--stack" data-compare-card="([a-z]+)" data-compare-state="([a-z]+)">/g)].map((m) => [m[1], m[2]]), [['homebase', 'ok'], ['travel', 'ok']], 'two cards: Homebase, then Travel');
  assert.equal(count(html, 'ts-post-card--stack'), 2);

  // THE HOMEBASE CARD, piece by piece and in order.
  const home = cardHtml(html, 'homebase');
  assert.ok(home.startsWith('data-compare-card="homebase" data-compare-state="ok"><p class="ts-post-card__label">Personal · Homebase</p><p class="ts-post-rate">'), home.slice(0, 400)); // DATES-01 (2026-12-20): the label, then the figures — its dates row stood between them until then
  assert.deepEqual(boxesOn(home), [], 'DATES-01 (2026-12-20): no date box on a card — the bar holds them (two, today’s month on a card with neither param, until then)');
  assert.ok(!home.includes('data-compare-dates') && !home.includes('data-compare-days'), 'DATES-01 (2026-12-20): no dates row and no days on a card — the bar says them (From, "to", To, then the days, until then)');
  // DATES-01 (2026-12-20): COMPARE_DATES_BETWEEN_WORD ('to') and compareBoxNameOf ('Homebase from' … 'Travel to') left with the boxes — the bar's words are dates01.test.ts's.
  // Its figures: 5600 planned and 1350 spent over 31 days — 2044000 ÷ 372 = 5494.62 → 5495 a month, 180.65 → 181 a day. The unlocated 800 and 5 are not in them.
  assert.ok(home.includes('<p class="ts-post-rate">$54.95 <span class="ts-post-rate__unit">a month</span></p><p class="ts-post-rate__note">$1.81 a day · $56.00 over the period · spent $13.50 so far</p>'));
  const bar = '<div class="ts-post-bar ts-post-bar--split" aria-hidden="true"><span class="ts-post-bar__part ts-post-ink--flight" style="flex-grow:2200"></span><span class="ts-post-bar__part ts-post-ink--stay" style="flex-grow:2500"></span><span class="ts-post-bar__part ts-post-ink--entertainment" style="flex-grow:300"></span><span class="ts-post-bar__part ts-post-ink--meals" style="flex-grow:600"></span></div>';
  const ledger = [
    HEAD_ROW,
    groupBlock('Fixed', true, [lineRow('Whistle wax', 'flight', '$22.00', '$7.00'), lineRow('Anchor paint', 'stay', '$25.00', BLANK), lineRow('P-9710', null, BLANK, '$4.50'), lineRow('P-9720', 'entertainment', '$3.00', BLANK)]),
    groupBlock('Homebase', false, [lineRow(BLANK, null, BLANK, '$2.00'), lineRow('Whistle wax', 'meals', '$6.00', BLANK), lineRow('Kite string', null, '$0.00', BLANK)]),
    wholeRow('$56.00', '$13.50'),
  ].join('');
  const unlocated = '<p class="mt-4 text-xs leading-relaxed text-text-muted" data-compare-unlocated="true">2 rows in these dates have no Location Context — they are on neither card</p>'; // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  assert.ok(home.includes(`${bar}${ledger}${NO_INCOME_LINE}${unlocated}</div>`), 'the bar, the heads, Fixed then Homebase with their lines and dots, Total cost and Net so far, then the no-income line and the unlocated line — and no stay line, for it holds no stay'); // INCOME-01 (2026-12-18): the second totals row and the no-income line are new
  assert.ok(!home.includes('data-compare-stay'));
  inOrder(home, ['ts-post-card__label">Personal · Homebase<', 'class="ts-post-rate"', 'class="ts-post-rate__note"', 'ts-post-bar--split', 'ts-live-ledger__row--head', '>Fixed<', '>Homebase<', 'ts-live-ledger__row--whole', 'data-compare-no-income', 'data-compare-unlocated'], 'the Homebase card'); // INCOME-01 (2026-12-18): the no-income line stands between the totals and the unlocated line

  // THE TRAVEL CARD: its own boxes, the Fixed rows again, its stay — and both lines under the totals, the stay line first.
  const road = cardHtml(html, 'travel');
  assert.ok(road.includes('<p class="ts-post-card__label">Personal · Travel</p>'));
  assert.deepEqual(boxesOn(road), [], 'DATES-01 (2026-12-20): no box — its own two until then');
  assert.ok(road.includes(groupBlock('Fixed', true, [lineRow('Whistle wax', 'flight', '$22.00', '$7.00'), lineRow('Anchor paint', 'stay', '$25.00', BLANK), lineRow('P-9710', null, BLANK, '$4.50'), lineRow('P-9720', 'entertainment', '$3.00', BLANK)])), 'the Fixed lines, as on the Homebase card');
  assert.ok(road.includes(`${groupBlock('Travel', false, [lineRow('Hill cabin', 'meals', '$700.00', BLANK)])}${wholeRow('$750.00', '$11.50')}`), 'the stay’s whole price on its line and in Total cost'); // INCOME-01 (2026-12-18): 'Whole period' until then
  assert.ok(road.includes(`${NO_INCOME_LINE}<p class="mt-4 text-xs leading-relaxed text-text-muted" data-compare-stay="true">${esc(STAY_ON_ITS_ROW_WORDS)}</p>${unlocated}</div>`), 'the no-income line, the stay line, then the unlocated line'); // INCOME-01 (2026-12-18): the no-income line comes first under the totals
  assert.equal(count(html, 'data-compare-stay'), 1);
  assert.equal(count(html, 'data-compare-unlocated'), 2);

  // A CARD WITH NO LINE draws its words in place of the ledger — and no bar.
  const bare = renderToStaticMarkup(createElement(CompareCardsView, { cards: COMPARE_PLACES.map((place) => ({ place, state: compareStateOf(place, dates, { ok: true, value: readOf([]) }, noIncome) })) })); // DATES-01 (2026-12-20): the place and the page's dates — each card's dates until then
  for (const place of COMPARE_PLACES) {
    const card = cardHtml(bare, place);
    assert.ok(card.includes(`<p class="ts-post-rate">No budget in these dates</p><p class="ts-post-rate__note">nothing spent yet</p><p class="ts-post-card__text">Nothing in these dates</p>${NO_INCOME_LINE}</div>`), card); // INCOME-01 (2026-12-18): a card with no line at all still says it holds no income, under the place of its ledger
    assert.ok(!card.includes('ts-post-bar') && !card.includes('ts-live-ledger') && !card.includes('ts-post-rate__unit'));
  }

  // THE OTHER STATES, drawn as the Time tab draws them: the card's name and that state's words — and no figure. DATES-01 (2026-12-20): and no box; a card
  // whose dates are refused draws its name alone — the refusal is said once, under the bar (its boxes, then the words, until then).
  const fromAfterTo = homeDatesOf({ from: '2031-03-10', to: '2031-03-09' }, '2031-03-09');
  const waiting = renderToStaticMarkup(createElement(CompareCardsView, { cards: [{ place: 'homebase', state: compareStateOf('homebase', dates, null, null) }, { place: 'travel', state: compareStateOf('travel', fromAfterTo, answer, noIncome) }] }));
  const reading = cardHtml(waiting, 'homebase');
  assert.equal(LEDGER_LOADING_WORDS, 'reading the ledger…');
  assert.ok(reading.startsWith('data-compare-card="homebase" data-compare-state="reading"><p class="ts-post-card__label">Personal · Homebase</p><div class="mt-3 text-xs text-text-muted" data-compare-reading="true">reading the ledger…</div></div>'), reading); // DATES-01 (2026-12-20): its dates row and its days stood between the name and the words until then
  assert.equal(boxesOn(reading).length, 0);
  const refused = cardHtml(waiting, 'travel');
  assert.equal(refused, 'data-compare-card="travel" data-compare-state="refused"><p class="ts-post-card__label">Personal · Travel</p></div></div></div></section>', 'DATES-01 (2026-12-20): its name alone — no box, no words (both boxes as typed, then From is after To in the Time tab’s own failed line, until then)');
  assert.ok(!refused.includes('data-compare-days'), 'no days after boxes that hold no span');
  for (const card of [reading, refused]) assert.ok(!card.includes('ts-post-rate') && !card.includes('ts-live-ledger') && !card.includes('ts-post-bar'), 'no figure under a card that did not read');
  const notDays = homeDatesOf({ from: 'soon', to: null }, '2031-03-09');
  const failedHtml = renderToStaticMarkup(createElement(CompareCardsView, { cards: [{ place: 'homebase', state: compareStateOf('homebase', notDays, null, null) }, { place: 'travel', state: compareStateOf('travel', dates, { ok: false, words: 'The ledger could not be read — made-up words' }, noIncome) }] }));
  const named = cardHtml(failedHtml, 'homebase');
  assert.ok(named.startsWith('data-compare-card="homebase" data-compare-state="refused"><p class="ts-post-card__label">Personal · Homebase</p></div>'), named); // DATES-01 (2026-12-20): its name alone
  assert.deepEqual([boxesOn(named).length, count(named, 'data-compare-refused')], [0, 0], 'DATES-01 (2026-12-20): no box and no refusal on the card — the bar names the params (two empty boxes, then ?homeFrom= and ?homeTo= named on the card, until then)');
  const failed = cardHtml(failedHtml, 'travel');
  assert.ok(failed.startsWith('data-compare-card="travel" data-compare-state="failed">') && failed.includes('<div class="mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800" data-compare-failed="true">The ledger could not be read — made-up words</div></div>'), failed);

  // BY SOURCE: the view is pure, hands a changed box to its caller, draws the month cards' own card and retypes none of the leaf's words.
  const host = code(HOST);
  const view = functionBody(host, 'CompareCardsView') ?? assert.fail('CompareCardsView is exported');
  assert.doesNotMatch(view, /useState|useEffect|useSearchParams|readLedger|window\./, 'no state, no read');
  assert.doesNotMatch(host, /<input|onChange|onDate|OnDate/, 'DATES-01 (2026-12-20): no date box and no handler — the bar holds them (a changed box was handed to the caller with its card and its side until then)');
  assert.equal(count(view, '<MonthCardBody'), 1, 'the month cards’ own card');
  assert.match(host, /import \{ MonthCardBody \} from '@\/components\/home\/HomeMonthCards';/);
  assert.doesNotMatch(host, /Total cost|Net so far|No income in|Income comes|Whole period|a month|Nothing in these dates|No budget|nothing spent|From is after To|is not a day|no Location Context|A stay counts|Pick the dates|Both cards read|Homebase|Travel|Personal/, 'every word is the leaf’s'); // DATES-01 (2026-12-20): and the new first sentence of the intro // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  assert.doesNotMatch(code('src/app/globals.css'), /data-compare|compare-card|home-compare/, 'globals.css holds no rule of the compare cards’ — Tailwind utilities alone');
});

test('C6 DRAWN — the month cards: MonthCardsView’s HTML over made-up cards is, byte for byte, what main drew before the card’s inside was lifted out; it draws MonthCardBody with neither slot filled; and a filled slot lands under the label, or under the totals, and moves nothing else (STATEMENTS-01, 2026-12-20: its one slot, under the totals — the slot under the label went, filled by no caller; two until then)', () => {
  // The very HTML main drew before MonthCardBody was lifted out: 3297 characters, hashed there (at 1fc5f82d) over these same made-up cards.
  const golden = renderToStaticMarkup(createElement(MonthCardsView, { cards: GOLDEN_CARDS }));
  assert.equal(golden.length, 3297);
  assert.equal(createHash('sha256').update(golden).digest('hex'), 'd1cb34371fd2be245b0997a39712a910f12d63d591c74dd98e841fd10110ebb7', 'MonthCardsView’s HTML is unchanged, byte for byte');
  assert.ok(!golden.includes('data-compare'), 'a month card fills neither slot');
  // Each card's inside is MonthCardBody's own HTML, nothing added between the card's div and it.
  const card = GOLDEN_CARDS.cards[0];
  const body = renderToStaticMarkup(createElement(MonthCardBody, { card, heads: GOLDEN_CARDS.heads }));
  assert.ok(golden.includes(`<div class="ts-post-card ts-post-card--stack" data-month-card="B">${body}</div><div class="ts-post-card ts-post-card--stack" data-month-card="P">`), 'the Business card’s inside is MonthCardBody’s, and nothing else');
  // THE TWO SLOTS: one straight under the label, one after the totals — and the rest of the card as it is without them. STATEMENTS-01 (2026-12-20): THE ONE SLOT, after the totals — the one under the label went, filled by no caller.
  const slotted = renderToStaticMarkup(createElement(MonthCardBody, { card, heads: GOLDEN_CARDS.heads, underTotals: createElement('b', null, 'under the totals') })); // STATEMENTS-01 (2026-12-20): re-pointed — underLabel: createElement('i', null, 'under the label') filled too, until then
  assert.ok(slotted.startsWith('<p class="ts-post-card__label">Made-up Book</p><p class="ts-post-rate">$1,150.00 '), slotted.slice(0, 200)); // STATEMENTS-01 (2026-12-20): re-pointed — '<i>under the label</i>' after the label until then
  assert.ok(slotted.endsWith(`${amountCell('actual', '-$670.00')}</div><b>under the totals</b>`), slotted.slice(-200));
  assert.equal(slotted.replace('<b>under the totals</b>', ''), body); // STATEMENTS-01 (2026-12-20): re-pointed — the slot under the label taken out too, until then
});

// ── C7 · THE HOME, THE RAIL, THE MENU ────────────────────────────────────────

/** The rail as Next renders it on a page (homeClear01.test.ts's way): the pathname context and the rail's own state provider — and after it the list its Find a tool row opens. FRAME-01 (2026-12-29): re-pointed — the families stand in that panel now (src/components/shell/AllTools.tsx); the rail alone until then. */
const railAt = (pathname: string): string => renderToStaticMarkup(
  createElement(PathnameContext.Provider, { value: pathname }, createElement(RailStateProvider, null, createElement(Rail, {}), createElement(AllToolsList, { families: navFamilies(TOOL_GATE), onNavigate: () => undefined }))),
);
/** The menu's links, as drawn: each <a>'s href, its read marker when it has one, its class and its words. */
const menuLinksOn = (html: string): Array<{ href: string; read: string | null; cls: string; label: string }> =>
  [...html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ href: attr(m[1], 'href'), read: /(?:^| )data-menu-read="([^"]*)"/.exec(m[1])?.[1] ?? null, cls: attr(m[1], 'class'), label: m[2] }));

interface Door { readonly route: string; readonly kind: string; readonly via: string }
/** The reachability law's own lines — the guest routes, the page walk, the doors and the pass line — run over the tree as it stands (homeClear01.test.ts H4's way), and the doors they built handed back. */
function reachability(): { violations: string[]; said: string[]; doors: Door[] } {
  const lines = code(LAW).split('\n');
  const from = (start: string): number => {
    const at = lines.findIndex((l) => l.startsWith(start));
    assert.ok(at > -1 && lines.findIndex((l, i) => i > at && l.startsWith(start)) === -1, `one line opens with ${start}`);
    return at;
  };
  const upTo = (at: number, end: string): string[] => {
    const to = lines.findIndex((l, i) => i > at && l.startsWith(end));
    assert.ok(to > at, `${lines[at].slice(0, 40)} closes`);
    return lines.slice(at, to + 1);
  };
  const program = [
    ...upTo(from('const GUEST_ROUTES: ReadonlyArray<{ route: string; why: string }> = ['), '];'),
    ...upTo(from('function pageRoutes(): Array<{ route: string; file: string }> {'), '}'),
    ...upTo(from('function doorCovers(door: string, route: string): boolean {'), '}'),
    lines[from('const pages = pageRoutes();')],
    ...upTo(from('const doors: Door[] = [];'), 'for (const [family, reads] of Object.entries(FAMILY_READS)) for (const r of reads ?? []) if (!pages.some('), // WORTH-01 (2026-12-20): re-pointed — the doors close on the line that asks every family read to open a page; on the line that asked Net worth's home to keep a door until then
    lines[from('console.log(`✔ Reachability law passed — ')],
  ].join('\n');
  const compiled = `${ts.transpileModule(program, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText}\nreturn doors;`;
  const violations: string[] = [];
  const said: string[] = [];
  // WORTH-01 (2026-12-20): re-pointed — NET_WORTH_READ left the lines' names and their values with the read (between ANSWER_READS and ANSWERS_HOME until then).
  const doors = new Function('violations', 'console', 'navRows', 'navFamilies', 'TOOL_GATE', 'FAMILY_READS', 'OWNER_UTILITIES', 'ANSWER_READS', 'ANSWERS_HOME', 'codeOf', 'ROOT', 'readdirSync', 'statSync', 'resolve', compiled)(
    violations, { log: (words: string): void => { said.push(words); } }, navRows, navFamilies, TOOL_GATE, FAMILY_READS, OWNER_UTILITIES, ANSWER_READS, ANSWERS_HOME, code, process.cwd(), readdirSync, statSync, resolve,
  ) as Door[];
  return { violations, said, doors };
}

test('C7 THE HOME, THE RAIL, THE MENU: the page’s main mounts the compare cards, then the month cards, each once and in its boundary, after the profile alert (DATES-01, 2026-12-20: under the dates bar, which mounts first) (STATEMENTS-01, 2026-12-20: the statement card in the month cards’ place) (WORTH-01, 2026-12-20: then the balance sheets, then the checks) (STATEMENTS-02, 2026-12-20: the dates bar, then the statements — the compare cards nowhere) (REELS-01, 2026-12-22: then, for the owner alone, the blog box) (FRAME-01, 2026-12-29: the dates bar before the main, in the band over it); the month cards’ host asks for [B] (STATEMENTS-01, 2026-12-20: for nothing — its default component and its read went); the leaf is pure and the host reads through the Time tab’s reader alone; the rail draws no family read; the menu, drawn for a viewer who is no admin, holds no read — WORTH-01 (2026-12-20): Net worth with its href until then — and — INCOME-01 (2026-12-18) — no Income (both until then); and the reachability law’s own lines pass with no family read (WORTH-01, 2026-12-20: Net worth on a utilities menu door until then) and no door pushed for /income, a redirect now', () => {
  // THE HOME.
  const answers = code(ANSWERS);
  const main = answers.slice(answers.indexOf('<main'), answers.indexOf('</main>'));
  assert.ok(answers.indexOf('<main') > -1 && answers.indexOf('</main>') > answers.indexOf('<main'), 'one main');
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'FRAME-01 (2026-12-29): the statements, then — for the owner alone — the blog box, the dates bar before the main; REELS-01 (2026-12-22) until then: the dates bar, then the statements, then — for the owner alone — the blog box, each in its boundary — nothing else (STATEMENTS-02, 2026-12-20: the dates bar, then the statements, until then; WORTH-01, 2026-12-20: the compare cards, the statement card, the balance sheets and the checks under the bar until then; STATEMENTS-01, 2026-12-20: the statement card last before that; DATES-01, 2026-12-20: the month cards third before that; the bar mounted nowhere before that)'); // REELS-01 (2026-12-22): re-pointed — the blog box third, in its own boundary, the owner's alone ({isAdmin && (…)}); ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements'] until then // STATEMENTS-02 (2026-12-20): re-pointed — ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeCompareCards', 'Suspense', 'HomeStatementCard', 'Suspense', 'HomeBalanceSheets', 'Suspense', 'HomeChecks'] until then. WORTH-01 (2026-12-20): re-pointed — the balance sheets and the checks after the statement card. STATEMENTS-01 (2026-12-20): re-pointed — 'HomeMonthCards' third until then // FRAME-01 (2026-12-29): re-pointed — ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'] until then
  assert.deepEqual([count(answers, '<HomeDatesBar />'), count(answers, '<HomeCompareCards />'), count(answers, '<HomeStatementCard />'), count(answers, '<HomeMonthCards />'), count(answers, '<HomeStatements />')], [1, 0, 0, 0, 1]); // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards and the statement card nowhere, the statements once ([1, 1, 1, 0], no statements, until then). STATEMENTS-01 (2026-12-20): re-pointed — the statement card once, the month cards nowhere (once until then). DATES-01 (2026-12-20): and the bar, once
  assert.match(answers.slice(0, answers.indexOf('<main')), /<Suspense>\s*<HomeDatesBar \/>\s*<\/Suspense>/); // DATES-01 (2026-12-20): the bar in its own boundary // FRAME-01 (2026-12-29): re-pointed — before the main; in it until then
  assert.doesNotMatch(main, /<HomeCompareCards \/>/); // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards in their boundary until then; their files stay, unmounted
  assert.match(main, /<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>/); // STATEMENTS-02 (2026-12-20): re-pointed — the statement card's boundary until then. STATEMENTS-01 (2026-12-20): re-pointed — the month cards’ boundary until then
  inOrder(answers.slice(answers.indexOf('<HomeBanner>')), ['<HomeDatesBar />', '<main', '{profileError && (', '<HomeStatements />'], 'the band, then the main'); // FRAME-01 (2026-12-29): re-pointed — the bar in the band, over the main; in the main, between the profile alert and the statements, until then // STATEMENTS-02 (2026-12-20): re-pointed — '<HomeCompareCards />', '<HomeStatementCard />' after the bar until then. STATEMENTS-01 (2026-12-20): re-pointed — '<HomeMonthCards />' last until then. DATES-01 (2026-12-20): the bar between the profile alert and the compare cards
  assert.doesNotMatch(answers, /import HomeCompareCards from/); // STATEMENTS-02 (2026-12-20): re-pointed — imported until then
  // THE MONTH CARDS draw the Business card alone: their host names the letter, and the leaf takes no default. STATEMENTS-01 (2026-12-20): the host names none — its default component and its read went; the leaf, as it stood.
  const monthHost = code(MONTH_HOST);
  assert.ok(!monthHost.includes('<MonthCardsView cards={monthCardsOf('), 'STATEMENTS-01 (2026-12-20): the host asks for nothing'); // STATEMENTS-01 (2026-12-20): re-pointed — "return <MonthCardsView cards={monthCardsOf(read.data, day, ['B'])} />;" until then
  assert.equal(count(monthHost, 'monthCardsOf('), 0); // STATEMENTS-01 (2026-12-20): re-pointed — 1 until then
  assert.match(code('src/lib/home/monthCards.ts'), /export function monthCardsOf\(response: BudgetReportResponse, day: IsoDay, letters: readonly MonthCardLetter\[\]\): MonthCards \{/, 'the letters are a required argument — no default');
  assert.match(monthHost, /export function MonthCardBody\(\{ card, heads, underTotals \}/, 'STATEMENTS-01 (2026-12-20): the card’s inside is exported, with its one slot'); // STATEMENTS-01 (2026-12-20): re-pointed — { card, heads, underLabel, underTotals }, two slots, until then
  assert.equal(count(functionBody(monthHost, 'MonthCardsView') ?? '', '<MonthCardBody card={card} heads={cards.heads} />'), 1, 'MonthCardsView fills neither slot');

  // THE LEAF IS PURE, and the host reads through the Time tab's own reader — no reader, no network call, no storage of its own.
  const leaf = code(LEAF);
  for (const [re, what] of [[/prisma/i, 'prisma'], [/\bfetch\(/, 'fetch('], [/new Date\b/, 'new Date'], [/Date\.now/, 'Date.now'], [/process\.env/, 'process.env'], [/\|\|\s*0(?![.\d])/, '|| 0'], [/\?\?\s*0(?![.\d])/, '?? 0'], [/from 'react'|useState|useEffect|window\.|document\./, 'React or the browser']] as const) {
    assert.doesNotMatch(leaf, re, `the leaf names no ${what}`);
  }
  assert.deepEqual([...leaf.matchAll(/from '([^']+)';/g)].map((m) => m[1]), ['@/lib/books/functionalCurrency', /* DATES-01 (2026-12-20): '@/lib/books/period' left with monthSpanOf, for the dates leaf */ '@/lib/books/statements' /* INCOME-01 (2026-12-18): the statements' own sentence for the types they do not read (unclassifiedWords) — a pure file */, '@/lib/budget/days', '@/lib/budget/report', '@/lib/operations/ledger', '@/lib/operations/locationClass', '@/lib/table/words', '@/lib/home/monthCards'], 'the leaf imports rules and words alone');
  assert.ok(leaf.includes('const { budgetCents, actualCents } = ledgerTotals(rows);') && leaf.includes("for (const line of ledgerSummary(members, 'coa')) {"), 'the figures are ledgerTotals’, the lines ledgerSummary’s');
  const host = code(HOST);
  assert.ok(host.startsWith("'use client';"));
  assert.match(host, /import \{ readLedger, type LedgerAnswer \} from '@\/components\/workbench\/operations\/ledger\/ledgerReads';/);
  assert.doesNotMatch(host, /\bfetch\(|readJson|XMLHttpRequest|axios/, 'no network call of its own');
  assert.doesNotMatch(host, /localStorage|sessionStorage|document\.cookie/, 'no browser storage, no cookie');
  assert.doesNotMatch(host, /\|\|\s*0(?![.\d])|\?\?\s*0(?![.\d])/, 'no blank turned into a 0');

  // THE RAIL draws no family read, on any page, and names none.
  const reads = FAMILIES.flatMap((family) => (FAMILY_READS[family] ?? []).map((r) => ({ family, href: r.href as string, label: r.label })));
  assert.deepEqual(reads, [] as typeof reads, 'WORTH-01 (2026-12-20): the registry’s list holds no read — Net worth left with its page'); // WORTH-01 (2026-12-20): re-pointed — [{ family: 'WHAT YOU OWN', href: '/net-worth', label: 'Net worth' }], one page in its plain name, until then; the empty list is typed as the reads are, so the loop below keeps their type. INCOME-01 (2026-12-18): { family: 'MONEY IN', href: '/income', label: 'Income' } stood first until then — the Income read left with its page
  for (const path of [ANSWERS_HOME, '/income', '/net-worth', '/budget']) {
    const drawn = railAt(path);
    assert.ok(drawn.includes('data-rail-family="MONEY IN"') && drawn.includes('data-rail-family="WHAT YOU OWN"'), `the families stand on the rail on ${path}`);
    for (const r of reads) assert.ok(!drawn.includes(`href="${r.href}"`), `the rail links no ${r.href} on ${path}`);
    assert.doesNotMatch(drawn, /data-rail-reads|data-rail-read/, `no read marker on the rail on ${path}`);
  }
  assert.doesNotMatch(code(RAIL), /FAMILY_READS|FamilyReads|data-rail-read/, 'Rail.tsx holds no FamilyReads');

  // THE MENU, for a viewer who is no admin: both reads, each a link to its own page in the menu's own item class, after Manage subscription — and no owner part.
  const customer = renderToStaticMarkup(createElement(UtilitiesMenu, { isAdmin: false }));
  const links = menuLinksOn(customer);
  assert.deepEqual(links.filter((l) => l.read !== null).map((l) => ({ href: l.href, read: l.read, label: l.label })), [], 'WORTH-01 (2026-12-20): no read in the menu'); // WORTH-01 (2026-12-20): re-pointed — [{ href: '/net-worth', read: '/net-worth', label: 'Net worth' }] until then. INCOME-01 (2026-12-18): Net worth alone — { href: '/income', read: '/income', label: 'Income' } stood before it until then
  assert.ok(!customer.includes('/income') && !customer.includes('>Income<'), 'the menu holds no Income, by href or by word');
  const pricing = links.find((l) => l.href === '/how-pricing-works') ?? assert.fail('the menu keeps Pricing');
  for (const l of links.filter((x) => x.read !== null)) assert.equal(l.cls, pricing.cls, `${l.label} wears the menu’s item class`);
  assert.ok(customer.includes('Manage subscription') && !customer.includes('data-menu-read=') && !customer.includes('/net-worth') && !customer.includes('>Net worth<'), 'the menu: Manage subscription, and no read — no Net worth by href or by word'); // WORTH-01 (2026-12-20): re-pointed — inOrder(customer, ['Manage subscription', 'data-menu-read="/net-worth"']) until then. INCOME-01 (2026-12-18): 'data-menu-read="/income"' stood between the two until then
  assert.ok(!customer.includes('>Owner<'), 'no owner part for a viewer who is no admin');
  for (const u of OWNER_UTILITIES) assert.ok(!customer.includes(`href="${u.href}"`), `no ${u.href} for a viewer who is no admin`);
  assert.equal(renderToStaticMarkup(createElement(UtilitiesMenu, {})), customer, 'isAdmin left out is no admin');
  // For an admin: no read either — WORTH-01 (2026-12-20): Net worth, before the Owner part and never inside it, until then (INCOME-01, 2026-12-18: one — two until then).
  const owner = renderToStaticMarkup(createElement(UtilitiesMenu, { isAdmin: true }));
  assert.deepEqual(menuLinksOn(owner).filter((l) => l.read !== null).map((l) => l.href), []); // WORTH-01 (2026-12-20): re-pointed — ['/net-worth'] until then
  inOrder(owner, ['Manage subscription', '>Owner<', ...OWNER_UTILITIES.map((u) => `href="${u.href}"`)], 'the admin’s menu'); // WORTH-01 (2026-12-20): re-pointed — 'data-menu-read="/net-worth"' stood between Manage subscription and the Owner part until then
  const menu = code(MENU);
  assert.match(menu, /import \{ FAMILIES, FAMILY_READS \} from '@\/lib\/toolRegistry';/);
  assert.ok(menu.includes('<Link href={href} onClick={onNavigate} className={ROW} data-menu-read={href}>{read.label}</Link>') && menu.indexOf('data-menu-read={href}') < menu.indexOf('{isAdmin && ('), 'drawn from the registry, before the owner part'); // FRAME-01 (2026-12-29): re-pointed — a link says it was used, so the panel it stands in shuts, and wears the frame's row; `<Link href={href} className={ITEM} …` until then
  assert.doesNotMatch(menu, /'\/income'|'\/net-worth'|>Income<|>Net worth</, 'no read retyped');

  // THE REACHABILITY LAW's own lines, run: nothing said of the tree, and no family read — WORTH-01 (2026-12-20): the one family read, Net worth, stood on a utilities menu door whose via named the menu until then. INCOME-01
  // (2026-12-18): Net worth alone — no door is pushed for /income, whose page is a redirect to /home (a door of its own by the law's fixpoint; I6 of
  // income01.test.ts holds it); both reads were utilities menu doors until then.
  const { violations, said, doors } = reachability();
  assert.deepEqual(violations, [], 'of the tree as it stands the doors say nothing');
  assert.equal(said.length, 1);
  assert.ok(said[0].startsWith('✔ Reachability law passed — ') && said[0].includes('the utilities menu — holding, for every signed-in viewer, every family read: none (WORTH-01, 2026-12-20: the Net worth read left it with its page, /net-worth; INCOME-01, 2026-12-18: the Income read left it when /income became a redirect to /home; the family reads /income and /net-worth were both in it from COMPARE-01, 2026-12-11)'), said[0]); // WORTH-01 (2026-12-20): re-pointed — 'every family read: /net-worth (INCOME-01, …' until then
  assert.deepEqual(doors.filter((d) => d.route === '/income'), [], 'no door is pushed for /income'); // INCOME-01 (2026-12-18): [{ route: '/income', kind: 'utilities menu', via: '… · MONEY IN · read "Income"' }] until then
  assert.deepEqual(doors.filter((d) => d.route === '/net-worth'), [], 'WORTH-01 (2026-12-20): no door is pushed for /net-worth'); // WORTH-01 (2026-12-20): re-pointed — [{ route: '/net-worth', kind: 'utilities menu', via: 'the menu behind the top bar · WHAT YOU OWN · read "Net worth"' }] until then
  assert.deepEqual(doors.filter((d) => d.kind === 'rail' && d.via.includes('read "')), [], 'no read is a rail door');
  const law = code(LAW);
  assert.doesNotMatch(law, /\{ route: '\/income'/, 'the shell’s own page list holds no /income — a redirect is no page the shell doors'); // INCOME-01 (2026-12-18): it named the menu as the door of /income until then
  assert.doesNotMatch(law, /\{ route: '\/net-worth'/, 'WORTH-01 (2026-12-20): the shell’s own page list holds no /net-worth — its page is gone'); // WORTH-01 (2026-12-20): re-pointed — it named the menu as the door of /net-worth until then
});
