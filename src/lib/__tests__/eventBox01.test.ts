/**
 * EVENTBOX-01 (2026-12-23) — THE OPENED EVENT'S BOX WEARS THE TIME TABLE'S TITLES; RATING AND ACTUAL COST JOIN IT.
 *
 * The box of a Time tile's panel on /calendar (src/components/hub/TimeRowBox.tsx) and its rules (src/lib/hub/timeBox.ts): six parts, each
 * a column of the time sheet under its head word (TIME_BOX_PARTS, headWordOf) — the rating's five stars (TIME_STARS, timeStarWords,
 * starsAfter), DESCRIPTION read and never typed, ACTUAL COST typed in dollars — and Save, writing the record whole through the leaf it wrote
 * through before (cellSaves.ts saveTimeBox), its WHAT the one the record holds. Then the registry's Calendar row and the Time kind's note.
 *
 * The rows are the time sheet's own, built as calEdit.test.ts builds them (ledgerAnswer.ts taskLedgerAnswerOf over the shared stand-in
 * client, liveStopFixture.ts): a few made-up days at Port Lark in May 2021, read at 08:00 UTC on 2021-05-14 — long past, for the box's own
 * Save reads the real clock. The save's requests are caught by a stand-in fetch that answers only the route it is told of, the real one put
 * back when each run ends. The box is drawn on the server, and run the way bookname01.test.ts runs a page — that file's elementsIn,
 * dispatcherHolder, mounted and settled, copied as they are — its controls pressed by their own handlers. Every source is read through
 * code() or comments(). No database, and no request leaves the process. Made-up names only: Moss Lantern Tea, Heron Steps Bakery and
 * Quill Bay Kayaks.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { BLANK } from '../budget/format';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import {
  ACTUAL_RANGE_WORDS, CHARGE_TAKES_NO_RECORD_WORDS, HOST_COLUMNS, STARS_RUBRIC_WORDS, WENT_WORD, boxTextOf, cellWordsOf, headWordOf, rowDraftOf, // EVENTRSVP-01 (2026-12-24): and HOST_COLUMNS — E1 reads the hosted event’s four labels after the box’s six; not imported until then
} from '../operations/ledger';
import { LEDGER_GROUPS } from '../operations/ledgerColumns';
import { CENTS_MAX, NEGATIVE_AMOUNT_WORDS, RATING_WORDS, SKIPPED_WORD, amountWords } from '../operations/stopRecord';
import { TOOL_REGISTRY } from '../toolRegistry';
import { KIND_FACTS } from '../calendar/chain';
import { timeTileId, timeTileRowOf, type TimeTileRow } from '../hub/mapTimeRows';
import { TIME_BOX_PARTS, TIME_PICK_WORDS, TIME_SAVED_WORDS, TIME_STARS, starsAfter, timeBoxOpen, timeBoxWrites, timeStarWords, type TimeBox, type TimeStar } from '../hub/timeBox';
import { saveTimeBox, type TimeBoxSave } from '../../components/workbench/operations/ledger/cellSaves';
import TimeRowBox from '@/components/hub/TimeRowBox';
import { labelClass } from '@/components/hub/EventDetailPanel';
import { BOX, SAID, STATE } from '@/components/hub/CalendarDayStory';
import { OWNER, standIn, tablesOf, type Plan } from './liveStopFixture';

const RULES = 'src/lib/hub/timeBox.ts';
const BOX_FILE = 'src/components/hub/TimeRowBox.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';

Object.assign(globalThis, { React });
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

/** The box's six head words, by column — the sheet's own names (ledgerColumns.ts LEDGER_GROUPS). */
const HEAD_WORDS = { went: 'Attendance Status', why: 'Purpose', notes: 'Reflection', stars: 'Rating', what: 'Description', actual: 'Actual Cost' } as const;
/** The four words the box typed for itself until EVENTBOX-01: two labels and two hints. */
const OLD_WORDS = ['How it went', 'Why you picked it', 'What I got done', 'What you got done there'] as const;
/** The two star looks, and the looks of DESCRIPTION's line and ACTUAL COST's "$" — THE CHANGE's own. */
const STAR_ON = 'text-lg leading-none text-brand-gold disabled:opacity-50';
const STAR_OFF = 'text-lg leading-none text-border hover:text-brand-gold disabled:opacity-50';
const PART_ALONE = 'border-b border-border py-2';
const READ_LINE = 'mt-1 text-sm text-text-primary';
const DOLLAR = 'pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-text-muted';

