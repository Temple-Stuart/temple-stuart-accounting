/**
 * VIA-01 (Alex, 2026-11-30) — BOOKED VIA: WHO WAS PAID, BESIDE THE BUSINESS; ITS OWN INSTAGRAM TAG.
 *
 * PART 1 — THE COLUMN AND ITS WRITERS. planned_item_vendors.booked_via_id (20261201130000_via_01_booked_via): UUID, nullable, a foreign key to
 * the one vendor list ON DELETE RESTRICT, a CHECK that it is never the row's own vendor_id, an index. The plan-vendors POST takes bookedViaId
 * beside items, the same way (planVendor.ts readBookedVia, itemsAfter, vendorFits, viaAllows); its DELETE clears the row with it; the audit says
 * both. The routines PATCH's split gives the every-day row's booked via with its vendor; its book move matches a row's booked via in the target
 * book by name as its vendor is (bookMove.ts), adds one the book lacks, and writes both in the row's one re-point. The vendor law: two pinned
 * shapes widened by the one column, clause 1's dated note, clause 3's proofs.
 *
 * The pure rules are DRIVEN; the migration, the schema, the routes and the law are read from source with comments stripped (TEST-TRUTH-01) — no
 * database, no request, no clock. Made-up names only ("Harbor Hostel", "Blue Gull Booking", "harbor.hostel"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import { VIA_IS_VENDOR_WORDS, itemsAfter, readBookedVia, vendorFits, viaAllows, type Book, type VendorFacts } from '../operations/planVendor';
import { MOVE_VENDOR_NAME_TWICE_WORDS, bookMove, type BookMoveInput, type BookMoveVendor, type BookMoveVendorRow } from '../operations/bookMove';

const MIGRATION_DIR = '20261201130000_via_01_booked_via';
const MIGRATION = `prisma/migrations/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const PV_ROUTE = 'src/app/api/operations/plan-vendors/route.ts';
const ROUTINE_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const BOOK_MOVE = 'src/lib/operations/bookMove.ts';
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

// ── PART 1 · V1 THE MIGRATION ────────────────────────────────────────────────

test('P1-V1 the migration: booked_via_id UUID, nullable — a foreign key to the vendor list ON DELETE RESTRICT (as vendor_id), a CHECK that it is never the row’s own vendor_id, an index; no default, no backfill, no trigger touched; the newest migration, after ITEMS-01’s', () => {
  const dirs = readdirSync(resolve(process.cwd(), 'prisma/migrations')).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.equal(dirs[dirs.length - 1], MIGRATION_DIR, 'the newest timestamped migration');
  assert.equal(dirs[dirs.length - 2], '20261201120000_items_01_line_items', 'right after ITEMS-01’s');
  const sql = flat(code(MIGRATION));
  inOrder(sql, [
    'ALTER TABLE "planned_item_vendors" ADD COLUMN "booked_via_id" UUID;',
    'ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_booked_via_id_fkey" FOREIGN KEY ("booked_via_id") REFERENCES "operations_vendor_directory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;',
    'ALTER TABLE "planned_item_vendors" ADD CONSTRAINT "planned_item_vendors_booked_via_not_vendor" CHECK ("booked_via_id" IS NULL OR "booked_via_id" <> "vendor_id");',
    'CREATE INDEX "planned_item_vendors_booked_via_id_idx" ON "planned_item_vendors"("booked_via_id");',
  ], 'the column, its key, its CHECK and its index');
  // vendor_id's own key, the pattern (VENDOR-01).
  assert.ok(flat(code('prisma/migrations/20260929190000_vendor_01_planned_item_vendors/migration.sql')).includes('ADD CONSTRAINT "planned_item_vendors_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "operations_vendor_directory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;'));
  // Nothing else: no default, no backfill, no trigger or function, nothing dropped; the column admits NULL.
  assert.equal(count(sql, ';'), 4, 'four statements');
  assert.doesNotMatch(sql, /\bDEFAULT\b|NOT NULL|INSERT INTO|DELETE FROM|UPDATE "\w+" SET|\bDROP\b|CREATE (OR REPLACE )?(FUNCTION|TRIGGER)|ADD VALUE/i);
  const header = comments(MIGRATION);
  for (const words of ['BOOKED VIA', 'ON DELETE RESTRICT', 'never the row\'s own vendor_id', 'a write of booked_via_id alone does not fire it', 'No default, no backfill', 'AUTHORED, NOT APPLIED to any database', 'scripts/migrate-gate.ts']) {
    assert.ok(header.includes(words), words);
  }
  // ITEMS-01's trigger fires on items and step_id alone — a booked-via write does not fire it.
  assert.ok(flat(code('prisma/migrations/20261201120000_items_01_line_items/migration.sql')).includes('BEFORE INSERT OR UPDATE OF "items", "step_id" ON "planned_item_vendors"'));
});

// ── PART 1 · V2 THE SCHEMA ───────────────────────────────────────────────────

test('P1-V2 the schema holds its lines: 4,848; the model names its vendor and its booked via (two named relations, RESTRICT each) and indexes it; the directory names both back-relations, the new one on its blank line; no line after the model’s close (:420) moved — :4297 is still the directory’s model line', () => {
  const schema = code(SCHEMA);
  const lines = linesOf(SCHEMA);
  assert.equal(lines.length, 4848, 'the schema’s length — its lines are cited');
  // planned_item_vendors' block (:378–:420): the model opens a line higher, closes at :420.
  assert.equal(lines[397], 'model planned_item_vendors {');
  assert.equal(lines[419], '}', 'the model’s close, where it was');
  assert.equal(lines[420], '', 'and the line after it');
  const model = schema.slice(schema.indexOf('model planned_item_vendors {'), schema.indexOf('@@map("planned_item_vendors")'));
  assert.match(model, /\n\s*items\s+String\?\s+@db\.VarChar\(280\)\s*\n\s*booked_via_id\s+String\?\s+@db\.Uuid\s*\n/, 'after items — the last scalar');
  assert.match(model, /\n\s*vendor\s+operations_vendor_directory\s+@relation\("planned_vendor", fields: \[vendor_id\], references: \[id\], onDelete: Restrict\)\s*\n\s*booked_via\s+operations_vendor_directory\?\s+@relation\("planned_booked_via", fields: \[booked_via_id\], references: \[id\], onDelete: Restrict\)\s*\n/);
  assert.match(model, /@@index\(\[vendor_id\]\)\s*\n\s*@@index\(\[booked_via_id\]\)\s*\n/);
  assert.match(model, /occurrence_at DateTime\? @db\.Timestamptz\(6\)\s*\n/, 'its field comment written inline');
  assert.match(comments(SCHEMA), /VIA-01 \(Alex, 2026-11-30\): BOOKED VIA — who was paid when it is not the vendor/);
  // The directory: its model line, its tag, both back-relations — the new one on the blank line before @@unique.
  assert.equal(lines[4296], 'model operations_vendor_directory {', ':4297 — the registry cites it (billpay01 reads it)');
  assert.match(lines[4299], /^\s+entity_id\s+String$/, ':4300');
  assert.match(lines[4307], /^\s+last_paid_amount_usd\s+Decimal\?/, ':4308');
  assert.match(lines[4316], /^\s+instagram_tag\s+String\?\s+@db\.VarChar\(30\)/, ':4317');
  assert.match(lines[4320], /^\s+planned_item_vendors\s+planned_item_vendors\[\]\s+@relation\("planned_vendor"\)$/, ':4321 — named');
  assert.match(lines[4321], /^\s+booked_via_plans\s+planned_item_vendors\[\]\s+@relation\("planned_booked_via"\)/, ':4322 — the blank line, taken');
  assert.match(lines[4322], /^\s+@@unique\(\[user_id, entity_id, vendor_name\]\)$/, ':4323 — where it was');
});

// ── PART 1 · V3 THE POST ─────────────────────────────────────────────────────

const HARBOR: VendorFacts = { id: '00000000-0000-4000-8000-0000000000a1', vendor_name: 'Harbor Hostel', entity_id: 'P', is_active: true };
const GULL: VendorFacts = { id: '00000000-0000-4000-8000-0000000000b2', vendor_name: 'Blue Gull Booking', entity_id: 'P', is_active: true };
const PERSONAL: Book = { id: 'P', name: 'Personal', entity_type: 'personal' };
const BUSINESS: Book = { id: 'B', name: 'Business', entity_type: 'sole_prop' };

test('P1-V3 the POST takes bookedViaId beside items, the same way: a vendor id sets it, null clears it, absent keeps what the row holds — checked as the vendor is (the caller’s, active, in the plan’s book); the row’s own vendor refused 409 by name, either way round, before any write; unchanged writes nothing', () => {
  // Read as items are: absent, null, a string; anything else refused 400 in its words.
  assert.deepEqual(readBookedVia(undefined), { ok: true, said: undefined });
  assert.deepEqual(readBookedVia(null), { ok: true, said: null });
  assert.deepEqual(readBookedVia(GULL.id), { ok: true, said: GULL.id });
  for (const bad of [7, true, {}, []]) assert.deepEqual(readBookedVia(bad), { ok: false, status: 400, error: 'bad-booked-via', message: 'bookedViaId must be a vendor id, or null for none' }, JSON.stringify(bad));
  // After the write, by itemsAfter — the one reading of "unchanged": set, kept when absent, cleared with null.
  assert.equal(itemsAfter(null, GULL.id), GULL.id, 'set');
  assert.equal(itemsAfter(GULL.id, undefined), GULL.id, 'kept when absent');
  assert.equal(itemsAfter(GULL.id, null), null, 'cleared with null');
  // Checked as the vendor is — vendorFits, its refusals as they stand.
  assert.deepEqual(vendorFits(GULL, PERSONAL, [PERSONAL, BUSINESS]), { ok: true, vendor: GULL });
  assert.deepEqual(vendorFits(null, PERSONAL, [PERSONAL, BUSINESS]), { ok: false, status: 404, error: 'not-found', message: 'No such vendor' }, 'not the caller’s, or no such id');
  assert.equal((vendorFits({ ...GULL, entity_id: 'B' }, PERSONAL, [PERSONAL, BUSINESS]) as { error: string }).error, 'other-book', 'another book’s vendor');
  assert.equal((vendorFits({ ...GULL, is_active: false }, PERSONAL, [PERSONAL, BUSINESS]) as { error: string }).error, 'vendor-archived');
  // Never the row's own vendor — either way round.
  assert.equal(VIA_IS_VENDOR_WORDS, 'BOOKED VIA is who was paid when it is not the VENDOR — leave it blank');
  const refused = { ok: false, status: 409, error: 'via-is-vendor', message: VIA_IS_VENDOR_WORDS };
  assert.deepEqual(viaAllows(HARBOR.id, itemsAfter(null, HARBOR.id)), refused, 'bookedViaId naming the body’s own vendorId');
  assert.deepEqual(viaAllows(HARBOR.id, itemsAfter(HARBOR.id, undefined)), refused, 'a vendorId naming the booked via the row keeps, bookedViaId absent');
  assert.deepEqual(viaAllows(GULL.id, itemsAfter(GULL.id, null)), { ok: true }, 'cleared in the same body: the vendor may be the old booked via');
  assert.deepEqual(viaAllows(HARBOR.id, itemsAfter(HARBOR.id, GULL.id)), { ok: true }, 'another booked via named in the same body');
  for (const via of [null, GULL.id]) assert.deepEqual(viaAllows(HARBOR.id, via), { ok: true });
  // The route: read with items, before the plan; checked after the vendor, as the vendor is; the held rows read with it; the rule before the write.
  const src = code(PV_ROUTE);
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const body = raw as { kind?: unknown; id?: unknown; instant?: unknown; vendorId?: unknown; items?: unknown; bookedViaId?: unknown };',
    'const items = readPlannedItems(body.items);',
    'const via = readBookedVia(body.bookedViaId); if (!via.ok) return refused(via);',
    "if (typeof body.vendorId !== 'string') return NextResponse.json({ error: 'Validation', message: 'vendorId is required' }, { status: 400 });",
    'const fits = vendorFits(vendorRow, planBook, books);',
    "const viaFits = typeof via.said === 'string' ? vendorFits(isValidUuid(via.said) ? await prisma.operations_vendor_directory.findFirst({ where: { id: via.said, user_id: user.id }, select: { id: true, vendor_name: true, entity_id: true, is_active: true } }) : null, planBook, books) : null; if (viaFits !== null && !viaFits.ok) return refused(viaFits);",
    'select: { id: true, occurrence_at: true, vendor_id: true, items: true, booked_via_id: true, vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },',
    'const viaNow = before === null ? null : before.booked_via_id;',
    'const viaNext = itemsAfter(viaNow, via.said);',
    'const notVendor = viaAllows(fits.vendor.id, viaNext); if (!notVendor.ok) return refused(notVendor);',
    "if (write === 'unchanged' && itemsNext === itemsNow && viaNext === viaNow) {",
    'items: itemsNow, bookedViaId: viaNow });',
    'await prisma.planned_item_vendors.create({ data: { user_id: user.id, ...addressWhere(address), vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext } })',
    'await prisma.planned_item_vendors.update({ where: { id: (existing as HeldVendor).id, user_id: user.id }, data: { vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext } });',
    'await writeAuditLog({',
    "write === 'replace' ? 'replaced' : itemsNext === itemsNow ? 'via' : 'items',",
    'items: itemsNext, bookedViaId: viaNext },',
  ], 'the POST');
  assert.equal(count(src, 'planned_item_vendors.create('), 1, 'its one create');
  assert.equal(count(src, 'planned_item_vendors.update('), 1, 'its one update');
  assert.equal(count(src, 'operations_vendor_directory.findFirst('), 2, 'the vendor’s read and the booked via’s — each the caller’s');
  // The cited lines held: the route keeps its length, its POST at :78 and its DELETE at :223.
  const lines = linesOf(PV_ROUTE);
  assert.equal(lines.length, 297);
  assert.match(lines[77], /^export async function POST\(request: NextRequest\) \{/);
  assert.match(lines[222], /^export async function DELETE\(request: NextRequest\) \{/);
  // The grain's 409 and ITEMS-01's stand.
  inOrder(src.slice(src.indexOf('function answerFailure(')), ['if (isGrainRefusal(error)) {', 'if (isLineItemsRefusal(error)) {', 'return failClosedResponse(stage, message, error);'], 'the races');
});

// ── PART 1 · V4 THE DELETE AND THE AUDIT ─────────────────────────────────────

test('P1-V4 the DELETE clears the row — its booked via goes with it — and says both; the POST’s audit says the booked via before → after, its id and its name; a change of the booked via alone is said as one', () => {
  const src = code(PV_ROUTE);
  const del = handlerOf(src, 'DELETE');
  inOrder(del, [
    'include: { vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },',
    'const { vendor, booked_via, ...before } = row;',
    'await prisma.planned_item_vendors.delete({ where: { id: row.id, user_id: user.id } });',
    "description: `Cleared the vendor \"${vendor.vendor_name}\"${booked_via === null ? '' : ` (booked via \"${booked_via.vendor_name}\")`} from a plan` },",
    'payload: { before, after: null, metadata: { address: addressMeta(address), vendor_name: vendor.vendor_name, booked_via: { before: booked_via === null ? null : { id: before.booked_via_id, vendor_name: booked_via.vendor_name }, after: null } } },',
  ], 'the DELETE');
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const viaNameNow = before === null || before.booked_via === null ? null : before.booked_via.vendor_name;',
    'const viaNameNext = via.said === undefined ? viaNameNow : viaFits === null ? null : viaFits.vendor.vendor_name;',
    "description: write === 'unchanged' ? itemsNext === itemsNow ? `${viaNext === null ? 'Cleared' : 'Set'} the booked via of a plan at \"${fits.vendor.vendor_name}\"` : `${itemsNext === null ? 'Cleared' : 'Set'} the planned items of a plan at \"${fits.vendor.vendor_name}\"` : `Set the vendor of a plan to \"${fits.vendor.vendor_name}\"` },",
    'before,',
    'after,',
    'booked_via: { before: viaNow === null ? null : { id: viaNow, vendor_name: viaNameNow }, after: viaNext === null ? null : { id: viaNext, vendor_name: viaNameNext } } },',
  ], 'the POST’s audit');
});

// ── PART 1 · V5 THE SPLIT ────────────────────────────────────────────────────

test('P1-V5 the split: its carry moves a day’s own row by id — its booked via rides it; its give copies the every-day row’s booked_via_id beside its vendor_id and items; the every-day row read whole', () => {
  const route = code(ROUTINE_ROUTE);
  const tx = route.slice(route.indexOf('const split = () => prisma.$transaction('), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  inOrder(tx, [
    'const everyDay = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: null } });',
    'const after = await tx.planned_item_vendors.update({ where: { id: v.id }, data: { routine_id: v.routine_id === null ? null : created.id, step_id: v.step_id === null ? null : lineOf(v.step_id), occurrence_at: carryOf(v.occurrence_at as Date) } });',
    'const row = await tx.planned_item_vendors.create({ data: { user_id: user.id, routine_id: e.routine_id === null ? null : created.id, step_id: e.step_id === null ? null : lineOf(e.step_id), occurrence_at: givenAt, vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items } });',
  ], 'the split');
  const lines = linesOf(ROUTINE_ROUTE);
  assert.equal(lines.length, 1007, 'the route’s length — its lines are cited');
  assert.match(lines[187], /^export async function PATCH\(/, ':188');
  assert.match(lines[944], /^export async function DELETE\(/, ':945');
});

// ── PART 1 · V6 THE BOOK MOVE ────────────────────────────────────────────────

const HOSTEL_P: BookMoveVendor = { id: 'v-hostel-p', vendor_name: 'Harbor Hostel', instagram_tag: 'harbor.hostel' };
const GULL_P: BookMoveVendor = { id: 'v-gull-p', vendor_name: 'Blue Gull Booking', instagram_tag: 'blue.gull' };
const rowOf = (id: string, vendor: BookMoveVendor, via: BookMoveVendor | null): BookMoveVendorRow => ({ id, vendor_id: vendor.id, vendor, booked_via_id: via === null ? null : via.id, booked_via: via });
const MOVE: BookMoveInput = {
  routine: { coa_code: null, budget_amount: null },
  lines: [{ id: 'stay-line', coa_code: null, budget_amount: null }],
  vendorRows: [rowOf('pv-1', HOSTEL_P, GULL_P)],
  source: { entityType: 'personal' },
  target: { word: 'Business', book: { id: 'B', name: 'Business', entityType: 'sole_prop', chart: [] }, vendors: [] },
  picked: null,
  counts: { links: 0, coded: 0, otherBook: 0 },
};
const moveWith = (over: Partial<BookMoveInput>): BookMoveInput => ({ ...MOVE, ...over });
const targetWith = (vendors: BookMoveInput['target']['vendors']): BookMoveInput['target'] => ({ ...MOVE.target, vendors });

test('P1-V6 the book move: a row’s booked via is matched in the target book by name as its vendor is — held, or added once a name (whichever row or column carries it); two of its name refused as (e); the row’s one re-point carries both, and a row whose vendor needs none but whose booked via does is re-pointed too', () => {
  // Held by name — case and spaces differing are one name.
  const held = bookMove(moveWith({ target: targetWith([{ id: 'v-hostel-b', vendor_name: 'harbor  HOSTEL' }, { id: 'v-gull-b', vendor_name: ' blue gull booking ' }]) }));
  assert.deepEqual(held, { ok: true, lines: ['stay-line'], money: null, adds: [], repoints: [{ id: 'pv-1', from: HOSTEL_P, to: { kind: 'held', vendorId: 'v-hostel-b' }, via: { from: GULL_P, to: { kind: 'held', vendorId: 'v-gull-b' } } }] });
  // Added once a name: two rows booked via one site, and a vendor and a booked via of one name, share one copy each.
  const added = bookMove(moveWith({ vendorRows: [rowOf('pv-1', HOSTEL_P, GULL_P), rowOf('pv-2', HOSTEL_P, { ...GULL_P, id: 'v-gull-p2', vendor_name: 'BLUE GULL booking' }), rowOf('pv-3', GULL_P, null)] }));
  if (!added.ok) return assert.fail('it refused');
  assert.deepEqual(added.adds, [{ key: 'harbor hostel', source: HOSTEL_P }, { key: 'blue gull booking', source: GULL_P }], 'one copy a name — its name and tag the first vendor’s');
  assert.deepEqual(added.repoints.map((r) => [r.id, r.to, r.via === null ? null : r.via.to]), [
    ['pv-1', { kind: 'added', key: 'harbor hostel' }, { kind: 'added', key: 'blue gull booking' }],
    ['pv-2', { kind: 'added', key: 'harbor hostel' }, { kind: 'added', key: 'blue gull booking' }],
    ['pv-3', { kind: 'added', key: 'blue gull booking' }, null],
  ]);
  // Re-pointed alone: the row's vendor is the target book's already; its booked via is not.
  const HOSTEL_B: BookMoveVendor = { id: 'v-hostel-b', vendor_name: 'Harbor Hostel', instagram_tag: null };
  const alone = bookMove(moveWith({ vendorRows: [rowOf('pv-1', HOSTEL_B, GULL_P)], target: targetWith([{ id: 'v-hostel-b', vendor_name: 'Harbor Hostel' }]) }));
  assert.deepEqual(alone, { ok: true, lines: ['stay-line'], money: null, adds: [{ key: 'blue gull booking', source: GULL_P }], repoints: [{ id: 'pv-1', from: HOSTEL_B, to: { kind: 'held', vendorId: 'v-hostel-b' }, via: { from: GULL_P, to: { kind: 'added', key: 'blue gull booking' } } }] });
  // Both the target book's already: nothing to re-point. Booked direct, the vendor alone moves, its via null.
  const GULL_B: BookMoveVendor = { id: 'v-gull-b', vendor_name: 'Blue Gull Booking', instagram_tag: null };
  assert.deepEqual(bookMove(moveWith({ vendorRows: [rowOf('pv-1', HOSTEL_B, GULL_B)], target: targetWith([{ id: 'v-hostel-b', vendor_name: 'Harbor Hostel' }, { id: 'v-gull-b', vendor_name: 'Blue Gull Booking' }]) })), { ok: true, lines: ['stay-line'], money: null, adds: [], repoints: [] });
  const direct = bookMove(moveWith({ vendorRows: [rowOf('pv-1', HOSTEL_P, null)] }));
  assert.deepEqual(direct.ok ? direct.repoints : null, [{ id: 'pv-1', from: HOSTEL_P, to: { kind: 'added', key: 'harbor hostel' }, via: null }]);
  // (e): two of the booked via's name in the target book — refused, nothing moved.
  const twice = targetWith([{ id: 'v-gull-b', vendor_name: 'Blue Gull Booking' }, { id: 'v-gull-b2', vendor_name: 'blue  gull booking' }]);
  assert.deepEqual(bookMove(moveWith({ target: twice })), { ok: false, status: 409, field: 'entity_id', words: MOVE_VENDOR_NAME_TWICE_WORDS('Business', 'Blue Gull Booking') });
  // A row read with a booked via that is not its booked_via_id — the read's error, thrown by name.
  assert.throws(() => bookMove(moveWith({ vendorRows: [{ ...rowOf('pv-1', HOSTEL_P, GULL_P), booked_via_id: null }] })), /^Error: bookMove: vendor row pv-1 names booked via null and was read with v-gull-p$/);
  // The route: the read carries each row's booked via; the one copy as it stood; the one re-point writes both.
  const route = code(ROUTINE_ROUTE);
  const move = route.slice(route.indexOf('const move = () => prisma.$transaction('), route.indexOf('let moved: Awaited<ReturnType<typeof move>>;'));
  inOrder(move, [
    "select: { id: true, routine_id: true, step_id: true, occurrence_at: true, items: true, vendor_id: true, vendor: { select: { id: true, vendor_name: true, instagram_tag: true } }, booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } } },",
    'const created = await tx.operations_vendor_directory.create({ data: { user_id: user.id, entity_id: target.id, vendor_name: add.source.vendor_name, instagram_tag: add.source.instagram_tag }, select: { id: true, vendor_name: true, instagram_tag: true, entity_id: true } });',
    "const idOf = (t: (typeof plan.repoints)[number]['to']): string => {",
    'const toOf = new Map(plan.repoints.map((r): [string, { readonly vendor: string; readonly via: string | null }] => [r.id, { vendor: idOf(r.to), via: r.via === null ? null : idOf(r.via.to) }]));',
    'const after = await tx.planned_item_vendors.update({ where: { id: p.id }, data: { vendor_id: to.vendor, booked_via_id: to.via } });',
  ], 'the move');
  assert.equal(count(move, 'operations_vendor_directory.create('), 1, 'ONE copy');
  assert.match(comments(BOOK_MOVE), /VIA-01 \(Alex, 2026-11-30\): a row's BOOKED VIA moves with it — matched in the target book by name exactly as its vendor is/);
});

// ── PART 1 · V7 THE VENDOR LAW ───────────────────────────────────────────────

test('P1-V7 the vendor law, in place (11,254 lines): the split’s give and the book move’s re-point pinned to their new shapes — each once in the route, each widened by booked_via_id alone; clause 1’s dated VIA-01 note; clause 3 proves the new migration’s RESTRICT and its CHECK — and each check, run over a broken source, fails', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const shapeLine = lawLines.find((l) => l.startsWith('const PV_REKEY_WRITE = /'));
  if (shapeLine === undefined) return assert.fail('the shapes’ line');
  const shapeOf = (name: string): RegExp => { const head = `const ${name} = /`; const from = shapeLine.indexOf(head) + head.length; return new RegExp(shapeLine.slice(from, shapeLine.indexOf('/;', from))); };
  const GIVE = shapeOf('PV_SPLIT_GIVE');
  const MOVE_WRITE = shapeOf('PV_MOVE_WRITE');
  const COPY = shapeOf('PV_MOVE_CREATE');
  assert.equal(GIVE.source, String.raw`\.planned_item_vendors\.create\(\{ data: \{ user_id: user\.id, routine_id: e\.routine_id === null \? null : created\.id, step_id: e\.step_id === null \? null : lineOf\(e\.step_id\), occurrence_at: givenAt, vendor_id: e\.vendor_id, booked_via_id: e\.booked_via_id, items: e\.items \} \}\)`);
  assert.equal(MOVE_WRITE.source, String.raw`\.planned_item_vendors\.update\(\{ where: \{ id: p\.id \}, data: \{ vendor_id: to\.vendor, booked_via_id: to\.via \} \}\)`);
  assert.equal(COPY.source, String.raw`\.operations_vendor_directory\.create\(\{ data: \{ user_id: user\.id, entity_id: target\.id, vendor_name: add\.source\.vendor_name, instagram_tag: add\.source\.instagram_tag \}, select: \{ id: true, vendor_name: true, instagram_tag: true, entity_id: true \} \}\)`, 'the one copy’s shape unchanged');
  // Each once in the route as it stands; a write without the column, or with another, is no shape of the law's.
  const route = code(ROUTINE_ROUTE);
  const hits = (src: string, re: RegExp): number => (src.match(new RegExp(re.source, 'g')) ?? []).length;
  assert.deepEqual([hits(route, GIVE), hits(route, MOVE_WRITE), hits(route, COPY)], [1, 1, 1]);
  const GIVE_CALL = 'vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items } });';
  const MOVE_CALL = 'data: { vendor_id: to.vendor, booked_via_id: to.via } });';
  for (const [why, broken, re] of [
    ['the give without the booked via', route.replace(GIVE_CALL, 'vendor_id: e.vendor_id, items: e.items } });'), GIVE],
    ['the give with another vendor for it', route.replace(GIVE_CALL, 'vendor_id: e.vendor_id, booked_via_id: e.vendor_id, items: e.items } });'), GIVE],
    ['the re-point of the vendor alone', route.replace(MOVE_CALL, 'data: { vendor_id: to.vendor } });'), MOVE_WRITE],
    ['the re-point with its items too', route.replace(MOVE_CALL, 'data: { vendor_id: to.vendor, booked_via_id: to.via, items: null } });'), MOVE_WRITE],
  ] as const) assert.equal(hits(broken, re), 0, why);
  // Clause 1's words: the dated note; clause 3's words and its proofs.
  assert.match(comments(LAW), /inside the split's transaction, and no other write of them\. VIA-01 \(Alex, 2026-11-30 — "ok ya add booked via IG tag column"; his yes, HARD GATE 3\): a vendor row names who was paid beside the business/);
  assert.match(comments(LAW), /A booked via the target book lacks is copied there by the move's ONE directory copy, its shape unchanged\./);
  assert.match(comments(LAW), /and RESTRICT on vendor_id\. VIA-01: and VIA-01's migration RESTRICT on booked_via_id and its CHECK that it is never the row's vendor_id\./);
  const law = code(LAW);
  assert.ok(law.includes(`const PV_VIA_MIGRATION = '${MIGRATION}';`));
  const RESTRICT = /FOREIGN KEY \("booked_via_id"\) REFERENCES "operations_vendor_directory"\("id"\) ON DELETE RESTRICT/;
  const CHECK = /ADD CONSTRAINT "planned_item_vendors_booked_via_not_vendor" CHECK \("booked_via_id" IS NULL OR "booked_via_id" <> "vendor_id"\);/;
  assert.ok(law.includes(`if (!${RESTRICT.toString()}.test(via)) pvFail(`), 'clause 3 proves the RESTRICT');
  assert.ok(law.includes(`if (!${CHECK.toString()}.test(via)) pvFail(`), 'and the CHECK');
  const sql = code(MIGRATION).replace(/\s+/g, ' ');
  assert.deepEqual([RESTRICT.test(sql), CHECK.test(sql)], [true, true], 'the migration holds both');
  assert.equal(RESTRICT.test(sql.replace('ON DELETE RESTRICT', 'ON DELETE SET NULL')), false, 'a booked via that could vanish');
  assert.equal(CHECK.test(sql.replace(' OR "booked_via_id" <> "vendor_id"', '')), false, 'a CHECK that allows the vendor');
  // The ✔ line names what passed.
  assert.ok(law.includes("its vendor re-pointed, with its booked via (VIA-01), by id and nothing else, by the same route's book move alone — EDIT-03;"));
  assert.ok(law.includes("and RESTRICT on vendor_id — and, VIA-01, on booked_via_id, never the row's own vendor;"));
});
