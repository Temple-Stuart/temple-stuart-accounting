/**
 * RECWHAT-01 (Alex, 2026-12-05) — WHAT: WHAT GOT DONE AT A STOP, ON ITS RECORD, BESIDE NOTES.
 *
 * PART 1 — THE COLUMN, EVERY WRITER OF A RECORD, THE SHEET AND "+ EXPENSE". operations_stop_records.what
 * (20261205120000_recwhat_01_record_what): VARCHAR(2000), nullable, a CHECK that it is NULL or says something — notes' CHECK, word for word.
 * The stops rule reads it after the notes exactly as it reads them (stopRecord.ts stopInput), and `unchanged` compares it. The stops POST's
 * data line carries it; the audit's before and after are whole rows and carry it. A RECORD IS WRITTEN WHOLE: a body that names no what writes
 * none — so every sender of a record says its what, and one that rewrites a held record sends the what it holds. Each sender is held here by
 * driving it: the sheet's record cells (cellSaves.ts saveRecordCell, through a stand-in fetch), the record box's rule, the day card's idiom,
 * "+ expense" and the paste's two drafts. WHAT is the sheet's thirty-fourth column, after NOTES: a TEXT column, filtered, sorted and written to
 * the CSV as NOTES is; its cell opens, refuses and saves exactly as NOTES does on every kind of row. NOT THE BLOG: a row handed to the public
 * page carries no what (liveStops.ts is not touched).
 *
 * PART 2 — THE PASTE READS WHAT. 'What' after 'Notes' — eighteen heads; read when the sheet has it and never required, as the Notes are: its
 * two refusals on its own cell; carried in the row's cells and in what happened; riding the row's record exactly where the Notes do (the record
 * form's draft, the one-off's write and its record). Where a row's Notes are said and not written, its What is said the same way by its own
 * head word — a charge, a stop still ahead, a row with no Total (USD), a stop already recorded. YOUR SHEET stays eleven columns.
 *
 * The sheet is the one the Time sheet's own answer function builds (ledgerAnswer.ts taskLedgerAnswerOf) over the shared stand-in client
 * (liveStopFixture.ts). The migration, the schema, the routes and the forms are read from source with comments stripped (TEST-TRUTH-01) — no
 * database, no request, no clock. Made-up names and lines only ("Tin Kettle Cafe", "Blue Gull Noodles", "fixed the ferry timetable"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments, rejoin } from '../sourceText';
import { BLANK } from '../budget/format';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { LIVE_STOP_FACTS, LIVE_STOP_SAID, liveStopsOf } from '../liveStops';
import * as React from 'react'; // DAYNOTES-01 (2026-12-05): P1-W13 draws the page
import { renderToStaticMarkup } from 'react-dom/server';
import LiveStopView from '@/components/trip/LiveStopView';
import { liveStopsAround } from '../liveStopWords'; // ITIN-01 (2026-12-20): LIVE_WHAT_LABEL went, and the what line's pin with it (P1-W13) // MYWORDS-01 (2026-12-08): LIVE_WHAT_LABEL back — the calendar box's own, a day's what line's label — DAYS-03 (2026-12-07): LIVE_WHAT_LABEL left with the row cards
import { NOTES_MAX, WHAT_MAX, stopInput, stopRecordRowOf, unchanged, type StopRecordDbRow, type StopRecordValues } from '../operations/stopRecord';
import {
  CHARGE_TAKES_NO_RECORD_WORDS, EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE_CLASS, NO_COLUMN_FILTERS, RECORD_CELLS,
  RECORD_FIELDS, RECORD_FIELD_WORDS, STOP_AHEAD_WORDS, TEXT_COLUMNS, TYPED_COLUMNS, WHAT_CONTROL_WORDS, WHAT_LONG_WORDS,
  aheadFieldWords, applyColumnFilters, boxTextOf, cellOpens, cellTextOf, cellWordsOf, chargeFieldWords, columnKind, expenseInput, headWordOf, isRecordCell, isTypedColumn, ledgerCsv,
  nextOpeningColumn, recordBody, recordDraftOf, recordInput, rowDraftOf, sortKeyOf,
  type ExpenseDraft, type LedgerRecordingTaken, type LedgerRow, type LedgerSheetRow,
} from '../operations/ledger';
import { saveRecordCell, type CellSave } from '../../components/workbench/operations/ledger/cellSaves';
import {
  CHARGE_NOTES_WORDS, CHARGE_TOTAL_WORDS, CHARGE_WHAT_WORDS, NOTES_AHEAD_WORDS, NOTES_NO_TOTAL_WORDS, PASTE_READ_HEADS, PASTE_REQUIRED_HEADS, RECORDED_NOT_WRITTEN_WORDS, TOTAL_AHEAD_WORDS,
  WHAT_AHEAD_WORDS, WHAT_CELL_CONTROL_WORDS, WHAT_CELL_LONG_WORDS, WHAT_NO_TOTAL_WORDS, YOUR_SHEET_COLUMNS, kindKeyOf, pasteShown, placePaste, readPaste,
  type Paste, type PasteContext, type PastePick, type PastePlacement,
} from '../operations/pasteRows';
import { pasteWritesOf, runPaste, type PasteWriters } from '../operations/pasteSave';
import { LIVED, OWNER, TYPED, readAtOf, sheetOf, standIn, tablesOf, type Plan } from './liveStopFixture';

const MIGRATION_DIR = '20261205120000_recwhat_01_record_what';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const NOTES_MIGRATION = 'prisma/migrations/20261127160000_timesheet_04_tag_items_notes/migration.sql';
const SCHEMA = 'prisma/schema.prisma';
const STOPS_ROUTE = 'src/app/api/operations/stops/route.ts';
const STOP_ROUTE = 'src/app/api/operations/stops/[id]/route.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const RECORD_BOX = 'src/components/workbench/operations/ledger/RecordForm.tsx';
const EXPENSE_FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const COLUMN_BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const CARD_FORM = 'src/components/workbench/operations/stops/StopForm.tsx';
const WRITES = 'src/components/workbench/operations/stops/stopWrites.ts';
const RULES = 'src/lib/operations/ledger.ts';
const PASTE = 'src/lib/operations/pasteRows.ts';
const PASTE_SAVE = 'src/lib/operations/pasteSave.ts';
const LIVE = 'src/lib/liveStops.ts';

const whole = (file: string): string => rejoin(code(file), comments(file));
Object.assign(globalThis, { React }); // DAYNOTES-01 (2026-12-05): the page is rendered in P1-W13
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();

// ── THE SHEET: a made-up day at Port Lark, read at 08:00 UTC on 2027-03-06 ──────────

const TODAY = '2027-03-06';
const NOW = new Date(`${TODAY}T08:00:00.000Z`);
const WHAT_LINE = 'fixed the ferry timetable';
const KETTLE_NOTES = 'quiet corner table';
const PLANS: readonly Plan[] = [
  // A stop whose record holds its notes and its what.
  { id: 'kettle', kind: 'Breakfast', account: '9500', day: '2027-03-04', start: '08:00', minutes: 60, dollars: 12, vendor: { name: 'Tin Kettle Cafe' }, record: { outcome: 'done', cents: 1150, rating: 4, note: 'eggs on rye', notes: KETTLE_NOTES, what: WHAT_LINE } },
  // A stop whose record holds no what.
  { id: 'gull', kind: 'Lunch', account: '9500', day: '2027-03-04', start: '12:00', minutes: 60, dollars: 9, vendor: { name: 'Blue Gull Noodles' }, record: { outcome: 'done', cents: 900 } },
  // A past stop with no record yet.
  { id: 'pier', kind: 'Walk', account: '9960', day: '2027-03-04', start: '16:00', minutes: 60, dollars: 4 },
  // A stop still ahead.
  { id: 'ferry', kind: 'Ferry', account: '9600', day: '2027-03-08', start: '09:00', minutes: 90, dollars: 15 },
  // A charge on its date — no START TIME, so no record.
  { id: 'harbor-pass', kind: 'Harbor Pass', account: '9960', day: '2027-03-05', start: null, minutes: null, dollars: 5 },
];
type Answer = Awaited<ReturnType<typeof taskLedgerAnswerOf>>;
async function answerOf(plans: readonly Plan[]): Promise<Answer> {
  const db = standIn(tablesOf(plans));
  const span = await allSpanAsked(db, OWNER, TODAY);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, NOW);
}
const ANSWER = answerOf(PLANS);
const rowOf = (a: Answer, kind: string, recorded: boolean): LedgerSheetRow => {
  const found = a.sheet.filter((r) => r.description === kind && (r.id !== null) === recorded);
  assert.equal(found.length, 1, `one ${recorded ? 'recorded' : 'plan'} row of ${kind}`);
  return found[0];
};
/** A recorded row — its record's own. */
const recordedOf = (a: Answer, kind: string): LedgerRow => {
  const row = rowOf(a, kind, true);
  if (row.id === null) return assert.fail(`${kind}: recorded`);
  return row;
};
const takenOf = (a: Answer, row: LedgerSheetRow): LedgerRecordingTaken => {
  const entry = a.recording[row.key];
  if (entry === undefined || !entry.takes) return assert.fail(`${row.description}: its row takes a record`);
  return entry;
};

