/**
 * ROW-01 (Alex, 2026-11-29) — ONE ROW IS ONE ROW: "if i try to delete a single line, it deletes every single line with category linked".
 *
 * PART 1 — no cell and no ✕ of a row reaches its plan's other days (src/lib/operations/ledger.ts cellOpens, cellReachWords, planCellWrite,
 * rowDeleteOf; the sheet's frame, ledger/LedgerSection.tsx; its writers, ledger/cellSaves.ts). Each part's tests land in the commit that builds it.
 * PART 2 — a plan can skip a day: operations_routines.removed_days, required by both expansions (src/lib/operations/rruleHelpers.ts
 * expandForward, expandBetween), passed by every caller from the plan's own read.
 * PART 3 — remove this day, or this day and every day after: the removal's pure plan (src/lib/operations/removeDays.ts), applied by the
 * routines PATCH's remove in ONE transaction (routines/[id]/route.ts); the vendor law's fourth exception; the ✕'s two answers (ledger.ts
 * rowDeleteOf, LedgerSection.tsx's ask row, cellSaves.ts deleteRow, ledgerWrites.ts removeDay).
 *
 * HERMETIC, on edit02.test.ts's model — no database, no network, the only clock the one handed in. The rules are DRIVEN directly over made-up
 * rows; the screens are anchored to their source with comments stripped (the reader law). Every plan, vendor, day and amount below is invented.
 * No pin here names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { buildRoutineBudgetLines, dayWindow, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { expandBetween, expandForward, isOnceRRule, removedDayOf, withoutRemoved } from '../operations/rruleHelpers';
import { routineDay, routineOccurrencesOn } from '../operations/routineDay';
import { removeCompletions } from '../operations/routineCompletion';
import {
  DAY_LINKED_WORDS, ONE_OFF_REMOVE_WORDS, REMOVE_ALONE_WORDS, RemoveRefused, WHOLE_PLAN_WORDS, linkedDaysOf, notPlannedDayWords, readRemoval, removeDays, type RemovalRoutine,
} from '../operations/removeDays';
import { occurrenceCheck } from '../operations/linkOccurrence';
import { planMove, type MoveRoutine } from '../operations/routineMove';
import { instantToZoned } from '../time';
import type { StopRecordRow } from '../operations/stopRecord';
import * as sheet from '../operations/ledger';
import {
  CELL_REACH_WORDS, PLAN_CELLS, REPEATING_DATE_WORDS, REPEATING_ROW_WORDS, DAY_COVERS_WORDS, REPEATING_WHOLE_WORDS, TYPED_COLUMNS, VIA_TAG_NEEDS_VIA_WORDS, cellOpens, cellReachWords, deleteDayQuestion, deleteOneOffQuestion, deleteRecordQuestion, headWordOf, ledgerOf,
  planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf, rowDeleteOf,
  type LedgerEditingPlan, type LedgerInput, type LedgerRecordInput, type LedgerSheetRow, type LedgerVendorRow, type TypedColumn,
} from '../operations/ledger';
import { deleteRow, saveCell } from '../../components/workbench/operations/ledger/cellSaves';
import { removeDay } from '../../components/workbench/operations/ledger/ledgerWrites';

const SHEET_RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const WRITERS = 'src/components/workbench/operations/ledger/ledgerWrites.ts';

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
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };

// ── THE FIXTURE — every plan, vendor, day and amount made up ─────────────────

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
  // A ONE-OFF, as "+ expense" writes one, ahead by the clock — Lunch at Harbor Cafe, its vendor on its one occurrence.
  routine({ id: 'lunch', name: 'Lunch · 2027-03-05 12:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=12;BYMINUTE=0', startDate: FRI, endDate: FRI, startTime: timeJson('12:00'), steps: [line('lunch-line', 15, '6150', 45)] }),
  // A REPEATING plan with a line — Morning Gym, 07:00 to 08:00; Iron Works its vendor for EVERY occurrence.
  routine({ id: 'gym', name: 'Morning Gym', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', startTime: timeJson('07:00'), endTime: timeJson('08:00'), steps: [line('gym-line', 20, '6200', 60)] }),
  // A REPEATING plan with no line — Pool Swim, 06:00; Lane Club its vendor on Friday's occurrence alone.
  routine({ id: 'swim', name: 'Pool Swim', scheduleRrule: 'FREQ=DAILY;BYHOUR=6;BYMINUTE=0', startTime: timeJson('06:00'), endTime: timeJson('06:45'), budgetAmount: 8, coaCode: '6200' }),
];
const ROLES = new Map(ROUTINES.map((r): [string, string] => [r.id, r.role]).concat([['kiosk', 'place']]));
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, {
  name: r.name, timezone: NBO, steps: new Map(r.steps.map((s) => [s.id, { activity: r.name.split(' · ')[0], timeOfDay: null }])),
}]));
const VENDORS: LedgerVendorRow[] = [
  { id: 'pv-lunch', routine_id: null, step_id: 'lunch-line', task_id: null, occurrence_at: new Date(at(FRI, '12:00')), items: 'soup and bread', vendor: { id: 'v-harbor', vendor_name: 'Harbor Cafe', entity_id: 'P', instagram_tag: 'harbor.cafe' }, booked_via_id: null, booked_via: null, why: null, routine: null, step: { activity: 'Lunch', routine_id: 'lunch', routine: { name: 'Lunch · 2027-03-05 12:00', timezone: NBO } }, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via · PLANWHY-01 (2026-12-04): a vendor row says its why — none here
  { id: 'pv-gym', routine_id: null, step_id: 'gym-line', task_id: null, occurrence_at: null, items: null, vendor: { id: 'v-iron', vendor_name: 'Iron Works', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, routine: null, step: { activity: 'Morning Gym', routine_id: 'gym', routine: { name: 'Morning Gym', timezone: NBO } }, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via
  { id: 'pv-swim', routine_id: 'swim', step_id: null, task_id: null, occurrence_at: new Date(at(FRI, '06:00')), items: null, vendor: { id: 'v-lane', vendor_name: 'Lane Club', entity_id: 'P', instagram_tag: null }, booked_via_id: null, booked_via: null, why: null, routine: { name: 'Pool Swim', timezone: NBO }, step: null, task: null }, // VIA-01 (2026-11-30): booked direct — no booked via
];
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const stop = (routineId: string, routineName: string, r: StopRecordRow): LedgerRecordInput => ({ record: r, routineId, routineName, zone: NBO, role: 'place', activity: null, timeOfDay: null, durationMinutes: null });
const RECORDS: LedgerRecordInput[] = [
  // Thursday's gym, recorded on its line.
  stop('gym', 'Morning Gym', record({ id: 'r-gym', kind: 'routine_line', target_id: 'gym-line', occurrence_at: at(THU, '07:00'), actual_cents: 2000 })),
  // A record of a plan the loader no longer lists — no line is joined to it.
  stop('kiosk', 'Kiosk', record({ id: 'r-kiosk', kind: 'routine', target_id: 'kiosk', occurrence_at: at(THU, '10:00'), actual_cents: 150 })),
];
const built = buildRoutineBudgetLines(ROUTINES, THU, FRI);
const opened = buildRoutineOpenLines(ROUTINES, THU, FRI);
const input = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: THU, to: FRI, now: NOW, records: RECORDS, links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES),
  subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: VENDORS, places: new Map([...ROLES.keys()].map((id): [string, string | null] => [id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */,
  accounts: [{ entityId: 'P', code: '6150', name: 'Dining Out' }, { entityId: 'P', code: '6200', name: 'Sport' }], books: [{ id: 'P', entityType: 'personal' }], ...over,
});
const ledger = ledgerOf(input());
/** The row of a description on a day — recorded or not. */
const rowOf = (description: string, day: string, recorded: boolean): LedgerSheetRow => {
  const found = ledger.sheet.find((r) => r.description === description && r.day === day && (r.id !== null) === recorded);
  return found ?? assert.fail(`no ${recorded ? 'recorded' : 'plan'} row ${description} on ${day}`);
};
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => { const e = ledger.editing[row.key]; if (!e.plan) return assert.fail(`${row.key} has no plan`); return e; };
/** Each typed cell's refusal before any typing, on a row — the cells whose save is refused, and why. */
const refusedOf = (row: LedgerSheetRow): Record<string, string> => Object.fromEntries(TYPED_COLUMNS.flatMap((c) => { const refusal = cellOpens(c, row, ledger.recording[row.key], ledger.editing[row.key]).refusal; return refusal === null ? [] : [[c, refusal]]; }));
/** The plan's own cells and ENTITY — every cell that would write the plan whole. */
const PLAN_WRITES: readonly TypedColumn[] = [...PLAN_CELLS, 'book'];

