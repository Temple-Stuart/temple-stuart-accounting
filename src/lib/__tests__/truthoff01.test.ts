/**
 * TRUTHOFF-01 (2026-12-21) — ONE TRUTH OFF /home.
 *
 * /home draws each book's three statements and no One truth after them. The checks' card is deleted
 * (src/components/home/HomeChecks.tsx — ChecksView, its one export, drawn by src/components/home/HomeStatements.tsx alone),
 * and with it everything that stood only for it: the four ties (src/lib/home/homeStatements.ts fourTiesOf, their words
 * and the three helpers only they read), WORTH-01's lines (src/lib/home/balanceSheetCard.ts oneTruthOf, TruthLine,
 * CHECKS_TITLE, HOLDS_MARK, FAILS_MARK, the words only those lines used, DEPOSITORY_TYPE and the helpers only they read)
 * and the checks' days (checkDaysOf — today, read for the checks alone). The page's state holds its sections and nothing
 * more; the balance sheets are read over the cards' own days (balanceSheetDaysOf's asked); every statement is as it was.
 *
 *   O1 GONE · O2 THE READS · O3 THE STATEMENTS
 *
 * Made-up everything: the books and their names, the chart's codes and names, the rows, the days and the cents.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code } from '../sourceText';
import { functionalMoneyWords } from '../books/functionalCurrency';
import * as balanceSheetCard from '../home/balanceSheetCard';
import {
  BALANCE_SHEET_TITLE, IT_OWNS_WORDS, NET_WORTH_WORDS, PERSONAL_EYEBROW, YOUR_EQUITY_WORDS, YOU_OWE_WORDS, YOU_OWN_WORDS,
  balanceSheetDaysOf, type BalanceSheetBook, type BalanceSheetRead,
} from '../home/balanceSheetCard';
import * as homeStatements from '../home/homeStatements';
import {
  CASH_END_WORDS, CASH_FLOW_TITLE, CASH_START_WORDS, COSTS_OUT_WORDS, COSTS_WORDS, COST_GROUPS, DRAWS_FROM_LLC_WORDS,
  DRAWS_TO_YOU_WORDS, INCOME_WORDS, LIFE_COSTS_OUT_WORDS, LIFE_HOMEBASE_WORDS, LLC_PROFIT_WORDS, OTHER_IN_OUT_WORDS,
  PERSONAL_DRAWS_CODE, PERSONAL_FLOW_KEY, PNL_TITLE, REVENUE_FAMILIES, REVENUE_IN_WORDS, TOTAL_REVENUE_WORDS,
  YOUR_NET_INCOME_WORDS, fromBooksWords, type SpanStatementsRead,
} from '../home/homeStatements';
import * as homeDates from '../home/homeDates';
import { homeDatesOf } from '../home/homeDates';
import * as statementCard from '../home/statementCard';
import { STATEMENT_HEADS, TOTAL_WORD } from '../home/statementCard';
import type { CompareRead } from '../home/compareCards';
import * as ledger from '../operations/ledger';
import { dayWords } from '../operations/work';
import { BLANK } from '../table/words';
import * as homeBalanceSheets from '@/components/home/HomeBalanceSheets';
import * as homeStatementCard from '@/components/home/HomeStatementCard';
import { HomeStatementsView, homeStatementsStateOf, type HomeStatementsState } from '@/components/home/HomeStatements';

const HOST = 'src/components/home/HomeStatements.tsx';
const CHECKS = 'src/components/home/HomeChecks.tsx';
const SHEET_LEAF = 'src/lib/home/balanceSheetCard.ts';
const STATEMENTS_LEAF = 'src/lib/home/homeStatements.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
const money = functionalMoneyWords;

/** What left each leaf with One truth: its exports — nothing may import them. */
const REMOVED: Readonly<Record<string, readonly string[]>> = {
  [SHEET_LEAF]: [
    'oneTruthOf', 'TruthLine', 'CHECKS_TITLE', 'HOLDS_MARK', 'FAILS_MARK', 'BALANCED_WORDS', 'booksBankWords', 'booksAreBankWords',
    'noBankBalanceWords', 'notInBooksCurrencyWords', 'currencyNotStatedWords', 'notTiedWords', 'belowZeroWords', 'outByWords',
    'notOnSheetWords', 'notAnAssetWords', 'DEPOSITORY_TYPE', 'checkDaysOf',
  ],
  [STATEMENTS_LEAF]: [
    'fourTiesOf', 'CASH_MATCHES_WORDS', 'BOTH_BOOKS_WORDS', 'cashFlowSheetWords', 'cashFlowOutWords', 'LLC_WORD', 'llcTieHoldsWords',
    'llcTieWords', 'youTieHoldsWords', 'youTieWords', 'DRAWS_TIE_HOLDS_WORDS', 'drawsTieWords',
  ],
};
/** And the helpers that stood beside them, read by them alone — never exported. */
const REMOVED_HELPERS: Readonly<Record<string, readonly string[]>> = {
  [SHEET_LEAF]: ['SHEET_TYPES', 'SheetType', 'sheetTypeOf', 'linesOfType', 'statedCurrencyOf', 'notComparedWords'],
  [STATEMENTS_LEAF]: ['drawsAndPutInOf', 'profitOf', 'ownsLessOwesOf'],
};
/** One truth as it was drawn: its section's marks, its title, and the fixed words of every line it could draw — WORTH-01's and the four ties'. */
const TRUTH_MARKS = ['data-home-checks', 'data-checks-state', 'data-check='];
const TRUTH_WORDS = [
  'One truth — the page checks itself', 'One truth', 'the page checks itself',
  'Balance sheets: own − owe = equity', 'books = bank', ' · bank ', 'no bank balance saved', 'bank balance not in', 'bank balance\'s',
  'not tied to your books', 'below zero', 'out by', 'not a balance sheet account', 'not an asset',
  'Cash flow ↔ balance sheet', 'cash at the end matches', ', both books', 'P&L ↔ balance sheet', 'change in your equity',
  'change in net worth', 'LLC ↔ you', 'draws out of the company', 'draws into your accounts', '↔', '✓',
];

