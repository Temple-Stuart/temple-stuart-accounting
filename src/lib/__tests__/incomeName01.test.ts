/**
 * INCOMENAME-01 (Alex, 2026-12-22) — HOME'S FIRST STATEMENT CARD IS TITLED "Income statement": ONE NAME WITH BOOKS' OWN REPORTS.
 *
 * On /home the first card of every section — each Business book's, then yours — was titled "P&L" until this step; Books'
 * reports name the same statement Income Statement (src/components/dashboard/FinancialStatementsTab.tsx,
 * ThreeStatementSection.tsx, ThreeStatementAnalysisTab.tsx, CPAExport.tsx). Words only: one title and three wordings, all in
 * src/lib/home/homeStatements.ts — PNL_TITLE; `${book.name}'s income statement` and 'Your income statement', the names a
 * refusal of the statement opens with; and "— an income statement holds revenue 4000–4999 and costs 5000–9999", the closing
 * words of the refusal of a code no group holds. No identifier, file name, data- attribute, class, route or figure changes.
 *   N1 THE TITLE · N2 THE WORDINGS, RUN on the leaf · N3 BY SOURCE, comments stripped
 *
 * Made-up everything: the books and their names, the chart's codes and names, the Time tab's rows, the days and the cents.
 * This file pins this step's own words only (PINS-01).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code } from '../sourceText';
import { BOOK_WORDS, ONE_TIME_WORDS, PLANNED_WORD, type BookWord, type LedgerPlanRow, type LedgerSheetRow } from '../operations/ledger';
import type { CompareRead } from '../home/compareCards';
import type { HomeSpan } from '../home/homeDates';
import type { StatementLine } from '../home/statementCard';
import {
  HomeStatementsError, PNL_TITLE, llcProfitAndLossOf, yourProfitAndLossOf,
  type BookRef, type ProfitAndLoss, type SpanBook, type SpanStatementsRead,
} from '../home/homeStatements';
import { ProfitAndLossCard, type CardState } from '@/components/home/HomeStatementCard';
import { STATEMENT_TABS } from '@/components/home/HomeStatements'; // DASH-01 (2026-12-27): the title's seat now — the statement's button in its book's card

const LEAF = 'src/lib/home/homeStatements.ts';
const CARD = 'src/components/home/HomeStatementCard.tsx';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

// ── Made-up books, their lines, a span and the Time tab ──────────────────────

const SPAN: HomeSpan = { from: '2041-05-01', to: '2041-05-31' };
const FORGE: BookRef = { id: 'book-heron-forge', name: 'Heron forge', type: 'sole_prop' };
const LOOM: BookRef = { id: 'book-quill-loom', name: 'Quill loom', type: 'sole_prop' };
const HOME: BookRef = { id: 'book-heron-home', name: 'Heron home', type: 'personal' };
const KITE: BookRef = { id: 'book-kite-fund', name: 'Kite fund', type: 'trading' };
const LARK: BookRef = { id: 'book-lark-fund', name: 'Lark fund', type: 'trading' };
const BOOKS: readonly BookRef[] = [FORGE, HOME, KITE];

const line = (saved: string, name: string, cents: number): StatementLine => ({ code: saved, name, cents });
const spanBookOf = (book: BookRef, revenue: readonly StatementLine[], expenses: readonly StatementLine[]): SpanBook =>
  ({ id: book.id, name: book.name, type: book.type, revenue, expenses, equity: [], unclassified: [] });
const readOf = (books: readonly SpanBook[]): SpanStatementsRead => ({ from: SPAN.from, through: SPAN.to, books, cash_flows: [] });
const READ = readOf([
  spanBookOf(FORGE, [line('4150', 'Kiln sales', 182_500), line('4320', 'Glaze lessons', 41_000)], [line('5040', 'Clay stock', 36_200), line('6180', 'Kiln repairs', 12_750)]),
  spanBookOf(HOME, [line('4610', 'Odd jobs', 9_900)], [line('6220', 'Pantry', 21_400), line('7140', 'Ferry tickets', 8_800)]),
  spanBookOf(KITE, [line('4030', 'Kite gains', 15_500)], [line('5060', 'Kite fees', 1_200)]),
]);
/** READ with one more line in a book's revenue or its expenses. */
const withLine = (book: BookRef, side: 'revenue' | 'expenses', added: StatementLine): SpanStatementsRead =>
  readOf(READ.books.map((b) => (b.id !== book.id ? b : side === 'revenue' ? { ...b, revenue: [...b.revenue, added] } : { ...b, expenses: [...b.expenses, added] })));

