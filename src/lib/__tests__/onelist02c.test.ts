/**
 * ONELIST-02c (Alex, 2026-12-24): THE CLEAN LIST CLEANS THE CHART ONLY — its Go adds chart rows and retires them, and sends nothing
 * for a charge or a plan; a row that retires waits while something is still held, and says what.
 *   K1 THE GO SENDS TWO KINDS OF REQUEST AND NO OTHER · K2 NO WAY TO SEND ANOTHER · K3 WHAT A ROW HOLDS, IN WORDS
 *   K4 THE READER · K5 THE READS
 * The reader and the plan run pure. The Go RUNS on this file's own stand-in: the preview answered with the real plan of the made-up
 * world as it then stands, the chart's three routes writing that world's chart, every request kept. The two files and the reads are
 * asked by their own syntax trees, through the one reader (src/lib/sourceText.ts). It pins this step's own files and lines alone
 * (PINS-01). No database, no browser, no network, no clock. The book, its accounts, subcategories, items, plans, bank rows, entries
 * and amounts here are made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { code } from '../sourceText';
import {
  CLEAN_DECISIONS, CLEAN_HEADS, planCleanList, readCleanList,
  type CleanListPlan, type CleanPlanRow, type WorldAccount, type WorldBankRow, type WorldBook, type WorldEntry, type WorldItem, type WorldSub,
} from '../coa/cleanList';
import { CLEAN_LIST_PANEL_WORDS, runCleanListGo, type GoSend } from '../coa/cleanListGo';
import type { UseLine, UsePlan } from '../coa/chartItems';
import { nextSubCode } from '../coa/subAccounts';

const READER = 'src/lib/coa/cleanList.ts';
const GO = 'src/lib/coa/cleanListGo.ts';
const ROUTE = 'src/app/api/chart-of-accounts/clean-list/preview/route.ts';
const ITEM_RULE = 'src/lib/coa/chartItems.ts';
const ITEM_BINDING = 'src/lib/coa/prismaChartItemDb.ts';

// The four routes there are, typed out here: the preview's, and the chart's three.
const PREVIEW_AT = '/api/chart-of-accounts/clean-list/preview';
const SUBS_AT = '/api/chart-of-accounts/sub-accounts';
const ITEMS_AT = '/api/chart-of-accounts/items';
const ACCOUNT_AT = '/api/chart-of-accounts/';

// ── A SMALL MADE-UP WORLD ────────────────────────────────────────────────────────────────────────────────────────

const LOFT = { name: 'Loft Savings', accountCode: '1370', entityType: 'personal' };
type Free<T> = { -readonly [K in keyof T]: T[K] };
/** A world whose chart the stand-in's routes write: one book, its bank account and one expense account, that account's subcategories and items; its entries, its bank rows and its plans. */
interface World {
  books: WorldBook[];
  accounts: Free<WorldAccount>[];
  subs: Free<WorldSub>[];
  items: Free<WorldItem>[];
  entries: WorldEntry[];
  bankRows: WorldBankRow[];
}
/** What the account holds: how many live lines, how many waiting charges, how many plans. */
interface Holding { readonly lines: number; readonly charges: number; readonly plans: number }
const holding = (lines: number, charges: number, plans: number): Holding => ({ lines, charges, plans });
const NOTHING = holding(0, 0, 0);
/** Every mix of holding a line, a waiting charge and a plan. */
const EIGHT: readonly Holding[] = [0, 1].flatMap((plans) => [0, 1].flatMap((charges) => [0, 1].map((lines) => holding(lines, charges, plans))));

