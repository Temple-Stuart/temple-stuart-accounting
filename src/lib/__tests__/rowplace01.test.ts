/**
 * ROWPLACE-01 (Alex, 2026-11-30) — EVERY ROW KEEPS ITS OWN CITY · REGION · COUNTRY; THE SHEET WRITES NO TRIP.
 *
 * PART 1 — the column and the routes: the one place rule (stay.ts readPlace — stayInput reads its place through it, its words unchanged);
 * operations_routines.place, its CHECK and its labelled backfill (the migration, the schema); the routines POST, the PATCH, the split and the
 * dated move's copies write it, each through the one rule.
 *
 * PART 2 — the sheet reads the row, and its cells write it: a recorded row's CITY · REGION · COUNTRY are its record's routine's place, a plan row's its
 * line's routine's (LedgerInput.places — every routine's, a missing one thrown by name); no trip is read, and the answer reads no stays. said.noPlace and
 * its words; rowPlaceInput, the row's own place rule; the three cells are plan cells — a one-off's write the routines PATCH { place }, a day of a
 * repeating plan asks which days (the split's change { place }; on its first day, the whole plan's PATCH); each reaches this row; the trip's cells
 * and their writer are gone.
 * PART 3 — "+ expense" and the paste write the row, and no trip: the draft's three place boxes, read by rowPlaceInput and sent in the one-off's
 * create; the form's trip — its read, TRIP ENDS, its step, its line — gone. The paste keeps each row's Trip Name (PasteTyped.trip): a new one-off
 * gets its place's three parts, a stop that stands keeps its own and another is said LAST (placeStandsWords), a name not read is said; the
 * paste's trips, their step, their writer and their words gone.
 *
 * The rules are pure and DRIVEN; the routes and the migration are anchored to their source with comments stripped (TEST-TRUTH-01).
 * Made-up places only ("Harbor Town, Norland", "Pine Cove, Lake District, Norland", "Gull Island, Norland"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import { PLACE_MAX, PLACE_TEXT_WORDS, placeParts, readPlace, stayInput } from '../operations/stay';
import { ROUTINE_CHANGE_KEYS, readSplit, splitColumns, type SplitAsk, type SplitPlanRow } from '../operations/splitDays';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import type { StopRecordRow } from '../operations/stopRecord';
import * as ledgerRule from '../operations/ledger';
import {
  CELL_REACH_WORDS, CHANGE_DAY_QUESTION, CHANGE_DAY_WORDS, DAY_CELLS, NO_PLAN_LINE_WORDS, PLACE_NEEDS_CITY_WORDS, PLAN_CELLS, REGION_NEEDS_COUNTRY_WORDS, REMOVE_DAYS_AFTER_WORDS,
  cellOpens, cellReachWords, dayCellAsk, headWordOf, ledgerOf, noPlaceWords, planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf, rowPlaceInput, rowPlaceOf,
  type LedgerEditingPlan, type LedgerInput, type LedgerRecordInput, type LedgerSheetRow, type RowPlaceBoxes,
} from '../operations/ledger';
import { taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { saveCell, saveDayCell, savePlanCell } from '../../components/workbench/operations/ledger/cellSaves';
import { EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, EXPENSE_STEPS, STEP_WORDS, expenseInput, oneOffBody, withNotTried, type ExpenseDraft } from '../operations/ledger';
import {
  PASTE_TRIP_HEAD, locationStandsWords, pasteKindsOf, placePaste, placeStandsWords, readPaste, tripNotWrittenWords, tripPlaceOf, type PasteContext, type PastePick,
} from '../operations/pasteRows';
import * as saveRule from '../operations/pasteSave';
import { PASTE_STEPS, PASTE_STEP_WORDS, pasteWritesOf, runPaste, saveWords } from '../operations/pasteSave';
import * as tripRule from '../operations/tripName';
import { readTripName } from '../operations/tripName';

const STAY = 'src/lib/operations/stay.ts';
const MIGRATION_DIR = '20261130120000_rowplace_01_routine_place';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const POST_ROUTE = 'src/app/api/operations/routines/route.ts';
const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const MOVE_ROUTE = 'src/app/api/operations/routines/move/route.ts';
const SPLIT = 'src/lib/operations/splitDays.ts';
const TYPES = 'src/components/workbench/operations/routines/types.ts';
const SHEET_RULES = 'src/lib/operations/ledger.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const PASTE_RULE = 'src/lib/operations/pasteRows.ts';
const SAVE_RULE = 'src/lib/operations/pasteSave.ts';
const LEAF = 'src/components/workbench/operations/ledger/PasteRows.tsx';
const TRIP_RULE = 'src/lib/operations/tripName.ts';
const COLUMN_BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const STAY_BAR = 'src/components/workbench/operations/stays/StayBar.tsx';

const HARBOR = 'Harbor Town, Norland';
const PINE = 'Pine Cove, Lake District, Norland';
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
const flat = (s: string): string => s.trim().replace(/\s+/g, ' ');

function inOrder(text: string, parts: readonly string[], message: string): void {
  let at = -1;
  for (const part of parts) {
    const next = text.indexOf(part, at + 1);
    assert.notEqual(next, -1, `${message}: ${JSON.stringify(part.slice(0, 90))} — missing, or out of order`);
    at = next;
  }
}

// ── PART 1 · A · THE ONE PLACE RULE ─────────────────────────────────────────

test('P1-A1 readPlace: none for null, absent and blank; a place read as cleanPlace reads it; control characters and 81 characters refused in stayInput’s own words; anything else refused by name', () => {
  for (const none of [null, undefined, '', '   ', ' \t\n ']) assert.deepEqual(readPlace(none), { ok: true, place: null }, JSON.stringify(none));
  assert.deepEqual(readPlace(`  Harbor   Town,  Norland `), { ok: true, place: HARBOR }, 'trimmed, inner spaces one');
  assert.deepEqual(readPlace(PINE), { ok: true, place: PINE });
  assert.deepEqual(readPlace('Gull\u0001Island'), { ok: false, message: 'control characters are not a place' });
  assert.deepEqual(readPlace('Gull\u007fIsland'), { ok: false, message: 'control characters are not a place' });
  assert.equal(PLACE_MAX, 80);
  assert.deepEqual(readPlace('g'.repeat(81)), { ok: false, message: 'at most 80 characters (81 given)' });
  assert.deepEqual(readPlace('g'.repeat(80)), { ok: true, place: 'g'.repeat(80) }, '80, taken');
  for (const bad of [7, true, ['Harbor Town'], { city: 'Harbor Town' }]) assert.deepEqual(readPlace(bad), { ok: false, message: PLACE_TEXT_WORDS }, JSON.stringify(bad));
  assert.equal(PLACE_TEXT_WORDS, 'a place is text — or null, or blank, for none');
});

test('P1-A2 stayInput reads its place through readPlace — every word of it unchanged; a blank is no stay’s place', () => {
  const day = { starts_on: '2027-03-01', ends_on: '2027-03-04' };
  assert.deepEqual(stayInput({ place: `  Harbor   Town,  Norland `, ...day }), { ok: true, value: { place: HARBOR, startsOn: '2027-03-01', endsOn: '2027-03-04' } });
  assert.deepEqual(stayInput({ place: 7, ...day }), { ok: false, field: 'place', message: 'required (a string — the place as you name it)' });
  assert.deepEqual(stayInput({ ...day }), { ok: false, field: 'place', message: 'required (a string — the place as you name it)' });
  assert.deepEqual(stayInput({ place: '   ', ...day }), { ok: false, field: 'place', message: 'required (a blank is no place)' });
  assert.deepEqual(stayInput({ place: 'Gull\u0000Island', ...day }), { ok: false, field: 'place', message: 'control characters are not a place' });
  assert.deepEqual(stayInput({ place: 'g'.repeat(81), ...day }), { ok: false, field: 'place', message: 'at most 80 characters (81 given)' });
  const body = code(STAY).slice(code(STAY).indexOf('export function stayInput('));
  inOrder(body, ["if (typeof b.place !== 'string')", 'const read = readPlace(b.place);', "if (!read.ok) return { ok: false, field: 'place', message: read.message };", "if (read.place === null) return { ok: false, field: 'place', message: 'required (a blank is no place)' };"], 'stayInput, through the one rule');
  assert.equal((code(STAY).match(/control characters are not a place/g) ?? []).length, 1, 'the words stand once — in the one rule');
});

// ── PART 1 · B · THE MIGRATION AND THE SCHEMA ───────────────────────────────

test('P1-B1 the migration holds HARD GATE 1’s three statements and no other — the column, its CHECK, its labelled backfill; it is the newest; authored, not applied', () => {
  const statements = code(MIGRATION).split(';').map(flat).filter(Boolean);
  assert.deepEqual(statements, [
    'ALTER TABLE "operations_routines" ADD COLUMN "place" VARCHAR(80)',
    'ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_place_not_blank" CHECK ("place" IS NULL OR length(btrim("place")) > 0)',
    'UPDATE "operations_routines" r SET "place" = s."place" FROM "operations_stays" s WHERE s."user_id" = r."user_id" AND r."start_date" >= s."starts_on" AND r."start_date" <= s."ends_on"',
  ]);
  const header = comments(MIGRATION);
  for (const words of ['THE LABELLED BACKFILL', 'its own user\'s trip', 'NULL: never a guessed place', 'no trip is changed or deleted', 'AUTHORED, NOT APPLIED']) assert.ok(header.includes(words), words);
  assert.doesNotMatch(code(MIGRATION), /DELETE|INSERT|CREATE (INDEX|TRIGGER|TYPE)|ADD VALUE|"operations_stays" SET/i, 'no other write; no index, trigger or enum value');
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.equal(dirs[dirs.length - 13], MIGRATION_DIR, 'twelve before the newest (ITEMS-01, VIA-01, PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, DAYS-01, SPLIT-01, FIXED-01, HOST-01, then HOST-02, followed)'); // HOST-02 (2026-12-18): its migration, 20261218130000_host_02_hosting_audit_types, is the newest now — `dirs[dirs.length - 12]`, 'eleven before the newest (… then HOST-01, followed)', until then. HOST-01 (2026-12-18): its migration, 20261218120000_host_01_hosted_events, is the newest now — `dirs[dirs.length - 11]`, 'ten before the newest (… then FIXED-01, followed)', until then. FIXED-01 (2026-12-10): its migration, 20261210140000_fixed_01_location_fixed, is the newest now — `dirs[dirs.length - 10]`, 'nine before the newest (… then SPLIT-01, followed)', until then. SPLIT-01 (2026-12-08): its migration, 20261208150000_split_01_link_shares, is the newest now — `dirs[dirs.length - 9]`, 'eight before the newest (ITEMS-01, VIA-01, PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, then DAYS-01, followed)', until then. DAYS-01 (2026-12-07): its migration, 20261207130000_days_01_trip_stop_days, is the newest now — `dirs[dirs.length - 8]` until then. PLACES-01 (2026-12-07): its migration, 20261207120000_places_01_trip_stop_places, is the newest now — `dirs[dirs.length - 7]`, 'six before the newest (ITEMS-01, VIA-01, PLANWHY-01, RECWHAT-01, SUMMARY-01, then SUMMARY-02, followed)', until then. SUMMARY-02 (2026-12-06): its migration, 20261206130000_summary_02_why_checks, is the newest now — `dirs[dirs.length - 6]`, 'five before the newest (ITEMS-01, VIA-01, PLANWHY-01, RECWHAT-01, then SUMMARY-01, followed)', until then. SUMMARY-01 (2026-12-06): its migration, 20261206120000_summary_01_trip_stop_summaries, is the newest now — `dirs[dirs.length - 5]`, 'four before the newest (ITEMS-01, VIA-01, PLANWHY-01, then RECWHAT-01, followed)', until then. RECWHAT-01 (2026-12-05): its migration, 20261205120000_recwhat_01_record_what, is the newest now — `dirs[dirs.length - 4]`, 'three before the newest (ITEMS-01, VIA-01, then PLANWHY-01, followed)', until then. PLANWHY-01 (2026-12-04): its migration, 20261204120000_why_01_plan_why, is the newest now — `dirs[dirs.length - 3]`, 'two before the newest (ITEMS-01, then VIA-01, followed)', until then. VIA-01 (2026-11-30): its migration, 20261201130000_via_01_booked_via, is the newest now — `dirs[dirs.length - 2]`, 'one before the newest (ITEMS-01 followed)', until then. ITEMS-01 (2026-12-01): its migration, 20261201120000_items_01_line_items, is the newest now — `dirs[dirs.length - 1]`, 'the newest timestamped migration', until then
});

test('P1-B2 the schema declares place on operations_routines — VarChar(80), optional, directly after location_class; no line of the schema moves', () => {
  const schema = code(SCHEMA);
  const model = schema.slice(schema.indexOf('model operations_routines {'), schema.indexOf('@@map("operations_routines")'));
  assert.match(model, /\n\s*location_class\s+String\?\s+@db\.VarChar\(10\)\s*\n\s*place\s+String\?\s+@db\.VarChar\(80\)\s*\n/, 'directly after the Location');
  assert.match(comments(SCHEMA), /ROWPLACE-01 \(Alex, 2026-11-30\): the row's CITY · REGION · COUNTRY/);
  assert.equal(linesOf(SCHEMA).length, 4984, 'no line of the schema moved — its lines are cited (the registry, a deck): the field took the blank line before the relations'); // HOST-01 (2026-12-18): 4,984 — operations_hosted_events and operations_event_guests stand after the last model (:4919–:4984), and no other block gained a line (their foreign keys to users, operations_routines and operations_routine_steps are the migration's alone), so no cited line moved; 4,918 until then. DAYS-01 (2026-12-07): 4,918 — trip_stop_days stands where trip_stop_places stood, the last model (:4885–:4918), and the three lines it needed in other blocks were renamed in place (users' back-relation :901, the enum's value :3158, operations_ai_usage's back-relation :4256), so no cited line moved; 4,913 until then. PLACES-01 (2026-12-07): 4,913 — trip_stop_places stands after the last model (:4885–:4913), and each line it needed in another block took the nearest blank line below it (users' back-relation :901, the banner after it closing on :908; the enum's value :3158, audit_log's id on :3161; operations_ai_usage's back-relation :4256, its close on :4261), so no cited line moved; 4,884 until then. SUMMARY-01 (2026-12-06): 4,884 — trip_stop_summaries stands after the last model (:4849–:4884), and the three lines it needed in other blocks each took the blank line beside them (users' back-relation :900, its close on :901; the enum's value :3157, its close on :3158; operations_ai_usage's back-relation on :4255), so no cited line moved; 4,848 until then
});

// ── PART 1 · C · THE ROUTES ─────────────────────────────────────────────────

test('P1-C1 the POST: place read by the one rule beside the Location (absent, null or blank → none; a bad one a 400 on place in its words) and written at the create; ONEOFF-01’s venue read keeps its own name', () => {
  const r = code(POST_ROUTE);
  inOrder(r, [
    'const place = parsePlaceInput({ location: body.location, latitude: body.latitude, longitude: body.longitude });',
    'const locationClass = readLocationClass(body.location_class);',
    'const rowPlace = readPlace(body.place);',
    "return NextResponse.json({ error: 'Validation', field: 'place', message: rowPlace.message }, { status: 400 });",
    'const created = await tx.operations_routines.create({',
    'location_class: locationClass.value,',
    'place: rowPlace.place,',
  ], 'the read, its refusal, the write');
  assert.equal((r.match(/readPlace\(/g) ?? []).length, 1, 'read once');
  assert.match(linesOf(POST_ROUTE)[144], /^export async function POST\(request: NextRequest\) \{/, 'routines/route.ts:145 — the registry’s cite — did not move');
  assert.match(code(TYPES), /\n\s+place\?: string \| null;\n/, 'the body’s type names it');
  // What the POST writes for each body: the rule's answer.
  assert.deepEqual([readPlace(undefined), readPlace(null), readPlace(' '), readPlace(HARBOR)], [{ ok: true, place: null }, { ok: true, place: null }, { ok: true, place: null }, { ok: true, place: HARBOR }]);
});

test('P1-C2 the PATCH: sent → read by the one rule and written (null or blank clears it); not sent → untouched; the registry’s :188 and :945 did not move', () => {
  const r = code(PATCH_ROUTE);
  assert.ok(r.includes("if ('place' in body) { const rowPlace = readPlace(body.place); if (!rowPlace.ok) return NextResponse.json({ error: 'Validation', field: 'place', message: rowPlace.message }, { status: 400 }); data.place = rowPlace.place; }"), 'the guarded read and write');
  inOrder(r, ["if ('location_class' in body) {", 'data.location_class = locationClass.value;', "if ('place' in body) {"], 'beside the Location');
  assert.equal((r.match(/data\.place = /g) ?? []).length, 1, 'written once, only inside its guard');
  const lines = linesOf(PATCH_ROUTE);
  assert.equal(lines.length, 1007, 'the file keeps its length');
  assert.match(lines[187], /^export async function PATCH\(/);
  assert.match(lines[944], /^export async function DELETE\(/);
});

test('P1-C3 the split (ROW-02): the new routine carries the plan’s place, or the change’s — read by the one rule; null clears it; a bad one refused on place', () => {
  const RULE = 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
  const clock = (hhmm: string): Date => new Date(`1970-01-01T${hhmm}:00.000Z`);
  const plan: SplitPlanRow = { id: 'swim', schedule_rrule: RULE, role: 'place', start_time: clock('07:00'), end_time: clock('08:00'), location_class: 'travel', place: HARBOR, budget_amount: null, coa_code: null };
  const ask = (change: SplitAsk['change']): SplitAsk => ({ day: '2027-03-05', reach: 'day', change });
  const columns = (change: SplitAsk['change']) => splitColumns(plan, [], ask(change), {}, null);
  const carried = columns(null);
  assert.ok(carried.ok && carried.routine.place === HARBOR, 'the plan’s place carried');
  const changed = columns({ to: 'routine', body: { place: `  Pine   Cove, Lake District, Norland ` } });
  assert.ok(changed.ok && changed.routine.place === PINE, 'the change’s, read by the one rule');
  const cleared = columns({ to: 'routine', body: { place: null } });
  assert.ok(cleared.ok && cleared.routine.place === null, 'null clears it');
  assert.deepEqual(columns({ to: 'routine', body: { place: 'Gull\u0001Island' } }), { ok: false, status: 400, field: 'place', words: 'control characters are not a place' });
  assert.ok([...ROUTINE_CHANGE_KEYS].includes('place'), 'a split’s change may carry it');
  assert.deepEqual(readSplit({ day: '2027-03-05', reach: 'day', change: { to: 'routine', body: { place: PINE } } }), { ok: true, ask: { day: '2027-03-05', reach: 'day', change: { to: 'routine', body: { place: PINE } } } });
  assert.ok(code(PATCH_ROUTE).includes('location_class: columns.routine.location_class, place: columns.routine.place, created_by: userEmail,'), 'the split’s create writes it');
  assert.match(code(SPLIT), /let place = plan\.place;\n\s*if \('place' in body\) \{\n\s*const read = readPlace\(body\.place\);\n\s*if \(!read\.ok\) return refuse\('place', read\.message\);\n\s*place = read\.place;\n\s*\}/);
});

test('P1-C4 the dated move’s copies take the move’s new place when it names one, else none — the old city’s place stays with the old city, as its venue does', () => {
  const r = code(MOVE_ROUTE);
  const copy = r.slice(r.indexOf('const row = await tx.operations_routines.create({'), r.indexOf('include: { steps: true },', r.indexOf('const row = await tx.operations_routines.create({')));
  assert.match(copy, /location: null,\n\s*latitude: null,\n\s*longitude: null,\n(?:\s*\n)*\s*place: plan\.stay === null \? null : plan\.stay\.create\.place,\n/, 'the copy: no venue; the move’s place, or none');
  assert.ok(r.includes('opened = stayRowOf(await tx.operations_stays.create({ data: { user_id: user.id, place: plan.stay.create.place,'), 'the move’s own trip, as before');
  assert.doesNotMatch(r, /readPlace|place: from\.place/, 'the old routine’s place is not carried');
});

// ═══ PART 2 · THE SHEET READS THE ROW, AND ITS CELLS WRITE IT ═══════════════
// Made-up plans: a one-off ferry whose place is three parts, a one-off snack with none, a repeating shore walk from Thursday whose place is two
// parts (recorded on Thursday), and a record of a routine the loader no longer lists — the kiosk, with a place of its own.

const NBO = 'Africa/Nairobi'; // UTC+3 the year round
const THU = '2027-04-08';
const FRI = '2027-04-09';
/** Thursday 18:00 in the zone: the ferry and the walk's Thursday are past; the snack is ahead. */
const NOW = new Date('2027-04-08T15:00:00.000Z');
const GULL = 'Gull Island, Norland';
const atNbo = (day: string, clock: string): string => new Date(`${day}T${clock}:00.000+03:00`).toISOString();
const timeJson = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const plan = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: NBO, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
const PLANS: RoutinePlanInput[] = [
  plan({ id: 'ferry', name: 'Ferry · 2027-04-08 09:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=9;BYMINUTE=0', startDate: THU, endDate: THU, startTime: timeJson('09:00'), steps: [{ id: 'ferry-line', stepOrder: 1, budgetAmount: 30, coaCode: '6150', durationMinutes: null, timeOfDay: null }] }),
  plan({ id: 'snack', name: 'Snack · 2027-04-09 15:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0', startDate: FRI, endDate: FRI, startTime: timeJson('15:00'), steps: [{ id: 'snack-line', stepOrder: 1, budgetAmount: 4, coaCode: '6150', durationMinutes: null, timeOfDay: null }] }),
  plan({ id: 'walk', name: 'Shore Walk', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', startDate: THU, startTime: timeJson('07:00'), endTime: timeJson('08:00'), budgetAmount: 5, coaCode: '6200' }),
];
const ROLES = new Map(PLANS.map((r): [string, string] => [r.id, r.role]).concat([['kiosk', 'place']]));
const PLACES = new Map<string, string | null>([['ferry', PINE], ['snack', null], ['walk', HARBOR], ['kiosk', GULL]]);
const WORDS = new Map<string, RoutineWords>(PLANS.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: NBO, steps: new Map(r.steps.map((s) => [s.id, { activity: r.name.split(' · ')[0], timeOfDay: null }])) }]));
const record = (over: Partial<StopRecordRow> & { id: string; target_id: string; occurrence_at: string }): StopRecordRow => ({
  kind: 'routine', outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const stop = (routineId: string, routineName: string, r: StopRecordRow): LedgerRecordInput => ({ record: r, routineId, routineName, zone: NBO, role: 'place', activity: null, timeOfDay: null, durationMinutes: null });
const RECORDS: LedgerRecordInput[] = [
  stop('walk', 'Shore Walk', record({ id: 'r-walk', target_id: 'walk', occurrence_at: atNbo(THU, '07:00'), actual_cents: 500 })),
  stop('kiosk', 'Kiosk', record({ id: 'r-kiosk', target_id: 'kiosk', occurrence_at: atNbo(THU, '10:00'), actual_cents: 150 })),
];
const built = buildRoutineBudgetLines(PLANS, THU, FRI);
const opened = buildRoutineOpenLines(PLANS, THU, FRI);
const sheetInput = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: THU, to: FRI, now: NOW, records: RECORDS, links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(PLANS.map((r): [string, null] => [r.id, null])), once: new Map(PLANS.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(PLANS), schedules: routineSchedulesOf(PLANS),
  subAccounts: [], minutes: planMinutesOf(PLANS), vendors: [], places: PLACES,
  accounts: [{ entityId: 'P', code: '6150', name: 'Dining Out' }, { entityId: 'P', code: '6200', name: 'Sport' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
});
const sheet = ledgerOf(sheetInput());
/** The sheet's one row of a description on a day, recorded or not — or the test fails by name. */
const rowAt = (description: string, day: string, recorded: boolean): LedgerSheetRow => {
  const found = sheet.sheet.filter((r) => r.description === description && r.day === day && (r.id !== null) === recorded);
  assert.equal(found.length, 1, `one ${recorded ? 'recorded' : 'plan'} row ${description} on ${day}`);
  return found[0];
};
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => { const e = sheet.editing[row.key]; if (!e.plan) return assert.fail(`${row.key} has no plan`); return e; };
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };
const NONE: RowPlaceBoxes = { city: '', region: '', country: '' };
type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** A stand-in fetch: every request recorded, each answered in turn from the queue — and every answer queued is asked for. */
async function standIn<T>(queue: readonly (readonly [number, unknown])[], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  const left = [...queue];
  g.fetch = async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method ?? 'GET', body: init?.body === undefined ? null : JSON.parse(String(init.body)) });
    const next = left.shift();
    if (next === undefined) throw new Error(`no answer queued for ${url}`);
    return new Response(JSON.stringify(next[1]), { status: next[0], headers: { 'content-type': 'application/json' } });
  };
  try {
    const result = await run();
    assert.equal(left.length, 0, 'every queued answer was asked for');
    return { result, sent };
  } finally {
    g.fetch = real;
  }
}

