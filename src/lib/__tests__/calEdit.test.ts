/**
 * CAL-EDIT (2026-12-07) — A TIME EVENT'S PANEL ON THE CALENDAR: the row's ENTITY, TYPE, ITEMS and VENDOR under ACCOUNT, and under that
 * card the row's box — WENT (went · skipped), WHY, HOW IT WENT and WHAT I GOT DONE — written into that same row of the time sheet by the
 * sheet's own rules and through its own writers.
 *
 * The rows are the time sheet's own, built the way the suite builds them (ledgerAnswer.ts taskLedgerAnswerOf over the shared stand-in
 * client, liveStopFixture.ts): a few made-up days at Port Lark in 2027, read at 08:00 UTC on 2027-03-06. The two writes are caught by a
 * stand-in fetch, as recWhat01.test.ts catches saveRecordCell's. The box and the panel are drawn on the server; HubCalendar (it needs the
 * app router), the page, the registry and the law are read as code, comments stripped. No database, no request, no clock but the one
 * handed in. Made-up names only ("Tin Kettle Cafe", "Lark Pier Walks", "Gull Coast Ferries").
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { BLANK } from '../budget/format';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import {
  CHARGE_TAKES_NO_RECORD_WORDS, STOP_AHEAD_WORDS, WENT_WORD, WHY_NEEDS_VENDOR_WORDS, boxTextOf, cellOpens, cellWordsOf, headWordOf, rowDraftOf,
  type LedgerSheetRow,
} from '../operations/ledger';
import { SKIPPED_WORD, SKIP_REASON_WORDS } from '../operations/stopRecord';
import { PLAN_WHY_MAX } from '../operations/planVendor';
import { TOOL_REGISTRY } from '../toolRegistry';
import { KIND_FACTS, buildDrill } from '../calendar/chain';
import { NO_TIME_ENTRIES, TIME_FACT_COLUMNS, mapTimeRows, timeFactsOf, timeTileId, timeTileRowOf, type TimeEntries, type TimeTileRow } from '../hub/mapTimeRows';
import {
  TIME_PICK_WORDS, TIME_ROW_GONE_WORDS, TIME_SAVED_WORDS, TIME_SAVE_WORDS, TIME_STARS, timeStarWords, // EVENTBOX-01 (2026-12-23): the box types no label or hint of its own — TIME_NOTES_LABEL, TIME_WHAT_HINT, TIME_WHAT_LABEL and TIME_WHY_HINT imported here, and no star, until then
  timeBoxOpen, timeBoxWrites, timeRestSavedWords, type TimeBox,
} from '../hub/timeBox';
import { saveTimeBox, type TimeBoxSave } from '../../components/workbench/operations/ledger/cellSaves';
import TimeRowBox, { pickAfter } from '@/components/hub/TimeRowBox';
import EventDetailPanel, { labelClass } from '@/components/hub/EventDetailPanel';
import { BOX, PUBLISH_BUTTON, SAID, STATE, againOf, type Card, type DayAnswer } from '@/components/hub/CalendarDayStory';
import { OWNER, standIn, tablesOf, type Plan } from './liveStopFixture';

const MAP = 'src/lib/hub/mapTimeRows.ts';
const RULES = 'src/lib/hub/timeBox.ts';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const BOX_FILE = 'src/components/hub/TimeRowBox.tsx';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const CARD = 'src/components/hub/CalendarDayStory.tsx';
const PAGE = 'src/app/calendar/page.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
const LAW = 'scripts/assert-tool-registry.ts';

Object.assign(globalThis, { React });
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** Each needle found after the one before it. */
function inOrder(hay: string, needles: readonly string[], what: string): void {
  let at = -1;
  for (const needle of needles) {
    const next = hay.indexOf(needle, at + 1);
    assert.ok(next > at, `${what}: ${JSON.stringify(needle)} after the step before it`);
    at = next;
  }
}

// ── THE SHEET: a few made-up days at Port Lark, read at 08:00 UTC on 2027-03-06 ──────────────────────────────────────────

const TODAY = '2027-03-06';
const NOW = new Date(`${TODAY}T08:00:00.000Z`);
const KETTLE_WHY = 'a quiet table by the window';
const PLANS: readonly Plan[] = [
  // A stop that went: its record holds its ACTUAL, STARS, note, NOTES and WHAT; its vendor row holds its WHY.
  { id: 'kettle', kind: 'Breakfast', account: '9500', day: '2027-03-04', start: '08:00', minutes: 60, dollars: 12, vendor: { name: 'Tin Kettle Cafe', why: KETTLE_WHY }, record: { outcome: 'done', cents: 1150, rating: 4, note: 'eggs on rye', notes: 'quiet corner table', what: 'wrote the harbor postcards' } },
  // A stop that was skipped, with its reason.
  { id: 'gull', kind: 'Lunch', account: '9500', day: '2027-03-04', start: '12:00', minutes: 60, dollars: 9, vendor: { name: 'Blue Gull Noodles' }, record: { outcome: 'skipped', note: 'closed for the holiday' } },
  // A past stop with no record yet — its planned items on its line, its vendor named.
  { id: 'pier', kind: 'Walk', account: '9960', day: '2027-03-05', start: '16:00', minutes: 60, dollars: 4, items: 'the north pier', vendor: { name: 'Lark Pier Walks' } },
  // A past stop with no record and no vendor.
  { id: 'market', kind: 'Market', account: '9960', day: '2027-03-05', start: '18:00', minutes: 60, dollars: 6 },
  // A stop still ahead.
  { id: 'ferry', kind: 'Ferry', account: '9600', day: '2027-03-08', start: '09:00', minutes: 90, dollars: 15, vendor: { name: 'Gull Coast Ferries' } },
  // A charge on its date — no START TIME, so no record.
  { id: 'harbor-pass', kind: 'Harbor Pass', account: '9960', day: '2027-03-05', start: null, minutes: null, dollars: 5 },
  // A record whose plan is in no book of the owner's — joined to no line, so it has no plan to change.
  { id: 'taxi', kind: 'Taxi', account: '9600', day: '2027-03-04', start: '20:00', minutes: 30, dollars: 8, entity: 'X', record: { outcome: 'done', cents: 800 } },
];
type Answer = Awaited<ReturnType<typeof taskLedgerAnswerOf>>;
async function answerOf(): Promise<Answer> {
  const db = standIn(tablesOf(PLANS));
  const span = await allSpanAsked(db, OWNER, TODAY);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, NOW);
}
const ANSWER = answerOf();
const entriesOf = (a: Answer): TimeEntries => ({ recording: a.recording, editing: a.editing });
const rowOf = (a: Answer, kind: string): LedgerSheetRow => {
  const rows = a.sheet.filter((r) => r.description === kind);
  assert.equal(rows.length, 1, `one row of ${kind}`);
  return rows[0];
};
type Found = Extract<TimeTileRow, { readonly found: true }>;
/** The row behind a kind's own tile. */
const foundOf = (a: Answer, kind: string): Found => {
  const time = timeTileRowOf(timeTileId(rowOf(a, kind)), a.sheet, entriesOf(a));
  if (time === undefined || !time.found) return assert.fail(`${kind}: found behind its own tile`);
  return time;
};
const openOf = (t: Found) => timeBoxOpen(t.row, t.recording, t.editing);

// ── THE STAND-IN FETCH ───────────────────────────────────────────────────────────────────────────────────────────────────

