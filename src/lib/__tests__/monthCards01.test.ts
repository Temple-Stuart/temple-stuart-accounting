/**
 * MONTHCARDS-01 (2026-12-10): THE MONTH AT THE TOP OF /home — Personal and Business, budget against the books. The leaf
 * (src/lib/home/monthCards.ts) places the Budget report's own YEAR answer for the day card's month: the cards P then B,
 * the groups by code (B's 5000s its cost of revenue), the rows with a figure, the book's own totals read and never
 * re-summed, Gross margin and Net strict, the words, the bar and its inks. The host (src/components/home/HomeMonthCards.tsx)
 * reads through BudgetReport.tsx's reader and draws the cards in the trip page's cost-card markup; AnswersClient mounts
 * it on the page (COMPARE-01, Alex, 2026-12-11: under the compare cards, asking for the Business card alone — first, both cards, until then). Every figure goes through the books lane's one formatter (functionalMoneyWords) — a negative
 * reads '-$670.00'. Made-up everything: the books, their accounts, codes, amounts and days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // M8 draws MonthCardsView — its JSX reads React as a global under tsx (sheet02.test.ts's way)
import { code, comments, rejoin } from '../sourceText';
import type { BudgetReport, ColumnState, ColumnTotals, ReportBook, ReportCell, ReportColumn, ReportRow, SectionTotal } from '../budget/report';
import { YEAR_MARKS_WORDS, type BudgetReportResponse } from '../budget/reportInputs';
import { YEAR_WORDS } from '../budget/planLines';
import type { EntityLetter } from '../coa/scheme';
import { LIVE_COST_HEADS } from '../wasHereWords';
import {
  GROSS_MARGIN_WORDS, MONTH_CARD_GROUPS, MONTH_CARD_INKS, MONTH_CARD_UNIT, MONTH_CARDS_EYEBROW, MONTH_CARDS_INTRO, MonthCardsError, NET_WORDS,
  NO_BUDGET_WORDS, NOTHING_THIS_MONTH_WORDS, WHOLE_MONTH_WORDS, monthCardGroupOf, monthCardsOf, type MonthCard, type MonthCards,
} from '../home/monthCards';
import { LIVE_STOP_ACCOUNT_INKS } from '@/components/trip/LiveStopView';
import { MonthCardsView } from '@/components/home/HomeMonthCards';

const LEAF = 'src/lib/home/monthCards.ts';
const HOST = 'src/components/home/HomeMonthCards.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const REPORT = 'src/components/budget/BudgetReport.tsx';
const MONTH_HOST = 'src/components/home/HomeMonth.tsx';
const GLOBALS = 'src/app/globals.css';
const whole = (file: string): string => rejoin(code(file), comments(file));
const lineCount = (file: string): number => whole(file).split('\n').length - 1;

// ── A made-up YEAR report ─────────────────────────────────────────────────────

const YEAR = '2031';
const AS_OF = '2031-05-10';
const DAYS_IN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const stateOf = (from: string, to: string, asOf: string): ColumnState => (to <= asOf ? 'closed' : from <= asOf ? 'inProgress' : 'future');

/** Jan … Dec, then YTD — a YEAR view's columns, as report.ts columnsFor builds them. */
function yearColumns(year: string, asOf: string): ReportColumn[] {
  const months: ReportColumn[] = LABELS.map((label, i) => {
    const mm = String(i + 1).padStart(2, '0');
    const from = `${year}-${mm}-01`;
    const to = `${year}-${mm}-${String(DAYS_IN[i]).padStart(2, '0')}`;
    return { key: `${year}-${mm}`, kind: 'month' as const, label, from, to, state: stateOf(from, to, asOf) };
  });
  const ytdTo = asOf < `${year}-12-31` ? asOf : `${year}-12-31`;
  return [...months, { key: 'ytd', kind: 'ytd', label: 'YTD', from: `${year}-01-01`, to: ytdTo, state: stateOf(`${year}-01-01`, ytdTo, asOf) }];
}

/** A row's figures, by month key: [budgetFull, actual]. */
type Figures = Readonly<Record<string, readonly [number | null, number | null]>>;
type RowSpec = readonly [code: string, name: string, figures: Figures];
interface BookSpec {
  readonly entityId: string;
  readonly letter: EntityLetter | null;
  readonly label: string;
  readonly rows: readonly RowSpec[];
  /** A column's totals as the report states them, by month key — when they are not the rows' own sums. */
  readonly totals?: Readonly<Record<string, ColumnTotals>>;
}

const NO_CELL: ReportCell = { budgetFull: null, budgetToDate: null, actual: null, variance: null };
const known = (xs: readonly (number | null)[]): number | null => {
  const k = xs.filter((x): x is number => x !== null);
  return k.length === 0 ? null : k.reduce((a, b) => a + b);
};
const less = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a - b);
const section = (budgetFull: number | null, actual: number | null): SectionTotal => ({
  budgetFull, budgetToDate: budgetFull, actual, variance: null, unbudgetedActual: null,
  coverage: { rows: 0, withBudget: 0, withBudgetToDate: 0, withActual: 0, withVariance: 0 },
});
const columnTotals = (income: SectionTotal, expense: SectionTotal, net: SectionTotal): ColumnTotals => ({ income, expense, net, superseded: { count: 0, cents: 0 } });