// ── THE SHEET: a few made-up days at Port Lark, read at 08:00 UTC on 2021-05-14 ──────────────────────────────────────────────

const TODAY = '2021-05-14';
const NOW = new Date(`${TODAY}T08:00:00.000Z`);
const LANTERN_WHY = 'the bench by the canal window';
const PLANS: readonly Plan[] = [
  // A stop that went: its record holds its ACTUAL, STARS, note, NOTES and WHAT; its vendor row holds its WHY.
  { id: 'lantern', kind: 'Tea', account: '9500', day: '2021-05-11', start: '15:00', minutes: 60, dollars: 7, vendor: { name: 'Moss Lantern Tea', why: LANTERN_WHY }, record: { outcome: 'done', cents: 640, rating: 3, note: 'smoked oolong', notes: 'rain on the glass all afternoon', what: 'sketched the canal bridge' } },
  // A stop that was skipped, with its reason — no rating, no actual cost, no what.
  { id: 'heron', kind: 'Breakfast', account: '9500', day: '2021-05-12', start: '08:00', minutes: 45, dollars: 6, vendor: { name: 'Heron Steps Bakery' }, record: { outcome: 'skipped', note: 'shut for repairs' } },
  // A past stop with no record yet — its planned items on its line.
  { id: 'kayak', kind: 'Kayak', account: '9960', day: '2021-05-12', start: '10:00', minutes: 120, dollars: 30, items: 'a two-seat kayak', vendor: { name: 'Quill Bay Kayaks' } },
  // A charge on its date — no START TIME, so no record.
  { id: 'ferry-pass', kind: 'Ferry Pass', account: '9600', day: '2021-05-13', start: null, minutes: null, dollars: 4 },
];
type Answer = Awaited<ReturnType<typeof taskLedgerAnswerOf>>;
async function answerOf(): Promise<Answer> {
  const db = standIn(tablesOf(PLANS));
  const span = await allSpanAsked(db, OWNER, TODAY);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, NOW);
}
const ANSWER = answerOf();
type Found = Extract<TimeTileRow, { readonly found: true }>;
/** The row behind a kind's own tile. */
const foundOf = (a: Answer, kind: string): Found => {
  const rows = a.sheet.filter((r) => r.description === kind);
  assert.equal(rows.length, 1, `one row of ${kind}`);
  const time = timeTileRowOf(timeTileId(rows[0]), a.sheet, { recording: a.recording, editing: a.editing });
  if (time === undefined || !time.found) return assert.fail(`${kind}: found behind its own tile`);
  return time;
};
const openOf = (t: Found) => timeBoxOpen(t.row, t.recording, t.editing);
const writesOf = (t: Found, typed: TimeBox) => { const o = openOf(t); return timeBoxWrites(t.row, t.recording, o.box, typed, o); };

// ── THE STAND-IN FETCH ───────────────────────────────────────────────────────────────────────────────────────────────────────

