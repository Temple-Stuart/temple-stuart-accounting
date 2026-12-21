/**
 * UNCOMMIT-SAFE-01 (2026-12-21) — COMMIT AND UNCOMMIT SEND THE TICKED ROWS IN SLICES OF 25, ONE REQUEST AFTER ANOTHER,
 * WITH A MOVING COUNT AND A NAMED END.
 *
 * Hermetic. The leaf (src/lib/books/rowsInSlices.ts) is driven directly, over a stand-in for the request; the two
 * routes and the screen are read BY CONTENT through code() — comments stripped, so a sentence in a note can never
 * satisfy a check: the routes need a session and a database, the screen a browser.
 *
 *   U1 the bound: transactionIdsOf takes 1 to 25 distinct non-empty strings, as given; the slice size is the books' one;
 *   U2 the send: 60 rows go as 25, 25 and 10, in order, one request at a time;
 *   U3 a row answer goes on: a row not done is named with its words; a 409 that accounts for every row is one too;
 *   U4 anything else stops, with its reason, and no later slice is sent: an error, no reason, not JSON, a throw,
 *      an answer that does not name exactly the rows sent;
 *   U5 keepGoing false ends the run with no stop words; every request carries its slice and the press's picks;
 *   U6 the words, the thousands separators included;
 *   U7 the leaf is pure; both routes refuse a body outside the bound, before their ownership read;
 *   U8 the screen: both handlers send through the leaf; the end; the screen gone; a done row leaves its table;
 *      while a run goes; the outcome; the row line; the per-row Commit unchanged.
 *
 * Made-up ids and words only. This file pins this step's own files only (PINS-01).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { REVERSAL_SLICE } from '../books/postingsWithNoBankRow';
import {
  COMMIT_ROUTE, COMMIT_WORDS, TRANSACTION_IDS_WORDS, UNCOMMIT_ROUTE, UNCOMMIT_WORDS,
  allDoneWords, endLineWords, everyRowDone, lastLineWords, runningWords, sendRowsInSlices, transactionIdsOf,
  type RowsOutcome, type RowsPost, type RowsSend,
} from '../books/rowsInSlices';
import { code } from '../sourceText';

const LEAF = 'src/lib/books/rowsInSlices.ts';
const UNCOMMIT = 'src/app/api/transactions/uncommit/route.ts';
const COMMIT = 'src/app/api/transactions/commit-to-ledger/route.ts';
const SCREEN = 'src/components/dashboard/SpendingTab.tsx';

const idsOf = (n: number): string[] => Array.from({ length: n }, (_, i) => `row-${String(i + 1).padStart(2, '0')}`);
const sliceOf = (body: unknown): string[] => (body as { transactionIds: string[] }).transactionIds;
const answer = (status: number, text: string) => ({ status, text: async () => text });
/** A row answer as both routes write one: a result per row done, an error with its words per row not done. */
const rowAnswer = (done: readonly string[], refused: ReadonlyArray<readonly [string, string]> = []): string =>
  JSON.stringify({ results: done.map((txnId) => ({ txnId, success: true })), errors: refused.map(([txnId, error]) => ({ txnId, error })) });
const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** A stand-in route: each request answered by `reply` from the ids it carried (n counts from 1); every route and body kept, in order. */
function standIn(reply: (slice: string[], n: number) => { status: number; text: string } | Error) {
  const routes: string[] = [];
  const bodies: unknown[] = [];
  const post: RowsPost = async (route, body) => {
    routes.push(route);
    bodies.push(body);
    const r = reply(sliceOf(body), bodies.length);
    if (r instanceof Error) throw r;
    return answer(r.status, r.text);
  };
  return { post, routes, bodies };
}

const run = (ids: readonly string[], post: RowsPost, over: Partial<RowsSend> = {}): Promise<RowsOutcome> =>
  sendRowsInSlices({ route: UNCOMMIT_ROUTE, ids, bodyOf: (slice) => ({ transactionIds: slice }), post, keepGoing: () => true, onAnswered: () => {}, ...over });