// ── PART 2 · A · THE SHEET READS THE ROW (ruling 4) ─────────────────────────

test('P2-A1 a recorded row’s place is its record’s routine’s — with its plan or with none; a plan row’s is its line’s routine’s, split by placeParts, the same every day of a plan; null where the routine holds none — no trip is read', () => {
  assert.deepEqual(rowAt('Ferry', THU, false).place, { city: 'Pine Cove', region: 'Lake District', country: 'Norland' }, 'a plan row: its line’s routine’s, three parts');
  assert.equal(rowAt('Snack', FRI, false).place, null, 'a routine that holds none: null');
  assert.deepEqual(rowAt('Shore Walk', THU, true).place, { city: 'Harbor Town', region: null, country: 'Norland' }, 'a recorded row with its plan: its record’s routine’s, two parts');
  assert.deepEqual(rowAt('Shore Walk', FRI, false).place, rowAt('Shore Walk', THU, true).place, 'every day of the plan, the same place');
  assert.deepEqual(rowAt('Kiosk', THU, true).place, placeParts(GULL), 'a recorded row with no plan: its record’s routine’s');
  assert.equal(sheet.rows.find((r) => r.id === 'r-kiosk'), rowAt('Kiosk', THU, true), '`rows` holds the same row');
  // No trip is read: the input holds no stays — its key is `places`, every routine's own place.
  assert.equal('stays' in sheetInput(), false);
  const rules = code(SHEET_RULES);
  assert.match(rules, /readonly vendors: readonly LedgerVendorRow\[\];\n\s*readonly places: ReadonlyMap<string, string \| null>;\n\s*readonly lineItems: ReadonlyMap<string, string \| null>;\n\s*readonly accounts: readonly LedgerAccount\[\];/, 'LedgerInput: `places` where `stays` stood'); // ITEMS-01 (2026-12-01): `lineItems` after `places` — each active line's own ITEMS; `places` then `accounts` until then
  assert.doesNotMatch(rules, /input\.stays|readonly stays:/, 'no trip handed to the rule');
  assert.ok(rules.includes('const place = placeOf(r.routineId, key);') && rules.includes('place: placeOf(routineId, key),'), 'the recorded row by its record’s routine; the plan row by its line’s');
});

