/**
 * SPLIT-02 (2026-12-08) — THE SPLIT BUTTON AND ITS BOX: ONE CHARGE SHARED ACROSS THE DAY'S TIME ROWS.
 *
 * On the time sheet's link list a charge with an amount carries "split" beside "link". It opens a box that lists the rows of
 * the record's day in the sheet's order, nothing ticked, and saves each ticked row's share as its own link through the
 * existing POST /api/calendar/links (SPLIT-01's shareCents), one request at a time, the first refusal stopping the rest. A
 * share in a row's own link list says the charge it is a share of, and its unlink — the calendar panel's too — names the row,
 * so a shared posting loses that row's share alone. Bill Pay, the travel ledger and stays keep "link" alone.
 *
 * The words and the rules are driven over made-up rows (ledger.ts, linkShares.ts); postShares runs over a stubbed fetch,
 * restored after; the box is rendered as it opens (react-dom/server); the hook, the box, the picker, the mounts and the panel
 * are anchored to their source with comments stripped (TEST-TRUTH-01). Every row, charge, amount, id and day here is made up:
 * one $35.00 charge, shared $12.00, $3.00 and $20.00.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import {
  ONE_TIME_WORDS, PLANNED_WORD, RECURRING_WORDS, SAVE_SPLIT_WORDS, SAVING_SPLIT_WORDS, SPLIT_NONE_TICKED_WORDS, SPLIT_SHARE_BLANK_WORDS, SPLIT_SHARE_ZERO_WORDS, SPLIT_WORDS,
  splitActualWords, splitChargeWords, splitDayRows, splitOfWords, splitRowRefusalWords, splitSavedWords, splitShareOf, splitTitleWords, splitTotalsOf,
  type LedgerPlanRow, type LedgerRow, type LedgerSheetRow,
} from '../operations/ledger';
import { NEGATIVE_AMOUNT_WORDS, amountWords } from '../operations/stopRecord';
import { ROLE_SHORT_WORDS } from '../operations/stopRole';
import { LINK_CHANGED_WORDS, shareOverWords, unlinkQuery } from '../calendar/linkShares';
import { postShares } from '@/components/hub/useLineLinks';
import SplitBox from '@/components/workbench/operations/ledger/SplitBox';

Object.assign(globalThis, { React });

const RULES = 'src/lib/operations/ledger.ts';
const LEAF = 'src/lib/calendar/linkShares.ts';
const HOOK = 'src/components/hub/useLineLinks.tsx';
const BOX = 'src/components/workbench/operations/ledger/SplitBox.tsx';
const PICKER = 'src/components/workbench/operations/ledger/LinkPicker.tsx';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
/** The picker's other mounts — Bill Pay, the travel ledger's bookings, a stay's costs: "link" alone. */
const OTHER_MOUNTS = ['src/components/workbench/operations/billpay/BillPaySection.tsx', 'src/components/trips/AllBookings.tsx', 'src/components/trips/StayCosts.tsx'];

/** The file as it stands, comments and all — rejoin is exact, so its lines are the file's lines. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** How many lines the file holds, as `wc -l` counts them. */
const lineCount = (file: string): number => whole(file).split('\n').length - 1;
const count = (text: string, needle: string): number => text.split(needle).length - 1;
/** Each step found AFTER the one before it — a step missing or out of order fails by name. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = 0;
  for (const step of steps) {
    const i = body.indexOf(step, at);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(step)} comes after the step before it`);
    at = i + step.length;
  }
}
/** ledger.ts past its line 3,910, to its line 3,999 — SPLIT-02's block, appended there. HOST-03 (2026-12-18): the block stood past line 3,837 and to the file's end until the four columns, the row's event and what opens grew the file above it and HOST-03's own block followed it. */
const splitBlock = (text: string): string => text.split('\n').slice(3910, 3999).join('\n'); // HOST-03 (2026-12-18): slice(3910, 3999) — slice(3837), to the file's end, until then

// ── THE FIXTURE — made up ────────────────────────────────────────────────────

const DAY = '2031-06-10';
const NEXT = '2031-06-11';

/** A recorded row of the sheet — a record on its line's row, an ACTUAL beside its BUDGET. Every field the type holds, stated. */
const recordedRow = (over: Partial<LedgerRow> = {}): LedgerRow => ({
  id: 'record-bakery', key: 'record:bakery:2031-06-10T08:30:00.000Z', address: { kind: 'routine_line', id: 'bakery-line', instant: '2031-06-10T08:30:00.000Z' }, match: null,
  day: DAY, time: '08:30', place: { city: 'Lowtown', region: null, country: null }, book: 'Personal', location: null,
  segments: { entity: 'P', location: null, category: '5100', type: null, code: 'P-5100' }, coa: { account: 'P-5100', name: 'Dining' },
  vendor: 'Made Up Bakery', instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Breakfast', rating: null, note: null, notes: null, what: null, // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 1500, budgetState: 'matched', outcome: 'done', actualCents: 1200, varianceCents: -300, plannedMinutes: 30, loggedMinutes: null,
  endDay: DAY, recurring: ONE_TIME_WORDS, frequency: null, covers: null, ...over,
});
/** A plan row of the sheet — a line of a plan, no record. Every field the type holds, stated. */
const planRow = (over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: 'routine_line:lunch-line:2031-06-10T12:30:00.000Z', address: { kind: 'routine_line', id: 'lunch-line', instant: '2031-06-10T12:30:00.000Z' }, match: null,
  day: DAY, time: '12:30', place: { city: 'Lowtown', region: null, country: null }, book: 'Personal', location: null,
  segments: { entity: 'P', location: null, category: '5100', type: null, code: 'P-5100' }, coa: { account: 'P-5100', name: 'Dining' },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Lunch', rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 400, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: 45, loggedMinutes: null,
  endDay: DAY, recurring: RECURRING_WORDS, frequency: 'daily', covers: null, allDay: false, went: PLANNED_WORD, ...over,
});