interface Sent { readonly url: string; readonly method: string; readonly body: Record<string, unknown> }
interface Reply { readonly status: number; readonly body: Record<string, unknown> }
const STOPS = '/api/operations/stops';
const STOPS_TAKE_IT: Readonly<Record<string, Reply>> = { [STOPS]: { status: 200, body: { ok: true } } };
/** A run with the stand-in fetch: each request kept, in order, and answered as its route is told — a route no reply is named for is the test's error, thrown by name. The real fetch is put back when the run ends. */
async function withFetch<T>(replies: Readonly<Record<string, Reply>>, run: (sent: readonly Sent[]) => Promise<T>): Promise<T> {
  const sent: Sent[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent.push({ url, method: String(init?.method), body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    if (!(url in replies)) throw new Error(`the stand-in fetch is told no reply for ${url}`);
    const reply = replies[url];
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    return await run(sent);
  } finally {
    globalThis.fetch = realFetch;
  }
}
/** The box's save of what is typed, with the clock handed in: the save's answer, and every request it sent. */
const savedBy = (t: Found, typed: TimeBox): Promise<{ readonly save: TimeBoxSave; readonly sent: readonly Sent[] }> => withFetch(STOPS_TAKE_IT, async (sent) => {
  const writes = writesOf(t, typed);
  if (!writes.ok) return assert.fail(`refused before the save: ${writes.words}`);
  return { save: await saveTimeBox(t.row, t.recording, t.editing, writes, NOW), sent };
});

// ── THE BOX, RUN (bookname01.test.ts's own, copied as it is) ─────────────────────────────────────────────────────────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;

/** A component run as React runs it, as far as these two need (blog02.test.ts E5’s way, grown): its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first. */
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
/** Let every pending answer land — the route's awaits and the Response bodies. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };

const only = (els: readonly El[], what: string): El => {
  assert.equal(els.length, 1, `one ${what}`);
  return els[0];
};
const marked = (tree: React.ReactNode, mark: string): El[] => elementsIn(tree).filter((el) => el.props[mark] !== undefined);
/** A control pressed by its own handler. */
function press(el: El, handler: string, ...args: readonly unknown[]): void {
  const run = el.props[handler];
  if (typeof run !== 'function') return assert.fail(`${handler} is no handler on ${String(el.type)}`);
  (run as (...a: readonly unknown[]) => unknown)(...args);
}
/** The box as the panel mounts it: TimeRowBox hands the row's card (it holds no state of its own), and the card is run. */
function runBox(time: Found, onSaved: () => void) {
  const card = TimeRowBox({ time, onSaved });
  if (!React.isValidElement(card) || typeof card.type !== 'function') return assert.fail('TimeRowBox hands its row’s card');
  return mounted(card.type as (props: Record<string, unknown>) => React.ReactNode, card.props as Record<string, unknown>);
}

const draw = (time: TimeTileRow): string => renderToStaticMarkup(React.createElement(TimeRowBox, { time, onSaved: () => undefined }));
/** The five stars as the box draws them: gold up to the rating (0 — none), the held one pressed, each disabled when the record's part is shut. */
const starsDrawn = (rating: number, shut: boolean): string => TIME_STARS.map((star) =>
  `<button type="button" data-time-star="${star}" aria-label="${esc(timeStarWords(star))}" title="${esc(timeStarWords(star))}" aria-pressed="${star === rating}" class="${star <= rating ? STAR_ON : STAR_OFF}"${shut ? ' disabled=""' : ''}>★</button>`).join('');
/** The labels drawn, in order — each element in the panel's label look, and what it says. */
const labelsOf = (html: string): string[] => [...html.matchAll(new RegExp(`<(?:span|p) class="${labelClass}">([^<]*)</(?:span|p)>`, 'g'))].map((m) => m[1]);

// ── E1 · THE TITLES ──────────────────────────────────────────────────────────────────────────────────────────────────────────

test('E1 the titles: TIME_BOX_PARTS in the order drawn, each a column of the sheet under its head word, as LEDGER_GROUPS names it; the labels drawn in that order; in the box each label is headWordOf of its column — the box’s six, then HOST_COLUMNS’ four — ten, none typed; no placeholder; the rules export no label and no hint; the four old words typed nowhere in the two files', async () => { // EVENTRSVP-01 (2026-12-24): the box’s six, then HOST_COLUMNS’ four, ten — "six, none typed" until then
  assert.deepEqual([...TIME_BOX_PARTS], ['went', 'why', 'notes', 'stars', 'what', 'actual']);
  assert.deepEqual(Object.fromEntries(TIME_BOX_PARTS.map((part) => [part, headWordOf(part)])), HEAD_WORDS);
  const named = new Map<string, string>(LEDGER_GROUPS.flatMap((group) => group.columns.map((column): [string, string] => [column.key, column.name])));
  for (const part of TIME_BOX_PARTS) assert.equal(named.get(part), headWordOf(part), `${part}: the name LEDGER_GROUPS gives it`);
  const a = await ANSWER;
  for (const kind of ['Tea', 'Kayak', 'Ferry Pass']) assert.deepEqual(labelsOf(draw(foundOf(a, kind))), [...TIME_BOX_PARTS, ...HOST_COLUMNS].map(headWordOf), `${kind}: the labels drawn, in order`); // EVENTRSVP-01 (2026-12-24): then the hosted event’s four — TIME_BOX_PARTS.map(headWordOf) until then
  const box = code(BOX_FILE);
  assert.deepEqual([...box.matchAll(/className=\{labelClass\}>\{headWordOf\('(\w+)'\)\}</g)].map((m) => m[1]), [...TIME_BOX_PARTS, ...HOST_COLUMNS], 'each label headWordOf of its column, in order'); // EVENTRSVP-01 (2026-12-24): both lists — [...TIME_BOX_PARTS] until then
  assert.equal(count(box, 'className={labelClass}>'), 10, 'ten labels — the box’s six and the hosted event’s four, none typed'); // EVENTRSVP-01 (2026-12-24): 10 — 6, 'six labels — none typed', until then
  for (const file of [BOX_FILE, RULES]) for (const word of Object.values(HEAD_WORDS)) assert.equal(code(file).includes(word), false, `${file}: ${word} is not typed`);
  assert.equal(box.includes('placeholder'), false, 'no placeholder in the box');
  for (const kind of ['Tea', 'Kayak', 'Ferry Pass']) assert.equal(draw(foundOf(a, kind)).includes('placeholder='), false, `${kind}: none drawn`);
  const exported = [...code(RULES).matchAll(/export (?:const|function|type|interface) (\w+)/g)].map((m) => m[1]);
  assert.ok(exported.includes('TIME_BOX_PARTS') && exported.includes('timeBoxWrites'), 'the rules’ exports, read');
  assert.deepEqual(exported.filter((name) => /LABEL|HINT/.test(name)), [], 'the rules export no label and no hint');
  for (const file of [BOX_FILE, RULES]) for (const word of OLD_WORDS) assert.equal(count(whole(file), word), 0, `${file}: ${word} typed nowhere`);
});

// ── E2 · THE STARS ───────────────────────────────────────────────────────────────────────────────────────────────────────────

test('E2 the stars: TIME_STARS one to five; timeStarWords — the number, " — ", then the sheet’s own rubric, as the record form’s rubric says it; starsAfter — another star picks, the held one unpicks, read trimmed', () => {
  assert.deepEqual([...TIME_STARS], [1, 2, 3, 4, 5]);
  for (const star of TIME_STARS) assert.equal(timeStarWords(star), `${star} — ${RATING_WORDS[star]}`);
  assert.deepEqual(TIME_STARS.map((star) => timeStarWords(star)), ['1 — should not have paid', '2 — not again', '3 — fine', '4 — again, but cheaper exists', '5 — would plan it again at this price']);
  assert.deepEqual(STARS_RUBRIC_WORDS.split(' · '), [...TIME_STARS].reverse().map((star) => timeStarWords(star)), 'the record form’s rubric, star for star');
  assert.equal(starsAfter('', 4), '4', 'none held: the star pressed');
  assert.equal(starsAfter('3', 5), '5', 'another star picks');
  assert.equal(starsAfter('3', 1), '1');
  assert.equal(starsAfter('3', 3), '', 'the held one, pressed again: none');
  assert.equal(starsAfter(' 3 ', 3), '', 'read trimmed');
});

// ── E3 · IT OPENS ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('E3 it opens: RATING and ACTUAL COST their cells’ box texts (boxTextOf), as WENT, WHY and REFLECTION are; DESCRIPTION the cell as the sheet prints it (cellWordsOf — "—" for none), beside the box; the typed box five keys, and no what', async () => {
  const a = await ANSWER;
  assert.deepEqual(openOf(foundOf(a, 'Tea')), { box: { went: WENT_WORD, why: LANTERN_WHY, notes: 'rain on the glass all afternoon', stars: '3', actual: '6.40' }, what: 'sketched the canal bridge', recordRefusal: null, whyRefusal: null });
  assert.deepEqual(openOf(foundOf(a, 'Breakfast')).box, { went: SKIPPED_WORD, why: '', notes: '', stars: '', actual: '' });
  const kayak = openOf(foundOf(a, 'Kayak'));
  assert.deepEqual([kayak.box.went, kayak.box.stars, kayak.box.actual, kayak.what], [null, '', '', BLANK], 'no record: no pick, no rating, no actual cost, the sheet’s blank');
  assert.equal(BLANK, '—');
  for (const row of a.sheet) {
    const t = foundOf(a, row.description);
    const o = openOf(t);
    assert.deepEqual(Object.keys(o.box), ['went', 'why', 'notes', 'stars', 'actual'], `${row.description}: five keys`);
    assert.equal('what' in o.box, false, `${row.description}: no what in the typed box`);
    assert.deepEqual([o.box.stars, o.box.actual], [boxTextOf(t.row, 'stars', t.editing), boxTextOf(t.row, 'actual', t.editing)], `${row.description}: boxTextOf’s`);
    assert.equal(o.what, cellWordsOf(t.row, 'what'), `${row.description}: cellWordsOf’s`);
  }
});