// ── PART 1 — NO CELL AND NO ✕ OF A ROW REACHES ITS PLAN'S OTHER DAYS ─────────

// ── R1 · A REPEATING PLAN'S OWN CELLS AND ENTITY, REFUSED BEFORE A SAVE (ruling 1.1) ──

test('R1 (re-pointed by ROW-02, 2026-11-30: START, END, LOCATION, CATEGORY, TYPE, BUDGET, RECURRING and FREQUENCY now ask which days; END DATE, ENTITY and a no-line TYPE are the whole plan’s, COVERS as it was) on a day of a repeating plan, START, END, LOCATION, CATEGORY, TYPE, BUDGET and ENTITY open and are refused before a save in REPEATING_ROW_WORDS — its row ahead and its recorded row, with a line or none; DATE keeps its own words; a one-off’s cells save as before', () => {
  assert.equal(REPEATING_ROW_WORDS('Morning Gym'), 'a day of the plan "Morning Gym" — one day of a repeating plan is not changed here yet; the plan is changed on Expenses');
  assert.deepEqual([...PLAN_WRITES].map((c) => headWordOf(c)), ['Start Time', 'End Date', 'End Time', 'City', 'State / Province', 'Country', 'Location Context', 'Recurrence', 'Frequency', 'Category', 'Subcategory', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Entity']); // SHEET-03 (2026-11-29) (PART 1): COVERS FROM and COVERS TO, plan cells refused on a day of a repeating plan · SHEET-02 (2026-11-29) (PART 3): RECURRING and FREQUENCY, plan cells refused on a day of a repeating plan · SHEET-02 (2026-11-29) (PART 2): END DATE, a plan cell, refused on a day of a repeating plan as the rest are · SHEET-02 (2026-11-29): the clock's heads read START TIME and END TIME — 'START' and 'END' until then · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY — the row's own place, plan cells (on a day of a repeating plan they ask which days, as START does) · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const refusedIn = (name: string, columns: readonly TypedColumn[]) => Object.fromEntries(columns.map((c) => [c, REPEATING_ROW_WORDS(name)])); const wholeIn = (name: string, columns: readonly TypedColumn[]) => Object.fromEntries(columns.map((c) => [c, REPEATING_WHOLE_WORDS(name, headWordOf(c))])); // ROW-02 (2026-11-30) (PART 2): END DATE, ENTITY and a no-line TYPE are the whole plan's
  // Morning Gym ahead: its own cells, ENTITY, and ITEMS on its every-day vendor (R2); DATE in its own words. · ITEMS-01 (2026-12-01): ITEMS no more — kept nowhere, on a plan with a line, they are the line's and ask which days
  assert.deepEqual(refusedOf(rowOf('Morning Gym', FRI, false)), { date: REPEATING_DATE_WORDS('Morning Gym'), ...wholeIn('Morning Gym', ['endDate', 'book']), ...refusedIn('Morning Gym', ['bookedVia', 'why']), coversFrom: DAY_COVERS_WORDS, coversTo: DAY_COVERS_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS }); // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan: it covers its own day (DAY_COVERS_WORDS) — REPEATING_ROW_WORDS until then · VIA-01 (2026-11-30): BOOKED VIA would write the plan's every-day vendor row — refused as ITEMS there is; its tag needs a booked via · ROW-02 (2026-11-30) (PART 2): the six, RECURRING and FREQUENCY ask which days — refusedIn('Morning Gym', [...PLAN_WRITES, 'description']) until then · ITEMS-01 (2026-12-01): ITEMS kept nowhere, on a plan with a line, are the line's — they open and ask which days; 'description' refused here until then · PLANWHY-01 (2026-12-04): WHY would write the plan's every-day vendor row — refused as BOOKED VIA there is
  // Morning Gym's recorded day: the same, ITEMS being its record's note.
  assert.deepEqual(refusedOf(rowOf('Morning Gym', THU, true)), { date: REPEATING_DATE_WORDS('Morning Gym'), ...wholeIn('Morning Gym', ['endDate', 'book']), ...refusedIn('Morning Gym', ['bookedVia', 'why']), coversFrom: DAY_COVERS_WORDS, coversTo: DAY_COVERS_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS }); // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan: it covers its own day (DAY_COVERS_WORDS) — REPEATING_ROW_WORDS until then · VIA-01 (2026-11-30): BOOKED VIA would write the plan's every-day vendor row — refused as ITEMS there is; its tag needs a booked via · ROW-02 (2026-11-30) (PART 2): refusedIn('Morning Gym', PLAN_WRITES) until then · PLANWHY-01 (2026-12-04): WHY would write the plan's every-day vendor row — refused as BOOKED VIA there is
  // Pool Swim — no line of its own: its routine's fields are the plan's, refused the same; its vendor is Friday's own, so ITEMS saves that day (R2).
  assert.deepEqual(refusedOf(rowOf('Pool Swim', FRI, false)), { date: REPEATING_DATE_WORDS('Pool Swim'), ...wholeIn('Pool Swim', ['endDate', 'subAccountName', 'book']), coversFrom: DAY_COVERS_WORDS, coversTo: DAY_COVERS_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS }); // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan: it covers its own day (DAY_COVERS_WORDS) — REPEATING_ROW_WORDS until then · VIA-01 (2026-11-30): BOOKED VIA saves on Friday's own vendor row; its tag needs a booked via, and none is set · ROW-02 (2026-11-30) (PART 2): its TYPE is its routine's own name — the whole plan's; refusedIn('Pool Swim', PLAN_WRITES) until then
  // Everything else on a repeating row saves: the record's cells, VENDOR (that day only), INSTAGRAM TAG (the vendor's), the trip's three (ROWPLACE-01, 2026-11-30: the row's own place — plan cells that ask which days, never refused here).
  for (const row of [rowOf('Morning Gym', THU, true), rowOf('Morning Gym', FRI, false)]) {
    for (const c of ['vendor', 'instagramTag', 'city', 'region', 'country', 'went', 'stars', 'actual', 'notes'] as const) { // SHEET-02 (2026-11-29): LOGGED MIN left with its column
      if (c === 'went' || c === 'stars' || c === 'actual' || c === 'notes') { if (!ledger.recording[row.key].takes) continue; }
      assert.equal(cellOpens(c, row, ledger.recording[row.key], ledger.editing[row.key]).refusal, null, `${row.key} ${c}`);
    }
  }
  // A one-off: every cell saves, as before — its plan is one day.
  assert.deepEqual(refusedOf(rowOf('Lunch', FRI, false)), { bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS }); // VIA-01 (2026-11-30): but its booked via’s tag — booked direct, a tag needs a booked via
  // The frame asks the rule as the cell opens, and Enter is refused in those words while the text stands changed — nothing is sent.
  const frame = code(SECTION).slice(code(SECTION).indexOf('function useCellFrame('));
  assert.match(frame, /const refusalOf = \(row: LedgerSheetRow, column: TypedColumn\): string \| null => cellOpens\(column, row, recording\[row\.key\], editing\[row\.key\]\)\.refusal;/);
  assert.match(frame, /const ruled = refusalOf\(row, at\.column\);\n\s*if \(ruled !== null\) \{ setCellRefusal\(ruled\); return Promise\.resolve\(false\); \}/);
  // The rule, read as text: the refusal stands after DATE, the tag and ITEMS — the plan's own cells and ENTITY, on a plan that is no one-off.
  const rules = code(SHEET_RULES);
  assert.ok(rules.includes("if (!editing.once && (column === 'book' || column === 'endDate' || (column === 'subAccountName' && editing.lineId === null))) return { refusal: REPEATING_WHOLE_WORDS(editing.routineName, headWordOf(column)) }; if (!editing.once && (column === 'coversFrom' || column === 'coversTo')) return { refusal: DAY_COVERS_WORDS };")); // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan says it covers its own day — REPEATING_ROW_WORDS(editing.routineName) until then · ROW-02 (2026-11-30) (PART 2): the whole plan's three, COVERS as it was — every plan cell and ENTITY in REPEATING_ROW_WORDS until then
});

// ── R2 · ITEMS ON THE PLAN'S EVERY-DAY VENDOR ROW (ruling 1.1) ───────────────

test('R2 ITEMS that would write a repeating plan’s every-day vendor row — a row ahead, its vendor every day’s — is refused in the same words (ITEMS-01, 2026-12-01: while that row holds ITEMS — holding none, on a plan with a line, they are the line’s and ask which days); on a day’s own vendor row it saves that day; a held record’s ITEMS is its note; a one-off’s ITEMS is as before', async () => {
  const gymFri = rowOf('Morning Gym', FRI, false);
  const swimFri = rowOf('Pool Swim', FRI, false);
  assert.deepEqual([planOf(gymFri).vendor, planOf(swimFri).vendor], [{ id: 'v-iron', name: 'Iron Works', every: true, via: null }, { id: 'v-lane', name: 'Lane Club', every: false, via: null }]); // VIA-01 (2026-11-30): each booked direct
  const opensItems = (row: LedgerSheetRow) => cellOpens('description', row, ledger.recording[row.key], ledger.editing[row.key]).refusal;
  assert.equal(opensItems(gymFri), null, 'the every-day row holding no ITEMS: they are the line’s — the cell opens and asks which days'); // ITEMS-01 (2026-12-01): REPEATING_ROW_WORDS('Morning Gym') until then — it stands while the every-day row holds ITEMS (items01 P2-I3)
  assert.equal(opensItems(swimFri), null, 'Friday’s own vendor row: that day only');
  assert.equal(opensItems(rowOf('Morning Gym', THU, true)), null, 'a held record: its note');
  assert.equal(opensItems(rowOf('Lunch', FRI, false)), null, 'a one-off');
  // Handed in anyway, the rule throws by name and the writer sends nothing; the day's own row is written at its instant.
  assert.equal(thrown(() => planCellWrite(gymFri, planOf(gymFri), 'description', 'a towel')), 'ledger: Item / Service on a day of the plan "Morning Gym" are the plan\'s line\'s — they ask which days first (dayCellAsk); no such cell saves'); // ITEMS-01 (2026-12-01): the line's ITEMS ask which days first — "would write its every-day vendor row" until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const save = (row: LedgerSheetRow, text: string) => saveCell(row, ledger.recording[row.key], ledger.editing[row.key], 'description', text, { kind: 'reading' }, NOW);
  let run = await standIn([], () => save(gymFri, 'a towel'));
  assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: 'ledger: Item / Service on a day of the plan "Morning Gym" are the plan\'s line\'s — they ask which days first (dayCellAsk); no such cell saves' }, 0]); // ITEMS-01 (2026-12-01): the same throw, by name — "would write its every-day vendor row" until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  run = await standIn([[200, { outcome: 'set' }]], () => save(swimFri, 'a lane at six'));
  assert.deepEqual(run.sent, [{ url: '/api/operations/plan-vendors', method: 'POST', body: { kind: 'routine', id: 'swim', instant: at(FRI, '06:00'), vendorId: 'v-lane', items: 'a lane at six' } }]);
});