/** The rows' own totals for column i — the report's rules: blank is not zero, net is strict. */
function totalsOf(rows: readonly ReportRow[], i: number): ColumnTotals {
  const revenue = rows.filter((r) => r.family === 'revenue').map((r) => r.cells[i]);
  const expense = rows.filter((r) => r.family === 'expense').map((r) => r.cells[i]);
  const ib = known(revenue.map((c) => c.budgetFull));
  const ia = known(revenue.map((c) => c.actual));
  const eb = known(expense.map((c) => c.budgetFull));
  const ea = known(expense.map((c) => c.actual));
  return columnTotals(section(ib, ia), section(eb, ea), section(less(ib, eb), less(ia, ea)));
}

function responseOf(asOf: string, books: readonly BookSpec[], columns: readonly ReportColumn[] = yearColumns(YEAR, asOf)): BudgetReportResponse {
  const reportBooks: ReportBook[] = books.map((b) => {
    const rows: ReportRow[] = b.rows.map(([rowCode, name, figures]) => {
      const family = rowCode.startsWith('4') ? 'revenue' : 'expense';
      const cells = columns.map((c) => {
        const f = figures[c.key];
        return f === undefined ? NO_CELL : { budgetFull: f[0], budgetToDate: f[0], actual: f[1], variance: null };
      });
      return { entityId: b.entityId, code: rowCode, name, family, balanceType: family === 'revenue' ? 'C' : 'D', cells };
    });
    const totals = columns.map((c, i) => {
      const stated = b.totals === undefined ? undefined : b.totals[c.key];
      return stated === undefined ? totalsOf(rows, i) : stated;
    });
    return { entityId: b.entityId, entityName: `${b.label} book`, entityType: 'made-up', letter: b.letter, label: b.label, rows, hasPlanLines: true, totals };
  });
  const report: BudgetReport = {
    asOf, view: { kind: 'year', year: Number(YEAR) }, columns, books: reportBooks,
    totals: columns.map((_, i) => totalsOf(reportBooks.flatMap((b) => b.rows), i)), unplaced: [],
  };
  return {
    asOf, view: report.view, report,
    notPlaced: [], excludedTasks: { scope: 'ALL TIME', byStatus: [] },
    notInBooks: { basis: 'bank', sign: 'Plaid signs outflows positive', columns: [], notTotalled: [] },
    excludedLines: { reversalPairLines: 0, closingEntryLines: 0, linesAfterAsOf: 0 },
    records: { entities: books.length, accounts: 0, routines: 0, costedTasks: 0, ledgerLines: 0, bankRows: 0, budgetLines: { routine: 0, task: 0 } },
    travelBudgets: 'not connected',
    plans: { listed: false, words: YEAR_WORDS },
    supersession: {
      blocks: 0, leftOut: { plannedDaily: 0, plannedNoInstants: 0, plannedOneInstant: 0, segmentsNoInstants: 0, segmentsOneInstant: 0 },
      readFrom: `${YEAR}-01-01`, readTo: `${YEAR}-12-31`, bookings: 'never a block', records: 0, occurrences: 0, listed: 0, allDay: 0,
      marked: 0, routineFiguresUnmarked: 0, unreadable: 0, marks: YEAR_MARKS_WORDS,
    },
  };
}

// Personal: two months of figures; a revenue row and an expense row with none; a budget of 0; six budgeted expense rows.
const PERSONAL: BookSpec = {
  entityId: 'book-p', letter: 'P', label: 'Personal',
  rows: [
    ['4100', 'Consulting fees', { '2031-05': [300000, 120000] }],
    ['4200', 'Tutoring', {}],
    ['5100', 'Broker fees', { '2031-05': [2000, null] }],
    ['6100', 'Groceries', { '2031-04': [40000, 39000], '2031-05': [50000, 21000] }],
    ['6200', 'Dining out', { '2031-05': [null, 4500] }],
    ['6300', 'Transit', { '2031-05': [7000, 2500] }],
    ['7100', 'Rail passes', { '2031-05': [8000, null] }],
    ['8100', 'Rent', { '2031-04': [150000, 150000], '2031-05': [150000, 150000] }],
    ['8200', 'Phone', { '2031-05': [0, 3000] }],
    ['9100', 'Ferries', { '2031-05': [12000, 6000] }],
    ['9200', 'Visas', {}],
  ],
};
// Business: revenue, two cost-of-revenue rows (one with an actual alone), two operating rows (one in the 8000s), a travel row with none.
const BUSINESS: BookSpec = {
  entityId: 'book-b', letter: 'B', label: 'Business',
  rows: [
    ['4100', 'Design work', { '2031-05': [500000, 250000] }],
    ['5100', 'Print costs', { '2031-05': [80000, 30000] }],
    ['5200', 'Freight', { '2031-05': [null, 5000] }],
    ['6100', 'Software', { '2031-05': [20000, 20000] }],
    ['8100', 'Insurance', { '2031-05': [15000, null] }],
    ['9100', 'Client visits', {}],
  ],
};
const TRADING: BookSpec = { entityId: 'book-t', letter: 'T', label: 'Trading', rows: [['5100', 'Option fees', { '2031-05': [9000, 9000] }]] };
const UNLETTERED: BookSpec = { entityId: 'book-x', letter: null, label: 'Holding Co', rows: [['6100', 'Filing fees', { '2031-05': [5000, 5000] }]] };
/** The model's order — Business, Personal, Trading, then a book with no letter. */
const MAIN = responseOf(AS_OF, [BUSINESS, PERSONAL, TRADING, UNLETTERED]);
const MAY = '2031-05-17'; const BOTH = ['P', 'B'] as const; // COMPARE-01 (Alex, 2026-12-11): monthCardsOf takes the letters it draws, required — these tests ask for both, the two it always drew until then; /home asks for ['B'] (S1)