/** A save through the one writer, the request caught by a stand-in fetch: the save's answer and every body it sent. */
async function sentBy(run: () => Promise<CellSave>): Promise<{ readonly save: CellSave; readonly bodies: readonly Record<string, unknown>[] }> {
  const bodies: Record<string, unknown>[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return new Response(JSON.stringify({ record: { id: 'r1' }, changed: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    return { save: await run(), bodies };
  } finally {
    globalThis.fetch = realFetch;
  }
}

// ── PART 1 · W1 THE MIGRATION ────────────────────────────────────────────────

test('P1-W1 the migration: what VARCHAR(2000), nullable, and a CHECK that it is NULL or says something — notes’ CHECK, word for word; two statements — no default, no backfill, no index, no trigger; the newest migration, after PLANWHY-01’s', () => {
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  // PINS-01 (2026-12-20): its migration and the one before it, each by its place counted back from the newest — a snapshot of main; read by name
  assert.ok(dirs.includes(MIGRATION_DIR), 'the migration exists');
  assert.equal(dirs[dirs.indexOf(MIGRATION_DIR) - 1], '20261204120000_why_01_plan_why', 'right after why_01_plan_why');
  const sql = code(MIGRATION);
  const statements = sql.split(';').map(flat).filter((s) => s !== '');
  assert.deepEqual(statements, [
    'ALTER TABLE "operations_stop_records" ADD COLUMN "what" VARCHAR(2000)',
    'ALTER TABLE "operations_stop_records" ADD CONSTRAINT "operations_stop_records_what_not_blank" CHECK ("what" IS NULL OR length(btrim("what")) > 0)',
  ]);
  // Notes' CHECK, word for word — the column's name the one difference.
  const notesCheck = code(NOTES_MIGRATION).split('\n').find((l) => l.includes('operations_stop_records_notes_not_blank')) ?? assert.fail('notes’ CHECK');
  assert.equal(flat(notesCheck).replace(/notes/g, 'what').replace(/;$/, ''), statements[1]);
  assert.doesNotMatch(sql, /\bDEFAULT\b|\bUPDATE\b|\bINSERT\b|\bINDEX\b|\bTRIGGER\b|\bNOT NULL\b|\bDROP\b/i, 'no default, no backfill, no index, no trigger, no NOT NULL');
  assert.match(comments(MIGRATION), /AUTHORED, NOT APPLIED/);
});

// ── PART 1 · W2 THE SCHEMA ───────────────────────────────────────────────────

test('P1-W2 the schema holds its lines: 4,848 — the banner’s bare `//` gone, what at :491 after notes, and no line from :492 on moved (main’s tail, byte for byte)', () => {
  const lines = whole(SCHEMA).replace(/\n$/, '').split('\n');
  assert.equal(lines.length, 5056); // WORKLOG-01a (2026-12-21): 5,056 — the work log's two models stand after the last model (:4985–:5056), and no other block gained a line (their foreign keys to users are the migration's alone), so no cited line moved; 4,984 until then. HOST-01 (2026-12-18): 4,984 — operations_hosted_events and operations_event_guests stand after the last model (:4919–:4984), and no other block gained a line (their foreign keys to users, operations_routines and operations_routine_steps are the migration's alone), so no cited line moved; 4,918 until then. DAYS-01 (2026-12-07): 4,918 — trip_stop_days stands where trip_stop_places stood, the last model (:4885–:4918), and the three lines it needed in other blocks were renamed in place (users' back-relation :901, the enum's value :3158, operations_ai_usage's back-relation :4256), so no cited line moved; 4,913 until then. PLACES-01 (2026-12-07): 4,913 — trip_stop_places stands after the last model (:4885–:4913), and each line it needed in another block took the nearest blank line below it (users' back-relation :901, the banner after it closing on :908; the enum's value :3158, audit_log's id on :3161; operations_ai_usage's back-relation :4256, its close on :4261), so no cited line moved; 4,884 until then. SUMMARY-01 (2026-12-06): 4,884 — trip_stop_summaries stands after the last model (:4849–:4884), and the three lines it needed in other blocks each took the blank line beside them (users' back-relation :900, its close on :901; the enum's value :3157, its close on :3158; operations_ai_usage's back-relation on :4255), so no cited line moved; 4,848 until then
  assert.equal(lines[467], 'model operations_stop_records {', 'the model one line up — :468 (:469 until then)');
  assert.ok(!lines.slice(449, 467).some((l) => l.trim() === '//'), 'the banner has no bare `//` line now');
  assert.match(lines[489], /^ {2}notes {10}String\? {3}@db\.VarChar\(2000\) \/\//, 'notes at :490 — one line up');
  assert.match(lines[490], /^ {2}what {11}String\? {3}@db\.VarChar\(2000\) \/\/ RECWHAT-01/, 'what at :491, after notes');
  // f558acd3's lines :492–:4848, hashed — every one where it stood. SUMMARY-01 (2026-12-06): the same lines, :492–:4848 alone (its model follows them), with the five it changed in place — :900–:901 (users' back-relation, the close on the blank after it), :3157–:3158 (the enum's value, the close on the blank after it) and :4255 (operations_ai_usage's back-relation on its blank); 'ad73f1f4d3b0d61920c7e72518dcd28fbe220f074d0d26d8dc4424f4afe6c29f' over `lines.slice(491)` until then. PLACES-01 (2026-12-07): the same lines, with the eighteen of its three windows changed in place — :901–:908 (users' back-relation, its close and the banner after it, the banner's close on the blank before verification_tokens), :3158–:3161 (the enum's value, its close, audit_log's head and its id on the blank after it) and :4256–:4261 (operations_ai_usage's back-relation, its indexes, its map and its close on the blank after it); '61823243adb25818dec9498672f0ac6ff166a4e59f167f9f7b70a3412a0891ac' until then. DAYS-01 (2026-12-07): the same lines, with the three it renamed in place — :901 (users' back-relation), :3158 (the enum's value) and :4256 (operations_ai_usage's back-relation); '833f5f902520abc8f3c216c0a41a6a21dc828bc9fe92eb04404594df9f476f7b' until then. FIXED-01 (2026-12-10): the same lines, with the three of the stop's LOCATION comment re-said in place — :3918–:3920 (its keys 'travel', 'homebase' and 'fixed', its CHECK FIXED-01's; the field below them unchanged); 'b41fae27919904cb2c08cc77efd9921e79fce24b7abbce5c99d7aefd8a972c2c' until then. HOST-02 (2026-12-18): the same lines, with the eight of the audit enum's tail changed in place — :3151–:3158 (LEDGER-03's note beside its two values, SUMMARY-01's and DAYS-01's values four lines up, hosting's four values after them; its close still on :3159); 'cc251eade165ecf8fcc0c75933a91b6990ac4728f5faa4e1cca3dba105116d4e' until then.
  assert.equal(createHash('sha256').update(`${lines.slice(491, 4848).join('\n')}\n`).digest('hex'), 'f097c97695d5ab24e3e9c870b6a583416fec155499076f0e35d583b3b88c9d26');
  assert.match(lines[491], /^ {2}user {4}users {21}@relation\(fields: \[user_id\]/, ':492 is the relations’ first line, as it was');
});

// ── PART 1 · W3 THE RULE: stopInput READS WHAT ───────────────────────────────

const BODY = { kind: 'routine_line', id: 'kettle-line', instant: '2027-03-04T08:00:00.000Z', outcome: 'done', done_at: '2027-03-04T09:00:00.000Z' } as const;
const SKIP = { kind: 'routine_line', id: 'kettle-line', instant: '2027-03-04T08:00:00.000Z', outcome: 'skipped', note: 'closed for the tide' } as const;
const whatOf = (body: Record<string, unknown>): string | null => {
  const read = stopInput(body, NOW);
  if (!read.ok) return assert.fail(`refused: ${read.field} — ${read.message}`);
  return read.value.what;
};

test('P1-W3 stopInput reads what after the notes, as it reads them: absent or null is none; trimmed, every run of whitespace one space; a blank is none; a control character or 2,001 characters refused by name; never required — on a done record and on a skipped one', () => {
  for (const base of [BODY, SKIP]) {
    const b = base as Record<string, unknown>;
    assert.equal(whatOf(b), null, `${base.outcome}: absent is none — never required`);
    assert.equal(whatOf({ ...b, what: null }), null, `${base.outcome}: null is none`);
    assert.equal(whatOf({ ...b, what: '' }), null, `${base.outcome}: '' is none`);
    assert.equal(whatOf({ ...b, what: ' \t ' }), null, `${base.outcome}: spaces alone are none`);
    assert.equal(whatOf({ ...b, what: `  fixed   the ferry\ttimetable  ` }), WHAT_LINE, `${base.outcome}: trimmed, spaces one`);
    assert.deepEqual(stopInput({ ...b, what: 'fixed\u0007 the ferry' }, NOW), { ok: false, field: 'what', message: 'control characters are not a what' });
    assert.deepEqual(stopInput({ ...b, what: 'w'.repeat(WHAT_MAX + 1) }, NOW), { ok: false, field: 'what', message: 'what is at most 2000 characters (2001 given)' });
    assert.equal(whatOf({ ...b, what: 'w'.repeat(WHAT_MAX) }), 'w'.repeat(WHAT_MAX), `${base.outcome}: 2,000 is allowed`);
    assert.deepEqual(stopInput({ ...b, what: 42 }, NOW), { ok: false, field: 'what', message: 'what must be a string' });
  }
  assert.equal(WHAT_MAX, 2000);
  assert.equal(WHAT_MAX, NOTES_MAX, 'as long as notes may be');
  // The value carries it after the notes, before the minutes — the notes and the what read apart.
  const read = stopInput({ ...BODY, notes: KETTLE_NOTES, what: WHAT_LINE }, NOW);
  if (!read.ok) return assert.fail('read');
  assert.deepEqual([read.value.notes, read.value.what], [KETTLE_NOTES, WHAT_LINE]);
  assert.deepEqual(Object.keys(read.value).slice(-3), ['notes', 'what', 'actualMinutes']);
});

// ── PART 1 · W4 unchanged ────────────────────────────────────────────────────

const DB_ROW: StopRecordDbRow = {
  id: 'rec-kettle', routine_id: null, step_id: 'kettle-line', occurrence_at: new Date('2027-03-04T08:00:00.000Z'), outcome: 'done', done_at: new Date('2027-03-04T09:00:00.000Z'),
  actual_cents: 1150, rating: 4, note: 'eggs on rye', notes: KETTLE_NOTES, what: WHAT_LINE, actual_minutes: null,
};
const valueOf = (body: Record<string, unknown>): StopRecordValues => {
  const read = stopInput(body, NOW);
  if (!read.ok) return assert.fail(`refused: ${read.field} — ${read.message}`);
  return read.value;
};

test('P1-W4 the row carries the record’s what; `unchanged` compares it — a write whose what alone differs is a change, and a body that names no what over a record that holds one is a change too', () => {
  const held = stopRecordRowOf(DB_ROW);
  assert.equal(held.what, WHAT_LINE);
  assert.equal(stopRecordRowOf({ ...DB_ROW, what: null }).what, null);
  const same = { ...BODY, actual_cents: 1150, rating: 4, note: 'eggs on rye', notes: KETTLE_NOTES };
  assert.equal(unchanged(held, valueOf({ ...same, what: WHAT_LINE })), true, 'every field as held');
  assert.equal(unchanged(held, valueOf({ ...same, what: `  ${WHAT_LINE}  ` })), true, 'as the rule keeps it — trimmed');
  assert.equal(unchanged(held, valueOf({ ...same, what: 'rebuilt the pier sign' })), false, 'the what alone differs');
  assert.equal(unchanged(held, valueOf(same)), false, 'a body that names no what writes none — over a held what, a change');
});

// ── PART 1 · W5 THE POST AND ITS AUDIT ───────────────────────────────────────

test('P1-W5 the stops POST: its doc names what; the data line carries it ON THAT LINE (:166), the create still :177 (src/lib/toolRegistry.ts cites it); the audit’s before and after are whole rows — they carry it; the GET and stops/[id] write no value column', () => {
  const lines = linesOf(STOPS_ROUTE);
  assert.equal(lines.length, 202, 'no line of the route moved');
  assert.match(lines[165], /^\s*const data = \{ outcome: v\.outcome, done_at: v\.doneAt, actual_cents: v\.actualCents, rating: v\.rating, note: v\.note, notes: v\.notes, what: v\.what, actual_minutes: v\.actualMinutes \};\s*$/);
  assert.match(lines[176], /tx\.operations_stop_records\.create\(\{ data: \{ user_id: user\.id, routine_id: plan\.routine_id, step_id: plan\.step_id, occurrence_at: v\.instant, \.\.\.data \} \}\)/, ':177 — the create, as cited');
  assert.match(lines[175], /tx\.operations_stop_records\.update\(\{ where: \{ id: existing\.id \}, data \}\)/, 'the update writes the same one object');
  assert.match(comments(STOPS_ROUTE), /note\?, notes\?, what\?,/);
  const r = code(STOPS_ROUTE);
  assert.match(r, /const before = existing === null \? null : stopRecordRowOf\(existing\);/);
  assert.match(r, /const after = stopRecordRowOf\(existing !== null/);
  assert.match(r, /payload: \{ before, after \},/, 'the audit says the whole rows');
  // A whole row of the table, as the database hands it: the audit's before and after carry its what.
  assert.deepEqual(Object.keys(stopRecordRowOf(DB_ROW)), ['id', 'kind', 'target_id', 'occurrence_at', 'outcome', 'done_at', 'actual_cents', 'rating', 'note', 'notes', 'what', 'actual_minutes']);
  // stops/[id]: its PATCH moves a record's instant alone; its DELETE removes the row — neither names a value column.
  const one = code(STOP_ROUTE);
  assert.doesNotMatch(one, /\bwhat\b|\bnotes\b/, 'stops/[id] names neither');
  assert.match(one, /data: \{ occurrence_at: read\.instant \}/);
});

// ── PART 1 · W6 THE ROW ──────────────────────────────────────────────────────

test('P1-W6 the row’s what: a recorded row carries its record’s what — beside its notes, never in their place; a recorded row with none and a row with no record hold null', async () => {
  const a = await ANSWER;
  const kettle = rowOf(a, 'Breakfast', true);
  assert.deepEqual([kettle.notes, kettle.what], [KETTLE_NOTES, WHAT_LINE]);
  assert.equal(rowOf(a, 'Lunch', true).what, null, 'a record with none');
  for (const kind of ['Walk', 'Ferry', 'Harbor Pass']) assert.equal(rowOf(a, kind, false).what, null, `${kind}: a row with no record has none`);
  assert.equal(takenOf(a, kettle).held?.what, WHAT_LINE, 'the record the row’s form is handed holds it too');
  const keys = Object.keys(kettle);
  assert.equal(keys.indexOf('what'), keys.indexOf('notes') + 1, 'after notes');
  assert.equal(Object.keys(rowOf(a, 'Walk', false)).indexOf('what'), Object.keys(rowOf(a, 'Walk', false)).indexOf('notes') + 1);
});

// ── PART 1 · W7 THE COLUMNS ──────────────────────────────────────────────────

test('P1-W7 the thirty-four columns: WHAT the last, after NOTES — its own head word; a TEXT column; typed, the twenty-seventh — Tab walks into it from NOTES; the record’s fifth cell', () => {
  assert.equal(LEDGER_COLUMNS.length, 38); // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
  assert.deepEqual(LEDGER_COLUMNS.slice(-4), ['what', 'why', 'notes', 'stars']); // SHEETGROUPS-01 (2026-12-21): WHAT opens Experience, the sheet's last four — WHAT · WHY · NOTES · STARS; slice(-2), ['notes', 'what'], until then
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(-4), ['Description', 'Purpose', 'Reflection', 'Rating']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): WHAT opens Experience, the sheet's last four — WHAT · WHY · NOTES · STARS; slice(-2), ['Reflection', 'Description'], until then
  assert.deepEqual(LEDGER_COLUMNS.map(headWordOf), [...LEDGER_HEAD_WORDS]);
  assert.equal(new Set(LEDGER_HEAD_WORDS).size, 38, 'no head word twice'); // HOST-03 (2026-12-18): thirty-eight — 34 until then
  assert.equal(columnKind('what'), 'text');
  assert.deepEqual([...TEXT_COLUMNS], ['description', 'why', 'invite', 'notes', 'what']); // HOST-03 (2026-12-18): INVITE is a TEXT column after WHY — four until then
  assert.equal(TYPED_COLUMNS.length, 31); // HOST-03 (2026-12-18): thirty-one typed — HOST · SPOTS · RSVP BY · INVITE after WHY; 27 until then
  assert.deepEqual(TYPED_COLUMNS.slice(-4), ['what', 'why', 'notes', 'stars']); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): the typed columns in the groups' order — Experience's four the last; slice(-2), ['notes', 'what'], until then
  assert.ok(isTypedColumn('what'));
  assert.deepEqual([nextOpeningColumn('actual'), nextOpeningColumn('what')], ['what', 'why']); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks into WHAT from ACTUAL, the Financials' last typed column, and on into WHY; from NOTES into WHAT, and none after it, until then
  assert.deepEqual([...RECORD_CELLS], ['went', 'stars', 'actual', 'notes', 'what']);
  // The cell cut as NOTES' is: one line at 14rem, said whole in its title — the class's last two, forty-eight classes.
  const classes = LEDGER_TABLE_CLASS.split(' ');
  assert.equal(new Set(classes).size, 53); // HOST-03 (2026-12-18): fifty classes — INVITE's two after WHY's; WHAT's two are still the class's last two; 48 until then // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 2B): fifty-three — the band's three; 50 until then
  assert.deepEqual(classes.slice(-7, -3), ['[&_td[data-ledger-cell=notes]]:max-w-[14rem]', '[&_td[data-ledger-cell=notes]]:truncate', '[&_td[data-ledger-cell=what]]:max-w-[14rem]', '[&_td[data-ledger-cell=what]]:truncate']); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 2B): NOTES' two and WHAT's two, straight before the band's three, the class's last; slice(-4) until then
});

test('P1-W7b the section draws WHAT’s cell after NOTES’ — NOTES’ own cell, word for word, with its name — and the TOTAL row a blank cell under it, the row’s last; 664 lines', () => {
  const lines = linesOf(SECTION);
  assert.equal(lines.length, 671); // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then
  const notesAt = lines.findIndex((l) => l.includes('data-ledger-cell="notes"'));
  const whatAt = lines.findIndex((l) => l.includes('data-ledger-cell="what"'));
  assert.ok(notesAt > 0);
  assert.equal(notesAt, whatAt + 1, 'the line after WHAT’s cell holds WHY’s note and cell, then NOTES’'); // SHEETGROUPS-01 (2026-12-21): Experience — WHAT's cell, then the line of WHY's, NOTES' and STARS'; whatAt === notesAt + 2, 'the line after NOTES’ cell is its note, then the cell', until then
  assert.equal(lines[whatAt - 1].replace(/\s/g, ''), '{}', 'a JSX comment above it — its note'); // SHEETGROUPS-01 (2026-12-21): WHAT's note stands on the line above its cell; lines[notesAt + 1], 'between them', until then
  assert.match(whole(SECTION).split('\n')[whatAt - 1], /\{\/\* RECWHAT-01 \(Alex, 2026-12-05\): WHAT/); // SHEETGROUPS-01 (2026-12-21): the line above WHAT's cell; [notesAt + 1] until then
  const notesCellAt = lines[notesAt].indexOf('data-ledger-cell="notes"'); const notesCell = lines[notesAt].slice(lines[notesAt].lastIndexOf('<td ', notesCellAt), lines[notesAt].indexOf('</td>', notesCellAt) + '</td>'.length); assert.equal(lines[whatAt].trim(), notesCell.replace(/notes/g, 'what').replace(/^<td className=\{(`[^`]*`)\}/, "<td className={withGroupLine('what', $1)}"), 'NOTES’ cell with its name — its class (with Experience’s line: WHAT is the group’s first), its title, its click, its box, its words'); // SHEETGROUPS-01 (2026-12-21): NOTES' cell is one of three on its line now — read alone, and WHAT's class carries its group's line (withGroupLine); lines[notesAt].trim(), the line whole, until then
  assert.equal(count(code(SECTION), 'data-ledger-cell="what"'), 1);
  const s = code(SECTION);
  assert.match(s, /<td className=\{withGroupLine\('what', cell\)\} data-ledger-total-what \/>\{\s*\}\n\s*<td className=\{cell\} data-ledger-total-why \/><td className=\{cell\} data-ledger-total-notes \/><td className=\{cell\} data-ledger-total-stars \/>\{\s*\}\n\s*<\/tr>\n\s*<\/tfoot>/, 'the TOTAL row’s Experience cells are blank — text has no sum; WHAT’s the first, with its group’s line'); // SHEETGROUPS-01 (2026-12-21): Experience's four close the TOTAL row; NOTES' then WHAT's, 'the TOTAL row’s last cell is WHAT’s', until then
});

// ── PART 1 · W8 THE CSV ──────────────────────────────────────────────────────

test('P1-W8 the CSV: WHAT the last head word and the last field — the record’s what, an empty field with none; quoted as any field with a comma is', async () => {
  const a = await ANSWER;
  const csv = ledgerCsv(a.sheet);
  const lines = csv.split('\r\n');
  assert.ok(lines[0].endsWith(',Description,Purpose,Reflection,Rating')); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): WHAT opens Experience, the sheet's last four — WHAT · WHY · NOTES · STARS; ',Reflection,Description' until then
  const kettle = recordedOf(a, 'Breakfast');
  assert.equal(LEDGER_CSV.what(kettle), WHAT_LINE);
  assert.equal(LEDGER_CSV.what(rowOf(a, 'Lunch', true)), '');
  assert.ok(ledgerCsv([kettle]).split('\r\n')[1].endsWith(`,${WHAT_LINE},,${KETTLE_NOTES},4`), 'WHAT, WHY (none), NOTES, STARS — the line’s last four'); // SHEETGROUPS-01 (2026-12-21): WHAT opens Experience, the sheet's last four — WHAT · WHY · NOTES · STARS; `,${KETTLE_NOTES},${WHAT_LINE}`, 'NOTES then WHAT, the line’s last', until then
  assert.ok(ledgerCsv([{ ...kettle, what: 'fixed the ferry timetable, twice' }]).split('\r\n')[1].endsWith(`,"fixed the ferry timetable, twice",,${KETTLE_NOTES},4`)); // SHEETGROUPS-01 (2026-12-21): WHAT opens Experience, the sheet's last four — WHAT · WHY · NOTES · STARS; WHAT's quoted field the line's last until then
});

// ── PART 1 · W9 THE FILTER, THE WORDS, THE SORT ──────────────────────────────

test('P1-W9 the filter is NOTES’ — a contains-text, off at first; the cell’s words, its text and its sort key are NOTES’ own reading of the what', async () => {
  const a = await ANSWER;
  assert.deepEqual(NO_COLUMN_FILTERS.what, NO_COLUMN_FILTERS.notes);
  const kept = applyColumnFilters(a.sheet, { ...NO_COLUMN_FILTERS, what: { contains: 'FERRY' } });
  assert.deepEqual(kept.map((r) => r.description), ['Breakfast'], 'the one row whose what holds it, in any case');
  assert.equal(applyColumnFilters(a.sheet, NO_COLUMN_FILTERS).length, a.sheet.length, 'off at first');
  const kettle = recordedOf(a, 'Breakfast');
  assert.equal(cellTextOf(kettle, 'what'), WHAT_LINE);
  assert.equal(cellWordsOf(kettle, 'what'), WHAT_LINE);
  assert.equal(cellWordsOf(rowOf(a, 'Lunch', true), 'what'), BLANK, 'none — "—"');
  for (const text of [WHAT_LINE, null]) {
    const asNotes = { ...kettle, notes: text };
    const asWhat = { ...kettle, what: text };
    assert.equal(cellWordsOf(asWhat, 'what'), cellWordsOf(asNotes, 'notes'));
    assert.equal(cellTextOf(asWhat, 'what'), cellTextOf(asNotes, 'notes'));
    assert.deepEqual(sortKeyOf(asWhat, 'what'), sortKeyOf(asNotes, 'notes'));
  }
});

// ── PART 1 · W10 THE CELL ────────────────────────────────────────────────────

test('P1-W10 the cell opens, refuses and saves exactly as NOTES does on every kind of row: it is a record’s cell; its box opens with the row’s what; a charge refuses it, a stop ahead refuses its save, each in NOTES’ words', async () => {
  const a = await ANSWER;
  for (const row of a.sheet) {
    const recording = a.recording[row.key];
    const editing = a.editing[row.key];
    assert.deepEqual(cellOpens('what', row, recording, editing), cellOpens('notes', row, recording, editing), `${row.description} ${row.day}: as NOTES opens`);
    assert.equal(isRecordCell('what', recording), true);
    assert.equal(boxTextOf(row, 'what', editing), row.what ?? '');
  }
  const pass = rowOf(a, 'Harbor Pass', false);
  assert.deepEqual(cellOpens('what', pass, a.recording[pass.key], a.editing[pass.key]), { refusal: CHARGE_TAKES_NO_RECORD_WORDS }, 'a charge takes no record');
  const ferry = rowOf(a, 'Ferry', false);
  const ahead = await sentBy(() => saveRecordCell(ferry, takenOf(a, ferry), 'what', WHAT_LINE, NOW));
  assert.deepEqual(ahead, { save: { ok: false, words: STOP_AHEAD_WORDS }, bodies: [] }, 'a stop still ahead: refused before any request');
  assert.deepEqual(ahead, await sentBy(() => saveRecordCell(ferry, takenOf(a, ferry), 'notes', WHAT_LINE, NOW)), 'NOTES’ own refusal');
});

test('P1-W10b the cell’s write: the what typed — trimmed, spaces one — every other box as the held record has it; a blank clears it; on a row with no record it writes the first record, done at the stop’s own instant, as NOTES does', async () => {
  const a = await ANSWER;
  const kettle = rowOf(a, 'Breakfast', true);
  const typed = await sentBy(() => saveRecordCell(kettle, takenOf(a, kettle), 'what', '  rebuilt   the pier sign ', NOW));
  assert.deepEqual(typed.save, { ok: true });
  assert.deepEqual(typed.bodies, [{ kind: 'routine_line', id: 'kettle-line', instant: '2027-03-04T08:00:00.000Z', outcome: 'done', done_at: '2027-03-04T09:00:00.000Z', actual_cents: 1150, rating: 4, note: 'eggs on rye', notes: KETTLE_NOTES, what: 'rebuilt the pier sign', actual_minutes: null }]);
  const cleared = await sentBy(() => saveRecordCell(kettle, takenOf(a, kettle), 'what', '   ', NOW));
  assert.deepEqual([cleared.save, cleared.bodies[0].what, cleared.bodies[0].notes], [{ ok: true }, null, KETTLE_NOTES], 'a blank clears it — the notes kept');
  const walk = rowOf(a, 'Walk', false);
  const first = await sentBy(() => saveRecordCell(walk, takenOf(a, walk), 'what', WHAT_LINE, NOW));
  const asNotes = await sentBy(() => saveRecordCell(walk, takenOf(a, walk), 'notes', WHAT_LINE, NOW));
  const body = first.bodies[0];
  assert.deepEqual([body.outcome, body.done_at], ['done', takenOf(a, walk).plannedAt], 'done at the stop’s own instant');
  assert.deepEqual(first.bodies, [{ ...asNotes.bodies[0], notes: null, what: WHAT_LINE }], 'NOTES’ first record, the text in WHAT');
});

// ── PART 1 · W11 EVERY SENDER SAYS ITS WHAT ──────────────────────────────────

test('P1-W11 EACH SENDER — a NOTES, a STARS, an ACTUAL and a WENT cell saved on a row whose record holds a what send that what: a record is written whole, and nobody’s save wipes it', async () => {
  const a = await ANSWER;
  const kettle = rowOf(a, 'Breakfast', true);
  for (const [column, text] of [['notes', 'a calmer corner table'], ['stars', '5'], ['actual', '12.40'], ['went', 'went']] as const) {
    const { save, bodies } = await sentBy(() => saveRecordCell(kettle, takenOf(a, kettle), column, text, NOW));
    assert.deepEqual(save, { ok: true }, column);
    assert.equal(bodies.length, 1, `${column}: one request`);
    assert.equal(bodies[0].what, WHAT_LINE, `${column}: the held what rides with the save`);
    assert.equal(bodies[0].notes, column === 'notes' ? 'a calmer corner table' : KETTLE_NOTES, `${column}: and the notes as they stand`);
  }
  // A record with no what: each save says none.
  const lunch = rowOf(a, 'Lunch', true);
  const stars = await sentBy(() => saveRecordCell(lunch, takenOf(a, lunch), 'stars', '3', NOW));
  assert.equal(stars.bodies[0].what, null);
});

test('P1-W11b THE RECORD BOX sends its WHAT box: its draft opens with the held what; the box drawn after NOTES’, bounded at WHAT_MAX; the rule reads it as NOTES’ — the body says it', async () => {
  const a = await ANSWER;
  const kettle = rowOf(a, 'Breakfast', true);
  const entry = takenOf(a, kettle);
  const draft = rowDraftOf(kettle, entry.held);
  assert.equal(draft.what, WHAT_LINE, 'the box opens with the held what');
  const keep = recordInput(draft, kettle.address, entry, NOW);
  if (!keep.ok) return assert.fail(keep.message);
  assert.equal(keep.body.what, WHAT_LINE, 'untouched, it is sent as held');
  const typed = recordInput({ ...draft, what: '  two   lines of\twork ' }, kettle.address, entry, NOW);
  if (!typed.ok) return assert.fail(typed.message);
  assert.equal(typed.body.what, 'two lines of work');
  const blank = recordInput({ ...draft, what: '' }, kettle.address, entry, NOW);
  if (!blank.ok) return assert.fail(blank.message);
  assert.equal(blank.body.what, null, 'emptied, it is cleared');
  assert.equal(recordDraftOf(null).what, '', 'a first record: a blank box');
  const lines = linesOf(RECORD_BOX);
  assert.equal(lines.length, 164, 'the form keeps its lines — the registry cites :126');
  assert.ok(lines[155].includes("{field('notes', <input type=\"text\" value={draft.notes} onChange={(e) => set('notes')(e.target.value)} className={`${box} w-96`} maxLength={NOTES_MAX} data-record-form-notes />)}{field('what', <input type=\"text\" value={draft.what} onChange={(e) => set('what')(e.target.value)} className={`${box} w-96`} maxLength={WHAT_MAX} data-record-form-what />)}"), ':156 — the WHAT box after NOTES’, NOTES’ own box');
});

test('P1-W11c THE DAY CARD — NOTES’ idiom: its what read from the held record; its box drawn only while the record holds one; sent as shown — trimmed, null when blank — so a save from the card never wipes a what nobody saw', () => {
  const c = code(CARD_FORM);
  assert.match(c, /notes: r === null \|\| r\.notes === null \? '' : r\.notes,\n\s*what: r === null \|\| r\.what === null \? '' : r\.what,/, 'from the record');
  assert.match(c, /notes: draft\.notes !== '',\n\s*what: draft\.what !== '',\n\s*\};/, 'shown only while it holds one — no role asks for it');
  assert.match(c, /const what = d\.what\.trim\(\);/);
  assert.match(c, /notes: notes === '' \? null : notes, what: what === '' \? null : what, actual_minutes: actualMinutes \},/, 'sent as shown');
  assert.match(c, /\{shown\.what && \(\n\s*<input type="text" value=\{draft\.what\} onChange=\{\(e\) => setDraft\(\{ \.\.\.draft, what: e\.target\.value \}\)\} placeholder="what" aria-label="What" className=\{`\$\{box\} w-72`\} maxLength=\{WHAT_MAX\} data-stop-what \/>\n\s*\)\}/, 'its box, as NOTES’ — drawn only while shown');
  assert.ok(c.indexOf('data-stop-notes />') > -1 && c.indexOf('data-stop-notes />') < c.indexOf('data-stop-what />'), 'after NOTES’ box');
  assert.equal(count(c, 'data-stop-what'), 1);
});

const DRAFT: ExpenseDraft = { ...EMPTY_EXPENSE, day: '2027-03-04', time: '12:30', name: 'Lunch', amount: '9.00', coa: '9500', book: 'P', vendorName: 'Blue Gull Noodles', actual: '9.00' };

test('P1-W11d "+ EXPENSE" sends its WHAT box: read after NOTES by NOTES’ own reading, the value carries it, and the record it writes says it', () => {
  const read = expenseInput({ ...DRAFT, what: '  fixed   the ferry timetable ' }, 'UTC', NOW);
  if (!read.ok) return assert.fail(`${read.field}: ${read.message}`);
  assert.equal(read.value.what, WHAT_LINE);
  assert.equal(recordBody(read.value, 'line-1').what, WHAT_LINE, 'the record’s body says the box');
  const none = expenseInput(DRAFT, 'UTC', NOW);
  if (!none.ok) return assert.fail('none');
  assert.equal(recordBody(none.value, 'line-1').what, null, 'a blank box says none');
  assert.ok(code(EXPENSE_FORM).includes("case 'what': return <ColumnBox column=\"what\" value={draft.what} onChange={set('what')} />;"), 'its box is the column’s one box');
});

test('P1-W11e THE PASTE’s two drafts say their what — the record’s draft the row’s What, "+ expense"’s blank as its NOTES is, the row’s what riding the one-off’s record beside its notes (RECWHAT-01 (2026-12-05) (2/2) — in (1/2) both drafts said none and the two heads left WHAT out, as they leave STARS out)', () => {
  const p = code(PASTE);
  assert.ok(p.includes("notes: happened.notes === null ? '' : happened.notes, what: happened.what === null ? '' : happened.what }, stop.address,"), 'the record’s draft — the row’s What'); // RECWHAT-01 (2026-12-05) (2/2): `what: '' }` in (1/2)
  assert.ok(p.includes("notes: '', what: '', recurring: 'one-time', frequency: '',"), '"+ expense"’s draft — blank, as NOTES');
  assert.ok(code(PASTE_SAVE).includes('{ ...recordBody(values, lineId), notes: write.notes, what: write.what }'), 'the one-off’s record carries the row’s what with its notes'); // RECWHAT-01 (2026-12-05) (2/2)
  assert.match(p, /const RECORD_HEADS: Readonly<Record<Exclude<RecordField, 'stars' \| 'minutes'>, PasteHead>> = \{ went: 'Start Date', actual: 'Total \(USD\)', note: 'Items', notes: 'Notes', what: 'What' \};/); // RECWHAT-01 (2026-12-05) (2/2): `| 'what'` in the Exclude and no `what` in (1/2)
  assert.match(p, /why: 'Why', notes: 'Notes', what: 'What',/, 'EXPENSE_HEADS: WHAT’s box under the What column'); // RECWHAT-01 (2026-12-05) (2/2): `| 'what'` in its Exclude in (1/2)
});

test('P1-W11f the one writer’s body: StopBody says its what on the line that says the note and the notes — :39, the line the registry cites, unmoved; no body literal in a sender names the notes and then the minutes without its what', () => {
  const w = linesOf(WRITES);
  assert.equal(w.length, 60);
  assert.match(w[27], /^\s*readonly note: string \| null; readonly notes: string \| null; readonly what: string \| null;\s*$/);
  assert.match(w[37], /^export async function setStopRecord\(values: StopBody\): Promise<StopAnswer> \{$/, ':38 — the writer, where it stood');
  for (const file of [RULES, CARD_FORM]) assert.equal((code(file).match(/\bnotes: [^,{}]+, actual_minutes\b/g) ?? []).length, 0, `${file}: every body names its what between`);
});

// ── PART 1 · W12 "+ EXPENSE": THE FORM ───────────────────────────────────────

test('P1-W12 "+ expense": twenty-six boxes — WHAT the last, after NOTES, its own head word, blank to start; refused for a charge and for a stop ahead in NOTES’ words with its own name, then a control character, then its length', () => {
  assert.equal(EXPENSE_FIELDS.length, 26);
  assert.deepEqual(EXPENSE_FIELDS.slice(-2), ['notes', 'what']);
  assert.equal(EXPENSE_FIELD_WORDS.what, 'Description'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(EXPENSE_FIELD_WORDS.what, headWordOf('what'));
  assert.equal(EMPTY_EXPENSE.what, '');
  const refusedOf = (over: Partial<ExpenseDraft>): unknown => expenseInput({ ...DRAFT, ...over }, 'UTC', NOW);
  assert.deepEqual(refusedOf({ time: '', actual: '', what: WHAT_LINE }), { ok: false, field: 'what', message: chargeFieldWords('what') }, 'a charge on its date');
  assert.deepEqual(refusedOf({ day: '2027-03-09', actual: '', what: WHAT_LINE }), { ok: false, field: 'what', message: aheadFieldWords('what') }, 'a stop still ahead');
  assert.deepEqual(refusedOf({ what: 'fixed\u0007 it' }), { ok: false, field: 'what', message: WHAT_CONTROL_WORDS });
  assert.deepEqual(refusedOf({ what: 'w'.repeat(WHAT_MAX + 1) }), { ok: false, field: 'what', message: WHAT_LONG_WORDS });
  assert.ok(expenseInput({ ...DRAFT, what: 'w'.repeat(WHAT_MAX) }, 'UTC', NOW).ok, '2,000 is allowed');
  assert.deepEqual([chargeFieldWords('what'), aheadFieldWords('what')], [chargeFieldWords('notes').replace(/^Reflection/, 'Description'), aheadFieldWords('notes').replace(/^Reflection/, 'Description')], 'NOTES’ words, its own name'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(WHAT_LONG_WORDS, 'Description is at most 2000 characters'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(WHAT_CONTROL_WORDS, 'Description holds a control character — type it again without it'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The box: the column's one box, labelled by its head word.
  assert.ok(code(COLUMN_BOX).includes("case 'what': return <input type=\"text\" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.what} className={box} data-ledger-expense-box=\"what\" {...keys} />;"));
  assert.equal(linesOf(EXPENSE_FORM).length, 308);
});

test('P1-W12b the record form’s rule: seven fields — WHAT the last, its own head word; refused for a control character and for its length, by name; never required', async () => {
  assert.deepEqual([...RECORD_FIELDS], ['went', 'actual', 'stars', 'minutes', 'note', 'notes', 'what']);
  assert.equal(RECORD_FIELD_WORDS.what, 'Description'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const a = await ANSWER;
  const lunch = rowOf(a, 'Lunch', true);
  const entry = takenOf(a, lunch);
  const draft = rowDraftOf(lunch, entry.held);
  assert.deepEqual(recordInput({ ...draft, what: 'a\u0000b' }, lunch.address, entry, NOW), { ok: false, field: 'what', message: WHAT_CONTROL_WORDS });
  assert.deepEqual(recordInput({ ...draft, what: 'w'.repeat(WHAT_MAX + 1) }, lunch.address, entry, NOW), { ok: false, field: 'what', message: WHAT_LONG_WORDS });
  assert.ok(recordInput({ ...draft, what: '' }, lunch.address, entry, NOW).ok, 'never required');
});

// ── PART 1 · W13 NOT THE BLOG (rule 10) ──────────────────────────────────────

test('P1-W13 THE BLOG — WHAT and NOTES are among the twenty-one facts a row hands its page, and no card gathers them (ITIN-01, 2026-12-20: “and drawn on its day once more” until then — the page’s own words, of files RECWHAT-01 never changed, are unpinned here (PINS-01)) — MYWORDS-01 (2026-12-08): each row that holds a record drew them on its day, in its own words (drawn nowhere from DAYS-03, 2026-12-07, the day row cards gone; on a day row’s card alone again, never for a cost row, until then; DAYNOTES-01, 2026-12-05, by the owner’s word: WHAT was not one of the nineteen, and liveStops.ts untouched, until then)', async () => { // FOCUS-01 (2026-12-06): the two cards gather them too; “drawn on a day row’s card alone” until then // SUMMARY-02 (2026-12-06): FOCUS-01's two cards are gone — drawn on a day row's card alone again; “— and gathered from day rows into the stop’s two cards” until then
  assert.equal(LIVE_STOP_FACTS.length, 21); // DAYNOTES-01 (2026-12-05): 21 — 19 until then
  assert.deepEqual(LIVE_STOP_FACTS.slice(-2), ['notes', 'what']); // DAYNOTES-01 (2026-12-05): both among them, last — neither until then
  // BLOG-01 (2026-12-20): liveStops.ts by its count of lines (771, as PASTLIVE-01 left it) — a file RECWHAT-01 never changed (its header: liveStops.ts is not touched), so removed, not re-pointed (PINS-01)
  assert.match(code(LIVE), /\bwhat: row\.what,/, 'it hands the what, as the sheet holds it'); // DAYNOTES-01 (2026-12-05): it read no what until then
  // His lived trip, the first day's brunch recorded with a what.
  const plans: Plan[] = LIVED.map((p) => (p.id === 'brunch-2027-03-04' && p.record !== undefined ? { ...p, record: { ...p.record, what: WHAT_LINE } } : p));
  assert.equal(plans.filter((p) => p.record?.what === WHAT_LINE).length, 1);
  const sheet = await sheetOf(plans, '2027-03-06');
  assert.equal(sheet.filter((r) => r.what === WHAT_LINE).length, 1, 'the sheet row holds it');
  const answer = liveStopsOf(sheet, TYPED, { today: '2027-03-06', readAt: readAtOf('2027-03-06') });
  const handed: Record<string, unknown>[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (typeof value !== 'object' || value === null) return;
    const o = value as Record<string, unknown>;
    if ('went' in o && 'kind' in o && 'day' in o) handed.push(o);
    Object.values(o).forEach(walk);
  };
  walk(answer);
  const brunch = handed.filter((r) => r.kind === 'Brunch' && r.day === '2027-03-04');
  assert.equal(brunch.length >= 1, true, 'the row was handed over');
  for (const row of handed) assert.deepEqual(Object.keys(row).sort(), [...LIVE_STOP_FACTS, ...LIVE_STOP_SAID].sort(), 'its facts and the three it says'); // DAYNOTES-01 (2026-12-05): the what among the facts — '… — no what' until then
  assert.ok(brunch.every((r) => r.what === WHAT_LINE), 'the day row hands its what'); // DAYNOTES-01 (2026-12-05): handed now — 'the what is nowhere in the public answer' until then
  const markup = renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones)
  // ITIN-01 (2026-12-20): the what line drawn once on its day, under LIVE_WHAT_LABEL, and WHAT_LINE once in the page — the rendered live page (LiveStopView.tsx, LiveStopJournal.tsx, liveStopWords.ts), files RECWHAT-01 never changed, so removed, not re-pointed (PINS-01)
  assert.ok(!markup.includes('ts-live-said-entry') && !markup.includes('data-live-said-card'), 'no card gathers it'); // FOCUS-01 (2026-12-06) // SUMMARY-02 (2026-12-06): the focus card that drew it as typed is gone — the stop's cards are its published summaries (summary02.test.ts); 'in The focus, as typed' until then
  assert.ok(!markup.includes('ts-live-stop__said') && !markup.includes('data-live-said'), 'no said line and no card'); // DAYS-03 (2026-12-07): `<p class="ts-live-stop__said" data-live-said="what">…${LIVE_WHAT_LABEL}…${WHAT_LINE}</p>`, 'on its day row’s card, under its label', until then // DAYNOTES-01 (2026-12-05)
});

// ── PART 2 · THE PASTE READS WHAT ────────────────────────────────────────────

const TAB = '\t';
type Typed = Readonly<Record<string, string>>;
/** The sheet's head words a paste here carries — the Notes' neighbours and the money; `What` only where a test hands it. */
const HEADS = ['Start Date', 'Start Time', 'End Time', 'Location', 'Category', 'Entity', 'Type', 'Items', 'Notes', 'Vendor', 'Total (USD)', 'Budget (USD)'] as const;
const WITH_WHAT = ['Start Date', 'Start Time', 'End Time', 'Location', 'Category', 'Entity', 'Type', 'Items', 'Notes', 'What', 'Vendor', 'Total (USD)', 'Budget (USD)'] as const;
const sheetText = (rows: readonly Typed[], heads: readonly string[]): string => [heads.join(TAB), ...rows.map((row) => heads.map((head) => row[head] ?? '').join(TAB))].join('\n');
const pasteOf = (rows: readonly Typed[], heads: readonly string[] = WITH_WHAT): Paste => {
  const read = readPaste(sheetText(rows, heads));
  if (!read.ok) return assert.fail(`refused: ${read.words}`);
  return read.value;
};
async function contextOf(): Promise<PasteContext> {
  const a = await ANSWER;
  return {
    books: [{ id: 'B', name: 'Lark Shop', entityType: 'sole_prop' }, { id: 'P', name: 'Personal', entityType: 'personal' }], sheet: a.sheet, recording: a.recording,
    charts: { P: [{ id: 'acct-P-9500', code: '9500', name: 'Trip Meals' }, { id: 'acct-P-9600', code: '9600', name: 'Trip Rides' }, { id: 'acct-P-9960', code: '9960', name: 'Trip Outings' }], B: [{ id: 'acct-B-9500', code: '9500', name: 'Client Meals' }] },
    subAccounts: { P: [], B: [] },
    vendors: [{ id: 'v-tin-kettle-cafe', vendor_name: 'Tin Kettle Cafe', entity_id: 'P', instagram_tag: null }, { id: 'v-blue-gull-noodles', vendor_name: 'Blue Gull Noodles', entity_id: 'P', instagram_tag: null }],
    zone: 'UTC', now: NOW,
  };
}
const ON_PLAN = (plan: string): PastePick => ({ kind: 'plan', plan });
const ONE_OFF = (code: string): PastePick => ({ kind: 'oneOff', code });
/** A paste placed, every row's kind given the one pick: its placements, the table, and what it writes. */
async function placedOf(rows: readonly Typed[], pick: PastePick, heads: readonly string[] = WITH_WHAT) {
  const paste = pasteOf(rows, heads);
  const picks: Record<string, PastePick> = {};
  for (const row of paste.rows) if (row.kind === 'read') picks[kindKeyOf(row.cells)] = pick;
  const placements = placePaste(paste, picks, await contextOf());
  return { paste, placements, shown: pasteShown(paste, placements), writes: pasteWritesOf(paste.rows, placements) };
}
const onStop = (placement: PastePlacement): Extract<PastePlacement, { readonly kind: 'plan' }> => {
  if (placement.kind !== 'plan') return assert.fail(`placed: ${placement.kind}${placement.kind === 'refused' ? ` — ${placement.head}: ${placement.why}` : ''}`);
  return placement;
};
const oneOff = (placement: PastePlacement): Extract<PastePlacement, { readonly kind: 'oneOff' }> => {
  if (placement.kind !== 'oneOff') return assert.fail(`placed: ${placement.kind}${placement.kind === 'refused' ? ` — ${placement.head}: ${placement.why}` : ''}`);
  return placement;
};
/** Stand-in writers: each answers as its route would, and every call is kept. */
function recorder() {
  const calls: (readonly [string, unknown])[] = [];
  const ok = <T>(value: T) => ({ ok: true as const, value });
  const writers: PasteWriters = {
    createOneOff: async (body) => { calls.push(['createOneOff', body]); return ok({ routineId: 'rt-1' }); },
    readOneOffLine: async (routineId) => { calls.push(['readOneOffLine', routineId]); return ok({ lineId: `line-of-${routineId}` }); },
    setLineMinutes: async (lineId) => { calls.push(['setLineMinutes', lineId]); return ok(null); },
    addVendor: async (entityId, name) => { calls.push(['addVendor', [entityId, name]]); return ok({ vendorId: 'v-new-1' }); },
    setVendor: async (body) => { calls.push(['setVendor', body]); return ok({ outcome: 'set' as const }); },
    setVendorTag: async (vendorId, tag) => { calls.push(['setVendorTag', [vendorId, tag]]); return ok(null); },
    addSubAccount: async (accountId, name) => { calls.push(['addSubAccount', [accountId, name]]); return ok(null); },
    setRecord: async (body) => { calls.push(['setRecord', body]); return { ok: true }; },
  };
  return { calls, writers };
}
const WALK: Typed = { 'Start Date': '3/4/27', Category: 'Trip Outings', Entity: 'Personal', Type: 'Walk', Notes: 'calm water', 'Total (USD)': '4.00' };
const SUPPER: Typed = { 'Start Date': '3/4/27', 'Start Time': '7:00 PM', Category: 'Trip Meals', Entity: 'Personal', Type: 'Supper', Notes: 'by the harbor', 'Total (USD)': '14', 'Budget (USD)': '15' };

test('P2-W1 the heads: eighteen — What after Notes, never required; a sheet with it reads its cell as the Notes are read: cleaned, a blank none; a control character or 2,001 characters refuse the row on What, by its own words', () => {
  assert.deepEqual([...PASTE_READ_HEADS], ['Start Date', 'Start Time', 'End Time', 'Location', 'Category', 'Entity', 'Type', 'Items', 'Notes', 'What', 'Vendor', 'Instagram Tag', 'Booked Via', 'Booked Via Instagram Tag', 'Why', 'Total (USD)', 'Budget (USD)', 'Days']);
  assert.ok(!PASTE_REQUIRED_HEADS.includes('What'), 'never required');
  const read = pasteOf([{ ...WALK, What: '  fixed   the ferry    timetable ' }]); // a tab is the paste's own cell edge — spaces here
  assert.deepEqual(read.unknown, [], 'What is one of the sheet’s columns now');
  const row = read.rows[0];
  if (row.kind !== 'read') return assert.fail(row.kind);
  assert.deepEqual([row.typed.what, row.cells.what, row.cells.notes], [WHAT_LINE, WHAT_LINE, 'calm water'], 'cleaned as the Notes are — and beside them');
  const blank = pasteOf([{ ...WALK, What: '   ' }]).rows[0];
  assert.ok(blank.kind === 'read' && blank.cells.what === null, 'a blank cell is none');
  const refusedOn = (what: string) => { const r = pasteOf([{ ...WALK, What: what }]).rows[0]; return r.kind === 'refused' ? [r.head, r.why] : r.kind; };
  assert.deepEqual(refusedOn('fixed\u0007 it'), ['What', WHAT_CELL_CONTROL_WORDS]);
  assert.deepEqual(refusedOn('w'.repeat(WHAT_MAX + 1)), ['What', WHAT_CELL_LONG_WORDS]);
  assert.equal(refusedOn('w'.repeat(WHAT_MAX)), 'read', '2,000 is allowed');
  assert.deepEqual([WHAT_CELL_CONTROL_WORDS, WHAT_CELL_LONG_WORDS], ['What holds a control character', 'What is at most 2000 characters on a row']);
});

test('P2-W2 a sheet WITHOUT the column reads as it did in Part 1: it places, shows and writes as the same sheet with a blank What column — every record’s what none — and YOUR SHEET stays eleven columns', async () => {
  const rows: Typed[] = [WALK, { ...WALK, 'Total (USD)': '' }, { 'Start Date': '3/8/27', Category: 'Trip Rides', Entity: 'Personal', Type: 'Ferry', Notes: 'top deck', 'Total (USD)': '15' }, { 'Start Date': '3/4/27', Category: 'Trip Meals', Entity: 'Personal', Type: 'Lunch', 'Total (USD)': '9.00' }];
  const picks: PastePick[] = [ON_PLAN('Walk'), ON_PLAN('Walk'), ON_PLAN('Ferry'), ON_PLAN('Lunch')];
  for (const [i, row] of rows.entries()) {
    const without = await placedOf([row], picks[i], HEADS);
    const blank = await placedOf([{ ...row, What: '' }], picks[i], WITH_WHAT);
    assert.deepEqual([without.placements, without.shown, without.writes], [blank.placements, blank.shown, blank.writes], `row ${i + 1}: no column is a blank column`);
    assert.equal(without.shown[0].yours.length, 11, 'YOUR SHEET’s eleven cells');
  }
  assert.equal(YOUR_SHEET_COLUMNS.length, 11);
  assert.ok(!YOUR_SHEET_COLUMNS.some((c) => c.head === 'WHAT'));
  // Part 1's words, as they were: the Notes said where a row makes no record, nothing of a What it does not carry.
  const went = onStop((await placedOf([WALK], ON_PLAN('Walk'), HEADS)).placements[0]);
  assert.deepEqual([went.happened, went.notWritten, went.record?.what], [{ kind: 'went', cents: 400, items: null, notes: 'calm water', what: null }, [], null]);
  assert.deepEqual(onStop((await placedOf([{ ...WALK, 'Total (USD)': '' }], ON_PLAN('Walk'), HEADS)).placements[0]).notWritten, [NOTES_NO_TOTAL_WORDS]);
  assert.deepEqual(onStop((await placedOf([rows[2]], ON_PLAN('Ferry'), HEADS)).placements[0]).notWritten, [TOTAL_AHEAD_WORDS, NOTES_AHEAD_WORDS]);
  assert.deepEqual(onStop((await placedOf([rows[3]], ON_PLAN('Lunch'), HEADS)).placements[0]).notWritten, [], 'a record that says what the row says is quiet');
  // A record that holds a what, under a row with no What: kept, and said — as a record that holds notes is under a row with no Notes.
  const kettle: Typed = { 'Start Date': '3/4/27', Category: 'Trip Meals', Entity: 'Personal', Type: 'Breakfast', Items: 'eggs on rye', Notes: KETTLE_NOTES, 'Total (USD)': '11.50' };
  const held = onStop((await placedOf([kettle], ON_PLAN('Breakfast'), HEADS)).placements[0]);
  assert.deepEqual([held.happened, held.record, held.notWritten], [{ kind: 'recorded' }, null, [RECORDED_NOT_WRITTEN_WORDS]]);
});

test('P2-W3 a What on a row that records rides its record exactly where the Notes do: on a stop that stands, the record form’s own body; on a new one-off, its write and the record the save sends', async () => {
  const onPlan = onStop((await placedOf([{ ...WALK, What: WHAT_LINE }], ON_PLAN('Walk'))).placements[0]);
  assert.deepEqual(onPlan.happened, { kind: 'went', cents: 400, items: null, notes: 'calm water', what: WHAT_LINE });
  assert.deepEqual([onPlan.record?.notes, onPlan.record?.what, onPlan.notWritten], ['calm water', WHAT_LINE, []]);
  const placed = await placedOf([{ ...SUPPER, What: 'checked the tide tables' }], ONE_OFF('9500'));
  const made = oneOff(placed.placements[0]);
  assert.deepEqual([made.happened, made.values.what, made.values.notes], [{ kind: 'went', cents: 1400, items: null, notes: 'by the harbor', what: 'checked the tide tables' }, null, null], '"+ expense"’s boxes blank — the row’s own ride the record');
  const write = placed.writes[0];
  assert.ok(write.kind === 'oneOff' && write.what === 'checked the tide tables' && write.notes === 'by the harbor');
  const { calls, writers } = recorder();
  const outcomes = await runPaste(placed.writes, writers, () => undefined, []);
  assert.equal(outcomes[0].state, 'written');
  const records = calls.filter((c) => c[0] === 'setRecord').map((c) => c[1] as Record<string, unknown>);
  assert.equal(records.length, 1);
  assert.deepEqual([records[0].notes, records[0].what, records[0].outcome], ['by the harbor', 'checked the tide tables', 'done']);
});

test('P2-W4 where a row’s Notes are said and not written, its What is said the same way by its own head word: a charge, a stop still ahead, a row with no Total (USD), a stop already recorded — and a record that says the row’s What is quiet', async () => {
  // A charge on its date — a new one-off with no Start Time.
  const charge = oneOff((await placedOf([{ 'Start Date': '3/5/27', Category: 'Trip Outings', Entity: 'Personal', Type: 'Harbor Map', Notes: 'two days', What: WHAT_LINE, 'Total (USD)': '5', 'Budget (USD)': '5' }], ONE_OFF('9960'))).placements[0]);
  assert.deepEqual([charge.happened, charge.notWritten], [{ kind: 'not recorded' }, [CHARGE_TOTAL_WORDS, CHARGE_NOTES_WORDS, CHARGE_WHAT_WORDS]]);
  // A stop still ahead.
  const ahead = onStop((await placedOf([{ 'Start Date': '3/8/27', Category: 'Trip Rides', Entity: 'Personal', Type: 'Ferry', Notes: 'top deck', What: WHAT_LINE, 'Total (USD)': '15' }], ON_PLAN('Ferry'))).placements[0]);
  assert.deepEqual([ahead.happened, ahead.record, ahead.notWritten], [{ kind: 'planned' }, null, [TOTAL_AHEAD_WORDS, NOTES_AHEAD_WORDS, WHAT_AHEAD_WORDS]]);
  // A row with no Total (USD).
  const noTotal = onStop((await placedOf([{ ...WALK, 'Total (USD)': '', What: WHAT_LINE }], ON_PLAN('Walk'))).placements[0]);
  assert.deepEqual([noTotal.happened, noTotal.record, noTotal.notWritten], [{ kind: 'not recorded' }, null, [NOTES_NO_TOTAL_WORDS, WHAT_NO_TOTAL_WORDS]]);
  const whatAlone = onStop((await placedOf([{ ...WALK, 'Total (USD)': '', Notes: '', What: WHAT_LINE }], ON_PLAN('Walk'))).placements[0]);
  assert.deepEqual(whatAlone.notWritten, [WHAT_NO_TOTAL_WORDS], 'a What alone is said alone');
  // A stop already recorded: its record kept; a What typed that it does not hold is said — and the record never written.
  const lunch = await placedOf([{ 'Start Date': '3/4/27', Category: 'Trip Meals', Entity: 'Personal', Type: 'Lunch', What: 'rebuilt the pier sign', 'Total (USD)': '9.00' }], ON_PLAN('Lunch'));
  const recorded = onStop(lunch.placements[0]);
  assert.deepEqual([recorded.happened, recorded.record, recorded.notWritten], [{ kind: 'recorded' }, null, [RECORDED_NOT_WRITTEN_WORDS]]);
  assert.equal(lunch.writes.length, 0, 'nothing written over it');
  assert.equal(RECORDED_NOT_WRITTEN_WORDS, 'Total (USD), Items, Notes, What — not written: this stop is already recorded — the paste does not write over a record');
  // A record that says what the row says — its What among it — is quiet.
  const same = onStop((await placedOf([{ 'Start Date': '3/4/27', Category: 'Trip Meals', Entity: 'Personal', Type: 'Breakfast', Items: 'eggs on rye', Notes: KETTLE_NOTES, What: WHAT_LINE, 'Total (USD)': '11.50' }], ON_PLAN('Breakfast'))).placements[0]);
  assert.deepEqual([same.happened, same.notWritten], [{ kind: 'recorded' }, []]);
  assert.deepEqual([CHARGE_WHAT_WORDS, WHAT_AHEAD_WORDS, WHAT_NO_TOTAL_WORDS], [CHARGE_NOTES_WORDS.replace(/^Notes/, 'What').replace('notes sit on a record', 'what got done sits on a record'), NOTES_AHEAD_WORDS.replace(/^Notes/, 'What').replace('notes sit on its record', 'what got done sits on its record'), NOTES_NO_TOTAL_WORDS.replace(/^Notes/, 'What')], 'the Notes’ own sentences, by its own head word');
});

test('P2-W5 the two heads’ boxes: the record form’s WHAT and "+ expense"’s WHAT stand under the What column; neither is a box the paste never fills; YOUR SHEET is not widened', () => {
  const p = code(PASTE);
  assert.match(p, /const RECORD_HEADS: Readonly<Record<Exclude<RecordField, 'stars' \| 'minutes'>, PasteHead>> = \{ went: 'Start Date', actual: 'Total \(USD\)', note: 'Items', notes: 'Notes', what: 'What' \};/);
  assert.match(p, /const EXPENSE_HEADS: Readonly<Record<Exclude<ExpenseField, 'stars' \| 'endDate' \| 'recurring' \| 'frequency' \| 'coversFrom' \| 'coversTo' \| 'city' \| 'region' \| 'country'>, PasteHead>> = \{/);
  assert.match(p, /why: 'Why', notes: 'Notes', what: 'What',/);
  assert.match(p, /if \(field === 'stars' \|\| field === 'minutes'\) throw new Error\(`pasteRows: the record's rule refused/, 'the record’s never-filled boxes: STARS and LOGGED MIN alone');
  assert.match(p, /field === 'coversFrom' \|\| field === 'coversTo'\) throw new Error\(`pasteRows: "\+ expense"'s rule refused/, '"+ expense"’s: WHAT not among them');
  assert.equal(count(p, "cellOf('What')"), 1, 'read once');
  assert.ok(p.includes("typedCell(t.items), typedCell(t.notes), typedCell(t.total)]"), 'YOUR SHEET’s cells as they were — no WHAT');
});
