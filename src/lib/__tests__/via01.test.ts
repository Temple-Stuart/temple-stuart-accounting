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
 * PART 2 — BOOKED VIA ON THE SHEET, THE FORM AND THE PASTE. The answer's vendor rows carry the booked via (ledgerAnswer.ts :88); a row's BOOKED VIA and
 * its tag are its vendor row's at its own grain, thrown by name when unread; thirty-two columns; the cells open as VENDOR's and INSTAGRAM TAG's do
 * (viaCellAt, saveViaCell), refused by name before any write; "+ expense" reads both, adds the booked via after the vendor and sends ONE vendor write;
 * the paste reads the two columns when the sheet has them, and pastes a sheet without them as before.
 *
 * The pure rules are DRIVEN; the migration, the schema, the routes and the law are read from source with comments stripped (TEST-TRUTH-01) — no
 * database, no request, no clock. Made-up names only ("Harbor Hostel", "Blue Gull Booking", "harbor.hostel"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';
import { VIA_IS_VENDOR_WORDS, itemsAfter, readBookedVia, readInstagramTag, vendorFits, viaAllows, type Book, type VendorFacts } from '../operations/planVendor';
import { BLANK } from '../budget/format';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import { NOT_RECORDED_WORDS } from '../operations/stopRecord';
import {
  EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, EXPENSE_STEPS, LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, NO_COLUMN_FILTERS, REPEATING_ROW_WORDS, STEP_WORDS, TYPED_COLUMNS, VALUE_COLUMNS,
  VENDORS_LOADING_WORDS, VIA_BOTH_WORDS, VIA_NEEDS_VENDOR_WORDS, VIA_TAG_NEEDS_VIA_WORDS,
  boxTextOf, cellOpens, cellReachWords, cellWordsOf, expenseInput, headWordOf, ledgerCsv, ledgerOf, planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf, sortKeyOf, tagReachWords,
  vendorAddedNotSetWords, vendorBody, vendorCellRefusal, viaCellAt, viaCellRefusal,
  type ExpenseDraft, type LedgerEditingPlan, type LedgerInput, type LedgerPlanRow, type LedgerRecordInput, type LedgerRecording, type LedgerVendorFacts, type LedgerVendorRow, type TypedColumn,
} from '../operations/ledger';
import {
  PASTE_READ_HEADS, PASTE_REQUIRED_HEADS, VIA_TAG_VIA_NOT_ADDED_WORDS, kindKeyOf, pasteShown, placePaste, readPaste, viaNewWords, viaNotWrittenWords, viaOwnWords, viaTagSetWords, viaTagStandsWords,
  type Paste, type PasteContext, type PasteHead, type PastePick, type PastePlacement, type PasteVendor,
} from '../operations/pasteRows';
import { PASTE_STEPS, newVendorLines, pasteWritesOf, runPaste, saveWords, type PasteWriters } from '../operations/pasteSave';
import { saveVendorCell, saveViaCell, type CellVendors } from '../../components/workbench/operations/ledger/cellSaves';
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
  assert.equal(dirs[dirs.length - 11], MIGRATION_DIR, 'ten before the newest (PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, DAYS-01, SPLIT-01, FIXED-01, HOST-01, then HOST-02, followed)'); // HOST-02 (2026-12-18): its migration, 20261218130000_host_02_hosting_audit_types, is the newest now — `dirs[dirs.length - 10]`, 'nine before the newest (… then HOST-01, followed)', until then. HOST-01 (2026-12-18): its migration, 20261218120000_host_01_hosted_events, is the newest now — `dirs[dirs.length - 9]`, 'eight before the newest (PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, DAYS-01, SPLIT-01, then FIXED-01, followed)', until then. FIXED-01 (2026-12-10): its migration, 20261210140000_fixed_01_location_fixed, is the newest now — `dirs[dirs.length - 8]`, 'seven before the newest (PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, DAYS-01, then SPLIT-01, followed)', until then. SPLIT-01 (2026-12-08): its migration, 20261208150000_split_01_link_shares, is the newest now — `dirs[dirs.length - 7]`, 'six before the newest (PLANWHY-01, RECWHAT-01, SUMMARY-01, SUMMARY-02, PLACES-01, then DAYS-01, followed)', until then. DAYS-01 (2026-12-07): its migration, 20261207130000_days_01_trip_stop_days, is the newest now — `dirs[dirs.length - 6]` until then. PLACES-01 (2026-12-07): its migration, 20261207120000_places_01_trip_stop_places, is the newest now — `dirs[dirs.length - 5]`, 'four before the newest (PLANWHY-01, RECWHAT-01, SUMMARY-01, then SUMMARY-02, followed)', until then. SUMMARY-02 (2026-12-06): its migration, 20261206130000_summary_02_why_checks, is the newest now — `dirs[dirs.length - 4]`, 'three before the newest (PLANWHY-01, RECWHAT-01, then SUMMARY-01, followed)', until then. SUMMARY-01 (2026-12-06): its migration, 20261206120000_summary_01_trip_stop_summaries, is the newest now — `dirs[dirs.length - 3]`, 'two before the newest (PLANWHY-01, then RECWHAT-01, followed)', until then. RECWHAT-01 (2026-12-05): its migration, 20261205120000_recwhat_01_record_what, is the newest now — `dirs[dirs.length - 2]`, 'one before the newest (PLANWHY-01 followed)', until then. PLANWHY-01 (2026-12-04): its migration, 20261204120000_why_01_plan_why, is the newest now — `dirs[dirs.length - 1]`, 'the newest timestamped migration', until then
  assert.equal(dirs[dirs.length - 12], '20261201120000_items_01_line_items', 'right after ITEMS-01’s'); // HOST-02 (2026-12-18): its migration, 20261218130000_host_02_hosting_audit_types, is the newest now — `dirs[dirs.length - 11]` until then. HOST-01 (2026-12-18): its migration, 20261218120000_host_01_hosted_events, is the newest now — `dirs[dirs.length - 10]` until then. FIXED-01 (2026-12-10): its migration, 20261210140000_fixed_01_location_fixed, is the newest now — `dirs[dirs.length - 9]` until then. SPLIT-01 (2026-12-08): its migration, 20261208150000_split_01_link_shares, is the newest now — `dirs[dirs.length - 8]` until then. DAYS-01 (2026-12-07): its migration, 20261207130000_days_01_trip_stop_days, is the newest now — `dirs[dirs.length - 7]` until then. PLACES-01 (2026-12-07): `dirs[dirs.length - 6]` until then. SUMMARY-02 (2026-12-06): `dirs[dirs.length - 5]` until then. SUMMARY-01 (2026-12-06): `dirs[dirs.length - 4]` until then. RECWHAT-01 (2026-12-05): `dirs[dirs.length - 3]` until then. PLANWHY-01 (2026-12-04): `dirs[dirs.length - 2]` until then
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
  assert.equal(lines.length, 4984, 'the schema’s length — its lines are cited'); // HOST-01 (2026-12-18): 4,984 — operations_hosted_events and operations_event_guests stand after the last model (:4919–:4984), and no other block gained a line (their foreign keys to users, operations_routines and operations_routine_steps are the migration's alone), so no cited line moved; 4,918 until then. DAYS-01 (2026-12-07): 4,918 — trip_stop_days stands where trip_stop_places stood, the last model (:4885–:4918), and the three lines it needed in other blocks were renamed in place (users' back-relation :901, the enum's value :3158, operations_ai_usage's back-relation :4256), so no cited line moved; 4,913 until then. PLACES-01 (2026-12-07): 4,913 — trip_stop_places stands after the last model (:4885–:4913), and each line it needed in another block took the nearest blank line below it (users' back-relation :901, the banner after it closing on :908; the enum's value :3158, audit_log's id on :3161; operations_ai_usage's back-relation :4256, its close on :4261), so no cited line moved; 4,884 until then. SUMMARY-01 (2026-12-06): 4,884 — trip_stop_summaries stands after the last model (:4849–:4884), and the three lines it needed in other blocks each took the blank line beside them (users' back-relation :900, its close on :901; the enum's value :3157, its close on :3158; operations_ai_usage's back-relation on :4255), so no cited line moved; 4,848 until then
  // planned_item_vendors' block (:378–:420): the model opens a line higher, closes at :420. PLANWHY-01 (2026-12-04): and a line higher again — :397; why took the blank line of the block's doc comment (`lines[397]` until then).
  assert.equal(lines[396], 'model planned_item_vendors {');
  assert.equal(lines[419], '}', 'the model’s close, where it was');
  assert.equal(lines[420], '', 'and the line after it');
  const model = schema.slice(schema.indexOf('model planned_item_vendors {'), schema.indexOf('@@map("planned_item_vendors")'));
  assert.match(model, /\n\s*items\s+String\?\s+@db\.VarChar\(280\)\s*\n\s*booked_via_id\s+String\?\s+@db\.Uuid\s*\n\s*why\s+String\?\s+@db\.VarChar\(280\)\s*\n/, 'after items; why after it, the last scalar'); // PLANWHY-01 (2026-12-04): why stands after booked_via_id — 'after items — the last scalar' until then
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
    'const body = raw as { kind?: unknown; id?: unknown; instant?: unknown; vendorId?: unknown; items?: unknown; bookedViaId?: unknown; why?: unknown };', // PLANWHY-01 (2026-12-04): and the why — `bookedViaId?: unknown };` until then
    'const items = readPlannedItems(body.items);',
    'const via = readBookedVia(body.bookedViaId); if (!via.ok) return refused(via);',
    "if (typeof body.vendorId !== 'string') return NextResponse.json({ error: 'Validation', message: 'vendorId is required' }, { status: 400 });",
    'const fits = vendorFits(vendorRow, planBook, books);',
    "const viaFits = typeof via.said === 'string' ? vendorFits(isValidUuid(via.said) ? await prisma.operations_vendor_directory.findFirst({ where: { id: via.said, user_id: user.id }, select: { id: true, vendor_name: true, entity_id: true, is_active: true } }) : null, planBook, books) : null; if (viaFits !== null && !viaFits.ok) return refused(viaFits);",
    'select: { id: true, occurrence_at: true, vendor_id: true, items: true, booked_via_id: true, why: true, vendor: { select: { vendor_name: true } }, booked_via: { select: { vendor_name: true } } },', // PLANWHY-01 (2026-12-04): and the why the row keeps
    'const viaNow = before === null ? null : before.booked_via_id;',
    'const viaNext = itemsAfter(viaNow, via.said);',
    'const notVendor = viaAllows(fits.vendor.id, viaNext); if (!notVendor.ok) return refused(notVendor);',
    "if (write === 'unchanged' && itemsNext === itemsNow && viaNext === viaNow && whyNext === whyNow) {", // PLANWHY-01 (2026-12-04): unchanged only when the why is too
    'items: itemsNow, bookedViaId: viaNow, why: whyNow });', // PLANWHY-01 (2026-12-04): and it answers the why the row keeps
    'await prisma.planned_item_vendors.create({ data: { user_id: user.id, ...addressWhere(address), vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext, why: whyNext } })', // PLANWHY-01 (2026-12-04): both writes carry the why
    'await prisma.planned_item_vendors.update({ where: { id: (existing as HeldVendor).id, user_id: user.id }, data: { vendor_id: fits.vendor.id, items: itemsNext, booked_via_id: viaNext, why: whyNext } });',
    'await writeAuditLog({',
    "write === 'replace' ? 'replaced' : itemsNext === itemsNow ? viaNext === viaNow ? 'why' : 'via' : 'items',", // PLANWHY-01 (2026-12-04): 'why' when the why alone changed — 'items' and 'via' as they were
    'items: itemsNext, bookedViaId: viaNext, why: whyNext },',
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
    'payload: { before, after: null, metadata: { address: addressMeta(address), vendor_name: vendor.vendor_name, booked_via: { before: booked_via === null ? null : { id: before.booked_via_id, vendor_name: booked_via.vendor_name }, after: null }, why: { before: before.why, after: null } } },', // PLANWHY-01 (2026-12-04): the row's why goes with it, said
  ], 'the DELETE');
  const post = handlerOf(src, 'POST');
  inOrder(post, [
    'const viaNameNow = before === null || before.booked_via === null ? null : before.booked_via.vendor_name;',
    'const viaNameNext = via.said === undefined ? viaNameNow : viaFits === null ? null : viaFits.vendor.vendor_name;',
    "description: write === 'unchanged' ? itemsNext === itemsNow ? viaNext === viaNow ? `${whyNext === null ? 'Cleared' : 'Set'} the why of a plan at \"${fits.vendor.vendor_name}\"` : `${viaNext === null ? 'Cleared' : 'Set'} the booked via of a plan at \"${fits.vendor.vendor_name}\"` : `${itemsNext === null ? 'Cleared' : 'Set'} the planned items of a plan at \"${fits.vendor.vendor_name}\"` : `Set the vendor of a plan to \"${fits.vendor.vendor_name}\"` },", // PLANWHY-01 (2026-12-04): a change of the why alone is said as one
    'before,',
    'after,',
    'booked_via: { before: viaNow === null ? null : { id: viaNow, vendor_name: viaNameNow }, after: viaNext === null ? null : { id: viaNext, vendor_name: viaNameNext } }, why: { before: whyNow, after: whyNext } },', // PLANWHY-01 (2026-12-04): and the why, before → after
  ], 'the POST’s audit');
});