const cardOf = (cards: MonthCards, letter: 'P' | 'B'): MonthCard => {
  const card = cards.cards.find((c) => c.letter === letter);
  assert.ok(card !== undefined, `a ${letter} card`);
  return card;
};
const groupNames = (card: MonthCard): string[] => card.groups.map((g) => g.name);
const groupCodes = (card: MonthCard): string[][] => card.groups.map((g) => g.rows.map((r) => r.code));
const ledgerOf = (card: MonthCard): [string, string, string][] => card.groups.flatMap((g) => g.rows.map((r): [string, string, string] => [r.code, r.budget.text, r.actual.text]));
const totalsWords = (card: MonthCard): [string, string, string][] => card.totals.map((t): [string, string, string] => [t.name, t.budget.text, t.actual.text]);
const throwsByName = (fn: () => unknown, codeWanted: string, label: string) =>
  assert.throws(fn, (e: unknown) => e instanceof MonthCardsError && e.name === 'MonthCardsError' && e.code === codeWanted, label);

// ── M1 ────────────────────────────────────────────────────────────────────────

test('M1 GROUPS: P and B rows land in their groups by code, in the group order; B’s 5000s are its cost of revenue, its 6000s–8000s Operating; a code in no group throws by name', () => {
  assert.deepEqual(MONTH_CARD_GROUPS.P.map((g) => g.name), ['Income', 'Fixed', 'Living', 'Travel', 'Trading & investment costs']);
  assert.deepEqual(MONTH_CARD_GROUPS.B.map((g) => g.name), ['Revenue', 'Cost of revenue (COGS)', 'Operating', 'Travel']);
  const p = (c: string) => monthCardGroupOf('P', { code: c, name: 'made up' }).name;
  const b = (c: string) => monthCardGroupOf('B', { code: c, name: 'made up' }).name;
  assert.deepEqual(['4000', '4999', '8000', '8999', '6000', '6999', '7000', '7999', '9000', '9999', '5000', '5999'].map(p),
    ['Income', 'Income', 'Fixed', 'Fixed', 'Living', 'Living', 'Travel', 'Travel', 'Travel', 'Travel', 'Trading & investment costs', 'Trading & investment costs']);
  assert.deepEqual(['4000', '4999', '5000', '5999', '6000', '7500', '8999', '9000', '9999'].map(b),
    ['Revenue', 'Revenue', 'Cost of revenue (COGS)', 'Cost of revenue (COGS)', 'Operating', 'Operating', 'Operating', 'Travel', 'Travel']);
  const cards = monthCardsOf(MAIN, MAY, BOTH);
  assert.deepEqual(groupNames(cardOf(cards, 'P')), ['Income', 'Fixed', 'Living', 'Travel', 'Trading & investment costs']);
  assert.deepEqual(groupCodes(cardOf(cards, 'P')), [['4100'], ['8100', '8200'], ['6100', '6200', '6300'], ['7100', '9100'], ['5100']]);
  assert.deepEqual(groupNames(cardOf(cards, 'B')), ['Revenue', 'Cost of revenue (COGS)', 'Operating']);
  assert.deepEqual(groupCodes(cardOf(cards, 'B')), [['4100'], ['5100', '5200'], ['6100', '8100']]);
  throwsByName(() => monthCardGroupOf('P', { code: '3100', name: 'made up' }), 'no-group', 'a code below every group');
  throwsByName(() => monthCardGroupOf('B', { code: '12345', name: 'made up' }), 'not-a-code', 'five digits');
  throwsByName(() => monthCardGroupOf('B', { code: 'A100', name: 'made up' }), 'not-a-code', 'a letter');
  const stray = responseOf(AS_OF, [{ ...PERSONAL, rows: [...PERSONAL.rows, ['3100', 'Stray', { '2031-05': [100, 100] }]] }]);
  throwsByName(() => monthCardsOf(stray, MAY, BOTH), 'no-group', 'monthCardsOf refuses a row whose code is in no group');
});

// ── M2 ────────────────────────────────────────────────────────────────────────

