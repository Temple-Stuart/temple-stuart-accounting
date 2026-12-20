/**
 * PLANNAME-02 (2026-12-02) — A ONE-OFF MADE A PLAN KEEPS ITS DATED NAME.
 *
 * The name FREQUENCY sends, nothing else. FREQUENCY on a one-off makes it a plan through the routines PATCH; the body's name is now PLANNAME-01's
 * name for a plan from the row's day at its clock — its TYPE, its day and its time, its day alone on a charge (ledger.ts planCellWrite's frequency
 * case, oneOffNameOf) — and for a one-off made by "+ expense" or the paste that is the name it already holds. It was the row's bare TYPE, so any
 * routine holding that TYPE (a plan made before PLANNAME-01, or one left with no day) refused it 409. The 'plan' write carries the name sent, and a
 * 409 on name is said by it (cellSaves.ts — planNameTakenWords, the sentence unchanged). The PATCH, its one-name check, the TYPE cell, the split
 * and every other routine are as they were.
 *
 * The rule is driven over a made-up sheet and the sheet's own save over a stand-in fetch — no database, no request. Made-up names and amounts
 * only ("Harbor Diner", $12 a day), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import { savePlanCell } from '../../components/workbench/operations/ledger/cellSaves';
import {
  COVERS_REPEAT_WORDS, EMPTY_EXPENSE, FREQUENCY_DAY_LONG_WORDS, FREQUENCY_SKIPS_DAY_WORDS, expenseInput, ledgerOf, oneOffBody, oneOffRoutineName, planCellWrite,
  planMinutesOf, planNameTakenWords, routineClocksOf, routineSchedulesOf,
  type ExpenseDraft, type ExpenseValues, type LedgerEditingPlan, type LedgerSheetRow, type PlanCellRead,
} from '../operations/ledger';

const PATCH_ROUTE = 'src/app/api/operations/routines/[id]/route.ts';

// ── A MADE-UP SHEET — one-offs as "+ expense" makes them: a dated name, one line, the bare TYPE on the line ──

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const FROM = '2027-03-01'; // a Monday
const TO = '2027-03-12';
const NOW = new Date('2027-02-22T09:00:00.000Z');
const window = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const ONCE_AT = (hh: string, mm: string): string => `FREQ=DAILY;COUNT=1;BYHOUR=${Number(hh)};BYMINUTE=${Number(mm)};BYSECOND=0`;
/** A one-off of one line: its routine named as "+ expense" names it, its line the bare TYPE. */
const oneOff = (id: string, type: string, day: string, clock: readonly [string, string] | null, cents: number, over: Partial<RoutinePlanInput> = {}): RoutinePlanInput => ({
  id, name: oneOffRoutineName({ name: type, day, time: clock === null ? '' : clock[0], allDay: clock === null }), scheduleRrule: clock === null ? ONCE_AT('00', '00') : ONCE_AT(clock[0].slice(0, 2), clock[0].slice(3, 5)),
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: day, endDate: day, covers: null, removedDays: [], budgetAmount: null, coaCode: null,
  steps: [{ id: `${id}-line`, stepOrder: 0, budgetAmount: cents / 100, coaCode: '6150', durationMinutes: clock === null ? null : 60, timeOfDay: null }],
  startTime: clock === null ? null : window(clock[0]), endTime: clock === null ? null : window(clock[1]), role: clock === null ? 'all_day' : 'place', ...over,
});
/** Supper at Harbor Diner, Monday 18:00 to 19:00 — $12. */
const DINER = oneOff('diner', 'Harbor Diner', '2027-03-01', ['18:00', '19:00'], 1200);
/** The marina fee — a charge on Wednesday the 10th, all day. */
const FEE = oneOff('fee', 'Harbor Fee', '2027-03-10', null, 2500);
/** A booking: Harbor Inn from Tuesday at 15:00, three nights — a one-off with COVERS. */
const INN = oneOff('inn', 'Harbor Inn', '2027-03-02', ['15:00', '16:00'], 30000, { covers: { from: '2027-03-02', to: '2027-03-05' } });
/** A harbor pass — a charge from Wednesday the 3rd to Friday the 5th: it ends on a later day, with no END TIME. */
const PASS = oneOff('pass', 'Harbor Pass', '2027-03-03', null, 900, { endDate: '2027-03-05' });
const ROUTINES = [DINER, FEE, INN, PASS];
const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const ledger = ledgerOf({
  from: FROM, to: TO, now: NOW, records: [], links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, // HOST-03 (2026-12-18): the input says its hosted events — none here
  routines: new Map(ROUTINES.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: ZONE, steps: new Map([[`${r.id}-line`, { activity: r.name.split(' · ')[0], timeOfDay: null }]]) }])),
  roles: new Map(ROUTINES.map((r): [string, string] => [r.id, r.role])), locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])),
  once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES),
  subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map(ROUTINES.map((r): [string, null] => [r.id, null])),
  lineItems: new Map(ROUTINES.map((r): [string, null] => [`${r.id}-line`, null])), accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }],
});
const rowOf = (type: string, day: string): LedgerSheetRow => {
  const found = ledger.sheet.filter((r) => r.description === type && r.day === day);
  assert.equal(found.length, 1, `${type} on ${day}: one row`);
  return found[0];
};
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => { const e = ledger.editing[row.key]; if (!e.plan) return assert.fail(`${row.key} has no plan`); return e; };
const planWrite = (read: PlanCellRead) => {
  if (!read.ok || read.write.to !== 'plan') return assert.fail(`not a plan write: ${JSON.stringify(read)}`);
  return read.write;
};
const DINER_ROW = rowOf('Harbor Diner', '2027-03-01');
const FEE_ROW = rowOf('Harbor Fee', '2027-03-10');
/** "+ expense"'s own read of a row — PLANNAME-01's naming. */
const DRAFT: ExpenseDraft = { ...EMPTY_EXPENSE, day: '2027-03-01', time: '18:00', end: '19:00', name: 'Harbor Diner', amount: '12.00', coa: '6150', book: 'P' };
const valueOf = (over: Partial<ExpenseDraft>): ExpenseValues => {
  const got = expenseInput({ ...DRAFT, ...over }, ZONE, NOW);
  if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
  return got.value;
};