/** Where each needle sits in a text — every one present, and in the order given. */
function inOrder(text: string, needles: readonly string[], what: string): void {
  const at = needles.map((needle) => { const i = text.indexOf(needle); assert.ok(i > -1, `${what} holds ${JSON.stringify(needle)}`); return i; });
  assert.deepEqual(at, [...at].sort((x, y) => x - y), `${what}: in this order — ${needles.join(' → ')}`);
}
const count = (text: string, needle: string): number => text.split(needle).length - 1;
const between = (text: string, from: string, to: string): string => {
  const a = text.indexOf(from);
  const b = text.indexOf(to, a + 1);
  assert.ok(a > -1 && b > a, `${from} … ${to} found`);
  return text.slice(a, b);
};

// ── U1 ───────────────────────────────────────────────────────────────────────

test('U1 the bound: 1 to 25 distinct non-empty strings, as given — anything else is null; the words name the bound', () => {
  assert.equal(transactionIdsOf([]), null, 'none');
  assert.deepEqual(transactionIdsOf(['row-01']), ['row-01'], 'one');
  assert.deepEqual(transactionIdsOf(idsOf(25)), idsOf(25), 'twenty-five, as given');
  assert.equal(transactionIdsOf(idsOf(26)), null, 'twenty-six');
  assert.equal(transactionIdsOf(['row-01', 'row-02', 'row-01']), null, 'a repeat');
  assert.equal(transactionIdsOf(['row-01', '']), null, 'an empty id');
  assert.equal(transactionIdsOf(['row-01', 7]), null, 'a number');
  for (const value of ['row-01', { transactionIds: ['row-01'] }, null, undefined, 3]) assert.equal(transactionIdsOf(value), null, `not an array: ${String(value)}`);
  assert.equal(TRANSACTION_IDS_WORDS, 'transactionIds must be 1 to 25 distinct transaction ids');
  // one slice size for every row sender in the books: imported, not copied, not renamed
  assert.equal(REVERSAL_SLICE, 25);
  const leaf = code(LEAF);
  assert.ok(leaf.includes("import { REVERSAL_SLICE, slicesOf } from './postingsWithNoBankRow';"));
  assert.equal(/\b25\b/.test(leaf), false, 'the leaf types no slice size of its own');
  assert.equal(/function slicesOf|const slicesOf|REVERSAL_SLICE\s*=/.test(leaf), false, 'and no slicer of its own');
});

// ── U2 ───────────────────────────────────────────────────────────────────────

test('U2 60 rows go as 25, 25 and 10, in the order ticked, ONE request at a time — the second is not sent before the first answers', async () => {
  const ids = idsOf(60);
  const slices: string[][] = [];
  const answerNext: Array<() => void> = [];
  const post: RowsPost = (_route, body) => new Promise((resolve) => {
    const slice = sliceOf(body);
    slices.push(slice);
    answerNext.push(() => resolve(answer(200, rowAnswer(slice))));
  });
  const seen: number[] = [];
  const going = run(ids, post, { onAnswered: (done, notDone) => { seen.push(done.length + notDone.length); } });
  await settle();
  await settle();
  assert.equal(slices.length, 1, 'one request in flight, and nothing more while it is unanswered');
  answerNext[0]();
  await settle();
  assert.equal(slices.length, 2, 'the second goes once the first has answered');
  await settle();
  assert.equal(slices.length, 2);
  answerNext[1]();
  await settle();
  assert.equal(slices.length, 3);
  answerNext[2]();
  const outcome = await going;
  assert.deepEqual(slices.map((s) => s.length), [25, 25, 10]);
  assert.deepEqual(slices.flat(), ids, 'every id once, in the order ticked');
  assert.deepEqual(seen, [25, 50, 60], 'the count after each answer');
  assert.deepEqual(outcome, { asked: 60, done: ids, notDone: [], stopped: null });
  assert.equal(everyRowDone(outcome), true);
});

// ── U3 ───────────────────────────────────────────────────────────────────────