test('M2 ROWS DRAWN: only rows with a budgetFull or an actual in the month; a group with none is not drawn; the report’s order kept; T and an unlettered book never drawn; a missing letter draws no card', () => {
  const cards = monthCardsOf(MAIN, MAY, BOTH);
  assert.deepEqual(cards.cards.map((c) => c.letter), ['P', 'B'], 'P, then B — the model holds Business first');
  assert.deepEqual(cards.cards.map((c) => c.label), ['Personal', 'Business'], 'the book’s label');
  const drawn = cards.cards.flatMap((c) => c.groups.flatMap((g) => g.rows.map((r) => `${c.letter}${r.code}`)));
  for (const none of ['P4200', 'P9200', 'B9100']) assert.ok(!drawn.includes(none), `${none} has no figure in May — not drawn`);
  assert.ok(!groupNames(cardOf(cards, 'B')).includes('Travel'), 'a group with no drawn row is not drawn');
  assert.deepEqual(ledgerOf(cardOf(cards, 'P')).find(([c]) => c === '6200'), ['6200', '—', '$45.00'], 'an actual alone is drawn, its budget blank');
  assert.deepEqual(ledgerOf(cardOf(cards, 'P')).find(([c]) => c === '5100'), ['5100', '$20.00', '—'], 'a budget alone is drawn, its actual blank');
  assert.ok(!cards.cards.some((c) => c.label === 'Trading' || c.label === 'Holding Co'), 'T and a book with no letter are not drawn');
  const reordered = responseOf(AS_OF, [{ ...PERSONAL, rows: [PERSONAL.rows[5], PERSONAL.rows[3], PERSONAL.rows[4]] }]);
  assert.deepEqual(groupCodes(cardOf(monthCardsOf(reordered, MAY, BOTH), 'P')), [['6300', '6100', '6200']], 'the report’s order, not re-sorted');
  assert.deepEqual(monthCardsOf(responseOf(AS_OF, [BUSINESS, TRADING]), MAY, BOTH).cards.map((c) => c.letter), ['B'], 'no P book — no P card'); assert.deepEqual([monthCardsOf(MAIN, MAY, ['B']), monthCardsOf(MAIN, MAY, ['P']), monthCardsOf(MAIN, MAY, ['B', 'P']), monthCardsOf(MAIN, MAY, [])].map((answer) => answer.cards.map((c) => c.letter)), [['B'], ['P'], ['B', 'P'], []], 'COMPARE-01 (Alex, 2026-12-11): the cards are the letters the caller names, in the order given — [B], what /home asks for, is the Business card alone');
  assert.deepEqual(monthCardsOf(responseOf(AS_OF, [TRADING]), MAY, BOTH).cards, [], 'T alone — no card');
});

// ── M3 ────────────────────────────────────────────────────────────────────────

test('M3 FIGURES READ: the headline, Whole month and Net are the book’s own totals — a report whose totals differ from its rows’ sum shows the totals', () => {
  const stated = columnTotals(section(999900, 111100), section(777700, 222200), section(222200, -111100));
  const p = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...PERSONAL, totals: { '2031-05': stated } }]), MAY, BOTH), 'P');
  const rowsOwn = cardOf(monthCardsOf(MAIN, MAY, BOTH), 'P');
  assert.equal(rowsOwn.big, '$2,290.00', 'the rows’ own sum, for contrast');
  assert.equal(p.big, '$7,777.00');
  assert.equal(p.note, 'income $1,111.00 · spent $2,222.00 of $7,777.00 so far · May 1–10');
  assert.deepEqual(totalsWords(p), [[WHOLE_MONTH_WORDS, '$7,777.00', '$2,222.00'], [NET_WORDS, '$2,222.00', '-$1,111.00']]);
  const b = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...BUSINESS, totals: { '2031-05': columnTotals(section(600000, 300000), section(400000, 90000), section(200000, 210000)) } }]), MAY, BOTH), 'B');
  assert.equal(b.big, '$4,000.00');
  assert.deepEqual(totalsWords(b), [[GROSS_MARGIN_WORDS, '$5,200.00', '$2,650.00'], [NET_WORDS, '$2,000.00', '$2,100.00']], 'Gross margin: the stated revenue less the COGS rows; Net as stated');
});

// ── M4 ────────────────────────────────────────────────────────────────────────

test('M4 STRICT: Gross margin and Net blank with no revenue figure, known with one; COGS blank when no COGS row has a figure; Personal’s Net drawn only with an income figure', () => {
  assert.deepEqual(totalsWords(cardOf(monthCardsOf(MAIN, MAY, BOTH), 'B')), [[GROSS_MARGIN_WORDS, '$4,200.00', '$2,150.00'], [NET_WORDS, '$3,850.00', '$1,950.00']], 'known with revenue');
  const noRevenue = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...BUSINESS, rows: [BUSINESS.rows[1], BUSINESS.rows[3]] }]), MAY, BOTH), 'B');
  assert.deepEqual(totalsWords(noRevenue), [[GROSS_MARGIN_WORDS, '—', '—'], [NET_WORDS, '—', '—']], 'no revenue figure: blank, never revenue as 0');
  assert.deepEqual(noRevenue.totals.map((t) => [t.budget.cents, t.actual.cents]), [[null, null], [null, null]]);
  const noCogs = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...BUSINESS, rows: [BUSINESS.rows[0], BUSINESS.rows[3]] }]), MAY, BOTH), 'B');
  assert.deepEqual(totalsWords(noCogs), [[GROSS_MARGIN_WORDS, '—', '—'], [NET_WORDS, '$4,800.00', '$2,300.00']], 'no COGS figure: Gross margin blank, Net known');
  const budgetOnly = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...BUSINESS, rows: [['4100', 'Design work', { '2031-05': [500000, null] }], BUSINESS.rows[1]] }]), MAY, BOTH), 'B');
  assert.deepEqual(totalsWords(budgetOnly)[0], [GROSS_MARGIN_WORDS, '$4,200.00', '—'], 'each side strict on its own');
  const expensesOnly = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...PERSONAL, rows: PERSONAL.rows.slice(2) }]), MAY, BOTH), 'P');
  assert.deepEqual(expensesOnly.totals.map((t) => t.name), [WHOLE_MONTH_WORDS], 'no income figure: no Net row');
  for (const income of [[300000, null], [null, 120000]] as const) {
    const withIncome = cardOf(monthCardsOf(responseOf(AS_OF, [{ ...PERSONAL, rows: [['4100', 'Consulting fees', { '2031-05': income }], ...PERSONAL.rows.slice(2)] }]), MAY, BOTH), 'P');
    assert.deepEqual(withIncome.totals.map((t) => t.name), [WHOLE_MONTH_WORDS, NET_WORDS], `income ${JSON.stringify(income)}: Net drawn`);
  }
});