// ── Made-up books, sheets, rows and cents ────────────────────────────────────

/** The Dates bar: March 2033. Today is the 20th of April — after it, so the balance sheets' second day is the bar's last. */
const BAR = { from: '2033-03-01', to: '2033-03-31' } as const;
const TODAY = '2033-04-20';
/** The cards' two days: the day before the bar's first, and its last. */
const FIRST_DAY = '2033-02-28';
const LAST_DAY = '2033-03-31';

const QUILL = { id: 'book-quill', name: 'Quill bindery', type: 'sole_prop' } as const;
const LUMEN = { id: 'book-lumen', name: 'Lumen household', type: 'personal' } as const;

/** The cents: Quill's fees in, its rent out, its draws to you; your wages in, your groceries out; each checking account at the start; your card, owed throughout. */
const FEES = 90_000;
const RENT = 25_000;
const DRAWS = 30_000;
const WAGES = 300_000;
const GROCERIES = 45_000;
const QUILL_START = 400_000;
const LUMEN_START = 150_000;
const CARD = 20_000;
/** Each checking account at the bar's end: its start, and the month's money in and out. */
const QUILL_END = QUILL_START + FEES - RENT - DRAWS;
const LUMEN_END = LUMEN_START + WAGES + DRAWS - GROCERIES;