// ── PART 1 · V5 THE SPLIT ────────────────────────────────────────────────────

test('P1-V5 the split: its carry moves a day’s own row by id — its booked via rides it; its give copies the every-day row’s booked_via_id beside its vendor_id and items; the every-day row read whole', () => {
  const route = code(ROUTINE_ROUTE);
  const tx = route.slice(route.indexOf('const split = () => prisma.$transaction('), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  inOrder(tx, [
    'const everyDay = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: null } });',
    'const after = await tx.planned_item_vendors.update({ where: { id: v.id }, data: { routine_id: v.routine_id === null ? null : created.id, step_id: v.step_id === null ? null : lineOf(v.step_id), occurrence_at: carryOf(v.occurrence_at as Date) } });',
    'const row = await tx.planned_item_vendors.create({ data: { user_id: user.id, routine_id: e.routine_id === null ? null : created.id, step_id: e.step_id === null ? null : lineOf(e.step_id), occurrence_at: givenAt, vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items, why: e.why } });', // PLANWHY-01 (2026-12-04): and its why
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
  assert.equal(GIVE.source, String.raw`\.planned_item_vendors\.create\(\{ data: \{ user_id: user\.id, routine_id: e\.routine_id === null \? null : created\.id, step_id: e\.step_id === null \? null : lineOf\(e\.step_id\), occurrence_at: givenAt, vendor_id: e\.vendor_id, booked_via_id: e\.booked_via_id, items: e\.items, why: e\.why \} \}\)`); // PLANWHY-01 (2026-12-04): widened by why alone — `items: e\.items \} \}\)` its end until then
  assert.equal(MOVE_WRITE.source, String.raw`\.planned_item_vendors\.update\(\{ where: \{ id: p\.id \}, data: \{ vendor_id: to\.vendor, booked_via_id: to\.via \} \}\)`);
  assert.equal(COPY.source, String.raw`\.operations_vendor_directory\.create\(\{ data: \{ user_id: user\.id, entity_id: target\.id, vendor_name: add\.source\.vendor_name, instagram_tag: add\.source\.instagram_tag \}, select: \{ id: true, vendor_name: true, instagram_tag: true, entity_id: true \} \}\)`, 'the one copy’s shape unchanged');
  // Each once in the route as it stands; a write without the column, or with another, is no shape of the law's.
  const route = code(ROUTINE_ROUTE);
  const hits = (src: string, re: RegExp): number => (src.match(new RegExp(re.source, 'g')) ?? []).length;
  assert.deepEqual([hits(route, GIVE), hits(route, MOVE_WRITE), hits(route, COPY)], [1, 1, 1]);
  const GIVE_CALL = 'vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items, why: e.why } });'; // PLANWHY-01 (2026-12-04): the give as it stands, its why last — the two broken gives below keep it
  const MOVE_CALL = 'data: { vendor_id: to.vendor, booked_via_id: to.via } });';
  for (const [why, broken, re] of [
    ['the give without the booked via', route.replace(GIVE_CALL, 'vendor_id: e.vendor_id, items: e.items, why: e.why } });'), GIVE],
    ['the give with another vendor for it', route.replace(GIVE_CALL, 'vendor_id: e.vendor_id, booked_via_id: e.vendor_id, items: e.items, why: e.why } });'), GIVE],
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
  assert.ok(law.includes("and RESTRICT on vendor_id — and, VIA-01, on booked_via_id, never the row's own vendor — and, PLANWHY-01, a why that is NULL or says something;")); // PLANWHY-01 (2026-12-04): the ✔ line names the why's CHECK after it — `never the row's own vendor;` until then
});

// ═════════════════════════════════════════════════════════════════════════════
// PART 2 — BOOKED VIA ON THE SHEET, THE FORM AND THE PASTE
// ═════════════════════════════════════════════════════════════════════════════

const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const PASTE_RULE = 'src/lib/operations/pasteRows.ts';

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const MON = '2027-03-01'; // the stay's first night
const TUE = '2027-03-02';
const WED = '2027-03-03';
/** The clock: the Friday before — every night ahead. */
const AHEAD = new Date('2027-02-26T12:00:00.000Z');
/** The clock: Wednesday noon — Monday's and Tuesday's nights past. */
const MIDWEEK = new Date('2027-03-03T12:00:00.000Z');
const NIGHTLY = 'FREQ=DAILY;BYHOUR=20;BYMINUTE=30;BYSECOND=0';
const ONCE = 'FREQ=DAILY;COUNT=1;BYHOUR=20;BYMINUTE=30;BYSECOND=0';
const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
const nightAt = (day: string): string => `${day}T20:30:00.000Z`;
/** The stay — nightly, 20:30 to 21:30, from Monday 2027-03-01, with a line of its own: 30.00 on Meals, an hour. */
const stayPlan = (over: Partial<RoutinePlanInput> = {}): RoutinePlanInput => ({
  id: 'stay', name: 'Harbor Hostel', scheduleRrule: NIGHTLY, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [{ id: 'stay-line', stepOrder: 0, budgetAmount: 30, coaCode: '6150', durationMinutes: 60, timeOfDay: null }],
  startTime: timeJson('20:30'), endTime: timeJson('21:30'), role: 'place', ...over,
});
/** Who was paid: a vendor of the same book, with its own tag. */
const GULL_VIA: LedgerVendorFacts = { id: 'v-gull', vendor_name: 'Blue Gull Booking', instagram_tag: 'blue.gull' };
/** Harbor Hostel — the business — on the stay: every night (null) or one night's; booked via the vendor handed, or direct (null). */
const harbor = (occurrence: string | null, via: LedgerVendorFacts | null): LedgerVendorRow => ({
  id: `pv-${occurrence ?? 'every'}`, routine_id: null, step_id: 'stay-line', task_id: null, occurrence_at: occurrence === null ? null : new Date(occurrence), items: null,
  vendor: { id: 'v-harbor', vendor_name: 'Harbor Hostel', entity_id: 'P', instagram_tag: 'harbor.hostel' }, booked_via_id: via === null ? null : via.id, booked_via: via, why: null, // PLANWHY-01 (2026-12-04): a vendor row says its why — none here
  routine: null, step: { activity: 'Harbor Hostel', routine_id: 'stay', routine: { name: 'Harbor Hostel', timezone: ZONE } }, task: null,
});
type Sheet = ReturnType<typeof ledgerOf>;
/** Monday to Wednesday on the sheet: the plan, its vendor rows, the clock. */
const sheetOf = (plan: RoutinePlanInput, vendors: readonly LedgerVendorRow[] = [], now: Date = AHEAD, over: Partial<LedgerInput> = {}): Sheet => {
  const built = buildRoutineBudgetLines([plan], MON, WED);
  const opened = buildRoutineOpenLines([plan], MON, WED);
  const words: RoutineWords = { name: plan.name, timezone: ZONE, steps: new Map(plan.steps.map((s): [string, { activity: string; timeOfDay: null }] => [s.id, { activity: plan.name, timeOfDay: null }])) };
  return ledgerOf({
    from: MON, to: WED, now, records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], // HOST-03 (2026-12-18): the input says its hosted events — none here
    routines: new Map([[plan.id, words]]), roles: new Map([[plan.id, plan.role]]), locations: new Map([[plan.id, null]]), once: new Map([[plan.id, isOnceRRule(plan.scheduleRrule)]]),
    clocks: routineClocksOf([plan]), schedules: routineSchedulesOf([plan]), subAccounts: [], minutes: planMinutesOf([plan]), vendors, places: new Map([[plan.id, null]]),
    lineItems: new Map(plan.steps.map((s): [string, string | null] => [s.id, null])),
    accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
  });
};
/** The stay's plan row on a night, and its plan entry. */
const nightOf = (s: Sheet, day: string): { readonly row: LedgerPlanRow; readonly plan: LedgerEditingPlan } => {
  const row = s.sheet.find((r): r is LedgerPlanRow => r.id === null && r.day === day) ?? assert.fail(`no plan row on ${day}`);
  const plan = s.editing[row.key];
  if (!plan.plan) return assert.fail(`${row.key} has no plan`);
  return { row, plan };
};
/** Each row's BOOKED VIA and its tag, by night. */
const viaIn = (s: Sheet): (readonly [string, string | null, string | null])[] => s.sheet.map((r) => [r.day, r.bookedVia, r.bookedViaTag] as const);
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };

// ── PART 2 · V1 THE READ AND THE ROW ─────────────────────────────────────────

test('P2-V1 the read and the row: the answer’s vendor rows carry booked_via_id and the booked via’s id, name and own tag — the same read, no query added (ledgerAnswer.ts keeps its 185 lines, the registry’s :42 and :43); a row’s BOOKED VIA and its tag are its vendor row’s at the row’s own grain — every night’s, or one night’s alone — its editing entry names it, a recorded night reads it too; booked direct, none ("—"); a vendor row read without its booked via, or naming one the read did not carry, is thrown by name', () => {
  const a = code(ANSWER);
  assert.equal(count(a, 'vendor: { select: { id: true, vendor_name: true, entity_id: true, instagram_tag: true } }, booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } },'), 1, 'beside the vendor, in the one read');
  assert.equal((a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length, 10, 'nine reads, and ALL’s one (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; 8 until then // HOST-03 (2026-12-18): ten — the caller's hosted events in the records' window joined the answer's reads (nine of its own, and ALL's one); 9 until then
  const lines = linesOf(ANSWER);
  assert.equal(lines.length, 203); // SHEET-04b (2026-12-02): 197 — ALL’s one read of the open-ended plans after its TO, at the foot (allSpanAsked); the two lines the registry cites, :42 and :43, unmoved; 185 until then // HOST-03 (2026-12-18): 203 — the hosted events' read in the Promise.all and its rows handed to ledgerOf, below :43; the two lines the registry cites, :42 and :43, unmoved; 197 until then
  assert.match(lines[41], /start_time: true, end_time: true/, ':42');
  assert.match(lines[42], /duration_minutes: true/, ':43');
  assert.match(lines[87], /booked_via_id: true, booked_via: \{ select: \{ id: true, vendor_name: true, instagram_tag: true \} \},/, ':88');
  // Every night's vendor row, booked via Blue Gull Booking: every night says it, and its own tag.
  const every = sheetOf(stayPlan(), [harbor(null, GULL_VIA)]);
  assert.deepEqual(viaIn(every), [MON, TUE, WED].map((d) => [d, 'Blue Gull Booking', 'blue.gull']));
  // Tuesday's own vendor row: Tuesday alone — no vendor row holds the other two nights.
  const tueOwn = sheetOf(stayPlan(), [harbor(nightAt(TUE), GULL_VIA)]);
  assert.deepEqual(viaIn(tueOwn), [[MON, null, null], [TUE, 'Blue Gull Booking', 'blue.gull'], [WED, null, null]]);
  // Booked direct: none — the cell's "—", the CSV's empty field.
  const direct = sheetOf(stayPlan(), [harbor(null, null)]);
  assert.deepEqual(viaIn(direct), [MON, TUE, WED].map((d) => [d, null, null]));
  const d = nightOf(direct, TUE).row;
  assert.deepEqual([cellWordsOf(d, 'bookedVia'), cellWordsOf(d, 'bookedViaTag'), LEDGER_CSV.bookedVia(d), LEDGER_CSV.bookedViaTag(d)], [BLANK, BLANK, '', '']);
  const g = nightOf(every, TUE).row;
  assert.deepEqual([cellWordsOf(g, 'bookedVia'), cellWordsOf(g, 'bookedViaTag'), LEDGER_CSV.bookedVia(g), LEDGER_CSV.bookedViaTag(g)], ['Blue Gull Booking', '@blue.gull', 'Blue Gull Booking', '@blue.gull']);
  assert.deepEqual([g.vendor, g.instagramTag], ['Harbor Hostel', 'harbor.hostel'], 'the business and its own tag stand beside it');
  // A booked via with no tag of its own: its name, no tag.
  assert.deepEqual(viaIn(sheetOf(stayPlan(), [harbor(null, { ...GULL_VIA, instagram_tag: null })]))[0], [MON, 'Blue Gull Booking', null]);
  // The editing entry: the vendor and its booked via, at the vendor row's grain.
  assert.deepEqual(nightOf(every, TUE).plan.vendor, { id: 'v-harbor', name: 'Harbor Hostel', every: true, via: { id: 'v-gull', name: 'Blue Gull Booking' } });
  assert.deepEqual(nightOf(tueOwn, TUE).plan.vendor, { id: 'v-harbor', name: 'Harbor Hostel', every: false, via: { id: 'v-gull', name: 'Blue Gull Booking' } });
  assert.deepEqual(nightOf(direct, TUE).plan.vendor, { id: 'v-harbor', name: 'Harbor Hostel', every: true, via: null });
  // A recorded night: its line's vendor row's, at the record's instant.
  const RECORD: LedgerRecordInput = {
    record: { id: 'r-stay', kind: 'routine_line', target_id: 'stay-line', occurrence_at: nightAt(TUE), outcome: 'done', done_at: nightAt(TUE), actual_cents: 3000, rating: null, note: null, notes: null, what: null, actual_minutes: null }, // RECWHAT-01 (2026-12-05): and its what — none here
    routineId: 'stay', routineName: 'Harbor Hostel', zone: ZONE, role: 'place', activity: null, timeOfDay: null, durationMinutes: null,
  };
  const held = sheetOf(stayPlan(), [harbor(nightAt(TUE), GULL_VIA)], MIDWEEK, { records: [RECORD] }).sheet.find((r) => r.id === 'r-stay') ?? assert.fail('no recorded row');
  assert.deepEqual([held.vendor, held.bookedVia, held.bookedViaTag], ['Harbor Hostel', 'Blue Gull Booking', 'blue.gull']);
  // Thrown by name, never a blank: a booked via the read did not carry; a vendor row read without its booked via; one that carries a booked via and names none.
  assert.match(thrown(() => sheetOf(stayPlan(), [{ ...harbor(null, GULL_VIA), booked_via: null }])), /^ledger: line \S+: its vendor row pv-every names booked via v-gull, which the read did not carry$/);
  const unread = Object.fromEntries(Object.entries(harbor(null, GULL_VIA)).filter(([k]) => k !== 'booked_via_id' && k !== 'booked_via')) as unknown as LedgerVendorRow;
  assert.match(thrown(() => sheetOf(stayPlan(), [unread])), /^ledger: line \S+: its vendor row pv-every was read without its booked via — the read selects booked_via_id and booked_via$/);
  assert.match(thrown(() => sheetOf(stayPlan(), [{ ...harbor(null, GULL_VIA), booked_via_id: null }])), /^ledger: line \S+: its vendor row pv-every carries booked via v-gull and names none$/);
});

// ── PART 2 · V2 THE THIRTY-TWO COLUMNS ───────────────────────────────────────

test('P2-V2 the thirty-two columns (thirty-three since PLANWHY-01, 2026-12-04: WHY after them): BOOKED VIA and BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG, in his sheet’s words — VALUE columns, typed, filtered, sorted and written to the CSV as VENDOR and INSTAGRAM TAG stand; the TOTAL’s label spans them by itself; the section draws the two cells on the vendor’s line and keeps its 661 lines', () => {
  assert.equal(LEDGER_COLUMNS.length, 38); // PLANWHY-01 (2026-12-04): thirty-three — WHY after BOOKED VIA INSTAGRAM TAG; 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
  const at = LEDGER_COLUMNS.indexOf('instagramTag');
  assert.deepEqual(LEDGER_COLUMNS.slice(at - 1, at + 4), ['vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'why']); // PLANWHY-01 (2026-12-04): WHY follows them — 'went' until then
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(at - 1, at + 4), ['VENDOR', 'INSTAGRAM TAG', 'BOOKED VIA', 'BOOKED VIA INSTAGRAM TAG', 'WHY']); // PLANWHY-01 (2026-12-04): WHY follows them — 'WENT' until then
  assert.deepEqual(LEDGER_COLUMNS.map(headWordOf), [...LEDGER_HEAD_WORDS]);
  assert.equal(new Set(LEDGER_HEAD_WORDS).size, 38, 'no head word twice'); // PLANWHY-01 (2026-12-04): 33 — 32 until then // RECWHAT-01 (2026-12-05): 34 — 33 until then // HOST-03 (2026-12-18): 38 — 34 until then
  for (const c of ['bookedVia', 'bookedViaTag'] as const) {
    assert.ok((VALUE_COLUMNS as readonly string[]).includes(c), `${c}: a VALUE column`);
    assert.ok((TYPED_COLUMNS as readonly string[]).includes(c), `${c}: typed`);
    assert.ok(c in NO_COLUMN_FILTERS, `${c}: filtered`);
  }
  const t = TYPED_COLUMNS.indexOf('vendor');
  assert.deepEqual(TYPED_COLUMNS.slice(t, t + 4), ['vendor', 'instagramTag', 'bookedVia', 'bookedViaTag']);
  // Sorted as VENDOR and INSTAGRAM TAG are — the same keys for the same words.
  const g = nightOf(sheetOf(stayPlan(), [harbor(null, GULL_VIA)]), TUE).row;
  const d = nightOf(sheetOf(stayPlan(), [harbor(null, null)]), TUE).row;
  for (const row of [g, d]) {
    assert.deepEqual(sortKeyOf(row, 'bookedVia'), sortKeyOf({ ...row, vendor: row.bookedVia }, 'vendor'));
    assert.deepEqual(sortKeyOf(row, 'bookedViaTag'), sortKeyOf({ ...row, instagramTag: row.bookedViaTag }, 'instagramTag'));
  }
  // The CSV: the two head words after INSTAGRAM TAG's, the two fields after its field.
  const [head, line] = ledgerCsv([g]).split('\r\n');
  assert.deepEqual(head.split(',').slice(at - 1, at + 3), ['VENDOR', 'INSTAGRAM TAG', 'BOOKED VIA', 'BOOKED VIA INSTAGRAM TAG']);
  assert.deepEqual(line.split(',').slice(at - 1, at + 3), ['Harbor Hostel', '@harbor.hostel', 'Blue Gull Booking', '@blue.gull']);
  assert.deepEqual(ledgerCsv([d]).split('\r\n')[1].split(',').slice(at - 1, at + 3), ['Harbor Hostel', '@harbor.hostel', '', '']);
  // The TOTAL's label spans every column before COA — two more, by itself.
  assert.equal(LEDGER_COLUMNS.indexOf('account'), 26); // PLANWHY-01 (2026-12-04): three more, by itself — WHY too; 21 until then // HOST-03 (2026-12-18): four more, by itself — a hosted event's four before COA; 22 until then
  const s = code(SECTION);
  assert.equal(count(s, '<th scope="row" colSpan={LEDGER_COLUMNS.indexOf(\'account\')}'), 1);
  // The section: the two cells on the vendor's line, after the tag's, and nothing else of it moved.
  assert.equal(linesOf(SECTION).length, 671); // RECWHAT-01 (2026-12-05): 664 — WHAT's cell and its note after NOTES', and the TOTAL row's blank cell under it; 661 until then // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then
  const vendorLine = linesOf(SECTION).find((l) => l.includes('data-ledger-cell="vendor"')) ?? assert.fail('no vendor cell');
  const cells = [...vendorLine.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cells, ['vendor', 'instagram-tag', 'booked-via', 'booked-via-tag', 'why', 'host', 'spots', 'rsvp-by', 'invite']); // PLANWHY-01 (2026-12-04): and WHY's cell on the same line, after them // HOST-03 (2026-12-18): and a hosted event's four cells on the same line, after WHY's
  assert.ok(vendorLine.includes("onClick={(e) => clickCell(e, row, 'bookedVia')}>{boxIn(row, 'bookedVia') ?? vendorCellWords(row.bookedVia)}</td>"));
  assert.ok(vendorLine.includes("onClick={(e) => clickCell(e, row, 'bookedViaTag')}>{boxIn(row, 'bookedViaTag') ?? tagCellWords(row.bookedViaTag)}</td>"));
  // The one box renderer: BOOKED VIA over the book's vendors, its tag as the vendor's tag's box.
  const box = code(BOX);
  assert.equal(count(box, "case 'bookedVia':"), 1);
  assert.equal(count(box, "case 'bookedViaTag':"), 1);
  assert.equal(count(box, 'data-ledger-expense-box="via"'), 1);
  assert.equal(count(box, 'data-ledger-expense-box="viaTag"'), 1);
});

// ── PART 2 · V3 THE CELLS ───────────────────────────────────────────────────

type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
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

test('P2-V3 the cells open in place: BOOKED VIA as VENDOR — one of the book’s, or a new name added then set, blank clears — written at its vendor row’s grain beside the row’s vendor, unchanged; its tag as INSTAGRAM TAG, the booked via’s own; refused by name before any write: no VENDOR, the VENDOR itself either way round, a tag with no booked via; on a night of a repeating plan whose vendor is every night’s, refused as ITEMS is there', async () => {
  const opens = (s: Sheet, n: { readonly row: LedgerPlanRow; readonly plan: LedgerEditingPlan }, c: TypedColumn): string | null => cellOpens(c, n.row, s.recording[n.row.key], n.plan).refusal;
  // No vendor: BOOKED VIA needs the business first; its tag needs a booked via.
  const bare = sheetOf(stayPlan());
  const b = nightOf(bare, TUE);
  assert.deepEqual([opens(bare, b, 'bookedVia'), opens(bare, b, 'bookedViaTag')], [VIA_NEEDS_VENDOR_WORDS, VIA_TAG_NEEDS_VIA_WORDS]);
  assert.deepEqual(viaCellAt(b.row, b.plan), { ok: false, words: VIA_NEEDS_VENDOR_WORDS });
  // Every night's vendor row: BOOKED VIA on one night would write every night — refused before any typing (ROW-01), the write thrown by name; its tag is the booked via's — it opens.
  const every = sheetOf(stayPlan(), [harbor(null, GULL_VIA)]);
  const e = nightOf(every, TUE);
  assert.deepEqual([opens(every, e, 'bookedVia'), opens(every, e, 'bookedViaTag')], [REPEATING_ROW_WORDS('Harbor Hostel'), null]);
  assert.equal(thrown(() => viaCellAt(e.row, e.plan)), 'ledger: BOOKED VIA on a day of the plan "Harbor Hostel" would write its every-day vendor row — no such cell saves');
  // Tuesday's own vendor row: it saves there, at its instant, beside Harbor Hostel.
  const own = sheetOf(stayPlan(), [harbor(nightAt(TUE), GULL_VIA)]);
  const o = nightOf(own, TUE);
  assert.deepEqual([opens(own, o, 'bookedVia'), opens(own, o, 'bookedViaTag')], [null, null]);
  assert.deepEqual(viaCellAt(o.row, o.plan), { ok: true, address: { kind: 'routine_line', id: 'stay-line', instant: nightAt(TUE) }, vendorId: 'v-harbor' });
  // A one-off: its vendor row is its every-occurrence row — written there; booked direct, its tag refused.
  const once = sheetOf(stayPlan({ scheduleRrule: ONCE, endDate: MON }), [harbor(null, null)]);
  const m = nightOf(once, MON);
  assert.deepEqual([m.plan.once, opens(once, m, 'bookedVia'), opens(once, m, 'bookedViaTag')], [true, null, VIA_TAG_NEEDS_VIA_WORDS]);
  assert.deepEqual(viaCellAt(m.row, m.plan), { ok: true, address: { kind: 'routine_line', id: 'stay-line', instant: null }, vendorId: 'v-harbor' });
  // Either way round, by id: BOOKED VIA picked as the row's vendor; VENDOR picked as the row's booked via.
  assert.deepEqual([viaCellRefusal(o.plan, 'v-harbor'), viaCellRefusal(o.plan, 'v-gull'), vendorCellRefusal(o.plan, 'v-gull'), vendorCellRefusal(o.plan, 'v-harbor'), vendorCellRefusal(m.plan, 'v-gull')], [VIA_IS_VENDOR_WORDS, null, VIA_IS_VENDOR_WORDS, null, null]);
  // The tag: the booked via's own, through the tag's one writer; its reach every row with it; the boxes open on what the cells print.
  assert.deepEqual(planCellWrite(o.row, o.plan, 'bookedViaTag', '@gull.stays'), { ok: true, write: { to: 'tag', vendorId: 'v-gull', tag: '@gull.stays' } });
  assert.equal(cellReachWords('bookedViaTag', o.plan, TUE), tagReachWords('Blue Gull Booking'));
  assert.deepEqual([boxTextOf(o.row, 'bookedVia', o.plan), boxTextOf(o.row, 'bookedViaTag', o.plan), boxTextOf(m.row, 'bookedVia', m.plan)], ['Blue Gull Booking', '@blue.gull', '']);
  assert.equal(thrown(() => planCellWrite(m.row, m.plan, 'bookedViaTag', 'x')), `ledger: BOOKED VIA INSTAGRAM TAG is the booked via's — the row ${m.row.key} has none, and no such cell saves`);
  // The saves, over a stand-in fetch.
  const read: CellVendors = { kind: 'read', vendors: [
    { id: 'v-harbor', vendor_name: 'Harbor Hostel', entity_id: 'P', instagram_tag: 'harbor.hostel' },
    { id: 'v-gull', vendor_name: 'Blue Gull Booking', entity_id: 'P', instagram_tag: 'blue.gull' },
    { id: 'v-pier-b', vendor_name: 'Pier Desk', entity_id: 'B', instagram_tag: null },
  ] };
  const tueAt = { kind: 'routine_line', id: 'stay-line', instant: nightAt(TUE) };
  const POST = '/api/operations/plan-vendors';
  // One of the book's, by the directory's name rule: set beside the row's vendor — the one POST says both.
  let run = await standIn([[200, { outcome: 'replaced' }]], () => saveViaCell(o.row, o.plan, '  blue   GULL booking ', read));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: POST, method: 'POST', body: { ...tueAt, vendorId: 'v-harbor', bookedViaId: 'v-gull' } }]);
  // A new one — another book's of the same name is not this book's: added, then set.
  run = await standIn([[201, { id: 'v-pier', vendor_name: 'Pier Desk', entity_id: 'P' }], [200, { outcome: 'replaced' }]], () => saveViaCell(o.row, o.plan, 'Pier Desk', read));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: '/api/operations/vendor-directory', method: 'POST', body: { entityId: 'P', name: 'Pier Desk' } }, { url: POST, method: 'POST', body: { ...tueAt, vendorId: 'v-harbor', bookedViaId: 'v-pier' } }]);
  // …added, then refused on the row: the add that stands is said with the route's words.
  run = await standIn([[201, { id: 'v-pier', vendor_name: 'Pier Desk', entity_id: 'P' }], [409, { error: 'via-is-vendor', message: 'the route’s refusal' }]], () => saveViaCell(o.row, o.plan, 'Pier Desk', read));
  assert.deepEqual(run.result, { ok: false, words: vendorAddedNotSetWords('Pier Desk', 'the route’s refusal') });
  // Blank: cleared with null — the vendor kept.
  run = await standIn([[200, { outcome: 'replaced' }]], () => saveViaCell(o.row, o.plan, '   ', read));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: POST, method: 'POST', body: { ...tueAt, vendorId: 'v-harbor', bookedViaId: null } }]);
  // Refused, nothing sent: the row's own vendor; no vendor; the vendors unread — never guessed.
  for (const [row, plan, text, vendors, words] of [
    [o.row, o.plan, ' harbor hostel', read, VIA_IS_VENDOR_WORDS],
    [b.row, b.plan, 'Blue Gull Booking', read, VIA_NEEDS_VENDOR_WORDS],
    [o.row, o.plan, 'Blue Gull Booking', { kind: 'reading' }, VENDORS_LOADING_WORDS],
  ] as const) {
    run = await standIn([], () => saveViaCell(row, plan, text, vendors));
    assert.deepEqual([run.result, run.sent.length], [{ ok: false, words }, 0], text);
  }
  // VENDOR the other way round: the row's booked via picked as its vendor — refused, nothing sent.
  const vendorRun = await standIn([], () => saveVendorCell(o.row, o.plan, 'Blue Gull Booking', read));
  assert.deepEqual([vendorRun.result, vendorRun.sent.length], [{ ok: false, words: VIA_IS_VENDOR_WORDS }, 0]);
});