// ── M5 ────────────────────────────────────────────────────────────────────────

test('M5 WORDS: each branch of the line under the headline, the span in progress, closed, one day and future; the title; NO_BUDGET_WORDS; NOTHING_THIS_MONTH_WORDS', () => {
  const cards = monthCardsOf(MAIN, MAY, BOTH);
  assert.equal(cards.eyebrow, 'The month');
  assert.equal(MONTH_CARDS_EYEBROW, 'The month');
  assert.equal(cards.intro, 'Budget is what you planned. Actual is your books.');
  assert.equal(MONTH_CARDS_INTRO, cards.intro);
  assert.deepEqual(cards.heads, LIVE_COST_HEADS);
  assert.deepEqual(cards.heads, { budget: 'Budget', actual: 'Actual' });
  assert.equal(cards.title, 'May 2031.');
  assert.equal(monthCardsOf(responseOf(AS_OF, [PERSONAL]), '2031-12-02', BOTH).title, 'December 2031.');
  const p = cardOf(cards, 'P');
  const b = cardOf(cards, 'B');
  assert.equal(p.big, '$2,290.00');
  assert.equal(p.unit, MONTH_CARD_UNIT);
  assert.equal(MONTH_CARD_UNIT, 'a month to break even');
  assert.equal(p.note, 'income $1,200.00 · spent $1,870.00 of $2,290.00 so far · May 1–10');
  assert.equal(b.big, '$1,150.00');
  assert.equal(b.note, 'revenue $2,500.00 of $1,150.00 so far · spent $550.00 · May 1–10');
  const one = (spec: BookSpec, letter: 'P' | 'B', asOf = AS_OF, day = MAY): MonthCard => cardOf(monthCardsOf(responseOf(asOf, [spec]), day, BOTH), letter);
  assert.equal(one({ ...PERSONAL, rows: [['4100', 'Consulting fees', { '2031-05': [300000, null] }], ...PERSONAL.rows.slice(2)] }, 'P').note, 'spent $1,870.00 of $2,290.00 so far · May 1–10', 'no income actual: no income part');
  const noBudget = one({ ...PERSONAL, rows: [['6200', 'Dining out', { '2031-05': [null, 4500] }]] }, 'P');
  assert.equal(noBudget.big, NO_BUDGET_WORDS);
  assert.equal(NO_BUDGET_WORDS, 'No budget this month');
  assert.equal(noBudget.unit, null, 'no unit without a budget');
  assert.equal(noBudget.note, 'spent $45.00 so far · May 1–10');
  assert.equal(one({ ...PERSONAL, rows: [['6100', 'Groceries', { '2031-05': [50000, null] }]] }, 'P').note, 'nothing spent yet · May 1–10');
  assert.equal(one({ ...BUSINESS, rows: [BUSINESS.rows[1], BUSINESS.rows[3]] }, 'B').note, 'no revenue yet · spent $500.00 · May 1–10');
  const bNoBudget = one({ ...BUSINESS, rows: [['4100', 'Design work', { '2031-05': [null, 250000] }], ['6100', 'Software', { '2031-05': [null, 20000] }]] }, 'B');
  assert.equal(bNoBudget.big, NO_BUDGET_WORDS);
  assert.equal(bNoBudget.note, 'revenue $2,500.00 so far · spent $200.00 · May 1–10');
  assert.equal(one({ ...BUSINESS, rows: [BUSINESS.rows[0], ['6100', 'Software', { '2031-05': [20000, null] }]] }, 'B').note, 'revenue $2,500.00 of $200.00 so far · nothing spent yet · May 1–10');
  assert.equal(one(PERSONAL, 'P', AS_OF, '2031-04-03').note, 'spent $1,890.00 of $1,900.00 so far · Apr 1–30', 'a closed month: its whole span');
  assert.equal(one(PERSONAL, 'P', '2031-05-01', '2031-05-01').note.endsWith(' · May 1'), true, 'one day: "May 1"');
  const future = one(PERSONAL, 'P', AS_OF, '2031-06-15');
  assert.equal(future.note, 'nothing spent yet', 'a month still to come: no span');
  assert.equal(one(BUSINESS, 'B', AS_OF, '2031-06-15').note, 'no revenue yet · nothing spent yet');
  assert.equal(future.nothing, NOTHING_THIS_MONTH_WORDS);
  assert.equal(NOTHING_THIS_MONTH_WORDS, 'Nothing planned or posted this month.');
  assert.deepEqual(future.groups, [], 'no drawn row');
  assert.equal(p.nothing, null);
});

// ── M6 ────────────────────────────────────────────────────────────────────────