// ── R3 · NO REACH TO A PLAN'S OTHER DAYS; NO WRITE OF ONE (ruling 1.2) ───────

test('R3 the line under an open cell names no other day of a plan — every typed cell of a repeating row says this row, its trip or its vendor’s tag; planCellWrite throws by name where a repeating plan’s write was, whatever is typed; REPEATING_REACH_WORDS is gone', () => {
  for (const row of [rowOf('Morning Gym', FRI, false), rowOf('Morning Gym', THU, true), rowOf('Pool Swim', FRI, false)]) {
    for (const c of TYPED_COLUMNS) {
      const reach = cellReachWords(c, ledger.editing[row.key], row.day);
      assert.doesNotMatch(reach, /plan|every day|past days|repeats/, `${row.key} ${c}: ${reach}`);
      if (c !== 'instagramTag' && c !== 'city' && c !== 'region' && c !== 'country') assert.equal(reach, CELL_REACH_WORDS, `${row.key} ${c}`);
    }
  }
  assert.equal(cellReachWords('instagramTag', ledger.editing[rowOf('Morning Gym', FRI, false).key], FRI), 'the tag of Iron Works — every row with Iron Works', 'the vendor’s, as before');
  assert.ok(!('REPEATING_REACH_WORDS' in sheet), 'the words of a reach to every day are gone');
  // Every write of the plan's own cells and ENTITY, on a day of a repeating plan, is thrown by name — a good text or a bad one.
  const texts: Record<string, string> = { start: '06:30', end: '08:30', location: 'travel', accountName: '6150', subAccountName: 'Evening Gym', budget: '25', book: 'B' };
  for (const row of [rowOf('Morning Gym', FRI, false), rowOf('Pool Swim', FRI, false)]) {
    for (const c of PLAN_WRITES) {
      for (const text of [texts[c], '']) {
        assert.equal(thrown(() => planCellWrite(row, planOf(row), c, text)), `ledger: ${headWordOf(c)} on a day of the plan "${planOf(row).routineName}" would change every day of it — no such cell saves`, `${row.key} ${c} ${JSON.stringify(text)}`);
      }
    }
  }
  // A one-off's cells write as before — START with the one-off's name, TYPE its name and its line.
  const lunch = rowOf('Lunch', FRI, false);
  assert.deepEqual(planCellWrite(lunch, planOf(lunch), 'start', '13:00'), { ok: true, write: { to: 'routine', routineId: 'lunch', body: { start_time: '13:00', name: 'Lunch · 2027-03-05 13:00' } } });
  assert.deepEqual(planCellWrite(lunch, planOf(lunch), 'budget', '18'), { ok: true, write: { to: 'line', lineId: 'lunch-line', body: { budget_amount: '18' } } });
  // In the source: the guard before the switch; the repeating START (sent with its END) and TYPE (the line's alone) are gone.
  const rules = code(SHEET_RULES);
  const write = rules.slice(rules.indexOf('export function planCellWrite('), rules.indexOf('// ── EDIT-02 (Alex, 2026-11-28): THE TRIP'));
  assert.ok(write.indexOf("if (!editing.once && (column === 'book' || (PLAN_CELLS as readonly TypedColumn[]).includes(column))) throw new Error(") < write.indexOf('switch (column) {'), 'the guard stands before any write');
  assert.doesNotMatch(write, /end_time: editing\.end|if \(!editing\.once\) return/, 'no write of a repeating plan remains');
  assert.doesNotMatch(rules, /REPEATING_REACH_WORDS/);
});

// ── R4 · THE ✕ ON A DAY OF A REPEATING PLAN (ruling 1.3 — re-pointed by ruling 3.4) ──

