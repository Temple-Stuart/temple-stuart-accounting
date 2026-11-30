/**
 * ROWPLACE-01 (Alex, 2026-11-30) — EVERY ROW KEEPS ITS OWN CITY · REGION · COUNTRY; THE SHEET WRITES NO TRIP.
 *
 * PART 1 — the column and the routes: the one place rule (stay.ts readPlace — stayInput reads its place through it, its words unchanged);
 * operations_routines.place, its CHECK and its labelled backfill (the migration, the schema); the routines POST, the PATCH, the split and the
 * dated move's copies write it, each through the one rule.
 *
 * The rules are pure and DRIVEN; the routes and the migration are anchored to their source with comments stripped (TEST-TRUTH-01).
 * Made-up places only ("Harbor Town, Norland", "Pine Cove, Lake District, Norland", "Gull Island, Norland"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import { PLACE_MAX, PLACE_TEXT_WORDS, readPlace, stayInput } from '../operations/stay';
import { ROUTINE_CHANGE_KEYS, readSplit, splitColumns, type SplitAsk, type SplitPlanRow } from '../operations/splitDays';

const STAY = 'src/lib/operations/stay.ts';
const MIGRATION_DIR = '20261130120000_rowplace_01_routine_place';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const POST_ROUTE = 'src/app/api/operations/routines/route.ts';
const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const MOVE_ROUTE = 'src/app/api/operations/routines/move/route.ts';
const SPLIT = 'src/lib/operations/splitDays.ts';
const TYPES = 'src/components/workbench/operations/routines/types.ts';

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
  assert.equal(dirs[dirs.length - 1], MIGRATION_DIR, 'the newest timestamped migration');
});

test('P1-B2 the schema declares place on operations_routines — VarChar(80), optional, directly after location_class; no line of the schema moves', () => {
  const schema = code(SCHEMA);
  const model = schema.slice(schema.indexOf('model operations_routines {'), schema.indexOf('@@map("operations_routines")'));
  assert.match(model, /\n\s*location_class\s+String\?\s+@db\.VarChar\(10\)\s*\n\s*place\s+String\?\s+@db\.VarChar\(80\)\s*\n/, 'directly after the Location');
  assert.match(comments(SCHEMA), /ROWPLACE-01 \(Alex, 2026-11-30\): the row's CITY · REGION · COUNTRY/);
  assert.equal(linesOf(SCHEMA).length, 4848, 'no line of the schema moved — its lines are cited (the registry, a deck): the field took the blank line before the relations');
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