/** The account Lantern Oil — holding what it is told to, each line and each charge $1.25 — with its subcategory Wick Trim and that one's item Brass Snuffer. Each plan has one line, and it names all three. */
function worldOf(held: Holding, retired = false): World {
  const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
  const entries: WorldEntry[] = [];
  const bankRows: WorldBankRow[] = [];
  const enter = (id: string, bankId: string | null, reversedById: string | null): void => {
    const isReversal = bankId === null;
    const cents = BigInt(125);
    entries.push({
      id, source: isReversal ? 'reversal' : 'plaid_txn', sourceId: bankId, isReversal, reversedById, createdAt: new Date(Date.UTC(2032, 0, 1, 0, 0, entries.length)).toISOString(),
      lines: [{ accountId: 'acct-lantern', type: isReversal ? 'C' : 'D', cents }, { accountId: 'acct-loft', type: isReversal ? 'D' : 'C', cents }],
    });
  };
  for (const n of upTo(held.lines)) {
    bankRows.push({ transactionId: `txn-line-${n}`, status: 'committed', bank: LOFT });
    enter(`entry-line-${n}`, `txn-line-${n}`, null);
  }
  // A waiting charge as an uncommit leaves one: its entry reversed, the reversal beside it, its bank row waiting.
  for (const n of upTo(held.charges)) {
    bankRows.push({ transactionId: `txn-wait-${n}`, status: 'pending_review', bank: LOFT });
    enter(`entry-wait-${n}`, `txn-wait-${n}`, `entry-wait-${n}-reversal`);
    enter(`entry-wait-${n}-reversal`, null, null);
  }
  const routines: UsePlan[] = upTo(held.plans).map((n) => ({ id: `plan-${n}`, name: `Lantern Round ${n}`, coa_code: '7870' }));
  const steps: UseLine[] = upTo(held.plans).map((n) => ({ id: `step-${n}`, routine_id: `plan-${n}`, activity: 'Wick Trim', items: 'Brass Snuffer', coa_code: null, is_active: true }));
  return {
    books: [{ id: 'book-fern', name: 'Fern Hollow', entityType: 'personal', plans: { entityType: 'personal', routines, lines: steps, vendors: [] } }],
    accounts: [
      { id: 'acct-loft', bookId: 'book-fern', code: '1370', name: 'Loft Savings', retired: false },
      { id: 'acct-lantern', bookId: 'book-fern', code: '7870', name: 'Lantern Oil', retired },
    ],
    subs: [{ id: 'sub-wick', accountId: 'acct-lantern', code: '10', name: 'Wick Trim', retired }],
    items: [{ id: 'item-snuffer', subId: 'sub-wick', code: '10', name: 'Brass Snuffer', retired }],
    entries, bankRows,
  };
}

const cells = (subcategory: string, item: string, decision: string): string[] => ['Personal', 'Lantern Oil', subcategory, item, '7870', decision];
/** The three rows a list may hold of that world: the account's, its subcategory's and its item's. */
const AT_LEVEL: readonly (readonly [string, (decision: string) => string[]])[] = [
  ['the account', (decision) => cells('', '', decision)],
  ['its subcategory', (decision) => cells('Wick Trim', '', decision)],
  ['its item', (decision) => cells('Wick Trim', 'Brass Snuffer', decision)],
];
const sheet = (head: readonly string[], rows: readonly (readonly string[])[]): string => [head, ...rows].map((row) => row.join('\t')).join('\n');
function planOf(world: World, ...rows: string[][]): CleanListPlan {
  const read = readCleanList(sheet(CLEAN_HEADS, rows));
  return read.ok ? planCleanList(read, world) : assert.fail(read.words);
}
const fateOf = (row: CleanPlanRow): string => row.fate.map((part) => `[${part.tone}] ${part.words}`).join(' · ');
const NO_CALLS = { adds: [], retire: null };
const retires = (decision: string): boolean => decision === 'RETIRE' || decision === 'MERGE';

// ── K1 · THE GO SENDS TWO KINDS OF REQUEST AND NO OTHER ──────────────────────────────────────────────────────────

