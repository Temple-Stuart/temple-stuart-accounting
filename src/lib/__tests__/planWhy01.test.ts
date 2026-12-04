/**
 * PLANWHY-01 (Alex, 2026-12-04) — WHY: WHY THE PLACE WAS PICKED, ON THE PLAN'S VENDOR ROW.
 *
 * PART 1 — THE COLUMN AND ITS WRITERS. planned_item_vendors.why (20261204120000_planwhy_01_plan_why): VARCHAR(280), nullable, a CHECK that it is
 * NULL or says something — items' CHECK, word for word. The plan-vendors POST takes why beside items and bookedViaId, the same way
 * (planVendor.ts readPlanWhy, itemsAfter): a text sets it, null or a blank clears it, absent keeps what the row holds; a change of the why
 * alone is answered 'why'; its DELETE clears the row with it; both audits say it. The routines PATCH's split gives the every-day row's why
 * with its vendor, booked via and items; its carry moves a row by id; its book move re-points vendor_id and booked_via_id as it did. The
 * vendor law: ONE pinned shape widened by the one column, clause 1's dated note, clause 3's proof of the new CHECK.
 *
 * The pure rules are DRIVEN; the migration, the schema, the routes and the law are read from source with comments stripped (TEST-TRUTH-01) — no
 * database, no request, no clock. Made-up names and lines only ("Harbor Hostel", "Blue Gull Noodles", "closest bowl to the ferry"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import { PLANNED_ITEMS_MAX, PLAN_WHY_MAX, itemsAfter, readPlanWhy, readPlannedItems, writeFor, type HeldVendor } from '../operations/planVendor';

const MIGRATION_DIR = '20261204120000_planwhy_01_plan_why';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const PV_ROUTE = 'src/app/api/operations/plan-vendors/route.ts';
const ROUTINE_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const LAW = 'scripts/assert-tool-registry.ts';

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

const LINE = 'closest bowl to the ferry';

// ── PART 1 · W1 THE MIGRATION ────────────────────────────────────────────────

test('P1-W1 the migration: why VARCHAR(280), nullable, and a CHECK that it is NULL or says something — items’ CHECK, word for word; two statements — no default, no backfill, no index, no key, no trigger touched; the newest migration, after VIA-01’s', () => {
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.equal(dirs[dirs.length - 1], MIGRATION_DIR, 'the newest timestamped migration');
  assert.equal(dirs[dirs.length - 2], '20261201130000_via_01_booked_via', 'right after VIA-01’s');
  const sql = flat(code(MIGRATION));
  inOrder(sql, [
    'ALTER TABLE "planned_item_vendors" ADD COLUMN "why" VARCHAR(280);',
    'ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_why_not_blank" CHECK ("why" IS NULL OR length(btrim("why")) > 0);',
  ], 'the column and its CHECK');
  // items' column and CHECK, the pattern (TIMESHEET-04a): the same words, the column's name alone differing.
  const itemsSql = flat(code('prisma/migrations/20261127160000_timesheet_04_tag_items_notes/migration.sql'));
  const ITEMS = ['ALTER TABLE "planned_item_vendors" ADD COLUMN "items" VARCHAR(280);', 'ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_items_not_blank" CHECK ("items" IS NULL OR length(btrim("items")) > 0);'];
  for (const statement of ITEMS) {
    assert.ok(itemsSql.includes(statement), statement);
    assert.ok(sql.includes(statement.split('items').join('why')), 'exactly as items’ reads');
  }
  // Nothing else: no default, no backfill, no index, no key, no trigger or function, nothing dropped; the column admits NULL.
  assert.equal(count(sql, ';'), 2, 'two statements');
  assert.doesNotMatch(sql, /\bDEFAULT\b|NOT NULL|INSERT INTO|DELETE FROM|UPDATE "\w+" SET|\bDROP\b|\bINDEX\b|FOREIGN KEY|CREATE (OR REPLACE )?(FUNCTION|TRIGGER)|ADD VALUE/i);
  const header = comments(MIGRATION);
  for (const words of ['WHY: WHY THE PLACE WAS PICKED', 'VARCHAR(280), NULL: none said', 'exactly as items\' CHECK reads', 'a write of why alone does not fire it', 'No default, no backfill, no index', 'AUTHORED, NOT APPLIED to any database', 'scripts/migrate-gate.ts']) {
    assert.ok(header.includes(words), words);
  }
  // ITEMS-01's trigger fires on items and step_id alone — a why write does not fire it.
  assert.ok(flat(code('prisma/migrations/20261201120000_items_01_line_items/migration.sql')).includes('BEFORE INSERT OR UPDATE OF "items", "step_id" ON "planned_item_vendors"'));
});

// ── PART 1 · W2 THE SCHEMA ───────────────────────────────────────────────────

test('P1-W2 the schema holds its lines: 4,848; why stands at :409, after booked_via_id — VarChar(280), nullable — on the line its doc comment’s blank gave up; the model opens at :397 and closes at :420; no line from :410 on moved', () => {
  const schema = code(SCHEMA);
  const lines = linesOf(SCHEMA);
  assert.equal(lines.length, 4848, 'the schema’s length — its lines are cited');
  assert.equal(lines[396], 'model planned_item_vendors {', ':397 — a line higher');
  assert.match(lines[406], /^\s+items\s+String\?\s+@db\.VarChar\(280\)\s*$/, ':407');
  assert.match(lines[407], /^\s+booked_via_id\s+String\?\s+@db\.Uuid\s*$/, ':408');
  assert.match(lines[408], /^\s+why\s+String\?\s+@db\.VarChar\(280\)\s*$/, ':409 — the field, the last scalar');
  // From :410 on, where it was: the relations, the indexes, the map, the close.
  assert.match(lines[409], /^\s+user\s+users\s+@relation\(fields: \[user_id\], references: \[id\], onDelete: Cascade\)$/, ':410');
  assert.match(lines[414], /^\s+booked_via\s+operations_vendor_directory\?\s+@relation\("planned_booked_via", fields: \[booked_via_id\], references: \[id\], onDelete: Restrict\)$/, ':415');
  assert.match(lines[418], /^\s+@@map\("planned_item_vendors"\)$/, ':419');
  assert.equal(lines[419], '}', ':420');
  assert.equal(lines[420], '', ':421');
  assert.match(lines[3689], /^\s+why\s+String\?\s+@db\.Text$/, ':3690 — another model’s why, where it was');
  assert.equal(lines[4296], 'model operations_vendor_directory {', ':4297 — the registry cites it');
  assert.match(lines[4322], /^\s+@@unique\(\[user_id, entity_id, vendor_name\]\)$/, ':4323');
  // One why in the model, no index on it, no relation.
  const model = schema.slice(schema.indexOf('model planned_item_vendors {'), schema.indexOf('@@map("planned_item_vendors")'));
  assert.equal((model.match(/\bwhy\b/g) ?? []).length, 1);
  assert.deepEqual([...model.matchAll(/@@index\(\[([^\]]+)\]\)/g)].map((m) => m[1]), ['user_id, occurrence_at', 'vendor_id', 'booked_via_id']);
  // Its doc comment gave up its one blank line — and nothing else: nineteen lines, each saying something.
  const doc = comments(SCHEMA).split('\n').slice(377, 396);
  assert.equal(doc.length, 19);
  assert.match(doc[0], /^\/\/\/ VENDOR-01 \(2026-09-29\) — THE VENDOR IS PLANNED/);
  assert.match(doc[18], /^\/\/\/ plan names cannot vanish \(Restrict\); a deleted user's rows go with them\.$/);
  for (const line of doc) assert.match(line, /^\/\/\/ \S/, 'no blank line left in it');
  assert.match(comments(SCHEMA), /PLANWHY-01 \(Alex, 2026-12-04\): WHY — why the place was picked, one line in the person's own words, on the plan's vendor row at that row's own grain; never blank/);
});

// ── PART 1 · W3 THE READ OF A WHY ────────────────────────────────────────────

test('P1-W3 readPlanWhy: absent keeps; null and a blank clear; a text is the one line the row keeps, spaced as items are; a control character, 281 characters and anything that is not text are refused 400 by name', () => {
  assert.equal(PLAN_WHY_MAX, 280);
  assert.equal(PLAN_WHY_MAX, PLANNED_ITEMS_MAX, 'the length of an items line');
  // Kept, cleared.
  assert.deepEqual(readPlanWhy(undefined), { ok: true, said: undefined }, 'the body does not name it — kept');
  assert.deepEqual(readPlanWhy(null), { ok: true, said: null }, 'null clears');
  for (const blank of ['', '   ', ' \n\t ']) assert.deepEqual(readPlanWhy(blank), { ok: true, said: null }, `${JSON.stringify(blank)} clears`);
  // Set — spaced as readPlannedItems spaces items: trimmed, every run of white space one space, so one line.
  assert.deepEqual(readPlanWhy(LINE), { ok: true, said: LINE });
  const typed = `  closest   bowl\n to the\tferry `;
  assert.deepEqual(readPlanWhy(typed), { ok: true, said: LINE });
  assert.deepEqual(readPlannedItems(typed), { ok: true, items: LINE }, 'items, spaced the same way');
  // Refused by name, 400: not text, a control character, past 280 — counted in characters, as items are.
  for (const bad of [7, true, {}, []]) assert.deepEqual(readPlanWhy(bad), { ok: false, status: 400, error: 'bad-why', message: 'why must be text, or null for none' }, JSON.stringify(bad));
  assert.deepEqual(readPlanWhy(`closest bowl\u0000 to the ferry`), { ok: false, status: 400, error: 'bad-why', message: 'control characters are not a why' });
  assert.deepEqual(readPlanWhy('x'.repeat(280)), { ok: true, said: 'x'.repeat(280) }, '280 stand');
  assert.deepEqual(readPlanWhy('x'.repeat(281)), { ok: false, status: 400, error: 'bad-why', message: 'a why is at most 280 characters — this is 281' });
  assert.deepEqual(readPlanWhy('𝒙'.repeat(280)), { ok: true, said: '𝒙'.repeat(280) }, 'a character outside the basic plane counts once');
  assert.equal((readPlanWhy('𝒙'.repeat(281)) as { message: string }).message, 'a why is at most 280 characters — this is 281');
  // What a row holds after a write — itemsAfter's reading, as the booked via reads it.
  assert.equal(itemsAfter(null, LINE), LINE, 'set');
  assert.equal(itemsAfter(LINE, undefined), LINE, 'kept when absent');
  assert.equal(itemsAfter(LINE, null), null, 'cleared');
});

// ── PART 1 · W4 THE POST ─────────────────────────────────────────────────────

const VENDOR = '00000000-0000-4000-8000-0000000000a1';
const OTHER = '00000000-0000-4000-8000-0000000000b2';
const held = (vendorId: string): HeldVendor => ({ id: 'row-1', occurrenceAt: null, vendorId, vendorName: 'Harbor Hostel' });
/** The route's own decision over the rule's writeFor and itemsAfter: what it answers, and the why the row holds after. */
const decide = (existing: HeldVendor | null, now: { items: string | null; via: string | null; why: string | null }, vendorId: string, said: { items?: string | null; via?: string | null; why?: string | null }): readonly [string, string | null] => {
  const write = writeFor(existing, vendorId);
  const itemsNow = existing === null ? null : now.items;
  const viaNow = existing === null ? null : now.via;
  const whyNow = existing === null ? null : now.why;
  const itemsNext = itemsAfter(itemsNow, said.items);
  const viaNext = itemsAfter(viaNow, said.via);
  const whyNext = itemsAfter(whyNow, said.why);
  if (write === 'unchanged' && itemsNext === itemsNow && viaNext === viaNow && whyNext === whyNow) return ['unchanged', whyNow];
  return [write === 'create' ? 'set' : write === 'replace' ? 'replaced' : itemsNext === itemsNow ? viaNext === viaNow ? 'why' : 'via' : 'items', whyNext];
};