test('P2-A2 every routine a row is of is handed in — one that is not is the rule’s error, thrown by name; null is a value, never an absence; nothing defaults', () => {
  const without = (id: string) => new Map([...PLACES].filter(([routine]) => routine !== id));
  assert.match(thrown(() => ledgerOf(sheetInput({ places: without('walk') }))), /^ledger: row \S+ is of routine walk, whose place was not read$/);
  assert.match(thrown(() => ledgerOf(sheetInput({ places: without('ferry') }))), /^ledger: row line:ferry-line:\S+ is of routine ferry, whose place was not read$/, 'a plan row');
  assert.match(thrown(() => ledgerOf(sheetInput({ places: without('kiosk') }))), /^ledger: row routine:kiosk:\S+ is of routine kiosk, whose place was not read$/, 'a recorded row with no plan');
  const none = ledgerOf(sheetInput({ places: new Map([...PLACES.keys()].map((id): [string, null] => [id, null])) }));
  assert.deepEqual(none.sheet.map((r) => r.place), none.sheet.map(() => null), 'every routine null: every row none');
  assert.match(code(SHEET_RULES), /const placeOf = \(routineId: string, key: string\): PlaceParts \| null => \{\n\s*const place = input\.places\.get\(routineId\);\n\s*if \(place === undefined\) throw new Error\(`ledger: row \$\{key\} is of routine \$\{routineId\}, whose place was not read`\);\n\s*return place === null \? null : placeParts\(place\);\n\s*\};/);
  assert.doesNotMatch(code(SHEET_RULES), /input\.places\.get\([^)]*\) \?\?/, 'no default beside the read');
});

