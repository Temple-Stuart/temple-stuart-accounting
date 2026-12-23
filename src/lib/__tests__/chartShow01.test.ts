/**
 * CHARTSHOW-01 (2026-12-23) — EVERY ACTIVE ACCOUNT DRAWN ON THE BOOKS' CHART ONCE ITS READS LAND, A $0 ONE TOO.
 *
 * The chart's table (src/components/bookkeeping/COAManagementTable.tsx) takes one optional prop more, `zeroShownAtStart`.
 * Handed, the state that shows the active accounts at $0 starts true: once the table's reads land, every active account
 * is drawn whatever its balance, each with "+ add a subcategory" under it. Not handed — or handed false — that state
 * starts false and those accounts wait behind their toggle, unchanged. src/app/chart-of-accounts/page.tsx hands the mark
 * bare; Trade Log's mount (src/app/trade-log/page.tsx) and BudgetingPage's (src/components/dashboard/BudgetingPage.tsx)
 * hand none. The toggle, its words and its press are untouched: the mark is where the state starts, and a press still
 * turns it over.
 *
 *   C1 WITH THE MARK, RUN · C2 WITHOUT IT, RUN · C3 THE MARK IS A START, NOT A LOCK, RUN · C4 THE MOUNTS · C5 THE TABLE
 *
 * The table runs as React runs it, as far as it needs: bookname01.test.ts's `mounted`, grown by useMemo and useCallback,
 * each kept while its deps are the same. Its four reads are answered from a made-up chart by a stand-in for fetch that
 * refuses any other request by name and is put back after each test; the drawn tree is read as markup. Made-up
 * everything: the book, its three accounts, their names, codes and cents.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import COAManagementTable from '@/components/bookkeeping/COAManagementTable';
import { ADD_TYPE_WORDS } from '../coa/subAccounts';
import { code } from '../sourceText';

Object.assign(globalThis, { React }); // the table's JSX reads React as a global under tsx (onelist02.test.ts's way)

const TABLE = 'src/components/bookkeeping/COAManagementTable.tsx';
const PAGE = 'src/app/chart-of-accounts/page.tsx';
const TRADE_LOG = 'src/app/trade-log/page.tsx';
const BUDGETING = 'src/components/dashboard/BudgetingPage.tsx';
/** The mark's name, as the table takes it. */
const MARK = 'zeroShownAtStart';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

// ── The made-up chart ────────────────────────────────────────────────────────────────────────────────────────────────

/** A sole proprietor's book. */
const BOOK = { id: 'book-made-up-kiln', name: 'Kiln Lane Pottery', entityType: 'sole_prop' } as const;
interface MadeAccount {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly family: 'asset' | 'revenue';
  readonly balanceType: 'D' | 'C';
  /** Its settled balance, in cents. */
  readonly cents: number;
  readonly retired: boolean;
}
/** An active asset holding a balance. */
const HELD: MadeAccount = { id: 'acct-made-up-1010', code: '1010', name: 'Clay Fund Drawer', family: 'asset', balanceType: 'D', cents: 48250, retired: false };
/** A retired asset at $0. */
const RETIRED: MadeAccount = { id: 'acct-made-up-1090', code: '1090', name: 'Old Float Tin', family: 'asset', balanceType: 'D', cents: 0, retired: true };
/** An active revenue account at $0 — the only account of its family. */
const ZERO: MadeAccount = { id: 'acct-made-up-4120', code: '4120', name: 'Glaze Class Fees', family: 'revenue', balanceType: 'C', cents: 0, retired: false };
/** The book's accounts, by code — no subcategory, no item. */
const CHART: readonly MadeAccount[] = [HELD, RETIRED, ZERO];
const MADE_AT = '2031-04-02T10:00:00.000Z';

/** The table's four reads on mount, in the order they go out, each answered as its route answers it: the balances
 *  (src/app/api/chart-of-accounts/balances/route.ts — every account, retired too, its balances as strings), the chart
 *  (src/app/api/chart-of-accounts/route.ts — the active accounts, their balances as numbers), then the subcategories and
 *  the items, none of either. */