interface Line { readonly code: string; readonly name: string; readonly cents: number }
const line = (saved: string, name: string, cents: number): Line => ({ code: saved, name, cents });
/** A book's sheet through a day: its totals its lines' sums, its equity what it owns less what it owes — out by nothing. */
const sheetOf = (book: { readonly id: string; readonly name: string; readonly type: string }, assets: readonly Line[], liabilities: readonly Line[], equity: readonly Line[]): BalanceSheetBook => {
  const owns = assets.reduce((sum, l) => sum + l.cents, 0);
  const owes = liabilities.reduce((sum, l) => sum + l.cents, 0);
  return { ...book, assets, liabilities, equity, total_assets_cents: owns, total_liabilities_cents: owes, total_equity_cents: owns - owes, difference_cents: 0 };
};
const SHEETS: BalanceSheetRead = {
  days: [
    { day: FIRST_DAY, books: [
      sheetOf(QUILL, [line('1010', 'Quill checking', QUILL_START)], [], [line('3010', 'Quill capital', QUILL_START)]),
      sheetOf(LUMEN, [line('1010', 'Lumen checking', LUMEN_START)], [line('2010', 'Lumen card', CARD)], [line('3010', 'Lumen opening', LUMEN_START - CARD)]),
    ] },
    { day: LAST_DAY, books: [
      sheetOf(QUILL, [line('1010', 'Quill checking', QUILL_END)], [], [line('3010', 'Quill capital', QUILL_START), line('3020', 'Quill draws', -DRAWS)]),
      sheetOf(LUMEN, [line('1010', 'Lumen checking', LUMEN_END)], [line('2010', 'Lumen card', CARD)], [line('3010', 'Lumen opening', LUMEN_START - CARD)]),
    ] },
  ],
  bank: [],
};
const cashLine = (book: string, saved: string, name: string, type: string, normal: string, debits: number, credits: number) =>
  ({ book_id: book, code: saved, name, type, normal, debits_cents: debits, credits_cents: credits });
/** The books over the bar: each book's P&L lines, and one month of each cash flow — the cash rows' own debits and credits, and the other line of every entry that touched them. */
const SPAN: SpanStatementsRead = {
  from: BAR.from,
  through: LAST_DAY,
  books: [
    { ...QUILL, revenue: [line('4310', 'Binding fees', FEES)], expenses: [line('6010', 'Workshop rent', RENT)], equity: [{ ...line('3020', 'Quill draws', -DRAWS), normal: 'D' }], unclassified: [] },
    { ...LUMEN, revenue: [line('4010', 'Lumen wages', WAGES), line(PERSONAL_DRAWS_CODE, 'Draws in', DRAWS)], expenses: [line('6010', 'Groceries', GROCERIES)], equity: [], unclassified: [] },
  ],
  cash_flows: [
    { key: QUILL.id, rows: [{ book_id: QUILL.id, code: '1010', name: 'Quill checking' }], months: [{ month: '2033-03', cash_debits_cents: FEES, cash_credits_cents: RENT + DRAWS, lines: [
      cashLine(QUILL.id, '4310', 'Binding fees', 'revenue', 'C', 0, FEES),
      cashLine(QUILL.id, '6010', 'Workshop rent', 'expense', 'D', RENT, 0),
      cashLine(QUILL.id, '3020', 'Quill draws', 'equity', 'D', DRAWS, 0),
    ] }] },
    { key: PERSONAL_FLOW_KEY, rows: [{ book_id: LUMEN.id, code: '1010', name: 'Lumen checking' }], months: [{ month: '2033-03', cash_debits_cents: WAGES + DRAWS, cash_credits_cents: GROCERIES, lines: [
      cashLine(LUMEN.id, '4010', 'Lumen wages', 'revenue', 'C', 0, WAGES),
      cashLine(LUMEN.id, PERSONAL_DRAWS_CODE, 'Draws in', 'revenue', 'C', 0, DRAWS),
      cashLine(LUMEN.id, '6010', 'Groceries', 'expense', 'D', GROCERIES, 0),
    ] }] },
  ],
};
/** The Time tab's read over the bar: no row — no budget, so no figure but the books'. */
const TIME: CompareRead = { from: BAR.from, to: BAR.to, sheet: [] };