test('M6 BAR AND INKS: a part per budgeted expense row, weighted by cents, inks cycling by % 5, each dot its part’s ink; MONTH_CARD_INKS is the trip page’s five', () => {
  assert.deepEqual([...MONTH_CARD_INKS], [...LIVE_STOP_ACCOUNT_INKS]);
  assert.deepEqual([...MONTH_CARD_INKS], ['flight', 'stay', 'entertainment', 'meals', 'sleep']);
  const p = cardOf(monthCardsOf(MAIN, MAY, BOTH), 'P');
  assert.deepEqual(p.parts.map((x) => [x.code, x.cents, x.ink]), [
    ['8100', 150000, 'flight'], ['6100', 50000, 'stay'], ['6300', 7000, 'entertainment'], ['7100', 8000, 'meals'], ['9100', 12000, 'sleep'], ['5100', 2000, 'flight'],
  ], 'drawn order; the sixth wears the first ink again');
  const inks = new Map(p.parts.map((x): [string, string] => [x.code, x.ink]));
  for (const row of p.groups.flatMap((g) => g.rows)) {
    const ink = inks.get(row.code);
    assert.equal(row.ink, ink === undefined ? null : ink, `${row.code}: its dot is its part’s ink, none without a part`);
  }
  assert.deepEqual(p.groups.flatMap((g) => g.rows).filter((r) => r.ink === null).map((r) => r.code), ['4100', '8200', '6200'], 'income, a budget of 0 and no budget: no part, no dot');
  const b = cardOf(monthCardsOf(MAIN, MAY, BOTH), 'B');
  assert.deepEqual(b.parts.map((x) => [x.code, x.cents, x.ink]), [['5100', 80000, 'flight'], ['6100', 20000, 'stay'], ['8100', 15000, 'entertainment']], 'each card counts its own slots');
});

// ── M7 ────────────────────────────────────────────────────────────────────────

test('M7 THE COLUMN: a day picks its month’s column; a report of another year, or with no month columns, throws by name', () => {
  assert.deepEqual(ledgerOf(cardOf(monthCardsOf(MAIN, MAY, BOTH), 'P')).find(([c]) => c === '6100'), ['6100', '$500.00', '$210.00'], 'May');
  const april = cardOf(monthCardsOf(MAIN, '2031-04-03', BOTH), 'P');
  assert.deepEqual(ledgerOf(april), [['8100', '$1,500.00', '$1,500.00'], ['6100', '$400.00', '$390.00']], 'April: its own figures');
  assert.equal(monthCardsOf(MAIN, '2031-04-03', BOTH).title, 'April 2031.');
  throwsByName(() => monthCardsOf(MAIN, '2032-05-17', BOTH), 'no-month', 'another year');
  const dayView = responseOf(AS_OF, [PERSONAL], [{ key: 'mtd', kind: 'mtd', label: 'MTD', from: '2031-05-01', to: AS_OF, state: 'closed' }, { key: AS_OF, kind: 'day', label: 'Sat', from: AS_OF, to: AS_OF, state: 'closed' }]);
  throwsByName(() => monthCardsOf(dayView, AS_OF, BOTH), 'no-month', 'a DAY view has no month column');
});

// ── M8 ────────────────────────────────────────────────────────────────────────