const READS: readonly (readonly [string, unknown])[] = [
  [`/api/chart-of-accounts/balances?entityId=${BOOK.id}&include_archived=true`, {
    accounts: CHART.map((a) => ({ id: a.id, code: a.code, name: a.name, accountType: a.family, balanceType: a.balanceType, settledBalance: String(a.cents), pendingBalance: '0', entityId: BOOK.id, entityType: BOOK.entityType, subType: null, is_archived: a.retired })),
  }],
  [`/api/chart-of-accounts?entity_id=${BOOK.id}`, {
    accounts: CHART.filter((a) => !a.retired).map((a) => ({ id: a.id, code: a.code, name: a.name, accountType: a.family, balanceType: a.balanceType, subType: null, settledBalance: a.cents, pendingBalance: 0, version: 1, is_archived: false, entity_id: BOOK.id, entity_type: BOOK.entityType, createdAt: MADE_AT, updatedAt: MADE_AT })),
  }],
  [`/api/chart-of-accounts/sub-accounts?entity_id=${BOOK.id}&include_archived=true`, { subAccounts: [] }],
  [`/api/chart-of-accounts/items?entity_id=${BOOK.id}&include_archived=true`, { items: [] }],
];
const FOUR_READS: readonly string[] = READS.map(([url]) => url);

/** fetch, answered from the made-up chart: each of the four reads at 200, as JSON; any other request — or one sent with
 *  a method or a body — refused by name. Every request is kept, in the order it was sent; restore puts fetch back. */