/** The page's state over the made-up reads, every read answered. */
const stateOver = (): HomeStatementsState => homeStatementsStateOf({
  dates: homeDatesOf(BAR, TODAY), today: TODAY, time: { ok: true, value: TIME }, span: { ok: true, value: SPAN }, sheets: { ok: true, value: SHEETS },
});
const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const drawn = (state: HomeStatementsState): string => unescape(renderToStaticMarkup(createElement(HomeStatementsView, { state })));
/** The words a piece of the page shows, in order: each run of text between its tags. */
const wordsOf = (html: string): string[] => [...html.matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).filter((words) => words !== '');
/** Each section as drawn, by content: its chip's words, then each card, in the order drawn — its kind and its words. */
const drawnSectionsOf = (html: string): { chip: string; cards: { kind: string; words: string[] }[] }[] =>
  html.split('<section ').slice(1).map((section) => {
    const [head, ...cards] = section.split(' data-statement-card="');
    return { chip: wordsOf(head).join(' '), cards: cards.map((card) => ({ kind: card.slice(0, card.indexOf('"')), words: wordsOf(card) })) };
  });

// ── The component, run (bookname01.test.ts's way) ────────────────────────────

const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/** A component run as React runs it, as far as this one needs: its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first. */
function mounted<P>(component: (props: P) => React.ReactNode, props: P) {
  const states: unknown[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (): React.ReactNode => {
    let s = 0;
    let e = 0;
    const dispatcher = {
      useState: (initial: unknown) => {
        const at = s++;
        if (first) states[at] = initial;
        return [states[at], (next: unknown) => { states[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[at]) : next; }];
      },
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        const same = deps !== undefined && was.deps !== undefined && deps.length === was.deps.length && deps.every((d, i) => Object.is(d, (was.deps as readonly unknown[])[i]));
        if (!same) { was.deps = deps; was.run = run; }
      },
    };
    const holder = dispatcherHolder();
    const before = holder.current;
    holder.current = dispatcher;
    let tree: React.ReactNode;
    try { tree = component(props); } finally { holder.current = before; }
    first = false;
    for (const fx of effects) {
      if (fx.run === null) continue;
      if (typeof fx.cleanup === 'function') (fx.cleanup as () => void)();
      fx.cleanup = fx.run();
      fx.run = null;
    }
    return tree;
  };
  return { draw };
}
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };

/** What the component asked its three readers: each call's arguments, in order. */
interface Asked { readonly ledger: string[][]; readonly statements: string[][]; readonly sheets: string[][] }
const HOST_IMPORTS = [
  'react', 'next/navigation', '@/components/home/HomeBalanceSheets', '@/components/home/HomeStatementCard', '@/components/home/balanceSheetReads',
  '@/components/home/statementReads', '@/components/workbench/operations/ledger/ledgerReads', '@/lib/home/balanceSheetCard', '@/lib/home/homeDates',
  '@/lib/home/homeStatements', '@/lib/home/statementCard', '@/lib/localToday', '@/lib/operations/ledger',
];
/** HomeStatements.tsx's own code, compiled and run: its three readers stand-ins that note what they are asked and answer the made-up reads; the address the bar's pair; today the made-up one; the views and the leaves the real ones. */
function hostOf(asked: Asked): () => React.ReactNode {
  const search = new URLSearchParams({ from: BAR.from, to: BAR.to });
  const hand = (name: string): unknown => {
    if (!HOST_IMPORTS.includes(name)) throw new Error(`truthoff01: ${HOST} imports ${name} — not one of the ${HOST_IMPORTS.length} it is handed`);
    switch (name) {
      case 'react': return React;
      case 'next/navigation': return { useSearchParams: () => search };
      case '@/components/home/HomeBalanceSheets': return homeBalanceSheets;
      case '@/components/home/HomeStatementCard': return homeStatementCard;
      case '@/components/home/balanceSheetReads': return { readBalanceSheets: async (days: readonly string[]) => { asked.sheets.push([...days]); return { ok: true, value: SHEETS }; } };
      case '@/components/home/statementReads': return { readStatements: async (from: string, through: string) => { asked.statements.push([from, through]); return { ok: true, value: SPAN }; } };
      case '@/components/workbench/operations/ledger/ledgerReads': return { readLedger: async (from: string, to: string) => { asked.ledger.push([from, to]); return { ok: true, value: TIME }; } };
      case '@/lib/home/balanceSheetCard': return balanceSheetCard;
      case '@/lib/home/homeDates': return homeDates;
      case '@/lib/home/homeStatements': return homeStatements;
      case '@/lib/home/statementCard': return statementCard;
      case '@/lib/localToday': return { localToday: () => TODAY };
      case '@/lib/operations/ledger': return ledger;
      default: return assert.fail(`no module for ${name}`);
    }
  };
  const js = ts.transpileModule(code(HOST), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported.default as () => React.ReactNode;
}

// ── The source, as the TypeScript parser reads it ────────────────────────────

/** Every TypeScript file under a folder. */
const sourcesIn = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = posix.join(dir, name);
  return statSync(path).isDirectory() ? sourcesIn(path) : /\.tsx?$/.test(name) ? [path] : [];
});
const parsed = (file: string): ts.SourceFile => ts.createSourceFile(file, code(file), ts.ScriptTarget.ES2022, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
/** The file a module specifier names, when it is one of the two leaves or the deleted view — else null. */
const leafNamed = (file: string, specifier: string): string | null => {
  const path = specifier.startsWith('@/') ? `src/${specifier.slice(2)}` : specifier.startsWith('.') ? posix.join(posix.dirname(file), specifier) : null;
  if (path === null) return null;
  const bare = path.replace(/\.tsx?$/, '');
  return [SHEET_LEAF, STATEMENTS_LEAF, CHECKS].find((leaf) => leaf.replace(/\.tsx?$/, '') === bare) ?? null;
};
/** Every name a file declares at its top: its functions, classes, interfaces, types and variables. */
const declaredIn = (file: string): string[] => parsed(file).statements.flatMap((statement) => {
  if (ts.isVariableStatement(statement)) return statement.declarationList.declarations.map((declaration) => declaration.name.getText());
  if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement) || ts.isEnumDeclaration(statement)) && statement.name !== undefined) return [statement.name.text];
  return [];
});