test('R4 (re-pointed by PART 3 — until then it answered the refusal in REPEATING_ROW_WORDS, said on the red line with keep alone, nothing sent) the ✕ on a day of a repeating plan never deletes the plan — it asks: remove this day, or this day and every day after, each through the routines PATCH’s remove; a one-off’s ✕ and a record’s are as they were; deletePlanQuestion is gone', async () => {
  const del = (row: LedgerSheetRow) => rowDeleteOf(row, ledger.recording[row.key], ledger.editing[row.key]);
  for (const row of [rowOf('Morning Gym', FRI, false), rowOf('Morning Gym', THU, true), rowOf('Pool Swim', THU, false)]) {
    const plan = planOf(row);
    assert.deepEqual(del(row), { kind: 'day', routineId: plan.routineId, day: row.day, question: deleteDayQuestion(row.description, row.day, plan.routineName), whole: null }, row.key); // ROW-02 (2026-11-30) (PART 2): `whole` — none of these days is its plan's first (absent until then)
  }
  // WHAT IT ASKS, typed whole: the row's day, its plan, the two answers — and what goes with the days, and what stays.
  assert.equal(deleteDayQuestion('Morning Gym', FRI, 'Morning Gym'), 'Morning Gym on 2027-03-05 is a day of the plan "Morning Gym" — remove this day, or this day and every day after? What those days hold — their records and their own vendors — goes with them; the days before stay.');
  assert.deepEqual([sheet.REMOVE_DAY_WORDS, sheet.REMOVE_DAYS_AFTER_WORDS], ['remove this day', 'this day and every day after']);
  assert.deepEqual(del(rowOf('Lunch', FRI, false)), { kind: 'routine', routineId: 'lunch', question: deleteOneOffQuestion('Lunch', FRI) });
  const kiosk = rowOf('Kiosk', THU, true);
  const held = ledger.recording[kiosk.key];
  assert.ok(held.takes && held.held !== null);
  assert.deepEqual(del(kiosk), { kind: 'record', held: held.takes ? held.held : null, question: deleteRecordQuestion('Kiosk', THU) });
  assert.ok(!('deletePlanQuestion' in sheet), 'the plan’s question is gone — a whole plan is deleted on Expenses alone');
  // Answered — this day, or this day and every day after: the routines PATCH's remove, that alone in its body; never the routines DELETE.
  const gym = del(rowOf('Morning Gym', FRI, false));
  if (gym === null) return assert.fail('no ✕');
  const answer = (after: boolean) => deleteRow(gym, after);
  for (const after of [false, true]) {
    const run = await standIn([[200, { routine: { id: 'gym' }, removed: { day: FRI, after, records: 0, vendor_rows: 0, completions: 0 } }]], () => answer(after));
    assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: '/api/operations/routines/gym', method: 'PATCH', body: { remove: { day: FRI, after } } }]);
  }
  // Refused: the route's words, said on the red line — nothing removed. The writer itself: one request, the answer read the file's one way.
  const refused = await standIn([[400, { error: 'Validation', field: 'remove', message: WHOLE_PLAN_WORDS('Morning Gym') }]], () => deleteRow(gym, true));
  assert.deepEqual([refused.result, refused.sent.length], [{ ok: false, words: WHOLE_PLAN_WORDS('Morning Gym') }, 1]);
  const direct = await standIn([[200, { routine: { id: 'gym' } }]], () => removeDay('gym', THU, false));
  assert.deepEqual([direct.result, ...direct.sent], [{ ok: true, value: null }, { url: '/api/operations/routines/gym', method: 'PATCH', body: { remove: { day: THU, after: false } } }]);
  assert.match(code(WRITERS), /export async function removeDay\(routineId: string, day: string, after: boolean\): Promise<WriteAnswer<null>> \{\n\s*const answer = await send\('PATCH', `\/api\/operations\/routines\/\$\{routineId\}`, \{ remove: \{ day, after \} \}\);\n\s*if \(!answer\.ok\) return answer;\n\s*return \{ ok: true, value: null \};\n\}/);
  // In the source: the red line asks the question and draws the day's two answers — delete for any other ✕; keep always.
  const s = code(SECTION);
  assert.ok(s.includes("<span data-ledger-delete-question>{questionOf(row)}</span>{deleteOf(row)?.kind === 'day' ? <><button type=\"button\" className={`${chip} text-brand-red`} onClick={() => void deleteAsked(row, false)} data-ledger-remove-day>{REMOVE_DAY_WORDS}</button><button type=\"button\" className={`${chip} text-brand-red`} onClick={() => void deleteAsked(row, true)} data-ledger-remove-days-after>{REMOVE_DAYS_AFTER_WORDS}</button></> : <button type=\"button\" className={`${chip} text-brand-red`} onClick={() => void deleteAsked(row, false)} data-ledger-delete-yes>{DELETE_WORDS}</button>}<button type=\"button\" className={chip} onClick={keepRow} data-ledger-delete-keep>{KEEP_WORDS}</button>"));
  assert.match(s, /const questionOf = \(row: LedgerSheetRow\): string \| null => \{ const target = deleteOf\(row\); return target === null \? null : target\.question; \};/);
  assert.match(code(SAVES), /if \(target\.kind === 'day'\) return savedOf\(await removeDay\(target\.routineId, target\.day, after\)\);\n\s*if \(after\) throw new Error\(`cellSaves: every day after is a repeating plan's — a \$\{target\.kind\}'s ✕ has no day after`\);\n\s*if \(target\.kind === 'routine'\) return savedOf\(await deleteRoutine\(target\.routineId\)\);/);
  const rules = code(SHEET_RULES);
  assert.ok(rules.includes("if (editing.plan && !editing.once) return { kind: 'day', routineId: editing.routineId, day: row.day, question: deleteDayQuestion(row.description, row.day, editing.routineName), whole: isPlanFirstDayOf(editing, row.day) ? WHOLE_PLAN_QUESTION(editing.routineName, row.day) : null };")); // ROW-02 (2026-11-30) (PART 2): and, on its first day, the whole plan's question (`whole`) — absent until then · TIDY-01 (2026-11-30): its first day the first it still has, its removed days skipped — `planFirstDayOf(editing) === row.day` until then
  assert.ok(!rules.includes("| { readonly kind: 'refused'; readonly words: string };") && !rules.includes("return { kind: 'refused', words: REPEATING_ROW_WORDS(editing.routineName) };"), 'the ✕’s refusal of its PART 1 is gone');
});

// ── PART 2 — A PLAN CAN SKIP A DAY ───────────────────────────────────────────

const HELPERS = 'src/lib/operations/rruleHelpers.ts';
const LA = 'America/Los_Angeles'; // PST, UTC−8, before its clocks change on 2027-03-14
const BKK = 'Asia/Bangkok'; // UTC+7 the year round
const iso = (ds: readonly Date[]): string[] => ds.map((d) => d.toISOString());
const daysIn = (ds: readonly Date[], zone: string): string[] => ds.map((d) => instantToZoned(d, zone).date);
const GYM_RULE = 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0';

// ── R5 · expandBetween DROPS A REMOVED DAY AND KEEPS THE NEXT (ruling 2.2) ───

test('R5 expandBetween drops every occurrence on a removed day — the day read in the plan’s own zone, the day the sheet prints in DATE — and keeps the next; in two zones, and across a midnight both ways', () => {
  const { windowFrom, windowTo } = dayWindow('2027-03-04', '2027-03-07');
  // Nairobi, daily at 07:00 (04:00Z): the removed day alone goes.
  assert.deepEqual(daysIn(expandBetween(GYM_RULE, NBO, windowFrom, windowTo, []), NBO), ['2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07']);
  assert.deepEqual(daysIn(expandBetween(GYM_RULE, NBO, windowFrom, windowTo, ['2027-03-05']), NBO), ['2027-03-04', '2027-03-06', '2027-03-07']);
  // The day as the database holds it (@db.Date — UTC midnight) and as a row that crossed as JSON: the same day.
  assert.deepEqual(expandBetween(GYM_RULE, NBO, windowFrom, windowTo, [new Date('2027-03-05T00:00:00.000Z')]), expandBetween(GYM_RULE, NBO, windowFrom, windowTo, ['2027-03-05T00:00:00.000Z']));
  // Across a midnight, west: 23:30 in Los Angeles on Mar 4 is 07:30Z on Mar 5 — removing the LOCAL Mar 4 drops it; Mar 5's own stays.
  const late = 'FREQ=DAILY;BYHOUR=23;BYMINUTE=30';
  const lateAll = expandBetween(late, LA, windowFrom, windowTo, []);
  assert.equal(lateAll[0].toISOString(), '2027-03-05T07:30:00.000Z');
  assert.deepEqual(daysIn(expandBetween(late, LA, windowFrom, windowTo, ['2027-03-04']), LA), ['2027-03-05', '2027-03-06', '2027-03-07']);
  // Across a midnight, east: 06:00 in Bangkok on Mar 5 is 23:00Z on Mar 4 — removing the LOCAL Mar 5 drops it, whatever its UTC day.
  const early = expandBetween('FREQ=DAILY;BYHOUR=6;BYMINUTE=0', BKK, windowFrom, windowTo, ['2027-03-05']);
  assert.ok(!iso(early).includes('2027-03-04T23:00:00.000Z'), 'the Mar 5 06:00 Bangkok occurrence — 23:00Z on Mar 4 — is gone');
  assert.deepEqual(daysIn(early, BKK), ['2027-03-04', '2027-03-06', '2027-03-07']);
  // The day the sheet prints: the budget dates its lines by the same reading — Morning Gym's removed Friday has no line and no row; Thursday stands.
  const skipping = ROUTINES.map((r) => (r.id === 'gym' ? { ...r, removedDays: [FRI] } : r));
  const skipped = ledgerOf(input({ lines: buildRoutineBudgetLines(skipping, THU, FRI).lines, open: buildRoutineOpenLines(skipping, THU, FRI).open }));
  assert.equal(ledger.sheet.some((r) => r.description === 'Morning Gym' && r.day === FRI), true, 'its Friday row stood before the day was removed');
  assert.equal(skipped.sheet.some((r) => r.description === 'Morning Gym' && r.day === FRI), false, 'no row on the removed day');
  assert.equal(skipped.sheet.some((r) => r.description === 'Morning Gym' && r.day === THU), true, 'the day before stands');
  // The day card and a posting's link read the same days: none on the removed day.
  const plan = { timezone: NBO, schedule_rrule: GYM_RULE, start_date: null, end_date: null, removed_days: [new Date('2027-03-05T00:00:00.000Z')] };
  assert.equal(routineDay(plan, '2027-03-05', NOW).kind, 'none');
  assert.equal(routineDay(plan, '2027-03-06', NOW).kind, 'occurrence');
  const linked = occurrenceCheck({ ...plan, name: 'Morning Gym' }, new Date('2027-03-05T04:00:00.000Z'));
  assert.ok(!linked.ok && / is not an occurrence of "Morning Gym"$/.test(linked.message), 'a posting is never linked to a removed day');
  assert.equal(occurrenceCheck({ ...plan, name: 'Morning Gym' }, new Date('2027-03-06T04:00:00.000Z')).ok, true);
  // A value that is no day is thrown by name, never skipped; none removed leaves every occurrence.
  assert.throws(() => removedDayOf('someday'), /^ValidationError: removed_days holds "someday" — not a day$/);
  assert.deepEqual(withoutRemoved(lateAll, LA, []), lateAll);
});

// ── R6 · expandForward PASSES OVER A REMOVED DAY (ruling 2.2) ────────────────