// ── E4 · WHAT SAVE WRITES ────────────────────────────────────────────────────────────────────────────────────────────────────

test('E4 what Save writes: a rating or an actual cost that differs changes the record — each alone, both, and emptied; spaces alone do not; with no pick, refused; the draft is rowDraftOf with the box in it, its WHAT the held one; a part the sheet refuses never counts', async () => {
  const a = await ANSWER;
  const lantern = foundOf(a, 'Tea');
  const l = openOf(lantern).box;
  const heldDraft = { went: WENT_WORD, actual: '6.40', stars: '3', minutes: '', note: 'smoked oolong', notes: 'rain on the glass all afternoon', what: 'sketched the canal bridge' };
  assert.deepEqual(writesOf(lantern, { ...l, stars: '5' }), { ok: true, record: { ...heldDraft, stars: '5' }, why: null }, 'a rating alone');
  assert.deepEqual(writesOf(lantern, { ...l, actual: '7.25' }), { ok: true, record: { ...heldDraft, actual: '7.25' }, why: null }, 'an actual cost alone');
  const both = writesOf(lantern, { ...l, stars: '5', actual: '7.25' });
  assert.deepEqual(both, { ok: true, record: { ...heldDraft, stars: '5', actual: '7.25' }, why: null }, 'both');
  assert.deepEqual(writesOf(lantern, { ...l, stars: '' }), { ok: true, record: { ...heldDraft, stars: '' }, why: null }, 'the rating emptied');
  assert.deepEqual(writesOf(lantern, { ...l, actual: '' }), { ok: true, record: { ...heldDraft, actual: '' }, why: null }, 'the actual cost emptied');
  assert.deepEqual(writesOf(lantern, { ...l, stars: ' 3 ', actual: '  6.40 ' }), { ok: true, record: null, why: null }, 'spaces alone: nothing');
  if (!lantern.recording.takes) return assert.fail('the fixture’s row that takes a record');
  const draft = rowDraftOf(lantern.row, lantern.recording.held);
  assert.equal(draft.what, 'sketched the canal bridge', 'the held what, in the sheet’s own draft');
  assert.deepEqual(both.ok ? both.record : null, { ...draft, went: WENT_WORD, notes: l.notes, stars: '5', actual: '7.25' }, 'rowDraftOf, the box in it');
  const kayak = foundOf(a, 'Kayak');
  const k = openOf(kayak).box;
  assert.deepEqual(writesOf(kayak, { ...k, stars: '4' }), { ok: false, words: TIME_PICK_WORDS }, 'a rating with no pick');
  assert.deepEqual(writesOf(kayak, { ...k, actual: '28.50' }), { ok: false, words: TIME_PICK_WORDS }, 'an actual cost with no pick');
  assert.equal(TIME_PICK_WORDS, 'Pick went or skipped first');
  assert.deepEqual(writesOf(kayak, { ...k, went: WENT_WORD, stars: '4', actual: '28.50' }), { ok: true, record: { went: WENT_WORD, actual: '28.50', stars: '4', minutes: '', note: 'a two-seat kayak', notes: '', what: '' }, why: null }, 'no record held: the blank draft, no what');
  const heron = foundOf(a, 'Breakfast');
  assert.deepEqual(writesOf(heron, { ...openOf(heron).box, stars: '2' }), { ok: true, record: { went: SKIPPED_WORD, actual: '', stars: '2', minutes: '', note: 'shut for repairs', notes: '', what: '' }, why: null }, 'a skip held: its reason kept');
  const pass = foundOf(a, 'Ferry Pass');
  assert.deepEqual(writesOf(pass, { ...openOf(pass).box, went: WENT_WORD, stars: '5', actual: '1.00' }), { ok: true, record: null, why: null }, 'a part the sheet refuses never counts');
});