test('U3 a row the route would not do is named with its words and the run goes on; a 409 that accounts for every row sent is a row answer too', async () => {
  const ids = idsOf(30);
  const one = standIn((slice, n) => ({ status: 200, text: n === 1 ? rowAnswer(slice.filter((id) => id !== 'row-03'), [['row-03', 'made-up refusal']]) : rowAnswer(slice) }));
  const outcome = await run(ids, one.post);
  assert.equal(one.bodies.length, 2, 'the run went on');
  assert.deepEqual(outcome.notDone, [{ id: 'row-03', words: 'made-up refusal' }]);
  assert.deepEqual(outcome.done, ids.filter((id) => id !== 'row-03'));
  assert.equal(outcome.stopped, null);
  assert.equal(everyRowDone(outcome), false);
  assert.equal(endLineWords(UNCOMMIT_WORDS, outcome), 'Uncommitted 29 of 30 — 1 not uncommitted:');
  assert.equal(lastLineWords(outcome), null);

  // the commit route answers 409 when every row in a request failed — still carrying its results and errors
  const all = standIn((slice, n) => (n === 1 ? { status: 409, text: rowAnswer([], slice.map((id) => [id, 'made-up account fault'] as const)) } : { status: 200, text: rowAnswer(slice) }));
  const committed = await run(ids, all.post, { route: COMMIT_ROUTE });
  assert.deepEqual(all.routes, [COMMIT_ROUTE, COMMIT_ROUTE]);
  assert.equal(committed.notDone.length, 25);
  assert.ok(committed.notDone.every((row) => row.words === 'made-up account fault'));
  assert.deepEqual(committed.done, ids.slice(25));
  assert.equal(committed.stopped, null);
  assert.equal(endLineWords(COMMIT_WORDS, committed), 'Committed 5 of 30 — 25 not committed:');
});

// ── U4 ───────────────────────────────────────────────────────────────────────

test("U4 { error: 'x' } with 409 stops the run with 'x': no later slice is sent, and what was done before it stays done", async () => {
  const ids = idsOf(60);
  const { post, bodies } = standIn((slice, n) => (n === 2 ? { status: 409, text: JSON.stringify({ error: 'x' }) } : { status: 200, text: rowAnswer(slice) }));
  const outcome = await run(ids, post);
  assert.equal(bodies.length, 2, 'the third slice is never sent');
  assert.equal(outcome.stopped, 'x');
  assert.deepEqual(outcome.done, ids.slice(0, 25));
  assert.deepEqual(outcome.notDone, []);
  assert.equal(everyRowDone(outcome), false);
  assert.equal(endLineWords(UNCOMMIT_WORDS, outcome), 'Uncommitted 25 of 60 — stopped: x');
  assert.equal(lastLineWords(outcome), null);
});

test('U4 JSON that is neither a row answer nor a reason stops with the status by name — an empty error, and a row refused with no words, included', async () => {
  for (const text of [JSON.stringify({ ok: false }), JSON.stringify({ error: '' }), JSON.stringify(null), JSON.stringify([]), JSON.stringify({ results: [], errors: [{ txnId: 'row-01' }] })]) {
    const { post } = standIn(() => ({ status: 502, text }));
    const outcome = await run(idsOf(1), post);
    assert.equal(outcome.stopped, '/api/transactions/uncommit answered 502 and gave no reason', text);
  }
});

test('U4 an answer that is not JSON stops with its words', async () => {
  const { post } = standIn(() => ({ status: 504, text: '<html>made-up page</html>' }));
  const outcome = await run(idsOf(3), post);
  assert.equal(outcome.stopped, '/api/transactions/uncommit answered 504 and its answer was not JSON');
  assert.equal(endLineWords(UNCOMMIT_WORDS, outcome), 'Uncommitted 0 of 3 — stopped: /api/transactions/uncommit answered 504 and its answer was not JSON');
});