test('M8 DRAWN: MonthCardsView over monthCardsOf’s answer — the classes of item 2, the rows in order, — for a blank figure, Net only with income, the dot only on a budgeted row, no Trade card', () => {
  const html = renderToStaticMarkup(createElement(MonthCardsView, { cards: monthCardsOf(MAIN, MAY, BOTH) }));
  assert.ok(html.startsWith('<section aria-label="The month" data-home-month-cards="true"><p class="ts-post-section__eyebrow">The month</p><h2 class="ts-post-section__title">May 2031.</h2><p class="ts-post-section__intro">Budget is what you planned. Actual is your books.</p><div class="ts-live"><div class="ts-post-costs">'), html.slice(0, 400));
  const cards = html.split('<div class="ts-post-card ts-post-card--stack" data-month-card="').slice(1);
  assert.deepEqual(cards.map((c) => c.slice(0, 1)), ['P', 'B'], 'two cards, P then B — no Trade card');
  assert.ok(!html.includes('data-month-card="T"') && !html.includes('>Trading<') && !html.includes('Holding Co'));
  const [p, b] = cards;
  assert.ok(p.startsWith('P"><p class="ts-post-card__label">Personal</p><p class="ts-post-rate">$2,290.00 <span class="ts-post-rate__unit">a month to break even</span></p><p class="ts-post-rate__note">income $1,200.00 · spent $1,870.00 of $2,290.00 so far · May 1–10</p>'), p.slice(0, 400));
  assert.ok(p.includes('<div class="ts-post-bar ts-post-bar--split" aria-hidden="true"><span class="ts-post-bar__part ts-post-ink--flight" style="flex-grow:150000"></span><span class="ts-post-bar__part ts-post-ink--stay" style="flex-grow:50000"></span><span class="ts-post-bar__part ts-post-ink--entertainment" style="flex-grow:7000"></span><span class="ts-post-bar__part ts-post-ink--meals" style="flex-grow:8000"></span><span class="ts-post-bar__part ts-post-ink--sleep" style="flex-grow:12000"></span><span class="ts-post-bar__part ts-post-ink--flight" style="flex-grow:2000"></span></div>'), 'the bar: a part per budgeted expense row, in drawn order');
  assert.ok(p.includes('<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--budget">Budget</p><p class="ts-live-ledger__col">Actual</p></div>'));
  assert.deepEqual([...p.matchAll(/<p class="(ts-post-card__label ts-live-ledger__label[^"]*)">([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]), [
    ['ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first', 'Income'], ['ts-post-card__label ts-live-ledger__label', 'Fixed'],
    ['ts-post-card__label ts-live-ledger__label', 'Living'], ['ts-post-card__label ts-live-ledger__label', 'Travel'], ['ts-post-card__label ts-live-ledger__label', 'Trading &amp; investment costs'],
  ]);
  const rows = [...p.matchAll(/<div class="ts-live-ledger__row"><p class="ts-live-ledger__type">(<span aria-hidden="true" class="ts-post-dot ts-post-ink--(\w+) mr-2 inline-block"><\/span>)?([^<]*)<\/p>/g)].map((m) => [m[3], m[2] === undefined ? null : m[2]]);
  assert.deepEqual(rows, [['Consulting fees', null], ['Rent', 'flight'], ['Phone', null], ['Groceries', 'stay'], ['Dining out', null], ['Transit', 'entertainment'], ['Rail passes', 'meals'], ['Ferries', 'sleep'], ['Broker fees', 'flight']], 'the rows in order; the dot only on a budgeted row');
  assert.ok(p.includes('<p class="ts-live-ledger__type">Dining out</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget ts-live-ledger__amount--none" aria-label="Budget —">—</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual $45.00">$45.00</p>'), '— for a blank figure, named by its column');
  assert.ok(p.includes('<div class="ts-live-ledger__row ts-live-ledger__row--whole"><p class="ts-live-ledger__type">Whole month</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget" aria-label="Budget $2,290.00">$2,290.00</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual $1,870.00">$1,870.00</p></div><div class="ts-live-ledger__row ts-live-ledger__row--whole"><p class="ts-live-ledger__type">Net</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget" aria-label="Budget $710.00">$710.00</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual -$670.00">-$670.00</p></div>'));
  assert.ok(b.includes('<p class="ts-live-ledger__type">Gross margin</p>') && b.indexOf('>Gross margin<') < b.indexOf('>Net<'), 'Business: Gross margin, then Net');
  const noIncome = renderToStaticMarkup(createElement(MonthCardsView, { cards: monthCardsOf(responseOf(AS_OF, [{ ...PERSONAL, rows: PERSONAL.rows.slice(2) }]), MAY, BOTH) }));
  assert.ok(noIncome.includes('>Whole month<') && !noIncome.includes('>Net<'), 'Personal’s Net only with income');
  const empty = renderToStaticMarkup(createElement(MonthCardsView, { cards: monthCardsOf(MAIN, '2031-06-15', BOTH) }));
  assert.ok(empty.includes('<p class="ts-post-rate">No budget this month</p><p class="ts-post-rate__note">nothing spent yet</p><p class="ts-post-card__text">Nothing planned or posted this month.</p>'), 'no unit, no bar, the words in place of the ledger');
  assert.ok(!empty.includes('ts-live-ledger__row') && !empty.includes('ts-post-bar'), 'no ledger and no bar on an empty card');
});

// ── S1 ────────────────────────────────────────────────────────────────────────