function servedChart(): { readonly sent: string[]; readonly restore: () => void } {
  const sent: string[] = [];
  const before = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    sent.push(url);
    const read = READS.find(([at]) => at === url);
    if (read === undefined || init !== undefined) throw new Error(`chartShow01: the table asked for ${url}${init === undefined ? '' : ' with a method or a body'} — not one of its four reads`);
    return new Response(JSON.stringify(read[1]), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { sent, restore: () => { globalThis.fetch = before; } };
}

// ── The table, run ───────────────────────────────────────────────────────────────────────────────────────────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked (bookname01.test.ts's). */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/** Deps that name the same values, one by one — React's test for keeping a memo, a callback or an effect. */
const sameDeps = (now: readonly unknown[] | undefined, was: readonly unknown[] | undefined): boolean =>
  now !== undefined && was !== undefined && now.length === was.length && now.every((d, i) => Object.is(d, was[i]));

/** A component run as React runs it, as far as the table needs — bookname01.test.ts's `mounted`, grown by useMemo and
 *  useCallback: its states kept in call order; each memo, and each callback, kept while its deps are the same and made
 *  again when they change; after each draw, every effect whose deps changed runs, its last cleanup first. Those four
 *  kinds and no other: a hook of a fifth kind finds no handler and throws. A state's start is kept as it is handed, as
 *  bookname01's is — the table's one start handed as a function, its add form's, is read only inside that form, which no
 *  test here opens. */
function mounted<P>(component: (props: P) => React.ReactNode, props: P) {
  const states: unknown[] = [];
  const memos: { deps: readonly unknown[] | undefined; value: unknown }[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (): React.ReactNode => {
    let s = 0;
    let m = 0;
    let e = 0;
    const memo = (make: () => unknown, deps: readonly unknown[] | undefined): unknown => {
      const at = m++;
      const was = memos[at];
      if (was !== undefined && sameDeps(deps, was.deps)) return was.value;
      const value = make();
      memos[at] = { deps, value };
      return value;
    };
    const dispatcher = {
      useState: (initial: unknown) => {
        const at = s++;
        if (first) states[at] = initial;
        return [states[at], (next: unknown) => { states[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[at]) : next; }];
      },
      useMemo: (make: () => unknown, deps?: readonly unknown[]) => memo(make, deps),
      useCallback: (callback: unknown, deps?: readonly unknown[]) => memo(() => callback, deps),
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        if (!sameDeps(deps, was.deps)) { was.deps = deps; was.run = run; }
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
/** Let every pending answer land — the stand-in's answers and their bodies (bookname01.test.ts's). */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };

type TableProps = Parameters<typeof COAManagementTable>[0];
type Mark = Pick<TableProps, 'zeroShownAtStart'>;
/** The made-up book's three props, and the mark as a test hands it, or not at all. */
const propsOf = (mark: Mark): TableProps => ({ entityId: BOOK.id, entityName: BOOK.name, entityType: BOOK.entityType, ...mark });
/** The table mounted over the made-up chart, and drawn again once its four reads have landed. */
async function landed(mark: Mark): Promise<{ readonly draw: () => React.ReactNode }> {
  const table = mounted(COAManagementTable, propsOf(mark));
  table.draw(); // the first draw: its four reads go out
  await settled();
  return table;
}
/** What the table drew, as markup. */
const markupOf = (tree: React.ReactNode): string => renderToStaticMarkup(tree as React.ReactElement);
/** How many times an account's own row (its data-account) is drawn, and the "+ add a subcategory" row under it. */
const drawn = (html: string, a: MadeAccount): { readonly row: number; readonly add: number } => ({ row: count(html, `data-account="${a.code}"`), add: count(html, `<tr data-type-add="${a.code}">`) });
/** An account drawn once, and in the row right under its own, "+ add a subcategory" — its words read from their file. */
const standsWithItsAdd = (html: string, a: MadeAccount): void => {
  assert.deepEqual(drawn(html, a), { row: 1, add: 1 }, `${a.name}: its row, and its add row`);
  const row = html.indexOf(`data-account="${a.code}"`);
  const add = html.indexOf(`<tr data-type-add="${a.code}">`);
  assert.ok(row < add && count(html.slice(row, add), 'data-account=') === 1, `${a.name}: the add row stands under its own row`);
  assert.ok(html.slice(add, html.indexOf('</tr>', add)).includes(`>${ADD_TYPE_WORDS}</button>`), `${a.name}: its add row says ${ADD_TYPE_WORDS}`);
};
/** The $0 toggle as drawn: the one button whose words name the $0 balance. */
const zeroToggle = (tree: React.ReactNode): El => {
  const found = elementsIn(tree).filter((el) => {
    const words = el.props.children;
    return el.type === 'button' && typeof words === 'string' && words.includes('with $0 balance');
  });
  assert.equal(found.length, 1, 'one $0 toggle');
  return found[0];
};
const press = (button: El): void => { (button.props.onClick as () => void)(); };

// ── C1 WITH THE MARK, RUN ────────────────────────────────────────────────────────────────────────────────────────────

test('C1 WITH THE MARK, RUN — once the four reads land, both active accounts are drawn: the $0 one in its own family’s section, drawn for it (its data-band), and each with “+ add a subcategory” under it; the retired one is not drawn', async () => {
  const served = servedChart();
  try {
    const table = await landed({ zeroShownAtStart: true });
    const html = markupOf(table.draw());
    assert.deepEqual(served.sent, FOUR_READS, 'the four reads, each once, and nothing else');
    assert.ok(html.includes(`data-coa-table="${BOOK.id}"`), 'the table itself — neither its loading nor its failure line');
    for (const a of [HELD, ZERO]) standsWithItsAdd(html, a);
    assert.equal(count(html, ADD_TYPE_WORDS), 2, '“+ add a subcategory” twice — once under each of the two');
    assert.equal(count(html, `data-band="${ZERO.family}"`), 1, 'the $0 account’s family drawn — its section, once');
    assert.ok(html.indexOf(`data-band="${ZERO.family}"`) < html.indexOf(`data-account="${ZERO.code}"`), 'the $0 account under its section');
    assert.deepEqual(drawn(html, RETIRED), { row: 0, add: 0 }, 'the retired account not drawn');
    assert.ok(!html.includes(RETIRED.name), 'nor named');
  } finally {
    served.restore();
  }
});

// ── C2 WITHOUT IT, RUN — THE TABLE AS IT STANDS TODAY ────────────────────────────────────────────────────────────────

test('C2 WITHOUT IT, RUN — THE TABLE AS IT STANDS TODAY: with no mark, and again with the mark handed false, the $0 account is not drawn, its family’s section not at all, and “+ add a subcategory” stands once — under the account holding a balance', async () => {
  const marks: readonly (readonly [string, Mark])[] = [['no mark', {}], ['the mark handed false', { zeroShownAtStart: false }]];
  for (const [name, mark] of marks) {
    const served = servedChart();
    try {
      const table = await landed(mark);
      const html = markupOf(table.draw());
      assert.deepEqual(served.sent, FOUR_READS, `${name}: the four reads, each once, and nothing else`);
      assert.ok(html.includes(`data-coa-table="${BOOK.id}"`), `${name}: the table itself`);
      assert.deepEqual(drawn(html, ZERO), { row: 0, add: 0 }, `${name}: the $0 account not drawn`);
      assert.equal(count(html, `data-band="${ZERO.family}"`), 0, `${name}: its family’s section not drawn at all`);
      assert.equal(count(html, ADD_TYPE_WORDS), 1, `${name}: “+ add a subcategory” once`);
      standsWithItsAdd(html, HELD);
      assert.deepEqual(drawn(html, RETIRED), { row: 0, add: 0 }, `${name}: the retired account not drawn`);
    } finally {
      served.restore();
    }
  }
});

// ── C3 THE MARK IS A START, NOT A LOCK, RUN ──────────────────────────────────────────────────────────────────────────

test('C3 THE MARK IS A START, NOT A LOCK, RUN — with the mark, the $0 toggle pressed once: the $0 account leaves, its section with it; pressed again: both are back. With no mark, pressed once: it is drawn. A press reads nothing', async () => {
  const shown = (html: string): readonly [number, number] => [drawn(html, ZERO).row, count(html, `data-band="${ZERO.family}"`)];
  const marked = servedChart();
  try {
    const table = await landed({ zeroShownAtStart: true });
    let tree = table.draw();
    assert.deepEqual(shown(markupOf(tree)), [1, 1], 'with the mark: drawn from the start');
    press(zeroToggle(tree));
    tree = table.draw();
    const hidden = markupOf(tree);
    assert.deepEqual(shown(hidden), [0, 0], 'pressed once: the $0 account leaves, and its section');
    assert.equal(drawn(hidden, HELD).row, 1, 'the account holding a balance stays');
    press(zeroToggle(tree));
    assert.deepEqual(shown(markupOf(table.draw())), [1, 1], 'pressed again: it is back');
    assert.deepEqual(marked.sent, FOUR_READS, 'a press reads nothing');
  } finally {
    marked.restore();
  }
  const bare = servedChart();
  try {
    const table = await landed({});
    const tree = table.draw();
    assert.deepEqual(shown(markupOf(tree)), [0, 0], 'with no mark: hidden at the start');
    press(zeroToggle(tree));
    assert.deepEqual(shown(markupOf(table.draw())), [1, 1], 'pressed once: it is drawn');
    assert.deepEqual(bare.sent, FOUR_READS, 'a press reads nothing');
  } finally {
    bare.restore();
  }
});

// ── C4 THE MOUNTS, BY EACH FILE'S OWN SYNTAX TREE ────────────────────────────────────────────────────────────────────

/** Every mount of the table in a file, by the file's own syntax tree: each <COAManagementTable …>'s attributes. */
const mountsIn = (file: string): ts.JsxAttributes[] => {
  const source = ts.createSourceFile(file, code(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: ts.JsxAttributes[] = [];
  const walk = (node: ts.Node): void => {
    if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && node.tagName.getText() === 'COAManagementTable') found.push(node.attributes);
    ts.forEachChild(node, walk);
  };
  walk(source);
  return found;
};
/** A mount's attributes that bear the mark's name. */
const marksOn = (attributes: ts.JsxAttributes): ts.JsxAttribute[] => attributes.properties.filter((a): a is ts.JsxAttribute => ts.isJsxAttribute(a) && a.name.getText() === MARK);

test('C4 THE MOUNTS, BY EACH FILE’S OWN SYNTAX TREE — the page holds one mount of the table, and it carries the bare mark; Trade Log’s one mount and BudgetingPage’s one mount carry no attribute of that name', () => {
  const page = mountsIn(PAGE);
  assert.equal(page.length, 1, `${PAGE}: one mount of the table`);
  const mark = marksOn(page[0]);
  assert.equal(mark.length, 1, `${PAGE}: the mark, once`);
  assert.equal(mark[0].initializer, undefined, `${PAGE}: bare — no value handed, so it is true`);
  for (const file of [TRADE_LOG, BUDGETING]) {
    const mounts = mountsIn(file);
    assert.equal(mounts.length, 1, `${file}: one mount of the table`);
    assert.equal(marksOn(mounts[0]).length, 0, `${file}: no attribute named ${MARK}`);
  }
});

// ── C5 THE TABLE, BY ITS OWN SYNTAX TREE ─────────────────────────────────────────────────────────────────────────────

test('C5 THE TABLE, BY ITS OWN SYNTAX TREE — its props hold the mark, optional and boolean; its function takes it with the literal false; the $0 state starts from the mark by name, and from nothing else', () => {
  const source = ts.createSourceFile(TABLE, code(TABLE), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  // The props.
  const props = source.statements.filter((s): s is ts.InterfaceDeclaration => ts.isInterfaceDeclaration(s) && s.name.text === 'COAManagementTableProps');
  assert.equal(props.length, 1, 'the props, once');
  const prop = props[0].members.filter((m): m is ts.PropertySignature => ts.isPropertySignature(m) && m.name.getText() === MARK);
  assert.equal(prop.length, 1, 'the mark, once among them');
  assert.notEqual(prop[0].questionToken, undefined, 'optional');
  assert.ok(prop[0].type !== undefined && prop[0].type.kind === ts.SyntaxKind.BooleanKeyword, 'boolean');
  // The function's parameter.
  const fns = source.statements.filter((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name !== undefined && s.name.text === 'COAManagementTable');
  assert.equal(fns.length, 1, 'the table’s function, once');
  assert.equal(fns[0].parameters.length, 1, 'one parameter, its props');
  const pattern = fns[0].parameters[0].name;
  assert.ok(ts.isObjectBindingPattern(pattern), 'its props taken apart');
  const taken = pattern.elements.filter((el) => el.name.getText() === MARK);
  assert.equal(taken.length, 1, 'the mark taken, once');
  const given = taken[0].initializer;
  assert.ok(given !== undefined && given.kind === ts.SyntaxKind.FalseKeyword, `taken with the literal false — not ${given === undefined ? 'nothing' : given.getText()}`);
  // The $0 state.
  const states: ts.VariableDeclaration[] = [];
  const walk = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isArrayBindingPattern(node.name) && node.name.elements.length > 0 && node.name.elements[0].getText() === 'showZeroBalances') states.push(node);
    ts.forEachChild(node, walk);
  };
  walk(fns[0]);
  assert.equal(states.length, 1, 'the $0 state, once, in the table’s function');
  const call = states[0].initializer;
  assert.ok(call !== undefined && ts.isCallExpression(call) && call.expression.getText() === 'useState', 'a state');
  assert.equal(call.arguments.length, 1, 'one start');
  const start = call.arguments[0];
  assert.ok(ts.isIdentifier(start) && start.text === MARK, `started from the mark by name, and from nothing else — not ${start.getText()}`);
  // The mark reaches nothing else: named three times in the file's code — the prop, the parameter, the state's start.
  const named: string[] = [];
  const names = (node: ts.Node): void => {
    if (ts.isIdentifier(node) && node.text === MARK) named.push(ts.isPropertySignature(node.parent) ? 'the prop' : ts.isBindingElement(node.parent) ? 'the parameter' : node.parent === call ? 'the state’s start' : `elsewhere: ${node.parent.getText()}`);
    ts.forEachChild(node, names);
  };
  names(source);
  assert.deepEqual(named, ['the prop', 'the parameter', 'the state’s start']);
});