// ── E5 · THE SAVE ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('E5 the save, over the stand-in fetch: one POST to the stops route — the rating and the actual cost as typed, the WHAT, note, NOTES and done time as held; emptied, both null; an actual cost the record’s rule refuses — not an amount, below 0, one past the column’s range — said in its words, nothing sent', async () => {
  const a = await ANSWER;
  const lantern = foundOf(a, 'Tea');
  const l = openOf(lantern).box;
  const typed = await savedBy(lantern, { ...l, stars: '5', actual: '7.25' });
  assert.deepEqual(typed.save, { ok: true });
  assert.deepEqual(typed.sent.map((s) => `${s.method} ${s.url}`), [`POST ${STOPS}`], 'one write: the record');
  assert.deepEqual(typed.sent[0].body, { kind: 'routine_line', id: 'lantern-line', instant: '2021-05-11T15:00:00.000Z', outcome: 'done', done_at: '2021-05-11T16:00:00.000Z', actual_cents: 725, rating: 5, note: 'smoked oolong', notes: 'rain on the glass all afternoon', what: 'sketched the canal bridge', actual_minutes: null });
  const emptied = await savedBy(lantern, { ...l, stars: '', actual: '' });
  assert.deepEqual([emptied.save, emptied.sent.map((s) => s.url)], [{ ok: true }, [STOPS]]);
  assert.deepEqual([emptied.sent[0].body.rating, emptied.sent[0].body.actual_cents, emptied.sent[0].body.what], [null, null, 'sketched the canal bridge'], 'emptied: none, never 0 — and the what held');
  const past = ((CENTS_MAX + 1) / 100).toFixed(2);
  assert.equal(past, '21474836.48', 'one cent past the column’s range');
  for (const [actual, words] of [['abc', amountWords('abc')], ['-3.00', NEGATIVE_AMOUNT_WORDS], [past, ACTUAL_RANGE_WORDS]] as const) {
    const refused = await savedBy(lantern, { ...l, actual });
    assert.deepEqual([refused.save, refused.sent.length], [{ ok: false, words, restSaved: false }, 0], `${actual}: said in the rule’s words, nothing sent`); // EVENTRSVP-01 (2026-12-24): restSaved — recordSaved until then
  }
  assert.deepEqual([amountWords('abc'), NEGATIVE_AMOUNT_WORDS], ['"abc" is not an amount (dollars, at most two decimals)', 'an amount is 0 or more']);
});