test('P2-A3 said.noPlace counts the rows the table lists with no place of their own — noStay is gone; its words name CITY', () => {
  assert.equal(sheet.said.noPlace, sheet.sheet.filter((r) => r.place === null).length);
  assert.equal(sheet.said.noPlace, 1, 'the snack’s row alone');
  assert.equal('noStay' in sheet.said, false);
  assert.deepEqual([noPlaceWords(0), noPlaceWords(1), noPlaceWords(4)], ['0 rows with no CITY', '1 row with no CITY', '4 rows with no CITY']);
  assert.equal(headWordOf('city'), 'CITY');
  assert.equal('noStayWords' in ledgerRule, false, 'noStayWords is gone');
  assert.match(code(SHEET_RULES), /noPlace: sheet\.filter\(\(row\) => row\.place === null\)\.length,/);
});

test('P2-A4 the answer reads each routine’s place with its role and its Location — the stays read is gone, eight reads; the registry’s :42 and :43 hold; over a stand-in client the row carries its routine’s place', async () => {
  const a = code(ANSWER);
  assert.ok(a.includes('db.operations_routines.findMany({ where: { user_id: userId }, select: { id: true, role: true, location_class: true, place: true, steps: { where: { is_active: true }, select: { id: true, items: true } } } }),'), 'the roles read selects place'); // ITEMS-01 (2026-12-01): and each active line's id and its own ITEMS, in the same read — `place: true } }` until then
  assert.ok(a.includes('places: new Map(roles.map((r): [string, string | null] => [r.id, r.place])),'), 'every routine’s place, handed to the rule');
  assert.doesNotMatch(a, /operations_stays|stayRowOf|stayRows|stays:/, 'no stays read, none handed in');
  assert.equal((a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 10, 'nine reads, and ALL’s one (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; 8 until then // HOST-03 (2026-12-18): ten — the caller's hosted events in the records' window joined the answer's reads (nine of its own, and ALL's one); 9 until then
  assert.match(a, /type Db = Pick<PrismaClient, 'entities' \| 'chart_of_accounts' \| 'chart_of_sub_accounts' \| 'operations_routines' \| 'planned_item_vendors' \| 'operations_stop_records' \| 'planned_item_links' \| 'operations_hosted_events'>;/); // HOST-03 (2026-12-18): and the caller's hosted events — the client's eighth table
  assert.equal(linesOf(ANSWER).length, 203, 'the file’s length — no line the registry cites moved'); // SHEET-04b (2026-12-02): 197 — ALL’s one read of the open-ended plans after its TO, at the foot (allSpanAsked); the two lines the registry cites, :42 and :43, unmoved; 185 until then // HOST-03 (2026-12-18): 203 — the hosted events' read in the Promise.all and its rows handed to ledgerOf, below :43; the two lines the registry cites, :42 and :43, unmoved; 197 until then
  assert.match(linesOf(ANSWER)[41], /start_time: true, end_time: true/, ':42');
  assert.match(linesOf(ANSWER)[42], /duration_minutes: true/, ':43');
  const RECORD_ROW = {
    id: 'rec-walk', routine_id: 'walk', step_id: null, occurrence_at: new Date(atNbo(THU, '07:00')), outcome: 'done', done_at: new Date(atNbo(THU, '07:40')), actual_cents: 500, rating: null, note: null, notes: null, what: null, actual_minutes: 40, // RECWHAT-01 (2026-12-05): the database's row holds a what — none here
    routine: { name: 'Shore Walk', timezone: NBO, role: 'place', start_time: new Date(timeJson('07:00')), end_time: new Date(timeJson('08:00')) }, step: null,
  };
  const answerWith = (routine: Record<string, unknown>) => {
    const tables: Readonly<Record<string, readonly unknown[]>> = { entities: [], chart_of_accounts: [], chart_of_sub_accounts: [], operations_routines: [{ ...routine, steps: [] }], planned_item_vendors: [], operations_stop_records: [RECORD_ROW], planned_item_links: [], operations_hosted_events: [] }; // ITEMS-01 (2026-12-01): and its active lines (none) — the roles read selects each one's id and own ITEMS; `[routine]` until then // HOST-03 (2026-12-18): and the caller's hosted events — the answer's ninth read; none here
    const db = Object.fromEntries(Object.keys(tables).map((t) => [t, { findMany: async () => [...tables[t]], findFirst: async () => (tables[t].length === 0 ? null : tables[t][0]) }])) as unknown as Parameters<typeof taskLedgerAnswerOf>[0];
    return taskLedgerAnswerOf(db, 'someone', { from: THU, to: THU }, NOW);
  };
  const placed = await answerWith({ id: 'walk', role: 'place', location_class: null, place: HARBOR });
  assert.deepEqual(placed.rows.map((r) => [r.id, r.place]), [['rec-walk', { city: 'Harbor Town', region: null, country: 'Norland' }]]);
  const bare = await answerWith({ id: 'walk', role: 'place', location_class: null, place: null });
  assert.deepEqual([bare.rows[0].place, bare.said.noPlace], [null, 1]);
  await assert.rejects(answerWith({ id: 'walk', role: 'place', location_class: null }), /ledger: row routine:walk:\S+ is of routine walk, whose place was not read/, 'a row read without its place: thrown by name, never printed blank');
});

// ── PART 2 · B · THE ROW'S OWN PLACE RULE (ruling 5) ─────────────────────────

test('P2-B1 rowPlaceInput: none typed is none; CITY blank with another typed, refused on CITY; REGION with no COUNTRY, refused on COUNTRY; then the parts joined, read by the one place rule — its words on CITY', () => {
  const read = (over: Partial<RowPlaceBoxes>) => rowPlaceInput({ ...NONE, ...over });
  assert.deepEqual(read({}), { kind: 'none' });
  assert.deepEqual(read({ city: '  ', region: ' ', country: '\t' }), { kind: 'none' }, 'blanks are none');
  assert.deepEqual(read({ country: 'Norland' }), { kind: 'refused', field: 'city', message: PLACE_NEEDS_CITY_WORDS });
  assert.deepEqual(read({ region: 'Lake District', country: 'Norland' }), { kind: 'refused', field: 'city', message: PLACE_NEEDS_CITY_WORDS });
  assert.deepEqual(read({ city: 'Pine Cove', region: 'Lake District' }), { kind: 'refused', field: 'country', message: REGION_NEEDS_COUNTRY_WORDS });
  assert.deepEqual(read({ city: ' Harbor   Town ', country: 'Norland ' }), { kind: 'place', place: HARBOR }, 'each box trimmed, its spaces one');
  assert.deepEqual(read({ city: 'Pine Cove', region: 'Lake District', country: 'Norland' }), { kind: 'place', place: PINE });
  assert.deepEqual(read({ city: 'Gull Island' }), { kind: 'place', place: 'Gull Island' }, 'a CITY alone');
  assert.deepEqual(read({ city: 'Gull\u0001Island' }), { kind: 'refused', field: 'city', message: 'control characters are not a place' }, 'the one place rule’s words, on CITY');
  assert.deepEqual(read({ city: 'g'.repeat(75), country: 'Norland' }), { kind: 'refused', field: 'city', message: 'at most 80 characters (84 given)' });
  assert.equal(PLACE_NEEDS_CITY_WORDS, 'a place starts with its CITY');
  assert.equal(REGION_NEEDS_COUNTRY_WORDS, 'REGION needs its COUNTRY — a place of two parts reads as a city and a country');
  // The joiner, renamed: the typed parts by ", "; '' with none.
  assert.deepEqual([rowPlaceOf({ city: ' Pine  Cove ', region: '', country: 'Norland' }), rowPlaceOf(NONE)], ['Pine Cove, Norland', '']);
  assert.equal('rowTripPlaceOf' in ledgerRule, false);
  // A place's own parts read back to it.
  for (const place of [HARBOR, PINE, 'Gull Island']) { const p = placeParts(place); assert.deepEqual(read({ city: p.city, region: p.region ?? '', country: p.country ?? '' }), { kind: 'place', place }, place); }
  assert.match(code(SHEET_RULES), /const read = readPlace\(rowPlaceOf\(boxes\)\);\n\s*if \(!read\.ok\) return \{ kind: 'refused', field: 'city', message: read\.message \};/, 'read by the one place rule');
});

// ── PART 2 · C · THE THREE CELLS ARE PLAN CELLS (ruling 6) ───────────────────

test('P2-C1 CITY · REGION · COUNTRY are plan cells — on a one-off, its routine’s PATCH { place }: the three parts with the typed one in its place, read by rowPlaceInput; every part blank → { place: null }; a refusal said before any write', () => {
  assert.deepEqual([...PLAN_CELLS].slice(0, 7), ['start', 'endDate', 'end', 'city', 'region', 'country', 'location'], 'after END TIME, before LOCATION');
  const ferry = rowAt('Ferry', THU, false);
  const F = planOf(ferry);
  const patch = (routineId: string, place: string | null) => ({ ok: true, write: { to: 'routine', routineId, body: { place } } });
  assert.deepEqual(planCellWrite(ferry, F, 'city', 'Cedar Point'), patch('ferry', 'Cedar Point, Lake District, Norland'));
  assert.deepEqual(planCellWrite(ferry, F, 'region', ''), patch('ferry', 'Pine Cove, Norland'), 'a place of two parts');
  assert.deepEqual(planCellWrite(ferry, F, 'country', ' Southland '), patch('ferry', 'Pine Cove, Lake District, Southland'));
  assert.deepEqual(planCellWrite(ferry, F, 'city', ''), { ok: false, words: PLACE_NEEDS_CITY_WORDS }, 'CITY blank while the rest stand');
  assert.deepEqual(planCellWrite(ferry, F, 'country', ''), { ok: false, words: REGION_NEEDS_COUNTRY_WORDS }, 'a REGION left without its COUNTRY');
  const snack = rowAt('Snack', FRI, false);
  const S = planOf(snack);
  assert.deepEqual(planCellWrite(snack, S, 'city', 'Cedar Point'), patch('snack', 'Cedar Point'), 'a row with no place: its CITY');
  assert.deepEqual(planCellWrite(snack, S, 'region', 'Lake District'), { ok: false, words: PLACE_NEEDS_CITY_WORDS }, 'a REGION alone has no CITY');
  assert.deepEqual(planCellWrite(snack, S, 'city', '   '), patch('snack', null), 'every part blank: none');
  assert.deepEqual(planCellWrite({ ...snack, place: { city: 'Gull Island', region: null, country: null } }, S, 'city', ''), patch('snack', null), 'its one part cleared: none');
  for (const c of ['city', 'region', 'country'] as const) assert.equal(cellOpens(c, ferry, sheet.recording[ferry.key], F).refusal, null, `${c} opens on a one-off`);
  assert.match(code(SHEET_RULES), /export interface PlanRoutineBody \{[^}]*readonly place\?: string \| null;/, 'the routine’s body carries it');
});

test('P2-C2 through the writer: a one-off’s cell sends its routine’s PATCH { place } — the routines PATCH that stands, nothing else; a refusal sends nothing', async () => {
  const ferry = rowAt('Ferry', THU, false);
  const snack = rowAt('Snack', FRI, false);
  let run = await standIn([[200, {}]], () => savePlanCell(ferry, planOf(ferry), 'city', 'Cedar Point'));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: '/api/operations/routines/ferry', method: 'PATCH', body: { place: 'Cedar Point, Lake District, Norland' } }]);
  run = await standIn([[200, {}]], () => saveCell(snack, sheet.recording[snack.key], sheet.editing[snack.key], 'city', '   ', { kind: 'reading' }, NOW));
  assert.deepEqual(run.sent, [{ url: '/api/operations/routines/snack', method: 'PATCH', body: { place: null } }], 'saveCell sorts it to the plan’s writer — blank clears');
  run = await standIn([[400, { error: 'Validation', field: 'place', message: 'the route’s own words' }]], () => savePlanCell(ferry, planOf(ferry), 'country', 'Southland'));
  assert.deepEqual(run.result, { ok: false, words: 'the route’s own words' }, 'the route’s refusal, said in its words');
  run = await standIn([], () => savePlanCell(snack, planOf(snack), 'country', 'Norland'));
  assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: PLACE_NEEDS_CITY_WORDS }, 0], 'refused by the rule: nothing sent');
});