test('U4 a request that throws, or whose answer cannot be read, stops with its message; what was done before it stays done', async () => {
  const ids = idsOf(40);
  const thrown = standIn((slice, n) => (n === 2 ? new Error('made-up network fault') : { status: 200, text: rowAnswer(slice) }));
  const outcome = await run(ids, thrown.post);
  assert.equal(thrown.bodies.length, 2);
  assert.equal(outcome.stopped, 'made-up network fault');
  assert.equal(outcome.done.length, 25);
  assert.equal(endLineWords(UNCOMMIT_WORDS, outcome), 'Uncommitted 25 of 40 — stopped: made-up network fault');

  const unread: RowsPost = async () => ({ status: 200, text: async () => { throw new Error('made-up read fault'); } });
  assert.equal((await run(ids, unread)).stopped, 'made-up read fault');
});

test('U4 an answer that leaves an id out, or names one not sent, stops with its words — and none of its rows is counted', async () => {
  const sent = idsOf(3);
  const cases: ReadonlyArray<readonly [string, string, string]> = [
    ['one left out', rowAnswer(['row-01', 'row-02']), 'answered for 2 of the 3 rows sent'],
    ['one not sent, besides', rowAnswer(['row-01', 'row-02', 'row-03', 'row-99']), 'answered for 4 of the 3 rows sent'],
    ['one not sent, in place of one', rowAnswer(['row-01', 'row-02'], [['row-99', 'made-up refusal']]), 'answered for 2 of the 3 rows sent'],
    ['one named twice', rowAnswer(['row-01', 'row-02'], [['row-02', 'made-up refusal'], ['row-03', 'made-up refusal']]), 'answered for 4 of the 3 rows sent'],
    ['none of the ids sent', rowAnswer(['other-1', 'other-2', 'other-3']), 'answered for 0 of the 3 rows sent'],
  ];
  for (const [what, text, words] of cases) {
    const { post } = standIn(() => ({ status: 200, text }));
    const outcome = await run(sent, post);
    assert.equal(outcome.stopped, `/api/transactions/uncommit ${words}`, what);
    assert.deepEqual([outcome.done, outcome.notDone], [[], []], `${what}: nothing of an answer that cannot be read is counted`);
  }
});

// ── U5 ───────────────────────────────────────────────────────────────────────

test('U5 keepGoing false before the second slice: one request, no stop words — the run ends where the screen left it', async () => {
  const ids = idsOf(60);
  let asked = 0;
  const { post, bodies } = standIn((slice) => ({ status: 200, text: rowAnswer(slice) }));
  const outcome = await run(ids, post, { keepGoing: () => { asked += 1; return asked === 1; } });
  assert.equal(bodies.length, 1);
  assert.equal(outcome.stopped, null);
  assert.deepEqual(outcome.done, ids.slice(0, 25), 'what finished stays finished');
  assert.equal(everyRowDone(outcome), false);
});

test('U5 every request carries its own slice and what was picked at the press, to the one route', async () => {
  const ids = idsOf(30);
  const picked = { accountCode: 'X-100', subAccount: null, links: [{ targetType: 'module', moduleKey: 'made-up', percent: 100 }] };
  const { post, routes, bodies } = standIn((slice) => ({ status: 200, text: rowAnswer(slice) }));
  const outcome = await run(ids, post, { route: COMMIT_ROUTE, bodyOf: (slice) => ({ transactionIds: slice, ...picked }) });
  assert.deepEqual(routes, [COMMIT_ROUTE, COMMIT_ROUTE]);
  assert.deepEqual(bodies, [{ transactionIds: ids.slice(0, 25), ...picked }, { transactionIds: ids.slice(25), ...picked }]);
  assert.equal(everyRowDone(outcome), true);
  assert.equal(COMMIT_ROUTE, '/api/transactions/commit-to-ledger');
  assert.equal(UNCOMMIT_ROUTE, '/api/transactions/uncommit');
});

// ── U6 ───────────────────────────────────────────────────────────────────────