type Body = Record<string, unknown>;
type Request = [string, string, Body];
/** The stand-in: the preview answers with the real plan of the world as it stands, the chart's three routes write its chart, and every request is kept. Any other request is answered 404. */
function standIn(world: World): { requests: Request[]; send: GoSend } {
  const requests: Request[] = [];
  const send: GoSend = async (method, route, sent) => {
    const body = JSON.parse(JSON.stringify(sent)) as Body;
    requests.push([method, route, body]);
    const answer = (status: number, json: unknown) => ({ status, text: async () => JSON.stringify(json) });
    if (method === 'POST' && route === PREVIEW_AT) {
      const read = readCleanList(String(body.text));
      return read.ok ? answer(200, { plan: planCleanList(read, world) }) : answer(read.status, { error: read.words });
    }
    if (method === 'POST' && route === SUBS_AT) {
      const made = { id: `sub-${world.subs.length + 1}`, accountId: String(body.accountId), code: nextSubCode(world.subs.map((sub) => sub.code)) ?? assert.fail('no code left'), name: String(body.name), retired: false };
      world.subs.push(made);
      return answer(201, { subAccount: made });
    }
    if (method === 'POST' && route === ITEMS_AT) {
      const under = world.items.filter((item) => item.subId === body.subAccountId);
      const made = { id: `item-${world.items.length + 1}`, subId: String(body.subAccountId), code: nextSubCode(under.map((item) => item.code)) ?? assert.fail('no code left'), name: String(body.name), retired: false };
      world.items.push(made);
      return answer(201, { item: made });
    }
    const held = method !== 'PATCH' ? undefined
      : route === SUBS_AT ? world.subs.find((sub) => sub.id === body.id)
        : route === ITEMS_AT ? world.items.find((item) => item.id === body.id)
          : world.accounts.find((account) => `${ACCOUNT_AT}${account.id}` === route);
    if (held === undefined) return answer(404, { error: 'made-up: no such row' });
    held.retired = body.archived === true;
    return answer(200, { success: true });
  };
  return { requests, send };
}
/** What a request is, by its method, its route and every key of its body: a preview, or one of the five the Go may send — anything else fails here. */
function kindOf([method, route, body]: Request): string {
  const keys = Object.keys(body).sort().join(',');
  if (method === 'POST' && route === PREVIEW_AT && keys === 'text') return 'preview';
  if (method === 'POST' && route === SUBS_AT && keys === 'accountId,name') return 'a subcategory added';
  if (method === 'POST' && route === ITEMS_AT && keys === 'name,subAccountId') return 'an item added';
  if (method === 'PATCH' && route === `${ACCOUNT_AT}acct-lantern` && keys === 'archived' && body.archived === true) return 'an account retired';
  if (method === 'PATCH' && route === SUBS_AT && keys === 'archived,id' && body.archived === true) return 'a subcategory retired';
  if (method === 'PATCH' && route === ITEMS_AT && keys === 'archived,id' && body.archived === true) return 'an item retired';
  return assert.fail(`the Go sent ${method} ${route} ${JSON.stringify(body)}`);
}

