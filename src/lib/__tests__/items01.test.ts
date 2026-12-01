/**
 * ITEMS-01 (Alex, 2026-12-01) — A RECURRING ROW'S ITEMS ARE THE PLAN'S, EVERY DAY.
 *
 * PART 1 — A LINE KEEPS ITS OWN ITEMS (the column and its writers). operations_routine_steps.items — VARCHAR(280), never blank — and the two
 * triggers that hold a line's own ITEMS and ITEMS on a vendor row of it from ever standing together (20261201120000_items_01_line_items: the
 * vendor rows' locking the line's own row FOR NO KEY UPDATE before it reads; the line's under its own UPDATE's lock), each raising LINE_ITEMS_TAG.
 * The routines POST (parseLineInput) and the line PATCH read a line's items by the planned-items rule (planVendor.ts readPlannedItems); the line
 * PATCH refuses ITEMS while a vendor row of the line keeps its own (ITEMS_HELD_BY_DAYS_WORDS), the plan-vendors POST items for a line that keeps
 * its own (ITEMS_ON_LINE_WORDS) — each by name before any write, the trigger's tag a race answered 409; the routines PATCH's split and the move
 * copy a line's items with the line.
 *
 * The pure rules are DRIVEN; the migration, the schema and the routes are read from source with comments stripped (TEST-TRUTH-01) — no database,
 * no request, no clock: what a database does with the migration is not this file's to say. Made-up names only ("Harbor Diner", "Gull Grill",
 * ITEMS "Supper"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import {
  GRAIN_TAG, ITEMS_HELD_BY_DAYS_WORDS, ITEMS_ON_LINE_WORDS, LINE_ITEMS_TAG, PLANNED_ITEMS_MAX, isGrainRefusal, isLineItemsRefusal, lineItemsAllow, lineItemsHeldOf,
  readPlannedItems,
} from '../operations/planVendor';
import { parseLineInput, parseLinesInput } from '../operations/routineInput';
import { LINE_CHANGE_KEYS, readSplit, splitColumns, type SplitAsk, type SplitPlanLine, type SplitPlanRow } from '../operations/splitDays';

const MIGRATION_DIR = '20261201120000_items_01_line_items';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const CREATE_ROUTE = 'src/app/api/operations/routines/route.ts';
const LINE_ROUTE = 'src/app/api/operations/routines/steps/[stepId]/route.ts';
const PV_ROUTE = 'src/app/api/operations/plan-vendors/route.ts';
const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const MOVE_ROUTE = 'src/app/api/operations/routines/move/route.ts';

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
/** Each text stands in the source ONCE, and they stand in this order. */
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  for (const p of parts) assert.equal(count(src, p), 1, `${what}: \`${p}\` stands once`);
  const at = parts.map((p) => src.indexOf(p));
  assert.deepEqual([...at].sort((a, b) => a - b), at, `${what}: in this order`);
};
/** A handler's text, from its `export async function` to the next one (or the file's end). */
const handlerOf = (src: string, method: string): string => {
  const from = src.indexOf(`export async function ${method}(`);
  assert.ok(from >= 0, `${method} is a function`);
  const next = src.indexOf('\nexport async function ', from + 1);
  return src.slice(from, next < 0 ? undefined : next);
};
const refusalOf = (r: unknown) => r as { ok: false; status: number; error: string; message: string };
/** A database error as the client hands it: the trigger's words in its message, or only in its meta. */
const dbError = (words: string, where: 'message' | 'meta'): Error =>
  where === 'message'
    ? new Error(`Invalid \`prisma.x.update()\` invocation:\n\nError occurred during query execution: PostgresError { code: "23514", message: "${words}", severity: "ERROR" }`)
    : Object.assign(new Error('Invalid `prisma.x.update()` invocation: A constraint failed on the database'), { meta: { database_error: words } });

// ── PART 1 · I1 THE MIGRATION ────────────────────────────────────────────────

