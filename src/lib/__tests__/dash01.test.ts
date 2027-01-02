/**
 * DASH-01 (Alex, 2026-12-27) — THE DASHBOARD, FIRST STEP OF THE NEW DESIGN: ITS NAME, ITS WIDTH, AND EACH BOOK'S THREE
 * STATEMENTS IN ONE CARD.
 *
 * The page at /home is named Dashboard, by one constant in a leaf that imports nothing (src/lib/home/homeName.ts); the rail
 * prints it as its first row's words and as that row's title. The page's main is 1,440px wide at most. A book's section is
 * its name — an h2 beside a thin rule — and ONE card: three buttons, each worded by its statement's own title, over one
 * statement at a time, the income statement first; all three stay mounted and the two not picked are hidden. A statement is
 * a pane of that card: no box and no h3 of its own, its first column headed Account. An income statement's third money head
 * is Variance, a variance wears its sign, and one line under the statement says how it reads. A cash flow's rows stand on
 * one sheet of columns, set once, a month never narrower than what it holds. The look is twenty-seven rules on the ledger's
 * last line of src/app/globals.css and ten tokens on :root's radius line.
 * DASH-07 (2027-01-01): re-pointed in place — the page draws one card of statements (src/components/home/HomeReport.tsx) where it
 * drew a section for each book; the sections are drawn here by StatementsSectionView itself, under the live root.
 *   K1 THE NAME · K2 THE WIDTH · K3 A BOOK'S CARD, DRAWN · K4 THE BUTTONS, PRESSED · K5 THE INCOME STATEMENT ·
 *   K6 THE BALANCE SHEET AND THE CASH FLOW · K7 THE RULES
 *
 * Made-up everything: the books and their names, the accounts, the days, the cents and the words of every figure. No read,
 * no clock, no network. This file pins this step's own lines (PINS-01); what another step made is read by its constant and
 * never typed here — a statement's title, the two money heads the trip page gave, the reading line's class.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments, functionBody } from '../sourceText';
import { ANSWERS_HOME } from '../answers';
import * as homeName from '../home/homeName';
import { HOME_NAME } from '../home/homeName';
import { HOME_PAGE_NAMES, homeMenuNameOf } from '../home/dashboardPages'; // DASH-10 (2027-01-02): and the leaf's words for a row of the menu
import { BALANCE_SHEET_TITLE, PERSONAL_EYEBROW, type BalanceSheetCard, type BalanceSheetCardRow } from '../home/balanceSheetCard';
import { CASH_FLOW_TITLE, PNL_TITLE, type CashFlow, type CashFlowFigure, type CashFlowRow, type PnlItem, type PnlRow, type ProfitAndLoss } from '../home/homeStatements';
import type { MonthCardAmount } from '../home/monthCards';
import * as statementCard from '../home/statementCard';
import { ACCOUNT_HEAD_WORDS, STATEMENT_HEADS, VARIANCE_NOTE_WORDS, VARIANCE_WORDS } from '../home/statementCard';
import { LEDGER_LOADING_WORDS } from '../operations/ledger';
import Rail from '@/components/shell/Rail';
import { RailStateProvider } from '@/components/shell/RailState';
import { BalanceSheetCardView, type BalanceSheetView } from '@/components/home/HomeBalanceSheets';
import { CashFlowCard, PNL_COLUMNS, ProfitAndLossCard, READING, REFUSED, cashFlowColumnsOf, type CardState } from '@/components/home/HomeStatementCard';
import { STATEMENT_TABS, STATEMENT_TABS_LABEL, StatementsSectionView, type StatementTab, type StatementsSection } from '@/components/home/HomeStatements';

const NAME_LEAF = 'src/lib/home/homeName.ts';
const RAIL = 'src/components/shell/Rail.tsx';
const PAGES_LEAF = 'src/lib/home/dashboardPages.ts';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const HOST = 'src/components/home/HomeStatements.tsx';
const CARDS = 'src/components/home/HomeStatementCard.tsx';
const SHEET_VIEW = 'src/components/home/HomeBalanceSheets.tsx';
const GLOBALS = 'src/app/globals.css';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
/** Every class an html wears, each token once per time it is worn. */
const classesIn = (html: string): string[] => [...html.matchAll(/ class="([^"]*)"/g)].flatMap((m) => m[1].split(' '));

// ── Made-up books and their statements ───────────────────────────────────────

const amount = (cents: number | null, text: string): MonthCardAmount => ({ cents, text });
/** A blank: no cents, and made-up words for it. */
const NONE = amount(null, 'n/a');

/** What a figure wears, by its column — and a variance by its sign. */
const BUDGET = 'ts-live-ledger__amount ts-live-ledger__amount--budget';
const ACTUAL = 'ts-live-ledger__amount ts-live-ledger__amount--actual';
const LEVEL = 'ts-live-ledger__amount';
const UP = 'ts-live-ledger__amount ts-live-ledger__amount--up';
const DOWN = 'ts-live-ledger__amount ts-live-ledger__amount--down';
const BLANK = ' ts-live-ledger__amount--none';

/** A made-up income statement, line by line: a heading alone, or a row — its name, its three figures, whether it is a whole row, and the three classes its figures are to wear. */
type MadeUpLine =
  | { readonly label: string }
  | { readonly name: string; readonly whole: boolean; readonly budget: MonthCardAmount; readonly actual: MonthCardAmount; readonly versus: MonthCardAmount; readonly wears: readonly [string, string, string] };
const PNL_LINES: readonly MadeUpLine[] = [
  { label: 'Made at the wheel' },
  { name: 'Throwing lessons', whole: false, budget: amount(40_000, '$400.00'), actual: amount(46_000, '$460.00'), versus: amount(6_000, '$60.00'), wears: [BUDGET, ACTUAL, UP] },
  { name: 'Clay seconds', whole: false, budget: amount(20_000, '$200.00'), actual: amount(15_500, '$155.00'), versus: amount(-4_500, '-$45.00'), wears: [BUDGET, ACTUAL, DOWN] },
  { name: 'Studio hire', whole: false, budget: amount(9_000, '$90.00'), actual: amount(9_000, '$90.00'), versus: amount(0, '$0.00'), wears: [BUDGET, ACTUAL, LEVEL] },
  { name: 'Odd fairs', whole: false, budget: NONE, actual: amount(1_200, '$12.00'), versus: NONE, wears: [BUDGET + BLANK, ACTUAL, LEVEL + BLANK] },
  { name: 'Tile offcuts', whole: false, budget: amount(1_000, '$10.00'), actual: amount(1_001, '$10.01'), versus: amount(1, '$0.01'), wears: [BUDGET, ACTUAL, UP] },
  { name: 'Slip samples', whole: false, budget: amount(1_000, '$10.00'), actual: amount(999, '$9.99'), versus: amount(-1, '-$0.01'), wears: [BUDGET, ACTUAL, DOWN] },
  { name: 'Kiln refunds', whole: false, budget: amount(-5_000, '-$50.00'), actual: amount(-7_500, '-$75.00'), versus: amount(-2_500, '-$25.00'), wears: [BUDGET, ACTUAL, DOWN] },
  { name: 'All made', whole: true, budget: amount(66_000, '$660.00'), actual: amount(66_200, '$662.00'), versus: amount(200, '$2.00'), wears: [BUDGET, ACTUAL, UP] },
  { label: 'Spent on the kiln' },
  { name: 'Wheel repairs', whole: false, budget: amount(12_000, '$120.00'), actual: amount(0, '$0.00'), versus: amount(12_000, '$120.00'), wears: [BUDGET, ACTUAL, UP] },
  { name: 'Shelf rent', whole: false, budget: amount(0, '$0.00'), actual: amount(300, '$3.00'), versus: amount(-300, '-$3.00'), wears: [BUDGET, ACTUAL, DOWN] },
  { name: 'Left over', whole: true, budget: amount(54_000, '$540.00'), actual: amount(65_900, '$659.00'), versus: amount(11_900, '$119.00'), wears: [BUDGET, ACTUAL, UP] },
];
const pnlRowOf = (line: Exclude<MadeUpLine, { readonly label: string }>): PnlRow => ({ key: `row ${line.name}`, name: line.name, budget: line.budget, actual: line.actual, versus: line.versus, months: [], opens: [], books: [] }); // DASH-04 (2026-12-27): re-pointed — a row holds its months too, none on a statement asked for no month; the field was not there until then
const PNL: ProfitAndLoss = {
  key: 'book-larkspur',
  // No span and no books line behind a row: nothing here opens, so nothing here reads.
  span: null, months: [], // DASH-04 (2026-12-27): re-pointed — a statement holds its months' heads too, none here; the field was not there until then
  items: PNL_LINES.map((line): PnlItem => ('label' in line ? { kind: 'label', key: `label ${line.label}`, name: line.label } : { kind: line.whole ? 'total' : 'line', row: pnlRowOf(line) })),
};