test('R6 expandForward passes over a removed day and counts only the days the plan happens — the next after a removed day is still found, never none; the end still cuts it', () => {
  // `after` past the rule's floating 07:00 — expandForward compares floating times (routine02a T1's note).
  const after = new Date('2027-03-04T08:00:00.000Z');
  assert.deepEqual(iso(expandForward(GYM_RULE, NBO, after, 1, [])), ['2027-03-05T04:00:00.000Z']);
  assert.deepEqual(iso(expandForward(GYM_RULE, NBO, after, 1, ['2027-03-05'])), ['2027-03-06T04:00:00.000Z'], 'the next after the removed day');
  assert.deepEqual(daysIn(expandForward(GYM_RULE, NBO, after, 3, ['2027-03-05', '2027-03-07']), NBO), ['2027-03-06', '2027-03-08', '2027-03-09'], 'three days it happens');
  assert.deepEqual(daysIn(expandForward(GYM_RULE, NBO, after, 3, ['2027-03-05'], undefined, '2027-03-07'), NBO), ['2027-03-06', '2027-03-07'], 'the end cuts the count');
  assert.deepEqual(expandForward(GYM_RULE, NBO, after, 0, ['2027-03-05']), [], 'none asked, none given');
  // In Bangkok, across a midnight: 06:00 on Mar 6 is 23:00Z on Mar 5 — removing the local Mar 6 passes it over.
  assert.deepEqual(daysIn(expandForward('FREQ=DAILY;BYHOUR=6;BYMINUTE=0', BKK, new Date('2027-03-05T07:00:00.000Z'), 2, ['2027-03-06']), BKK), ['2027-03-07', '2027-03-08']);
});

// ── R7 · REQUIRED — A CALLER THAT LEAVES THEM OUT DOES NOT COMPILE (ruling 2.2) ──

test('R7 the removed days are a REQUIRED argument of both expansions — ahead of the optional anchor and end, never optional, never defaulted: a caller that leaves them out does not compile (the signatures read as text)', () => {
  const h = code(HELPERS);
  assert.match(h, /export function expandForward\(\s*rruleString: string,\s*timezone: string,\s*after: Date,\s*count: number,\s*removedDays: readonly \(Date \| string\)\[\],\s*anchor\?: Date,\s*endDate\?: Date \| string \| null\s*\): Date\[\] \{/);
  assert.match(h, /export function expandBetween\(\s*rruleString: string,\s*timezone: string,\s*from: Date,\s*to: Date,\s*removedDays: readonly \(Date \| string\)\[\],\s*anchor\?: Date,\s*endDate\?: Date \| string \| null\s*\): Date\[\] \{/);
  assert.doesNotMatch(h, /removedDays\?|removedDays: [^,)\n]*=/, 'never optional, never an empty default');
  // Each drops by the plan's local day, as throughEnd reads one; expandForward passes a removed day over before it counts.
  assert.match(h, /return throughEnd\(withoutRemoved\(raw\.map\(\(d\) => shiftFloatingToZone\(d, timezone\)\), timezone, removedDays\), timezone, endDate\);/);
  assert.match(h, /if \(kept\.length >= count\) return false;\s*const at = shiftFloatingToZone\(d, timezone\);\s*if \(!removed\.has\(instantToZoned\(at, timezone\)\.date\)\) kept\.push\(at\);\s*return kept\.length < count;/);
  assert.match(h, /return occurrences\.filter\(\(d\) => !removed\.has\(instantToZoned\(d, timezone\)\.date\)\);/);
});

// ── R8 · EVERY CALLER PASSES ITS PLAN'S OWN DAYS (ruling 2.3) ────────────────

test('R8 every caller passes its plan’s own removed days and every read that feeds one selects them — a new plan none; MOVE-01’s copy carries the old plan’s from its first day there; the column and its migration are Prisma’s own', () => {
  const calls: readonly (readonly [string, string])[] = [
    ['src/app/api/hub/operations-routines/route.ts', 'expandBetween(r.schedule_rrule, r.timezone, from, windowEnd, r.removed_days, scheduleAnchor(r.start_date))'],
    ['src/app/api/operations/routines/route.ts', 'expandForward(schedule_rrule, timezone, new Date(), 1, [], scheduleAnchor(startResult.value), endDate)'],
    ['src/app/api/operations/routines/[id]/route.ts', 'expandForward(nextRrule, nextTz, new Date(), 1, existing.removed_days, scheduleAnchor(effectiveStart), effectiveEnd)'],
    ['src/app/api/operations/routines/[id]/upcoming/route.ts', 'expandForward(routine.schedule_rrule, routine.timezone, new Date(), count, routine.removed_days, scheduleAnchor(routine.start_date))'],
    ['src/lib/budget/days.ts', 'expandBetween(routine.scheduleRrule, routine.timezone, windowFrom, windowTo, routine.removedDays, scheduleAnchor(routine.startDate))'],
    ['src/lib/operations/routineDay.ts', 'expandBetween(r.schedule_rrule, r.timezone, windowFrom, windowTo, r.removed_days, scheduleAnchor(r.start_date))'],
    ['src/lib/operations/routineCompletion.ts', 'expandForward(routine.schedule_rrule, routine.timezone, after, 1, routine.removed_days, scheduleAnchor(routine.start_date), routine.end_date)'],
    ['src/lib/operations/linkOccurrence.ts', 'expandBetween(routine.schedule_rrule, routine.timezone, windowFrom, windowTo, routine.removed_days, scheduleAnchor(routine.start_date), routine.end_date)'],
    ['src/lib/operations/routineMove.ts', 'expandForward(rrule, zone, probe, 8, removedDays, scheduleAnchor(date), endDate)'],
    ['src/inngest/functions/routine-evaluator.ts', 'expandBetween(r.schedule_rrule, r.timezone, windowStart, now, r.removed_days, scheduleAnchor(r.start_date), r.end_date)'],
    ['src/inngest/functions/routine-evaluator.ts', 'expandForward(r.schedule_rrule, r.timezone, now, 1, r.removed_days, scheduleAnchor(r.start_date), r.end_date)'],
  ];
  for (const [file, call] of calls) assert.ok(code(file).includes(call), `${file}: ${call}`);
  // The reads that feed them select the column — the evaluator, the completion writer, the link test, the budget's loader and its mapper,
  // the stops routes' three reads, the rekey on both sides of the PATCH, MOVE-01's first day.
  assert.match(code('src/inngest/functions/routine-evaluator.ts'), /end_date: true,\s*removed_days: true,/);
  assert.ok(code('src/lib/operations/routineCompletion.ts').includes('start_date: true, end_date: true, removed_days: true, consecutive_completion_streak: true }'));
  assert.ok(code('src/lib/operations/linkOccurrence.ts').includes('export const OCCURRENCE_ROUTINE_SELECT = { name: true, timezone: true, schedule_rrule: true, start_date: true, end_date: true, removed_days: true } as const;'));
  assert.ok(code('src/lib/operations/routineBudgetInputs.ts').includes('start_date: true, removed_days: true,'));
  assert.ok(code('src/lib/operations/routineBudgetInputs.ts').includes('start_date: r.start_date, removed_days: r.removed_days,'));
  assert.ok(code('src/lib/budget/reportInputs.ts').includes('removedDays: row.removed_days.map(utcDay)'));
  assert.equal((code('src/app/api/operations/stops/route.ts').match(/start_date: true, end_date: true, removed_days: true, is_active: true, role: true/g) ?? []).length, 2, 'the stops POST’s two routine reads');
  assert.ok(code('src/app/api/operations/stops/route.ts').includes('end_date: Date | null; removed_days: Date[]; is_active: boolean;'), 'and the type they are read into');
  assert.ok(code('src/app/api/operations/stops/[id]/route.ts').includes('select: { id: true, timezone: true, schedule_rrule: true, start_date: true, end_date: true, removed_days: true, is_active: true } })'), 'the stops PATCH’s routine read');
  assert.equal((code('src/app/api/operations/routines/[id]/route.ts').match(/removed_days: existing\.removed_days \};/g) ?? []).length, 2, 'the rekey reads the plan’s days on both sides');
  assert.ok(code('src/lib/operations/routineMove.ts').includes('const firstDay = firstDayOf(rrule, zone, date, endDate, r.removed_days);'));
  // MOVE-01: the copy's first day passes over a removed date, and it carries the old routine's removed days from its first day there — the date.
  const gym: MoveRoutine = { id: 'gym', name: 'Morning Gym', schedule_rrule: `${GYM_RULE};BYSECOND=0`, timezone: BKK, start_date: null, end_date: null, removed_days: [new Date('2027-03-12T00:00:00.000Z'), new Date('2027-03-05T00:00:00.000Z'), '2027-03-10'], start_time: '1970-01-01T07:00:00.000Z', end_time: '1970-01-01T08:00:00.000Z', is_active: true, role: 'execute' };
  const moved = planMove({ date: '2027-03-10', timezone: 'Asia/Makassar', now: new Date('2027-03-08T00:00:00.000Z'), stay: null, routines: [gym], entries: [{ id: 'gym', carry: true, start_time: '07:00', end_time: '08:00' }], stays: [] });
  if (!moved.ok) return assert.fail(moved.message);
  assert.deepEqual(moved.copies.map((c) => [c.start_date, c.first_day, c.removed_days]), [['2027-03-10', '2027-03-11', ['2027-03-10', '2027-03-12']]]);
  assert.ok(code('src/app/api/operations/routines/move/route.ts').includes('removed_days: c.removed_days.map(asDate),'), 'the copy is written with them');
  // The column, and its migration: Prisma's own SQL — a list column with its empty default, no NOT NULL; nothing else.
  assert.match(code('prisma/schema.prisma'), /end_date\s+DateTime\? @db\.Date\s+removed_days\s+DateTime\[\] @default\(\[\]\) @db\.Date\s+covers_from\s+DateTime\? @db\.Date\s+covers_to\s+DateTime\? @db\.Date\s+start_time/); // SHEET-03 (2026-11-29): a booking's two days follow the removed days — `removed_days … start_time` until then
  assert.equal(code('prisma/migrations/20261129100000_row_01_removed_days/migration.sql').trim(), 'ALTER TABLE "operations_routines" ADD COLUMN     "removed_days" DATE[] DEFAULT ARRAY[]::DATE[];');
});