test('P1-I1 the migration: the column (VARCHAR(280), nullable) and its never-blank CHECK; the vendor-row trigger, on INSERT or UPDATE OF items, step_id, locks the line FOR NO KEY UPDATE before it reads; the line trigger, on UPDATE OF items alone, counts; both raise check_violation opening with LINE_ITEMS_TAG and the rule’s words; no default, no backfill; the newest; authored, not applied', () => {
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.equal(dirs[dirs.length - 1], MIGRATION_DIR, 'the newest timestamped migration');
  assert.equal(dirs[dirs.length - 2], '20261130120000_rowplace_01_routine_place', 'right after ROWPLACE-01’s');
  const sql = flat(code(MIGRATION));
  // The column and its CHECK — the vendor row's own idiom (planned_item_vendors_items_not_blank, TIMESHEET-04a).
  inOrder(sql, [
    'ALTER TABLE "operations_routine_steps" ADD COLUMN "items" VARCHAR(280);',
    'ALTER TABLE "operations_routine_steps" ADD CONSTRAINT "operations_routine_steps_items_not_blank" CHECK ("items" IS NULL OR length(btrim("items")) > 0);',
    'CREATE FUNCTION "planned_item_vendors_line_items"() RETURNS TRIGGER AS $$',
    'CREATE TRIGGER "planned_item_vendors_line_items" BEFORE INSERT OR UPDATE OF "items", "step_id" ON "planned_item_vendors" FOR EACH ROW EXECUTE FUNCTION "planned_item_vendors_line_items"();',
    'CREATE FUNCTION "operations_routine_steps_line_items"() RETURNS TRIGGER AS $$',
    'CREATE TRIGGER "operations_routine_steps_line_items" BEFORE UPDATE OF "items" ON "operations_routine_steps" FOR EACH ROW EXECUTE FUNCTION "operations_routine_steps_line_items"();',
  ], 'the column, its CHECK, and the two triggers');
  assert.ok(code('prisma/migrations/20261127160000_timesheet_04_tag_items_notes/migration.sql').includes('CHECK ("items" IS NULL OR length(btrim("items")) > 0);'), 'the vendor row’s own never-blank idiom');
  // The vendor-row trigger: a row with items on a line — the line's own row locked FOR NO KEY UPDATE, THEN read (VENDOR-01's grain trigger's order).
  const one = sql.slice(sql.indexOf('CREATE FUNCTION "planned_item_vendors_line_items"'), sql.indexOf('CREATE TRIGGER "planned_item_vendors_line_items"'));
  inOrder(one, [
    'IF NEW."items" IS NOT NULL AND NEW."step_id" IS NOT NULL THEN',
    'PERFORM 1 FROM "operations_routine_steps" WHERE "id" = NEW."step_id" FOR NO KEY UPDATE;',
    'SELECT "items" INTO line_items FROM "operations_routine_steps" WHERE "id" = NEW."step_id";',
    'IF line_items IS NOT NULL THEN',
    `RAISE EXCEPTION '${LINE_ITEMS_TAG}: ${ITEMS_ON_LINE_WORDS}' USING ERRCODE = 'check_violation';`,
    'RETURN NEW;',
  ], 'the vendor-row trigger');
  assert.ok(code('prisma/migrations/20260929190000_vendor_01_planned_item_vendors/migration.sql').includes('PERFORM 1 FROM "operations_routine_steps" WHERE "id" = NEW."step_id" FOR NO KEY UPDATE;'), 'the grain trigger’s own lock, the pattern');
  // The line trigger: a line given items, under its own UPDATE's lock — how many vendor rows of it keep their own, said.
  const two = sql.slice(sql.indexOf('CREATE FUNCTION "operations_routine_steps_line_items"'), sql.indexOf('CREATE TRIGGER "operations_routine_steps_line_items"'));
  inOrder(two, [
    'IF NEW."items" IS NOT NULL THEN',
    'SELECT count(*) INTO held FROM "planned_item_vendors" v WHERE v."step_id" = NEW."id" AND v."items" IS NOT NULL;',
    'IF held > 0 THEN',
    `RAISE EXCEPTION '${LINE_ITEMS_TAG}: ${ITEMS_HELD_BY_DAYS_WORDS(7).replace(/^7 /, '% ')}', held USING ERRCODE = 'check_violation';`,
    'RETURN NEW;',
  ], 'the line trigger');
  assert.doesNotMatch(two, /FOR (NO KEY )?UPDATE/, 'no lock of its own — its UPDATE holds the line’s row');
  const raises = [...sql.matchAll(/RAISE EXCEPTION '([^']*)'/g)].map((m) => m[1]);
  assert.equal(raises.length, 2);
  assert.ok(raises.every((r) => r.startsWith(`${LINE_ITEMS_TAG}: `)), 'each opens with the one tag');
  assert.equal(LINE_ITEMS_TAG, 'PLAN_LINE_ITEMS');
  assert.notEqual(LINE_ITEMS_TAG, GRAIN_TAG);
  // A new line holds no vendor rows: no trigger on a line's INSERT. No default, no backfill, nothing else.
  assert.doesNotMatch(sql, /BEFORE INSERT[^;]*ON "operations_routine_steps"/);
  assert.doesNotMatch(sql, /\bDEFAULT\b|INSERT INTO|DELETE FROM|UPDATE "\w+" SET|\bDROP\b|CREATE (UNIQUE )?INDEX|ADD VALUE/i, 'no default, no backfill, no index, nothing dropped — the column admits NULL, as written above');
  assert.equal(count(sql, 'CREATE FUNCTION'), 2);
  assert.equal(count(sql, 'CREATE TRIGGER'), 2);
  const header = comments(MIGRATION);
  for (const words of ['NEVER BOTH, HELD BY THE DATABASE', 'FOR NO KEY UPDATE before it reads', 'under its own UPDATE\'s lock on that row', 'no trigger on insert', 'No default, no backfill', 'AUTHORED, NOT APPLIED to any database', 'scripts/migrate-gate.ts']) assert.ok(header.includes(words), words);
});