// ── O1 · GONE ────────────────────────────────────────────────────────────────

test('O1 GONE — over made-up reads the page’s state holds its sections and nothing more, and its view draws each section and nothing after them: no One truth, none of its marks or words; HomeChecks.tsx is deleted; nothing in src imports a name that left with it, and neither leaf declares one', () => {
  const state = stateOver();
  assert.ok(state.kind === 'ok', `the statements are ${state.kind}`);
  assert.deepEqual(Object.keys(state), ['kind', 'sections'], 'the sections, and no One truth');
  assert.deepEqual(state.sections.map((section) => [section.key, section.kind, section.chip]), [[QUILL.id, 'llc', QUILL.name], [PERSONAL_FLOW_KEY, 'personal', PERSONAL_EYEBROW]]);
  // THE VIEW: the page's root holds one element for each section, in order, and nothing else.
  const root = HomeStatementsView({ state }) as React.ReactElement<{ readonly children?: React.ReactNode }>;
  const kids = React.Children.toArray(root.props.children) as React.ReactElement<{ readonly section?: unknown }>[];
  assert.deepEqual(kids.map((kid) => kid.props.section), state.sections, 'each section, and nothing after them');
  const html = drawn(state);
  assert.ok(html.startsWith(`<div class="ts-live" data-home-statements="ok"><section aria-label="${QUILL.name}"`), html.slice(0, 120));
  assert.equal(count(html, '<section '), state.sections.length, 'a section for each book, and no other');
  assert.ok(html.slice(html.lastIndexOf('<section ')).startsWith(`<section aria-label="${PERSONAL_EYEBROW}"`), 'the Personal section last');
  assert.ok(html.endsWith('</section></div>'), 'nothing drawn after it');
  for (const words of [...TRUTH_MARKS, ...TRUTH_WORDS]) assert.ok(!html.includes(words), `no ${words}`);
  // THE FILE: the checks' view is deleted.
  assert.equal(existsSync(CHECKS), false, `${CHECKS} is deleted`);
  // NOTHING IMPORTS WHAT LEFT: every import and re-export in src from the two leaves, and every member read of either through
  // a namespace import, names none of it; nothing imports the deleted view.
  const found: string[] = [];
  for (const file of sourcesIn('src')) {
    if (!/balanceSheetCard|homeStatements|HomeChecks/.test(code(file))) continue;
    const source = parsed(file);
    const spaces = new Map<string, string>();
    for (const statement of source.statements) {
      if (!(ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) || statement.moduleSpecifier === undefined || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const leaf = leafNamed(file, statement.moduleSpecifier.text);
      if (leaf === null) continue;
      if (leaf === CHECKS) { found.push(`${file} imports ${statement.moduleSpecifier.text}`); continue; }
      const names: string[] = [];
      if (ts.isImportDeclaration(statement)) {
        const bindings = statement.importClause?.namedBindings;
        if (bindings !== undefined && ts.isNamespaceImport(bindings)) spaces.set(bindings.name.text, leaf);
        if (bindings !== undefined && ts.isNamedImports(bindings)) names.push(...bindings.elements.map((element) => (element.propertyName ?? element.name).text));
      } else if (statement.exportClause !== undefined && ts.isNamedExports(statement.exportClause)) {
        names.push(...statement.exportClause.elements.map((element) => (element.propertyName ?? element.name).text));
      }
      for (const name of names) if (REMOVED[leaf].includes(name)) found.push(`${file} imports ${name} from ${statement.moduleSpecifier.text}`);
    }
    const walk = (node: ts.Node): void => {
      if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
        const leaf = spaces.get(node.expression.text);
        if (leaf !== undefined && REMOVED[leaf].includes(node.name.text)) found.push(`${file} reads ${node.expression.text}.${node.name.text}`);
      }
      ts.forEachChild(node, walk);
    };
    walk(source);
  }
  assert.deepEqual(found, [], 'nothing in src imports a name that left with One truth');
  // THE LEAVES: neither declares a name that left — its exports, nor the helpers only they read.
  for (const leaf of [SHEET_LEAF, STATEMENTS_LEAF]) {
    const declared = declaredIn(leaf);
    assert.ok(declared.includes(leaf === SHEET_LEAF ? 'balanceSheetCardsOf' : 'cashFlowOf'), `${leaf} is read whole`);
    for (const name of [...REMOVED[leaf], ...REMOVED_HELPERS[leaf]]) assert.ok(!declared.includes(name), `${leaf} declares no ${name}`);
  }
  for (const name of REMOVED[SHEET_LEAF]) assert.ok(!(name in balanceSheetCard), `no export ${name}`);
  for (const name of REMOVED[STATEMENTS_LEAF]) assert.ok(!(name in homeStatements), `no export ${name}`);
});