interface Sent { readonly url: string; readonly method: string; readonly body: Record<string, unknown> }
type Reply = { readonly status: number; readonly body: Record<string, unknown> } | 'unreached';
/** A save, each request caught by a stand-in fetch that answers each route as told (200 unless told): the save's answer, and every request in order. */
async function sentBy(run: () => Promise<TimeBoxSave>, replies: Readonly<Record<string, Reply>> = {}): Promise<{ readonly save: TimeBoxSave; readonly sent: readonly Sent[] }> {
  const sent: Sent[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent.push({ url, method: String(init?.method), body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    const reply = replies[url] ?? { status: 200, body: { ok: true } };
    if (reply === 'unreached') throw new TypeError('fetch failed');
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    return { save: await run(), sent };
  } finally {
    globalThis.fetch = realFetch;
  }
}
const STOPS = '/api/operations/stops';
const PLAN_VENDORS = '/api/operations/plan-vendors';

// ── R2 · THE ROW BEHIND A TILE ───────────────────────────────────────────────────────────────────────────────────────────

test('R2-1 timeTileRowOf: undefined for a tile that is not a Time tile; gone for a Time id the sheet lacks; else the row with both its entries — and a found row missing either entry is the answer’s error, thrown by name', async () => {
  const a = await ANSWER;
  const entries = entriesOf(a);
  for (const id of ['trip-7', 'routine:kettle:2027-03-04T08:00:00.000Z', `x-${timeTileId(a.sheet[0])}`, '']) assert.equal(timeTileRowOf(id, a.sheet, entries), undefined, `${JSON.stringify(id)} is no Time tile`);
  assert.deepEqual(timeTileRowOf(timeTileId({ key: 'line:gone-line:2027-03-04T08:00:00.000Z' }), a.sheet, entries), { found: false }, 'a Time id the sheet lacks: gone');
  assert.deepEqual(timeTileRowOf(timeTileId(a.sheet[0]), [], entries), { found: false }, 'a sheet that no longer holds it: gone, never its old row');
  assert.equal(a.sheet.length, PLANS.length);
  for (const row of a.sheet) {
    const time = timeTileRowOf(timeTileId(row), a.sheet, entries);
    assert.deepEqual(time, { found: true, row, recording: a.recording[row.key], editing: a.editing[row.key] }, row.description);
    assert.ok(time !== undefined && time.found && time.row === row, 'the sheet’s own row');
    assert.deepEqual(mapTimeRows([row])[0].id, timeTileId(row), 'the id its tile carries');
  }
  const kettle = rowOf(a, 'Breakfast');
  const noRecording = { recording: Object.fromEntries(Object.entries(a.recording).filter(([key]) => key !== kettle.key)), editing: a.editing };
  const noEditing = { recording: a.recording, editing: Object.fromEntries(Object.entries(a.editing).filter(([key]) => key !== kettle.key)) };
  assert.throws(() => timeTileRowOf(timeTileId(kettle), a.sheet, noRecording), new RegExp(`^Error: mapTimeRows: row ${kettle.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} has no recording entry`));
  assert.throws(() => timeTileRowOf(timeTileId(kettle), a.sheet, noEditing), /has no editing entry — the time sheet's answer holds one for every row of its sheet/);
  assert.throws(() => timeTileRowOf(timeTileId(kettle), a.sheet, NO_TIME_ENTRIES), /has no recording entry/, 'NO_TIME_ENTRIES holds none');
  assert.deepEqual(NO_TIME_ENTRIES, { recording: {}, editing: {} });
  // The Time tile's start is timeTileId's own — never a typed 'time:'.
  const map = code(MAP);
  assert.equal(count(map, 'time:'), 1, 'typed once, in timeTileId');
  assert.ok(map.includes("const TIME_TILE_START = timeTileId({ key: '' });") && map.includes('if (!id.startsWith(TIME_TILE_START)) return undefined;'));
  assert.equal(code(MAP).split('\n')[42].startsWith('export function timeTileOf(row: LedgerSheetRow): CalendarEvent {'), true, 'timeTileOf stays on :43 — the registry cites it');
});

test('R2-2 timeFactsOf: ENTITY, TYPE, ITEMS and VENDOR, in that order — each its column’s head word and the cell’s words as the sheet prints them, a blank as "—"; no word typed', async () => {
  const a = await ANSWER;
  assert.deepEqual([...TIME_FACT_COLUMNS], ['book', 'subAccountName', 'description', 'vendor']);
  assert.deepEqual(TIME_FACT_COLUMNS.map(headWordOf), ['Entity', 'Subcategory', 'Item / Service', 'Vendor']); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  for (const row of a.sheet) {
    assert.deepEqual(timeFactsOf(row), TIME_FACT_COLUMNS.map((column) => ({ label: headWordOf(column), value: cellWordsOf(row, column), testId: column })), row.description);
  }
  assert.deepEqual(timeFactsOf(rowOf(a, 'Breakfast')).map((f) => [f.label, f.value]), [['Entity', 'Personal'], ['Subcategory', 'Breakfast'], ['Item / Service', 'eggs on rye'], ['Vendor', 'Tin Kettle Cafe']]); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  const market = timeFactsOf(rowOf(a, 'Market'));
  assert.deepEqual(market.map((f) => f.value), ['Personal', 'Market', BLANK, BLANK], 'no items and no vendor: the sheet’s blank');
  assert.equal(BLANK, '—');
  const map = code(MAP);
  for (const word of ['Entity', 'Subcategory', 'Item / Service', 'Vendor', "'—'"]) assert.equal(map.includes(word), false, `${word} is not typed here`); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
});

// ── R3 · THE BOX'S RULES ─────────────────────────────────────────────────────────────────────────────────────────────────

test('R3-1 the words, each once: Save and Saved, the pick refusal, the rest saved and the gone line — and the labels and hints of its own typed no more; WENT and WHY are the head words', () => { // EVENTBOX-01 (2026-12-23): re-pointed — the box types no label or hint of its own; 'the labels, hints, Save and Saved, …' until then
  assert.deepEqual(
    [TIME_SAVE_WORDS, TIME_SAVED_WORDS, TIME_PICK_WORDS, timeRestSavedWords('WHY is about the place'), TIME_ROW_GONE_WORDS], // EVENTBOX-01 (2026-12-23): TIME_NOTES_LABEL, TIME_WHAT_LABEL, TIME_WHY_HINT and TIME_WHAT_HINT first until then
    ['Save', 'Saved', 'Pick went or skipped first', 'WHY is about the place — the rest was saved', "This row is not in the time sheet's answer any more — close this and open it again"], // EVENTBOX-01 (2026-12-23): the four words of its own first until then
  );
  assert.deepEqual([headWordOf('went'), headWordOf('why'), WENT_WORD, SKIPPED_WORD], ['Attendance Status', 'Purpose', 'went', 'skipped']); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  const rules = code(RULES);
  assert.ok(rules.includes('export const TIME_PICK_WORDS = `Pick ${WENT_WORD} or ${SKIPPED_WORD} first`;'), 'the pick refusal says the sheet’s own two words');
  for (const words of ['How it went', 'Why you picked it', 'What I got done', 'What you got done there']) assert.equal(count(rules, words), 0, `${words}: typed no more`); for (const words of ["'Save'", "'Saved'", 'the rest was saved', 'close this and open it again']) assert.equal(count(rules, words), 1, `${words}: typed once`); // EVENTBOX-01 (2026-12-23): the four labels and hints counted 0 — each typed once, with the rest, until then
  assert.doesNotMatch(rules, /from 'react'|\bfetch\s*\(|\/api\//, 'pure: no React, no request, no route');
});

test('R3-2 timeBoxOpen: the box as the sheet’s own cells open — a went row, a skipped row, a past row with no record (no pick), a row that takes none (its refusal cellOpens’ own), a row with no vendor (WHY’s); each typed text read through boxTextOf and DESCRIPTION, beside the box, through cellWordsOf; nothing else read', async () => { // EVENTBOX-01 (2026-12-23): re-pointed — the box types RATING and ACTUAL COST and reads DESCRIPTION; '… each text read through boxTextOf, nothing else read' until then
  const a = await ANSWER;
  const kettle = foundOf(a, 'Breakfast');
  assert.deepEqual(openOf(kettle), { box: { went: WENT_WORD, why: KETTLE_WHY, notes: 'quiet corner table', stars: '4', actual: '11.50' }, what: 'wrote the harbor postcards', recordRefusal: null, whyRefusal: null }); // EVENTBOX-01 (2026-12-23): box { went, why, notes: 'quiet corner table', what: 'wrote the harbor postcards' } until then
  assert.deepEqual(openOf(foundOf(a, 'Lunch')), { box: { went: SKIPPED_WORD, why: '', notes: '', stars: '', actual: '' }, what: BLANK, recordRefusal: null, whyRefusal: null }); // EVENTBOX-01 (2026-12-23): box { went, why: '', notes: '', what: '' } until then
  assert.deepEqual(openOf(foundOf(a, 'Walk')), { box: { went: null, why: '', notes: '', stars: '', actual: '' }, what: BLANK, recordRefusal: null, whyRefusal: null }, 'no record held: no pick'); // EVENTBOX-01 (2026-12-23): box { went: null, why: '', notes: '', what: '' } until then
  const pass = foundOf(a, 'Harbor Pass');
  assert.equal(openOf(pass).recordRefusal, CHARGE_TAKES_NO_RECORD_WORDS);
  assert.equal(openOf(pass).recordRefusal, cellOpens('went', pass.row, pass.recording, pass.editing).refusal, 'cellOpens’ own (ledger.ts :2950)');
  for (const column of ['notes', 'what'] as const) assert.equal(cellOpens(column, pass.row, pass.recording, pass.editing).refusal, CHARGE_TAKES_NO_RECORD_WORDS, `${column}: the record’s one refusal`);
  assert.equal(openOf(foundOf(a, 'Market')).whyRefusal, WHY_NEEDS_VENDOR_WORDS);
  assert.equal(WHY_NEEDS_VENDOR_WORDS, 'Purpose is about the place — give the row a Vendor first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
  const taxiEditing = a.editing[rowOf(a, 'Taxi').key];
  if (taxiEditing.plan) return assert.fail('the fixture’s row with no plan');
  assert.equal(openOf(foundOf(a, 'Taxi')).whyRefusal, taxiEditing.words, 'a row with no plan: its entry’s own words');
  for (const row of a.sheet) {
    const t = foundOf(a, row.description);
    const opened = openOf(t);
    assert.deepEqual([opened.box.went ?? '', opened.box.why, opened.box.notes, opened.box.stars, opened.box.actual, opened.what], [...(['went', 'why', 'notes', 'stars', 'actual'] as const).map((c) => boxTextOf(t.row, c, t.editing)), cellWordsOf(t.row, 'what')], `${row.description}: boxTextOf’s, and DESCRIPTION cellWordsOf’s`); // EVENTBOX-01 (2026-12-23): went, why, notes and what, each boxTextOf’s, until then
    assert.deepEqual([opened.recordRefusal, opened.whyRefusal], [cellOpens('went', t.row, t.recording, t.editing).refusal, cellOpens('why', t.row, t.recording, t.editing).refusal]);
  }
  const rules = code(RULES);
  const body = rules.slice(rules.indexOf('export function timeBoxOpen('), rules.indexOf('const readText ='));
  assert.equal(body.replace(/\s+/g, ' ').trim(), "export function timeBoxOpen(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing): TimeBoxOpened { return { box: { went: pickOf(boxTextOf(row, 'went', editing)), why: boxTextOf(row, 'why', editing), notes: boxTextOf(row, 'notes', editing), stars: boxTextOf(row, 'stars', editing), actual: boxTextOf(row, 'actual', editing) }, what: cellWordsOf(row, 'what'), recordRefusal: cellOpens('went', row, recording, editing).refusal, whyRefusal: cellOpens('why', row, recording, editing).refusal, }; }", 'nothing else is read'); // EVENTBOX-01 (2026-12-23): '… notes: boxTextOf(row, \'notes\', editing), what: boxTextOf(row, \'what\', editing) }, recordRefusal: …' until then
});

test('R3-3 timeBoxWrites: nothing changed; only spaces changed (nothing); notes typed with no pick (refused); a pick — rowDraftOf with the four boxes in it, its WHAT, minutes and note as held; WHY alone; a refused part never counts', async () => { // EVENTBOX-01 (2026-12-23): re-pointed — RATING and ACTUAL COST typed, DESCRIPTION held; '… rowDraftOf with the three boxes in it, its ACTUAL, STARS, minutes and note as held …' until then
  const a = await ANSWER;
  const kettle = foundOf(a, 'Breakfast');
  const k = openOf(kettle);
  const writes = (t: Found, typed: TimeBox) => { const o = openOf(t); return timeBoxWrites(t.row, t.recording, o.box, typed, o); };
  assert.deepEqual(writes(kettle, k.box), { ok: true, record: null, why: null }, 'nothing changed');
  assert.deepEqual(writes(kettle, { ...k.box, notes: '  quiet   corner\ttable ', stars: ' 4 ', actual: ' 11.50', why: `${KETTLE_WHY}  ` }), { ok: true, record: null, why: null }, 'only spaces changed: read as NOTES is, nothing'); // EVENTBOX-01 (2026-12-23): what: ' wrote the  harbor postcards' where stars and actual stand, until then
  const pier = foundOf(a, 'Walk');
  assert.deepEqual(writes(pier, { ...openOf(pier).box, notes: 'sunset light on the boards' }), { ok: false, words: TIME_PICK_WORDS }, 'notes with no pick');
  assert.deepEqual(writes(pier, { ...openOf(pier).box, stars: '5' }), { ok: false, words: TIME_PICK_WORDS }, 'a rating with no pick'); assert.deepEqual(writes(pier, { ...openOf(pier).box, actual: '3.75' }), { ok: false, words: TIME_PICK_WORDS }, 'an actual cost with no pick'); // EVENTBOX-01 (2026-12-23): what: 'counted the boats', 'what with no pick', until then
  const picked = writes(kettle, { ...k.box, went: SKIPPED_WORD, notes: 'too busy to sit', stars: '2', actual: '9.25' }); // EVENTBOX-01 (2026-12-23): what: 'left a note' where stars and actual stand, until then
  assert.deepEqual(picked, { ok: true, record: { went: SKIPPED_WORD, actual: '9.25', stars: '2', minutes: '', note: 'eggs on rye', notes: 'too busy to sit', what: 'wrote the harbor postcards' }, why: null }); // EVENTBOX-01 (2026-12-23): actual: '11.50', stars: '4' held and what: 'left a note' typed, until then
  const held = kettle.recording.takes ? kettle.recording.held : null;
  assert.deepEqual(picked.ok ? picked.record : null, { ...rowDraftOf(kettle.row, held), went: SKIPPED_WORD, notes: 'too busy to sit', stars: '2', actual: '9.25' }, 'rowDraftOf, the four boxes in it — its what the held one'); // EVENTBOX-01 (2026-12-23): what: 'left a note', 'rowDraftOf, the three boxes in it', until then
  assert.deepEqual(writes(pier, { ...openOf(pier).box, went: WENT_WORD }), { ok: true, record: { went: WENT_WORD, actual: '', stars: '', minutes: '', note: 'the north pier', notes: '', what: '' }, why: null }, 'no record held: the blank draft, its note the planned items');
  assert.deepEqual(writes(kettle, { ...k.box, why: 'the stove and the window seat' }), { ok: true, record: null, why: 'the stove and the window seat' }, 'WHY alone');
  assert.deepEqual(writes(kettle, { ...k.box, why: '' }), { ok: true, record: null, why: '' }, 'WHY emptied: sent, to clear it');
  const pass = foundOf(a, 'Harbor Pass');
  assert.deepEqual(writes(pass, { went: WENT_WORD, why: 'a reason', notes: 'notes', stars: '3', actual: '2.00' }), { ok: true, record: null, why: null }, 'a refused part never counts — the record’s, nor WHY’s'); // EVENTBOX-01 (2026-12-23): what: 'what' where stars and actual stand, until then
  const lied = openOf(pass);
  assert.throws(() => timeBoxWrites(pass.row, pass.recording, lied.box, { ...lied.box, went: WENT_WORD }, { recordRefusal: null, whyRefusal: null }), /^Error: timeBox: the record of .* changed, and the row takes no record — its refusal was not the sheet's$/, 'a refusal handed in that is not the sheet’s: thrown by name');
});

// ── R4 · THE WRITE ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('R4-1 saveTimeBox reads both rules before anything is sent: went on a stop still ahead, skipped with no reason, a 281-character WHY beside a good record — each said in its own words, nothing sent', async () => {
  const a = await ANSWER;
  const ferry = foundOf(a, 'Ferry');
  const f = openOf(ferry);
  for (const [went, words] of [[WENT_WORD, STOP_AHEAD_WORDS], [SKIPPED_WORD, SKIP_REASON_WORDS]] as const) {
    const writes = timeBoxWrites(ferry.row, ferry.recording, f.box, { ...f.box, went }, f);
    if (!writes.ok || writes.record === null) return assert.fail('a pick writes the record');
    const { save, sent } = await sentBy(() => saveTimeBox(ferry.row, ferry.recording, ferry.editing, writes, NOW));
    assert.deepEqual([save, sent.length], [{ ok: false, words, restSaved: false }, 0], went); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  }
  assert.equal(SKIP_REASON_WORDS, 'a skipped stop needs its reason (note)');
  const pier = foundOf(a, 'Walk');
  const p = openOf(pier);
  const long = 'w'.repeat(PLAN_WHY_MAX + 1);
  const writes = timeBoxWrites(pier.row, pier.recording, p.box, { ...p.box, went: WENT_WORD, why: long }, p);
  if (!writes.ok) return assert.fail('a pick and a WHY');
  const { save, sent } = await sentBy(() => saveTimeBox(pier.row, pier.recording, pier.editing, writes, NOW));
  assert.deepEqual(save, { ok: false, words: `a why is at most ${PLAN_WHY_MAX} characters — this is ${PLAN_WHY_MAX + 1}`, restSaved: false }, 'the plan-vendors rule’s own words (planVendor.ts readPlanWhy)'); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  assert.equal(sent.length, 0, 'the record is not sent when WHY’s rule refuses');
});

test('R4-2 both good: POST /api/operations/stops, then POST /api/operations/plan-vendors — the stops body the record written whole (the typed notes, STARS and ACTUAL; the held WHAT, note and done time), the plan-vendors body WHY at the row’s vendor grain', async () => { // EVENTBOX-01 (2026-12-23): re-pointed — '… (the typed notes and what; the held ACTUAL, STARS, note and done time) …' until then
  const a = await ANSWER;
  const kettle = foundOf(a, 'Breakfast');
  const k = openOf(kettle);
  const writes = timeBoxWrites(kettle.row, kettle.recording, k.box, { ...k.box, notes: 'a corner by the stove', stars: '5', actual: '12.40', why: 'the stove and the window seat' }, k); // EVENTBOX-01 (2026-12-23): what: 'mailed the postcards' where stars and actual stand, until then
  if (!writes.ok) return assert.fail('both change');
  const { save, sent } = await sentBy(() => saveTimeBox(kettle.row, kettle.recording, kettle.editing, writes, NOW));
  assert.deepEqual(save, { ok: true });
  assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), [`POST ${STOPS}`, `POST ${PLAN_VENDORS}`], 'the record, then WHY');
  assert.deepEqual(sent[0].body, { kind: 'routine_line', id: 'kettle-line', instant: '2027-03-04T08:00:00.000Z', outcome: 'done', done_at: '2027-03-04T09:00:00.000Z', actual_cents: 1240, rating: 5, note: 'eggs on rye', notes: 'a corner by the stove', what: 'wrote the harbor postcards', actual_minutes: null }); // EVENTBOX-01 (2026-12-23): actual_cents: 1150, rating: 4 held and what: 'mailed the postcards' typed, until then
  assert.deepEqual(sent[1].body, { kind: 'routine_line', id: 'kettle-line', instant: null, vendorId: 'v-tin-kettle-cafe', why: 'the stove and the window seat' });
  const why = timeBoxWrites(kettle.row, kettle.recording, k.box, { ...k.box, why: 'the window seat' }, k);
  if (!why.ok) return assert.fail('WHY alone');
  const alone = await sentBy(() => saveTimeBox(kettle.row, kettle.recording, kettle.editing, why, NOW));
  assert.deepEqual([alone.save, alone.sent.map((s) => s.url)], [{ ok: true }, [PLAN_VENDORS]], 'WHY alone: one write');
  const pier = foundOf(a, 'Walk');
  const p = openOf(pier);
  const first = timeBoxWrites(pier.row, pier.recording, p.box, { ...p.box, went: WENT_WORD, stars: '3', actual: '4.25' }, p); // EVENTBOX-01 (2026-12-23): what: 'counted the boats' where stars and actual stand, until then
  if (!first.ok) return assert.fail('a first record');
  const record = await sentBy(() => saveTimeBox(pier.row, pier.recording, pier.editing, first, NOW));
  assert.deepEqual([record.save, record.sent.map((s) => s.url)], [{ ok: true }, [STOPS]], 'the record alone: one write');
  assert.deepEqual(record.sent[0].body, { kind: 'routine_line', id: 'pier-line', instant: '2027-03-05T16:00:00.000Z', outcome: 'done', done_at: '2027-03-05T16:00:00.000Z', actual_cents: 425, rating: 3, note: 'the north pier', notes: null, what: null, actual_minutes: null }, 'a first went: done at the stop’s own instant, its note the planned items, no what held'); // EVENTBOX-01 (2026-12-23): actual_cents: null, rating: null and what: 'counted the boats', '… its note the planned items', until then
});

test('R4-3 a route’s refusal, or a request that never reached it, stops there in its words: plan-vendors refused after a good record (restSaved), stops refused or unreached (nothing more sent)', async () => { // EVENTRSVP-01 (2026-12-24): (restSaved) in the title — (recordSaved) until then
  const a = await ANSWER;
  const kettle = foundOf(a, 'Breakfast');
  const k = openOf(kettle);
  const writes = timeBoxWrites(kettle.row, kettle.recording, k.box, { ...k.box, notes: 'a corner by the stove', why: 'the stove' }, k);
  if (!writes.ok) return assert.fail('both change');
  const save = () => saveTimeBox(kettle.row, kettle.recording, kettle.editing, writes, NOW);
  const whyRefused = await sentBy(save, { [PLAN_VENDORS]: { status: 409, body: { message: 'that vendor row moved — read the sheet again' } } });
  assert.deepEqual([whyRefused.save, whyRefused.sent.map((s) => s.url)], [{ ok: false, words: 'that vendor row moved — read the sheet again', restSaved: true }, [STOPS, PLAN_VENDORS]]); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  const whyUnreached = await sentBy(save, { [PLAN_VENDORS]: 'unreached' });
  assert.deepEqual(whyUnreached.save, { ok: false, words: 'the request did not reach the server: fetch failed', restSaved: true }); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  const stopsRefused = await sentBy(save, { [STOPS]: { status: 409, body: { message: 'a record at 2027-03-04T08:00:00.000Z was written moments ago — read the day again' } } });
  assert.deepEqual([stopsRefused.save, stopsRefused.sent.map((s) => s.url)], [{ ok: false, words: 'a record at 2027-03-04T08:00:00.000Z was written moments ago — read the day again', restSaved: false }, [STOPS]], 'nothing more sent'); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  const stopsUnreached = await sentBy(save, { [STOPS]: 'unreached' });
  assert.deepEqual([stopsUnreached.save, stopsUnreached.sent.length], [{ ok: false, words: 'fetch failed', restSaved: false }, 1]); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  const why = timeBoxWrites(kettle.row, kettle.recording, k.box, { ...k.box, why: 'the stove' }, k);
  if (!why.ok) return assert.fail('WHY alone');
  const aloneRefused = await sentBy(() => saveTimeBox(kettle.row, kettle.recording, kettle.editing, why, NOW), { [PLAN_VENDORS]: { status: 400, body: { message: 'why must be text, or null for none' } } });
  assert.deepEqual(aloneRefused.save, { ok: false, words: 'why must be text, or null for none', restSaved: false }, 'no record was handed: none saved'); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
});

test('R4-4 a record handed for a row that takes none, or WHY for a row with no plan, is the caller’s error, thrown by name — nothing sent', async () => {
  const a = await ANSWER;
  const pass = foundOf(a, 'Harbor Pass');
  const noRecord = await sentBy(async () => {
    await assert.rejects(saveTimeBox(pass.row, pass.recording, pass.editing, { record: rowDraftOf(pass.row, null), why: null }, NOW), new RegExp(`^Error: cellSaves: a record is handed for ${pass.row.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}, and the row takes no record$`));
    return { ok: true };
  });
  assert.equal(noRecord.sent.length, 0);
  const taxi = foundOf(a, 'Taxi');
  assert.equal(taxi.editing.plan, false, 'the fixture’s row with no plan');
  const noPlan = await sentBy(async () => {
    await assert.rejects(saveTimeBox(taxi.row, taxi.recording, taxi.editing, { record: null, why: 'a reason' }, NOW), /^Error: cellSaves: Purpose is handed for .*, and the row has no plan to change$/); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    return { ok: true };
  });
  assert.equal(noPlan.sent.length, 0);
});

test('R4-5 the leaf: saveTimeBox reads both rules, then writes the record, then WHY — through setStopRecord and writePlan, naming no route; every other line of cellSaves.ts is main’s', () => {
  const saves = code(SAVES);
  assert.doesNotMatch(saves, /\bfetch\s*\(|\/api\//, 'the leaf names no route and sends no request of its own');
  const body = saves.slice(saves.indexOf('export async function saveTimeBox('));
  inOrder(body, [
    'const record = writes.record === null ? null : timeRecordRead(row, recording, writes.record, now);',
    'const why = writes.why === null ? null : timeWhyRead(row, editing, writes.why);',
    'if (record !== null && !record.ok) return { ok: false, words: record.words, restSaved: false };', // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
    'if (why !== null && !why.ok) return { ok: false, words: why.words, restSaved: false };', // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
    'const answer = await setStopRecord(record.body);',
    'if (!answer.ok) return { ok: false, words: answer.message, restSaved: false };', // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
    'const saved = await writePlan(why.write);',
    'if (!saved.ok) return { ok: false, words: saved.words, restSaved: record !== null };', // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
    'return { ok: true };',
  ], 'saveTimeBox');
  assert.ok(saves.includes('const read = recordInput(draft, row.address, recording, now);') && saves.includes("return planCellWrite(row, editing, 'why', typed);"), 'the record form’s rule and the plan’s');
  const lines = whole(SAVES).split('\n');
  assert.equal(sha256([...lines.slice(39, 188), ...lines.slice(189, 204)].join('\n')), '8cf30276f325366812c944050ec025ba88aac6f9ec8f0d2886527e1badd52f65', 'lines 40–204 but :189 — saveRecordCell, saveCell and every other export — are main’s, byte for byte'); assert.equal(lines[188], '  if (isHostColumn(column)) return saveHostCell(row, editing, text, now); // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE — one box, the row\'s hosted event saved whole'); // HOST-03 (2026-12-18): saveCell gained ONE line, :189 — the four cells go to saveHostCell — and every other line of 40–204 is main's 40–203 (the same hash): `lines.slice(39, 203)`, 'lines 40–203 … byte for byte', until then
  assert.equal(lines[33], '  type LedgerEditing, type LedgerEditingPlan, type LedgerRecording, type LedgerRecordingTaken, type LedgerSheetRow, type PlanCellRead, type PlanCellWrite, type RecordDraft, type RowDelete, type TypedColumn,');
  assert.equal(lines[37], "import { clearStopRecord, setStopRecord, type StopBody } from '../stops/stopWrites';", 'two types more, on the lines they joined');
});

// ── R5 · THE BOX ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const PICKED = 'rounded-full bg-brand-purple px-3 py-1 text-xs font-semibold text-white capitalize disabled:opacity-50';
const NOT_PICKED = 'rounded-full border border-border px-3 py-1 text-xs text-text-muted capitalize hover:bg-bg-row disabled:opacity-50';
const PART = 'space-y-1 border-b border-border py-2';
const draw = (time: TimeTileRow): string => renderToStaticMarkup(React.createElement(TimeRowBox, { time, onSaved: () => undefined }));

test('R5-1 the box drawn: the panel’s card; WENT with its two buttons, the pick pressed; WHY with no hint, then REFLECTION, RATING’s five stars gold up to the rating, DESCRIPTION read and ACTUAL COST’s box, each under its column’s head word; Save — disabled with nothing changed; each part split as the panel’s Row splits', async () => { // EVENTBOX-01 (2026-12-23): re-pointed — '… WHY, HOW IT WENT and WHAT I GOT DONE with their hints …' until then
  const a = await ANSWER;
  const html = draw(foundOf(a, 'Breakfast'));
  assert.ok(html.startsWith('<div class="mt-4 rounded-lg border border-border p-3" data-time-box="true">'), 'the card, in the panel’s own look');
  inOrder(html, [
    `<div class="${PART}"><div class="flex items-start justify-between gap-3"><span class="${labelClass}">Attendance Status</span><span class="flex gap-2">`, // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
    `<button type="button" data-time-pick="went" aria-pressed="true" class="${PICKED}">went</button>`,
    `<button type="button" data-time-pick="skipped" aria-pressed="false" class="${NOT_PICKED}">skipped</button>`,
    `<div class="${PART}"><p class="${labelClass}">Purpose</p>`, // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
    `<textarea data-time-why="true" rows="2" aria-label="Purpose" class="${BOX}">${KETTLE_WHY}</textarea>`, // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then // EVENTBOX-01 (2026-12-23): placeholder="${TIME_WHY_HINT}" before class until then
    `<div class="${PART}"><p class="${labelClass}">Reflection</p>`, // EVENTBOX-01 (2026-12-23): the box's own label, ${TIME_NOTES_LABEL}, until then
    `<textarea data-time-notes="true" rows="3" aria-label="Reflection" class="${BOX}">quiet corner table</textarea>`, // EVENTBOX-01 (2026-12-23): rows="4" and aria-label="${TIME_NOTES_LABEL}" until then
    `<div class="${PART}"><div class="flex items-center justify-between gap-3"><span class="${labelClass}">Rating</span><span role="group" aria-label="Rating" data-time-stars="4" class="flex gap-0.5">`, ...TIME_STARS.map((star) => `<button type="button" data-time-star="${star}" aria-label="${esc(timeStarWords(star))}" title="${esc(timeStarWords(star))}" aria-pressed="${star === 4}" class="${star <= 4 ? 'text-lg leading-none text-brand-gold disabled:opacity-50' : 'text-lg leading-none text-border hover:text-brand-gold disabled:opacity-50'}">★</button>`), // EVENTBOX-01 (2026-12-23): the part of what, under ${TIME_WHAT_LABEL}, here until then — no star
    `<div class="border-b border-border py-2"><p class="${labelClass}">Description</p><p class="mt-1 text-sm text-text-primary" data-time-what="true">wrote the harbor postcards</p></div>`, `<div class="border-b border-border py-2"><div class="grid grid-cols-2 gap-3"><div class="space-y-1"><p class="${labelClass}">Actual Cost</p><span class="relative block"><span aria-hidden="true" class="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-text-muted">$</span><input type="text" inputMode="decimal" data-time-actual="true" aria-label="Actual Cost" class="${BOX} pl-5" value="11.50"/></span></div></div></div>`, // EVENTBOX-01 (2026-12-23): <textarea data-time-what="true" rows="3" aria-label="${TIME_WHAT_LABEL}" placeholder="${TIME_WHAT_HINT}" …> until then — no ACTUAL COST
    `<div class="space-y-1 pt-2"><button type="button" data-time-save="true" class="${PUBLISH_BUTTON}" disabled="">${TIME_SAVE_WORDS}</button></div>`,
  ], 'the box');
  assert.deepEqual([count(html, `<div class="${PART}">`), count(html, '<div class="border-b border-border py-2">')], [4, 2], 'six parts — four with the gap, DESCRIPTION and ACTUAL COST with none of their own'); // EVENTBOX-01 (2026-12-23): count(html, `<div class="${PART}">`) 4, 'four parts', until then
  assert.equal(count(html, 'disabled=""'), 4, 'Save and the hosted event’s three shut fields are disabled — nothing changed, nothing refused, nothing hosted'); // EVENTRSVP-01 (2026-12-24): 4 — Save and the three fields its pick shuts; 1, 'Save alone is disabled — nothing changed, nothing refused', until then
  assert.doesNotMatch(html, /data-time-refusal|data-time-said|data-time-gone/);
  const lunch = draw(foundOf(a, 'Lunch'));
  assert.ok(lunch.includes(`data-time-pick="skipped" aria-pressed="true" class="${PICKED}">skipped</button>`) && lunch.includes(`data-time-pick="went" aria-pressed="false" class="${NOT_PICKED}">went</button>`));
  const walk = draw(foundOf(a, 'Walk'));
  assert.deepEqual([count(walk, 'data-time-pick='), count(walk, 'aria-pressed="false"')], [2, 7], 'no record held: no pick and no star — the two picks and the five stars unpressed'); // EVENTBOX-01 (2026-12-23): count(walk, 'aria-pressed="false"') 2, 'no record held: no pick', until then
  assert.equal(count(walk, `class="${PICKED}"`), 0);
});

test('R5-2 a refused part shows what it holds, its controls disabled, its refusal under it in STATE; the gone row draws one line and nothing else', async () => {
  const a = await ANSWER;
  const pass = draw(foundOf(a, 'Harbor Pass'));
  inOrder(pass, [
    `<button type="button" data-time-pick="went" aria-pressed="false" class="${NOT_PICKED}" disabled="">went</button>`,
    `<button type="button" data-time-pick="skipped" aria-pressed="false" class="${NOT_PICKED}" disabled="">skipped</button>`,
    `<p class="${STATE}" data-time-refusal="record">${esc(CHARGE_TAKES_NO_RECORD_WORDS)}</p>`,
    `<textarea data-time-why="true" rows="2" aria-label="Purpose" class="${BOX}" disabled=""></textarea>`, // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then // EVENTBOX-01 (2026-12-23): placeholder="${TIME_WHY_HINT}" before class until then
    `<p class="${STATE}" data-time-refusal="why">${esc(WHY_NEEDS_VENDOR_WORDS)}</p>`,
    `<textarea data-time-notes="true" rows="3" aria-label="Reflection" class="${BOX}" disabled=""></textarea>`, // EVENTBOX-01 (2026-12-23): rows="4" and aria-label="${TIME_NOTES_LABEL}" until then
    ...TIME_STARS.map((star) => `<button type="button" data-time-star="${star}" aria-label="${esc(timeStarWords(star))}" title="${esc(timeStarWords(star))}" aria-pressed="false" class="text-lg leading-none text-border hover:text-brand-gold disabled:opacity-50" disabled="">★</button>`), `<p class="mt-1 text-sm text-text-primary" data-time-what="true">${BLANK}</p>`, `<input type="text" inputMode="decimal" data-time-actual="true" aria-label="Actual Cost" class="${BOX} pl-5" disabled="" value=""/>`, // EVENTBOX-01 (2026-12-23): <textarea data-time-what="true" rows="3" aria-label="${TIME_WHAT_LABEL}" placeholder="${TIME_WHAT_HINT}" … disabled=""> until then — no star, no ACTUAL COST
  ], 'a charge with no vendor');
  const market = draw(foundOf(a, 'Market'));
  assert.ok(market.includes(`<p class="${STATE}" data-time-refusal="why">${esc(WHY_NEEDS_VENDOR_WORDS)}</p>`) && !market.includes('data-time-refusal="record"'));
  assert.ok(!market.includes('data-time-pick="went" aria-pressed="false" class="' + NOT_PICKED + '" disabled'), 'the record’s part stays open');
  const taxi = draw(foundOf(a, 'Taxi'));
  assert.ok(taxi.includes('data-time-refusal="why"') && taxi.includes(`data-time-pick="went" aria-pressed="true" class="${PICKED}">went</button>`), 'a row with no plan: its WHY refused, its record open');
  assert.equal(draw({ found: false }), `<p class="mt-4 ${SAID}" role="alert" data-time-gone="true">${esc(TIME_ROW_GONE_WORDS)}</p>`, 'gone: one line, and nothing else');
});

test('R5-3 the pick: the other button picks; the picked one unpicks with no record held, and stays with one held; Save’s press is timeBoxWrites’ refusal, else saveTimeBox with the clock read then — Saved, or the refusal (the rest saved when the record was), onSaved whenever anything was written; any edit clears the line', () => {
  assert.equal(pickAfter(null, WENT_WORD, false), WENT_WORD);
  assert.equal(pickAfter(WENT_WORD, SKIPPED_WORD, false), SKIPPED_WORD);
  assert.equal(pickAfter(WENT_WORD, WENT_WORD, false), null, 'no record held: pressed again, it unpicks');
  assert.equal(pickAfter(SKIPPED_WORD, SKIPPED_WORD, true), SKIPPED_WORD, 'one held: one is always picked');
  assert.equal(pickAfter(WENT_WORD, SKIPPED_WORD, true), SKIPPED_WORD);
  const box = code(BOX_FILE);
  assert.ok(box.includes('const held = recording.takes && recording.held !== null;'));
  assert.ok(box.includes('onClick={() => { const went = pickAfter(typed.went, word, held); if (went !== typed.went) edit({ ...typed, went }); }}'));
  assert.ok(box.includes('const unchanged = writes.ok && writes.record === null && writes.why === null && hostWrite === null;') && box.includes('disabled={busy || unchanged}'), 'Save: disabled while a request is out, or with nothing changed'); // EVENTRSVP-01 (2026-12-24): and nothing of the hosted event to write — `writes.why === null;` closed it until then
  inOrder(box, ['const save = (): void => {', 'if (!writes.ok) {', "setLine({ kind: 'said', words: writes.words });", 'return;', 'setBusy(true);', 'setLine(null);',
    'void saveTimeBox(row, recording, editing, writes, new Date(), hostWrite).then((saved) => {', 'setBusy(false);', // EVENTRSVP-01 (2026-12-24): the hosted event handed sixth — `new Date())` closed the call until then
    "setLine(saved.ok ? { kind: 'saved' } : { kind: 'said', words: saved.restSaved ? timeRestSavedWords(saved.words) : saved.words });", // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
    'if (saved.ok || saved.restSaved) onSaved();'], 'Save'); // EVENTRSVP-01 (2026-12-24): restSaved, whether anything was written before the refusal — recordSaved until then
  inOrder(box, ['const edit = (next: TimeBox): void => {', 'setTyped(next);', 'setLine(null);'], 'any edit clears the line');
  assert.equal(count(box, 'edit({ ...typed, '), 5, 'the pick, the two texts, the star and the actual cost are edits'); assert.ok(box.includes('onClick={() => edit({ ...typed, stars: starsAfter(typed.stars, star) })}'), 'a star pressed: the rating starsAfter says'); // EVENTBOX-01 (2026-12-23): 4, 'the pick and the three texts are edits', until then — no star
  assert.ok(box.includes(`? <p className={STATE} data-time-said>{TIME_SAVED_WORDS}</p>`) && box.includes(': <p className={SAID} role="alert" data-time-said>{line.words}</p>'), 'Saved in STATE; a refusal in SAID');
  assert.ok(box.includes('const [typed, setTyped] = useState<TimeBox>(opened.box);') && box.includes('const opened = timeBoxOpen(row, recording, editing);'), 'it opens on timeBoxOpen');
});

test('R5-4 the box sends no request of its own and stores nothing: no fetch, no route, no storage; it takes one thing from the workbench — saveTimeBox — and wears the panel’s and the day card’s looks', () => {
  const box = code(BOX_FILE);
  assert.doesNotMatch(box, /\bfetch\s*\(|\/api\//);
  assert.doesNotMatch(box, /localStorage|sessionStorage|document\.cookie|indexedDB/);
  assert.equal(count(box, 'saveTimeBox('), 1);
  assert.deepEqual([...box.matchAll(/from '([^']+)'/g)].map((m) => m[1]).filter((spec) => /workbench|stopWrites|ledgerWrites/.test(spec)), ['@/components/workbench/operations/ledger/cellSaves']);
  assert.ok(box.includes("import { saveTimeBox } from '@/components/workbench/operations/ledger/cellSaves';"));
  assert.ok(box.includes("import { labelClass } from '@/components/hub/EventDetailPanel';") && box.includes("import { BOX, PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';"));
  assert.ok(box.includes(`const PICKED = '${PICKED}';`) && box.includes(`const NOT_PICKED = '${NOT_PICKED}';`) && box.includes("const CARD = 'mt-4 rounded-lg border border-border p-3';") && box.includes("const PART = 'border-b border-border py-2';"));
  assert.ok(code(BOX_FILE).startsWith("'use client';"));
  for (const hook of ['data-time-box', 'data-time-pick={word}', 'aria-pressed={typed.went === word}', 'data-time-why', 'data-time-notes', 'data-time-what', 'data-time-save', 'data-time-said', 'data-time-refusal="record"', 'data-time-refusal="why"', 'data-time-gone']) assert.ok(box.includes(hook), hook);
  assert.deepEqual([BOX, STATE, PUBLISH_BUTTON, SAID], [
    'w-full rounded border border-border bg-white px-2 py-1.5 text-sm text-text-primary outline-none focus:border-brand-purple',
    'font-mono text-xs text-text-faint',
    'rounded bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50',
    'text-xs text-status-danger',
  ], 'the day card’s, exported, values unchanged');
});

// ── R6 · THE PANEL ───────────────────────────────────────────────────────────────────────────────────────────────────────

const ROW_CLASS = 'flex items-start justify-between gap-3 border-b border-border py-2 last:border-0';
const factRow = (label: string, value: string, testId: string): string => (value === BLANK
  ? `<div class="${ROW_CLASS}"><span class="${labelClass}">${label}</span><span data-drill-field="${testId}" class="text-right text-sm  text-text-faint"><span data-drill-blank="true">—</span></span></div>`
  : `<div class="${ROW_CLASS}"><span class="${labelClass}">${label}</span><span data-drill-field="${testId}" class="text-right text-sm  text-text-primary">${esc(value)}</span></div>`);
/** A Time tile's panel input, as HubCalendar builds it from the tile. */
const drillOfRow = (row: LedgerSheetRow) => {
  const [tile] = mapTimeRows([row]);
  return buildDrill({
    id: tile.id, source: tile.source, title: tile.title, startDate: tile.startDate, endDate: tile.endDate, startTime: tile.startTime, endTime: tile.endTime,
    location: tile.location, coaCode: tile.coaCode, budgetAmount: tile.budgetAmount ?? null, account: tile.account, accountState: tile.accountState,
  });
};
const panel = (row: LedgerSheetRow, more: Partial<{ moreFacts: ReturnType<typeof timeFactsOf>; box: React.ReactNode }>): string =>
  renderToStaticMarkup(React.createElement(EventDetailPanel, { row: drillOfRow(row), onClose: () => undefined, linkable: false, ...more }));

test('R6-1 the panel: moreFacts right after ACCOUNT inside the first card, the box right after that card, before anything else; no census line with a box — the census line without one, as before', async () => {
  const a = await ANSWER;
  const kettle = foundOf(a, 'Breakfast');
  const facts = timeFactsOf(kettle.row);
  const html = panel(kettle.row, { moreFacts: facts, box: React.createElement(TimeRowBox, { time: kettle, onSaved: () => undefined }) });
  const account = html.indexOf('data-drill-field="account"');
  assert.ok(account > -1);
  const factsHtml = facts.map((f) => factRow(f.label, f.value, f.testId)).join('');
  const at = html.indexOf(factsHtml);
  assert.ok(at > account, 'the four facts, in order, right after ACCOUNT');
  assert.ok(html.slice(account, at).endsWith('</span></div>'), 'nothing between ACCOUNT’s row and the facts');
  assert.ok(html.includes(`${factsHtml}</div><div class="mt-4 rounded-lg border border-border p-3" data-time-box="true">`), 'the first card closes on the facts, and the box follows it');
  assert.ok(html.indexOf('<div class="rounded-lg border border-border p-3">') < account, 'inside the first card');
  assert.equal(html.includes('data-drill-census'), false, 'no census line with a box');
  assert.ok(html.indexOf('data-time-box') < html.indexOf('data-drill-field="planned"'), 'the box before the figures');
  const bare = panel(kettle.row, {});
  assert.ok(bare.includes(`<p class="mt-4 text-xs text-text-faint" data-drill-census="true">${esc(drillOfRow(kettle.row).facts.note)}</p>`), 'no box: the census line, as before');
  assert.equal(bare.includes('data-drill-field="book"'), false, 'no facts more without moreFacts');
  assert.equal(bare.includes('data-time-box'), false);
  const blank = panel(rowOf(a, 'Market'), { moreFacts: timeFactsOf(rowOf(a, 'Market')) });
  assert.ok(blank.includes(factRow('Vendor', BLANK, 'vendor')), 'a blank fact drawn as the panel draws a blank'); // SHEETWORDS-01 (2026-12-21): re-pointed — the column's new name; the old capitals until then
});

test('R6-2 the panel’s two props, documented with CAL-EDIT; it reaches no new route — its four requests, as before', () => {
  const p = code(PANEL);
  assert.ok(p.includes('moreFacts?: readonly { readonly label: string; readonly value: string; readonly testId: string }[];') && p.includes('box?: ReactNode;'));
  assert.ok(p.includes('export default function EventDetailPanel({ row, onClose, linkable = true, onCorrect, onRemoved, moreFacts, box, linkAt }: Props) {')); // EVENTLINK-01 (2026-12-23): the signature takes linkAt, last (eventLink01.test.ts) — '…, moreFacts, box }: Props) {' until then
  assert.ok(p.includes('{moreFacts !== undefined && moreFacts.map((fact) => (') && p.includes('<Row key={fact.testId} label={fact.label} value={fact.value} testId={fact.testId} />'));
  assert.ok(p.includes('{box === undefined && <p className="mt-4 text-xs text-text-faint" data-drill-census>{row.facts.note}</p>}'));
  assert.equal(count(p, 'data-drill-census'), 1);
  assert.equal((p.match(/\bfetch\(/g) ?? []).length, 4, 'DELETE event, GET links, POST link, DELETE link — no new route');
  const notes = comments(PANEL);
  assert.match(notes, /CAL-EDIT \(2026-12-07\): facts more, drawn as rows right after ACCOUNT/);
  assert.match(notes, /CAL-EDIT \(2026-12-07\): a box drawn right after the first card/);
});

// ── R1 · R7 · THE READ AND THE MOUNT ─────────────────────────────────────────────────────────────────────────────────────

test('R1-R7 HubCalendar: the loader reads through readLedger and keeps the same answer’s recording and editing; the panel’s mount works out the open tile’s row — moreFacts and the box for a Time tile alone, none in demo mode; onSaved reads the sheet again and tells onTimeSaved', () => {
  const hub = code(HUB);
  inOrder(hub, [
    'const loadTimeRows = async () => {',
    'const read = await readLedger(range.from, range.to);',
    'if (!read.ok) { setTimeRows([]); setTimeRowsFailed(read.words); return; }',
    'setTimeRows(read.value.sheet);',
    'setTimeEntries({ recording: read.value.recording, editing: read.value.editing });',
    'setTimeRowsFailed(null);',
    '};',
  ], 'the loader');
  assert.equal(hub.includes('readJson'), false, 'readJson no more');
  assert.ok(hub.includes("import { readLedger } from '@/components/workbench/operations/ledger/ledgerReads';"));
  assert.ok(hub.includes('const [timeEntries, setTimeEntries] = useState<TimeEntries>(NO_TIME_ENTRIES);'), 'none until read');
  assert.ok(hub.includes('const openTime = detailEvent === null || isDemo ? undefined : timeTileRowOf(detailEvent.id, timeRows, timeEntries);'));
  assert.ok(hub.includes('const timeSaved = (): void => { loadTimeRows(); onTimeSaved?.(); };'));
  const mount = hub.slice(hub.indexOf('<EventDetailPanel'), hub.indexOf('<CorrectEventForm'));
  assert.ok(mount.length > 0, 'the panel’s mount, before the correction form’s');
  assert.ok(mount.includes('moreFacts={openTime !== undefined && openTime.found ? timeFactsOf(openTime.row) : undefined}'));
  assert.ok(mount.includes('box={openTime === undefined ? undefined : <>{timeEditOf(openTime) !== null && ') && mount.includes('</button></div>}<TimeRowBox key={detailEvent.id} time={openTime} onSaved={timeSaved} /></>}'), 'the box, under the door to an edit'); // EVENTEDIT-01 (2026-12-24): the box handed under the door to an edit — the box alone, box={openTime === undefined ? undefined : <TimeRowBox … />}, until then
  assert.equal(count(hub, '<TimeRowBox'), 1);
  assert.equal(count(hub, 'onTimeSaved'), 3, 'declared, taken, called');
  assert.ok(hub.includes('fillRoom?: boolean; onPickDay?: (date: string) => void; onTimeSaved?: () => void;'), 'beside onPickDay, on its line');
  assert.ok(hub.includes('export default function HubCalendar({ demoEvents, onRequireAuth, fillRoom = false, onPickDay, onTimeSaved }: HubCalendarProps = {}) {'));
  assert.doesNotMatch(hub, /method:\s*'(POST|PATCH|PUT|DELETE)'/, 'the grid file itself sends no write');
  const notes = comments(HUB);
  assert.doesNotMatch(notes, /the read-only type-aware detail panel|open the read-only, type-aware/, 'the comments the box made false are re-stated');
  assert.match(notes, /read-only until CAL-EDIT \(2026-12-07\): a Time tile's panel writes its row's record and WHY \(TimeRowBox\)/);
});

// ── R8 · THE PAGE AND THE DAY CARD ───────────────────────────────────────────────────────────────────────────────────────

const answerFor = (day: string): DayAnswer => ({ stop: 'live-made-up-1', place: 'Port Lark, Gull Coast', days: [{ date: day, n: 1 }], weeks: [{ n: 1, first: day, last: '2027-03-10' }], draft: null, published: null, recorded: [], ask: { dates: [], weeks: [] } });
const D1 = '2027-03-04';
const D2 = '2027-03-05';

test('R8-1 MYWORDS-01 (2026-12-08): the page keeps no count — the day card left, and `reads` and onTimeSaved with it; its header says what it kept until then. Until then the page kept a count, `reads`, bumped by onTimeSaved and handed to the day card', () => {
  const page = code(PAGE);
  assert.equal(count(page, '<HubCalendar fillRoom />'), 1, 'the grid, its one display prop'); // MYWORDS-01 (2026-12-08): inOrder(page, ['const [reads, setReads] = useState(0);', 'const bumpReads = (): void => setReads((n) => n + 1);', '<HubCalendar fillRoom onPickDay={setPicked} onTimeSaved={bumpReads} />', '{picked !== null && <CalendarDayStory day={picked} reads={reads} />}'], 'the page') until then
  assert.doesNotMatch(page, /\breads\b|bumpReads|onTimeSaved|CalendarDayStory|useState/, 'no count, no callback, no day card');
  assert.match(comments(PAGE), /CAL-EDIT \(2026-12-07\): a count, `reads`, bumped whenever a\n \* Time row was written from its calendar panel \(HubCalendar's onTimeSaved\),/); // MYWORDS-01 (2026-12-08): said as what it was — /CAL-EDIT \(2026-12-07\): the page keeps a count, `reads`, in React state —\n \* bumped whenever a Time row is written from its calendar panel/ until then
  assert.doesNotMatch(page, /localStorage|sessionStorage|document\.cookie/, 'nothing stored');
});

test('R8-2 againOf: a read of the day the card draws, while it draws it, replaces only what the read draws — the boxes, the request out and the said line kept; another day, or a card not drawing the day, takes the read', () => {
  const now: Card = { day: D1, draw: { draw: 'day', answer: answerFor(D1) }, boxes: { story: 'what I typed in the paragraph', title: 'my week title' }, busy: true, said: 'the route answered 502 with no words' };
  const recorded: Card = { day: D1, draw: { draw: 'day', answer: { ...answerFor(D1), recorded: [D1], ask: { dates: [D1], weeks: [1] } } }, boxes: { story: '', title: '' }, busy: false, said: null };
  assert.deepEqual(againOf(now, recorded), { ...now, draw: recorded.draw }, 'the day read again: its answer replaced, the typed boxes, the request out and the said line kept');
  const words: Card = { day: D1, draw: { draw: 'words', words: 'the route answered 500' }, boxes: { story: '', title: '' }, busy: false, said: null };
  assert.deepEqual(againOf(now, words), { ...now, draw: words.draw }, 'what the read draws — its words — the boxes kept');
  const other: Card = { ...recorded, day: D2, draw: { draw: 'day', answer: answerFor(D2) } };
  assert.equal(againOf(now, other), other, 'another day: the read');
  assert.equal(againOf(null, recorded), recorded, 'no card yet: the read');
  const nothing: Card = { ...now, draw: { draw: 'nothing' } };
  assert.equal(againOf(nothing, recorded), recorded, 'a card not drawing the day: the read');
  assert.equal(againOf(words, recorded), recorded, 'a card drawing words: the read');
});

test('R8-3 the card takes reads (0 unless handed), its effect depends on [day, reads] and lands each read through againOf; Write wears Publish’s disabled look, and its doc says so', () => {
  const card = code(CARD);
  assert.ok(card.includes('export default function CalendarDayStory({ day, reads = 0 }: { day: string; reads?: number }) {'));
  inOrder(card, ['useEffect(() => {', 'let current = true;', 'void send(dayReadUrl(day), dayReadInit).then((reply) => {', 'if (current) setCard((now) => againOf(now, cardOf(day, reply)));', 'current = false;', '}, [day, reads]);'], 'the read');
  assert.ok(card.includes("if (now === null || now.day !== read.day || now.draw.draw !== 'day') return read;") && card.includes('return { ...now, draw: read.draw };'), 'againOf');
  assert.ok(card.includes("const WRITE_BUTTON = 'rounded border border-border px-3 py-1.5 text-xs text-text-muted hover:bg-bg-row disabled:opacity-50';"));
  assert.match(comments(CARD), /Write wears EventDetailPanel\.tsx's button classes, and Publish's disabled look \(CAL-EDIT, 2026-12-07 — none until then\)/);
  for (const name of ['BOX', 'STATE', 'PUBLISH_BUTTON', 'SAID']) assert.ok(card.includes(`export const ${name} = '`), `${name} exported`);
  assert.equal(card.includes('export const WRITE_BUTTON'), false, 'Write’s classes stay the card’s own');
});

// ── R9 · R10 · THE REGISTRY AND THE LAW ──────────────────────────────────────────────────────────────────────────────────

test('R9 the registry: Calendar stays PARTIAL with its two beats; its why, customer line and no-commit clause re-stated; its HubCalendar lines re-pointed, the words standing; the note beside ownTable names the box’s write at the line that calls saveTimeBox; chain.ts’s Time note re-stated', () => {
  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  if (cal === undefined) return assert.fail('the Calendar row');
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true });
  assert.equal(cal.why, 'the Time tab\'s rows and the Travel tab\'s bookings on one grid, with each day\'s total; a Time row\'s Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel, and Add event adds a new row to the time sheet from the grid — a receipt is not attached anywhere yet — and the other tabs link in when they are finished'); // ADDEVENT-01 (2026-12-23): the why re-stated by ruling — Add event adds a new row to the time sheet from the grid; '… from its panel — new rows are still entered on the time sheet, and a receipt is not attached anywhere yet — …' until then // EVENTBOX-01 (2026-12-23): the why re-stated by ruling — '… a Time row\'s went or skipped, why, how it went and what got done are written from its panel …' until then
  assert.equal(cal.customer, 'What you enter on the time sheet and what you book in Travel show on one grid, with what each day costs; open a Time row there to set its Attendance Status, Purpose, Reflection, Rating and Actual Cost, and press Add event to add a new row — it is saved to your time sheet — and the other tabs join it when they are finished.'); // ADDEVENT-01 (2026-12-23): the customer line re-stated by ruling — '… what you got done — new rows are still entered on the time sheet — and …' until then // EVENTBOX-01 (2026-12-23): the customer line re-stated by ruling — '… open a Time row there to mark it went or skipped and write why, how it went and what you got done, and press Add event …' until then
  assert.ok(cal.citation.endsWith(' · no commit: no POST since ONEOFF-01 on the events route — no calendar row is added; a Time row\'s record and WHY are the time sheet\'s, written from its panel through the sheet\'s own rules and writers, and a new row is the time sheet\'s too, added by Add event through the sheet\'s own leaf (each named in the note beside ownTable above) · no decide: no persisted draft')); // ADDEVENT-01 (2026-12-23): the no-commit clause re-stated by ruling — a new row is the time sheet's too, added by Add event through the sheet's own leaf; '… rules and writers (named in the note beside ownTable above)' until then
  assert.ok(cal.citation.startsWith('discover: src/components/hub/HubCalendar.tsx:201 (/api/calendar — Travel\'s bookings) · :217 (/api/operations/ledger — the time sheet\'s rows for the range; CAL-TWO, 2026-12-03) — two GETs, the only requests the grid file itself sends;'));
  assert.ok(cal.citation.includes('· record: src/components/hub/HubCalendar.tsx:208 (the rendered-source filter) · src/lib/hub/mapTimeRows.ts:43 '));
  const hubLines = code(HUB).split('\n');
  assert.ok(hubLines[200].includes('fetch(`/api/calendar?') && hubLines[207].includes('isRenderedCalendarSource(e.source)') && hubLines[216].includes('readLedger(range.from, range.to)'), ':201, :208 and :217 hold what the row says');
  const boxLines = code(BOX_FILE).split('\n');
  const n = boxLines.findIndex((line) => line.includes('saveTimeBox(')) + 1;
  assert.equal(n, 102); // EVENTRSVP-01 (2026-12-24): the line the call stands on now — 73 until then
  const note = comments(REGISTRY);
  assert.ok(note.includes(`src/components/hub/TimeRowBox.tsx:${n} (CAL-EDIT, 2026-12-07: a Time row's record — POST /api/operations/stops — and its WHY — POST /api/operations/plan-vendors — through cellSaves.ts saveTimeBox, by the time sheet's own rules)`), 'the box’s write, at the line that calls saveTimeBox');
  assert.ok(note.includes('(src/components/hub/HubCalendar.tsx:201, :217 — CAL-TWO, 2026-12-03: three until then, the third the routines window)'));
  assert.ok(note.includes('src/components/hub/EventDetailPanel.tsx:211 (DELETE /api/calendar/events) · EventDetailPanel.tsx:239, :255 and src/components/hub/useLineLinks.tsx:56, :66'));
  const panelLines = code(PANEL).split('\n');
  assert.ok(panelLines[210].includes("fetch(`/api/calendar/events?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' })") && panelLines[238].includes("fetch('/api/calendar/links', {") && panelLines[254].includes("fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, target)}`, { method: 'DELETE' })"), ':211, :239 and :255 hold what the note says'); // SPLIT-02 (2026-12-08): :255's DELETE names its row (linkShares.ts unlinkQuery), changed in place — `?journalEntryId=${encodeURIComponent(journalEntryId)}` until then
  const time = KIND_FACTS.find((f) => f.kind === 'routine');
  if (time === undefined) return assert.fail('the Time kind');
  assert.ok(time.note.includes('so the panel reads no target from it (EventDetailPanel targetOf) — EVENTLINK-01 (2026-12-23): the calendar hands the panel the row\u2019s own address (the sheet\u2019s: kind, id, instant — LedgerSheetRow.address) and a posting from Books is linked to it there, through the shared link route, as on the time sheet (the panel offered it no link until then) — CAL-EDIT (2026-12-07), EVENTBOX-01 (2026-12-23): its Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel (TimeRowBox) and its Description is read there, not typed (its went or skipped, why, how it went and what got done were written there until EVENTBOX-01). Until CAL-TWO an occurrence')); // EVENTLINK-01 (2026-12-23): '… so the panel offers it no link (EventDetailPanel targetOf) — CAL-EDIT (2026-12-07), EVENTBOX-01 (2026-12-23): … until EVENTBOX-01), and matching it to a posting from the calendar is still the next step.' until then // EVENTBOX-01 (2026-12-23): '… — CAL-EDIT (2026-12-07): its went or skipped, why, how it went and what got done are written from its panel (TimeRowBox), and matching …' until then
  assert.equal(time.note.includes('filling or matching a row from the calendar is the next step'), false);
});

test('R10 the law: a CAL-EDIT clause on the drill law’s route scan line (:2742), the file keeping its 11,254 lines — the tree passes, and its own code, run over each hand-made break, refuses by name', () => {
  const lines = code(LAW).split('\n');
  assert.equal(lines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const line = lines[2741];
  assert.ok(line.startsWith("if (/method:\\s*'(PATCH|PUT)'/.test(drillPanel)) drillFail(`${DRILL_PANEL} edits an existing row — it may only create and delete its own links`); { const TIME_BOX = 'src/components/hub/TimeRowBox.tsx';"), 'beside the drill law’s scans, which stand');
  assert.match(comments(LAW).split('\n')[2741], /CAL-EDIT \(2026-12-07\): A TIME ROW'S BOX WRITES THROUGH THE TIME SHEET'S LEAF ALONE\./);
  const clause = line.slice(line.indexOf(' { const TIME_BOX'));
  const compiled = ts.transpileModule(clause, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const run = (over: Readonly<Record<string, string>>): string[] => {
    const violations: string[] = [];
    const codeOf = (file: string): string => (file in over ? over[file] : code(file));
    new Function('codeOf', 'drillPanel', 'violations', 'drillViolations', 'DRILL_PANEL', compiled)(codeOf, codeOf(PANEL), violations, 0, PANEL);
    return violations;
  };
  assert.deepEqual(run({}), [], 'the tree as it stands passes');
  const box = code(BOX_FILE);
  const breaks: [what: string, over: Record<string, string>, says: RegExp][] = [
    ['the box sends a request', { [BOX_FILE]: box.replace('setBusy(true);', "setBusy(true); void fetch('/api/operations/stops');") }, /^drill law: src\/components\/hub\/TimeRowBox\.tsx sends a request of its own — a Time row’s box writes through cellSaves\.ts saveTimeBox alone \(CAL-EDIT\)$/],
    ['the rules name a route', { [RULES]: `${code(RULES)}\nexport const ROUTE = '/api/operations/stops';` }, /^drill law: src\/lib\/hub\/timeBox\.ts names a route/],
    ['the box takes the stops writer', { [BOX_FILE]: box.replace("import { saveTimeBox } from '@/components/workbench/operations/ledger/cellSaves';", "import { saveTimeBox } from '@/components/workbench/operations/ledger/cellSaves'; import { setStopRecord } from '@/components/workbench/operations/stops/stopWrites';") }, /TimeRowBox\.tsx takes saveTimeBox from @\/components\/workbench\/operations\/ledger\/cellSaves · setStopRecord from @\/components\/workbench\/operations\/stops\/stopWrites from the workbench/],
    ['the box saves twice', { [BOX_FILE]: box.replace('setBusy(true);', 'setBusy(true); void saveTimeBox(row, recording, editing, writes, new Date());') }, /calls saveTimeBox 2 times — once, from Save/],
    ['the census line drawn with a box', { [PANEL]: code(PANEL).replace('{box === undefined && <p className="mt-4 text-xs text-text-faint" data-drill-census>', '{<p className="mt-4 text-xs text-text-faint" data-drill-census>') }, /^drill law: src\/components\/hub\/EventDetailPanel\.tsx draws its census line on a panel that holds a box \(CAL-EDIT\)$/],
  ];
  for (const [what, over, says] of breaks) {
    const said = run(over);
    assert.ok(said.some((words) => says.test(words)), `${what}: the law says ${says} — it said ${JSON.stringify(said)}`);
  }
});