// ── PART 3 — REMOVE THIS DAY, OR THIS DAY AND EVERY DAY AFTER ────────────────

const REMOVES = 'src/lib/operations/removeDays.ts';
const ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const LAW = 'scripts/assert-tool-registry.ts';
/** A day as Prisma reads a @db.Date — UTC midnight. */
const day0 = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
/** Morning Gym, daily at 07:00 in Nairobi (04:00Z), from Monday 2027-03-01 — no end, no day removed. */
const GYM: RemovalRoutine = { name: 'Morning Gym', timezone: NBO, schedule_rrule: GYM_RULE, start_date: day0('2027-03-01'), end_date: null, removed_days: [] };
/** Pool Swim, daily at 06:00 in Bangkok — 23:00Z the day before. */
const SWIM: RemovalRoutine = { ...GYM, name: 'Pool Swim', timezone: BKK, schedule_rrule: 'FREQ=DAILY;BYHOUR=6;BYMINUTE=0' };
const removedOk = (r: ReturnType<typeof removeDays>) => (r.ok ? r : assert.fail(`refused: ${r.words}`));

// ── R9 · THE PLAN OF A REMOVAL — ITS INSTANTS AND THE PLAN'S CHANGE (ruling 3.1) ──

test('R9 removeDays.ts — this day: its every occurrence on that local day in the plan’s own zone, the day joining the plan’s removed days; this day and every day after: every occurrence through the plan’s end — on a plan with no end, through the last day a row of it is held on — and the plan ending the day before', () => {
  // THIS DAY: its one occurrence; the day among the removed days — a set, in order, whatever form a day stood in.
  assert.deepEqual(removeDays(GYM, { day: FRI, after: false }, []), { ok: true, instants: [new Date('2027-03-05T04:00:00.000Z')], change: { removedDays: [FRI] } });
  const skipping = removedOk(removeDays({ ...GYM, removed_days: [day0('2027-03-09'), '2027-03-02'] }, { day: FRI, after: false }, []));
  assert.deepEqual(skipping.change, { removedDays: ['2027-03-02', FRI, '2027-03-09'] });
  // A plan that happens twice a day: both go.
  const twice = removedOk(removeDays({ ...GYM, schedule_rrule: 'FREQ=DAILY;BYHOUR=7,19;BYMINUTE=0' }, { day: FRI, after: false }, []));
  assert.deepEqual(iso(twice.instants), ['2027-03-05T04:00:00.000Z', '2027-03-05T16:00:00.000Z']);
  // The day is the plan's own — the day the sheet prints: 06:00 in Bangkok on Mar 5 is 23:00Z on Mar 4; removing the local Mar 5 takes it.
  assert.deepEqual(iso(removedOk(removeDays(SWIM, { day: FRI, after: false }, [])).instants), ['2027-03-04T23:00:00.000Z']);
  // THIS DAY AND EVERY DAY AFTER, on a plan with an end: every occurrence from the day through its end; the plan ends the day before.
  const ending: RemovalRoutine = { ...GYM, end_date: day0('2027-03-08') };
  const through = removedOk(removeDays(ending, { day: FRI, after: true }, []));
  assert.deepEqual([daysIn(through.instants, NBO), through.change], [[FRI, '2027-03-06', '2027-03-07', '2027-03-08'], { endDate: THU }]);
  // …a removed day among them is no occurrence, so nothing is removed there.
  assert.deepEqual(daysIn(removedOk(removeDays({ ...ending, removed_days: ['2027-03-07'] }, { day: FRI, after: true }, [])).instants, NBO), [FRI, '2027-03-06', '2027-03-08']);
  // …on a plan with no end: through the last day a row of it is held on, read in the plan's zone; none held after the day, the day alone.
  const held = [new Date('2027-03-02T04:00:00.000Z'), new Date('2027-03-07T04:00:00.000Z'), new Date('2027-03-03T04:00:00.000Z')];
  const endless = removedOk(removeDays(GYM, { day: FRI, after: true }, held));
  assert.deepEqual([daysIn(endless.instants, NBO), endless.change], [[FRI, '2027-03-06', '2027-03-07'], { endDate: THU }]);
  assert.deepEqual(daysIn(removedOk(removeDays(GYM, { day: FRI, after: true }, [new Date('2027-03-02T04:00:00.000Z')])).instants, NBO), [FRI]);
  assert.deepEqual(daysIn(removedOk(removeDays(GYM, { day: FRI, after: true }, [])).instants, NBO), [FRI]);
  // …23:00Z on Mar 6 is Mar 7 in Bangkok: through Mar 7.
  assert.deepEqual(daysIn(removedOk(removeDays(SWIM, { day: FRI, after: true }, [new Date('2027-03-06T23:00:00.000Z')])).instants, BKK), [FRI, '2027-03-06', '2027-03-07']);
  // Every day after from the plan's second day keeps its first; with no start — a plan from before any day — it ends the day before.
  assert.deepEqual(removedOk(removeDays(GYM, { day: '2027-03-02', after: true }, [])).change, { endDate: '2027-03-01' });
  assert.deepEqual(removedOk(removeDays({ ...GYM, start_date: null }, { day: FRI, after: true }, [])).change, { endDate: THU });
  // THIS DAY alone on the plan's first day is one day: it joins the removed days, and the plan goes on.
  assert.deepEqual(removedOk(removeDays(GYM, { day: '2027-03-01', after: false }, [])).change, { removedDays: ['2027-03-01'] });
});

// ── R10 · REFUSED BY NAME; THE BODY READ EXACTLY; PURE (ruling 3.1) ──────────