// ── PART 1 · I2 THE SCHEMA ───────────────────────────────────────────────────

test('P1-I2 the schema moves with it: operations_routine_steps.items String? @db.VarChar(280), directly after notes, dated; it took the model’s blank line before the relations — no line of the schema moves', () => {
  const schema = code(SCHEMA);
  const model = schema.slice(schema.indexOf('model operations_routine_steps {'), schema.indexOf('@@map("operations_routine_steps")'));
  assert.match(model, /\n\s*notes\s+String\?\s+@db\.Text\s*\n\s*items\s+String\?\s+@db\.VarChar\(280\)\s*\n/, 'directly after notes');
  assert.equal(count(model, '\n  items '), 1);
  assert.match(comments(SCHEMA), /ITEMS-01 \(Alex, 2026-12-01\): the line's own planned items — the same on every day of its plan/);
  assert.match(model, /created_by\s+String\?\s*\n\s*routine\s+operations_routines\s+@relation/, 'the blank line before the relations, taken');
  assert.equal(linesOf(SCHEMA).length, 4848, 'the schema’s length — its lines are cited (the registry, a deck)');
  assert.equal(PLANNED_ITEMS_MAX, 280, 'the rule’s bound is the column’s');
});

// ── PART 1 · I3 THE CREATE ───────────────────────────────────────────────────

test('P1-I3 a line authored with a routine carries its own ITEMS — read by the planned-items rule: a text one line, \'\' or null none, absent none; too long, a control character, or not text refused as lines[i].items in its words; the routines POST writes them with the line', () => {
  const read = (items: unknown, index = 0) => parseLineInput(items === undefined ? { activity: 'Harbor Diner' } : { activity: 'Harbor Diner', items }, index);
  assert.deepEqual(read('  Supper   and \n tea '), { value: { activity: 'Harbor Diner', budget_amount: null, coa_code: null, items: 'Supper and tea' } });
  for (const none of ['', '   ', null, undefined]) assert.deepEqual(read(none), { value: { activity: 'Harbor Diner', budget_amount: null, coa_code: null, items: null } }, JSON.stringify(none));
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(read(tooLong, 2), { error: { field: 'lines[2].items', message: refusalOf(readPlannedItems(tooLong)).message } });
  assert.equal(refusalOf(readPlannedItems(tooLong)).message, `planned items are at most ${PLANNED_ITEMS_MAX} characters — these are ${PLANNED_ITEMS_MAX + 1}`);
  assert.ok('value' in read('x'.repeat(PLANNED_ITEMS_MAX)), '280 characters stand');
  assert.deepEqual(read('Supper\u0007'), { error: { field: 'lines[0].items', message: 'control characters are not planned items' } });
  assert.deepEqual(read(7), { error: { field: 'lines[0].items', message: 'items must be text, or null for none' } });
  // The lines, in order — each its own; the index names the refused one.
  assert.deepEqual(parseLinesInput([{ activity: 'Harbor Diner', items: 'Supper' }, { activity: 'Gull Grill' }]), { value: [{ activity: 'Harbor Diner', budget_amount: null, coa_code: null, items: 'Supper' }, { activity: 'Gull Grill', budget_amount: null, coa_code: null, items: null }] });
  assert.deepEqual(parseLinesInput([{ activity: 'Harbor Diner' }, { activity: 'Gull Grill', items: tooLong }]), { error: { field: 'lines[1].items', message: refusalOf(readPlannedItems(tooLong)).message } });
  // The routines POST: written with the line, after its account — a new line holds no vendor rows, so no trigger reads it.
  const post = handlerOf(code(CREATE_ROUTE), 'POST');
  inOrder(post, ['const lines = parseLinesInput(body.lines);', 'await tx.operations_routine_steps.createMany({'], 'the create');
  const many = post.slice(post.indexOf('await tx.operations_routine_steps.createMany({'));
  inOrder(many.slice(0, many.indexOf('})),')), ['activity: l.activity,', 'coa_code: lineMoney[i].coaCode,', 'items: l.items,', 'created_by: userEmail,'], 'its lines');
  assert.match(linesOf(CREATE_ROUTE)[144], /^export async function POST\(request: NextRequest\) \{/, 'routines/route.ts:145 — the registry’s cite — did not move');
});

// ── PART 1 · I4 THE LINE PATCH ───────────────────────────────────────────────

test('P1-I4 the line PATCH reads items by the planned-items rule — a text sets, null or \'\' clears, absent keeps; ITEMS on a line a vendor row of which keeps its own refused 409 by name before any write, after one read of its vendor rows; the trigger’s tag, a race, answered 409 in the same words; the audit says items before → after', () => {
  const src = code(LINE_ROUTE);
  const patch = handlerOf(src, 'PATCH');
  inOrder(patch, [
    'const existing = await loadAuthorizedRoutineStep(stepId, user.id);',
    'if (body.notes !== undefined) {',
    'if (body.items !== undefined) {',
    'const items = readPlannedItems(body.items);',
    "if (!items.ok) return NextResponse.json({ error: 'Validation', field: 'items', message: items.message }, { status: 400 });",
    'if (items.items !== null) {',
    'const held = await prisma.planned_item_vendors.count({ where: { user_id: user.id, step_id: stepId, items: { not: null } } });',
    "if (held > 0) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });",
    'data.items = items.items;',
    'const step = await prisma.operations_routine_steps.update({',
    'before: existing,',
    'after: step,',
    'const held = lineItemsHeldOf(error);',
    "if (held !== null) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });",
    "return failClosedResponse('Routine Step PATCH', 'Failed to update routine step', error);",
  ], 'the line PATCH');
  assert.equal(count(patch, 'planned_item_vendors.'), 1, 'one read of the line’s vendor rows — and no write of them');
  // The audit's two rows are whole rows — the step's loader and the update select nothing — so items stand in both.
  assert.ok(code('src/lib/operations/loadAuthorizedRoutineStep.ts').includes('return prisma.operations_routine_steps.findFirst({\n    where: { id: stepId, user_id: userId },\n  });'));
  assert.ok(patch.includes('const step = await prisma.operations_routine_steps.update({\n      where: { id: stepId },\n      data,\n    });'));
  // The rule it reads: a text sets, null or '' clears.
  assert.deepEqual([readPlannedItems('Supper'), readPlannedItems(null), readPlannedItems('')], [{ ok: true, items: 'Supper' }, { ok: true, items: null }, { ok: true, items: null }]);
  // The words, typed whole; the trigger's count read where the tag is — its message or its meta; the vendor-row trigger says none.
  assert.equal(ITEMS_HELD_BY_DAYS_WORDS(3), '3 day(s) of this plan keep their own ITEMS with their vendor — clear them there first');
  assert.equal(lineItemsHeldOf(dbError(`${LINE_ITEMS_TAG}: ${ITEMS_HELD_BY_DAYS_WORDS(3)}`, 'message')), 3);
  assert.equal(lineItemsHeldOf(dbError(`${LINE_ITEMS_TAG}: ${ITEMS_HELD_BY_DAYS_WORDS(12)}`, 'meta')), 12);
  assert.equal(lineItemsHeldOf(dbError(`${LINE_ITEMS_TAG}: ${ITEMS_ON_LINE_WORDS}`, 'message')), null, 'the vendor-row trigger’s refusal says no count');
  assert.equal(lineItemsHeldOf(dbError(`${GRAIN_TAG}: this plan holds a vendor for every occurrence`, 'message')), null);
  assert.equal(lineItemsHeldOf('not an error'), null);
  // No line of the route the link law reads moved its words: the DELETE's own refusal stands.
  assert.ok(handlerOf(src, 'DELETE').includes("if (linked > 0) return NextResponse.json({ error: lineHoldsLinksWords(linked) }, { status: 409 });"));
});

// ── PART 1 · I5 THE PLAN-VENDORS POST ────────────────────────────────────────

test('P1-I5 the plan-vendors POST: items (a text) for a line that keeps its own refused 409 by name, right after the line is read and before any write; no items said, or null, is as today; the vendor-row trigger’s tag answered 409 as the grain’s is; its POST stays on the registry’s line', () => {
  // The rule.
  assert.deepEqual(lineItemsAllow('Supper', 'Supper'), { ok: false, status: 409, error: 'line-items', message: ITEMS_ON_LINE_WORDS });
  assert.deepEqual(lineItemsAllow('A late supper', 'Supper'), { ok: false, status: 409, error: 'line-items', message: ITEMS_ON_LINE_WORDS });
  for (const said of [undefined, null]) assert.deepEqual(lineItemsAllow(said, 'Supper'), { ok: true }, `${String(said)}: nothing said of items, or cleared — the vendor written as today`);
  for (const said of ['Supper', undefined, null]) assert.deepEqual(lineItemsAllow(said, null), { ok: true }, 'a line with no ITEMS of its own: as today');
  assert.equal(ITEMS_ON_LINE_WORDS, 'this plan keeps its ITEMS on its line, for every day — they are changed there');
  // The route: the line's read selects its items; the refusal before the books are read and before any write.
  const src = code(PV_ROUTE);
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const items = readPlannedItems(body.items);',
    "select: { items: true, routine: { select: { id: true, name: true, entity_id: true } } },",
    'routineRef = line === null ? null : line.routine;',
    'const own = lineItemsAllow(said, line.items);',
    'if (!own.ok) return refused(own);',
    'const books: Book[] = await prisma.entities.findMany(',
    'await prisma.planned_item_vendors.create(',
    'await prisma.planned_item_vendors.update(',
  ], 'the POST');
  assert.equal(count(src, 'planned_item_vendors.create('), 1, 'its one create, as before');
  assert.equal(count(src, 'planned_item_vendors.update('), 1, 'its one update, as before');
  // The race: the vendor-row trigger's tag, 409 as the grain's.
  const failure = src.slice(src.indexOf('function answerFailure('));
  inOrder(failure, [
    'if (isGrainRefusal(error)) {',
    'if (isLineItemsRefusal(error)) {',
    "return NextResponse.json({ error: 'line-items', message: ITEMS_ON_LINE_WORDS }, { status: 409 });",
    'return failClosedResponse(stage, message, error);',
  ], 'the race');
  for (const where of ['message', 'meta'] as const) {
    const lineRefusal = dbError(`${LINE_ITEMS_TAG}: ${ITEMS_ON_LINE_WORDS}`, where);
    assert.deepEqual([isLineItemsRefusal(lineRefusal), isGrainRefusal(lineRefusal)], [true, false], `the line-items tag in its ${where}`);
    const grainRefusal = dbError(`${GRAIN_TAG}: this plan holds a vendor for every occurrence — clear it before choosing one for a single occurrence`, where);
    assert.deepEqual([isLineItemsRefusal(grainRefusal), isGrainRefusal(grainRefusal)], [false, true], 'the twins never answer for each other');
  }
  assert.equal(isLineItemsRefusal('PLAN_LINE_ITEMS'), false, 'a string is no error');
  assert.match(linesOf(PV_ROUTE)[77], /^export async function POST\(request: NextRequest\) \{/, 'plan-vendors/route.ts:78 — the registry’s cite — did not move');
});

// ── PART 1 · I6 THE SPLIT ────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const clock = (hhmm: string): Date => new Date(`1970-01-01T${hhmm}:00.000Z`);
const SUPPER_RULE = 'FREQ=DAILY;BYHOUR=20;BYMINUTE=30;BYSECOND=0';
const SUPPER_ROW: SplitPlanRow = { id: 'supper', schedule_rrule: SUPPER_RULE, role: 'place', start_time: clock('20:30'), end_time: clock('21:30'), location_class: null, place: null, budget_amount: null, coa_code: null };
const SUPPER_LINES: readonly SplitPlanLine[] = [
  { id: 'supper-line', step_order: 0, activity: 'Harbor Diner', budget_amount: { toString: () => '12.00' }, coa_code: '6150', duration_minutes: 60, time_of_day: null, items: 'Supper' },
  { id: 'supper-tip', step_order: 1, activity: 'Tip', budget_amount: null, coa_code: null, duration_minutes: null, time_of_day: null, items: null },
];
const splitAsk = (change: SplitAsk['change'], reach: 'day' | 'after' = 'day'): SplitAsk => ({ day: '2027-03-04', reach, change });

test('P1-I6 the split copies a line’s own ITEMS with the line; a change of items on the edited line, read by the planned-items rule — refused as items in its words; LINE_CHANGE_KEYS carries items; the routines PATCH writes them on the copy, on the line it held', () => {
  assert.ok((LINE_CHANGE_KEYS as readonly string[]).includes('items'));
  assert.deepEqual(readSplit({ day: '2027-03-04', reach: 'day', change: { to: 'line', lineId: 'supper-line', body: { items: 'A late supper' } } }), { ok: true, ask: splitAsk({ to: 'line', lineId: 'supper-line', body: { items: 'A late supper' } }) });
  const ok = (r: ReturnType<typeof splitColumns>) => (r.ok ? r : assert.fail(`refused: ${r.words}`));
  // RECURRING's this day only: each copy carries its line's ITEMS.
  const plain = ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk(null), {}, null));
  assert.deepEqual(plain.lines.map((l) => [l.from, l.items]), [['supper-line', 'Supper'], ['supper-tip', null]]);
  // A change of ITEMS on the edited line — a text sets, null or '' clears; the other line as it stood.
  for (const reach of ['day', 'after'] as const) {
    const late = ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: '  A late   supper ' } }, reach), {}, null));
    assert.deepEqual(late.lines.map((l) => l.items), ['A late supper', null], reach);
  }
  for (const none of [null, '']) assert.equal(ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: none } }), {}, null)).lines[0].items, null);
  assert.equal(ok(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-tip', body: { items: 'Coins' } }), {}, null)).lines[1].items, 'Coins');
  // Refused in the rule's words, as 'items'.
  const tooLong = 'x'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: tooLong } }), {}, null), { ok: false, status: 400, field: 'items', words: refusalOf(readPlannedItems(tooLong)).message });
  assert.deepEqual(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: 'Supper\u0000' } }), {}, null), { ok: false, status: 400, field: 'items', words: 'control characters are not planned items' });
  assert.deepEqual(splitColumns(SUPPER_ROW, SUPPER_LINES, splitAsk({ to: 'line', lineId: 'supper-line', body: { items: 3 } }), {}, null), { ok: false, status: 400, field: 'items', words: 'items must be text, or null for none' });
  // The routines PATCH: its lines read whole (items among them), the copy written with them — on the line it held, so no cited line moved.
  const route = code(PATCH_ROUTE);
  const tx = route.slice(route.indexOf('const split = () => prisma.$transaction('), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  assert.ok(tx.includes("const lines = await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id, is_active: true }, orderBy: { step_order: 'asc' } });"), 'whole rows — no select');
  assert.ok(tx.includes('duration_minutes: l.duration_minutes, time_of_day: l.time_of_day, items: l.items, created_by: userEmail } });'), 'the copy carries the line’s ITEMS');
  const lines = linesOf(PATCH_ROUTE);
  assert.match(lines[187], /^export async function PATCH\(/, 'routines/[id]/route.ts:188 did not move');
  assert.match(lines[944], /^export async function DELETE\(/, 'routines/[id]/route.ts:945 did not move');
  void ZONE;
});

// ── PART 1 · I7 THE MOVE ─────────────────────────────────────────────────────

test('P1-I7 the move copies each line’s own ITEMS with it, beside its notes — the source lines read whole', () => {
  const src = code(MOVE_ROUTE);
  assert.ok(src.includes("include: { steps: { where: { is_active: true }, orderBy: { step_order: 'asc' } } },"), 'the lines read whole');
  const copy = src.slice(src.indexOf('await tx.operations_routine_steps.createMany({'));
  inOrder(copy.slice(0, copy.indexOf('}))')), ['activity: s.activity,', 'notes: s.notes,', 'items: s.items,', 'created_by: userEmail,'], 'the copy');
});