// ── E6 · THE BOX DRAWN ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('E6 the box drawn: five stars, gold up to the rating, the held one pressed; DESCRIPTION a line with no box of its own; ACTUAL COST holding what its cell holds, the "$" beside it; a row with no record — no star, "—", an empty box; a row that takes no record — the stars and the box disabled', async () => {
  const a = await ANSWER;
  const lantern = foundOf(a, 'Tea');
  const html = draw(lantern);
  assert.ok(html.includes(`<div class="space-y-1 ${PART_ALONE}"><div class="flex items-center justify-between gap-3"><span class="${labelClass}">${HEAD_WORDS.stars}</span><span role="group" aria-label="${HEAD_WORDS.stars}" data-time-stars="3" class="flex gap-0.5">${starsDrawn(3, false)}</span></div></div>`), 'RATING: one row, the label left, the five stars right');
  assert.deepEqual([count(html, 'data-time-star='), count(html, `class="${STAR_ON}"`), count(html, `class="${STAR_OFF}"`)], [5, 3, 2], 'gold up to the rating, not above it');
  assert.ok(html.includes(`<div class="${PART_ALONE}"><p class="${labelClass}">${HEAD_WORDS.what}</p><p class="${READ_LINE}" data-time-what="true">sketched the canal bridge</p></div>`), 'DESCRIPTION: a line, read');
  assert.equal(count(html, 'data-time-what'), 1, 'DESCRIPTION has no box of its own');
  assert.doesNotMatch(html, /<(?:textarea|input)[^>]*data-time-what/);
  const actual = boxTextOf(lantern.row, 'actual', lantern.editing);
  assert.equal(actual, '6.40');
  assert.ok(html.includes(`<div class="${PART_ALONE}"><div class="grid grid-cols-2 gap-3"><div class="space-y-1"><p class="${labelClass}">${HEAD_WORDS.actual}</p><span class="relative block"><span aria-hidden="true" class="${DOLLAR}">$</span><input type="text" inputMode="decimal" data-time-actual="true" aria-label="${HEAD_WORDS.actual}" class="${BOX} pl-5" value="${actual}"/></span></div></div></div>`), 'ACTUAL COST: what its cell holds, the "$" beside it, the second cell left empty');
  assert.equal(count(html, 'value="$'), 0, 'the "$" is never in the value');
  const kayak = draw(foundOf(a, 'Kayak'));
  assert.ok(kayak.includes(`data-time-stars="" class="flex gap-0.5">${starsDrawn(0, false)}</span>`), 'no record: no star');
  assert.ok(kayak.includes(`<p class="${READ_LINE}" data-time-what="true">${BLANK}</p>`), 'no record: "—"');
  assert.ok(kayak.includes(`data-time-actual="true" aria-label="${HEAD_WORDS.actual}" class="${BOX} pl-5" value=""/>`), 'no record: an empty box');
  const pass = draw(foundOf(a, 'Ferry Pass'));
  assert.ok(pass.includes(`<p class="${STATE}" data-time-refusal="record">${esc(CHARGE_TAKES_NO_RECORD_WORDS)}</p>`), 'the sheet’s own sentence');
  assert.ok(pass.includes(`data-time-stars="" class="flex gap-0.5">${starsDrawn(0, true)}</span>`), 'a row that takes no record: the stars disabled');
  assert.ok(pass.includes(`data-time-actual="true" aria-label="${HEAD_WORDS.actual}" class="${BOX} pl-5" disabled="" value=""/>`), 'and the box');
});