test('P2-C3 on a day of a repeating plan the three ask which days — the split’s change { place }, this day only or this day and every day after; on the plan’s first day, every day after is the whole plan’s PATCH { place }', async () => {
  assert.deepEqual([...DAY_CELLS].slice(0, 6), ['start', 'end', 'city', 'region', 'country', 'location']);
  const walkFri = rowAt('Shore Walk', FRI, false);
  const change = (place: string | null) => ({ to: 'routine', body: { place } });
  const split = (day: string, reach: 'day' | 'after', place: string | null) => ({ to: 'split', routineId: 'walk', day, reach, change: change(place) });
  assert.deepEqual(dayCellAsk(walkFri, planOf(walkFri), 'city', 'Cedar Point'), {
    ok: true, question: CHANGE_DAY_QUESTION('Shore Walk', FRI, 'Shore Walk'),
    answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split(FRI, 'day', 'Cedar Point, Norland') }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: split(FRI, 'after', 'Cedar Point, Norland') }],
  });
  assert.deepEqual(dayCellAsk(walkFri, planOf(walkFri), 'city', ''), { ok: false, words: PLACE_NEEDS_CITY_WORDS }, 'the typed value read first — refused, nothing asked');
  // Its first day — Thursday, recorded: this day only splits it off; every day after is the whole plan's PATCH.
  const walkThu = rowAt('Shore Walk', THU, true);
  const first = dayCellAsk(walkThu, planOf(walkThu), 'region', 'Coast');
  assert.deepEqual(first, {
    ok: true, question: CHANGE_DAY_QUESTION('Shore Walk', THU, 'Shore Walk'),
    answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split(THU, 'day', 'Harbor Town, Coast, Norland') }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: { to: 'routine', routineId: 'walk', body: { place: 'Harbor Town, Coast, Norland' } } }],
  });
  // Through the writer: the split, on the routines PATCH — the body the route reads (readSplit), its change's place read by the one rule there.
  if (!first.ok) return assert.fail('the first day asks');
  let run = await standIn([[200, {}]], () => saveDayCell(first.answers[0].write));
  assert.deepEqual(run.sent, [{ url: '/api/operations/routines/walk', method: 'PATCH', body: { split: { day: THU, reach: 'day', change: change('Harbor Town, Coast, Norland') } } }]);
  const sentSplit = (run.sent[0].body as { split: unknown }).split;
  assert.deepEqual(readSplit(sentSplit), { ok: true, ask: { day: THU, reach: 'day', change: change('Harbor Town, Coast, Norland') } }, 'the split’s own reader takes it');
  run = await standIn([[200, {}]], () => saveDayCell(first.answers[1].write));
  assert.deepEqual(run.sent, [{ url: '/api/operations/routines/walk', method: 'PATCH', body: { place: 'Harbor Town, Coast, Norland' } }], 'the whole plan, on its first day');
});