const sheetRow = (name: string, first: MonthCardAmount | null, second: MonthCardAmount): BalanceSheetCardRow => ({ key: `row ${name}`, name, first, second });
/** A made-up balance sheet card of two days, or (`two` false) of one — its first figures none. */
const sheetCardOf = (two: boolean): BalanceSheetCard => {
  const first = (cents: number, text: string): MonthCardAmount | null => (two ? amount(cents, text) : null);
  return {
    key: 'book-larkspur',
    title: BALANCE_SHEET_TITLE,
    groups: [
      { name: 'WHAT THE POTTERY HOLDS', rows: [sheetRow('Till float', first(30_000, '$300.00'), amount(42_000, '$420.00')), sheetRow('Clay on the shelf', first(18_000, '$180.00'), amount(16_500, '$165.00'))], total: sheetRow('Held in all', first(48_000, '$480.00'), amount(58_500, '$585.00')) },
      { name: 'WHAT THE POTTERY OWES', rows: [sheetRow('Kiln loan', first(20_000, '$200.00'), amount(19_000, '$190.00'))], total: null },
    ],
    bottom: sheetRow('Left to the potter', first(28_000, '$280.00'), amount(39_500, '$395.00')),
  };
};
const TWO_DAYS: BalanceSheetView = { heads: { first: 'Jun 30, 2044', second: 'Jul 31, 2044' }, card: sheetCardOf(true) };
const ONE_DAY: BalanceSheetView = { heads: { first: null, second: 'Aug 2, 2044' }, card: sheetCardOf(false) };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A made-up cash flow of that many heads: one month alone, or its months and then one head for them all. Its third row opens into two. */
function flowOf(heads: number): CashFlow {
  const names = heads === 1 ? [MONTHS[0]] : [...MONTHS.slice(0, heads - 1), 'The whole span'];
  assert.equal(names.length, heads, `a made-up cash flow of ${heads} heads`);
  const held = (i: number): CashFlowFigure => ({ cents: 50_000 + i * 1_000, text: `held ${500 + i * 10}`, tone: null });
  const came = (i: number): CashFlowFigure => ({ cents: 2_000 + i * 100, text: `in ${20 + i}`, tone: 'in' });
  const went = (i: number): CashFlowFigure => ({ cents: -(1_000 + i * 100), text: `out ${10 + i}`, tone: 'out' });
  const row = (name: string, whole: boolean, figure: (i: number) => CashFlowFigure, opens: readonly CashFlowRow[] = []): CashFlowRow => ({ key: `row ${name}`, name, whole, figures: names.map((_, i) => figure(i)), opens });
  return {
    key: 'book-larkspur',
    heads: names,
    nothing: null,
    rows: [
      row('Till at the open', false, held),
      row('Sales banked', false, came),
      row('Other moves', false, went, [row('Kiln loan paid', false, went), row('Potter topped up', false, came)]),
      row('Till at the close', true, held),
    ],
  };
}
const NOTHING_WORDS = 'No till is tied to this made-up book';
const NO_FLOW: CashFlow = { key: 'book-larkspur', heads: [], rows: [], nothing: NOTHING_WORDS };

const ok = <T,>(value: T): CardState<T> => ({ kind: 'ok', value });
/** A Business book's section and Personal's, each its three statements read and drawn. */
const LLC: StatementsSection = { key: 'book-larkspur', kind: 'llc', chip: 'Larkspur pottery', pnl: ok(PNL), cashFlow: ok(flowOf(4)), balanceSheet: ok(TWO_DAYS) };
const YOURS: StatementsSection = { key: 'personal', kind: 'personal', chip: PERSONAL_EYEBROW, pnl: ok({ ...PNL, key: 'personal' }), cashFlow: ok(NO_FLOW), balanceSheet: ok(ONE_DAY) };

const drawnPnl = (state: CardState<ProfitAndLoss>): string => renderToStaticMarkup(createElement(ProfitAndLossCard, { state }));
const drawnSheet = (state: StatementsSection['balanceSheet']): string => renderToStaticMarkup(createElement(BalanceSheetCardView, { state })); // DASH-05 (2026-12-27): re-pointed — a CardState<BalanceSheetView> until then: a section's balance sheet may be one by month
const drawnFlow = (state: StatementsSection['cashFlow']): string => renderToStaticMarkup(createElement(CashFlowCard, { state })); // DASH-05 (2026-12-27): re-pointed — a CardState<CashFlow> until then: a section's cash flow may be one by month
/** A section's three statements, each drawn alone — what its three panes are to hold. */
const alone = (section: StatementsSection): Record<StatementTab, string> => ({ pnl: drawnPnl(section.pnl), 'balance-sheet': drawnSheet(section.balanceSheet), 'cash-flow': drawnFlow(section.cashFlow) });

// ── A section, as drawn ──────────────────────────────────────────────────────