test('R10 removeDays.ts refuses by name — a one-off (its own ✕ deletes it); a day the plan does not happen on (no occurrence that weekday, a day already removed, past its end, before its start); this day and every day after on the plan’s first day (the whole plan — deleted on Expenses); its body read exactly; its words typed whole; pure', () => {
  // A one-off, either answer.
  const once: RemovalRoutine = { ...GYM, name: 'Lunch · 2027-03-05 12:00', schedule_rrule: 'FREQ=DAILY;COUNT=1;BYHOUR=12;BYMINUTE=0', start_date: day0(FRI), end_date: day0(FRI) };
  for (const after of [false, true]) assert.deepEqual(removeDays(once, { day: FRI, after }, []), { ok: false, words: 'a one-off is deleted with its own ✕' });
  // A day the plan does not happen on: none that weekday; already removed; past its end; before its start.
  const mondays: RemovalRoutine = { ...GYM, schedule_rrule: 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=7;BYMINUTE=0' };
  const notOn = { ok: false, words: 'the plan "Morning Gym" does not happen on 2027-03-05' };
  assert.deepEqual(removeDays(mondays, { day: FRI, after: false }, []), notOn);
  assert.deepEqual(removeDays({ ...GYM, removed_days: [day0(FRI)] }, { day: FRI, after: true }, []), notOn);
  assert.deepEqual(removeDays({ ...GYM, end_date: day0(THU) }, { day: FRI, after: false }, []), notOn);
  assert.deepEqual(removeDays({ ...GYM, start_date: day0('2027-03-06') }, { day: FRI, after: true }, []), notOn);
  // This day and every day after on the plan's first day — its start, the first day it happens from its start, or the next after a removed first: the whole plan.
  const whole = { ok: false, words: '"Morning Gym" starts on this day — this day and every day after is the whole plan; it is deleted on Expenses' };
  assert.deepEqual(removeDays(GYM, { day: '2027-03-01', after: true }, []), whole);
  assert.deepEqual(removeDays({ ...mondays, start_date: day0('2027-03-03') }, { day: '2027-03-08', after: true }, []), whole, 'from a Wednesday, it first happens on Monday the 8th');
  assert.deepEqual(removeDays({ ...GYM, removed_days: ['2027-03-01'] }, { day: '2027-03-02', after: true }, []), whole, 'its first day removed — the next is its first');
  // The body: exactly { day, after } — a real day and a boolean; anything else refused by name.
  assert.deepEqual(readRemoval({ day: FRI, after: true }), { ok: true, ask: { day: FRI, after: true } });
  const bad = { ok: false, words: 'remove names its day (YYYY-MM-DD) and after (true or false), and nothing else' };
  for (const raw of [undefined, null, [FRI, true], FRI, {}, { day: FRI }, { after: false }, { day: FRI, after: 'true' }, { day: '2027-02-30', after: false }, { day: '2027-3-5', after: false }, { day: FRI, after: false, every: true }]) {
    assert.deepEqual(readRemoval(raw), bad, JSON.stringify(raw));
  }
  // The words, typed whole.
  assert.equal(REMOVE_ALONE_WORDS, 'a day is removed alone — save the other change first');
  assert.equal(ONE_OFF_REMOVE_WORDS, 'a one-off is deleted with its own ✕');
  assert.equal(notPlannedDayWords('Morning Gym', FRI), notOn.words);
  assert.equal(WHOLE_PLAN_WORDS('Morning Gym'), whole.words);
  assert.deepEqual([DAY_LINKED_WORDS(1), DAY_LINKED_WORDS(3)], ['a posting in Books is linked to this day — unlink it there first', 'a posting in Books is linked to 3 of these days — unlink it there first']);
  // A linked posting's days, counted in the plan's zone: two on one local day are one day; 23:00Z on Mar 4 is Mar 5 in Bangkok.
  assert.equal(linkedDaysOf([new Date('2027-03-05T04:00:00.000Z'), new Date('2027-03-05T16:00:00.000Z'), new Date('2027-03-06T04:00:00.000Z')], NBO), 2);
  assert.equal(linkedDaysOf([new Date('2027-03-04T23:00:00.000Z'), new Date('2027-03-05T10:00:00.000Z')], BKK), 1);
  const refusal = new RemoveRefused(409, DAY_LINKED_WORDS(1));
  assert.deepEqual([refusal instanceof Error, refusal.name, refusal.status, refusal.words, refusal.message], [true, 'RemoveRefused', 409, DAY_LINKED_WORDS(1), DAY_LINKED_WORDS(1)]);
  // Pure — no database, no request, no clock — and its days read through the day card's one reader, never a second expansion.
  const r = code(REMOVES);
  assert.doesNotMatch(r, /prisma|next\/server|Date\.now|new Date\(|expandBetween|expandForward/);
  assert.equal((r.match(/routineOccurrencesOn\(/g) ?? []).length, 3, 'the day, the days before it (its first-day test), and through the end');
});

// ── R11 · THE DAYS READ AS THE DAY CARD READS THEM; THE COMPLETIONS' ONE WRITER (rulings 3.1, 3.2) ──

test('R11 routineDay.ts routineOccurrencesOn reads a plan’s days as the day card does — its start anchoring, its removed days and end honoured, each occurrence on its own local day; routineCompletion.ts removeCompletions reads the completions at the removed instants and deletes those same rows, in the caller’s transaction, answering them for the audit', async () => {
  const plan = { timezone: NBO, schedule_rrule: GYM_RULE, start_date: day0('2027-03-03'), end_date: day0('2027-03-07'), removed_days: ['2027-03-05'] };
  assert.deepEqual(daysIn(routineOccurrencesOn(plan, '2027-03-01', '2027-03-09'), NBO), ['2027-03-03', '2027-03-04', '2027-03-06', '2027-03-07']);
  // The day card agrees, day by day — before its start, its first day, a removed day, its last day, past its end.
  for (const day of ['2027-03-02', '2027-03-03', '2027-03-05', '2027-03-07', '2027-03-08']) {
    const card = routineDay(plan, day, NOW);
    assert.deepEqual(routineOccurrencesOn(plan, day, day), card.kind === 'occurrence' ? [card.expectedAt] : [], day);
  }
  // Across a midnight: the Bangkok plan's Mar 5 is 23:00Z on Mar 4.
  assert.deepEqual(iso(routineOccurrencesOn(SWIM, FRI, FRI)), ['2027-03-04T23:00:00.000Z']);
  // The completions: ONE where — the routine's, the caller's, at the removed instants alone — read, then deleted; the rows as they stood answered.
  const calls: { readonly op: string; readonly where: unknown }[] = [];
  const rows = [{ id: 'c-gym-fri', routine_id: 'gym', user_id: 'u-1', expected_at: new Date('2027-03-05T04:00:00.000Z') }];
  const tx = {
    operations_routine_completions: {
      findMany: async (args: { where: unknown }) => { calls.push({ op: 'findMany', where: args.where }); return rows; },
      deleteMany: async (args: { where: unknown }) => { calls.push({ op: 'deleteMany', where: args.where }); return { count: rows.length }; },
    },
  } as unknown as Parameters<typeof removeCompletions>[0];
  const at = [new Date('2027-03-05T04:00:00.000Z'), new Date('2027-03-06T04:00:00.000Z')];
  const answered = await removeCompletions(tx, { userId: 'u-1', routineId: 'gym', at });
  const where = { routine_id: 'gym', user_id: 'u-1', expected_at: { in: at } };
  assert.deepEqual(calls, [{ op: 'findMany', where }, { op: 'deleteMany', where }]);
  assert.equal(answered, rows, 'the rows as they stood, for the audit');
  // The route reaches the completions through their one writer alone (TASKS-ONE-02).
  assert.doesNotMatch(code(ROUTE), /operations_routine_completions\.(delete|deleteMany|update|updateMany|create)\(/);
});

// ── R12 · THE ROUTINES PATCH'S REMOVE, READ AS TEXT (rulings 3.2, 3.3) ───────

test('R12 the routines PATCH’s remove, read as text — the gates first, in their order; the body the remove alone, read exactly; ONE transaction, the routine locked first; every read and check before the first write; the deletes at the removed instants alone, the routine’s and its lines’, never an every-day vendor row; removed_days or end_date written with next_due_at; refusals by name, nothing else swallowed; audited after the commit with every deleted row’s before state; the vendor law’s fourth exception', () => {
  const route = code(ROUTE);
  const patch = route.slice(route.indexOf('export async function PATCH('), route.indexOf('export async function DELETE('));
  const block = patch.slice(patch.indexOf("if ('remove' in body) {"), patch.indexOf("if ('split' in body) {")); // ROW-02 (2026-11-30) (PART 1): the remove alone — the split stands after it, before the book move ('entity_id' until then)
  const tx = block.slice(block.indexOf('const remove = () => prisma.$transaction(async (tx) => {'), block.indexOf('let removed: Awaited<ReturnType<typeof remove>>;'));
  assert.ok(patch.length > 0 && block.startsWith("if ('remove' in body) {") && tx.startsWith('const remove = '), 'the PATCH, its remove and its transaction found');
  // The gates in their order, before the remove: the verified cookie, the user, the routine by id AND user_id — else the defensive 404.
  const gates = [
    'const userEmail = await getVerifiedEmail();', "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });", 'const user = await prisma.users.findFirst({',
    'const existing = await loadAuthorizedRoutine(id, user.id);', "if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });", "if ('remove' in body) {", "if ('entity_id' in body) {",
  ].map((t) => patch.indexOf(t));
  assert.ok(gates.every((at, i) => at >= 0 && (i === 0 || at > gates[i - 1])), `the gates, then the remove, then the PATCH's other changes: ${gates.join(' < ')}`);
  // The body: the remove alone, read exactly — each refused by name, before the transaction.
  assert.ok(block.includes("if (Object.keys(body).length !== 1) return NextResponse.json({ error: 'Validation', field: 'remove', message: REMOVE_ALONE_WORDS }, { status: 400 });"));
  assert.match(block, /const read = readRemoval\(\(body as \{ remove\?: unknown \}\)\.remove\);\s*if \(!read\.ok\) return NextResponse\.json\(\{ error: 'Validation', field: 'remove', message: read\.words \}, \{ status: 400 \}\);/);
  assert.ok(block.indexOf('Object.keys(body).length !== 1') < block.indexOf('$transaction(') && block.indexOf('readRemoval(') < block.indexOf('$transaction('), 'refused before the transaction opens');
  // ONE transaction; the routine locked before anything is read in it; the plan read again under the lock, the caller's by id AND user_id.
  assert.equal((block.match(/\$transaction\(/g) ?? []).length, 1);
  assert.match(tx, /^const remove = \(\) => prisma\.\$transaction\(async \(tx\) => \{\s*await lockRoutine\(tx, id, user\.id\);\s*const plan = await tx\.operations_routines\.findFirst\(\{ where: \{ id, user_id: user\.id \}, select: \{ name: true, schedule_rrule: true, timezone: true, start_date: true, end_date: true, removed_days: true \} \}\);\s*if \(!plan\) throw new Error\(/);
  assert.doesNotMatch(tx.slice(tx.indexOf('async (tx) =>')), /\bprisma\./, 'inside the transaction, nothing past it');
  // Every read and delete in it names the caller; the routine's one update is by the id proved the caller's, held and read again above.
  const calls = [...tx.matchAll(/tx\.(\w+)\.(\w+)\(\{ where: \{ ([^\n]*)/g)].map((m) => [`${m[1]}.${m[2]}`, m[3].includes('user_id: user.id')]);
  assert.deepEqual(calls, [
    ['operations_routines.findFirst', true], ['operations_routine_steps.findMany', true],
    ['operations_stop_records.findMany', true], ['planned_item_vendors.findMany', true], ['operations_routine_completions.findMany', true], ['planned_item_links.findMany', true],
    ['planned_item_links.findMany', true], ['operations_hosted_events.findMany', true], ['operations_stop_records.findMany', true], ['planned_item_vendors.findMany', true], // HOST-02 (2026-12-18): the plan's hosted events at the removed instants are read after the linked postings — the caller's — and refuse the removal (host02.test.ts H8); three reads on this row until then
    ['operations_stop_records.deleteMany', true], ['planned_item_vendors.deleteMany', true], ['operations_routines.update', false],
  ]);
  // The routine's rows and its lines' — every line it has had, archived too — as the rekey reads them.
  assert.ok(tx.includes('const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })).map((s) => s.id);'));
  assert.ok(tx.includes('const planOr = [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])];'));
  assert.ok(tx.includes("const linkOr = [{ target_kind: 'routine', target_id: id }, ...(lineIds.length > 0 ? [{ target_kind: 'routine_line', target_id: { in: lineIds } }] : [])];"));
  // Every check before the first write: the plan of the removal, its refusal, the linked posting's 409 — and the before state read.
  const AT = 'occurrence_at: { in: [...removal.instants] }';
  const firstWrite = tx.indexOf('.deleteMany(');
  assert.ok(firstWrite > 0 && firstWrite < tx.indexOf('removeCompletions(') && tx.indexOf('removeCompletions(') < tx.indexOf('.update('), 'the records, the vendor rows, the completions, then the plan');
  for (const check of [
    'const removal = removeDays(plan, ask, held);', 'if (!removal.ok) throw new RemoveRefused(400, removal.words);',
    'const linked = await tx.planned_item_links.findMany({ where: { user_id: user.id, OR: linkOr, target_instant: { in: [...removal.instants] } }, select: { target_instant: true } });',
    'if (linked.length > 0) throw new RemoveRefused(409, DAY_LINKED_WORDS(linkedDaysOf(linked.map((l) => l.target_instant as Date), plan.timezone)));',
    `const records = await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: planOr, ${AT} } });`,
    `const vendorRows = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: planOr, ${AT} } });`,
  ]) assert.ok(tx.indexOf(check) >= 0 && tx.indexOf(check) < firstWrite, check);
  // The deletes at the removed instants alone — with the very where the before state was read by; the completions through their one writer.
  assert.ok(tx.includes(`await tx.operations_stop_records.deleteMany({ where: { user_id: user.id, OR: planOr, ${AT} } });`));
  assert.ok(tx.includes(`await tx.planned_item_vendors.deleteMany({ where: { user_id: user.id, OR: planOr, ${AT} } });`));
  assert.ok(tx.includes('const completions = await removeCompletions(tx, { userId: user.id, routineId: id, at: removal.instants });'));
  assert.equal((tx.match(/\.deleteMany\(/g) ?? []).length, 2);
  // Never an every-day vendor row: an `in` of instants matches no null — and nothing in the remove names a null occurrence to delete.
  assert.doesNotMatch(block, /occurrence_at: null|occurrence_at: \{ equals: null/);
  assert.ok(tx.includes("...(await tx.planned_item_vendors.findMany({ where: { user_id: user.id, occurrence_at: { not: null }, OR: planOr }, select: { occurrence_at: true } })).map((v) => v.occurrence_at as Date),"), 'the held rows: own-day rows alone');
  // The plan: the day among its removed days, or its end the day before — next_due_at read again with them.
  assert.ok(tx.includes("const removedDays = 'removedDays' in removal.change ? removal.change.removedDays : plan.removed_days;"));
  assert.ok(tx.includes("const endDate = 'endDate' in removal.change ? removal.change.endDate : plan.end_date;"));
  assert.ok(tx.includes('const next = expandForward(plan.schedule_rrule, plan.timezone, now, 1, removedDays, scheduleAnchor(plan.start_date), endDate)[0] ?? null;'));
  assert.ok(tx.includes("const change = 'removedDays' in removal.change ? { removed_days: removal.change.removedDays.map(asDate) } : { end_date: asDate(removal.change.endDate) };"));
  assert.ok(tx.includes('const routine = await tx.operations_routines.update({ where: { id }, data: { ...change, next_due_at: next } });'));
  assert.match(tx, /return \{ routine, records, vendorRows, completions \};\s*\}, \{ timeout: 60000 \}\);\s*$/);
  // A refusal by name — 409 for a linked posting, 400 else — and anything else thrown on, never swallowed.
  assert.match(block, /try \{\s*removed = await remove\(\);\s*\} catch \(error\) \{\s*if \(error instanceof RemoveRefused\) return NextResponse\.json\(\{ error: error\.status === 409 \? 'Conflict' : 'Validation', field: 'remove', message: error\.words \}, \{ status: error\.status \}\);\s*throw error;\s*\}/);
  // Audited after the commit, as the PATCH audits — the routine before and after, and every deleted row's before state; the answer counts them.
  const audit = block.slice(block.indexOf('await writeAuditLog({'));
  assert.ok(block.indexOf('removed = await remove();') < block.indexOf('await writeAuditLog({'), 'audited after the commit');
  assert.ok(audit.includes("action: { type: 'operations_routine_updated', description: `Removed ${ask.day}${ask.after ? ' and every day after' : ''} from routine \"${existing.name}\"` },"));
  assert.ok(audit.includes('payload: { before: existing, after: removed.routine, metadata: { removed: { day: ask.day, after: ask.after }, records: removed.records, vendor_rows: removed.vendorRows, completions: removed.completions } },'));
  assert.ok(audit.includes('return NextResponse.json({ routine: removed.routine, removed: { day: ask.day, after: ask.after, records: removed.records.length, vendor_rows: removed.vendorRows.length, completions: removed.completions.length } });'));
  // THE VENDOR LAW'S FOURTH EXCEPTION: this delete, once, in its pinned shape, inside the remove's transaction — the prose says FOUR; the success line names it.
  const law = code(LAW);
  const shape = /\.planned_item_vendors\.deleteMany\(\{ where: \{ user_id: user\.id, OR: planOr, occurrence_at: \{ in: \[\.\.\.removal\.instants\] \} \} \}\)/;
  assert.ok(law.includes(`const PV_REMOVE_DELETE = ${shape.toString()};`));
  assert.equal((route.match(new RegExp(shape.source, 'g')) ?? []).length, 1);
  assert.ok(law.includes("removes > 1 || (removes === 1 && !inRemove) || carries > 1 || gives > 1 || (carries === 1 && !inSplit(PV_SPLIT_CARRY)) || (gives === 1 && !inSplit(PV_SPLIT_GIVE)) || pvWrites.length !== rekeys + moves + removes + carries + gives || pvWrites.some((m) => m[1] !== 'update' && m[1] !== 'deleteMany' && m[1] !== 'create')")); // ROW-02 (2026-11-30) (PART 1): and the split's carry and give, each inside its transaction — the remove's three shapes until then
  assert.ok(law.includes("a removed day's own-day rows deleted, never an every-day row, by the same route's remove alone — ROW-01)"));
  assert.match(comments(LAW), /through a relation\. SIX exceptions, each pinned to its shape:/); // ROW-02 (2026-11-30) (PART 1): the split's carry and give are the fifth and sixth — FOUR until then
  assert.match(comments(LAW), /ROW-01 \(Alex, 2026-11-29 — "if i try to delete a single line, it deletes every single line with category linked"; this exception his yes, HARD GATE 2\): a day of a repeating plan is removed alone/);
});