test('P2-C4 each reaches this row; a row with no plan says its entry’s words; the trip’s cells, their reach and their writer are gone — no entry carries a trip, the leaf names no stays writer', () => {
  const rows = [rowAt('Ferry', THU, false), rowAt('Snack', FRI, false), rowAt('Shore Walk', FRI, false), rowAt('Shore Walk', THU, true), rowAt('Kiosk', THU, true)];
  for (const row of rows) for (const c of ['city', 'region', 'country'] as const) assert.equal(cellReachWords(c, sheet.editing[row.key], row.day), CELL_REACH_WORDS, `${row.key} ${c}: this row`);
  assert.equal(CELL_REACH_WORDS, 'this row');
  const kiosk = rowAt('Kiosk', THU, true);
  for (const c of ['city', 'region', 'country'] as const) assert.equal(cellOpens(c, kiosk, sheet.recording[kiosk.key], sheet.editing[kiosk.key]).refusal, NO_PLAN_LINE_WORDS, `${c}: a row with no plan`);
  for (const row of rows) assert.equal('trip' in sheet.editing[row.key], false, `${row.key}: no trip`);
  for (const gone of ['tripCellWrite', 'TRIP_REACH_WORDS', 'NEW_TRIP_REACH_WORDS', 'editingTripOf']) assert.equal(gone in ledgerRule, false, `${gone} is gone`);
  const rules = code(SHEET_RULES);
  assert.doesNotMatch(rules, /LedgerEditingTrip|TripCellWrite|TripCellRead|TripCellBody|readonly trip:/, 'no trip type, no trip on either entry');
  const saves = code(SAVES);
  assert.doesNotMatch(saves, /stayWrites|changeStay|createStay|saveTripCell|tripCellWrite/, 'no stays writer in the leaf');
  assert.doesNotMatch(saves, /column === 'city'/, 'saveCell has no trip branch — the three are the plan’s');
  assert.equal(comments(SAVES).includes('this leaf names no stays writer'), true);
});

// ═══ PART 3 · "+ EXPENSE" AND THE PASTE WRITE THE ROW, AND NO TRIP ══════════

/** A row as "+ expense" takes it — Thursday 09:30, past by the clock; every box the rule requires; no place typed. */
const DRAFT3: ExpenseDraft = { ...EMPTY_EXPENSE, day: THU, time: '09:30', name: 'Kayak', coa: '6200', book: 'P' };
const read3 = (over: Partial<ExpenseDraft>) => expenseInput({ ...DRAFT3, ...over }, NBO, NOW);
const GULL_ISLAND = 'Gull Island, Norland';

// ── PART 3 · A · "+ EXPENSE" (ruling 7) ─────────────────────────────────────

test('P3-A1 the draft holds the row’s own place — CITY · REGION · COUNTRY, blank in EMPTY_EXPENSE; EXPENSE_FIELDS names them after END TIME, each by its column’s head word', () => {
  assert.deepEqual([EMPTY_EXPENSE.city, EMPTY_EXPENSE.region, EMPTY_EXPENSE.country], ['', '', '']);
  assert.deepEqual(EXPENSE_FIELDS.slice(3, 8), ['end', 'city', 'region', 'country', 'location']);
  assert.deepEqual((['city', 'region', 'country'] as const).map((field) => EXPENSE_FIELD_WORDS[field]), ['CITY', 'REGION', 'COUNTRY']);
  assert.equal(EXPENSE_FIELDS.length, 26); // VIA-01 (2026-11-30): BOOKED VIA and its tag after INSTAGRAM TAG — 22 until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — 24 until then // RECWHAT-01 (2026-12-05): WHAT after NOTES — 25 until then
});