const AT = '2041-05-07T10:00:00.000Z';
/** A plan line of the Time tab with no record, on the book and the account given. */
const planRow = (name: string, book: BookWord, account: string, accountName: string, cents: number): LedgerPlanRow => ({
  id: null, key: `routine_line:${name}:${AT}`, address: { kind: 'routine_line', id: name, instant: AT }, match: null,
  day: '2041-05-07', time: '10:00', place: null, book, location: null, segments: null, coa: { account, name: accountName },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: name, rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null,
  cents, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null,
  endDay: '2041-05-07', recurring: ONE_TIME_WORDS, frequency: null, covers: null, allDay: false, went: PLANNED_WORD,
});
const timeOf = (sheet: readonly LedgerSheetRow[]): CompareRead => ({ from: SPAN.from, to: SPAN.to, sheet });
const NO_ROWS = timeOf([]);

// ── N1 · THE TITLE ───────────────────────────────────────────────────────────

const drawn = (state: CardState<ProfitAndLoss>): string => renderToStaticMarkup(createElement(ProfitAndLossCard, { state }));

test('N1 THE TITLE — PNL_TITLE is "Income statement"; a made-up Business book’s card and the Personal card, each drawn, hold the h3 with those words once (DASH-01, 2026-12-27: re-pointed — each drawn holds no h3 and no title: the statement is a pane of its book’s one card, and the title is its button’s words there); neither drawn card holds "P&L"', () => {
  assert.equal(PNL_TITLE, 'Income statement');
  // DASH-01 (2026-12-27): the title stands on the statement's button in its book's card (HomeStatements.tsx STATEMENT_TABS), read from the leaf as before — dash01.test.ts draws the button.
  assert.deepEqual(STATEMENT_TABS.filter((tab) => tab.key === 'pnl').map((tab) => tab.title), [PNL_TITLE], 'the income statement’s button is worded by PNL_TITLE');
  const cards: readonly (readonly [string, ProfitAndLoss])[] = [
    [`${FORGE.name}’s card`, llcProfitAndLossOf({ book: FORGE, books: BOOKS, time: NO_ROWS, span: SPAN, read: READ })],
    ['the Personal card', yourProfitAndLossOf({ books: BOOKS, time: NO_ROWS, span: SPAN, read: READ })],
  ];
  for (const [label, pnl] of cards) {
    const html = drawn({ kind: 'ok', value: pnl });
    // DASH-01 (2026-12-27): re-pointed — a statement draws no h3 and no title of its own; until then: the h3 with the title, once (an h3 of the port's card title class, holding Income statement), and the title's words once, in its h3.
    assert.equal(count(html, '<h3'), 0, `${label}: no h3 of its own`);
    assert.equal(count(html, 'Income statement'), 0, `${label}: the title’s words are not drawn in the statement — they are its button’s`);
    for (const old of ['P&L', 'P&amp;L']) assert.equal(html.includes(old), false, `${label}: no ${old}`);
  }
});

// ── N2 · THE WORDINGS, RUN on the leaf ──────────────────────────────────────

/** The words every refusal of the class opens with, read from the class itself — not this step's. */
const OPENING = new HomeStatementsError('no-group', '').message;
/** A run's refusal, in its words: a HomeStatementsError — anything else thrown, or no refusal, fails the test. */
function refusalOf(run: () => ProfitAndLoss): string {
  try {
    run();
  } catch (error) {
    assert.ok(error instanceof HomeStatementsError, `a HomeStatementsError, not ${String(error)}`);
    return error.message;
  }
  return assert.fail('the run was not refused');
}
const llcRun = (books: readonly BookRef[], time: CompareRead, read: SpanStatementsRead) => (): ProfitAndLoss =>
  llcProfitAndLossOf({ book: FORGE, books, time, span: SPAN, read });
const yourRun = (books: readonly BookRef[], time: CompareRead, read: SpanStatementsRead) => (): ProfitAndLoss =>
  yourProfitAndLossOf({ books, time, span: SPAN, read });
/** The Time tab with one Trading row, and READ with a second Trading book. */
const TRADING_ROWS = timeOf([planRow('kite-plan', BOOK_WORDS.trading, 'T-4030', 'Kite gains', 12_000)]);
const WITH_LARK = readOf([...READ.books, spanBookOf(LARK, [line('4030', 'Lark gains', 7_000)], [])]);