test('U6 the words: running, every row done, the end line and the last line — counts with thousands separators', () => {
  assert.equal(runningWords(UNCOMMIT_WORDS, 0, 4321), 'Uncommitting 0 of 4,321…');
  assert.equal(runningWords(COMMIT_WORDS, 75, 4321), 'Committing 75 of 4,321…');
  assert.equal(allDoneWords(UNCOMMIT_WORDS, 4321), 'Uncommitted 4,321 transactions');
  assert.equal(allDoneWords(COMMIT_WORDS, 1), 'Committed 1 transaction');
  const ids = idsOf(4321);
  const notDone = ids.slice(4300).map((id) => ({ id, words: 'made-up refusal' }));
  const rows: RowsOutcome = { asked: 4321, done: ids.slice(0, 4300), notDone, stopped: null };
  assert.equal(endLineWords(UNCOMMIT_WORDS, rows), 'Uncommitted 4,300 of 4,321 — 21 not uncommitted:');
  assert.equal(lastLineWords(rows), null);
  const stopped: RowsOutcome = { asked: 4321, done: ids.slice(0, 3000), notDone: [], stopped: 'made-up fault' };
  assert.equal(endLineWords(COMMIT_WORDS, stopped), 'Committed 3,000 of 4,321 — stopped: made-up fault');
  assert.equal(lastLineWords(stopped), null);
  // both: the end line names the rows, and the stop comes last, after them
  const both: RowsOutcome = { ...rows, done: ids.slice(0, 3000), stopped: 'made-up fault' };
  assert.equal(endLineWords(COMMIT_WORDS, both), 'Committed 3,000 of 4,321 — 21 not committed:');
  assert.equal(lastLineWords(both), 'Stopped: made-up fault');
});

// ── U7 ───────────────────────────────────────────────────────────────────────