// ── O2 · THE READS ───────────────────────────────────────────────────────────

test('O2 THE READS — run over made-up readers, the page reads the balance sheets once, over the cards’ own days alone: the day before the bar’s first and its last — today, after both, is not added; the Time sheet over the bar and the span statements over the books’ dates are each read once, as before; nothing is read before today is known, nor again when drawn again; then it draws its sections, as its state over those reads holds them', async () => {
  const asked: Asked = { ledger: [], statements: [], sheets: [] };
  const page = mounted(hostOf(asked), {});
  assert.equal(page.draw(), null, 'nothing drawn before today is known');
  assert.deepEqual([asked.ledger, asked.statements, asked.sheets].map((calls) => calls.length), [0, 0, 0], 'nothing read before today is known');
  page.draw();
  await settled();
  const tree = page.draw();
  await settled();
  page.draw();
  await settled();
  // THE CARDS' DAYS: the day before the bar's first, and its last — today comes after both.
  assert.deepEqual(balanceSheetDaysOf(BAR, TODAY).asked, [FIRST_DAY, LAST_DAY]);
  assert.ok(!asked.sheets.flat().includes(TODAY), 'today is not added');
  assert.deepEqual(asked.sheets, [[FIRST_DAY, LAST_DAY]], 'the balance sheets: once, over the cards’ two days');
  assert.deepEqual(asked.ledger, [[BAR.from, BAR.to]], 'the Time sheet: once, over the bar');
  assert.deepEqual(asked.statements, [[BAR.from, LAST_DAY]], 'the span statements: once, over the books’ dates');
  // DRAWN: the page its state over those reads draws — its sections, and no One truth.
  assert.ok(React.isValidElement(tree), 'the page is drawn once the reads have answered');
  const html = unescape(renderToStaticMarkup(tree));
  assert.equal(html, drawn(stateOver()));
  assert.ok(!html.includes('data-home-checks'), 'no One truth');
});