test('P3-A2 expenseInput reads the three by rowPlaceInput, refused on its own box — none typed, none; a place, the value’s; read after the ENTITY and before the LOCATION', () => {
  const none = read3({});
  assert.ok(none.ok && none.value.place === null, 'none typed: none');
  const two = read3({ city: ' Harbor   Town ', country: 'Norland' });
  assert.ok(two.ok && two.value.place === HARBOR, 'each box trimmed, its spaces one');
  const three = read3({ city: 'Pine Cove', region: 'Lake District', country: 'Norland' });
  assert.ok(three.ok && three.value.place === PINE);
  assert.deepEqual(read3({ country: 'Norland' }), { ok: false, field: 'city', message: PLACE_NEEDS_CITY_WORDS });
  assert.deepEqual(read3({ city: 'Pine Cove', region: 'Lake District' }), { ok: false, field: 'country', message: REGION_NEEDS_COUNTRY_WORDS });
  assert.deepEqual(read3({ city: 'Gull\u0001Island' }), { ok: false, field: 'city', message: 'control characters are not a place' });
  const order = read3({ book: '', country: 'Norland' });
  assert.ok(!order.ok && order.field === 'book', 'the ENTITY first');
  assert.deepEqual(read3({ country: 'Norland', location: 'abroad' }), { ok: false, field: 'city', message: PLACE_NEEDS_CITY_WORDS }, 'the place before the LOCATION');
  assert.match(code(SHEET_RULES), /const place = rowPlaceInput\(\{ city: draft\.city, region: draft\.region, country: draft\.country \}\);\n\s*if \(place\.kind === 'refused'\) return refuseExpense\(place\.field, place\.message\);/);
});

test('P3-A3 the value carries the place, and the one-off’s create sends it — the routines POST reads it by the one place rule; none, null', () => {
  const two = read3({ city: 'Harbor Town', country: 'Norland' });
  if (!two.ok) return assert.fail(two.message);
  assert.equal(oneOffBody(two.value).place, HARBOR);
  const none = read3({});
  if (!none.ok) return assert.fail(none.message);
  assert.equal(oneOffBody(none.value).place, null);
  assert.ok(code(POST_ROUTE).includes('const rowPlace = readPlace(body.place);'), 'the POST reads it by the one rule (PART 1)');
});