test('P1-W4 the POST takes why beside items and bookedViaId, the same way: set, kept when absent, cleared; nothing written when the vendor, the items, the booked via and the why are all unchanged; a change of the why alone is answered "why" — "items" and "via" before it, as they were', () => {
  const src = code(PV_ROUTE);
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const body = raw as { kind?: unknown; id?: unknown; instant?: unknown; vendorId?: unknown; items?: unknown; bookedViaId?: unknown; why?: unknown };',
    'const items = readPlannedItems(body.items);',
    'const via = readBookedVia(body.bookedViaId); if (!via.ok) return refused(via);',
    'const why = readPlanWhy(body.why); if (!why.ok) return refused(why);',
    'if (routineRef === null && task === null) return noPlan();',
    'select: { id: true, occurrence_at: true, vendor_id: true, items: true, booked_via_id: true, why: true, vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },',
    'const whyNow = before === null ? null : before.why;',
    'const whyNext = itemsAfter(whyNow, why.said);',
    "if (write === 'unchanged' && itemsNext === itemsNow && viaNext === viaNow && whyNext === whyNow) {",
    'items: itemsNow, bookedViaId: viaNow, why: whyNow });',
    'await prisma.planned_item_vendors.create({ data: { user_id: user.id, ...addressWhere(address), vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext, why: whyNext } })',
    'await prisma.planned_item_vendors.update({ where: { id: (existing as HeldVendor).id, user_id: user.id }, data: { vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext, why: whyNext } });',
    'await writeAuditLog({',
    "write === 'replace' ? 'replaced' : itemsNext === itemsNow ? viaNext === viaNow ? 'why' : 'via' : 'items',",
    'items: itemsNext, bookedViaId: viaNext, why: whyNext },',
  ], 'the POST');
  assert.equal(count(src, 'body.why'), 1, 'read once, by the rule');
  assert.equal(count(src, 'planned_item_vendors.create('), 1, 'its one create');
  assert.equal(count(src, 'planned_item_vendors.update('), 1, 'its one update');
  assert.ok(src.includes('taskAsBudgetReads, vendorFits, writeFor, readBookedVia, viaAllows, readPlanWhy, type Book,'), 'the rule imported on the line that was there');
  // The decision, driven: every case of a row, what it holds and what the body says of the why.
  const none = { items: null, via: null, why: null };
  const cases: ReadonlyArray<readonly [string, HeldVendor | null, { items: string | null; via: string | null; why: string | null }, { items?: string | null; via?: string | null; why?: string | null }, readonly [string, string | null]]> = [
    ['no row, a why said', null, none, { why: LINE }, ['set', LINE]],
    ['no row, nothing said of it', null, none, {}, ['set', null]],
    ['the same vendor, a why set', held(VENDOR), none, { why: LINE }, ['why', LINE]],
    ['the same vendor, the why kept when absent', held(VENDOR), { ...none, why: LINE }, {}, ['unchanged', LINE]],
    ['the same vendor, the same why said', held(VENDOR), { ...none, why: LINE }, { why: LINE }, ['unchanged', LINE]],
    ['the same vendor holding none, none said', held(VENDOR), none, { why: null }, ['unchanged', null]],
    ['the same vendor, the why cleared', held(VENDOR), { ...none, why: LINE }, { why: null }, ['why', null]],
    ['the same vendor, another why', held(VENDOR), { ...none, why: LINE }, { why: 'the one open after the last ferry' }, ['why', 'the one open after the last ferry']],
    ['items and the why both change — answered items', held(VENDOR), { ...none, why: LINE }, { items: 'two bowls', why: null }, ['items', null]],
    ['the booked via and the why both change — answered via', held(VENDOR), { ...none, why: LINE }, { via: OTHER, why: null }, ['via', null]],
    ['items alone change — the why stays', held(VENDOR), { ...none, why: LINE }, { items: 'two bowls' }, ['items', LINE]],
    ['another vendor, nothing said — the row keeps its why', held(OTHER), { ...none, why: LINE }, {}, ['replaced', LINE]],
    ['another vendor, its why cleared', held(OTHER), { ...none, why: LINE }, { why: null }, ['replaced', null]],
  ];
  for (const [what, existing, now, said, expected] of cases) assert.deepEqual(decide(existing, now, VENDOR, said), expected, what);
  // The cited lines held: the route keeps its length, its POST at :78 and its DELETE at :223.
  const lines = linesOf(PV_ROUTE);
  assert.equal(lines.length, 297);
  assert.match(lines[77], /^export async function POST\(request: NextRequest\) \{/);
  assert.match(lines[222], /^export async function DELETE\(request: NextRequest\) \{/);
  // The grain's 409, ITEMS-01's and the taken one stand.
  inOrder(src.slice(src.indexOf('function answerFailure(')), ['if (isGrainRefusal(error)) {', 'if (isLineItemsRefusal(error)) {', "error.code === 'P2002'", 'return failClosedResponse(stage, message, error);'], 'the races');
});