// ── THE SAVE OVER A STAND-IN FETCH ───────────────────────────────────────────

type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** The sheet's save over a stand-in fetch: each PATCH answered by `answer`, each request kept. */
async function overFetch<T>(answer: (body: { readonly name?: string }) => readonly [number, unknown], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  g.fetch = async (url: string, init?: RequestInit) => {
    const body = init?.body === undefined ? null : JSON.parse(String(init.body));
    sent.push({ url, method: init?.method ?? 'GET', body });
    const [status, json] = answer(body ?? {});
    return new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } });
  };
  try { return { result: await run(), sent }; } finally { g.fetch = real; }
}
const TAKEN: readonly [number, unknown] = [409, { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' }];
/** The routines PATCH's one-name check over names other routines hold: a name another holds, 409; else the plan, 200. */
const holding = (held: readonly string[]) => (body: { readonly name?: string }): readonly [number, unknown] => (body.name !== undefined && held.includes(body.name) ? TAKEN : [200, { routine: { id: 'diner' } }]);

// ── T1 · IT KEEPS ITS NAME ───────────────────────────────────────────────────

test('T1 a timed one-off made weekly: its body named \'Harbor Diner · 2027-03-01 18:00\' — the name oneOffBody gives that one-off’s values (oneOffRoutineName); it keeps its name', () => {
  const editing = planOf(DINER_ROW);
  assert.deepEqual([editing.once, editing.routineName, DINER_ROW.description], [true, 'Harbor Diner · 2027-03-01 18:00', 'Harbor Diner'], 'a one-off as "+ expense" made it — its TYPE the line’s');
  const write = planWrite(planCellWrite(DINER_ROW, editing, 'frequency', 'FREQ=WEEKLY;BYDAY=MO'));
  assert.deepEqual(write, { to: 'plan', routineId: 'diner', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=18;BYMINUTE=0;BYSECOND=0', start_time: '18:00', end_time: '19:00', end_date: null, name: 'Harbor Diner · 2027-03-01 18:00' }, name: 'Harbor Diner · 2027-03-01 18:00' });
  assert.equal(write.body.name, editing.routineName, 'the name it holds — the PATCH renames nothing');
  const once = valueOf({});
  assert.equal(write.body.name, oneOffBody(once).name, 'the name "+ expense" gave that one-off');
  assert.equal(write.body.name, oneOffRoutineName(once));
});

// ── T2 · A CHARGE ────────────────────────────────────────────────────────────

test('T2 a charge made monthly: its body named \'Harbor Fee · 2027-03-10\' — its day alone — with no start and no end time', () => {
  const editing = planOf(FEE_ROW);
  assert.ok(editing.once && FEE_ROW.id === null && FEE_ROW.allDay, 'a one-off charge');
  const write = planWrite(planCellWrite(FEE_ROW, editing, 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=10'));
  assert.deepEqual(write, { to: 'plan', routineId: 'fee', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=MONTHLY;BYMONTHDAY=10;BYHOUR=0;BYMINUTE=0;BYSECOND=0', end_date: null, name: 'Harbor Fee · 2027-03-10' }, name: 'Harbor Fee · 2027-03-10' });
  assert.equal(write.body.name, editing.routineName);
});

// ── T3 · PLANNAME-01'S NAME ──────────────────────────────────────────────────

test('T3 the name FREQUENCY sends is PLANNAME-01’s: what oneOffBody gives a plan with that TYPE, START DATE and START TIME — and its rule is the one "+ expense" compiles', () => {
  const timed = planWrite(planCellWrite(DINER_ROW, planOf(DINER_ROW), 'frequency', 'FREQ=WEEKLY;BYDAY=MO'));
  const plan = valueOf({ recurring: 'recurring', frequency: 'FREQ=WEEKLY;BYDAY=MO' });
  assert.deepEqual([timed.body.name, timed.body.custom_rrule], [oneOffBody(plan).name, plan.rule]);
  const charge = planWrite(planCellWrite(FEE_ROW, planOf(FEE_ROW), 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=10'));
  const chargePlan = valueOf({ day: '2027-03-10', time: '', end: '', name: 'Harbor Fee', amount: '25.00', recurring: 'recurring', frequency: 'FREQ=MONTHLY;BYMONTHDAY=10' });
  assert.deepEqual([charge.body.name, charge.body.custom_rrule], [oneOffBody(chargePlan).name, chargePlan.rule]);
});

// ── T4 · A NAME TAKEN, SAID BY THE NAME SENT ─────────────────────────────────

test('T4 a 409 on name is said with the name sent — planNameTakenWords of it, through the sheet’s own save over a stand-in PATCH; a 409 on another field is the route’s own words, as before', async () => {
  const editing = planOf(DINER_ROW);
  const run = await overFetch(() => TAKEN, () => savePlanCell(DINER_ROW, editing, 'frequency', 'FREQ=WEEKLY;BYDAY=MO'));
  assert.deepEqual(run.result, { ok: false, words: 'a plan named "Harbor Diner · 2027-03-01 18:00" exists — rename this row\'s Subcategory first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(run.result, { ok: false, words: planNameTakenWords('Harbor Diner · 2027-03-01 18:00') });
  assert.equal(run.sent.length, 1, 'one PATCH');
  assert.deepEqual([run.sent[0].url, run.sent[0].method, (run.sent[0].body as { name: string }).name], ['/api/operations/routines/diner', 'PATCH', 'Harbor Diner · 2027-03-01 18:00']);
  const race = await overFetch(() => [409, { error: 'Conflict', field: 'start_time', message: 'a made-up race on the clock' }], () => savePlanCell(DINER_ROW, editing, 'frequency', 'FREQ=WEEKLY;BYDAY=MO'));
  assert.deepEqual(race.result, { ok: false, words: 'a made-up race on the clock' });
  // In the source: the save says the name the write carries.
  assert.match(code('src/components/workbench/operations/ledger/cellSaves.ts'), /made\.nameTaken \? planNameTakenWords\(write\.name\) : made\.words/);
});

// ── T5 · A PLAN UNDER THE BARE TYPE DOES NOT MEET IT ─────────────────────────

test('T5 a stored plan named the bare TYPE does not meet it — another name: the one-name check passes it; the one-off’s own name is no other routine’s', async () => {
  const editing = planOf(DINER_ROW);
  // A plan made before PLANNAME-01 holds 'Harbor Diner'; so does one left with no day. The one-off made a plan sends its own dated name.
  const made = await overFetch(holding(['Harbor Diner']), () => savePlanCell(DINER_ROW, editing, 'frequency', 'FREQ=WEEKLY;BYDAY=MO'));
  assert.deepEqual(made.result, { ok: true });
  assert.notEqual((made.sent[0].body as { name: string }).name, 'Harbor Diner');
  // The bare TYPE — the name it sent until now — is the one that check refuses.
  assert.deepEqual(holding(['Harbor Diner'])({ name: 'Harbor Diner' }), TAKEN);
  // The PATCH's check, as text: by the exact name, its own row excluded — so its own name never meets itself.
  assert.match(code(PATCH_ROUTE), /const dup = await prisma\.operations_routines\.findFirst\(\{\s*where: \{ user_id: user\.id, name: trimmed, NOT: \{ id \} \},\s*\}\);/);
});

// ── T6 · THE REFUSALS, AS BEFORE ─────────────────────────────────────────────

test('T6 the refused cases as before — a covered one-off (COVERS_REPEAT_WORDS), a one-off ending on a later day with no END TIME (FREQUENCY_DAY_LONG_WORDS), a rule that skips its day (FREQUENCY_SKIPS_DAY_WORDS) — nothing sent', async () => {
  const inn = rowOf('Harbor Inn', '2027-03-02');
  const pass = rowOf('Harbor Pass', '2027-03-03');
  const cases: ReadonlyArray<readonly [LedgerSheetRow, string, string]> = [
    [inn, 'FREQ=WEEKLY;BYDAY=TU', COVERS_REPEAT_WORDS],
    [pass, 'FREQ=WEEKLY;BYDAY=WE', FREQUENCY_DAY_LONG_WORDS('2027-03-05', null)],
    [DINER_ROW, 'FREQ=WEEKLY;BYDAY=TU', FREQUENCY_SKIPS_DAY_WORDS('weekly · Tue', '2027-03-01')],
  ];
  for (const [row, rule, words] of cases) {
    assert.deepEqual(planCellWrite(row, planOf(row), 'frequency', rule), { ok: false, words }, `${row.description}: ${rule}`);
    const nothing = await overFetch(() => assert.fail('nothing is sent'), () => savePlanCell(row, planOf(row), 'frequency', rule));
    assert.deepEqual([nothing.result, nothing.sent], [{ ok: false, words }, []]);
  }
});