test('S1 BY SOURCE: AnswersClient mounts the cards once, in Suspense — COMPARE-01 (2026-12-11): under the compare cards, the host asking for [B] (first, both letters, until then); the host reads through Budget’s reader (STATEMENTS-01, 2026-12-20: neither — the statement card stands in the cards’ place, and the host reads nothing; as said until then; STATEMENTS-02, 2026-12-20: the statements stand there now, the compare cards mounted nowhere); the leaf is pure; BudgetReport keeps its 503 lines; globals.css as main holds it (PLANS-CASTLE-01, 2026-12-28: globals.css is 2,327 lines long — 131 more, the rules of the home page’s Financial Software section, every one of them below :1627; 2,196 until then)', () => {
  const answers = code(ANSWERS);
  assert.doesNotMatch(answers, /^import HomeMonthCards from '@\/components\/home\/HomeMonthCards';$/m, 'STATEMENTS-01 (2026-12-20): the cards are not imported'); // STATEMENTS-01 (2026-12-20): re-pointed — imported until then
  assert.match(whole(ANSWERS), /\nimport HomeStatements from '@\/components\/home\/HomeStatements';\n\/\/ STATEMENTS-02 \(Alex, 2026-12-20\): the statement card \(STATEMENTS-01; the month cards, MONTHCARDS-01, before it\)[^\n]*were imported on these lines/, 'STATEMENTS-02 (2026-12-20): the statements’ import, then a dated line where the statement card’s stood — naming STATEMENTS-01, and MONTHCARDS-01 before it'); // STATEMENTS-02 (2026-12-20): re-pointed — the statement card’s import, its comment naming STATEMENTS-01 and MONTHCARDS-01, until then. STATEMENTS-01 (2026-12-20): re-pointed — the cards’ import, its comment naming MONTHCARDS-01, until then
  assert.equal(answers.split('<HomeMonthCards />').length - 1, 0, 'STATEMENTS-01 (2026-12-20): not mounted'); // STATEMENTS-01 (2026-12-20): re-pointed — mounted once until then
  assert.match(answers, /<div className="mb-6 sm:mb-8" data-home-statements-mount>\s*<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>\s*<\/div>/, 'STATEMENTS-02 (2026-12-20): the statements, in their own Suspense boundary, in the cards’ wrapper'); // STATEMENTS-02 (2026-12-20): re-pointed — the statement card in data-home-statement-card-mount until then. STATEMENTS-01 (2026-12-20): re-pointed — the month cards in data-home-month-cards-mount until then
  const cardsAt = answers.indexOf('<HomeStatements />'); // STATEMENTS-02 (2026-12-20): re-pointed — '<HomeStatementCard />' until then. STATEMENTS-01 (2026-12-20): re-pointed — '<HomeMonthCards />' until then
  assert.ok(answers.indexOf('Profile read failed') > -1 && answers.indexOf('Profile read failed') < cardsAt && answers.indexOf('<header className="mb-5 sm:mb-6">') === -1 && answers.indexOf('data-answers') === -1, 'after the profile alert — HOME-CLEAR-01 (Alex, 2026-12-10): alone, THE ANSWERS’ header and the four answers gone (before them until then)');
  const host = code(HOST); assert.ok(answers.indexOf('<HomeCompareCards />') === -1 && cardsAt > answers.indexOf('Profile read failed') && !host.includes('monthCardsOf('), 'COMPARE-01 (Alex, 2026-12-11): the compare cards sit between the profile alert and the month cards, and the host asks the leaf for the Business card alone (STATEMENTS-01, 2026-12-20: the statement card under the compare cards, and the host asks the leaf for nothing; STATEMENTS-02, 2026-12-20: the compare cards mounted nowhere, the statements after the profile alert)'); // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards between the profile alert and the statement card until then. STATEMENTS-01 (2026-12-20): re-pointed — host.includes("monthCardsOf(read.data, day, ['B'])") until then
  assert.doesNotMatch(host, /from '@\/components\/budget\/BudgetReport'/, 'STATEMENTS-01 (2026-12-20): nothing of Budget’s reader'); // STATEMENTS-01 (2026-12-20): re-pointed — ReadWords, readBudget and Read imported until then
  assert.doesNotMatch(host, /reportQuery|from '@\/lib\/budget\/reportView'/, 'STATEMENTS-01 (2026-12-20): no report query'); // STATEMENTS-01 (2026-12-20): re-pointed — reportQuery imported until then
  assert.doesNotMatch(host, /\bfetch\(/, 'no fetch of its own');
  assert.equal(host.split('readBudget<BudgetReportResponse>(`/api/budget/report?${query}`)').length - 1, 0, 'STATEMENTS-01 (2026-12-20): no read'); // STATEMENTS-01 (2026-12-20): re-pointed — one read until then
  assert.doesNotMatch(host, /<ReadWords\b/, 'STATEMENTS-01 (2026-12-20): no read’s words'); // STATEMENTS-01 (2026-12-20): re-pointed — <ReadWords read={read} what="the month" /> until then
  const dayLine = 'const day = today === null ? null : dateParam !== null && isIsoDay(dateParam) ? dateParam : today;';
  assert.ok(!host.includes(dayLine) && code(MONTH_HOST).includes(dayLine), 'STATEMENTS-01 (2026-12-20): the host works out no day — HomeMonth keeps its own'); // STATEMENTS-01 (2026-12-20): re-pointed — the host’s day by HomeMonth’s own expression until then
  assert.ok(!host.includes('const year =') && !host.includes('const query ='), 'STATEMENTS-01 (2026-12-20): no year and no query'); // STATEMENTS-01 (2026-12-20): re-pointed — the year and the query by reportQuery until then
  const leaf = code(LEAF);
  for (const word of [/prisma/, /\bfetch\(/, /new Date/, /Date\.now/, /process\.env/, /\bReact\b/]) assert.doesNotMatch(leaf, word, `the leaf names ${word}`);
  for (const [file, body] of [[LEAF, leaf], [HOST, host]]) assert.doesNotMatch(body, /\|\|\s*0(?![.\d])|\?\?\s*0(?![.\d])/, `${file}: blank is not zero`);
  assert.match(leaf, /^import \{ functionalMoneyWords \} from '@\/lib\/books\/functionalCurrency';$/m, 'the books lane’s one formatter');
  assert.doesNotMatch(leaf, /formatCents|Intl\.|['"]USD['"]|\$\$\{/, 'nothing the books currency law refuses');
  assert.equal(lineCount(REPORT), 503);
  const report = whole(REPORT).split('\n');
  assert.ok(report[65].startsWith('export type Read<T> = // MONTHCARDS-01 (2026-12-10): exported'), report[65]);
  assert.equal(report[94], 'export async function readBudget<T>(url: string): Promise<Read<T>> {');
  assert.ok(report[92].includes("MONTHCARDS-01 (2026-12-10): exported — /home's month cards (home/HomeMonthCards.tsx) read the year report through it too"), report[92]);
  assert.ok(report[116].startsWith('export function ReadWords<T>({ read, what }: { read: Read<T>; what: string }) { // MONTHCARDS-01 (2026-12-10): exported'), report[116]);
  assert.equal(lineCount(GLOBALS), 2327);
  const css = whole(GLOBALS).split('\n');
  assert.ok(css[261].startsWith('.ts-live .ts-live-ledger__row { display: grid;'), css[261]);
  assert.equal(css[707], '.ts-post-dot { flex: none; width: 9px; height: 9px; border-radius: 999px; }', 'the dot has no display rule — the span carries inline-block');
  assert.ok(css[732].startsWith('.ts-post-costs { display: grid;'), css[732]);
  assert.doesNotMatch(code(GLOBALS), /month-card|monthcard/i, 'no new rule');
});