// ── E7 · THE BOX, RUN ────────────────────────────────────────────────────────────────────────────────────────────────────────

test('E7 the box run: a star pressed is the rating and Save opens; pressed again, none; another star and an actual cost typed, Save — one POST with both and the held what; Saved said, the calendar told once; then an actual cost the rule refuses — its words under Save, nothing sent, the calendar not told again; any edit clears the line', async () => {
  const a = await ANSWER;
  const lantern = foundOf(a, 'Tea');
  const told = { saved: 0 };
  await withFetch(STOPS_TAKE_IT, async (sent) => {
    const box = runBox(lantern, () => { told.saved += 1; });
    let tree = box.draw();
    const save = (): El => only(marked(tree, 'data-time-save'), 'Save');
    const star = (n: TimeStar): El => only(elementsIn(tree).filter((el) => el.props['data-time-star'] === n), `star ${n}`);
    const rating = (): unknown => only(marked(tree, 'data-time-stars'), 'the stars').props['data-time-stars'];
    const actual = (): El => only(marked(tree, 'data-time-actual'), 'ACTUAL COST');
    const said = (): unknown[][] => marked(tree, 'data-time-said').map((el) => [el.props.className, el.props.children]);
    assert.deepEqual([rating(), save().props.disabled], ['3', true], 'the held rating; nothing changed, Save shut');
    press(star(4), 'onClick'); tree = box.draw();
    assert.deepEqual([rating(), star(4).props['aria-pressed'], save().props.disabled], ['4', true, false], 'a star pressed is the rating, and Save opens');
    press(star(4), 'onClick'); tree = box.draw();
    assert.deepEqual([rating(), TIME_STARS.map((n) => star(n).props['aria-pressed'])], ['', [false, false, false, false, false]], 'pressed again: none');
    press(star(2), 'onClick'); tree = box.draw();
    press(actual(), 'onChange', { target: { value: '8.15' } }); tree = box.draw();
    assert.deepEqual([rating(), actual().props.value], ['2', '8.15'], 'another star, and an actual cost typed');
    press(save(), 'onClick'); tree = box.draw();
    assert.equal(save().props.disabled, true, 'Save shut while its request is out');
    await settled(); tree = box.draw();
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), [`POST ${STOPS}`], 'one request');
    assert.deepEqual([sent[0].body.rating, sent[0].body.actual_cents, sent[0].body.what, sent[0].body.notes], [2, 815, 'sketched the canal bridge', 'rain on the glass all afternoon'], 'both, and the held what');
    assert.deepEqual(said(), [[STATE, TIME_SAVED_WORDS]], 'Saved');
    assert.equal(told.saved, 1, 'the calendar told once');
    press(actual(), 'onChange', { target: { value: 'abc' } }); tree = box.draw();
    assert.deepEqual(said(), [], 'an edit clears the line');
    press(save(), 'onClick'); tree = box.draw();
    await settled(); tree = box.draw();
    assert.deepEqual(said(), [[SAID, amountWords('abc')]], 'the rule’s words under Save');
    assert.equal(only(marked(tree, 'data-time-said'), 'the line').props.role, 'alert');
    assert.equal(sent.length, 1, 'nothing more sent');
    assert.equal(told.saved, 1, 'the calendar not told again');
    press(star(5), 'onClick'); tree = box.draw();
    assert.deepEqual([said(), rating()], [[], '5'], 'any edit clears the line');
  });
  assert.equal(told.saved, 1);
});

// ── E8 · WHAT IT MAY NOT DO ──────────────────────────────────────────────────────────────────────────────────────────────────

