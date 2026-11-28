/**
 * ROW-01 (Alex, 2026-11-29) — ONE ROW IS ONE ROW: "if i try to delete a single line, it deletes every single line with category linked".
 *
 * PART 1 — no cell and no ✕ of a row reaches its plan's other days (src/lib/operations/ledger.ts cellOpens, cellReachWords, planCellWrite,
 * rowDeleteOf; the sheet's frame, ledger/LedgerSection.tsx; its writers, ledger/cellSaves.ts). Each part's tests land in the commit that builds it.
 *
 * HERMETIC, on edit02.test.ts's model — no database, no network, the only clock the one handed in. The rules are DRIVEN directly over made-up
 * rows; the screens are anchored to their source with comments stripped (the reader law). Every plan, vendor, day and amount below is invented.
 * No pin here names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import type { StopRecordRow } from '../operations/stopRecord';
import * as sheet from '../operations/ledger';
import {
  CELL_REACH_WORDS, PLAN_CELLS, REPEATING_DATE_WORDS, REPEATING_ROW_WORDS, TYPED_COLUMNS, cellOpens, cellReachWords, deleteOneOffQuestion, deleteRecordQuestion, headWordOf, ledgerOf,
  planCellWrite, planMinutesOf, routineClocksOf, rowDeleteOf,
  type LedgerEditingPlan, type LedgerInput, type LedgerRecordInput, type LedgerSheetRow, type LedgerVendorRow, type TypedColumn,
} from '../operations/ledger';
import { deleteRow, saveCell } from '../../components/workbench/operations/ledger/cellSaves';

const SHEET_RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';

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
  entityId: 'P', entityType: 'personal', timezone: NBO, startDate: null, endDate: null, budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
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
  { id: 'pv-lunch', routine_id: null, step_id: 'lunch-line', task_id: null, occurrence_at: new Date(at(FRI, '12:00')), items: 'soup and bread', vendor: { id: 'v-harbor', vendor_name: 'Harbor Cafe', entity_id: 'P', instagram_tag: 'harbor.cafe' }, routine: null, step: { activity: 'Lunch', routine_id: 'lunch', routine: { name: 'Lunch · 2027-03-05 12:00', timezone: NBO } }, task: null },
  { id: 'pv-gym', routine_id: null, step_id: 'gym-line', task_id: null, occurrence_at: null, items: null, vendor: { id: 'v-iron', vendor_name: 'Iron Works', entity_id: 'P', instagram_tag: null }, routine: null, step: { activity: 'Morning Gym', routine_id: 'gym', routine: { name: 'Morning Gym', timezone: NBO } }, task: null },
  { id: 'pv-swim', routine_id: 'swim', step_id: null, task_id: null, occurrence_at: new Date(at(FRI, '06:00')), items: null, vendor: { id: 'v-lane', vendor_name: 'Lane Club', entity_id: 'P', instagram_tag: null }, routine: { name: 'Pool Swim', timezone: NBO }, step: null, task: null },
];
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, actual_minutes: null, ...over,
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
  from: THU, to: FRI, now: NOW, records: RECORDS, links: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], routines: WORDS, roles: ROLES,
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES),
  subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: VENDORS, stays: [],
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

test('R1 on a day of a repeating plan, START, END, LOCATION, CATEGORY, TYPE, BUDGET and ENTITY open and are refused before a save in REPEATING_ROW_WORDS — its row ahead and its recorded row, with a line or none; DATE keeps its own words; a one-off’s cells save as before', () => {
  assert.equal(REPEATING_ROW_WORDS('Morning Gym'), 'a day of the plan "Morning Gym" — one day of a repeating plan is not changed here yet; the plan is changed on Expenses');
  assert.deepEqual([...PLAN_WRITES].map((c) => headWordOf(c)), ['START', 'END', 'LOCATION', 'CATEGORY', 'TYPE', 'BUDGET', 'ENTITY']);
  const refusedIn = (name: string, columns: readonly TypedColumn[]) => Object.fromEntries(columns.map((c) => [c, REPEATING_ROW_WORDS(name)]));
  // Morning Gym ahead: its own cells, ENTITY, and ITEMS on its every-day vendor (R2); DATE in its own words.
  assert.deepEqual(refusedOf(rowOf('Morning Gym', FRI, false)), { date: REPEATING_DATE_WORDS('Morning Gym'), ...refusedIn('Morning Gym', [...PLAN_WRITES, 'description']) });
  // Morning Gym's recorded day: the same, ITEMS being its record's note.
  assert.deepEqual(refusedOf(rowOf('Morning Gym', THU, true)), { date: REPEATING_DATE_WORDS('Morning Gym'), ...refusedIn('Morning Gym', PLAN_WRITES) });
  // Pool Swim — no line of its own: its routine's fields are the plan's, refused the same; its vendor is Friday's own, so ITEMS saves that day (R2).
  assert.deepEqual(refusedOf(rowOf('Pool Swim', FRI, false)), { date: REPEATING_DATE_WORDS('Pool Swim'), ...refusedIn('Pool Swim', PLAN_WRITES) });
  // Everything else on a repeating row saves: the record's cells, VENDOR (that day only), INSTAGRAM TAG (the vendor's), the trip's three.
  for (const row of [rowOf('Morning Gym', THU, true), rowOf('Morning Gym', FRI, false)]) {
    for (const c of ['vendor', 'instagramTag', 'city', 'region', 'country', 'went', 'stars', 'loggedMinutes', 'actual', 'notes'] as const) {
      if (c === 'went' || c === 'stars' || c === 'loggedMinutes' || c === 'actual' || c === 'notes') { if (!ledger.recording[row.key].takes) continue; }
      assert.equal(cellOpens(c, row, ledger.recording[row.key], ledger.editing[row.key]).refusal, null, `${row.key} ${c}`);
    }
  }
  // A one-off: every cell saves, as before — its plan is one day.
  assert.deepEqual(refusedOf(rowOf('Lunch', FRI, false)), {});
  // The frame asks the rule as the cell opens, and Enter is refused in those words while the text stands changed — nothing is sent.
  const frame = code(SECTION).slice(code(SECTION).indexOf('function useCellFrame('));
  assert.match(frame, /const refusalOf = \(row: LedgerSheetRow, column: TypedColumn\): string \| null => cellOpens\(column, row, recording\[row\.key\], editing\[row\.key\]\)\.refusal;/);
  assert.match(frame, /const ruled = refusalOf\(row, at\.column\);\n\s*if \(ruled !== null\) \{ setCellRefusal\(ruled\); return Promise\.resolve\(false\); \}/);
  // The rule, read as text: the refusal stands after DATE, the tag and ITEMS — the plan's own cells and ENTITY, on a plan that is no one-off.
  const rules = code(SHEET_RULES);
  assert.ok(rules.includes("if (!editing.once && (column === 'book' || (PLAN_CELLS as readonly TypedColumn[]).includes(column))) return { refusal: REPEATING_ROW_WORDS(editing.routineName) };"));
});

// ── R2 · ITEMS ON THE PLAN'S EVERY-DAY VENDOR ROW (ruling 1.1) ───────────────

test('R2 ITEMS that would write a repeating plan’s every-day vendor row — a row ahead, its vendor every day’s — is refused in the same words; on a day’s own vendor row it saves that day; a held record’s ITEMS is its note; a one-off’s ITEMS is as before', async () => {
  const gymFri = rowOf('Morning Gym', FRI, false);
  const swimFri = rowOf('Pool Swim', FRI, false);
  assert.deepEqual([planOf(gymFri).vendor, planOf(swimFri).vendor], [{ id: 'v-iron', name: 'Iron Works', every: true }, { id: 'v-lane', name: 'Lane Club', every: false }]);
  const opensItems = (row: LedgerSheetRow) => cellOpens('description', row, ledger.recording[row.key], ledger.editing[row.key]).refusal;
  assert.equal(opensItems(gymFri), REPEATING_ROW_WORDS('Morning Gym'), 'the every-day row: every day of the plan');
  assert.equal(opensItems(swimFri), null, 'Friday’s own vendor row: that day only');
  assert.equal(opensItems(rowOf('Morning Gym', THU, true)), null, 'a held record: its note');
  assert.equal(opensItems(rowOf('Lunch', FRI, false)), null, 'a one-off');
  // Handed in anyway, the rule throws by name and the writer sends nothing; the day's own row is written at its instant.
  assert.equal(thrown(() => planCellWrite(gymFri, planOf(gymFri), 'description', 'a towel')), 'ledger: ITEMS on a day of the plan "Morning Gym" would write its every-day vendor row — no such cell saves');
  const save = (row: LedgerSheetRow, text: string) => saveCell(row, ledger.recording[row.key], ledger.editing[row.key], 'description', text, { kind: 'reading' }, NOW);
  let run = await standIn([], () => save(gymFri, 'a towel'));
  assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: 'ledger: ITEMS on a day of the plan "Morning Gym" would write its every-day vendor row — no such cell saves' }, 0]);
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

// ── R4 · THE ✕ ON A DAY OF A REPEATING PLAN (ruling 1.3) ─────────────────────

test('R4 the ✕ on a day of a repeating plan never deletes the plan — it answers the refusal, said on the red line with keep alone, and nothing is sent; a one-off’s ✕ and a record’s are as they were; deletePlanQuestion is gone', async () => {
  const del = (row: LedgerSheetRow) => rowDeleteOf(row, ledger.recording[row.key], ledger.editing[row.key]);
  for (const row of [rowOf('Morning Gym', FRI, false), rowOf('Morning Gym', THU, true), rowOf('Pool Swim', THU, false)]) {
    assert.deepEqual(del(row), { kind: 'refused', words: REPEATING_ROW_WORDS(planOf(row).routineName) }, row.key);
  }
  assert.deepEqual(del(rowOf('Lunch', FRI, false)), { kind: 'routine', routineId: 'lunch', question: deleteOneOffQuestion('Lunch', FRI) });
  const kiosk = rowOf('Kiosk', THU, true);
  const held = ledger.recording[kiosk.key];
  assert.ok(held.takes && held.held !== null);
  assert.deepEqual(del(kiosk), { kind: 'record', held: held.takes ? held.held : null, question: deleteRecordQuestion('Kiosk', THU) });
  assert.ok(!('deletePlanQuestion' in sheet), 'the plan’s question is gone — a whole plan is deleted on Expenses alone');
  // Handed to the writer anyway: the refusal said, nothing sent — no routines DELETE.
  const gym = del(rowOf('Morning Gym', FRI, false));
  if (gym === null) return assert.fail('no ✕');
  const run = await standIn([], () => deleteRow(gym));
  assert.deepEqual([run.result, run.sent.length], [{ ok: false, words: REPEATING_ROW_WORDS('Morning Gym') }, 0]);
  // In the source: the red line says the refusal where the question stands, and draws delete only for a ✕ that is not refused; keep always.
  const s = code(SECTION);
  assert.ok(s.includes("<span data-ledger-delete-question>{questionOf(row)}</span>{deleteOf(row)?.kind !== 'refused' && <button type=\"button\" className={`${chip} text-brand-red`} onClick={() => void deleteAsked(row)} data-ledger-delete-yes>{DELETE_WORDS}</button>}<button type=\"button\" className={chip} onClick={keepRow} data-ledger-delete-keep>{KEEP_WORDS}</button>"));
  assert.match(s, /const questionOf = \(row: LedgerSheetRow\): string \| null => \{ const target = deleteOf\(row\); return target === null \? null : target\.kind === 'refused' \? target\.words : target\.question; \};/);
  assert.match(code(SAVES), /if \(target\.kind === 'refused'\) return \{ ok: false, words: target\.words \};\n\s*if \(target\.kind === 'routine'\) return savedOf\(await deleteRoutine\(target\.routineId\)\);/);
  assert.ok(code(SHEET_RULES).includes("if (editing.plan && !editing.once) return { kind: 'refused', words: REPEATING_ROW_WORDS(editing.routineName) };"));
});