test('U7 the leaf is pure — no React, no fetch, no component, no database; its one import is the slice', () => {
  const leaf = code(LEAF);
  assert.equal(/\bfrom ['"]react|\bfetch\(|@\/components|prisma|\bnew Date\(|Date\.now\(/.test(leaf), false);
  assert.equal(count(leaf, 'import '), 1);
});

test('U7 both routes refuse a body outside the bound — 400 with the words — after their body check and before their ownership read', () => {
  const uncommit = code(UNCOMMIT);
  assert.ok(uncommit.includes("import { TRANSACTION_IDS_WORDS, transactionIdsOf } from '@/lib/books/rowsInSlices';"));
  inOrder(uncommit, [
    "return NextResponse.json({ error: 'No transaction IDs provided' }, { status: 400 });",
    'if (transactionIdsOf(transactionIds) === null) {',
    'return NextResponse.json({ error: TRANSACTION_IDS_WORDS }, { status: 400 });',
    'const owned = await prisma.transactions.findMany({',
  ], 'the uncommit route');
  const commit = code(COMMIT);
  assert.ok(commit.includes("import { TRANSACTION_IDS_WORDS, transactionIdsOf } from '@/lib/books/rowsInSlices';"));
  inOrder(commit, [
    "{ error: 'transactionIds and accountCode required' },",
    'if (transactionIdsOf(transactionIds) === null) {',
    'return NextResponse.json({ error: TRANSACTION_IDS_WORDS }, { status: 400 });',
    'const ownedTxns = await prisma.transactions.findMany({',
  ], 'the commit route');
  for (const route of [uncommit, commit]) assert.equal(count(route, 'transactionIdsOf('), 1, 'one bound, read once');
});

// ── U8 ───────────────────────────────────────────────────────────────────────

const screen = (): string => code(SCREEN);
const batchOf = (s: string): string => between(s, 'const handleBatchCommit = async () => {', 'const handleRowCommit = async () => {');
const rowCommitOf = (s: string): string => between(s, 'const handleRowCommit = async () => {', 'const handleUncommit = async () => {');
const uncommitOf = (s: string): string => between(s, 'const handleUncommit = async () => {', 'const handleCoaCreated = ');

test('U8 both handlers send through the leaf — neither fetches a route itself; the commit body is built once, at the press', () => {
  const s = screen();
  const batch = batchOf(s);
  const uncommit = uncommitOf(s);
  for (const [what, handler, route] of [['the batch commit', batch, 'COMMIT_ROUTE'], ['Uncommit', uncommit, 'UNCOMMIT_ROUTE']] as const) {
    assert.equal(count(handler, 'sendRowsInSlices({'), 1, `${what} sends through the leaf`);
    assert.ok(handler.includes(`route: ${route},`), `${what} names its route`);
    assert.equal(/\bfetch\(/.test(handler), false, `${what} fetches nothing itself`);
    assert.ok(handler.includes('post: postJson,') && handler.includes('keepGoing: () => alive.current,'), `${what}: the request, and the screen gone`);
  }
  inOrder(batch, ['const ids = Array.from(selectedToCommit);', 'const picked = {', 'const rows = rowsAtPress(ids, transactions);', 'sendRowsInSlices({', 'bodyOf: (slice) => ({ transactionIds: slice, ...picked }),'], 'the batch commit');
  inOrder(uncommit, ['const ids = Array.from(selectedCommitted);', 'const rows = rowsAtPress(ids, committedTransactions);', 'sendRowsInSlices({', 'bodyOf: (slice) => ({ transactionIds: slice }),'], 'Uncommit');
  assert.ok(s.includes("const postJson: RowsPost = (route, body) => fetch(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });"));
  assert.equal(/\balert\(/.test(uncommit), false, 'no popup on the Uncommit path');
});

test('U8 the end: every row done → the green note and ONE reload (the commit picks reset first); otherwise no reload, and the outcome stays', () => {
  const s = screen();
  for (const [what, handler, words, end] of [['the batch commit', batchOf(s), 'COMMIT_WORDS', 'setCommitEnd'], ['Uncommit', uncommitOf(s), 'UNCOMMIT_WORDS', 'setUncommitEnd']] as const) {
    assert.equal(count(handler, 'await onReload();'), 1, `${what} reloads in one place`);
    inOrder(handler, [
      'if (!alive.current) return;\n    set',
      'if (everyRowDone(outcome)) {',
      `setToast(allDoneWords(${words}, outcome.done.length));`,
      'await onReload();',
      'return;\n    }',
      `${end}(runEndOf(${words}, outcome, rows));`,
    ], what);
  }
  inOrder(batchOf(s), ['if (everyRowDone(outcome)) {', "setBatchCoa('');", "setBatchSub('');", "setBatchVendor('');", 'setBatchLinks([]);', 'await onReload();'], 'the picks reset only when everything went through');
});

test('U8 the screen gone: a ref set false on unmount — no request after it, and nothing set', () => {
  const s = screen();
  assert.ok(s.includes('const alive = useRef(true);'));
  assert.ok(s.includes('useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);'));
  for (const handler of [batchOf(s), uncommitOf(s)]) {
    assert.equal(count(handler, 'if (!alive.current) return;'), 2, 'in each answer and after the run');
  }
});

test('U8 a done row unticks and leaves its table at once — neither Commit button can send it again — and the count moves', () => {
  const s = screen();
  assert.ok(s.includes('export default function SpendingTab({ transactions: pendingAsRead, committedTransactions: committedAsRead, coaOptions, onReload }'));
  assert.ok(s.includes('const transactions = useMemo(() => pendingAsRead.filter((t) => !doneHere.has(t.id)), [pendingAsRead, doneHere]);'));
  assert.ok(s.includes('const committedTransactions = useMemo(() => committedAsRead.filter((t) => !doneHere.has(t.id)), [committedAsRead, doneHere]);'));
  const batch = batchOf(s);
  inOrder(batch, [
    'setSelectedPending((prev) => withoutIds(prev, done));',
    'setRowChanges((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !doneNow.has(id))));',
    'setDoneHere((prev) => new Set([...prev, ...done]));',
    'setCommitRun(runningWords(COMMIT_WORDS, done.length + notDone.length, ids.length));',
  ], 'the batch commit, as each answer comes');
  inOrder(uncommitOf(s), [
    'setSelectedCommitted((prev) => withoutIds(prev, done));',
    'setDoneHere((prev) => new Set([...prev, ...done]));',
    'setUncommitRun(runningWords(UNCOMMIT_WORDS, done.length + notDone.length, ids.length));',
  ], 'Uncommit, as each answer comes');
});

test('U8 while a run goes: its words stand where the count is, the button spins, Clear is hidden, the purple bar\'s picks stand still', () => {
  const s = screen();
  assert.ok(s.includes('const batchRunning = commitRun !== null;'));
  inOrder(s, ['{batchRunning ? commitRun : (', 'loading={committing}\n              disabled={!batchCoa || !linksSumOk}', '{!batchRunning && (', 'onClick={() => { setSelectedPending(new Set()); setCommitEnd(null); }}'], 'the purple bar');
  assert.equal(count(s, 'disabled={batchRunning}'), 9, 'the account, the sub-account, the vendor, its chip, + Allocate to, and each allocation\'s two selects, percent and remove');
  inOrder(s, ['{uncommitRun !== null ? uncommitRun : <>', 'loading={uncommitting}', '{uncommitRun === null && (', 'onClick={() => { setSelectedCommitted(new Set()); setUncommitEnd(null); }}'], 'the red bar');
});

test('U8 the outcome: under the red bar\'s first line (the end line white, the rows white/80); for Commit where its error prints, in red-300', () => {
  const s = screen();
  inOrder(s, [
    '<div data-uncommit-end className="mt-1 text-[11px] font-mono">',
    '<p>{uncommitEnd.end}</p>',
    '{uncommitEnd.rows.map((line, i) => <p key={i} className="text-white/80">{line}</p>)}',
    '{uncommitEnd.last !== null && <p>{uncommitEnd.last}</p>}',
  ], 'the red bar\'s outcome');
  inOrder(s, [
    '<p className="mt-2 text-[11px] font-mono text-red-300">{batchError}</p>',
    '<div data-commit-end className="mt-2 text-[11px] font-mono text-red-300">',
    '<p>{commitEnd.end}</p>',
    '{commitEnd.rows.map((line, i) => <p key={i}>{line}</p>)}',
    '{commitEnd.last !== null && <p>{commitEnd.last}</p>}',
  ], 'the purple bar\'s outcome');
  assert.ok(s.includes('setCommitEnd(null);\n    setCommitRun(runningWords(COMMIT_WORDS, 0, ids.length));'), 'the next press clears it');
  assert.ok(s.includes('setUncommitEnd(null);\n    setUncommitRun(runningWords(UNCOMMIT_WORDS, 0, ids.length));'), 'the next press clears it');
});

test('U8 a row line is the table\'s own words for the row — the Date cell, merchant else description, the Amount cell — then the route\'s words', () => {
  const s = screen();
  const amount = "${txn.amount > 0 ? '-' : '+'}${bankMoneyWords(Math.abs(txn.amount), txn.currency)}";
  assert.ok(s.includes(`return \`\${formatDate(txn.date)} · \${txn.merchantName || txn.name} · ${amount} — \${words}\`;`));
  assert.ok(s.includes('{formatDate(txn.date)}</td>'), 'the Date cell prints the same');
  assert.ok(s.includes("{txn.amount > 0 ? '-' : '+'}{bankMoneyWords(Math.abs(txn.amount), txn.currency)}"), 'the Amount cell prints the same');
});

test('U8 the per-row Commit is unchanged: one row per request, to the route, itself', () => {
  const rowCommit = rowCommitOf(screen());
  inOrder(rowCommit, [
    "const res = await fetch('/api/transactions/commit-to-ledger', {",
    'body: JSON.stringify({ transactionIds: [id], accountCode, subAccount: change.sub || null, entityId: coaEntityId || undefined })',
  ], 'the row commit');
  assert.equal(rowCommit.includes('sendRowsInSlices'), false);
});