test('N2 THE WORDINGS, RUN on the leaf — a made-up Business book with a code no group holds is refused in words that open "<its name>\'s income statement:" and end "— an income statement holds revenue 4000–4999 and costs 5000–9999"; Trading rows with two made-up Trading books are refused in words that open "Your income statement:"; no refusal either function gives holds "P&L"', () => {
  // A code no group holds, on the Business book: refused by the statement's name, closing on what it holds — and not refused without it.
  llcRun(BOOKS, NO_ROWS, READ)();
  const noGroup = refusalOf(llcRun(BOOKS, NO_ROWS, withLine(FORGE, 'revenue', line('3075', 'Odd capital', 5_000))));
  assert.ok(noGroup.startsWith(`${OPENING}Heron forge's income statement: `), noGroup);
  assert.ok(noGroup.endsWith('— an income statement holds revenue 4000–4999 and costs 5000–9999'), noGroup);

  // Trading rows with two Trading books: refused by your statement's name — with one Trading book, not refused.
  yourRun(BOOKS, TRADING_ROWS, READ)();
  const twoTrading = refusalOf(yourRun([...BOOKS, LARK], TRADING_ROWS, WITH_LARK));
  assert.ok(twoTrading.startsWith(`${OPENING}Your income statement: `), twoTrading);

  // Every refusal the two build on the statement's name, each run on made-up inputs: it opens with that name and holds no
  // "P&L". (The refusals built on no name of the statement — a Time tab read over other dates, a book one read holds and
  // the other does not, a total past whole cents — never held these words; N3 reads every string of the leaf.)
  const forge = "Heron forge's income statement";
  const yours = 'Your income statement';
  const cases: readonly (readonly [string, string, () => ProfitAndLoss])[] = [
    [forge, 'a books code no group holds', llcRun(BOOKS, NO_ROWS, withLine(FORGE, 'revenue', line('3075', 'Odd capital', 5_000)))],
    [forge, 'a Time tab code no group holds', llcRun(BOOKS, timeOf([planRow('odd-plan', BOOK_WORDS.sole_prop, 'B-3075', 'Odd capital', 5_000)]), READ)],
    [forge, 'a books code no rule reads', llcRun(BOOKS, NO_ROWS, withLine(FORGE, 'revenue', line('Q-17', 'Odd code', 5_000)))],
    [forge, 'a Time tab code no rule reads', llcRun(BOOKS, timeOf([planRow('odd-code', BOOK_WORDS.sole_prop, 'B-41X0', 'Odd code', 5_000)]), READ)],
    [forge, 'a revenue line in a cost range', llcRun(BOOKS, NO_ROWS, withLine(FORGE, 'revenue', line('6150', 'Odd refund', 5_000)))],
    [forge, 'an account named two ways', llcRun(BOOKS, NO_ROWS, withLine(FORGE, 'revenue', line('4150', 'Kiln fees', 5_000)))],
    [forge, 'an account past whole cents', llcRun(BOOKS, NO_ROWS, withLine(FORGE, 'revenue', line('4410', 'Half a cent', 0.5)))],
    [forge, 'Business rows with two Business books', llcRun([...BOOKS, LOOM], timeOf([planRow('kiln-plan', BOOK_WORDS.sole_prop, 'B-4150', 'Kiln sales', 150_000)]), readOf([...READ.books, spanBookOf(LOOM, [], [])]))],
    [yours, 'Trading rows with two Trading books', yourRun([...BOOKS, LARK], TRADING_ROWS, WITH_LARK)],
    [yours, 'Trading rows with no Trading book', yourRun([FORGE, HOME], TRADING_ROWS, readOf(READ.books.filter((b) => b.id !== KITE.id)))],
    [yours, 'a code no group holds', yourRun(BOOKS, NO_ROWS, withLine(HOME, 'expenses', line('3075', 'Odd capital', 5_000)))],
    [yours, 'a code no rule reads', yourRun(BOOKS, NO_ROWS, withLine(HOME, 'expenses', line('Q-17', 'Odd code', 5_000)))],
    [yours, 'an expense line in the revenue range', yourRun(BOOKS, NO_ROWS, withLine(HOME, 'expenses', line('4620', 'Odd refund', 5_000)))],
    [yours, 'an account named two ways', yourRun(BOOKS, NO_ROWS, withLine(HOME, 'expenses', line('6220', 'Groceries', 5_000)))],
    [yours, 'an account past whole cents', yourRun(BOOKS, NO_ROWS, withLine(HOME, 'expenses', line('6230', 'Half a cent', 0.5)))],
    [`${yours} (${KITE.name})`, 'a Trading book’s code no group holds', yourRun(BOOKS, NO_ROWS, withLine(KITE, 'revenue', line('3075', 'Odd capital', 5_000)))],
  ];
  for (const [opens, what, run] of cases) {
    const words = refusalOf(run);
    assert.ok(words.startsWith(`${OPENING}${opens}: `), `${what}: ${words}`);
    assert.equal(words.includes('P&L'), false, `${what}: ${words}`);
  }
});

// ── N3 · BY SOURCE, comments stripped ───────────────────────────────────────

test('N3 BY SOURCE, comments stripped — the leaf and the card hold no "P&L" in a string or a template; the card types no title of its own: its title is the leaf’s PNL_TITLE', () => {
  for (const file of [LEAF, CARD]) {
    const text = code(file);
    for (const old of ['P&L', 'P&amp;L']) assert.equal(text.includes(old), false, `${file}: no ${old} in its code`);
  }
  assert.doesNotMatch(code(CARD), /income statement/i, 'the card types no “Income statement” of its own — the words are the leaf’s');
});