// ── O3 · THE STATEMENTS ──────────────────────────────────────────────────────

test('O3 THE STATEMENTS — by content, each section still draws its chip, its P&L, its cash flow and its balance sheet, each card in its words with the books’ own figures: Quill’s fees less its rent its profit, its cash at the end its start with the month’s money in and out; your draws in and wages less your groceries your net income; each balance sheet its two days, what is owned and what is owed', () => {
  const heads = [STATEMENT_HEADS.budget, STATEMENT_HEADS.actual, STATEMENT_HEADS.versus];
  /** A P&L row with no Time tab row: no budget, its actual, no versus. */
  const actual = (name: string, cents: number): string[] => [name, BLANK, money(cents), BLANK];
  const march = 'Mar'; // the one month's head: one month, no Total
  assert.deepEqual(drawnSectionsOf(drawn(stateOver())), [
    {
      chip: QUILL.name,
      cards: [
        { kind: 'pnl', words: [
          PNL_TITLE, ...heads,
          REVENUE_FAMILIES[2].name, ...actual('Binding fees', FEES), ...actual(TOTAL_REVENUE_WORDS, FEES),
          COSTS_WORDS, COST_GROUPS[1].name, '›', BLANK, money(RENT), BLANK,
          ...actual(LLC_PROFIT_WORDS, FEES - RENT),
        ] },
        { kind: 'cash-flow', words: [
          CASH_FLOW_TITLE, march,
          CASH_START_WORDS, money(QUILL_START), REVENUE_IN_WORDS, `+${money(FEES)}`, COSTS_OUT_WORDS, money(-RENT), DRAWS_TO_YOU_WORDS, money(-DRAWS),
          CASH_END_WORDS, money(QUILL_END),
        ] },
        { kind: 'balance-sheet', words: [
          BALANCE_SHEET_TITLE, dayWords(BAR.from), dayWords(LAST_DAY),
          IT_OWNS_WORDS, 'Quill checking', money(QUILL_START), money(QUILL_END),
          YOUR_EQUITY_WORDS, money(QUILL_START), money(QUILL_END),
        ] },
      ],
    },
    {
      chip: PERSONAL_EYEBROW,
      cards: [
        { kind: 'pnl', words: [
          PNL_TITLE, ...heads,
          fromBooksWords([QUILL.name]), ...actual('Draws in', DRAWS),
          INCOME_WORDS, ...actual('Lumen wages', WAGES),
          LIFE_HOMEBASE_WORDS, ...actual('Groceries', GROCERIES),
          ...actual(YOUR_NET_INCOME_WORDS, DRAWS + WAGES - GROCERIES),
        ] },
        { kind: 'cash-flow', words: [
          CASH_FLOW_TITLE, march,
          CASH_START_WORDS, money(LUMEN_START), DRAWS_FROM_LLC_WORDS, `+${money(DRAWS)}`, LIFE_COSTS_OUT_WORDS, money(-GROCERIES),
          OTHER_IN_OUT_WORDS, '›', `+${money(WAGES)}`,
          CASH_END_WORDS, money(LUMEN_END),
        ] },
        { kind: 'balance-sheet', words: [
          BALANCE_SHEET_TITLE, dayWords(BAR.from), dayWords(LAST_DAY),
          YOU_OWN_WORDS, 'Lumen checking', money(LUMEN_START), money(LUMEN_END), QUILL.name, money(QUILL_START), money(QUILL_END),
          TOTAL_WORD, money(LUMEN_START + QUILL_START), money(LUMEN_END + QUILL_END),
          YOU_OWE_WORDS, 'Lumen card', money(CARD), money(CARD),
          NET_WORTH_WORDS, money(LUMEN_START + QUILL_START - CARD), money(LUMEN_END + QUILL_END - CARD),
        ] },
      ],
    },
  ]);
});