test('E8 what it may not do: no request, no route, no storage; saveTimeBox once, on :102, the line the registry’s note cites; DESCRIPTION read from the opened box and edited nowhere; the two star looks on one line; the rules pure', () => { // EVENTRSVP-01 (2026-12-24): on :102 — on :73 until then
  const box = code(BOX_FILE);
  const rules = code(RULES);
  for (const [file, src] of [[BOX_FILE, box], [RULES, rules]] as const) {
    assert.doesNotMatch(src, /\bfetch\s*\(|\/api\//, `${file}: no request, no route`);
    assert.doesNotMatch(src, /localStorage|sessionStorage|document\.cookie|indexedDB/, `${file}: nothing stored`);
  }
  const lines = box.split('\n');
  assert.equal(count(box, 'saveTimeBox('), 1, 'saveTimeBox, called once');
  assert.equal(lines.findIndex((line) => line.includes('saveTimeBox(')) + 1, 102, 'on :102'); // EVENTRSVP-01 (2026-12-24): 102 — 73, 'on :73', until then
  assert.equal(lines[101], '    void saveTimeBox(row, recording, editing, writes, new Date(), hostWrite).then((saved) => {'); // EVENTRSVP-01 (2026-12-24): lines[101], the event handed sixth — lines[72] and `new Date())` until then
  assert.ok(comments(REGISTRY).includes("src/components/hub/TimeRowBox.tsx:102 (CAL-EDIT, 2026-12-07: a Time row's record — POST /api/operations/stops — and its WHY — POST /api/operations/plan-vendors — through cellSaves.ts saveTimeBox, by the time sheet's own rules)"), 'the registry’s note cites that line'); // EVENTRSVP-01 (2026-12-24): :102 — :73 until then
  assert.equal(count(box, 'opened.what'), 1, 'DESCRIPTION read once, from the opened box');
  assert.ok(box.includes(`<p className="${READ_LINE}" data-time-what>{opened.what}</p>`), 'a line, read');
  assert.equal(count(box, 'data-time-what'), 1);
  assert.doesNotMatch(box, /typed\.what|\bwhat:/, 'edited nowhere');
  assert.deepEqual(lines.filter((line) => line.includes('STAR_ON =') || line.includes('STAR_OFF =')), [`const STAR_ON = '${STAR_ON}'; const STAR_OFF = '${STAR_OFF}';`], 'the two star looks, on one line');
  assert.doesNotMatch(rules, /from 'react'|\buse(?:State|Effect)\b|\bwindow\b|\bdocument\b/, 'the rules: no React, no browser');
  assert.deepEqual([...rules.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['@/lib/operations/stopRecord', '@/lib/operations/ledger'], 'the rules read the sheet’s rules alone');
});

// ── E9 · THE REGISTRY AND THE TIME NOTE ──────────────────────────────────────────────────────────────────────────────────────

test('E9 the registry and the Time note: PARTIAL with its two beats; the why and the customer line in the sheet’s head words, neither holding the old words; the dated note above the row, on :172, the file 761 lines; the Time kind’s note', () => {
  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  if (cal === undefined) return assert.fail('the Calendar row');
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true });
  const { why, customer } = cal;
  if (why === undefined || customer === undefined) return assert.fail('the Calendar row holds its why and its customer line');
  assert.ok(why.includes("; a Time row's Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel, and Add event adds a new row to the time sheet from the grid"), 'the why');
  assert.ok(customer.includes('; open a Time row there to set its Attendance Status, Purpose, Reflection, Rating and Actual Cost, and press Add event to add a new row'), 'the customer line');
  for (const said of [why, customer]) assert.doesNotMatch(said, /went or skipped|how it went|what got done|what you got done/, 'neither holds the old words');
  const note = "EVENTBOX-01 (Alex, 2026-12-23): THE BOX WEARS THE TIME TABLE'S TITLES AND HOLDS THE RECORD WHOLE — a Time tile's panel (src/components/hub/TimeRowBox.tsx) writes the row's Attendance Status, Purpose, Reflection, Rating and Actual Cost, still through cellSaves.ts saveTimeBox, called on the line it stood on, each under its column's head word; Description is read there and no longer typed; the row is still Time's object — still the two beats, still PARTIAL.";
  const notes = comments(REGISTRY).split('\n');
  assert.ok(notes[171].includes(` ${note} `), 'the dated note, in the note above the row (:172)'); // EVENTLINK-01 (2026-12-23): EVENTLINK-01's dated sentence follows it — at the note's end (endsWith) until then
  assert.equal(count(comments(REGISTRY), note), 1);
  assert.ok(code(REGISTRY).split('\n')[172].startsWith('  Calendar: {'), 'the row opens on :173');
  assert.equal(whole(REGISTRY).split('\n').length - 1, 761, 'the file keeps its 761 lines');
  const time = KIND_FACTS.find((f) => f.kind === 'routine');
  if (time === undefined) return assert.fail('the Time kind');
  assert.ok(time.note.includes('— CAL-EDIT (2026-12-07), EVENTBOX-01 (2026-12-23): its Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel (TimeRowBox) and its Description is read there, not typed (its went or skipped, why, how it went and what got done were written there until EVENTBOX-01).'), 'the Time kind’s note'); // EVENTLINK-01 (2026-12-23): without its old close — '…, and matching it to a posting from the calendar is still the next step.' until then
  assert.equal(time.note.includes('how it went and what got done are written from its panel'), false, 'the old words said only as what stood until then');
});