test('P3-A4 the writes are seven steps — no trip: EXPENSE_STEPS and STEP_WORDS hold none; after a failure, every step after it not tried', () => {
  assert.deepEqual(EXPENSE_STEPS, ['stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'tag', 'viaTag', 'record']); // VIA-01 (2026-11-30): nine — the booked via added after the vendor, its tag after the vendor’s
  assert.equal('trip' in STEP_WORDS, false);
  assert.deepEqual(withNotTried([{ step: 'stop', state: 'failed', words: 'refused' }]).map((o) => `${o.step}:${o.state}`), ['stop:failed', 'line:not tried', 'minutes:not tried', 'directory:not tried', 'viaDirectory:not tried', 'vendor:not tried', 'tag:not tried', 'viaTag:not tried', 'record:not tried']); // VIA-01 (2026-11-30): the booked via's two steps among them
});

test('P3-A5 the form: the three place boxes are the draft’s own, empty to start, kept after a save with the book; no trip is read, planned or written — its read, TRIP ENDS, its step and its line gone; the registry’s :78 and :87 hold', () => {
  const f = code(FORM);
  for (const part of ['city', 'region', 'country']) assert.ok(f.includes(`case '${part}': return <ColumnBox column="${part}" value={draft.${part}} onChange={set('${part}')} />;`), part);
  assert.ok(f.includes('setDraft((d) => ({ ...EMPTY_EXPENSE, book: d.book, city: d.city, region: d.region, country: d.country }));'), 'after a save: the book and the three place boxes kept');
  assert.doesNotMatch(f, /readStays|createStay|rowTripPlan|rowTripBoxesOf|RowTripDraft|EMPTY_ROW_TRIP|tripRead|setTrip|TRIP_ENDS|STAY_LOADING_WORDS|step: 'trip'|data-ledger-expense-trip/);
  const save = f.slice(f.indexOf('const save = async () => {'), f.indexOf('const onKeyDown = ('));
  inOrder(save, ['expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date())', 'if (!read.ok) { refuse(read.field, read.message); return; }', 'const created = await createOneOff(oneOffBody(v));'], 'the rule, then the stop — its first write'); // VIA-01 (2026-11-30): the draft read with the booked via picked or typed, as the vendor
  assert.match(linesOf(FORM)[77], /^export default function ExpenseRow\(/, 'ExpenseForm.tsx:78');
  assert.equal(linesOf(FORM)[86], '  const [reads, setReads] = useState(0);', 'ExpenseForm.tsx:87');
});

// ── PART 3 · B · THE PASTE (ruling 8) ───────────────────────────────────────

const PASTE_HEADS = ['Start Date', 'Start Time', 'Location', 'Category', 'Entity', 'Type', 'Vendor', 'Budget (USD)', 'Trip Name'];
/** Four new one-offs on Friday — a Trip Name read, one not read, one whose place is refused, none — then a row on each of three stops that stand. */
const PASTE_ROWS: readonly (readonly string[])[] = [
  ['4/9/27', '10:00 AM', '', 'Outings', 'personal', 'Kayak', '', '', 'Gull Island, Norland (April 8 - 10, 2027)'],
  ['4/9/27', '11:00 AM', '', 'Outings', 'personal', 'Canoe', '', '', 'Gull Island (soon)'],
  ['4/9/27', '12:00 PM', '', 'Outings', 'personal', 'Raft', '', '', ', Norland (April 8 - 10, 2027)'],
  ['4/9/27', '1:00 PM', '', 'Outings', 'personal', 'Hike', '', '', ''],
  ['4/8/27', '9:00 AM', 'Travel', 'Travel', 'personal', 'Ferry', '', '', 'Harbor Town, Norland (April 8 - 9, 2027)'],
  ['4/9/27', '7:00 AM', '', 'Travel', 'personal', 'Shore Walk', '', '', '  harbor  town, NORLAND (April 9 - 9, 2027) '],
  ['4/9/27', '3:00 PM', '', 'Travel', 'personal', 'Snack', '', '', 'Gull Island, Norland (April 9 - 9, 2027)'],
];
const pasted = readPaste([PASTE_HEADS.join('\t'), ...PASTE_ROWS.map((row) => row.join('\t'))].join('\n'));
const PASTE = pasted.ok ? pasted.value : assert.fail(pasted.words);
const PICKS: Record<string, PastePick> = Object.fromEntries(pasteKindsOf(PASTE).map((kind) => [kind.key, { kind: 'oneOff', code: '6150' } as PastePick]));
const PASTE_CONTEXT: PasteContext = { books: [{ id: 'P', name: 'Home', entityType: 'personal' }], sheet: sheet.sheet, recording: sheet.recording, charts: { P: [{ id: 'acct-6150', code: '6150', name: 'Dining Out' }] }, subAccounts: { P: [] }, vendors: [], zone: NBO, now: NOW };
const PLACED = placePaste(PASTE, PICKS, PASTE_CONTEXT);

test('P3-B1 readPaste keeps each row’s Trip Name as typed, cleaned — the row’s own (PasteTyped.trip), \'\' for a blank cell; the paste lists no trips', () => {
  assert.deepEqual(PASTE.rows.map((row) => row.typed.trip), ['Gull Island, Norland (April 8 - 10, 2027)', 'Gull Island (soon)', ', Norland (April 8 - 10, 2027)', '', 'Harbor Town, Norland (April 8 - 9, 2027)', 'harbor town, NORLAND (April 9 - 9, 2027)', 'Gull Island, Norland (April 9 - 9, 2027)']);
  assert.equal('trips' in PASTE, false);
  assert.equal(PASTE_TRIP_HEAD, 'Trip Name');
});

test('P3-B2 tripPlaceOf: a blank Trip Name, no place and nothing said; a name read, its place by readTripName and its three parts by rowPlaceInput; a name not read, or a place refused, said — "Trip Name — not written: …" — and no place', () => {
  assert.deepEqual(tripPlaceOf(''), { place: null, said: [] });
  assert.deepEqual(tripPlaceOf('Pine Cove, Lake District, Norland (April 8 - 10, 2027)'), { place: PINE, said: [] });
  assert.deepEqual(tripPlaceOf('Harbor Town, Norland (April 8 - 9, 2027)'), { place: HARBOR, said: [] });
  const notRead = readTripName('Gull Island (soon)');
  if (notRead.ok) return assert.fail('a name with no dates read');
  assert.deepEqual(tripPlaceOf('Gull Island (soon)'), { place: null, said: [`Trip Name — not written: ${notRead.why}`] });
  assert.deepEqual(tripPlaceOf(', Norland (April 8 - 10, 2027)'), { place: null, said: [`Trip Name — not written: ${PLACE_NEEDS_CITY_WORDS}`] }, 'read by the trip reader, refused by the row’s own place rule');
  assert.equal(tripNotWrittenWords('a reason'), 'Trip Name — not written: a reason');
});

test('P3-B3 a new one-off’s draft gets its Trip Name’s three parts — its values’ place, sent in its create; a name not read, or a place refused, said LAST on the row, placed with no place; no Trip Name, no place and nothing said', () => {
  const oneOffAt = (i: number) => { const placed = PLACED[i]; if (placed.kind !== 'oneOff') return assert.fail(`row ${i + 2} is ${placed.kind}`); return placed; };
  const read = oneOffAt(0);
  assert.deepEqual([read.values.place, read.notWritten], [GULL_ISLAND, []]);
  assert.equal(oneOffBody(read.values).place, GULL_ISLAND, 'its create carries it');
  const notRead = oneOffAt(1);
  assert.deepEqual([notRead.values.place, notRead.notWritten.at(-1)], [null, tripPlaceOf('Gull Island (soon)').said[0]]);
  const refused = oneOffAt(2);
  assert.deepEqual([refused.values.place, refused.notWritten.at(-1)], [null, `Trip Name — not written: ${PLACE_NEEDS_CITY_WORDS}`]);
  assert.deepEqual([oneOffAt(3).values.place, oneOffAt(3).notWritten], [null, []]);
  // Its writes carry the place in the values the create is built from.
  const writes = pasteWritesOf(PASTE.rows, PLACED);
  assert.deepEqual(writes.flatMap((write) => (write.kind === 'oneOff' ? [write.values.place] : [])), [GULL_ISLAND, null, null, null]);
});

test('P3-B4 a stop that stands keeps its place: another place, compared part by part (stay.ts placeKey), is said LAST — after the Location’s — in placeStandsWords; the same place, spacing and case aside, quiet; a stop with no place and a row naming one, said', () => {
  const planAt = (i: number) => { const placed = PLACED[i]; if (placed.kind !== 'plan') return assert.fail(`row ${i + 2} is ${placed.kind}`); return placed; };
  const ferry = planAt(4);
  assert.deepEqual([ferry.plan, ferry.standing], ['Ferry', true]);
  assert.deepEqual(ferry.notWritten.slice(-2), [locationStandsWords(null), placeStandsWords(placeParts(PINE))], 'the Location’s, then the place’s — last');
  assert.equal(placeStandsWords(placeParts(PINE)), 'Trip Name — not written: this stop already stands at Pine Cove, Lake District, Norland — the paste does not change a place');
  assert.deepEqual(planAt(5).notWritten, [], 'the walk’s own place — "harbor town, NORLAND" is Harbor Town, Norland');
  assert.deepEqual(planAt(6).notWritten, [placeStandsWords(null)]);
  assert.equal(placeStandsWords(null), 'Trip Name — not written: this stop already stands at no place — the paste does not change a place');
  // Nothing of a place is written over a stop that stands.
  for (const write of pasteWritesOf(PASTE.rows, PLACED)) if (write.kind === 'stop') assert.equal('place' in write, false);
  const rules = code(PASTE_RULE);
  assert.ok(rules.includes('notWritten: [...placed.notWritten, ...tag.said, ...viaTag.said, ...locationSaid, ...tripPlace.said, ...placeSaid] };'), 'the place said last'); // VIA-01 (2026-11-30): the booked via's tag said after the vendor's — the place still last
  assert.match(rules, /const EXPENSE_HEADS: Readonly<Record<Exclude<ExpenseField, 'stars' \| 'endDate' \| 'recurring' \| 'frequency' \| 'coversFrom' \| 'coversTo' \| 'city' \| 'region' \| 'country'>, PasteHead>> = \{/); // RECWHAT-01 (2026-12-05): (1/2) WHAT's box under no column of the paste yet — the Exclude names it // RECWHAT-01 (2026-12-05) (2/2): WHAT's box under the What column — the Exclude names it no more
  assert.match(rules, /if \(field === 'city' \|\| field === 'region' \|\| field === 'country'\) throw new Error\(`pasteRows: "\+ expense"'s rule refused \$\{field\} of a place the row's own place rule had read \(tripPlaceOf\) — \$\{message\}`\);/, 'a refusal of the three is thrown by name');
});

// ── PART 3 · C · WHAT WENT (ruling 9) ───────────────────────────────────────

test('P3-C1 the save writes no trip: nine steps, no "stay"; no addStay writer; the runner and the button take no trips; tripOutcomeWords is gone', () => {
  assert.deepEqual([...PASTE_STEPS], ['sub-account', 'stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'items', 'why', 'tag', 'viaTag', 'record']); // VIA-01 (2026-11-30): eleven — the booked via added after the vendor, its tag after the vendor’s · PLANWHY-01 (2026-12-04): 'why' after 'items' — twelve steps
  assert.equal('stay' in PASTE_STEP_WORDS, false);
  assert.deepEqual([runPaste.length, saveWords.length], [4, 2]);
  assert.equal('tripOutcomeWords' in saveRule, false);
  assert.doesNotMatch(code(SAVE_RULE), /addStay|PasteTripWrite|trips|tripOutcomes/);
});

test('P3-C2 the leaf reads no stays and writes no trip — its one read function, the runner’s eight writers and the additions alone; the save runs when there are writes', () => {
  const leaf = code(LEAF);
  assert.doesNotMatch(leaf, /readStays|createStay|addStay|tripsOf|tripAddsOf|tripWrites|tripAdds|tripsRefused|data-ledger-paste-trip|instantToZoned|StayRow/);
  assert.ok(leaf.includes('spent || shown.writes.length === 0) return;'), 'the save’s guard');
  assert.match(leaf, /await runPaste\(placed\.writes, \{ createOneOff, readOneOffLine, setLineMinutes, addVendor, setVendor, setVendorTag, addSubAccount, setRecord: setStopRecord \}, /);
  assert.match(leaf, /\}, placed\.saveAdds\);/);
  assert.ok(leaf.includes('{!spent && shown.writes.length > 0 && <button'));
});

test('P3-C3 what went, by name — tripName.ts keeps its one-name reader alone; ledger.ts’s row-trip rule is gone, ROW_TRIP_FIELD_WORDS (and the two it reads) kept for ColumnBox’s three place boxes; Home’s stay bar still writes trips', () => {
  for (const gone of ['tripsOf', 'tripAddsOf', 'PASTE_TRIPS_WORDS', 'tripWords', 'tripAddWords', 'tripRefusedWords', 'pasteTripMeetsWords']) assert.equal(gone in tripRule, false, gone);
  assert.equal(typeof tripRule.readTripName, 'function');
  assert.doesNotMatch(code(TRIP_RULE), /function firstDayOf|overlapWords|overlaps|StayRow/);
  for (const gone of ['EMPTY_ROW_TRIP', 'rowTripInput', 'tripEndsBeforeWords', 'coveringTripWords', 'noTripRowWords', 'rowTripBoxesOf', 'rowTripPlan']) assert.equal(gone in ledgerRule, false, gone);
  assert.deepEqual(ledgerRule.ROW_TRIP_FIELD_WORDS, { city: 'CITY', region: 'REGION', country: 'COUNTRY', endsOn: 'TRIP ENDS' });
  const box = code(COLUMN_BOX);
  for (const part of ['city', 'region', 'country']) assert.ok(box.includes(`aria-label={ROW_TRIP_FIELD_WORDS.${part}}`), `ColumnBox names the ${part} box by it`);
  assert.match(code(STAY_BAR), /\bcreateStay\(/, 'Home’s stay bar writes trips, as today');
});