interface DrawnTab { readonly key: string; readonly title: string; readonly wears: string; readonly pressed: string }
interface DrawnPane { readonly key: string; readonly hidden: boolean; readonly holds: string }
/** `named` is the name as drawn: its tag, the kind it carries, its words. */
interface DrawnSection { readonly label: string; readonly kind: string; readonly named: readonly [string, string, string]; readonly card: string; readonly group: string; readonly tabs: readonly DrawnTab[]; readonly panes: readonly DrawnPane[] }
const TAB = /^<button type="button" class="([^"]*)" aria-pressed="([^"]*)" data-statements-tab="([^"]*)">([^<]*)<\/button>/;
const PANE = /^<div( hidden="")? data-statements-pane="([^"]*)">/;
/** One drawn section read from its first character to its last, nothing skipped: the section, its name beside its rule, the card, the row of buttons, then the panes — each to its own closing tag. */
function drawnSectionOf(html: string): DrawnSection {
  let rest = html;
  const take = (pattern: RegExp, what: string): RegExpExecArray => {
    const m = pattern.exec(rest);
    if (m === null || m.index !== 0) return assert.fail(`${what} — not at: ${rest.slice(0, 200)}`);
    rest = rest.slice(m[0].length);
    return m;
  };
  const section = take(/^<section aria-label="([^"]*)" class="[^"]*" data-statements-section="([^"]*)">/, 'the section opens as it did');
  const named = take(/^<div class="ts-live-dash__heading"><(\w+) class="ts-live-dash__name" data-statements-chip="([^"]*)">([^<]*)<\/\1><span class="ts-live-dash__rule" aria-hidden="true"><\/span><\/div>/, 'its name beside its rule');
  const card = take(/^<div class="ts-live-dash" data-statements-card="([^"]*)">/, 'then the card, naming the statement it shows');
  const group = take(/^<div class="ts-live-dash__tabs" role="group" aria-label="([^"]*)">/, 'the row of buttons, a named group');
  const tabs: DrawnTab[] = [];
  while (TAB.test(rest)) {
    const m = take(TAB, 'a button');
    tabs.push({ key: m[3], title: m[4], wears: m[1], pressed: m[2] });
  }
  take(/^<\/div>/, 'the row closes on its last button');
  const pieces = rest.split(/(?=<div(?: hidden="")? data-statements-pane=")/);
  const panes = pieces.map((piece, i): DrawnPane => {
    const open = PANE.exec(piece) ?? assert.fail(`a pane — not at: ${piece.slice(0, 120)}`);
    const close = i === pieces.length - 1 ? '</div></div></section>' : '</div>';
    assert.ok(piece.endsWith(close), `${open[2]}: the pane closes${i === pieces.length - 1 ? ', then the card and the section — nothing after the last pane' : ''}`);
    return { key: open[2], hidden: open[1] !== undefined, holds: piece.slice(open[0].length, piece.length - close.length) };
  });
  return { label: section[1], kind: section[2], named: [named[1], named[2], named[3]], card: card[1], group: group[1], tabs, panes };
}
/** A drawn section with that statement picked: its name an h2; the card names the statement, its button alone is on and pressed, the other two panes are hidden — and every pane holds its statement whole. */
const sectionShowing = (section: StatementsSection, picked: StatementTab): DrawnSection => {
  const held = alone(section);
  return {
    label: section.chip,
    kind: section.kind,
    named: ['h2', section.kind, section.chip],
    card: picked,
    group: STATEMENT_TABS_LABEL,
    tabs: [
      { key: 'pnl', title: PNL_TITLE, wears: picked === 'pnl' ? 'ts-live-dash__tab ts-live-dash__tab--on' : 'ts-live-dash__tab', pressed: String(picked === 'pnl') },
      { key: 'balance-sheet', title: BALANCE_SHEET_TITLE, wears: picked === 'balance-sheet' ? 'ts-live-dash__tab ts-live-dash__tab--on' : 'ts-live-dash__tab', pressed: String(picked === 'balance-sheet') },
      { key: 'cash-flow', title: CASH_FLOW_TITLE, wears: picked === 'cash-flow' ? 'ts-live-dash__tab ts-live-dash__tab--on' : 'ts-live-dash__tab', pressed: String(picked === 'cash-flow') },
    ],
    panes: [
      { key: 'pnl', hidden: picked !== 'pnl', holds: held.pnl },
      { key: 'balance-sheet', hidden: picked !== 'balance-sheet', holds: held['balance-sheet'] },
      { key: 'cash-flow', hidden: picked !== 'cash-flow', holds: held['cash-flow'] },
    ],
  };
};
/** The card of a drawn section alone — what a press changes: the statement it names, its buttons, its panes. */
const cardOf = ({ card, group, tabs, panes }: DrawnSection): Pick<DrawnSection, 'card' | 'group' | 'tabs' | 'panes'> => ({ card, group, tabs, panes });

// ── A component, run under a dispatcher that keeps its one state ─────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const internals = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/**
 * A component run as a function under a dispatcher that keeps ONE state across runs (statements02.test.ts driveLine's way)
 * and knows no other hook: an effect, a ref, a memo or a context throws, and a second state is counted. `firsts` is the
 * first value the component hands its state, run by run.
 */
function keeping<P>(component: (props: P) => React.ReactNode, props: P): { readonly run: () => React.ReactNode; readonly held: () => unknown; readonly firsts: unknown[] } {
  let held: unknown;
  let set = false;
  const firsts: unknown[] = [];
  const run = (): React.ReactNode => {
    let states = 0;
    const dispatcher = {
      useState: (first: unknown) => {
        states += 1;
        firsts.push(first);
        if (!set) { held = first; set = true; }
        return [held, (next: unknown) => { held = typeof next === 'function' ? (next as (was: unknown) => unknown)(held) : next; }];
      },
    };
    const prev = internals.current;
    internals.current = dispatcher;
    let drawn: React.ReactNode;
    try { drawn = component(props); } finally { internals.current = prev; }
    assert.equal(states, 1, 'one state, and no other hook');
    return drawn;
  };
  return { run, held: () => held, firsts };
}

// ── K1 · THE NAME ────────────────────────────────────────────────────────────

/** The rail as Next renders it on a page: the pathname context and the rail's own state provider, nothing else (homeClear01.test.ts's way). */
const railAt = (pathname: string): string => renderToStaticMarkup(
  createElement(PathnameContext.Provider, { value: pathname }, createElement(RailStateProvider, null, createElement(Rail, {}))),
);

test('K1 THE NAME — the page at /home is named Dashboard, by one constant in a leaf that imports nothing; the rail reads it by an import of its own (DASH-09, 2027-01-02: re-pointed — through the names of the Dashboard’s pages, whose first it is) and prints it as its first row’s words and as that row’s title — the title only while the rail is folded, the words always, hidden by the stylesheet while it is (FRAME-01, 2026-12-29: re-pointed — the title always and the words only when it was open, until then); drawn on the page itself and on another, the row says Dashboard and Home is printed no more; the address is /home still', () => {
  assert.equal(HOME_NAME, 'Dashboard');
  // THE LEAF: its whole code is the one constant — no import, nothing else exported.
  const leaf = code(NAME_LEAF);
  assert.equal(leaf.trim(), "export const HOME_NAME = 'Dashboard';", 'the leaf’s whole code');
  assert.doesNotMatch(leaf, /\bimport\b|\brequire\s*\(|\bfrom\s*['"`]/, 'it imports nothing: the rail, on every page, reads it');
  assert.deepEqual(Object.keys(homeName), ['HOME_NAME'], 'and exports the name alone');
  // THE RAIL, by source: the name read from the leaf — its words on the row always, its title while the rail is folded.
  const rail = code(RAIL);
  // DASH-09 (2027-01-02): re-pointed — the rail has a row for each page under the Dashboard, and reads every row's name through HOME_PAGE_NAMES
  // (src/lib/home/dashboardPages.ts), whose first is the leaf's own constant; it imported HOME_NAME itself, and read it three times, until then.
  assert.equal(count(code(PAGES_LEAF), "import { HOME_NAME } from '@/lib/home/homeName';"), 1, 'by an import of its own: the names of the pages read the leaf');
  assert.equal(count(code(PAGES_LEAF), '  dashboard: HOME_NAME,'), 1, 'the first of the names is the leaf’s');
  assert.equal(HOME_PAGE_NAMES.dashboard, HOME_NAME, 'and the Dashboard’s row is named by it');
  // DASH-10 (2027-01-02): re-pointed — the menu has a row for your travel, whose words are not its page's name, so the rail reads each row's name through
  // homeMenuNameOf, the leaf's words for a row; it read HOME_PAGE_NAMES itself, three times, until then. The leaf's own line of it is held below: every
  // row but that one is named by its page's name, so the Dashboard's row is the leaf's constant still.
  assert.equal(count(rail, "import { BOOKS_MENU_PAGES, BOOKS_MENU_WORDS, homeMenuNameOf, type HomePage } from '@/lib/home/dashboardPages';"), 1, 'the rail reads the names');
  assert.equal(count(rail, 'title={open ? undefined : homeMenuNameOf(page)}'), 1, 'the row’s title — all a folded rail has to name the row by'); // FRAME-01 (2026-12-29): re-pointed — on the row while the rail is folded alone; title={HOME_NAME}, always, until then
  assert.equal(count(rail, '<span>{homeMenuNameOf(page)}</span>'), 1, 'the row’s words'); // FRAME-01 (2026-12-29): re-pointed — drawn always, hidden by the stylesheet while the rail is folded; drawn only while it was open, in a class of its own, until then
  assert.deepEqual([count(rail, 'homeMenuNameOf'), count(rail, 'HOME_PAGE_NAMES')], [3, 0], 'read three times: the import, the title, the words — and the names themselves no more');
  assert.equal(count(code(PAGES_LEAF), 'export const homeMenuNameOf = (page: HomePage): string => (page === TRAVEL_PAGE ? TRAVEL_MENU_WORDS : HOME_PAGE_NAMES[page]);'), 1, 'the leaf’s own line: a row is named by its page’s name, but the one of your travel');
  assert.equal(homeMenuNameOf('dashboard'), HOME_NAME, 'so the Dashboard’s row is named by the leaf’s constant');
  assert.equal(count(rail, 'HOME_NAME'), 0, 'and the leaf’s constant by no other way');
  assert.doesNotMatch(rail, />\s*Home\s*<|title="Home/, 'Home is typed no more');
  // THE RAIL, drawn — on the page itself and on a made-up other.
  assert.equal(ANSWERS_HOME, '/home', 'the address is /home still');
  for (const pathname of [ANSWERS_HOME, '/nowhere-in-particular']) {
    const html = railAt(pathname);
    const rows = [...html.matchAll(/<a ([^>]*\bdata-home-page-link="dashboard"[^>]*)>(.*?)<\/a>/g)]; // DASH-09 (2027-01-02): re-pointed — the row is the one link to a page, marked by the page it opens; it wore a mark of the rail's own until then, which its group wears now
    assert.equal(rows.length, 1, `${pathname}: one first row`);
    const [row, attrs, inner] = rows[0];
    assert.doesNotMatch(attrs, /\btitle=/, `${pathname}: no title while the rail is open and its words are read`); // FRAME-01 (2026-12-29): re-pointed — its title said its name, open or folded, until then
    assert.match(attrs, /\bhref="\/home"/, `${pathname}: its door, /home still`);
    assert.equal(attrs.includes('aria-current="page"'), pathname === ANSWERS_HOME, `${pathname}: marked as the page only on the page`);
    assert.ok(inner.endsWith('<span>Dashboard</span>'), `${pathname}: its words — ${inner}`); // FRAME-01 (2026-12-29): re-pointed — the row's own class says how the words look; the span wore the class font-semibold until then
    assert.equal(count(row, 'Dashboard'), 1, `${pathname}: the row says it once — its words`); // FRAME-01 (2026-12-29): re-pointed — twice, its title and its words, until then
    assert.equal(row.includes('Home'), false, `${pathname}: the row says Home no more`);
    assert.doesNotMatch(html, />Home<|title="Home\b/, `${pathname}: nor is Home any row’s words or title`);
  }
});

// ── K2 · THE WIDTH ───────────────────────────────────────────────────────────

test('K2 THE WIDTH — the page’s one main wears the frame’s page class: its class, whole — its width and its gutters the stylesheet’s (FRAME-01, 2026-12-29: re-pointed — 1,440px wide at most, typed on it, until then), the old widths named nowhere in the page’s code', () => {
  const page = code(ANSWERS);
  assert.deepEqual([...page.matchAll(/<main className="([^"]*)"/g)].map((m) => m[1]), ['fr-page'], 'the main’s class, whole'); // FRAME-01 (2026-12-29): re-pointed — src/components/shell/frame.css says its width and its gutters; max-w-[1440px] mx-auto w-full min-w-0 px-4 lg:px-8 py-6 sm:py-8 until then
  assert.equal(count(page, '<main'), 1, 'one main');
  assert.deepEqual([count(page, 'max-w-7xl'), count(page, 'max-w-[1440px]')], [0, 0], 'the old widths, 1,280px and 1,440px, are gone from the page'); // FRAME-01 (2026-12-29): re-pointed — the first alone until then
});

// ── K3 · A BOOK'S CARD, DRAWN ────────────────────────────────────────────────

test('K3 A BOOK’S CARD, DRAWN — in a Business book’s section and in Personal’s: the name’s h2 beside its rule; then the card — three buttons in order, each its statement’s own title, the first on and pressed — over three panes in the same order, the two not picked hidden and every one holding its statement whole; your own section is named Personal; no h3, no box of a statement’s own, no chip, no grid and no sides', () => {
  assert.equal(PERSONAL_EYEBROW, 'Personal', 'your own section’s name');
  assert.deepEqual(STATEMENT_TABS, [{ key: 'pnl', title: PNL_TITLE }, { key: 'balance-sheet', title: BALANCE_SHEET_TITLE }, { key: 'cash-flow', title: CASH_FLOW_TITLE }], 'the three, in their order, each by its statement’s own title');
  assert.equal(new Set(STATEMENT_TABS.map((tab) => tab.title)).size, 3, 'three titles, each its own');
  assert.equal(STATEMENT_TABS_LABEL, 'Statements');
  const html = renderToStaticMarkup(createElement('div', { className: 'ts-live' }, [LLC, YOURS].map((section) => createElement(StatementsSectionView, { key: section.key, section })))); // DASH-07 (2027-01-01): re-pointed — each section by its own view under the live root; the page's view, which drew them there, until then
  // THE ROOT is the live one the card's rules begin at, and holds the two sections and nothing else.
  const root = /^<div class="ts-live"[^>]*>/.exec(html) ?? assert.fail(`the statements stand under the live root — ${html.slice(0, 120)}`);
  assert.ok(html.endsWith('</section></div>'), 'and the root closes on its last section');
  const sections = html.slice(root[0].length, html.length - '</div>'.length).split(/(?=<section )/);
  assert.equal(sections.length, 2, 'a section for each book');
  // EACH SECTION, read whole: its name, its card, its buttons, its panes.
  assert.deepEqual(sections.map(drawnSectionOf), [sectionShowing(LLC, 'pnl'), sectionShowing(YOURS, 'pnl')], 'each section: its name an h2 beside its rule; its card on the income statement; three buttons in order, the first on and pressed; three panes in order, the two not picked hidden, each holding its statement whole');
  assert.ok(html.includes('<h2 class="ts-live-dash__name" data-statements-chip="llc">Larkspur pottery</h2>'), 'the Business book’s own name');
  assert.ok(html.includes('<h2 class="ts-live-dash__name" data-statements-chip="personal">Personal</h2>'), 'and Personal');
  // The picked pane is not hidden and the two others are, by the attribute a browser hides by.
  assert.equal(count(html, '<div data-statements-pane="pnl">'), 2);
  assert.equal(count(html, '<div hidden="" data-statements-pane="balance-sheet">'), 2);
  assert.equal(count(html, '<div hidden="" data-statements-pane="cash-flow">'), 2);
  // WHAT LEFT: a statement's own title and box, the chip, the grid.
  assert.equal(count(html, '<h3'), 0, 'no h3: a statement’s title is its button’s');
  assert.equal(count(html, '<h2'), 2, 'an h2 for each book’s name, and no other');
  const worn = classesIn(html);
  for (const gone of ['ts-post-card', 'ts-post-card--stack', 'ts-post-card__title']) assert.ok(!worn.includes(gone), `no box of a statement’s own: ${gone}`);
  assert.ok(!worn.some((cls) => cls.includes('grid-cols') || cls === 'rounded-full' || cls.startsWith('bg-[')), 'no grid of two columns, no chip’s pill, no colour typed in a class');
  assert.doesNotMatch(html, /data-statements-grid|data-statements-side/, 'no grid, no sides');
  assert.equal(count(html, '<p class="ts-live-dash__name"'), 0, 'a book’s name is a heading, never a paragraph');
  // The host types no colour of its own and keeps no chip constant.
  const host = code(HOST);
  assert.doesNotMatch(host, /#[0-9a-fA-F]{3,8}\b|\bCHIP\b|CHIP_LLC|CHIP_PERSONAL|bg-\[/, 'the three chip constants, and the typed green, are gone');
});

// ── K4 · THE BUTTONS, PRESSED ────────────────────────────────────────────────

test('K4 THE BUTTONS, PRESSED — the section view holds one state, the income statement at first; each press shows its statement and hides the other two, its button on and pressed and the card naming it; a pressed button pressed again changes nothing; all three statements are drawn, each whole, in the same three seats after every press — so a line opened on one is still open when its button is pressed again; the view keeps nothing in storage or the address and runs no effect', () => {
  const view = keeping(StatementsSectionView, { section: LLC });
  let tree = view.run();
  assert.equal(view.held(), 'pnl', 'the income statement at first');
  /** The view's own elements as it returns them: its buttons, and the three seats with what sits in each. */
  const seatsOf = (node: React.ReactNode): { readonly buttons: readonly El[]; readonly seats: readonly (readonly [string | null, unknown, boolean, unknown])[] } => {
    const els = elementsIn(node);
    return {
      buttons: els.filter((el) => el.type === 'button'),
      seats: els.filter((el) => el.type === 'div' && 'data-statements-pane' in el.props).map((el) => [el.key, el.props['data-statements-pane'], el.props.hidden === true, (el.props.children as El).type] as const),
    };
  };
  const check = (picked: StatementTab, when: string): void => {
    assert.equal(view.held(), picked, `${when}: the state is ${picked}`);
    assert.deepEqual(cardOf(drawnSectionOf(renderToStaticMarkup(tree as React.ReactElement))), cardOf(sectionShowing(LLC, picked)), `${when}: the card shows ${picked} and hides the other two, every statement drawn whole`);
    // THE SAME THREE SEATS, run after run: the same key, the same component — what React keeps mounted, and so keeps the state of.
    assert.deepEqual(seatsOf(tree).seats, [
      ['pnl', 'pnl', picked !== 'pnl', ProfitAndLossCard],
      ['balance-sheet', 'balance-sheet', picked !== 'balance-sheet', BalanceSheetCardView],
      ['cash-flow', 'cash-flow', picked !== 'cash-flow', CashFlowCard],
    ], `${when}: three seats, each its own statement’s`);
  };
  check('pnl', 'at first');
  /** Press a button as a click presses it: its own onClick, from the view's last run. */
  const press = (key: StatementTab): void => {
    const found = seatsOf(tree).buttons.filter((el) => el.props['data-statements-tab'] === key);
    assert.equal(found.length, 1, `one button for ${key}`);
    assert.equal(found[0].props.type, 'button', 'a button that submits nothing');
    (found[0].props.onClick as () => void)();
    tree = view.run();
  };
  const PRESSES: readonly StatementTab[] = ['balance-sheet', 'cash-flow', 'pnl', 'pnl', 'cash-flow', 'cash-flow', 'balance-sheet', 'balance-sheet', 'pnl'];
  PRESSES.forEach((key, i) => {
    press(key);
    check(key, `press ${i + 1}, ${key}${PRESSES[i - 1] === key ? ' again' : ''}`);
  });
  assert.equal(seatsOf(tree).buttons.length, 3, 'three buttons, and no other');
  assert.deepEqual(view.firsts, Array.from({ length: PRESSES.length + 1 }, () => 'pnl'), 'every run hands its state the income statement first');
  // BY SOURCE: one state and nothing else — no effect, no storage, no address.
  const body = functionBody(code(HOST), 'StatementsSectionView') ?? assert.fail('the section view stands in the host, exported');
  assert.equal(count(body, "useState<StatementTab>('pnl')"), 1, 'its one state');
  assert.deepEqual([...body.matchAll(/\buse[A-Z]\w*/g)].map((m) => m[0]), ['useState'], 'and no other hook: no effect, no ref, no memo');
  assert.doesNotMatch(body, /localStorage|sessionStorage|document\.|window\.|cookie|history\.|location\b|searchParams|router\b/i, 'nothing stored, nothing in the address');
  assert.equal(count(body, 'hidden={tab !== key}'), 1, 'a pane not picked is hidden, never left out');
});

// ── K5 · THE INCOME STATEMENT ────────────────────────────────────────────────

/** Each row an income statement draws, in order: its name, whether it is whole, its style, and its figures — class, name for a screen reader, words. */
const drawnPnlRowsOf = (html: string): { readonly name: string; readonly whole: boolean; readonly style: string; readonly figures: readonly (readonly [string, string, string])[] }[] =>
  [...html.matchAll(/<div class="ts-live-ledger__row( ts-live-ledger__row--whole)?" style="([^"]*)" data-pnl-row="([^"]*)">(.*?)<\/div>/g)].map((m) => ({
    name: m[3],
    whole: m[1] !== undefined,
    style: m[2],
    figures: [...m[4].matchAll(/<p class="([^"]*)" aria-label="([^"]*)">([^<]*)<\/p>/g)].map((f) => [f[1], f[2], f[3]] as const),
  }));

test('K5 THE INCOME STATEMENT — a pane of its book’s card, with no h3: it opens on its four heads — Account over the names, then Budget, Actual and Variance; a variance above nothing wears --up, below nothing --down, at nothing neither and a blank --none, by its cents — to the cent; Budget and Actual wear their own column’s class whatever their sign; the one line that says how a Variance reads stands once, last; reading or failed, the statement is its words alone in the pane of words', () => {
  assert.equal(ACCOUNT_HEAD_WORDS, 'Account', 'the head over the names');
  assert.equal(VARIANCE_WORDS, 'Variance', 'the third money head’s word');
  assert.equal(STATEMENT_HEADS.versus, VARIANCE_WORDS, 'the third money head reads it');
  assert.ok(!('VERSUS_BUDGET_WORDS' in statementCard), 'the constant’s old name is no export');
  assert.equal(VARIANCE_NOTE_WORDS, 'Variance shows the effect on profit or savings. Positive amounts are favorable.', 'the line that says how a Variance reads');
  const columns = `grid-template-columns:${String(PNL_COLUMNS.gridTemplateColumns)}`;
  const html = drawnPnl(ok(PNL));
  // ITS OPENING: the pane, then the head row on the statement's own columns — four heads, the first over the names.
  const head = `<div class="ts-live-ledger__row ts-live-ledger__row--head" style="${columns}" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p><p class="ts-live-ledger__col ts-live-ledger__col--budget">${STATEMENT_HEADS.budget}</p><p class="ts-live-ledger__col">${STATEMENT_HEADS.actual}</p><p class="ts-live-ledger__col ts-live-ledger__col--versus">Variance</p></div>`;
  assert.ok(html.startsWith(`<div class="ts-live-dash__pane" data-statement-card="pnl" data-card-state="ok">${head}`), html.slice(0, 500));
  assert.equal(count(html, 'ts-live-ledger__row--head'), 1, 'one head row');
  assert.equal(count(html, '<h3'), 0, 'no h3');
  assert.equal(count(html, PNL_TITLE), 0, 'and no title in the statement: it is its button’s');
  assert.ok(!classesIn(html).some((cls) => cls === 'ts-post-card' || cls === 'ts-post-card--stack'), 'no box of its own');
  // ITS ROWS: every figure in its column's class — a variance by its sign.
  const rows = PNL_LINES.flatMap((line) => ('label' in line ? [] : [line]));
  assert.deepEqual(drawnPnlRowsOf(html), rows.map((line) => ({
    name: line.name,
    whole: line.whole,
    style: columns,
    figures: [
      [line.wears[0], `${STATEMENT_HEADS.budget} ${line.budget.text}`, line.budget.text],
      [line.wears[1], `${STATEMENT_HEADS.actual} ${line.actual.text}`, line.actual.text],
      [line.wears[2], `Variance ${line.versus.text}`, line.versus.text],
    ],
  })), 'every row: Budget and Actual in their own column’s class, a variance in its sign’s — each named by its head for a screen reader');
  // The made-up lines hold every case: above nothing, below it, at it and blank — a cent either side of nothing — and Budget and Actual above, at and below nothing.
  const signs = (pick: (line: (typeof rows)[number]) => number | null): string[] => [...new Set(rows.map((line) => { const cents = pick(line); return cents === null ? 'blank' : cents > 0 ? 'above' : cents < 0 ? 'below' : 'at'; }))].sort();
  assert.deepEqual(signs((line) => line.versus.cents), ['above', 'at', 'below', 'blank']);
  assert.deepEqual(signs((line) => line.budget.cents), ['above', 'at', 'below', 'blank']);
  assert.deepEqual(signs((line) => line.actual.cents), ['above', 'at', 'below']);
  assert.ok(rows.some((line) => line.versus.cents === 1) && rows.some((line) => line.versus.cents === -1), 'a cent above nothing, and a cent below');
  for (const line of rows) {
    const cents = line.versus.cents;
    assert.equal(line.wears[2], cents === null ? LEVEL + BLANK : cents > 0 ? UP : cents < 0 ? DOWN : LEVEL, `${line.name}: the made-up line names its variance’s class by its cents`);
    assert.ok(line.wears[0].startsWith(BUDGET) && line.wears[1].startsWith(ACTUAL), `${line.name}: Budget and Actual in their own classes`);
  }
  assert.equal(count(html, 'ts-live-ledger__amount--up'), rows.filter((line) => (line.versus.cents ?? 0) > 0).length, 'up: the variances above nothing, and no other figure');
  assert.equal(count(html, 'ts-live-ledger__amount--down'), rows.filter((line) => (line.versus.cents ?? 0) < 0).length, 'down: the variances below nothing, and no other figure');
  // ITS HEADINGS, as they were, in the leaf's order.
  assert.deepEqual([...html.matchAll(/data-pnl-label="([^"]*)">([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]), PNL_LINES.flatMap((line) => ('label' in line ? [[line.label, line.label]] : [])));
  // THE NOTE: once, last.
  const note = `<p class="ts-live-dash__note" data-pnl-note="true">${VARIANCE_NOTE_WORDS}</p>`;
  assert.ok(html.endsWith(`${note}</div>`), `the note is the statement’s last line — ${html.slice(-200)}`);
  assert.equal(count(html, 'ts-live-dash__note'), 1, 'once');
  assert.equal(count(html, VARIANCE_NOTE_WORDS), 1, 'its words once');
  // READING, AND FAILED: its words alone, in the pane of words — no head, no figure, no note.
  assert.equal(drawnPnl({ kind: 'reading' }), `<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="pnl" data-card-state="reading"><div class="${READING}" data-card-reading="pnl">${LEDGER_LOADING_WORDS}</div></div>`);
  const refused = ['made-up: the first read was not answered', 'made-up: nor was the second'];
  assert.equal(drawnPnl({ kind: 'failed', words: refused }), `<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="pnl" data-card-state="failed">${refused.map((words) => `<div class="${REFUSED}" data-card-failed="pnl">${words}</div>`).join('')}</div>`);
  // BY SOURCE: the card types no words of its own for the head or the note, and draws no h3.
  const cards = code(CARDS);
  assert.equal(count(cards, '{ACCOUNT_HEAD_WORDS}'), 4, 'the head over the names: the income statement’s, the income statement’s by month, the cash flow’s, and the cash flow’s by month'); // DASH-04 (2026-12-27): re-pointed — 2 until then: an income statement that holds months is drawn on a sheet of its own, which draws the head once more. DASH-05 (2026-12-27): re-pointed — 3 until then: a cash flow by month is drawn on that sheet too, and draws the head once more
  assert.equal(count(cards, '{VARIANCE_NOTE_WORDS}'), 2); // DASH-04 (2026-12-27): re-pointed — 1 until then: the line stands under that sheet too
  assert.doesNotMatch(cards, /<h3|'Account'|'Variance'|ts-post-card__title|ts-post-card--stack/, 'no h3, no box, no head typed here');
});

// ── K6 · THE BALANCE SHEET AND THE CASH FLOW ─────────────────────────────────

test('K6 THE BALANCE SHEET AND THE CASH FLOW — each a pane of its book’s card, with no h3 and its head row opening on Account: a balance sheet of two days, and of one; a cash flow’s columns for 1, 4 and 13 heads — the name at least 160px, a month never narrower than the widest figure it holds — set once, on its one sheet, each head over its own column and no row with a style; a row opened into is handed no columns; a cash flow with nothing to draw is its words alone, in the pane of words; reading, each is its words alone', () => {
  // THE BALANCE SHEET, of two days: no style anywhere — the trip page's two money columns.
  const two = drawnSheet(ok(TWO_DAYS));
  assert.ok(two.startsWith('<div class="ts-live-dash__pane" data-statement-card="balance-sheet" data-card-state="ok" data-balance-sheet-card="book-larkspur"><div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p><p class="ts-live-ledger__col ts-live-ledger__col--budget">Jun 30, 2044</p><p class="ts-live-ledger__col">Jul 31, 2044</p></div>'), two.slice(0, 500));
  assert.equal(count(two, 'style='), 0, 'two days: no row holds a style');
  // OF ONE DAY: the head row and every row on the same one money column — Account, then the day's head alone.
  const one = drawnSheet(ok(ONE_DAY));
  const opening = /^<div class="ts-live-dash__pane" data-statement-card="balance-sheet" data-card-state="ok" data-balance-sheet-card="book-larkspur"><div class="ts-live-ledger__row ts-live-ledger__row--head" style="([^"]*)" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account<\/p><p class="ts-live-ledger__col ts-live-ledger__col--budget">Aug 2, 2044<\/p><\/div>/.exec(one) ?? assert.fail(one.slice(0, 500));
  const rowStyles = [...one.matchAll(/<div class="ts-live-ledger__row(?: ts-live-ledger__row--whole)?" style="([^"]*)" data-balance-sheet-row="[^"]*">/g)].map((m) => m[1]);
  assert.equal(rowStyles.length, count(one, 'data-balance-sheet-row='), 'one day: every row holds its columns');
  assert.ok(rowStyles.length === 5 && rowStyles.every((style) => style === opening[1]), 'and the head row stands on the same columns as its rows');
  for (const [days, html] of [['two days', two], ['one day', one]] as const) {
    assert.equal(count(html, '<h3'), 0, `${days}: no h3`);
    assert.equal(count(html, BALANCE_SHEET_TITLE), 0, `${days}: no title in the statement — it is its button’s`);
    assert.equal(count(html, 'ts-live-ledger__col--name'), 1, `${days}: one head over the names`);
    assert.ok(!classesIn(html).some((cls) => cls === 'ts-post-card' || cls === 'ts-post-card--stack'), `${days}: no box of its own`);
    assert.deepEqual([...html.matchAll(/data-balance-sheet-row="([^"]*)"/g)].map((m) => m[1]), ['Till float', 'Clay on the shelf', 'Held in all', 'Kiln loan', 'Left to the potter'], `${days}: its rows as they were`);
  }
  assert.equal(drawnSheet({ kind: 'reading' }), `<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="balance-sheet" data-card-state="reading"><div class="${READING}" data-card-reading="balance-sheet">${LEDGER_LOADING_WORDS}</div></div>`);
  assert.equal(count(code(SHEET_VIEW), '{ACCOUNT_HEAD_WORDS}'), 2, 'the head over the names, read from the leaf: the balance sheet’s, and the balance sheet’s by month'); // DASH-05 (2026-12-27): re-pointed — 1 until then: a balance sheet by month is drawn on a sheet of its own, which draws the head once more
  assert.doesNotMatch(code(SHEET_VIEW), /<h3|BALANCE_SHEET_TITLE|ts-post-card__title|ts-post-card--stack/, 'no h3 and no box in the balance sheet’s view');

  // THE CASH FLOW'S COLUMNS, for a count of heads.
  assert.deepEqual(cashFlowColumnsOf(1), { gridTemplateColumns: 'minmax(160px, 1fr) repeat(1, minmax(max-content, 1fr))' }, 'one head: the name at least 160px, then its one column');
  assert.deepEqual(cashFlowColumnsOf(4), { gridTemplateColumns: 'minmax(160px, 1fr) repeat(4, minmax(max-content, 1fr))' }, 'four heads: a column each, never narrower than what it holds');
  assert.deepEqual(cashFlowColumnsOf(13), { gridTemplateColumns: 'minmax(160px, 1fr) repeat(13, minmax(max-content, 1fr))' }, 'thirteen heads — a year and its total');
  // A CASH FLOW OF EACH, DRAWN.
  for (const heads of [1, 4, 13]) {
    const flow = flowOf(heads);
    const html = drawnFlow(ok(flow));
    const columns = `grid-template-columns:minmax(160px, 1fr) repeat(${heads}, minmax(max-content, 1fr))`;
    assert.ok(html.startsWith(`<div class="ts-live-dash__pane" data-statement-card="cash-flow" data-card-state="ok"><div class="ts-live-dash__scroll" data-cash-flow-scroll="true"><div class="ts-live-dash__sheet" style="${columns}" data-cash-flow-sheet="${heads}"><div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--name">Account</p>`), `${heads}: ${html.slice(0, 500)}`);
    assert.ok(html.endsWith('</div></div></div></div>'), `${heads}: the last row closes, then the sheet, the scroll box and the pane`);
    assert.equal(count(html, 'class="ts-live-dash__sheet"'), 1, `${heads}: the sheet once`);
    assert.equal(count(html, 'class="ts-live-dash__scroll"'), 1, `${heads}: in its one scroll box`);
    assert.equal(count(html, 'grid-template-columns'), 1, `${heads}: its columns once — on the sheet`);
    // Each head over its own column, after Account; the name's column is the first.
    assert.deepEqual([...html.matchAll(/<p class="ts-live-ledger__col" style="grid-column:(\d+)">([^<]*)<\/p>/g)].map((m) => [Number(m[1]), m[2]]), flow.heads.map((head, i) => [i + 2, head]), `${heads}: each head over its column`);
    assert.equal(count(html, '<p class="ts-live-ledger__col'), heads + 1, `${heads}: Account, then a head for each column`);
    // No row with a style: the sheet's, and each head's place — nothing else.
    const rowTags = [...html.matchAll(/<div class="ts-live-ledger__row[^"]*"[^>]*>/g)].map((m) => m[0]);
    assert.equal(rowTags.length, 1 + flow.rows.length, `${heads}: the head row and each row`);
    assert.ok(rowTags.every((tag) => !tag.includes('style=')), `${heads}: no row holds a style`);
    assert.equal(count(html, 'style='), 1 + heads, `${heads}: the sheet’s columns and each head’s place — no other style`);
    // Its rows as they were: each named, a figure for each head — its tone's class and its name kept.
    assert.deepEqual(
      [...html.matchAll(/<div class="ts-live-ledger__row( ts-live-ledger__row--whole)?" data-cash-flow-row="([^"]*)">(.*?)<\/div>/g)].map((m) => [m[2], m[1] !== undefined, [...m[3].matchAll(/<p class="ts-live-ledger__amount( text-brand-green| text-brand-red)?" aria-label="([^"]*)" data-cash-tone="(in|out|none)">([^<]*)<\/p>/g)].map((f) => `${f[2]} | ${f[4]} | ${f[3]}${f[1] ?? ''}`)]),
      flow.rows.map((row) => [row.name, row.whole, row.figures.map((figure, i) => `${flow.heads[i]} ${figure.text} | ${figure.text} | ${figure.tone === null ? 'none' : figure.tone === 'in' ? 'in text-brand-green' : 'out text-brand-red'}`)]),
      `${heads}: every row, figure and tone as it was`,
    );
    assert.equal(count(html, '<h3'), 0, `${heads}: no h3`);
    assert.equal(count(html, CASH_FLOW_TITLE), 0, `${heads}: no title in the statement — it is its button’s`);
  }
  // A ROW OPENED INTO IS HANDED NO COLUMNS: the row that opens, pressed — its two rows are handed their row, the heads and their inset, and draw no style.
  const flow = flowOf(4);
  const lines = elementsIn(CashFlowCard({ state: ok(flow) })).filter((el) => typeof el.type === 'function' && 'row' in el.props);
  assert.deepEqual(lines.map((el) => (el.props.row as CashFlowRow).name), flow.rows.map((row) => row.name), 'a line for each row');
  for (const el of lines) assert.deepEqual(Object.keys(el.props).sort(), ['heads', 'inner', 'row'], `${(el.props.row as CashFlowRow).name}: handed its row, the heads and its inset — no columns`);
  const opener = lines[2];
  const Line = opener.type as (props: Record<string, unknown>) => React.ReactNode;
  const line = keeping(Line, opener.props);
  const openedOf = (node: React.ReactNode): El[] => elementsIn(node).filter((el) => el.type === Line);
  assert.deepEqual(openedOf(line.run()), [], 'closed at first: no row under it');
  const name = elementsIn(line.run()).filter((el) => typeof el.type === 'function' && 'onToggle' in el.props);
  assert.equal(name.length, 1, 'its name opens it');
  (name[0].props.onToggle as () => void)();
  const opened = openedOf(line.run());
  assert.deepEqual(opened.map((el) => [(el.props.row as CashFlowRow).name, el.props.inner, Object.keys(el.props).sort()]), [['Kiln loan paid', true, ['heads', 'inner', 'row']], ['Potter topped up', true, ['heads', 'inner', 'row']]], 'opened: its two rows, set in, each handed no columns');
  for (const el of opened) {
    const html = renderToStaticMarkup(createElement(Line as React.FC<Record<string, unknown>>, el.props));
    assert.ok(html.startsWith(`<div class="ts-live-ledger__row" data-cash-flow-row="${(el.props.row as CashFlowRow).name}">`) && !html.includes('style='), `an opened row holds no style — ${html.slice(0, 160)}`);
  }
  // NOTHING TO DRAW: its words alone, in the pane of words — no scroll box, no sheet, no head.
  assert.equal(drawnFlow(ok(NO_FLOW)), `<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="cash-flow" data-card-state="ok"><p class="ts-post-card__text" data-cash-flow-nothing="true">${NOTHING_WORDS}</p></div>`, 'nothing to draw: its words alone, and no sheet');
  assert.equal(drawnFlow({ kind: 'reading' }), `<div class="ts-live-dash__pane ts-live-dash__pane--words" data-statement-card="cash-flow" data-card-state="reading"><div class="${READING}" data-card-reading="cash-flow">${LEDGER_LOADING_WORDS}</div></div>`);
  // BY SOURCE: the columns are worked out in one place and set in one place; the old widths are gone.
  const cards = code(CARDS);
  assert.equal(count(cards, 'const NAME_MIN = 160;'), 1);
  assert.equal(count(cards, 'style={cashFlowColumnsOf(flow.heads.length)}'), 1, 'set once, on the sheet');
  assert.equal(count(cards, 'cashFlowColumnsOf('), 1, 'and read nowhere else in the file');
  assert.doesNotMatch(cards, /MONEY_WIDTH|COLUMN_GAP|minWidth|overflow-x-auto|\bcolumns\b/, 'no width of a month, no gap, no least width, no columns handed down');
});

// ── K7 · THE RULES ───────────────────────────────────────────────────────────

/** The twenty-seven, word for word, in their order. */
const RULES: readonly string[] = [
  '.ts-live .ts-live-dash__heading { display: flex; align-items: center; gap: clamp(10px, 1.2vw, 18px); }',
  '.ts-live .ts-live-dash__name { margin: 0; font-family: var(--font-serif); font-optical-sizing: auto; font-size: clamp(22px, 2.3vw, 33px); line-height: 1.15; font-weight: 480; color: rgb(var(--ts-castle-navy)); }',
  '.ts-live .ts-live-dash__rule { flex: 1 1 auto; height: 1px; background-color: var(--ts-dash-name-rule); }',
  '.ts-live .ts-live-dash { margin-top: clamp(14px, 1.6vw, 22px); border: 1px solid var(--ts-dash-line); border-radius: 8px; background-color: var(--ts-dash-card); overflow: hidden; color: rgb(var(--ts-castle-navy)); }',
  '.ts-live .ts-live-dash__tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: clamp(10px, 1.2vw, 16px) clamp(12px, 1.5vw, 22px); }',
  '.ts-live .ts-live-dash__tab { min-height: 44px; margin: 0; padding: 0 18px; border: 0; border-radius: 999px; background-color: transparent; font-family: inherit; font-size: 14px; line-height: 1.2; font-weight: 500; color: rgb(var(--ts-castle-navy)); white-space: nowrap; cursor: pointer; }',
  '.ts-live .ts-live-dash__tab--on { background-color: rgb(var(--ts-castle-navy)); color: rgb(var(--ts-fs-white)); }',
  '.ts-live .ts-live-dash__tab:focus-visible { outline: 2px solid var(--ts-fs-gold-text); outline-offset: 3px; }',
  '.ts-live .ts-live-dash__pane--words { padding: 0 clamp(12px, 1.5vw, 22px) 16px; }',
  '.ts-live .ts-live-dash__scroll { overflow-x: auto; }',
  '.ts-live .ts-live-dash__sheet { display: grid; column-gap: 14px; }',
  '.ts-live .ts-live-dash__sheet > .ts-live-ledger__row { grid-column: 1 / -1; grid-template-columns: subgrid; }',
  '.ts-live .ts-live-dash .ts-live-ledger__row { padding: 13px clamp(12px, 1.5vw, 22px); border-bottom: 1px solid var(--ts-dash-rule); }',
  '.ts-live .ts-live-dash .ts-live-ledger__row--head { padding-top: 14px; padding-bottom: 14px; border-top: 1px solid var(--ts-dash-rule); border-bottom: 1px solid var(--ts-dash-rule); background-color: var(--ts-dash-head); }',
  '.ts-live .ts-live-dash .ts-live-ledger__col { font-family: inherit; font-size: 10.5px; font-weight: 700; letter-spacing: 0.09em; color: var(--ts-dash-head-ink); }',
  '.ts-live .ts-live-dash .ts-live-ledger__col--name { text-align: left; font-weight: 500; color: var(--ts-dash-head-quiet); }',
  '.ts-live .ts-live-dash .ts-live-ledger__col--versus { color: var(--ts-dash-up); }',
  '.ts-live .ts-live-dash .ts-live-ledger__label { margin: 0; padding: 16px clamp(12px, 1.5vw, 22px) 8px; border-bottom: 1px solid var(--ts-dash-rule); font-family: inherit; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; color: var(--ts-fs-gold-text); }',
  '.ts-live .ts-live-dash .ts-live-ledger__type { font-size: 13.5px; font-weight: 400; color: rgb(var(--ts-castle-navy)); }',
  '.ts-live .ts-live-dash .ts-live-ledger__amount { font-family: inherit; font-size: 11.5px; line-height: 1.35; font-weight: 400; font-variant-numeric: tabular-nums; color: rgb(var(--ts-castle-navy)); }',
  '.ts-live .ts-live-dash .ts-live-ledger__amount--none { color: rgb(var(--ts-castle-navy) / 0.7); }',
  '.ts-live .ts-live-dash .ts-live-ledger__amount--up { color: var(--ts-dash-up); }',
  '.ts-live .ts-live-dash .ts-live-ledger__amount--down { color: var(--ts-dash-down); }',
  '.ts-live .ts-live-dash .ts-live-ledger__row--whole { margin-top: 0; padding-top: 13px; border-top: 0; border-bottom: 1px solid var(--ts-dash-rule); background-color: var(--ts-dash-total); }',
  '.ts-live .ts-live-dash .ts-live-ledger__row--whole .ts-live-ledger__type { font-size: 13.5px; font-weight: 700; }',
  '.ts-live .ts-live-dash .ts-live-ledger__row--whole .ts-live-ledger__amount { font-weight: 600; }',
  '.ts-live .ts-live-dash__note { margin: 0; padding: 14px clamp(12px, 1.5vw, 22px); font-size: 12.5px; line-height: 1.4; color: rgb(var(--ts-castle-navy) / 0.7); }',
];
/** The ten tokens, in their order, each at its value: the card, its border, a row's rule, the head row's ground, a total row's ground, the head row's ink, the Account head's ink, the rule beside a book's name, a variance up, a variance down. */
const TOKENS: readonly (readonly [string, string])[] = [
  ['--ts-dash-card', '#FFFFFA'], ['--ts-dash-line', '#DED9C4'], ['--ts-dash-rule', '#E6E4D6'], ['--ts-dash-head', '#F2F2E9'], ['--ts-dash-total', '#F3F3E0'],
  ['--ts-dash-head-ink', '#5C5843'], ['--ts-dash-head-quiet', '#6B6852'], ['--ts-dash-name-rule', '#D4C199'], ['--ts-dash-up', '#046C55'], ['--ts-dash-down', '#A62E3E'],
];
/** Four of the stop page's own ledger rules, as they were before this step — the last of them the rule the twenty-seven follow on its line. */
const STOP_PAGE_RULES: readonly string[] = [
  '.ts-live .ts-live-ledger__row { display: grid; grid-template-columns: minmax(0, 1fr) 96px 96px; align-items: baseline; column-gap: 14px; padding: 9px 0; border-bottom: 1px solid var(--ts-fs-rule); }',
  '.ts-live .ts-live-ledger__amount { margin: 0; font-family: var(--font-mono); font-size: 13.5px; line-height: 1.4; font-weight: 600; text-align: right; white-space: nowrap; }',
  '.ts-live .ts-live-ledger__row--whole { margin-top: 12px; padding-top: 14px; border-top: 2px solid var(--ts-fs-rule); border-bottom: 0; }',
  '.ts-live .ts-live-ledger__row--whole .ts-live-ledger__type { font-size: 16px; }',
];
/** Where this step wrote in the sheet: the ledger's last line, and :root's radius line (counted from 1, as an editor shows them). */
const RULES_LINE = 274;
const TOKENS_LINE = 204;
/** A line of the sheet as its rules stand on it: its comments gone, its runs of blanks one blank. */
const flat = (line: string): string => line.replace(/\s+/g, ' ').trim();
const declared = (text: string, token: string): string[] => [...text.matchAll(new RegExp(`(^|[\\s;{])${token}\\s*:\\s*([^;]+);`, 'gm'))].map((m) => m[2].trim());

test('K7 THE RULES — the twenty-seven, word for word and in order, on the ledger’s last line after its own rule, under one dated note; each selector begins at the card’s class, stands once in the sheet and names no attribute; nothing else of the card is ruled anywhere; the ten tokens once each, at their values, on :root’s radius line, under one dated note; the navy is the hero’s — declared once, its three numbers typed nowhere else; the serif is the site’s own variable, never :root’s; no colour is typed in a rule — every one a token :root holds; four of the stop page’s own ledger rules are as they were', () => {
  const css = code(GLOBALS);
  const lines = css.split('\n');
  assert.equal(RULES.length, 27);
  assert.equal(new Set(RULES).size, 27, 'twenty-seven rules, each its own');
  // WORD FOR WORD, IN ORDER, ON THE LEDGER'S LAST LINE — after its own rule, and nothing after them.
  assert.equal(flat(lines[RULES_LINE - 1]), [STOP_PAGE_RULES[3], ...RULES].join(' '), `:${RULES_LINE} is the ledger’s last rule, then the twenty-seven`);
  assert.equal(flat(lines[RULES_LINE - 2]), STOP_PAGE_RULES[2], 'the line above is the stop page’s own, as it was');
  assert.doesNotMatch(lines[RULES_LINE], /ts-live-dash|ts-live-ledger/, 'and the line under holds none of them: the rules stand on the one line');
  // EACH SELECTOR: under the card's class, once in the whole sheet, none by an attribute.
  const selectors = RULES.map((rule) => rule.slice(0, rule.indexOf(' {')));
  assert.equal(new Set(selectors).size, 27, 'no selector twice');
  for (const selector of selectors) {
    assert.match(selector, /^\.ts-live \.ts-live-dash(?:(?:__|--)[\w-]+)?(?::[\w-]+)?(?= |$)/, `${selector}: begins at the page’s root, then the card’s class or a part of it`);
    assert.equal(count(css, `${selector} {`), 1, `${selector}: ruled once in the sheet`);
    assert.doesNotMatch(selector, /[[\]#*]/, `${selector}: no attribute, no id, no star`);
  }
  assert.doesNotMatch(lines[RULES_LINE - 1], /aria-pressed|\[/, 'the picked button is ruled by a class of its own');
  assert.equal(count(css, '.ts-live .ts-live-dash__tab--on {'), 1);
  // NOTHING ELSE OF THE CARD IS RULED: every mention of the card, and of the four ledger classes this step made, is in the twenty-seven.
  const all = RULES.join(' ');
  for (const mine of ['ts-live-dash', 'ts-live-ledger__col--name', 'ts-live-ledger__col--versus', 'ts-live-ledger__amount--up', 'ts-live-ledger__amount--down']) {
    assert.equal(count(css, mine), count(all, mine), `${mine}: named in the sheet as often as in the twenty-seven, and nowhere else`);
  }
  assert.equal(count(all, 'ts-live-dash'), 27, 'each of the twenty-seven names the card once');
  // THE TEN TOKENS: once each, at their values, in :root, on its radius line, in their order.
  const rootAt = css.indexOf(':root {');
  const root = css.slice(rootAt, css.indexOf('\n}', rootAt));
  assert.equal(count(css, ':root {'), 1, 'one :root');
  assert.equal(TOKENS.length, 10);
  for (const [token, value] of TOKENS) {
    assert.deepEqual(declared(root, token), [value], `${token}: ${value}, in :root`);
    assert.equal(declared(css, token).length, 1, `${token}: declared once in the whole sheet`);
    assert.ok(count(all, `var(${token})`) > 0, `${token}: read by a rule of the card`);
  }
  const radius = /^--ts-radius:\s*[^;]+; /.exec(flat(lines[TOKENS_LINE - 1])) ?? assert.fail(`:${TOKENS_LINE} opens on :root’s radius — ${flat(lines[TOKENS_LINE - 1]).slice(0, 80)}`);
  assert.equal(flat(lines[TOKENS_LINE - 1]).slice(radius[0].length), TOKENS.map(([token, value]) => `${token}: ${value};`).join(' '), `:${TOKENS_LINE}: after the radius, the ten in their order and nothing else`);
  assert.equal(lines[TOKENS_LINE].trim(), '}', 'the radius line is :root’s last');
  assert.equal([...css.matchAll(/--ts-dash-[\w-]+\s*:/g)].length, 10, 'ten tokens of the card, and no eleventh');
  // WHAT THE RULES READ: the ten, and four the app held — the hero's navy, the gold on white, the white, and the site's serif.
  const read = [...new Set([...all.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(read, [...TOKENS.map(([token]) => token), '--font-serif', '--ts-castle-navy', '--ts-fs-gold-text', '--ts-fs-white'].sort());
  for (const held of ['--ts-castle-navy', '--ts-fs-gold-text', '--ts-fs-white']) assert.equal(declared(root, held).length, 1, `${held}: :root’s, declared once — not new`);
  // THE NAVY IS THE HERO'S: declared once, its numbers typed once in the sheet, and never as a hex.
  const navy = declared(root, '--ts-castle-navy')[0];
  assert.equal(declared(css, '--ts-castle-navy').length, 1, 'the navy: declared once in the whole sheet');
  assert.equal(count(css, navy), 1, 'its three numbers stand once in the sheet — where the hero declared them');
  const hex = `#${navy.split(' ').map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
  assert.match(hex, /^#[0-9a-f]{6}$/, 'the navy’s numbers are three bytes');
  assert.equal(css.toLowerCase().includes(hex), false, 'nor is it typed as a hex');
  // THE SERIF IS THE SITE'S OWN VARIABLE: read by the name's rule, declared nowhere in the sheet.
  assert.ok(RULES[1].includes('font-family: var(--font-serif);'), 'a book’s name reads the serif');
  assert.equal([...css.matchAll(/--font-serif\s*:/g)].length, 0, 'the sheet declares no serif: not :root, not anywhere');
  // NO COLOUR TYPED IN A RULE: each colour a token, or none.
  assert.doesNotMatch(all, /#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[\d.]|hsla?\(|!important|url\(/, 'no hex, no rgb or hsl value, in the twenty-seven');
  const INK = /^(?:rgb\(var\(--[\w-]+\)(?: \/ 0\.\d+)?\)|var\(--[\w-]+\)|transparent)$/;
  const LINE = /^(?:0|\d+px solid var\(--[\w-]+\))$/;
  let colours = 0;
  for (const rule of RULES) {
    for (const decl of rule.slice(rule.indexOf('{') + 1, rule.lastIndexOf('}')).split(';').map((d) => d.trim()).filter((d) => d !== '')) {
      const [property, value] = [decl.slice(0, decl.indexOf(':')).trim(), decl.slice(decl.indexOf(':') + 1).trim()];
      if (property === 'color' || property === 'background-color') { colours += 1; assert.match(value, INK, `${rule.slice(0, rule.indexOf(' {'))}: ${decl} reads a token`); }
      if (/^(?:border|border-top|border-bottom|outline)$/.test(property)) { colours += 1; assert.match(value, LINE, `${rule.slice(0, rule.indexOf(' {'))}: ${decl} reads a token`); }
    }
  }
  assert.equal(colours, 29, 'every colour and every line the twenty-seven set was read: twenty colours and nine lines');
  // FOUR OF THE STOP PAGE'S OWN LEDGER RULES, as they were.
  for (const rule of STOP_PAGE_RULES) assert.equal(count(css, rule), 1, `as it was: ${rule}`);
  // ONE DATED NOTE ON EACH LINE, and no double quote in either.
  const notes = comments(GLOBALS).split('\n');
  for (const at of [RULES_LINE, TOKENS_LINE]) {
    const note = notes[at - 1];
    assert.equal(count(note, 'DASH-01 (Alex, 2026-12-27)'), 1, `:${at} carries this step’s stamp, once`);
    assert.equal(note.slice(note.indexOf('DASH-01 (Alex, 2026-12-27)')).includes('"'), false, `:${at}: its note quotes nothing`);
  }
});