const LUNCH = planRow();
const ON_NEXT = planRow({ key: 'routine_line:lunch-line:2031-06-11T12:30:00.000Z', address: { kind: 'routine_line', id: 'lunch-line', instant: '2031-06-11T12:30:00.000Z' }, day: NEXT, endDay: NEXT });
const BREAKFAST = recordedRow();
const FERRY = planRow({ key: 'routine:ferry:2031-06-10T00:00:00.000Z', address: { kind: 'routine', id: 'ferry', instant: '2031-06-10T00:00:00.000Z' }, time: null, allDay: true, vendor: 'Made Up Ferry', description: 'Ferry tickets', cents: 2000, plannedMinutes: null, recurring: ONE_TIME_WORDS, frequency: null });
/** The sheet's rows in the order it holds them — not in clock order, and one of the next day between them. */
const SHEET: readonly LedgerSheetRow[] = [LUNCH, ON_NEXT, BREAKFAST, FERRY];

// ── W · THE WORDS ────────────────────────────────────────────────────────────

test('W1 the box’s words: the totals line in its three states and with nothing ticked; the title, the charge, a row’s ACTUAL; a linked share; a save refused part-way — every apostrophe typographic', () => {
  assert.deepEqual(splitTotalsOf(3500, [1200, 300, 2000]), { sharedCents: 3500, leftCents: 0, state: 'exact', words: 'Shares $35.00 of $35.00 · nothing left to split' });
  assert.deepEqual(splitTotalsOf(3500, [1200, 300]), { sharedCents: 1500, leftCents: 2000, state: 'short', words: 'Shares $15.00 of $35.00 · $20.00 left to split' });
  assert.deepEqual(splitTotalsOf(3500, [1200, 300, 2500]), { sharedCents: 4000, leftCents: -500, state: 'over', words: 'Shares $40.00 of $35.00 · $5.00 over the charge' });
  assert.deepEqual(splitTotalsOf(3500, []), { sharedCents: 0, leftCents: 3500, state: 'short', words: 'Shares $0.00 of $35.00 · $35.00 left to split' });
  assert.equal(splitOfWords(3500), '· split of $35.00');
  assert.equal(splitSavedWords(1, 3, 'X'), 'Saved 1 of 3 shares; the next was refused — X');
  assert.equal(splitTitleWords(3500), 'Split $35.00 across this day’s rows');
  assert.equal(splitChargeWords('2031-06-10', 'MADE UP CAFE 4417'), '2031-06-10 · MADE UP CAFE 4417');
  assert.equal(splitActualWords(1200), 'actual $12.00');
  assert.equal(splitActualWords(null), 'no actual');
  assert.deepEqual(
    [SPLIT_WORDS, SPLIT_SHARE_BLANK_WORDS, SPLIT_SHARE_ZERO_WORDS, SPLIT_NONE_TICKED_WORDS, SAVE_SPLIT_WORDS, SAVING_SPLIT_WORDS],
    ['split', 'type its share', 'a share is more than $0.00', 'Tick the rows this charge paid for.', 'Save split', 'saving the shares…'],
  );
  const [row] = splitDayRows([BREAKFAST], DAY);
  assert.equal(splitRowRefusalWords(row, SPLIT_SHARE_BLANK_WORDS), '08:30 Breakfast · Made Up Bakery: type its share', 'the row named — its START and its words — then why');
  const block = splitBlock(whole(RULES));
  assert.match(block, /^\/\/ ── SPLIT-02 \(Alex, 2026-12-08\): THE SPLIT BOX — ONE CHARGE SHARED ACROSS THE DAY’S ROWS/m, 'the block, dated');
  assert.doesNotMatch(block, /[A-Za-z]'[A-Za-z]/, 'no straight apostrophe in a word — typographic, every one');
  assert.ok(count(block, '’') > 0);
});

test('W2 a share as typed: read by the sheet’s own amount rule (centsOf, called) — blank, $0.00 and what the rule refuses each said by its words', () => {
  assert.deepEqual(splitShareOf('12.00'), { ok: true, cents: 1200 });
  assert.deepEqual(splitShareOf('12'), { ok: true, cents: 1200 });
  assert.deepEqual(splitShareOf('12.5'), { ok: true, cents: 1250 });
  assert.deepEqual(splitShareOf(' 3.00 '), { ok: true, cents: 300 }, 'spaces around are the typing’s, not the share’s');
  assert.deepEqual(splitShareOf(''), { ok: false, words: SPLIT_SHARE_BLANK_WORDS });
  assert.deepEqual(splitShareOf('   '), { ok: false, words: SPLIT_SHARE_BLANK_WORDS });
  assert.deepEqual(splitShareOf('0'), { ok: false, words: SPLIT_SHARE_ZERO_WORDS });
  assert.deepEqual(splitShareOf('0.00'), { ok: false, words: SPLIT_SHARE_ZERO_WORDS });
  assert.deepEqual(splitShareOf('abc'), { ok: false, words: amountWords('abc') }, 'the sheet’s words');
  assert.deepEqual(splitShareOf('12.345'), { ok: false, words: amountWords('12.345') });
  assert.deepEqual(splitShareOf('-3'), { ok: false, words: NEGATIVE_AMOUNT_WORDS });
  const block = splitBlock(code(RULES));
  assert.match(block, /export function splitShareOf\(typed: string\): [^\n]*\{\n\s*if \(typed\.trim\(\) === ''\) return \{ ok: false, words: SPLIT_SHARE_BLANK_WORDS \};\n\s*const read = centsOf\(typed\.trim\(\)\);\n\s*if \(!read\.ok\) return \{ ok: false, words: read\.message \};\n\s*if \(read\.cents === 0\) return \{ ok: false, words: SPLIT_SHARE_ZERO_WORDS \};\n\s*return \{ ok: true, cents: read\.cents \};\n\}/, 'blank, then the rule, then $0.00');
  assert.doesNotMatch(block, /centsFromDecimalString|amountWords|NEGATIVE_AMOUNT_WORDS|parseFloat|Number\(|Math\.round/, 'the amount rule called, never restated');
});

// ── R · THE DAY'S ROWS ───────────────────────────────────────────────────────

test('R1 splitDayRows: every row of the day and no other, in the order the sheet holds them — each its key, its address, its START and its TYPE · VENDOR as the sheet prints them, and its ACTUAL', () => {
  assert.deepEqual(splitDayRows(SHEET, DAY), [
    { key: LUNCH.key, address: LUNCH.address, start: '12:30', words: 'Lunch · —', actualCents: null, actualText: '' },
    { key: BREAKFAST.key, address: BREAKFAST.address, start: '08:30', words: 'Breakfast · Made Up Bakery', actualCents: 1200, actualText: '12.00' },
    { key: FERRY.key, address: FERRY.address, start: ROLE_SHORT_WORDS.all_day, words: 'Ferry tickets · Made Up Ferry', actualCents: null, actualText: '' },
  ]);
  assert.equal(ROLE_SHORT_WORDS.all_day, 'all day');
  assert.deepEqual(splitDayRows(SHEET, NEXT).map((r) => r.key), [ON_NEXT.key], 'the next day’s row on its own day');
  assert.deepEqual(splitDayRows(SHEET, '2031-06-12'), [], 'a day with no row lists none');
  assert.match(splitBlock(code(RULES)), /return rows\.filter\(\(row\) => row\.day === day\)\.map\(\(row\) => \(\{\n\s*key: row\.key, address: row\.address, start: startCellWords\(row\),\n\s*words: `\$\{cellWordsOf\(row, 'subAccountName'\)\} · \$\{cellWordsOf\(row, 'vendor'\)\}`,\n\s*actualCents: row\.actualCents, actualText: csvMoney\(row\.actualCents\),\n\s*\}\)\);/, 'the sheet’s own cells, never retyped');
});

// ── Q · THE UNLINK'S QUERY ───────────────────────────────────────────────────

test('Q1 unlinkQuery: the posting, then the row — kind, id and its instant when it has one — in that order, every value encoded', () => {
  assert.equal(unlinkQuery('je-made-up-1', { kind: 'routine_line', id: 'line-made-up', instant: '2031-06-10T12:30:00.000Z' }), 'journalEntryId=je-made-up-1&kind=routine_line&id=line-made-up&instant=2031-06-10T12%3A30%3A00.000Z');
  assert.equal(unlinkQuery('je-made-up-2', { kind: 'stay', id: 'stay-made-up', instant: null }), 'journalEntryId=je-made-up-2&kind=stay&id=stay-made-up', 'a stay carries no instant — none sent');
  const odd = unlinkQuery('je 3&x=1', { kind: 'routine', id: 'a/b?c#d', instant: '2031-06-10T08:30:00+02:00' });
  assert.equal(odd, 'journalEntryId=je+3%26x%3D1&kind=routine&id=a%2Fb%3Fc%23d&instant=2031-06-10T08%3A30%3A00%2B02%3A00');
  const back = new URLSearchParams(odd);
  assert.deepEqual([...back.entries()], [['journalEntryId', 'je 3&x=1'], ['kind', 'routine'], ['id', 'a/b?c#d'], ['instant', '2031-06-10T08:30:00+02:00']], 'the route reads back what was named');
  const leaf = code(LEAF);
  assert.equal(count(leaf, 'import '), 2, 'still its two imports');
  assert.doesNotMatch(leaf, /prisma|fetch\(|from 'react'/, 'still pure');
  assert.equal(count(comments(LEAF), '· unlinkQuery (SPLIT-02, 2026-12-08)'), 1, 'one bullet joins the header’s list');
  assert.match(whole(LEAF), /return \(error as \{ code\?: unknown \}\)\.code === 'P2002';\n\}\n\n\/\*\*\n \* SPLIT-02 \(Alex, 2026-12-08\): the DELETE's query\./, 'after its last line');
});

// ── H · THE HOOK ─────────────────────────────────────────────────────────────

test('H1 the hook: postLink sends the share last and deleteLink names the row, both in place — :56 and :66 where the registry cites them; both link()s pass null; both unlinks name their item; three requests; postShares after :183', () => {
  const lines = whole(HOOK).split('\n');
  assert.equal(lines[29], "import type { LinkableKind } from '@/lib/calendar/linkKeys'; import { unlinkQuery, type HeldShare } from '@/lib/calendar/linkShares';", ':30 — the import joins its line'); // SPLIT-04 (2026-12-09): and HeldShare, the shares a candidate carries (split04.test.ts); `import { unlinkQuery }` until then
  assert.equal(lines[32], 'export interface LineLink extends LinkedPosting { linkedAt: string; linkedBy: string | null; shareOfCents: number | null }', ':33');
  assert.equal(lines[54], 'async function postLink(kind: LinkableKind, id: string, instant: string | null, journalEntryId: string, shareCents: number | null): Promise<Outcome<null>> {', ':55');
  assert.equal(lines[55], "  const res = await fetch('/api/calendar/links', {", ':56');
  assert.equal(lines[57], '    body: JSON.stringify({ kind, id, instant, journalEntryId, shareCents }),', ':58');
  assert.equal(lines[64], 'async function deleteLink(journalEntryId: string, item: { readonly kind: LinkableKind; readonly id: string; readonly instant: string | null }): Promise<Outcome<null>> {', ':65');
  assert.equal(lines[65], "  const res = await fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, item)}`, { method: 'DELETE' });", ':66');
  assert.equal(lines[109], "    const done = await postLink('routine_line', stepId, instant, journalEntryId, null);", ':110 — a whole link');
  assert.equal(lines[159], '      const done = await postLink(kind, id, instant, journalEntryId, null);', ':160 — a whole link');
  const hook = code(HOOK);
  assert.match(hook, /const unlink = useCallback\(async \(stepId: string, journalEntryId: string\) => \{\n\s*setRefusal\(null\);\n\s*const done = await deleteLink\(journalEntryId, \{ kind: 'routine_line', id: stepId, instant \}\);\n\s*if \(!done\.ok\) \{ setRefusal\(done\.words\); return; \}\n\s*await reload\(\);\n\s*\}, \[instant, reload\]\);/, 'the lines hook names its line');
  assert.match(hook, /const unlink = useCallback\(async \(journalEntryId: string, near\?: string\): Promise<boolean> => \{\n\s*setBusy\(true\); setRefusal\(null\);\n\s*try \{\n\s*const done = await deleteLink\(journalEntryId, \{ kind, id, instant \}\);\n[\s\S]*?\}, \[kind, id, instant, reload\]\);/, 'the item hook names its item');
  assert.equal(count(hook, 'deleteLink(journalEntryId, {'), 2, 'both unlinks name their row');
  assert.equal(count(hook, 'postLink('), 4, 'the one helper, its two link()s and postShares');
  assert.equal(count(hook, 'fetch('), 3, 'three requests — no new one');
  assert.equal(lines[182], "export const CANDIDATES_WINDOW_MISSING_WORDS = 'The candidates came back without the count of postings in their window — the list is not shown.';", ':183 where it stood');
  assert.ok(lines.findIndex((line) => line.startsWith('export async function postShares(')) > 182, 'postShares after :183');
  assert.match(hook, /export async function postShares\(journalEntryId: string, shares: readonly \{ readonly kind: LinkableKind; readonly id: string; readonly instant: string \| null; readonly shareCents: number \}\[\]\): Promise<\{ readonly saved: number; readonly refusal: string \| null \}> \{\n\s*let saved = 0;\n\s*for \(const share of shares\) \{\n\s*const done = await postLink\(share\.kind, share\.id, share\.instant, journalEntryId, share\.shareCents\);\n\s*if \(!done\.ok\) return \{ saved, refusal: done\.words \};\n\s*saved \+= 1;\n\s*\}\n\s*return \{ saved, refusal: null \};\n\}\n/, 'one at a time, in order, the first refusal stopping the rest — the file’s end until SPLIT-04’s words followed it'); // SPLIT-04 (2026-12-09): CandidatePosting and CANDIDATE_SHARES_MISSING_WORDS are appended after postShares (split04.test.ts); `\n\}\n$` — the file's end — until then
  assert.match(comments(HOOK), /SPLIT-02 \(Alex, 2026-12-08\): ONE charge shared across a day's Time rows/, 'dated');
});

test('H2 postShares over a stubbed fetch: one POST per share, in order, each the route’s body with its share last; the first refusal stops the rest and is said after what was saved', async () => {
  const shares = [
    { kind: 'routine_line', id: 'line-made-up-a', instant: '2031-06-10T08:30:00.000Z', shareCents: 1200 },
    { kind: 'routine', id: 'routine-made-up-b', instant: '2031-06-10T12:30:00.000Z', shareCents: 300 },
    { kind: 'routine_line', id: 'line-made-up-c', instant: '2031-06-10T19:00:00.000Z', shareCents: 2000 },
  ] as const;
  const bodyOf = (s: (typeof shares)[number]): string => JSON.stringify({ kind: s.kind, id: s.id, instant: s.instant, journalEntryId: 'je-made-up', shareCents: s.shareCents });
  const real = globalThis.fetch;
  const calls: { readonly url: string; readonly init: RequestInit | undefined }[] = [];
  /** Each request answered by the next status given — 201 the route's link, anything else its refusal words; a request past them fails. */
  const answering = (statuses: readonly number[], refusal: string): typeof fetch => (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    const status = statuses[calls.length - 1];
    if (status === undefined) throw new Error(`request ${calls.length} was not to be sent`);
    return new Response(JSON.stringify(status === 201 ? { link: { journalEntryId: 'je-made-up' } } : { error: refusal }), { status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  try {
    globalThis.fetch = answering([201, 409, 201], LINK_CHANGED_WORDS);
    assert.deepEqual(await postShares('je-made-up', shares), { saved: 1, refusal: LINK_CHANGED_WORDS }, 'one saved, then the route’s own words');
    assert.equal(calls.length, 2, 'the third share is never sent');
    assert.deepEqual(calls.map((c) => [c.url, c.init?.method]), [['/api/calendar/links', 'POST'], ['/api/calendar/links', 'POST']]);
    assert.deepEqual(calls.map((c) => c.init?.body), [bodyOf(shares[0]), bodyOf(shares[1])], 'the bodies in order, the share last');

    calls.length = 0;
    globalThis.fetch = answering([201, 201, 201], LINK_CHANGED_WORDS);
    assert.deepEqual(await postShares('je-made-up', shares), { saved: 3, refusal: null });
    assert.deepEqual(calls.map((c) => c.init?.body), shares.map(bodyOf), 'every share, in order');

    calls.length = 0;
    const over = shareOverWords(2000, 1500, 3500);
    globalThis.fetch = answering([409], over);
    assert.deepEqual(await postShares('je-made-up', shares), { saved: 0, refusal: over }, 'refused at the first: nothing saved, nothing more sent');
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = real;
  }
  assert.equal(globalThis.fetch, real, 'the real fetch, restored');
});

// ── B · THE BOX ──────────────────────────────────────────────────────────────

test('B1 the box as it opens: its title, the charge, the day’s rows in the sheet’s order, nothing ticked, every share box shut and empty, Save shut, the none-ticked words and the totals line', () => {
  const rows = splitDayRows(SHEET, DAY);
  const html = renderToStaticMarkup(React.createElement(SplitBox, { journalEntryId: 'je-made-up', amountCents: 3500, charge: splitChargeWords('2031-06-10', 'MADE UP CAFE 4417'), rows, held: [], onSaved: () => undefined, onCancel: () => undefined })); // SPLIT-04 (2026-12-09): held: [] — a charge no share holds yet, the box as SPLIT-02 drew it (split04.test.ts draws one that holds some); without it until then
  assert.match(html, /^<div class="[^"]*\bborder-brand-purple\b[^"]*\bbg-brand-purple\/5\b[^"]*" data-split-box="je-made-up">/, 'a purple box');
  inOrder(html, ['>Split $35.00 across this day’s rows</p>', '>2031-06-10 · MADE UP CAFE 4417</p>'], 'the title, then the charge');
  assert.match(html, /<p class="[^"]*\buppercase\b[^"]*\btext-brand-purple\b[^"]*" data-split-title="true">/, 'the title in purple capitals');
  inOrder(html, rows.map((r) => `data-split-row="${r.key}"`), 'the rows in the sheet’s order');
  assert.equal(count(html, 'data-split-row='), 3, 'the day’s three rows — not the next day’s');
  inOrder(html, ['aria-label="Lunch · —"', '>12:30</span>', '>Lunch · —</span>', '>no actual</span>', 'aria-label="Breakfast · Made Up Bakery"', '>08:30</span>', '>actual $12.00</span>', 'aria-label="Ferry tickets · Made Up Ferry"', '>all day</span>'], 'each row: its tick, START, words and ACTUAL');
  assert.equal(count(html, 'type="checkbox"'), 3);
  assert.doesNotMatch(html, /checked/, 'nothing ticked');
  for (const r of rows) assert.match(html, new RegExp(`<input type="text" inputMode="decimal" class="[^"]*\\btext-right\\b[^"]*\\btabular-nums\\b[^"]*" placeholder="—" disabled="" data-split-share="${r.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" value=""/>`), `${r.key}: its share box shut and empty`);
  assert.match(html, /<p class="text-text-muted" data-split-totals="short">Shares \$0\.00 of \$35\.00 · \$35\.00 left to split<\/p>/, 'the totals line, always');
  assert.match(html, /data-split-none-ticked="true">Tick the rows this charge paid for\.<\/p>/);
  assert.match(html, /<button type="button" class="[^"]*\bbg-brand-purple\b[^"]*\btext-white\b[^"]*" disabled="" data-split-save="true">Save split<\/button>/, 'Save, filled purple and shut');
  assert.match(html, /data-split-cancel="true">cancel<\/button>/);
  assert.doesNotMatch(html, /data-split-refusal|data-split-row-refused/, 'nothing refused yet');
});

test('B2 the box by source: nothing ticked for the person; a tick puts the row’s ACTUAL; the totals over the shares that read; Save only when ticked, read and not over; the shares through postShares in the rows’ order; no request of its own, nothing sorted, nothing stored, no word typed', () => {
  const box = code(BOX);
  assert.match(box, /^'use client';/m);
  assert.match(comments(BOX), /SplitBox — ONE CHARGE SHARED ACROSS A DAY'S TIME ROWS \(SPLIT-02, Alex, 2026-12-08\)\./, 'dated');
  assert.match(box, /export default function SplitBox\(\{ journalEntryId, amountCents, charge, rows, held, onSaved, onCancel \}: Props\)/); // SPLIT-04 (2026-12-09): and held, the shares the charge already holds (split04.test.ts); without it until then
  assert.match(box, /const \[typed, setTyped\] = useState<ReadonlyMap<string, string>>\(\(\) => new Map\(\)\);/, 'empty when it opens');
  assert.match(box, /if \(on\) next\.set\(row\.key, row\.actualText\); else next\.delete\(row\.key\);/, 'a tick puts the row’s ACTUAL; an untick drops its share');
  assert.match(box, /const ticked = rows\.flatMap\(\(row\) => \{\n\s*const text = typed\.get\(row\.key\);\n\s*return text === undefined \|\| heldOn\(row\) !== undefined \? \[\] : \[\{ row, read: splitShareOf\(text\) \}\];\n\s*\}\);/, 'the ticked rows in the rows’ order, each share read — a held row never one'); // SPLIT-04 (2026-12-09): a row a held share sits on is never a new share (split04.test.ts); `return text === undefined ? []` until then
  assert.match(box, /const totals = splitTotalsOf\(amountCents, \[\.\.\.held\.map\(\(share\) => share\.cents\), \.\.\.shares\.map\(\(s\) => s\.cents\)\]\);/, 'the totals over the shares held, then the shares that read'); // SPLIT-04 (2026-12-09): every held share's cents first (split04.test.ts); `splitTotalsOf(amountCents, shares.map((s) => s.cents))` and 'the totals over the shares that read' until then
  assert.match(box, /const canSave = ticked\.length > 0 && refused\.length === 0 && totals\.state !== 'over' && !saving;/);
  assert.match(box, /disabled=\{!canSave\} onClick=\{saveSplit\} data-split-save>\{saving \? SAVING_SPLIT_WORDS : SAVE_SPLIT_WORDS\}<\/button>/);
  assert.match(box, /const done = await postShares\(journalEntryId, shares\.map\(\(s\) => \(\{ kind: s\.row\.address\.kind, id: s\.row\.address\.id, instant: s\.row\.address\.instant, shareCents: s\.cents \}\)\)\);\n\s*if \(done\.refusal === null\) onSaved\(null\);\n\s*else if \(done\.saved === 0\) setRefusal\(done\.refusal\);\n\s*else onSaved\(splitSavedWords\(done\.saved, ticked\.length, done\.refusal\)\);/, 'all saved; refused at the first; refused after some');
  assert.match(box, /\{ticked\.length === 0 && <p className="text-text-muted" data-split-none-ticked>\{SPLIT_NONE_TICKED_WORDS\}<\/p>\}\n\s*\{refused\.length > 0 && <p className="text-brand-red" data-split-row-refused>\{refused\[0\]\}<\/p>\}/, 'nothing ticked, or the first ticked share that does not read, named');
  assert.match(box, /const TOTALS_INK = \{ exact: 'text-brand-green', short: 'text-text-muted', over: 'text-brand-red' \} as const;/);
  assert.match(box, /<input type="checkbox" aria-label=\{row\.words\} checked=\{share !== undefined \|\| text !== undefined\} disabled=\{share !== undefined \|\| saving\} onChange=\{\(e\) => tick\(row, e\.target\.checked\)\} data-split-tick=\{row\.key\} \/>/, 'the tick, named by the row’s words — ticked and shut on a held row'); // SPLIT-04 (2026-12-09): a held row's tick is checked and shut (split04.test.ts); `checked={text !== undefined} disabled={saving}` until then
  assert.match(box, /value=\{share !== undefined \? splitHeldText\(share\.cents\) : text === undefined \? '' : text\} placeholder=\{share === undefined && text === undefined \? BLANK : undefined\} disabled=\{share !== undefined \|\| text === undefined \|\| saving\}/, 'an unticked row’s box shut and empty; a held row’s shut, holding its share'); // SPLIT-04 (2026-12-09): a held row's box holds its saved share, shut (split04.test.ts); `value={text === undefined ? '' : text} placeholder={text === undefined ? BLANK : undefined} disabled={text === undefined || saving}` until then
  assert.match(box, /onClick=\{onCancel\} data-split-cancel>\{PICKER_CANCEL_WORDS\}<\/button>/);
  assert.doesNotMatch(box, /\bfetch\s*\(|\.sort\(|\.toSorted\(|\.reverse\(|Math\.abs|closest|nearest|\bbest\b|\brank|\bscore|suggest|confidence|defaultChecked|useEffect|localStorage|sessionStorage|document\.cookie/, 'no request of its own; nothing chosen, ranked or stored for the person');
  assert.doesNotMatch(box, />[^<>{}]*[A-Za-z][^<>{}]*<\//, 'no word typed between tags — every word is the rules file’s');
  assert.equal(count(box, 'checked='), 1);
});

// ── P · THE PICKER AND ITS MOUNTS ────────────────────────────────────────────

test('P1 the picker: "split" beside "link" on a charge with an amount, only when handed the day’s rows; one box at a time, under the list; a save refused part-way said under the refusal line; a linked share says what it is a share of; nothing chosen for the person', () => {
  const p = code(PICKER);
  assert.match(comments(PICKER), /SPLIT-02 \(Alex, 2026-12-08\): ONE CHARGE SHARED ACROSS THE DAY'S ROWS\./, 'a dated paragraph');
  assert.match(p, /readonly onClose: \(\) => void;\n\s*readonly splitRows\?: readonly SplitRow\[\];\n\}/, 'after onClose, and optional');
  assert.match(p, /export default function LinkPicker\(\{ kind, id, instant, near, onChanged, onClose, splitRows \}: Props\)/);
  assert.match(p, /const \[splitting, setSplitting\] = useState<string \| null>\(null\);/, 'one charge open at a time');
  assert.match(p, /const \[said, setSaid\] = useState<string \| null>\(null\);/);
  assert.match(p, /\{splitRows !== undefined && c\.amountCents !== null && <button type="button" className=\{splitting === c\.journalEntryId \? splitOpen : chip\} aria-pressed=\{splitting === c\.journalEntryId\} disabled=\{item\.busy\} onClick=\{\(\) => \{ setSaid\(null\); setSplitting\(splitting === c\.journalEntryId \? null : c\.journalEntryId\); \}\} data-link-picker-split=\{c\.journalEntryId\}>\{SPLIT_WORDS\}<\/button>\}/, 'only with the rows and an amount; it toggles its box and clears the said words');
  assert.match(p, /const splitOpen = '[^']*\bbg-brand-purple\b[^']*\btext-white\b[^']*';/, 'filled purple while open');
  inOrder(p, ['data-link-picker-link={c.journalEntryId}>{LINK_WORDS}</button>', 'data-link-picker-split={c.journalEntryId}>{SPLIT_WORDS}</button>', '</li>', '</ul>', '<SplitBox ', 'data-link-picker-candidates-reversed>', 'data-link-picker-cancel>'], 'split beside link; the box after the list, before the reversed line');
  assert.match(p, /const splitCharge = item\.candidates === null \? undefined : item\.candidates\.find\(\(c\) => c\.journalEntryId === splitting\);/, 'the open charge, while it is still among the candidates');
  assert.match(p, /\{splitRows !== undefined && splitCharge !== undefined && splitCharge\.amountCents !== null && \(\n\s*<SplitBox key=\{splitCharge\.journalEntryId\} journalEntryId=\{splitCharge\.journalEntryId\} amountCents=\{splitCharge\.amountCents\} charge=\{splitChargeWords\(postingDateWords\(splitCharge\.date\), splitCharge\.description\)\} rows=\{splitRows\} held=\{splitCharge\.shares\}\n\s*onCancel=\{\(\) => setSplitting\(null\)\}\n\s*onSaved=\{async \(words\) => \{ setSplitting\(null\); setSaid\(words\); await item\.reload\(near\); onChanged\(\); \}\} \/>/, 'a save closes the box, keeps its words, reads the item again, then tells the ledger'); // SPLIT-04 (2026-12-09): and held — the shares the charge already holds (split04.test.ts); `rows={splitRows}` alone until then
  inOrder(p, ['data-link-picker-refusal>{item.refusal}</p>}', '{said !== null && <p className="text-brand-red" data-link-picker-split-said>{said}</p>}', '{LINKED_POSTINGS_WORDS}'], 'the said words, red, under the refusal line');
  assert.match(p, /<span className="font-mono tabular-nums">\{postingAmountWords\(l\.amountCents\)\}<\/span>\n\s*\{l\.shareOfCents !== null && <span className="text-brand-purple" data-link-picker-linked-split>\{splitOfWords\(l\.shareOfCents\)\}<\/span>\}/, 'a linked share: its amount, then the charge it is a share of');
  assert.match(p, /onClick=\{async \(\) => \{ if \(await item\.unlink\(l\.journalEntryId, near\)\) onChanged\(\); \}\} data-link-picker-unlink=\{l\.journalEntryId\}>\{UNLINK_WORDS\}<\/button>/, 'its unlink as it was — the hook names the row');
  assert.equal(count(p, '<SplitBox '), 1);
  assert.equal(count(p, 'data-link-picker-split='), 1);
  assert.doesNotMatch(p, /\bfetch\s*\(|checked=|\.sort\(|\.toSorted\(|vendor/, 'still no request, no tick, no sort and no vendor here');
});

test('P2 the mounts: the time sheet alone hands the day’s rows — the rows loaded, never the rows shown — in place, keeping its 664 lines; Bill Pay, the travel ledger and a stay’s costs hand none', () => {
  const lines = whole(SECTION).split('\n');
  assert.equal(lineCount(SECTION), 671, '671 lines'); // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then
  assert.equal(lines[283], '  const rows: readonly LedgerSheetRow[] = answer !== null && answer.read.ok ? answer.read.value.sheet : [];', ':284 the rows loaded');
  assert.equal(lines[293], '  const shown = sortRows(applyColumnFilters(rows, filters), sort);', ':294 the rows shown');
  assert.equal(lines[424], '                    <LinkPicker kind={row.address.kind} id={row.address.id} instant={row.address.instant} near={row.day} onChanged={() => setWrites((n) => n + 1)} onClose={() => setPicking(null)} splitRows={splitDayRows(rows, row.day)} />', ':425 in place');
  assert.match(lines[211], /, type PlanCellWrite, splitDayRows, matchSplitWords, CLEAR_HOST_QUESTION, hostClears, isHostColumn, \/\/ EDIT-01 \(2026-11-28\): [^\n]* · SPLIT-02 \(2026-12-08\): the rows of a record's day, for the link list's split box · SPLIT-03 \(2026-12-08\): a MATCH that is a share says what it is a share of · HOST-03 \(2026-12-18\): a hosted event's four cells — which they are, when their box's text is a clear, and its question$/, 'the name joins the ledger.ts import’s names'); // SPLIT-03 (2026-12-08): matchSplitWords joins the same line, its clause dated after SPLIT-02's — ending at "split box" until then // HOST-03 (2026-12-18): three names join the same line after matchSplitWords, their clause dated after SPLIT-03's — ending at "a share of" until then
  const s = code(SECTION);
  assert.equal(count(s, 'splitDayRows('), 1);
  assert.doesNotMatch(s, /splitDayRows\(shown/, 'never the rows a filter or a sort leaves');
  for (const f of OTHER_MOUNTS) {
    const other = code(f);
    assert.equal(count(other, '<LinkPicker '), 1, `${f} mounts the picker`);
    assert.doesNotMatch(other, /splitRows|splitDayRows/, `${f} hands no rows — "link" alone`);
  }
});

// ── E · THE CALENDAR PANEL ───────────────────────────────────────────────────

test('E1 the panel: 599 lines; :211 and :239 as they were; :253 guards its target; :255’s DELETE names the row; the import joins :69; the registry’s :175 still cites :211, :239, :255 and the hook’s :56 and :66', () => {
  const lines = whole(PANEL).split('\n');
  assert.equal(lineCount(PANEL), 599, '599 lines');
  assert.equal(lines[210], "      const res = await fetch(`/api/calendar/events?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' });", ':211');
  assert.equal(lines[238], "      const res = await fetch('/api/calendar/links', {", ':239');
  assert.equal(lines[252], '    if (!target) return; setBusy(true); setRefusal(null);', ':253');
  assert.equal(lines[254], "      const res = await fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, target)}`, { method: 'DELETE' });", ':255');
  assert.equal(lines[68], "import { parseRoutineTileId, type LinkableKind } from '@/lib/calendar/linkKeys'; import { unlinkQuery } from '@/lib/calendar/linkShares';", ':69 — the import joins its line');
  assert.equal(count(code(PANEL), 'links?journalEntryId='), 0, 'no unlink by the posting alone');
  assert.ok(whole(REGISTRY).split('\n')[174].includes('src/components/hub/EventDetailPanel.tsx:211 (DELETE /api/calendar/events) · EventDetailPanel.tsx:239, :255 and src/components/hub/useLineLinks.tsx:56, :66 (POST and DELETE on the shared link route)'), 'toolRegistry.ts :175 cites them');
});