test('K1 THE GO SENDS TWO KINDS OF REQUEST AND NO OTHER (RUN, 512 times) — an account over every mix of holding a line, a waiting charge and a plan, and every decision for its row, its subcategory\'s and its item\'s, with a subcategory and an item to add beside them: each request is an add or a retire of a chart row; the entries, the bank rows and the plans end as they were; the account retires exactly when its row says so and it holds nothing; what a plan uses is not retired', async () => {
  const sent = new Map<string, number>();
  let runs = 0;
  for (const held of EIGHT) {
    for (const account of CLEAN_DECISIONS) for (const subcategory of CLEAN_DECISIONS) for (const item of CLEAN_DECISIONS) {
      runs += 1;
      const at = `${JSON.stringify(held)} — ${account} · ${subcategory} · ${item}`;
      const world = worldOf(held);
      const books = () => structuredClone({ entries: world.entries, bankRows: world.bankRows, plans: world.books.map((book) => book.plans) });
      const before = books();
      const text = sheet(CLEAN_HEADS, [
        cells('', '', account), cells('Wick Trim', '', subcategory), cells('Wick Trim', 'Brass Snuffer', item),
        cells('Glass Shades', '', 'KEEP'), cells('Glass Shades', 'Blue Shade', 'KEEP'),
      ]);
      const { requests, send } = standIn(world);
      const out = await runCleanListGo({ text, send, keepGoing: () => true, onProgress: () => undefined });

      // EVERY REQUEST IS A PREVIEW, AN ADD OR A RETIRE.
      for (const request of requests) { const kind = kindOf(request); sent.set(kind, (sent.get(kind) ?? 0) + 1); }
      // THE BOOKS END AS THEY WERE.
      assert.deepEqual(books(), before, at);
      // THE ACCOUNT RETIRES exactly when its row says so and it holds nothing; WHAT A PLAN USES IS NOT RETIRED.
      const [, lantern] = world.accounts;
      assert.equal(lantern.retired, retires(account) && held.lines + held.charges + held.plans === 0, at);
      if (held.plans > 0) assert.deepEqual([lantern.retired, world.subs[0].retired, world.items[0].retired], [false, false, false], at);

      // AND THE RUN, REQUEST BY REQUEST: a preview; the subcategory added; a preview; its item; a preview; the retires in the list's order; the last preview.
      const preview: Request = ['POST', PREVIEW_AT, { text }];
      const stays = account === 'KEEP';
      const added: Request[] = stays ? [['POST', SUBS_AT, { accountId: 'acct-lantern', name: 'Glass Shades' }]] : [];
      const under: Request[] = stays ? [['POST', ITEMS_AT, { subAccountId: 'sub-2', name: 'Blue Shade' }]] : [];
      const retired: Request[] = [
        ...(lantern.retired ? [['PATCH', `${ACCOUNT_AT}acct-lantern`, { archived: true }] satisfies Request] : []),
        ...(stays && retires(subcategory) && held.plans === 0 ? [['PATCH', SUBS_AT, { id: 'sub-wick', archived: true }] satisfies Request] : []),
        ...(stays && subcategory === 'KEEP' && retires(item) && held.plans === 0 ? [['PATCH', ITEMS_AT, { id: 'item-snuffer', archived: true }] satisfies Request] : []),
      ];
      assert.deepEqual(requests, [preview, ...added, preview, ...under, preview, ...retired, preview], at);
      assert.deepEqual([out.line, out.stopped, out.notDone, out.plan?.calls], [`Done — ${added.length + under.length} added, ${retired.length} retired; 0 not done`, null, [], 0], at);
    }
  }
  // EACH OF THE FIVE WAS SENT — how often the 512 runs come to, and four previews a run.
  assert.equal(runs, 512);
  assert.deepEqual(Object.fromEntries(sent), {
    preview: 2048, 'a subcategory added': 128, 'an item added': 128, 'an account retired': 32, 'a subcategory retired': 32, 'an item retired': 8,
  });
});

// ── K2 · NO WAY TO SEND ANOTHER ──────────────────────────────────────────────────────────────────────────────────

