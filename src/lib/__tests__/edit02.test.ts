/**
 * EDIT-02 (Alex, 2026-11-28) — EVERY CELL OPENS, EXCEPT THE FORMULAS: "only some of the fileds can be edited by clicking on the cell... not
 * all.... they should all be able to be edited, eccept for formula driven cells..."
 *
 * PART 0 — a plan coded on a Books line is refused by name (routines/[id]/route.ts DELETE; src/lib/operations/linkHold.ts).
 * PART 1 — the open rule: every column but the six worked out. PART 2 — the plan's cells on every plan, ITEMS, and the trip's place (ROWPLACE-01, 2026-11-30: the sheet writes no trip — X9, the trip cell's test, went with it).
 * PART 3 — DATE: a one-off moves with its rows. Each part's tests land in the commit that builds it.
 *
 * HERMETIC, on edit01.test.ts's model — no database, no network, the only clock the one handed in. The rules are DRIVEN directly over
 * made-up rows; the routes and the screens are anchored to their source with comments stripped (the reader law). Every plan, vendor,
 * place, day, account and amount below is invented. No pin here names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import { ONE_OFF_ROWS_OFF_DAY_WORDS, rekeyOneOffDate, type RekeySchedule } from '../operations/routineRekey';
import type { StopRecordRow } from '../operations/stopRecord';
import {
  HOST_CHARGE_WORDS, CELL_REACH_WORDS, DAY_COVERS_WORDS, VIA_NEEDS_VENDOR_WORDS, VIA_TAG_NEEDS_VIA_WORDS, WHY_NEEDS_VENDOR_WORDS, FREQUENCY_REACH_WORDS, CHARGE_TAKES_NO_RECORD_WORDS, REPEATING_WHOLE_WORDS, END_AT_START_WORDS, ENTITY_ACCOUNT_REACH_WORDS, ENTITY_VENDOR_REACH_WORDS, dayTypedWords, ITEMS_CELL_NO_VENDOR_WORDS, itemsWritesRecord, requiredWords, timeTypedWords, LEDGER_COLUMNS, NEVER_OPENS_WORDS, NO_PLAN_LINE_WORDS, PLAN_CELLS, REPEATING_DATE_WORDS, REPEATING_ROW_WORDS, TAG_NEEDS_VENDOR_WORDS, TYPED_COLUMNS, // ROWPLACE-01 (2026-11-30): NEW_TRIP_REACH_WORDS, TRIP_REACH_WORDS and tripCellWrite — and PLACE_NEEDS_CITY_WORDS and REGION_NEEDS_COUNTRY_WORDS, which X9 read — imported here until then
  boxTextOf, cellOpens, cellReachWords, ledgerOf, nextOpeningColumn, planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf,
  type LedgerEditingPlan, type LedgerInput, type LedgerRecordInput, type LedgerSheetRow, type LedgerVendorRow,
} from '../operations/ledger';
import { ROUTINE_CODED_ON_BOOKS_WORDS, routineHoldsLinksWords } from '../operations/linkHold';
import { deleteRow, saveCell, savePlanCell } from '../../components/workbench/operations/ledger/cellSaves'; // ROWPLACE-01 (2026-11-30): saveTripCell beside them until then

const ROUTINE_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const HOLD = 'src/lib/operations/linkHold.ts';
const SHEET_RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';

/** A handler's body in a route's source: from its export to the next export. */
const bodyOf = (src: string, verb: string): string => {
  const at = src.indexOf(`export async function ${verb}(`);
  if (at < 0) return assert.fail(`no ${verb} in the route`);
  const next = src.indexOf('\nexport async function ', at + 1);
  return src.slice(at, next < 0 ? undefined : next);
};
/** Each step found after the one before it. */
const inOrder = (text: string, steps: readonly string[], what: string): void => {
  let from = 0;
  for (const step of steps) {
    const i = text.indexOf(step, from);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(step)} comes after the step before it`);
    from = i + step.length;
  }
};
type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** A stand-in fetch: every request recorded, each answered in turn from the queue handed in — and every answer queued is asked for. */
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

// ── THE FIXTURE — every plan, vendor, place, day and amount made up ──────────

const NBO = 'Africa/Nairobi'; // UTC+3 the year round
const THU = '2027-03-04';
const FRI = '2027-03-05';
/** Thursday 18:00 in the zone: Thursday's stops are past, Friday's ahead. */
const NOW = new Date('2027-03-04T15:00:00.000Z');
const at = (day: string, clock: string): string => new Date(`${day}T${clock}:00.000+03:00`).toISOString();
/** A routine's clock as the database's @db.Time reads into JSON. */
const timeJson = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: NBO, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
const line = (id: string, budgetAmount: number, coaCode: string, durationMinutes: number | null) => ({ id, stepOrder: 1, budgetAmount, coaCode, durationMinutes, timeOfDay: null });
const ROUTINES: RoutinePlanInput[] = [
  // A ONE-OFF, as "+ expense" writes one, past by the clock — Lunch at Harbor Cafe.
  routine({ id: 'lunch', name: 'Lunch · 2027-03-04 12:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=12;BYMINUTE=0', startDate: THU, endDate: THU, startTime: timeJson('12:00'), steps: [line('lunch-line', 15, '6150', 45)] }),
  // A one-off, past, with no vendor.
  routine({ id: 'snack', name: 'Snack · 2027-03-04 09:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=9;BYMINUTE=0', startDate: THU, endDate: THU, startTime: timeJson('09:00'), steps: [line('snack-line', 4, '6150', null)] }),
  // A one-off ahead, with no vendor.
  routine({ id: 'dinner', name: 'Dinner · 2027-03-05 19:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=19;BYMINUTE=0', startDate: FRI, endDate: FRI, startTime: timeJson('19:00'), steps: [line('dinner-line', 25, '6150', null)] }),
  // A CHARGE on its date — all day, no clock.
  routine({ id: 'rent', name: 'Rent · 2027-03-05', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=0;BYMINUTE=0', startDate: FRI, endDate: FRI, role: 'all_day', steps: [line('rent-line', 900, '6300', null)] }),
  // A one-off with NO LINE of its own — its routine holds the money and the window.
  routine({ id: 'laundry', name: 'Laundry · 2027-03-04 15:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0', startDate: THU, endDate: THU, startTime: timeJson('15:00'), endTime: timeJson('16:00'), budgetAmount: 6, coaCode: '6150' }),
  // A REPEATING plan with no line — its own clock 07:00 to 08:00; Iron Works its vendor for EVERY occurrence.
  routine({ id: 'gym', name: 'Morning Gym', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', startTime: timeJson('07:00'), endTime: timeJson('08:00'), budgetAmount: 20, coaCode: '6200' }),
  // A REPEATING plan with a line — its own clock 06:00 to 06:45.
  routine({ id: 'swim', name: 'Pool Swim', scheduleRrule: 'FREQ=DAILY;BYHOUR=6;BYMINUTE=0', startTime: timeJson('06:00'), endTime: timeJson('06:45'), steps: [line('swim-line', 8, '6200', 45)] }),
];
const ROLES = new Map(ROUTINES.map((r): [string, string] => [r.id, r.role]).concat([['kiosk', 'place']]));
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, {
  name: r.name, timezone: NBO, steps: new Map(r.steps.map((s) => [s.id, { activity: r.name.split(' · ')[0], timeOfDay: null }])),
}]));
const VENDORS: LedgerVendorRow[] = [
  { id: 'pv-lunch', routine_id: null, step_id: 'lunch-line', task_id: null, occurrence_at: new Date(at(THU, '12:00')), items: 'soup and bread', vendor: { id: 'v-harbor', vendor_name: 'Harbor Cafe', entity_id: 'P', instagram_tag: 'harbor.cafe' }, booked_via_id: null, booked_via: null, why: null, routine: null, step: { activity: 'Lunch', routine_id: 'lunch', routine: { name: 'Lunch · 2027-03-04 12:00', timezone: NBO } }, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via · PLANWHY-01 (2026-12-04): a vendor row says its why — none here
  { id: 'pv-gym', routine_id: 'gym', step_id: null, task_id: null, occurrence_at: null, items: null, vendor: { id: 'v-iron', vendor_name: 'Iron Works', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, routine: { name: 'Morning Gym', timezone: NBO }, step: null, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via
];
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const stop = (routineId: string, routineName: string, r: StopRecordRow): LedgerRecordInput => ({ record: r, routineId, routineName, zone: NBO, role: 'place', activity: null, timeOfDay: null, durationMinutes: null });
const RECORDS: LedgerRecordInput[] = [
  // Thursday's gym, recorded on its own line.
  stop('gym', 'Morning Gym', record({ id: 'r-gym', kind: 'routine', target_id: 'gym', occurrence_at: at(THU, '07:00'), actual_cents: 2000 })),
  // A record of a plan the loader no longer lists — no line is joined to it.
  stop('kiosk', 'Kiosk', record({ id: 'r-kiosk', kind: 'routine', target_id: 'kiosk', occurrence_at: at(THU, '10:00'), actual_cents: 150 })),
];
/** ROWPLACE-01 (2026-11-30): each routine's own place — Thursday's three one-offs name Harbor Town; the rest none. The trip HARBOR (Thursday in it, Friday not) gave a row its place until then. */
const PLACES = new Map<string, string | null>([['lunch', 'Harbor Town, Coast Province, Examplia'], ['snack', 'Harbor Town, Coast Province, Examplia'], ['laundry', 'Harbor Town, Coast Province, Examplia'], ['dinner', null], ['rent', null], ['gym', null], ['swim', null], ['kiosk', null]]);
const built = buildRoutineBudgetLines(ROUTINES, THU, FRI);
const opened = buildRoutineOpenLines(ROUTINES, THU, FRI);
const input = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: THU, to: FRI, now: NOW, records: RECORDS, links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES),
  subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: VENDORS, places: PLACES, // ROWPLACE-01 (2026-11-30): `stays: [HARBOR]` until then
  accounts: [{ entityId: 'P', code: '6150', name: 'Dining Out' }, { entityId: 'P', code: '6200', name: 'Sport' }, { entityId: 'P', code: '6300', name: 'Rent' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
});
const ledger = ledgerOf(input());
/** The rows of a description on a day — recorded or not. */
const rowsOf = (description: string, day: string, recorded: boolean): LedgerSheetRow[] => {
  const found = ledger.sheet.filter((r) => r.description === description && r.day === day && (r.id !== null) === recorded);
  if (found.length === 0) return assert.fail(`no ${recorded ? 'recorded' : 'plan'} row ${description} on ${day}`);
  return found;
};
const rowOf = (description: string, day: string, recorded: boolean): LedgerSheetRow => rowsOf(description, day, recorded)[0];
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => { const e = ledger.editing[row.key]; if (!e.plan) return assert.fail(`${row.key} has no plan`); return e; };
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };
/** Each typed cell's refusal before any typing, on a row — the cells whose save is refused, and why. */
const refusedOf = (row: LedgerSheetRow): Record<string, string> => Object.fromEntries(TYPED_COLUMNS.flatMap((c) => { const refusal = cellOpens(c, row, ledger.recording[row.key], ledger.editing[row.key]).refusal; return refusal === null ? [] : [[c, refusal]]; }));

// ── PART 0 — A PLAN CODED ON A BOOKS LINE IS REFUSED BY NAME ─────────────────

// ── X1 · THE DELETE COUNTS THE BOOKS LINES CODED TO THE PLAN (ruling 0.1, HARD GATE 3) ──

test('X1 the routine DELETE counts the Books lines coded to the plan inside the transaction that counts its links — any coded refuses 409 by name before the delete, nothing deleted; the ✕’s line says it in those words', async () => {
  // The words, typed whole — one line, and many.
  assert.equal(ROUTINE_CODED_ON_BOOKS_WORDS(1), 'this plan is coded on 1 line in Books — re-code it there first, or deactivate the plan on Expenses');
  assert.equal(ROUTINE_CODED_ON_BOOKS_WORDS(3), 'this plan is coded on 3 lines in Books — re-code them there first, or deactivate the plan on Expenses');
  assert.equal(routineHoldsLinksWords(2), 'this routine has 2 postings linked in Books — deactivate it instead (every record stays)', 'the links’ words stand');
  assert.match(comments(HOLD), /EDIT-02 \(Alex, 2026-11-28\) — A PLAN CODED ON A BOOKS LINE\./);
  // The route: the gates in their order, then ONE transaction — the lines, the links, the Books lines coded to the routine, the delete.
  const route = code(ROUTINE_ROUTE);
  assert.match(route, /import \{ ROUTINE_CODED_ON_BOOKS_WORDS, routineHoldsLinksWords, routineLinksWhere \} from '@\/lib\/operations\/linkHold';/);
  const del = bodyOf(route, 'DELETE');
  inOrder(del, [
    'const userEmail = await getVerifiedEmail();',
    "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    'const existing = await loadAuthorizedRoutine(id, user.id);',
    "if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    'let coded = 0;',
    'const linked = await prisma.$transaction(async (tx) => {',
    'const held = await tx.planned_item_links.count({ where: routineLinksWhere(user.id, id, lineIds) });',
    'if (held > 0) return held;',
    'coded = await tx.ledger_line_links.count({ where: { routine_id: id } });',
    'if (coded > 0) return 0;',
    'await tx.operations_routines.delete({ where: { id } });',
    'return 0;',
    '});',
    'if (linked > 0) return NextResponse.json({ error: routineHoldsLinksWords(linked) }, { status: 409 });',
    'if (coded > 0) return NextResponse.json({ error: ROUTINE_CODED_ON_BOOKS_WORDS(coded) }, { status: 409 });',
    'await writeAuditLog({',
  ], 'the routine DELETE');
  // Nothing deleted: the count and its return stand inside the transaction, before the one delete; the audit and the answer come after both refusals.
  const tx = del.slice(del.indexOf('const linked = await prisma.$transaction(async (tx) => {'), del.indexOf('if (linked > 0) return'));
  assert.ok(tx.indexOf('if (coded > 0) return 0;') < tx.indexOf('await tx.operations_routines.delete({ where: { id } });'), 'refused before the delete, in the same transaction');
  assert.equal((route.match(/operations_routines\.delete\(/g) ?? []).length, 1, 'one delete, inside the transaction');
  assert.equal((route.match(/ledger_line_links\./g) ?? []).length, 2, 'the Books lines are counted — by the DELETE, and by the book move — and nothing else is done with them'); // EDIT-03 (2026-11-29): the book move counts them too (refusal b) — 1 until then
  assert.doesNotMatch(route, /ledger_line_links\.(delete|deleteMany|update|updateMany|create|upsert)\(/, 'never written here');
  // The ✕'s line: the route's refusal read the writers' one way — said in its words, nothing else sent.
  const run = await standIn([[409, { error: ROUTINE_CODED_ON_BOOKS_WORDS(2) }]], () => deleteRow({ kind: 'routine', routineId: 'lunch', question: 'delete this row — Lunch on 2027-03-04, with its record and its vendor?' }, false)); // ROW-01 (2026-11-29): the ✕ says whether every day after goes too — a one-off’s, never
  assert.deepEqual([run.result, ...run.sent], [{ ok: false, words: ROUTINE_CODED_ON_BOOKS_WORDS(2) }, { url: '/api/operations/routines/lunch', method: 'DELETE', body: null }]);
});

// ── PART 1 — THE OPEN RULE: EVERY COLUMN BUT THE SIX ─────────────────────────

// ── X2 · THE COLUMNS (ruling 1.1) ────────────────────────────────────────────

test('X2 the columns he types are every column of the sheet but the six worked out, in the sheet’s order — DATE, CITY, REGION, COUNTRY and ENTITY joined; the six never open, each saying why in its own sentence', () => {
  const SIX = ['day', 'account', 'days', 'dailyCost', 'variance', 'match', 'underOver']; // SHEET-03 (2026-11-29) (PART 1): seven — DAYS and DAILY COST worked out, never typed · SHEET-02 (2026-11-29) (PART 3): five — RECURRING and FREQUENCY open · // SHEET-02 (2026-11-29): eight never open — END DATE, RECURRING and FREQUENCY worked out (until PARTs 2 and 3 open them); PLANNED MIN gone · SHEET-02 (2026-11-29) (PART 2): seven — END DATE opens
  assert.deepEqual([...TYPED_COLUMNS], LEDGER_COLUMNS.filter((c) => !SIX.includes(c)), 'every column but the six, in order');
  assert.deepEqual([...TYPED_COLUMNS], /* SHEET-02 (2026-11-29) (PART 2): END DATE after START TIME; PART 3: RECURRING and FREQUENCY after LOCATION */ ['date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'accountName', 'subAccountName', 'description', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'host', 'spots', 'rsvpBy', 'invite', 'went', 'budget', 'coversFrom', 'coversTo', 'actual', 'what', 'why', 'notes', 'stars']); // VIA-01 (2026-11-30): bookedVia and bookedViaTag after instagramTag · SHEET-03 (2026-11-29) (PART 1): COVERS FROM and COVERS TO after BUDGET · SHEET-02 (2026-11-29): LOGGED MIN left with its column · PLANWHY-01 (2026-12-04): 'why' after 'bookedViaTag' // RECWHAT-01 (2026-12-05): 'what' after 'notes' // HOST-03 (2026-12-18): host, spots, rsvpBy and invite after why — thirty-one // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): the same thirty-one, read in the groups' order (LEDGER_COLUMNS'); the old order until then
  assert.deepEqual(Object.keys(NEVER_OPENS_WORDS), SIX, 'the six alone, in the sheet’s order');
  assert.deepEqual(NEVER_OPENS_WORDS, {
    day: 'worked out from Start Date', // SHEET-02 (2026-11-29): DATE is START DATE // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    // SHEET-02: RECURRING and FREQUENCY worked out until they open; PLANNED MIN — 'worked out from START and END' — gone; SHEET-02 (2026-11-29) (PART 2): END DATE opens — 'worked out from START DATE, START TIME and END TIME' until then
    // SHEET-02 (2026-11-29) (PART 3): RECURRING and FREQUENCY open on a one-off — their 'worked out from the plan\'s rule — … changed on Expenses' until then
    account: 'worked out from the codes of Location Context, Category, Entity and Subcategory', days: 'worked out — Coverage End less Coverage Start; on a recurring row 1, its own day', dailyCost: 'worked out — Budgeted Cost ÷ Coverage Days; on a recurring row its Budgeted Cost', // RECUR-03 (2026-12-02): DAYS and DAILY COST say a recurring row's case too — its own day · SHEET-03 (2026-11-29) (PART 1): DAYS and DAILY COST, in the sheet's order // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    variance: 'worked out — Actual Cost less Budgeted Cost', // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    match: 'the postings linked in Books — changed by its "link"',
    underOver: 'worked out from the sign of Variance', // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  });
  // Tab walks every typed column in turn.
  assert.equal(nextOpeningColumn('date'), 'start');
  assert.equal(nextOpeningColumn('location'), 'book'); // SHEET-02 (2026-11-29) (PART 3): RECURRING, then FREQUENCY, after LOCATION — 'accountName' until then // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks the groups' order — ENTITY, Classification's first, after LOCATION, Geography's last; 'recurring' until then
  assert.equal(nextOpeningColumn('frequency'), 'country'); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks the groups' order — COUNTRY, Geography's first, after FREQUENCY, Schedule's last; 'accountName' until then
  assert.equal(nextOpeningColumn('accountName'), 'subAccountName'); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks the groups' order — CATEGORY after ENTITY now, SUBCATEGORY after it; 'book' until then
  assert.equal(nextOpeningColumn('notes'), 'stars'); assert.equal(nextOpeningColumn('stars'), null); // RECWHAT-01 (2026-12-05): WHAT is the last typed column — NOTES' Tab walks into it // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks the groups' order — STARS is the last typed column, after NOTES; NOTES → 'what' and WHAT → null until then
  // In the source: the five that joined carry their click and their box, as every typed cell does.
  const s = code(SECTION);
  const row = s.slice(s.indexOf('data-ledger-row={row.key}'), s.indexOf('{open !== null && open.key === row.key && ('));
  assert.deepEqual([...row.matchAll(/onClick=\{\(e\) => clickCell\(e, row, '(\w+)'\)\}/g)].map((m) => m[1]), [...TYPED_COLUMNS]);
  assert.deepEqual([...row.matchAll(/\{boxIn\(row, '(\w+)'\) \?\? /g)].map((m) => m[1]), [...TYPED_COLUMNS]);
  assert.ok(row.includes(`data-ledger-cell="date" title={titleOf(row, 'date')} onClick={(e) => clickCell(e, row, 'date')}>{boxIn(row, 'date') ?? row.day}</td>`));
});

// ── X3 · THE TRIP AND THE PLAN'S OWN CLOCK IN THE ANSWER (ruling 1.2) ────────

test('X3 (re-pointed by ROWPLACE-01 (2026-11-30) — the sheet writes no trip: no row’s entry carries one; until then every row’s entry carried its day’s trip — the stay its CITY · REGION · COUNTRY were read from, on a row with its plan and on one with none) a row with its plan carries its routine’s own clock, built from what the rule already holds, a clock not read thrown by name', () => {
  const tripless = (key: string): boolean => !('trip' in ledger.editing[key]); // ROWPLACE-01 (2026-11-30): the trip each entry carried — { id: 'stay-harbor', place, startsOn, endsOn } — stood here until then
  // No entry carries a trip — a plan row, a recorded row with its plan, a recorded row with none, a day no trip covered. ROWPLACE-01 (2026-11-30): each carried its day's trip until then.
  assert.ok(tripless(rowOf('Lunch', THU, false).key), 'a plan row');
  assert.ok(tripless(rowOf('Morning Gym', THU, true).key), 'a recorded row with its plan');
  assert.deepEqual(ledger.editing[rowOf('Kiosk', THU, true).key], { plan: false, words: NO_PLAN_LINE_WORDS }, 'a row with no plan: its words alone'); // ROWPLACE-01 (2026-11-30): `trip` beside them, 'a row with no plan carries the trip too', until then
  assert.ok(tripless(rowOf('Dinner', FRI, false).key), 'a day no trip covered'); // ROWPLACE-01 (2026-11-30): its trip null, 'no trip covers Friday', until then
  // The routine's own clock: START and END as the routine row holds them.
  assert.deepEqual([planOf(rowOf('Morning Gym', FRI, false)).start, planOf(rowOf('Morning Gym', FRI, false)).end], ['07:00', '08:00']);
  assert.deepEqual([planOf(rowOf('Lunch', THU, false)).start, planOf(rowOf('Lunch', THU, false)).end], ['12:00', null]);
  assert.deepEqual([planOf(rowOf('Rent', FRI, false)).start, planOf(rowOf('Rent', FRI, false)).end], [null, null], 'a charge holds no clock');
  assert.deepEqual([...routineClocksOf([routine({ id: 'x', name: 'X', scheduleRrule: 'FREQ=DAILY', startTime: timeJson('06:30'), endTime: null })])], [['x', { start: '06:30', end: null }]]);
  // A routine whose clock was not read is the rule's error, thrown by name — never a guess.
  const clocks = new Map([...routineClocksOf(ROUTINES)].filter(([id]) => id !== 'gym'));
  assert.match(thrown(() => ledgerOf(input({ clocks }))), /^ledger: line \S+ is of routine gym, whose own clock was not read$/);
  assert.deepEqual(JSON.parse(JSON.stringify(ledger.editing)), ledger.editing, 'wire-shaped');
  // Built where it was: both entries from the line and the key alone (ROWPLACE-01, 2026-11-30: the day's stay handed to both until then); the answer reads the clocks from the routines it already holds — no query added.
  const rules = code(SHEET_RULES);
  assert.match(rules, /editingAt\.set\(key, line !== null \? editingOf\(line, key\) : \{ plan: false, words: budgetState === 'doubled' \? TWO_LINES_NO_PLAN_WORDS : NO_PLAN_LINE_WORDS \}\);/); // ROWPLACE-01 (2026-11-30): `editingOf(line, key, stay)` and `trip: editingTripOf(stay)` until then
  assert.match(rules, /editingAt\.set\(row\.key, lines > 1 \? \{ plan: false, words: TWO_LINES_NO_PLAN_WORDS \} : editingOf\(l, key\)\);/); assert.doesNotMatch(rules, /editingTripOf|LedgerEditingTrip/, 'no entry builds a trip'); // ROWPLACE-01 (2026-11-30): the stay handed in, and its trip, until then
  assert.match(rules, /readonly clocks: ReadonlyMap<string, LedgerRoutineClock>;/);
  const answer = code(ANSWER);
  assert.match(answer, /once: new Map\(routineInputs\.map\(\(r\): \[string, boolean\] => \[r\.id, isOnceRRule\(r\.scheduleRrule\)\]\)\),\n\s*clocks: routineClocksOf\(routineInputs\),/);
  assert.equal((answer.match(/\.findMany\(|\.findFirst\(/g) ?? []).length, 10, 'the answer’s nine reads, and ALL’s one (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; 8, 'the eight reads — the stays read gone, none added', until then · ROWPLACE-01 (2026-11-30): 9, 'the nine reads as they were', until then // HOST-03 (2026-12-18): ten — the caller's hosted events joined the answer's reads (nine of its own, and ALL's one); 9, 'the answer’s eight reads', until then
});

// ── X4 · EVERY CELL OPENS; A REFUSAL IS SAID BEFORE A SAVE (ruling 1.3) ──────

test('X4 every typed cell opens on every kind of row, and every cell that cannot save says why as it opens — a one-off, a repeating plan, a routine with no line, a recorded row with no plan, a charge, a row ahead, ITEMS on a past row', () => {
  // A one-off with its vendor: nothing is refused.
  assert.deepEqual(refusedOf(rowOf('Lunch', THU, false)), { bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS }); // VIA-01 (2026-11-30): but its booked via’s tag — booked direct, a tag needs a booked via
  // A one-off ahead, with no vendor: its tag, and its planned items (no record can be written ahead).
  assert.deepEqual(refusedOf(rowOf('Dinner', FRI, false)), { description: ITEMS_CELL_NO_VENDOR_WORDS, instagramTag: TAG_NEEDS_VENDOR_WORDS, bookedVia: VIA_NEEDS_VENDOR_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS, why: WHY_NEEDS_VENDOR_WORDS }); // VIA-01 (2026-11-30): BOOKED VIA needs the vendor first; its tag a booked via · PLANWHY-01 (2026-12-04): WHY is about the place — it needs the vendor first
  // A past one-off with no vendor: its tag alone — ITEMS writes its first record.
  assert.deepEqual(refusedOf(rowOf('Snack', THU, false)), { instagramTag: TAG_NEEDS_VENDOR_WORDS, bookedVia: VIA_NEEDS_VENDOR_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS, why: WHY_NEEDS_VENDOR_WORDS }); // VIA-01 (2026-11-30): BOOKED VIA needs the vendor first; its tag a booked via · PLANWHY-01 (2026-12-04): and WHY needs the vendor first
  // A routine with no line of its own: its line's cells save too (they write the routine's own fields).
  assert.deepEqual(refusedOf(rowOf('Laundry · 2027-03-04 15:00', THU, false)), { instagramTag: TAG_NEEDS_VENDOR_WORDS, bookedVia: VIA_NEEDS_VENDOR_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS, why: WHY_NEEDS_VENDOR_WORDS }); // VIA-01 (2026-11-30): BOOKED VIA needs the vendor first; its tag a booked via · PLANWHY-01 (2026-12-04): and WHY needs the vendor first
  // A repeating plan — its row ahead and its recorded row: DATE (its days are how it repeats), and — ROW-01 (2026-11-29): one row is one row — its own
  // cells and ENTITY, and, ahead, ITEMS on its every-day vendor (every cell saved but DATE until then).
  const repeating = { endDate: REPEATING_WHOLE_WORDS('Morning Gym', 'End Date'), subAccountName: REPEATING_WHOLE_WORDS('Morning Gym', 'Subcategory'), book: REPEATING_WHOLE_WORDS('Morning Gym', 'Entity'), coversFrom: DAY_COVERS_WORDS, coversTo: DAY_COVERS_WORDS, bookedVia: REPEATING_ROW_WORDS('Morning Gym'), bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS, why: REPEATING_ROW_WORDS('Morning Gym') }; // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan: it covers its own day (DAY_COVERS_WORDS) — REPEATING_ROW_WORDS until then · VIA-01 (2026-11-30): BOOKED VIA would write the plan's every-day vendor row — refused as ITEMS there is; its tag needs a booked via · ROW-02 (2026-11-30) (PART 2): START, END, LOCATION, CATEGORY, TYPE, BUDGET, RECURRING and FREQUENCY ask which days (row02.test.ts); END DATE and ENTITY the whole plan's; COVERS as it was — every plan cell and ENTITY in REPEATING_ROW_WORDS until then · PLANWHY-01 (2026-12-04): WHY would write the plan's every-day vendor row — refused as BOOKED VIA there is // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(refusedOf(rowOf('Morning Gym', FRI, false)), { date: REPEATING_DATE_WORDS('Morning Gym'), ...repeating, description: REPEATING_ROW_WORDS('Morning Gym') });
  assert.deepEqual(refusedOf(rowOf('Morning Gym', THU, true)), { date: REPEATING_DATE_WORDS('Morning Gym'), ...repeating }, 'its recorded row: ITEMS is its record’s note');
  // A charge: its record's cells say it needs a START; its items and its tag ask for a vendor.
  const record = ['went', 'stars', 'actual', 'notes', 'what']; // SHEET-02 (2026-11-29): LOGGED MIN left with its column // RECWHAT-01 (2026-12-05): WHAT is the record's fifth cell — a charge refuses it in the same words
  assert.deepEqual(refusedOf(rowOf('Rent', FRI, false)), { ...Object.fromEntries(record.map((c) => [c, CHARGE_TAKES_NO_RECORD_WORDS])), description: ITEMS_CELL_NO_VENDOR_WORDS, instagramTag: TAG_NEEDS_VENDOR_WORDS, bookedVia: VIA_NEEDS_VENDOR_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS, why: WHY_NEEDS_VENDOR_WORDS, host: HOST_CHARGE_WORDS, spots: HOST_CHARGE_WORDS, rsvpBy: HOST_CHARGE_WORDS, invite: HOST_CHARGE_WORDS }); // VIA-01 (2026-11-30): Booking Platform needs the vendor first; its tag a booked via · PLANWHY-01 (2026-12-04): and Purpose needs the vendor first // HOST-03 (2026-12-18): and a charge hosts no event — HOST · SPOTS · RSVP BY · INVITE each say so (HOST_CHARGE_WORDS) // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // A recorded row with no plan: its plan's cells — CITY · REGION · COUNTRY among them (ROWPLACE-01, 2026-11-30) — VENDOR, TAG, ENTITY and DATE in its entry's own words; its record's save (its trip's too until then).
  assert.deepEqual(refusedOf(rowOf('Kiosk', THU, true)), Object.fromEntries(['date', ...PLAN_CELLS, 'book', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'why', 'host', 'spots', 'rsvpBy', 'invite'].map((c) => [c, NO_PLAN_LINE_WORDS]))); // VIA-01 (2026-11-30): and BOOKED VIA and its tag · PLANWHY-01 (2026-12-04): and WHY // HOST-03 (2026-12-18): and HOST · SPOTS · RSVP BY · INVITE — no plan, no row to host
  // CITY · REGION · COUNTRY are the row's own plan cells: unrefused on every row with its plan; a row with no plan says its entry's words. ROWPLACE-01 (2026-11-30): the trip's cells saved on every row — plan or no plan, trip or none — until then.
  for (const row of ledger.sheet) for (const c of ['city', 'region', 'country'] as const) { const e = ledger.editing[row.key]; assert.equal(cellOpens(c, row, ledger.recording[row.key], e).refusal, e.plan ? null : e.words, `${row.key} ${c}`); }
  // The words, typed whole.
  assert.equal(CHARGE_TAKES_NO_RECORD_WORDS, 'a charge takes no record — give it a Start Time first'); // SHEET-02 (2026-11-29): the column by its head word as it reads now — 'START', typed, until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(REPEATING_DATE_WORDS('Morning Gym'), 'a day of the plan "Morning Gym" — its days are how it repeats; that is changed on Expenses');
  // In the source: every typed cell opens with the refusal the rule knows; a changed text on a refused cell is refused in its words, nothing sent.
  const s = code(SECTION);
  const frame = s.slice(s.indexOf('function useCellFrame('));
  assert.match(frame, /const refusalOf = \(row: LedgerSheetRow, column: TypedColumn\): string \| null => cellOpens\(column, row, recording\[row\.key\], editing\[row\.key\]\)\.refusal;/);
  assert.match(frame, /setOpenCell\(\{ key: row\.key, column \}, boxTextOf\(row, column, editing\[row\.key\]\), refusalOf\(row, column\)\);/, 'opened with its refusal, said on the line at once');
  assert.match(frame, /openRef\.current = next; textRef\.current = opened; heldRef\.current = opened; refusedRef\.current = null;\n\s*setOpen\(next\); setText\(opened\); setCellRefusal\(ruled\); setClearing\(false\);/);
  assert.match(frame, /const ruled = refusalOf\(row, at\.column\);\n\s*if \(ruled !== null\) \{ setCellRefusal\(ruled\); return Promise\.resolve\(false\); \}/, 'Enter refused in those words');
  assert.doesNotMatch(frame, /\.opens\b/, 'no cell is kept shut');
  // ENTITY's box: the provider's books — its list, never its selection; the blank row's no-book words while it has none.
  assert.match(s, /import \{ useOperationsEntity \} from '\.\.\/EntitySelector';/);
  assert.match(frame, /const \{ entities \} = useOperationsEntity\(\);/);
  assert.doesNotMatch(s, /selectedEntityId|setSelectedEntityId|selectedEntity\b/, 'the selection is never read');
  assert.match(frame, /if \(column === 'book'\) return \{ books: entities, code: boxTextOf\(row, 'accountName', editing\[row\.key\]\) \};/); // EDIT-04 (2026-11-29): and the row's CATEGORY — /return \{ books: entities \};/ until then
  assert.match(frame, /if \(column === 'book' && entities\.length === 0\) return <span className="text-brand-amber" data-ledger-cell-no-book>\{NO_BOOK_WORDS\}<\/span>;/);
  // The box opens with the cell's value: DATE the day; CITY · REGION · COUNTRY the row's own place's parts (ROWPLACE-01, 2026-11-30: the trip's until then); ENTITY the plan's book.
  const lunch = rowOf('Lunch', THU, false);
  assert.deepEqual(['date', 'city', 'region', 'country', 'book'].map((c) => boxTextOf(lunch, c as typeof TYPED_COLUMNS[number], ledger.editing[lunch.key])), [THU, 'Harbor Town', 'Coast Province', 'Examplia', 'P']);
  const dinner = rowOf('Dinner', FRI, false);
  assert.deepEqual(['city', 'region', 'country'].map((c) => boxTextOf(dinner, c as typeof TYPED_COLUMNS[number], ledger.editing[dinner.key])), ['', '', ''], 'no place: blank'); // ROWPLACE-01 (2026-11-30): Dinner's routine names none — 'no trip: blank' until then
  assert.equal(boxTextOf(rowOf('Kiosk', THU, true), 'book', ledger.editing[rowOf('Kiosk', THU, true).key]), '', 'a row with no plan has no book');
  // ROW-01 (2026-11-29): a repeating plan's own cell is thrown by name again — it would change every day of the plan (X6). EDIT-02 (PART 2) wrote it — START with
  // the routine's END — until then; PART 1 refused it by name before that.
  assert.throws(() => planCellWrite(rowOf('Morning Gym', FRI, false), planOf(rowOf('Morning Gym', FRI, false)), 'start', '06:30'), /^Error: ledger: Start Time on a day of the plan "Morning Gym" would change every day of it — no such cell saves$/); // SHEET-02 (2026-11-29): the head word as it reads now — START until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
});

// ── X5 · WHAT A CHANGE REACHES (ruling 1.3) ──────────────────────────────────

test('X5 the line under an open cell says what the change reaches before a save: this row; the tag — every row with its vendor; ROW-01 (2026-11-29): a repeating plan’s own cell and its ENTITY — this row, refused before a save (every row of the plan until then)', () => {
  const gym = ledger.editing[rowOf('Morning Gym', FRI, false).key];
  for (const c of PLAN_CELLS) assert.equal(cellReachWords(c, gym, FRI), 'this row', c); // ROW-01 (2026-11-29): no cell reaches a plan's other days — 'every row of the plan "Morning Gym" — every day it repeats, past days too' until then
  assert.equal(cellReachWords('book', gym, FRI), 'this row', 'book'); // ROW-01 (2026-11-29): refused before a save, it moves nothing — the plan's reach, then its vendor's (EDIT-03) and its CATEGORY's (EDIT-04) words, until then
  assert.equal(REPEATING_ROW_WORDS('Morning Gym'), 'a day of the plan "Morning Gym" — one day of a repeating plan is not changed here yet; the plan is changed on Expenses'); // ROW-01 (2026-11-29): the refusal those cells say — REPEATING_REACH_WORDS's words were pinned here until then
  for (const c of ['vendor', 'description', 'went', 'notes'] as const) assert.equal(cellReachWords(c, gym, FRI), CELL_REACH_WORDS, `${c}: this row`);
  assert.equal(cellReachWords('instagramTag', gym, FRI), 'the tag of Iron Works — every row with Iron Works');
  const lunch = ledger.editing[rowOf('Lunch', THU, false).key];
  for (const c of [...PLAN_CELLS.filter((p) => p !== 'recurring' && p !== 'frequency'), 'date'] as const) assert.equal(cellReachWords(c, lunch, THU), 'this row', `a one-off’s ${c}: this row`);
  for (const c of ['recurring', 'frequency'] as const) assert.equal(cellReachWords(c, lunch, THU), FREQUENCY_REACH_WORDS, `a one-off’s ${c}: the plan it becomes`); // SHEET-02 (2026-11-29) (PART 3): RECURRING and FREQUENCY reach the routine itself, from its day on
  assert.equal(cellReachWords('book', lunch, THU), `this row${ENTITY_VENDOR_REACH_WORDS}${ENTITY_ACCOUNT_REACH_WORDS}`, 'a one-off’s book: this row, its vendor with it, its CATEGORY picked there'); // EDIT-04 (2026-11-29): and its CATEGORY (Lunch is on 6150) // EDIT-03 (2026-11-29): Lunch has Harbor Cafe — "this row" alone until then
  assert.equal(cellReachWords('instagramTag', ledger.editing[rowOf('Dinner', FRI, false).key], FRI), 'this row', 'a tag with no vendor saves nothing — its line says why');
  assert.equal(cellReachWords('start', ledger.editing[rowOf('Kiosk', THU, true).key], THU), 'this row', 'a row with no plan');
});

// ── PART 2 — THE PLAN'S CELLS ON EVERY PLAN, ITEMS, AND THE TRIP'S CELLS ─────

const OK: readonly [number, unknown] = [200, {}];

// ── X6 · A REPEATING PLAN'S OWN CELLS (ruling 2.1) ───────────────────────────

test('X6 (re-pointed by ROW-01 (2026-11-29) — one row is one row; until then START sent the routine’s own END with it and no name, TYPE the line’s alone, END, CATEGORY and BUDGET the line’s writers, LOCATION the routine’s) a repeating plan’s own cells and its ENTITY write nothing: each is thrown by name, whatever is typed, and through the writers said in those words with nothing sent', async () => {
  const swim = rowOf('Pool Swim', FRI, false);
  const S = planOf(swim);
  assert.deepEqual([S.once, S.lineId, S.start, S.end], [false, 'swim-line', '06:00', '06:45']);
  // SHEET-02 (2026-11-29): START and END are START TIME and END TIME — the words name the columns by their head words as they read now.
  const thrownWords = (head: string, plan: string): string => `ledger: ${head} on a day of the plan "${plan}" would change every day of it — no such cell saves`;
  // Each of the plan's own cells, and ENTITY: every one would change every day of the plan — thrown by name, a good text or a bad one.
  for (const [c, head, text] of [['start', 'Start Time', '05:30'], ['start', 'Start Time', ''], ['end', 'End Time', '07:00'], ['location', 'Location Context', 'travel'], ['accountName', 'Category', '6150'], ['subAccountName', 'Subcategory', 'Lap Swim'], ['budget', 'Budgeted Cost', '9.50'], ['book', 'Entity', 'B']] as const) { // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    assert.equal(thrown(() => planCellWrite(swim, S, c, text)), thrownWords(head, 'Pool Swim'), `${c} ${JSON.stringify(text)}`);
  }
  // Through the writers: the throw said as the cell's words, nothing sent — the frame never sends one, the rule refuses it as the cell opens (X4).
  for (const [c, head] of [['start', 'Start Time'], ['subAccountName', 'Subcategory'], ['end', 'End Time'], ['book', 'Entity']] as const) { // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    const run = await standIn([], () => savePlanCell(swim, S, c, '07:00'));
    assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: thrownWords(head, 'Pool Swim') }, 0], c);
  }
  // The recorded day of a repeating plan: the same — it reaches no other day.
  const gymThu = rowOf('Morning Gym', THU, true);
  assert.equal(thrown(() => planCellWrite(gymThu, planOf(gymThu), 'start', '06:15')), thrownWords('Start Time', 'Morning Gym')); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
});

// ── X7 · A ROUTINE WITH NO LINE OF ITS OWN (ruling 2.2) ──────────────────────

test('X7 a routine with no line of its own takes its line’s four on itself: END its end time, CATEGORY its account, BUDGET its amount, TYPE its name — a one-off (ROW-01 (2026-11-29): a repeating plan’s are thrown by name; one-off or repeating until then), each read and refused by the route', async () => {
  const laundry = rowOf('Laundry · 2027-03-04 15:00', THU, false);
  const W = planOf(laundry);
  assert.deepEqual([W.once, W.lineId, laundry.time], [true, null, '15:00']);
  const write = (c: typeof TYPED_COLUMNS[number], text: string) => planCellWrite(laundry, W, c, text);
  assert.deepEqual(write('end', '16:30'), { ok: true, write: { to: 'routine', routineId: 'laundry', body: { end_time: '16:30' } } });
  assert.deepEqual(write('end', ''), { ok: true, write: { to: 'routine', routineId: 'laundry', body: { end_time: null } } }, 'cleared: no end');
  assert.deepEqual(write('end', '15:00'), { ok: false, words: END_AT_START_WORDS });
  assert.deepEqual(write('end', 'late'), { ok: false, words: timeTypedWords('late') });
  assert.deepEqual(write('accountName', '6200'), { ok: true, write: { to: 'routine', routineId: 'laundry', body: { coa_code: '6200' } } });
  assert.deepEqual(write('budget', '7'), { ok: true, write: { to: 'routine', routineId: 'laundry', body: { budget_amount: '7' } } });
  assert.deepEqual(write('budget', ''), { ok: true, write: { to: 'routine', routineId: 'laundry', body: { budget_amount: '' } } }, 'blank names no amount — the route reads it');
  assert.deepEqual(write('subAccountName', ' Wash   Day '), { ok: true, write: { to: 'routine', routineId: 'laundry', body: { name: 'Wash Day' } } });
  assert.deepEqual(write('subAccountName', ''), { ok: false, words: requiredWords('name') });
  // A repeating plan with no line: ROW-01 (2026-11-29) — none of the four is written, each would change every day of the plan (the same four on the routine until then).
  const gym = rowOf('Morning Gym', FRI, false);
  for (const [c, head, text] of [['budget', 'Budgeted Cost', '22'], ['subAccountName', 'Subcategory', 'Evening Gym'], ['end', 'End Time', '08:30'], ['accountName', 'Category', '6150']] as const) { // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    assert.equal(thrown(() => planCellWrite(gym, planOf(gym), c, text)), `ledger: ${head} on a day of the plan "Morning Gym" would change every day of it — no such cell saves`, c);
  }
  // Through the routines PATCH; the route's refusal said.
  let run = await standIn([OK], () => savePlanCell(laundry, W, 'accountName', '6200'));
  assert.deepEqual(run.sent, [{ url: '/api/operations/routines/laundry', method: 'PATCH', body: { coa_code: '6200' } }]);
  run = await standIn([[400, { error: 'Validation', field: 'coa_code', message: 'P-9999 is not an account in the book’s chart' }]], () => savePlanCell(laundry, W, 'accountName', '9999'));
  assert.deepEqual(run.result, { ok: false, words: 'P-9999 is not an account in the book’s chart' });
  run = await standIn([[409, { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' }]], () => savePlanCell(laundry, W, 'subAccountName', 'Wash Day'));
  assert.deepEqual(run.result, { ok: false, words: 'a routine with this name already exists' });
});

// ── X8 · ITEMS: A FIRST RECORD, PLANNED ITEMS, OR THE REFUSAL (ruling 2.3) ───

test('X8 ITEMS with no record held: on a past row that takes one, its first record — the note typed, through the record form’s rule and writer; on a row ahead or a charge, the planned items on its vendor plan; with no vendor there, refused; ROW-01 (2026-11-29): on a repeating plan’s every-day vendor row, refused', async () => {
  const snack = rowOf('Snack', THU, false);
  const lunch = rowOf('Lunch', THU, false);
  const gymFri = rowOf('Morning Gym', FRI, false);
  const save = (row: LedgerSheetRow, text: string) => saveCell(row, ledger.recording[row.key], ledger.editing[row.key], 'description', text, { kind: 'reading' }, NOW);
  assert.deepEqual([snack, lunch, gymFri, rowOf('Dinner', FRI, false), rowOf('Rent', FRI, false)].map((r) => itemsWritesRecord(r, ledger.recording[r.key])), [true, true, false, false, false], 'past and taking a record: a first record; ahead, or a charge: not');
  // A past row with no vendor: its first record, the note typed — the record form's own body.
  let run = await standIn([[201, { record: {}, changed: true }]], () => save(snack, 'two apples'));
  assert.equal(run.result.ok, true);
  assert.deepEqual([run.sent[0].url, run.sent[0].method], ['/api/operations/stops', 'POST']);
  const body = run.sent[0].body as Record<string, unknown>;
  assert.deepEqual([body.kind, body.id, body.instant, body.outcome, body.note, body.actual_cents], ['routine_line', 'snack-line', snack.address.instant, 'done', 'two apples', null]);
  // A past row WITH a vendor: its first record too — what was had there.
  run = await standIn([[201, { record: {}, changed: true }]], () => save(lunch, 'soup only'));
  assert.deepEqual([run.sent[0].url, (run.sent[0].body as { note: string }).note], ['/api/operations/stops', 'soup only']);
  // A row ahead with its vendor: the planned items, at the vendor plan's grain — ROW-01 (2026-11-29): a repeating plan's every-day vendor row is every day of
  // the plan, so ITEMS there is refused before any typing and thrown by name if handed in, nothing sent (written at the instant none until then).
  assert.equal(cellOpens('description', gymFri, ledger.recording[gymFri.key], ledger.editing[gymFri.key]).refusal, REPEATING_ROW_WORDS('Morning Gym'));
  run = await standIn([], () => save(gymFri, 'a towel'));
  assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: 'ledger: Item / Service on a day of the plan "Morning Gym" would write its every-day vendor row — no such cell saves' }, 0]); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // Ahead with no vendor, or a charge with none: refused before any typing (X4), in the rule's words — and never written.
  assert.equal(cellOpens('description', rowOf('Dinner', FRI, false), ledger.recording[rowOf('Dinner', FRI, false).key], ledger.editing[rowOf('Dinner', FRI, false).key]).refusal, ITEMS_CELL_NO_VENDOR_WORDS);
  assert.equal(cellOpens('description', rowOf('Rent', FRI, false), ledger.recording[rowOf('Rent', FRI, false).key], ledger.editing[rowOf('Rent', FRI, false).key]).refusal, ITEMS_CELL_NO_VENDOR_WORDS);
  assert.equal(ITEMS_CELL_NO_VENDOR_WORDS, "planned items sit with the stop's vendor — give it a Vendor first"); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // In the source: the leaf sorts a first record to the record's writer by the rule's own test.
  assert.match(code(SAVES), /if \(isRecordCell\(column, recording\) \|\| \(column === 'description' && itemsWritesRecord\(row, recording\)\)\) \{/);
});

// ── X9 · THE TRIP'S PLACE — removed by ROWPLACE-01 (Alex, 2026-11-30) ───────
// "THE SHEET WRITES NO TRIP": CITY · REGION · COUNTRY write the row's own place (the routines PATCH { place } — rowplace01.test.ts PART 2).
// tripCellWrite, saveTripCell, TRIP_REACH_WORDS and NEW_TRIP_REACH_WORDS are gone, and X9 — the trip cell's test — went with them.

// ── PART 3 — DATE: A ONE-OFF MOVES WITH ITS ROWS (HARD GATE 1) ───────────────

/** A one-off's schedule, as the route hands the rule — its date at UTC midnight, its clock in its rule. */
const oneOff = (day: string, clock = '12:00', timezone = NBO): RekeySchedule => ({
  timezone, schedule_rrule: `FREQ=DAILY;COUNT=1;BYHOUR=${Number(clock.slice(0, 2))};BYMINUTE=${Number(clock.slice(3, 5))}`, start_date: new Date(`${day}T00:00:00.000Z`), end_date: new Date(`${day}T00:00:00.000Z`), removed_days: [],
});

// ── X10 · THE RULE (ruling 3.1) ──────────────────────────────────────────────

test('X10 rekeyOneOffDate: every row at the one-off’s one occurrence moves to the moved one-off’s one occurrence — a row off that occurrence refused by name, nothing moved; both schedules one-offs, else the caller’s error', () => {
  const thuNoon = new Date(at(THU, '12:00'));
  // Three rows at the one occurrence — a record, a vendor row, a link: one move, Thursday noon → Friday noon.
  assert.deepEqual(rekeyOneOffDate(oneOff(THU), oneOff(FRI), [thuNoon, thuNoon, thuNoon]), { ok: true, moves: [{ day: FRI, from: thuNoon, to: new Date(at(FRI, '12:00')) }], notOnOldClock: [] });
  // The new day with a new clock, or a new zone: the one occurrence of the moved one-off.
  assert.deepEqual(rekeyOneOffDate(oneOff(THU), oneOff(FRI, '13:30'), [thuNoon]), { ok: true, moves: [{ day: FRI, from: thuNoon, to: new Date(at(FRI, '13:30')) }], notOnOldClock: [] });
  const accra = rekeyOneOffDate(oneOff(THU), oneOff(FRI, '12:00', 'Africa/Accra'), [thuNoon]);
  assert.deepEqual(accra, { ok: true, moves: [{ day: FRI, from: thuNoon, to: new Date('2027-03-05T12:00:00.000Z') }], notOnOldClock: [] }, 'noon on the new day in the new zone');
  // No rows: nothing to move.
  assert.deepEqual(rekeyOneOffDate(oneOff(THU), oneOff(FRI), []), { ok: true, moves: [], notOnOldClock: [] });
  // A row off the one occurrence — another time that day, or another day: refused by name, nothing moved.
  assert.deepEqual(rekeyOneOffDate(oneOff(THU), oneOff(FRI), [thuNoon, new Date(at(THU, '09:00'))]), { ok: false, status: 400, message: ONE_OFF_ROWS_OFF_DAY_WORDS });
  assert.equal(ONE_OFF_ROWS_OFF_DAY_WORDS, "cannot move the routine's history: a row sits off the one-off's day");
  // routineDay's own refusals: an unreadable zone.
  const bad = rekeyOneOffDate(oneOff(THU), oneOff(FRI, '12:00', 'Mars/Olympus'), [thuNoon]);
  assert.ok(!bad.ok && bad.status === 400 && bad.message.startsWith("cannot move the routine's history: timezone not recognised — "), 'said in routineDay’s words');
  // Both rules one-offs, holding their date: anything else is the caller's error, thrown by name.
  assert.throws(() => rekeyOneOffDate(oneOff(THU), { ...oneOff(FRI), schedule_rrule: 'FREQ=DAILY;BYHOUR=12;BYMINUTE=0' }, [thuNoon]), /^Error: routineRekey: a one-off's date move reads two one-offs — a rule that repeats moves by rekeyPlan$/);
  assert.throws(() => rekeyOneOffDate({ ...oneOff(THU), start_date: null }, oneOff(FRI), [thuNoon]), /^Error: routineRekey: a one-off holds its date/);
});

// ── X11 · THE ROUTE (ruling 3.2, HARD GATE 1) ────────────────────────────────

test('X11 the routine PATCH moves a one-off’s rows with its date inside the rekey block it has — the same transaction, the same proof every target is empty, the same writes — and refuses a date move by name on start_date; the gates in their order', () => {
  const patch = bodyOf(code(ROUTINE_ROUTE), 'PATCH');
  // The gates first: the verified cookie, the user, the routine by id AND the user, else 404.
  inOrder(patch, [
    'const userEmail = await getVerifiedEmail();',
    "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    'const existing = await loadAuthorizedRoutine(id, user.id);',
    "if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
  ], 'the gates');
  // dateMoved: both rules once, and the effective start date not the stored one.
  assert.match(patch, /const startDayOf = \(d: Date \| null\): number \| null => \(d === null \? null : d\.getTime\(\)\);\n\s*const dateMoved = isOnceRRule\(existing\.schedule_rrule\) && isOnceRRule\(nextRrule\) && startDayOf\(effectiveStart\) !== startDayOf\(existing\.start_date\);/);
  // The block runs for it; its plan is the one-off's; every proof and write as it was.
  inOrder(patch, [
    'const zoneMoved = canonicalZone(existing.timezone) !== canonicalZone(nextTz);',
    'const dateMoved = ',
    'if (clockMoved || zoneMoved || dateMoved) {',
    'const after: RekeySchedule = { timezone: nextTz, schedule_rrule: nextRrule, start_date: effectiveStart, end_date: effectiveEnd, removed_days: existing.removed_days };', // ROW-01 (2026-11-29): the plan's removed days on both sides — routineDay reads them
    'await prisma.$transaction(async (tx) => {',
    'await lockRoutine(tx, id, user.id);',
    'const plan = dateMoved ? rekeyOneOffDate(before, after, instants) : rekeyPlan(before, after, instants, now);',
    'if (!plan.ok) throw new RekeyRefused(plan.status, plan.message);',
    "throw new RekeyRefused(409, occupiedWords('completions', to, nextTz))",
    "throw new RekeyRefused(409, occupiedWords('stop_records', to, nextTz))",
    "throw new RekeyRefused(409, occupiedWords('plan_vendors', to, nextTz))",
    'counts.completions = await moveCompletions(tx, { userId: user.id, routineId: id, to: toOf });',
    'tx.operations_stop_records.update({ where: { id: r.id }, data: { occurrence_at: to } })',
    'tx.planned_item_vendors.update({ where: { id: v.id }, data: { occurrence_at: to } })',
    'tx.planned_item_links.update({ where: { id: l.id }, data: { target_instant: to } })',
    'const row = await tx.operations_routines.update({ where: { id }, data });',
    "field: dateMoved ? 'start_date' : 'start_time', message: error.message",
    "field: dateMoved ? 'start_date' : 'start_time', message: \"cannot move the routine's history: a row already sits at a target instant",
  ], 'the block, for a date move too');
  assert.equal((patch.match(/rekeyOneOffDate\(/g) ?? []).length, 1, 'planned once, inside the transaction');
  assert.equal((patch.match(/\.planned_item_vendors\.update\(/g) ?? []).length, 3, 'the vendor rows’ three updates — the rekey’s move, the book move’s re-point and the split’s carry, each in the law’s shape'); // ROW-02 (2026-11-30) (PART 1): the split's carry of a moved day's own row is the vendor law's fifth exception — 2 until then · EDIT-03 (2026-11-29): the book move's re-point is the vendor law's third exception — 1 until then
  assert.equal((patch.match(/\.planned_item_links\.update\(/g) ?? []).length, 1, 'the links’ one move — the law’s one shape');
  assert.match(code(ROUTINE_ROUTE), /import \{ RekeyRefused, rekeyOneOffDate, rekeyPlan, rekeyedWords, occupiedWords, type RekeyCounts, type RekeySchedule \} from '@\/lib\/operations\/routineRekey';/);
});

// ── X12 · THE DATE CELL (ruling 3.3) ─────────────────────────────────────────

test('X12 DATE on a one-off sends its start date and the one-off’s name with the new day — the route moves its rows; a day that is no day refused in the blank row’s words; on a repeating plan it is refused before any typing', async () => {
  const lunch = rowOf('Lunch', THU, false);
  const L = planOf(lunch);
  assert.deepEqual(planCellWrite(lunch, L, 'date', '2027-03-06'), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { start_date: '2027-03-06', end_date: '2027-03-06', name: 'Lunch · 2027-03-06 12:00' } } }); // EDIT-03 (2026-11-29): its end with its day — { start_date, name } until then, which the route refused against the stored end
  const rent = rowOf('Rent', FRI, false);
  assert.deepEqual(planCellWrite(rent, planOf(rent), 'date', '2027-03-08'), { ok: true, write: { to: 'routine', routineId: 'rent', body: { start_date: '2027-03-08', end_date: '2027-03-08', name: 'Rent · 2027-03-08' } } }, 'a charge is named for its day alone'); // EDIT-03 (2026-11-29): its end with its day — { start_date, name } until then
  assert.deepEqual(planCellWrite(lunch, L, 'date', '06/03/2027'), { ok: false, words: dayTypedWords('06/03/2027') });
  assert.equal(cellReachWords('date', ledger.editing[lunch.key], THU), 'this row');
  // Through the routines PATCH; a move the route cannot make is said in its words.
  let run = await standIn([[200, { routine: {}, rekeyed: {} }]], () => savePlanCell(lunch, L, 'date', '2027-03-06'));
  assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: '/api/operations/routines/lunch', method: 'PATCH', body: { start_date: '2027-03-06', end_date: '2027-03-06', name: 'Lunch · 2027-03-06 12:00' } }]); // EDIT-03 (2026-11-29): the PATCH carries the end with the day — { start_date, name } until then
  run = await standIn([[400, { error: 'Validation', field: 'start_date', message: ONE_OFF_ROWS_OFF_DAY_WORDS }]], () => savePlanCell(lunch, L, 'date', '2027-03-06'));
  assert.deepEqual(run.result, { ok: false, words: ONE_OFF_ROWS_OFF_DAY_WORDS });
  // A repeating plan: refused before any typing (its days are how it repeats), and never written.
  const gym = rowOf('Morning Gym', FRI, false);
  assert.equal(cellOpens('date', gym, ledger.recording[gym.key], ledger.editing[gym.key]).refusal, REPEATING_DATE_WORDS('Morning Gym'));
  assert.throws(() => planCellWrite(gym, planOf(gym), 'date', '2027-03-06'), /^Error: ledger: DATE on a day of the plan "Morning Gym" is how it repeats — no such cell saves$/);
});