// ── PART 1 · W5 THE DELETE AND THE TWO AUDITS ────────────────────────────────

test('P1-W5 the DELETE clears the row — its why goes with it — and its audit says so; the POST’s audit says the why before → after, and a change of the why alone is said as one', () => {
  const src = code(PV_ROUTE);
  const del = handlerOf(src, 'DELETE');
  inOrder(del, [
    'include: { vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },',
    'const { vendor, booked_via, ...before } = row;',
    'await prisma.planned_item_vendors.delete({ where: { id: row.id, user_id: user.id } });',
    'payload: { before, after: null, metadata: { address: addressMeta(address), vendor_name: vendor.vendor_name, booked_via: { before: booked_via === null ? null : { id: before.booked_via_id, vendor_name: booked_via.vendor_name }, after: null }, why: { before: before.why, after: null } } },',
  ], 'the DELETE');
  assert.doesNotMatch(del, /readPlanWhy|whyNext|whyNow|body\.why/, 'it reads no why of a body — the row’s own goes with it');
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    "description: write === 'unchanged' ? itemsNext === itemsNow ? viaNext === viaNow ? `${whyNext === null ? 'Cleared' : 'Set'} the why of a plan at \"${fits.vendor.vendor_name}\"` : `${viaNext === null ? 'Cleared' : 'Set'} the booked via of a plan at \"${fits.vendor.vendor_name}\"` : `${itemsNext === null ? 'Cleared' : 'Set'} the planned items of a plan at \"${fits.vendor.vendor_name}\"` : `Set the vendor of a plan to \"${fits.vendor.vendor_name}\"` },",
    'before,',
    'after,',
    'booked_via: { before: viaNow === null ? null : { id: viaNow, vendor_name: viaNameNow }, after: viaNext === null ? null : { id: viaNext, vendor_name: viaNameNext } }, why: { before: whyNow, after: whyNext } },',
  ], 'the POST’s audit');
  assert.equal(count(src, "'operations_plan_vendor_set'"), 1);
  assert.equal(count(src, "'operations_plan_vendor_cleared'"), 1);
});