// ── PART 2 · V4 "+ EXPENSE" ─────────────────────────────────────────────────

test('P2-V4 "+ expense": BOOKED VIA and its tag are two boxes after INSTAGRAM TAG, in the sheet’s words; read as VENDOR and its tag are, refused by name as the cells — no VENDOR, the VENDOR itself either way round, both picked and typed, a tag with no booked via; the steps in order: the booked via added after the vendor, the ONE vendor write carrying both, its tag after the vendor’s and standing when it carries one; on a recurring row BOOKED VIA goes with its VENDOR, the first day’s', () => {
  const v0 = EXPENSE_FIELDS.indexOf('vendor');
  assert.deepEqual(EXPENSE_FIELDS.slice(v0, v0 + 4), ['vendor', 'tag', 'via', 'viaTag']);
  assert.equal(EXPENSE_FIELDS.length, 26); // PLANWHY-01 (2026-12-04): twenty-five — WHY after them; 24 until then // RECWHAT-01 (2026-12-05): twenty-six — WHAT after NOTES; 25 until then
  assert.deepEqual([EXPENSE_FIELD_WORDS.via, EXPENSE_FIELD_WORDS.viaTag], ['BOOKED VIA', 'BOOKED VIA INSTAGRAM TAG']);
  assert.deepEqual([EMPTY_EXPENSE.viaId, EMPTY_EXPENSE.viaName, EMPTY_EXPENSE.viaTag], ['', '', '']);
  assert.deepEqual([...EXPENSE_STEPS], ['stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'tag', 'viaTag', 'record']);
  assert.deepEqual([STEP_WORDS.viaDirectory, STEP_WORDS.viaTag], ['the booked via, added to the book', "the booked via's Instagram tag"]);
  // A night at the hostel, one-time, ahead.
  const NIGHT: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '20:30', end: '21:30', name: 'Harbor Hostel', amount: '30.00', coa: '6150', book: 'P' };
  const read = (over: Partial<ExpenseDraft>) => expenseInput({ ...NIGHT, ...over }, ZONE, AHEAD);
  const value = (over: Partial<ExpenseDraft>) => {
    const got = read(over);
    if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
    return got.value;
  };
  const picked = value({ vendorId: 'v-harbor', viaId: 'v-gull', viaTag: ' @blue.gull ' });
  assert.deepEqual([picked.vendor, picked.via, picked.viaTag], [{ kind: 'existing', id: 'v-harbor' }, { kind: 'existing', id: 'v-gull' }, 'blue.gull']);
  const typed = value({ vendorName: 'Harbor Hostel', viaName: '  Blue   Gull Booking ' });
  assert.deepEqual([typed.vendor, typed.via, typed.viaTag], [{ kind: 'new', name: 'Harbor Hostel' }, { kind: 'new', name: 'Blue Gull Booking' }, null]);
  assert.deepEqual([value({ vendorName: 'Harbor Hostel' }).via, value({}).via], [{ kind: 'none' }, { kind: 'none' }], 'booked direct');
  // Refused by name, before any write.
  assert.deepEqual(read({ viaName: 'Blue Gull Booking' }), { ok: false, field: 'via', message: VIA_NEEDS_VENDOR_WORDS });
  assert.deepEqual(read({ vendorId: 'v-harbor', viaId: 'v-harbor' }), { ok: false, field: 'via', message: VIA_IS_VENDOR_WORDS });
  assert.deepEqual(read({ vendorName: 'Harbor Hostel', viaName: ' harbor  HOSTEL' }), { ok: false, field: 'via', message: VIA_IS_VENDOR_WORDS });
  assert.deepEqual(read({ vendorId: 'v-harbor', viaId: 'v-gull', viaName: 'Pier Desk' }), { ok: false, field: 'via', message: VIA_BOTH_WORDS });
  assert.deepEqual(read({ vendorId: 'v-harbor', viaTag: 'blue.gull' }), { ok: false, field: 'viaTag', message: VIA_TAG_NEEDS_VIA_WORDS });
  const badTag = readInstagramTag('two words');
  if (badTag.ok) return assert.fail('a tag with a space is no tag');
  assert.deepEqual(read({ vendorId: 'v-harbor', viaId: 'v-gull', viaTag: 'two words' }), { ok: false, field: 'viaTag', message: badTag.message });
  // The ONE vendor write carries both; booked direct, no key.
  assert.deepEqual(vendorBody(picked, 'stay-line', 'v-harbor', 'v-gull'), { kind: 'routine_line', id: 'stay-line', instant: nightAt(MON), vendorId: 'v-harbor', bookedViaId: 'v-gull' });
  assert.equal('bookedViaId' in vendorBody(picked, 'stay-line', 'v-harbor', null), false);
  // A recurring row: BOOKED VIA goes with its VENDOR — the one vendor write, at the first day's instant.
  const nightly = value({ vendorId: 'v-harbor', viaId: 'v-gull', recurring: 'recurring', frequency: 'FREQ=DAILY' });
  assert.equal(nightly.rule !== null, true, 'a recurring row');
  assert.deepEqual(vendorBody(nightly, 'stay-line', 'v-harbor', 'v-gull'), { kind: 'routine_line', id: 'stay-line', instant: nightAt(MON), vendorId: 'v-harbor', bookedViaId: 'v-gull' });
  // The form, in its order: the rule read with both, the vendor added, the booked via added, the ONE vendor write, the vendor's tag, the booked via's tag.
  const f = code(FORM);
  inOrder(f, [
    'const pickedVia = pick(viaTyped, \'via\');',
    'expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date())',
    'await addVendor(v.bookId, v.vendor.name)',
    'await addVendor(v.bookId, v.via.name)',
    'await setVendor(vendorBody(v, line.value.lineId, onStop, viaOnStop))',
    'await setVendorTag(onStop, v.tag)',
    'TAG_STANDS_WORDS(viaCarries)',
    'await setVendorTag(viaOnStop, v.viaTag)',
  ], 'the form');
  assert.equal(count(f, "failed('viaDirectory', addedVia.words)"), 1);
  assert.equal(count(f, "failed('viaTag', viaTagged.words)"), 1);
  assert.equal(count(f, "done.push({ step: 'viaDirectory', state: 'not asked', words: '' })"), 1);
  assert.equal(count(f, "done.push({ step: 'viaTag', state: 'not asked', words: '' })"), 1);
  assert.equal(linesOf(FORM).length, 308, 'the form’s lines — the registry cites :78 and :87, both above the new case'); // RECWHAT-01 (2026-12-05): 308 — WHAT's box, a case after NOTES'; 307 until then
});

// ── PART 2 · V5 THE PASTE ───────────────────────────────────────────────────

const TAB = '\t';
type Typed = Partial<Record<PasteHead, string>>;
const typedLine = (heads: readonly PasteHead[], typed: Typed): string => heads.map((head) => (head in typed ? typed[head] : '')).join(TAB);
const sheetText = (rows: readonly Typed[], heads: readonly PasteHead[] = PASTE_READ_HEADS): string => [heads.join(TAB), ...rows.map((row) => typedLine(heads, row))].join('\n');
const pasteOf = (rows: readonly Typed[], heads: readonly PasteHead[] = PASTE_READ_HEADS): Paste => {
  const read = readPaste(sheetText(rows, heads));
  if (!read.ok) return assert.fail(`refused: ${read.words}`);
  return read.value;
};
/** The sheet as it stood before the two columns — no Booked Via, no Booked Via Instagram Tag. */
const FOURTEEN = PASTE_READ_HEADS.filter((head) => head !== 'Booked Via' && head !== 'Booked Via Instagram Tag');
const P_ZONE = 'Africa/Nairobi'; // three hours ahead of UTC the year round
const SAT = '2027-06-12';
const SUN = '2027-06-13';
const atP = (day: string, clock: string): string => new Date(`${day}T${clock}:00.000+03:00`).toISOString();
/** Monday morning: the weekend past. */
const P_NOW = new Date('2027-06-14T06:00:00.000Z');
/** Sunday's night at the hostel — a plan row whose vendor for the day stands: Harbor Hostel, booked via Blue Gull Booking. */
const NIGHT_SUN: LedgerPlanRow = {
  id: null, key: `routine_line:line-night:${atP(SUN, '20:00')}`, address: { kind: 'routine_line', id: 'line-night', instant: atP(SUN, '20:00') }, match: null, day: SUN, time: '20:00',
  place: null, book: 'Personal', location: null, segments: { entity: 'P', location: null, category: '6150', type: null, code: 'P-6150' }, coa: { account: 'P-6150', name: 'Lodging' }, vendor: 'Harbor Hostel', instagramTag: 'harbor.hostel', bookedVia: 'Blue Gull Booking', bookedViaTag: 'blue.gull', why: null, host: null, description: 'Night', rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // PLANWHY-01 (2026-12-04): the row's why — none here // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 3000, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: 60, loggedMinutes: null, endDay: SUN, recurring: 'recurring', frequency: null, covers: null, allDay: false, went: NOT_RECORDED_WORDS,
};
const NIGHT_ENTRY: LedgerRecording = {
  takes: true, plannedAt: NIGHT_SUN.address.instant, held: null,
  vendor: { kind: 'box', line: { entityId: 'P', code: '6150', day: SUN, cents: 3000, source: 'routine', label: 'Night', line: 'Night', time: '20:00', address: { kind: 'routine_line', id: 'line-night', instant: NIGHT_SUN.address.instant }, vendor: { id: 'v-harbor', name: 'Harbor Hostel', entityId: 'P', grain: 'occurrence' }, superseded: null } },
};
const HARBOR_V: PasteVendor = { id: 'v-harbor', vendor_name: 'Harbor Hostel', entity_id: 'P', instagram_tag: 'harbor.hostel' };
const GULL_V: PasteVendor = { id: 'v-gull', vendor_name: 'Blue Gull Booking', entity_id: 'P', instagram_tag: 'blue.gull' };
const P_CONTEXT: PasteContext = {
  books: [{ id: 'P', name: 'Home', entityType: 'personal' }], sheet: [NIGHT_SUN], recording: { [NIGHT_SUN.key]: NIGHT_ENTRY },
  charts: { P: [{ id: 'acct-6150', code: '6150', name: 'Lodging' }] }, subAccounts: { P: [] }, vendors: [HARBOR_V], zone: P_ZONE, now: P_NOW,
};
const ONE_OFF: PastePick = { kind: 'oneOff', code: '6150' };
const placedWith = (paste: Paste, pick: PastePick, context: PasteContext = P_CONTEXT): PastePlacement[] => {
  const picks: Record<string, PastePick> = {};
  for (const row of paste.rows) if (row.kind === 'read') picks[kindKeyOf(row.cells)] = pick;
  return placePaste(paste, picks, context);
};
/** A night booked on Saturday — the business, who was paid, and that one's tag — recorded at 30.00. */
const HOSTEL: Typed = { 'Start Date': '6/12/27', 'Start Time': '8:00 PM', Category: 'Lodging', Entity: 'Personal', Type: 'Hostel night', Vendor: 'Harbor Hostel', 'Booked Via': 'Blue Gull Booking', 'Booked Via Instagram Tag': '@blue.gull', 'Total (USD)': '30' };
/** Writers that record their calls and hold nothing — ids made up, in the order asked. */
function recorder() {
  const calls: (readonly [string, ...unknown[]])[] = [];
  let vendors = 0;
  const writers: PasteWriters = {
    createOneOff: async (body) => { calls.push(['createOneOff', body]); return { ok: true, value: { routineId: 'rt-1' } }; },
    readOneOffLine: async (routineId) => { calls.push(['readOneOffLine', routineId]); return { ok: true, value: { lineId: `line-of-${routineId}` } }; },
    setLineMinutes: async (lineId, minutes) => { calls.push(['setLineMinutes', lineId, minutes]); return { ok: true, value: null }; },
    addVendor: async (entityId, name) => { calls.push(['addVendor', entityId, name]); vendors += 1; return { ok: true, value: { vendorId: `v-new-${vendors}` } }; },
    setVendor: async (body) => { calls.push(['setVendor', body]); return { ok: true, value: { outcome: 'set' } }; },
    setVendorTag: async (vendorId, tag) => { calls.push(['setVendorTag', vendorId, tag]); return { ok: true, value: null }; },
    addSubAccount: async (accountId, name, subCode) => { calls.push(['addSubAccount', accountId, name, subCode]); return { ok: true, value: null }; },
    setRecord: async (body) => { calls.push(['setRecord', body]); return { ok: true }; },
  };
  return { calls, writers };
}

test('P2-V5 the paste: Booked Via and Booked Via Instagram Tag are read when the sheet has them — never required, and a sheet without them pastes exactly as before; refused on their own cells as the cells refuse; a new one-off’s booked via is "+ expense"’s, written with its vendor; a booked via new to the book is added once a save, counted and listed beside the new vendors; its tag set as the vendor’s is — on a vendor that carries none; on a stop whose vendor stands, not written and said', async () => {
  // The heads: sixteen, the two after Instagram Tag; neither required; the rule's two boxes under them.
  const t0 = PASTE_READ_HEADS.indexOf('Instagram Tag');
  assert.deepEqual(PASTE_READ_HEADS.slice(t0 - 1, t0 + 4), ['Vendor', 'Instagram Tag', 'Booked Via', 'Booked Via Instagram Tag', 'Why']); // PLANWHY-01 (2026-12-04): 'Why' follows them — 'Total (USD)' until then
  assert.equal(PASTE_READ_HEADS.length, 18); // PLANWHY-01 (2026-12-04): seventeen — 'Why' after them; 16 until then // RECWHAT-01 (2026-12-05) (2/2): eighteen — What after Notes, read when the sheet has it, never required; seventeen until then
  assert.deepEqual([...PASTE_REQUIRED_HEADS], ['Start Date', 'Category', 'Entity', 'Type', 'Vendor']);
  assert.equal(count(code(PASTE_RULE), "via: 'Booked Via', viaTag: 'Booked Via Instagram Tag',"), 1, 'EXPENSE_HEADS: the two boxes under their own columns');
  assert.deepEqual([...PASTE_STEPS], ['sub-account', 'stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'items', 'why', 'tag', 'viaTag', 'record']); // PLANWHY-01 (2026-12-04): twelve — 'why' after 'items'
  // WITHOUT THEM: the same row read under the fourteen heads and under the sixteen with the two blank — one row, one placement, one write, one run.
  const plain: Typed = { ...HOSTEL, 'Booked Via': '', 'Booked Via Instagram Tag': '' };
  const before = pasteOf([plain], FOURTEEN);
  const now = pasteOf([plain]);
  assert.deepEqual(before.rows, now.rows);
  assert.deepEqual([before.unknown, now.unknown], [[], []], 'neither is "not one of the sheet’s columns"');
  const placedBefore = placedWith(before, ONE_OFF);
  assert.deepEqual(placedBefore, placedWith(now, ONE_OFF));
  const plainOne = placedBefore[0];
  if (plainOne.kind !== 'oneOff') return assert.fail(`placed: ${plainOne.kind}`);
  assert.deepEqual([plainOne.via, plainOne.viaTag], [{ kind: 'none' }, null]);
  const plainRun = recorder();
  await runPaste(pasteWritesOf(before.rows, placedBefore), plainRun.writers, () => undefined, []);
  assert.deepEqual(plainRun.calls.map((c) => c[0]), ['createOneOff', 'readOneOffLine', 'setVendor', 'setRecord'], 'as before: no booked via asked');
  assert.equal('bookedViaId' in (plainRun.calls[2][1] as object), false);
  // WITH THEM: Harbor Hostel the book's own, Blue Gull Booking new to it, its tag set on it once added.
  const paste = pasteOf([HOSTEL]);
  const row = paste.rows[0];
  if (row.kind !== 'read') return assert.fail(`the row is ${row.kind}`);
  assert.deepEqual([row.typed.via, row.typed.viaTag, row.cells.vendor, row.cells.via, row.cells.viaTag], ['Blue Gull Booking', '@blue.gull', 'Harbor Hostel', 'Blue Gull Booking', 'blue.gull']);
  const placements = placedWith(paste, ONE_OFF);
  const one = placements[0];
  if (one.kind !== 'oneOff') return assert.fail(`placed: ${one.kind}`);
  assert.deepEqual([one.vendor, one.via, one.viaTag, one.values.via], [{ kind: 'own', id: 'v-harbor', name: 'Harbor Hostel' }, { kind: 'new', name: 'Blue Gull Booking' }, { vendorId: null, tag: 'blue.gull' }, { kind: 'new', name: 'Blue Gull Booking' }]);
  const lands = pasteShown(paste, placements)[0].lands;
  assert.ok(lands.includes(viaNewWords('Blue Gull Booking', 'Personal')), lands);
  assert.ok(lands.includes(viaTagSetWords('blue.gull')), lands);
  assert.deepEqual([viaNewWords('Blue Gull Booking', 'Personal'), viaOwnWords('Blue Gull Booking', 'Personal'), viaTagSetWords('blue.gull')], ['booked via "Blue Gull Booking": new to Personal', 'booked via "Blue Gull Booking": Personal\'s own', "booked via's tag: @blue.gull"]);
  const writes = pasteWritesOf(paste.rows, placements);
  assert.deepEqual(newVendorLines(writes), ['new to Personal (1): Blue Gull Booking']);
  const save = saveWords(writes, []);
  for (const said of ['1 vendor added to a book', '2 vendors set on a stop', '1 tag set on a vendor']) assert.ok(save.includes(said), `${said} — ${save}`);
  const ran = recorder();
  const outcomes = await runPaste(writes, ran.writers, () => undefined, []);
  assert.deepEqual(ran.calls.map((c) => c[0]), ['createOneOff', 'readOneOffLine', 'addVendor', 'setVendor', 'setVendorTag', 'setRecord']);
  assert.deepEqual(ran.calls.slice(2, 5), [
    ['addVendor', 'P', 'Blue Gull Booking'],
    ['setVendor', { kind: 'routine_line', id: 'line-of-rt-1', instant: atP(SAT, '20:00'), vendorId: 'v-harbor', bookedViaId: 'v-new-1' }],
    ['setVendorTag', 'v-new-1', 'blue.gull'],
  ]);
  assert.deepEqual(outcomes, [{ row: 2, state: 'written', steps: ['stop', 'line', 'viaDirectory', 'vendor', 'viaTag', 'record'] }]);
  // Added ONCE a save, whichever row or column names it first: a vendor on one row, the booked via on the next.
  const two = pasteOf([{ ...HOSTEL, Type: 'Ferry desk', 'Start Time': '9:00 AM', Vendor: 'Blue Gull Booking', 'Booked Via': '', 'Booked Via Instagram Tag': '' }, HOSTEL]);
  const twoWrites = pasteWritesOf(two.rows, placedWith(two, ONE_OFF));
  assert.deepEqual(newVendorLines(twoWrites), ['new to Personal (1): Blue Gull Booking']);
  const twoRun = recorder();
  await runPaste(twoWrites, twoRun.writers, () => undefined, []);
  assert.deepEqual(twoRun.calls.filter((c) => c[0] === 'addVendor'), [['addVendor', 'P', 'Blue Gull Booking']]);
  assert.deepEqual(twoRun.calls.filter((c) => c[0] === 'setVendor').map((c) => c[1]), [
    { kind: 'routine_line', id: 'line-of-rt-1', instant: atP(SAT, '09:00'), vendorId: 'v-new-1' },
    { kind: 'routine_line', id: 'line-of-rt-1', instant: atP(SAT, '20:00'), vendorId: 'v-harbor', bookedViaId: 'v-new-1' },
  ]);
  // Its tag, as the vendor's: a booked via that carries one keeps it — said; the same handle, quiet.
  const carries = { ...P_CONTEXT, vendors: [HARBOR_V, GULL_V] };
  const stands = placedWith(pasteOf([{ ...HOSTEL, 'Booked Via Instagram Tag': '@gull.stays' }]), ONE_OFF, carries)[0];
  if (stands.kind !== 'oneOff') return assert.fail(`placed: ${stands.kind}`);
  assert.deepEqual([stands.via, stands.viaTag, stands.notWritten.includes(viaTagStandsWords('Blue Gull Booking', 'blue.gull'))], [{ kind: 'own', id: 'v-gull', name: 'Blue Gull Booking' }, null, true]);
  const same = placedWith(pasteOf([HOSTEL]), ONE_OFF, carries)[0];
  if (same.kind !== 'oneOff') return assert.fail(`placed: ${same.kind}`);
  assert.deepEqual([same.viaTag, same.notWritten.some((w) => w.startsWith('Booked Via'))], [null, false]);
  // Refused on their own cells, in the cells' words.
  const refusedOf = (typed: Typed): [string, string] => {
    const r = pasteOf([typed]).rows[0];
    if (r.kind !== 'refused') return assert.fail(`the row is ${r.kind}`);
    return [r.head, r.why];
  };
  assert.deepEqual(refusedOf({ ...HOSTEL, Vendor: '' }), ['Booked Via', VIA_NEEDS_VENDOR_WORDS]);
  assert.deepEqual(refusedOf({ ...HOSTEL, 'Booked Via': ' harbor  HOSTEL ' }), ['Booked Via', VIA_IS_VENDOR_WORDS]);
  assert.deepEqual(refusedOf({ ...HOSTEL, 'Booked Via': '' }), ['Booked Via Instagram Tag', VIA_TAG_NEEDS_VIA_WORDS]);
  const badTag = readInstagramTag('two words');
  if (badTag.ok) return assert.fail('a tag with a space is no tag');
  assert.deepEqual(refusedOf({ ...HOSTEL, 'Booked Via Instagram Tag': 'two words' }), ['Booked Via Instagram Tag', badTag.message]);
  // ON A STOP WHOSE VENDOR STANDS: the booked via rides its vendor's one write — not written; another said, the same quiet; a tag on a booked via not added, said.
  const ON_NIGHT: PastePick = { kind: 'plan', plan: 'Night' };
  const night: Typed = { 'Start Date': '6/13/27', Category: 'Lodging', Entity: 'Personal', Type: 'Night', Vendor: 'Harbor Hostel', 'Booked Via': 'Pier Desk', 'Booked Via Instagram Tag': '@pier.desk' };
  const other = placedWith(pasteOf([night]), ON_NIGHT)[0];
  if (other.kind !== 'plan') return assert.fail(`placed: ${other.kind}`);
  assert.deepEqual([other.vendor, other.via, other.viaTag, other.notWritten], [{ kind: 'none' }, { kind: 'none' }, null, [viaNotWrittenWords('Harbor Hostel', 'Blue Gull Booking'), VIA_TAG_VIA_NOT_ADDED_WORDS]]);
  assert.equal(viaNotWrittenWords('Harbor Hostel', 'Blue Gull Booking'), 'Booked Via — not written: this stop already has the vendor "Harbor Hostel", booked via "Blue Gull Booking" — the paste does not change a vendor');
  const quiet = placedWith(pasteOf([{ ...night, 'Booked Via': ' blue gull BOOKING', 'Booked Via Instagram Tag': '' }]), ON_NIGHT)[0];
  if (quiet.kind !== 'plan') return assert.fail(`placed: ${quiet.kind}`);
  assert.deepEqual([quiet.via, quiet.notWritten], [{ kind: 'none' }, []]);
  assert.deepEqual(pasteWritesOf(pasteOf([night]).rows, [other]), [], 'nothing to write');
});