/** Every node of a file's own syntax tree, its comments gone. */
function nodesOf(file: string): ts.Node[] {
  const out: ts.Node[] = [];
  const walk = (node: ts.Node): void => { out.push(node); ts.forEachChild(node, walk); };
  walk(ts.createSourceFile(file, code(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
  return out;
}
/** Every string a file types: a literal's text, and each typed piece of a template. */
const stringsOf = (nodes: readonly ts.Node[]): string[] =>
  nodes.flatMap((node) => (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? [node.text] : []));
const namesOf = (nodes: readonly ts.Node[]): string[] => nodes.filter(ts.isIdentifier).map((node) => node.text);

test('K2 NO WAY TO SEND ANOTHER (the two files\' own syntax trees) — the Go names the preview\'s route and the chart\'s three, the plan names none; from the slices it takes four words; neither file has a name for a commit, a plan\'s move, a closed month or a Goes to; a row\'s calls are its adds and its retire; the panel says neither commit nor move', () => {
  const go = nodesOf(GO);
  const reader = nodesOf(READER);
  // THE ROUTES: the preview's, the subcategories', the items' and an account's own.
  assert.deepEqual(stringsOf(go).filter((text) => text.includes('/api')), [PREVIEW_AT, SUBS_AT, ITEMS_AT, ACCOUNT_AT]);
  assert.deepEqual(stringsOf(reader).filter((text) => text.includes('/api')), []);
  // WHAT IT TAKES FROM THE SLICES: their words, and nothing that sends.
  const slices = go.filter(ts.isImportDeclaration).filter((from) => ts.isStringLiteral(from.moduleSpecifier) && from.moduleSpecifier.text.endsWith('/rowsInSlices'));
  assert.equal(slices.length, 1);
  assert.equal(slices[0].importClause?.getText(), '{ noReasonWords, notJsonWords, runningWords, type RunWords }');
  assert.ok(reader.filter(ts.isImportDeclaration).every((from) => !from.moduleSpecifier.getText().includes('rowsInSlices')));
  // NO NAME, and no string, for what neither does.
  for (const [file, nodes] of [[GO, go], [READER, reader]] as const) {
    assert.deepEqual([...namesOf(nodes), ...stringsOf(nodes)].filter((text) => /commit|movePlans|closedMonth|goesTo/i.test(text)), [], file);
  }
  // A ROW'S CALLS: its adds and its retire.
  const calls = reader.filter(ts.isInterfaceDeclaration).filter((node) => node.name.text === 'RowCalls');
  assert.deepEqual(calls.map((node) => node.members.map((member) => member.name?.getText())), [['adds', 'retire']]);
  // THE PANEL'S WORDS.
  assert.equal(CLEAN_LIST_PANEL_WORDS.goTitle, 'Make every add and retire this preview shows in green');
  assert.equal(CLEAN_LIST_PANEL_WORDS.nothingToDo, 'Nothing to make — no row of this preview adds or retires anything');
  assert.deepEqual(Object.values(CLEAN_LIST_PANEL_WORDS).filter((words) => /commit|move/i.test(words)), []);
});

// ── K3 · WHAT A ROW HOLDS, IN WORDS ──────────────────────────────────────────────────────────────────────────────

test('K3 WHAT A ROW HOLDS, IN WORDS — an account that retires says the parts it holds that are not zero, one and many, a thousand with its separator; a subcategory or an item says how many plans use it; each waits with no call, for RETIRE and for MERGE; and one retired already is said so whatever it still holds', () => {
  for (const decision of ['RETIRE', 'MERGE']) {
    const only = (world: World, row: string[]) => {
      const plan = planOf(world, row);
      const [said] = plan.rows;
      return { kind: said.kind, fate: fateOf(said), lines: said.lines, calls: said.calls, all: plan.calls, counts: plan.counts.slice(0, 4) };
    };
    const [ofAccount, ofSub, ofItem] = AT_LEVEL.map(([, row]) => row(decision));
    const waits = (fate: string, lines = '—') => ({ kind: 'wait', fate: `[wait] ${fate}`, lines, calls: NO_CALLS, all: 0, counts: ['0 stay', '0 retire', '1 waits on you', '0 refused'] });
    const done = (fate: string, lines = '—') => ({ kind: 'retire', fate: `[stay] ${fate}`, lines, calls: NO_CALLS, all: 0, counts: ['0 stay', '1 retires', '0 wait on you', '0 refused'] });

    // THE ACCOUNT: the parts that are not zero, joined as a list is.
    for (const [held, words, lines] of [
      [holding(1, 0, 0), '1 line', '1 line ($1.25)'],
      [holding(3, 0, 0), '3 lines', '3 lines ($3.75)'],
      [holding(0, 1, 0), '1 waiting charge', '—'],
      [holding(0, 40, 0), '40 waiting charges', '—'],
      [holding(0, 0, 1), '1 plan', '—'],
      [holding(0, 0, 2), '2 plans', '—'],
      [holding(2, 1, 0), '2 lines and 1 waiting charge', '2 lines ($2.50)'],
      [holding(1, 0, 3), '1 line and 3 plans', '1 line ($1.25)'],
      [holding(0, 2, 1), '2 waiting charges and 1 plan', '—'],
      [holding(2, 1, 1), '2 lines, 1 waiting charge and 1 plan', '2 lines ($2.50)'],
      [holding(1000, 1000, 1000), '1,000 lines, 1,000 waiting charges and 1,000 plans', '1,000 lines ($1,250.00)'],
    ] as const) {
      assert.deepEqual(only(worldOf(held), ofAccount), waits(`holds ${words} — it retires once it holds none`, lines), `${decision} — ${words}`);
      // RETIRED ALREADY: said so, whatever it still holds.
      assert.deepEqual(only(worldOf(held, true), ofAccount), done('already retired', lines), `${decision}, retired — ${words}`);
    }
    // THE SUBCATEGORY AND THE ITEM: the plans that use one — never what the account holds beside them.
    for (const [level, row] of [['subcategory', ofSub], ['item', ofItem]] as const) {
      for (const [plans, words] of [[1, '1 plan uses it'], [3, '3 plans use it'], [1000, '1,000 plans use it']] as const) {
        assert.deepEqual(only(worldOf(holding(0, 0, plans)), row), waits(`${words} — it retires once none does`), `${decision} — ${level}, ${words}`);
        assert.deepEqual(only(worldOf(holding(1, 1, plans), true), row), done('already retired'), `${decision}, retired — ${level}, ${words}`);
      }
    }
    // HOLDING NOTHING, AND USED BY NOTHING: each retires, by its one call — with a line and a waiting charge on its account, the lower two still do.
    const going = (level: string, id: string, words: string) => ({ kind: 'retire', fate: '[go] retires', lines: '—', calls: { adds: [], retire: { level, id, words } }, all: 1, counts: ['0 stay', '1 retires', '0 wait on you', '0 refused'] });
    assert.deepEqual(only(worldOf(NOTHING), ofAccount), going('category', 'acct-lantern', 'P-7870 Lantern Oil'));
    assert.deepEqual(only(worldOf(holding(1, 1, 0)), ofSub), going('subcategory', 'sub-wick', 'P-7870 Lantern Oil › Wick Trim'));
    assert.deepEqual(only(worldOf(holding(1, 1, 0)), ofItem), going('item', 'item-snuffer', 'P-7870 Lantern Oil › Wick Trim › Brass Snuffer'));
  }
});

// ── K4 · THE READER ──────────────────────────────────────────────────────────────────────────────────────────────

test('K4 THE READER — six heads; a list with a Goes to column, blank or filled with anything and wherever it stands, reads and plans as the same list without it; and MERGE plans as RETIRE at each level, whatever is held', () => {
  assert.deepEqual([...CLEAN_HEADS], ['Entity', 'Category', 'Subcategory', 'Item / Service', 'Code', 'Decision']);

  // THE COLUMN: every decision at every level, a row each kind of refusal, a row off the chart, and a blank row — with the column and without.
  const rows: string[][] = [
    ...AT_LEVEL.flatMap(([, row]) => CLEAN_DECISIONS.map((decision) => row(decision))),
    ['', '', '', '', '', ''],
    ['Household', 'Lantern Oil', '', '', '7870', 'KEEP'],
    ['Personal', 'Lantern Oil', '', 'Brass Snuffer', '7870', 'KEEP'],
    ['Personal', 'Lantern Oil', '', '', '', 'KEEP'],
    ['Personal', '', '', '', '7870', 'KEEP'],
    cells('', '', 'maybe'),
    ['Personal', '', 'Glass Shades', '', '', 'KEEP'],
    cells('Glass Shades', '', 'KEEP'),
  ];
  const without = readCleanList(sheet(CLEAN_HEADS, rows));
  if (!without.ok) assert.fail(without.words);
  assert.deepEqual(without.rows.map((row) => row.row), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21], 'the blank row is counted, and is no row');
  const plan = planCleanList(without, worldOf(NOTHING));
  const FILLS = ['', 'P-7870 Lantern Oil', '7870', 'anything › at › all › here', '1370 Loft Savings before Jan 9 2032 · 7870 Lantern Oil from Jan 9 2032', 'KEEP', '"a quoted cell, with a ""quote"" in it"'];
  /** The same sheet with a column more, at a place among the others: its head, and what it holds in each row. */
  const withColumn = (at: number, head: string, cellOf: (n: number) => string): string =>
    sheet([...CLEAN_HEADS.slice(0, at), head, ...CLEAN_HEADS.slice(at)], rows.map((row, n) => [...row.slice(0, at), cellOf(n), ...row.slice(at)]));
  for (const at of [0, 3, 6]) {
    for (const [what, cellOf] of [...FILLS.map((fill) => [fill, () => fill] as const), ['each row its own', (n: number) => FILLS[n % FILLS.length]] as const]) {
      for (const head of ['Goes to', 'GOES  TO']) {
        const read = readCleanList(withColumn(at, head, cellOf));
        assert.deepEqual(read, without, `${head} at ${at}: ${what}`);
        assert.deepEqual(read.ok && planCleanList(read, worldOf(NOTHING)), plan, `${head} at ${at}: ${what}`);
      }
    }
  }
  // Twice in the header, it is passed over twice.
  assert.deepEqual(readCleanList(sheet([...CLEAN_HEADS, 'Goes to', 'Goes to'], rows.map((row) => [...row, FILLS[1], FILLS[3]]))), without);

  // MERGE READS AS RETIRE — and at each level, whatever is held and whether it is retired already, it plans as RETIRE does.
  assert.deepEqual(without.rows.slice(0, 4).map((row) => [row.decisionCell, row.decision]), [['KEEP', 'KEEP'], ['MERGE', 'RETIRE'], ['RETIRE', 'RETIRE'], ['YOUR CALL', 'YOUR CALL']]);
  const kinds = new Set<string>();
  for (const held of EIGHT) for (const retired of [false, true]) for (const [level, row] of AT_LEVEL) {
    const said = (decision: string): CleanListPlan => {
      const made = planOf(worldOf(held, retired), row(decision));
      assert.equal(made.rows[0].decision, decision, 'the cell is shown as it was typed');
      return { ...made, rows: made.rows.map((one) => ({ ...one, decision: 'either' })) };
    };
    const merge = said('MERGE');
    assert.deepEqual(merge, said('RETIRE'), `${level}, ${JSON.stringify(held)}, ${retired ? 'retired' : 'active'}`);
    kinds.add(fateOf(merge.rows[0]).slice(0, 6));
  }
  assert.deepEqual([...kinds].sort(), ['[go] r', '[stay]', '[wait]'], 'it retires, it is retired already, and it waits — each met');
});

// ── K5 · THE READS ───────────────────────────────────────────────────────────────────────────────────────────────

test('K5 THE READS — the route names no closed month, no Sub-account and no date; it reads a bank row by the bank\'s id, its status and its account\'s three fields; and a plan is read by its id, its name and its code', () => {
  const route = nodesOf(ROUTE);
  assert.deepEqual([...namesOf(route), ...stringsOf(route)].filter((text) => /closing|closed_?month|^closed$|^subAccount$|^date$|period|getFullYear|getMonth|_date$/i.test(text)), []);
  /** The select of the one findMany of a table in a file, as it is typed. */
  const selectOf = (nodes: readonly ts.Node[], read: string): string => {
    const calls = nodes.filter(ts.isCallExpression).filter((call) => call.expression.getText() === `${read}.findMany`);
    assert.equal(calls.length, 1, `${read} is read once`);
    const [asked] = calls[0].arguments;
    const select = ts.isObjectLiteralExpression(asked) ? asked.properties.find((property) => property.name?.getText() === 'select') : undefined;
    return select !== undefined && ts.isPropertyAssignment(select) ? select.initializer.getText() : assert.fail(`${read} is read with no select`);
  };
  assert.equal(selectOf(route, 'prisma.transactions'), '{ transactionId: true, review_status: true, accounts: { select: { name: true, accountCode: true, entityType: true } } }');
  // THE SHARED READ of a book's plans, and the rule that finds an account's among them: no day of a plan.
  const binding = nodesOf(ITEM_BINDING);
  assert.equal(selectOf(binding, 'client.operations_routines'), '{ id: true, name: true, coa_code: true }');
  assert.deepEqual([...namesOf(binding), ...namesOf(nodesOf(ITEM_RULE))].filter((text) => /^Dated|_date$/.test(text)), []);
});