// ── PART 1 · W6 THE SPLIT ────────────────────────────────────────────────────

test('P1-W6 the split: its give copies the every-day row’s why beside its vendor_id, booked_via_id and items — the every-day row read whole; its carry moves a day’s own row by id, its why with it; the book move’s read and re-point name no why', () => {
  const route = code(ROUTINE_ROUTE);
  const tx = route.slice(route.indexOf('const split = () => prisma.$transaction('), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  inOrder(tx, [
    'const everyDay = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: null } });',
    'const after = await tx.planned_item_vendors.update({ where: { id: v.id }, data: { routine_id: v.routine_id === null ? null : created.id, step_id: v.step_id === null ? null : lineOf(v.step_id), occurrence_at: carryOf(v.occurrence_at as Date) } });',
    'const row = await tx.planned_item_vendors.create({ data: { user_id: user.id, routine_id: e.routine_id === null ? null : created.id, step_id: e.step_id === null ? null : lineOf(e.step_id), occurrence_at: givenAt, vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items, why: e.why } });',
  ], 'the split');
  // The whole route names the why there and nowhere else: the give's key and its value.
  assert.equal((route.match(/\bwhy\b/g) ?? []).length, 2, '`why: e.why` — once');
  // The book move: its read and its re-point as they were — a why stays on its row.
  assert.equal(count(route, 'select: { id: true, routine_id: true, step_id: true, occurrence_at: true, items: true, vendor_id: true, vendor: { select: { id: true, vendor_name: true, instagram_tag: true } }, booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } } },'), 1, 'the move’s read');
  assert.equal(count(route, 'const after = await tx.planned_item_vendors.update({ where: { id: p.id }, data: { vendor_id: to.vendor, booked_via_id: to.via } });'), 1, 'the move’s re-point');
  const lines = linesOf(ROUTINE_ROUTE);
  assert.equal(lines.length, 1007, 'the route’s length — its lines are cited');
  assert.match(lines[187], /^export async function PATCH\(/, ':188');
  assert.match(lines[944], /^export async function DELETE\(/, ':945');
});

// ── PART 1 · W7 THE VENDOR LAW ───────────────────────────────────────────────

test('P1-W7 the vendor law, in place (11,254 lines): the split’s give pinned to its new shape — once in the route, widened by why alone; the re-point’s shape as it was; clause 1’s dated PLANWHY-01 note; clause 3 proves the new migration’s CHECK — and each check, run over a broken source, fails', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const shapeLine = lawLines.find((l) => l.startsWith('const PV_REKEY_WRITE = /'));
  if (shapeLine === undefined) return assert.fail('the shapes’ line');
  const shapeOf = (name: string): RegExp => { const head = `const ${name} = /`; const from = shapeLine.indexOf(head) + head.length; return new RegExp(shapeLine.slice(from, shapeLine.indexOf('/;', from))); };
  const GIVE = shapeOf('PV_SPLIT_GIVE');
  const MOVE_WRITE = shapeOf('PV_MOVE_WRITE');
  const CARRY = shapeOf('PV_SPLIT_CARRY');
  assert.equal(GIVE.source, String.raw`\.planned_item_vendors\.create\(\{ data: \{ user_id: user\.id, routine_id: e\.routine_id === null \? null : created\.id, step_id: e\.step_id === null \? null : lineOf\(e\.step_id\), occurrence_at: givenAt, vendor_id: e\.vendor_id, booked_via_id: e\.booked_via_id, items: e\.items, why: e\.why \} \}\)`);
  assert.equal(MOVE_WRITE.source, String.raw`\.planned_item_vendors\.update\(\{ where: \{ id: p\.id \}, data: \{ vendor_id: to\.vendor, booked_via_id: to\.via \} \}\)`, 'the re-point’s shape, as it was');
  assert.doesNotMatch(CARRY.source, /why/, 'the carry names no column but the plan’s and the instant');
  // Each once in the route as it stands; a give without the column, or with another's, and a re-point that takes it, are no shape of the law's.
  const route = code(ROUTINE_ROUTE);
  const hits = (src: string, re: RegExp): number => (src.match(new RegExp(re.source, 'g')) ?? []).length;
  assert.deepEqual([hits(route, GIVE), hits(route, MOVE_WRITE), hits(route, CARRY)], [1, 1, 1]);
  const GIVE_CALL = 'booked_via_id: e.booked_via_id, items: e.items, why: e.why } });';
  const MOVE_CALL = 'data: { vendor_id: to.vendor, booked_via_id: to.via } });';
  assert.equal(count(route, GIVE_CALL), 1);
  assert.equal(count(route, MOVE_CALL), 1);
  for (const [what, broken, re] of [
    ['the give without the why', route.replace(GIVE_CALL, 'booked_via_id: e.booked_via_id, items: e.items } });'), GIVE],
    ['the give with the items for it', route.replace(GIVE_CALL, 'booked_via_id: e.booked_via_id, items: e.items, why: e.items } });'), GIVE],
    ['the give with a why of its own', route.replace(GIVE_CALL, 'booked_via_id: e.booked_via_id, items: e.items, why: null } });'), GIVE],
    ['the re-point taking the why', route.replace(MOVE_CALL, 'data: { vendor_id: to.vendor, booked_via_id: to.via, why: null } });'), MOVE_WRITE],
  ] as const) assert.equal(hits(broken, re), 0, what);
  // Clause 1's words: the dated note, after VIA-01's; clause 3's words and its proof.
  assert.match(comments(LAW), /its shape unchanged\. PLANWHY-01 \(Alex, 2026-12-04 — his ask; HARD GATE 3\): a vendor row says why the place was picked — its why \(why, one line, never blank\) — so ONE pinned shape widens by that one column and nothing else: the split's give copies the every-day row's why with its vendor_id, booked_via_id and items \(the sixth\)\. The book move's re-point writes vendor_id and booked_via_id as it did — a why stays on its row; the split's carry moves a row by id, its why with it\.\n/);
  assert.match(comments(LAW), /VIA-01: and VIA-01's migration RESTRICT on booked_via_id and its CHECK that it is never the row's vendor_id\. PLANWHY-01: and PLANWHY-01's migration's CHECK that a row's why is NULL or says something, as items' is\.\n/);
  const law = code(LAW);
  assert.ok(law.includes(`const PV_WHY_MIGRATION = '${MIGRATION}';`));
  const CHECK = /ADD CONSTRAINT "planned_item_vendors_why_not_blank" CHECK \("why" IS NULL OR length\(btrim\("why"\)\) > 0\);/;
  assert.ok(law.includes(`else if (!${CHECK.toString()}.test(codeOf(PV_WHY_MIGRATION).replace(/\\s+/g, ' '))) pvFail(`), 'clause 3 proves the CHECK');
  assert.ok(law.includes('if (!existsSync(resolve(ROOT, PV_WHY_MIGRATION))) pvFail('), 'and that the migration is there');
  const sql = code(MIGRATION).replace(/\s+/g, ' ');
  assert.equal(CHECK.test(sql), true, 'the migration holds it');
  assert.equal(CHECK.test(sql.replace(' OR length(btrim("why")) > 0', '')), false, 'a CHECK that lets a blank stand');
  assert.equal(CHECK.test(sql.replace('"planned_item_vendors_why_not_blank"', '"planned_item_vendors_why"')), false, 'a CHECK of another name');
  // The ✔ line names what passed.
  assert.ok(law.includes('given the vendor, booked via (VIA-01), items and why (PLANWHY-01) of the plan’s every-day row, once each — ROW-02)'));
  assert.ok(law.includes("never the row's own vendor — and, PLANWHY-01, a why that is NULL or says something;"));
});
