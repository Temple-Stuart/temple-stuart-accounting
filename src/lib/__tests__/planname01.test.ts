/**
 * PLANNAME-01 (2026-12-02) — A PLAN IS NAMED FOR ITS FIRST DAY AND TIME, AS A ONE-OFF IS.
 *
 * A new plan's name, nothing else. "+ expense" names a recurring row's routine as it names a one-off's (PASTE-02b): its TYPE, ' · ', its START
 * DATE and its START TIME — its START DATE alone when it is all day (ledger.ts oneOffBody, oneOffRoutineName). Its line keeps the bare TYPE, so the
 * time sheet's TYPE reads as before. Until now a plan took its bare TYPE for its name, so a second plan of one TYPE — or any plan still standing
 * under it — was refused by the one-name rule and never written. That rule stands exactly as it is (@@unique([user_id, name]); the routines POST's
 * check, read here as text); the paste makes one-offs only, and its same-name check is unchanged; no stored routine is read or renamed.
 *
 * The rule is driven over made-up rows — no database, no request; the route, the form and the paste are read from source with comments stripped
 * (TEST-TRUTH-01). Made-up names and amounts only ("Harbor Diner", $12 a day), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import {
  EMPTY_EXPENSE, NAME_LONG_WORDS, ONE_OFF_NAME_MAX, dayCellAsk, expenseInput, ledgerOf, oneOffBody, oneOffRoutineName, planCellWrite, planMinutesOf,
  routineClocksOf, routineSchedulesOf,
  type ExpenseDraft, type ExpenseValues, type LedgerEditingPlan, type LedgerSheetRow,
} from '../operations/ledger';

const ROUTE = 'src/app/api/operations/routines/route.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const PASTE = 'src/lib/operations/pasteRows.ts';
const PASTE_SAVE = 'src/lib/operations/pasteSave.ts';
const SCHEMA = 'prisma/schema.prisma';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
/** A Monday — the plan's START DATE. */
const MON = '2027-03-01';
/** The clock: the week before — every day is still ahead. */
const NOW = new Date('2027-02-22T09:00:00.000Z');
/** Supper at Harbor Diner, 18:00 to 19:00, every day from Monday — $12 a day. */
const DAILY: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '18:00', end: '19:00', name: 'Harbor Diner', amount: '12.00', coa: '6150', book: 'P', recurring: 'recurring', frequency: 'FREQ=DAILY' };
/** The same row, one-time. */
const ONCE: Partial<ExpenseDraft> = { recurring: 'one-time', frequency: '' };
/** All day — no START TIME, no END TIME. */
const ALL_DAY: Partial<ExpenseDraft> = { time: '', end: '' };
const read = (over: Partial<ExpenseDraft>) => expenseInput({ ...DAILY, ...over }, ZONE, NOW);
const valueOf = (over: Partial<ExpenseDraft>): ExpenseValues => {
  const got = read(over);
  if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
  return got.value;
};
const nameOf = (over: Partial<ExpenseDraft>): string => oneOffBody(valueOf(over)).name;

// ── T1 · A RECURRING ROW'S PLAN ──────────────────────────────────────────────

test('T1 a recurring row’s create body is named \'Harbor Diner · 2027-03-01 18:00\' — its TYPE, its START DATE and its START TIME — and its line’s activity is \'Harbor Diner\', the bare TYPE', () => {
  const v = valueOf({});
  assert.ok(v.rule !== null && v.rule.startsWith('FREQ=DAILY'), 'a plan');
  const body = oneOffBody(v);
  assert.deepEqual([body.name, body.cadence_mode, body.custom_rrule, body.start_date, body.start_time, body.end_time], ['Harbor Diner · 2027-03-01 18:00', 'custom', v.rule, MON, '18:00', '19:00']);
  assert.deepEqual(body.lines, [{ activity: 'Harbor Diner', budget_amount: '12.00', coa_code: '6150' }], 'the line keeps the bare TYPE — what the time sheet prints under TYPE');
  assert.equal(body.name, oneOffRoutineName(v), 'the one-off’s own naming');
});

// ── T2 · ALL DAY ─────────────────────────────────────────────────────────────

test('T2 an all-day recurring row’s plan is named for its START DATE alone — \'Harbor Diner · 2027-03-01\'', () => {
  const v = valueOf(ALL_DAY);
  assert.ok(v.allDay && v.rule !== null, 'a plan, all day');
  const body = oneOffBody(v);
  assert.deepEqual([body.name, body.role, body.byhour, body.byminute], ['Harbor Diner · 2027-03-01', 'all_day', '', '']);
  assert.equal(body.lines[0].activity, 'Harbor Diner');
});

// ── T3 · A ONE-OFF, AS BEFORE ────────────────────────────────────────────────

test('T3 a one-off’s body as before — named for its day and time, its START DATE alone all day, cadence once, its line the bare TYPE', () => {
  const timed = oneOffBody(valueOf(ONCE));
  assert.deepEqual([timed.name, timed.cadence_mode, timed.days, timed.custom_rrule], ['Harbor Diner · 2027-03-01 18:00', 'once', 'once', '']);
  assert.equal(timed.lines[0].activity, 'Harbor Diner');
  const allDay = oneOffBody(valueOf({ ...ONCE, ...ALL_DAY }));
  assert.deepEqual([allDay.name, allDay.cadence_mode, allDay.role], ['Harbor Diner · 2027-03-01', 'once', 'all_day']);
});

// ── T4 · TWO PLANS OF ONE TYPE ───────────────────────────────────────────────

test('T4 two recurring rows of one TYPE on another day, or at another time, are two names; the same TYPE, day and time is one name — the routines POST’s one-name check, read as text, refuses it 409 as before', () => {
  const first = nameOf({});
  const names = [first, nameOf({ day: '2027-03-02' }), nameOf({ time: '19:30', end: '20:30' })];
  assert.deepEqual(names, ['Harbor Diner · 2027-03-01 18:00', 'Harbor Diner · 2027-03-02 18:00', 'Harbor Diner · 2027-03-01 19:30']);
  assert.equal(new Set(names).size, 3, 'another day, or another time — another routine');
  // The same TYPE, day and time — another rule, or a one-off — is the same name: the one-name rule refuses the second, as it refuses a one-off's twin.
  assert.equal(nameOf({ frequency: 'FREQ=WEEKLY;BYDAY=MO' }), first, 'a weekly plan from the same day and time');
  assert.equal(nameOf(ONCE), first, 'a one-off on that day at that time');
  const route = code(ROUTE);
  assert.equal(count(route, "const name = requireString(body.name, 'name', 200);"), 1, 'the name is read as sent');
  assert.match(route, /const existing = await prisma\.operations_routines\.findFirst\(\{\s*where: \{ user_id: user\.id, name \},\s*\}\);\s*if \(existing\) \{\s*return NextResponse\.json\(\s*\{ error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' \},\s*\{ status: 409 \}\s*\);\s*\}/, 'the one-name check, as it was');
  const schema = code(SCHEMA);
  const model = schema.slice(schema.indexOf('model operations_routines {'), schema.indexOf('\n}', schema.indexOf('model operations_routines {')));
  assert.equal(count(model, '@@unique([user_id, name])'), 1, 'the table’s own one-name rule, as it was');
});

// ── T5 · ONE NAMING ──────────────────────────────────────────────────────────

const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
/** The plan "+ expense" makes from DAILY, as the sheet reads it back — its name the body's, its line the bare TYPE. */
const planOf = (name: string, rule: string): RoutinePlanInput => ({
  id: 'diner', name, scheduleRrule: rule, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [{ id: 'diner-line', stepOrder: 0, budgetAmount: 12, coaCode: '6150', durationMinutes: 60, timeOfDay: null }],
  startTime: timeJson('18:00'), endTime: timeJson('19:00'), role: 'place',
});
const sheetOf = (plan: RoutinePlanInput) => {
  const to = '2027-03-03';
  const built = buildRoutineBudgetLines([plan], MON, to);
  const opened = buildRoutineOpenLines([plan], MON, to);
  const routines = new Map<string, RoutineWords>([[plan.id, { name: plan.name, timezone: ZONE, steps: new Map([['diner-line', { activity: 'Harbor Diner', timeOfDay: null }]]) }]]);
  return ledgerOf({
    from: MON, to, now: NOW, records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], routines, // HOST-03 (2026-12-18): the input says its hosted events — none here
    roles: new Map([[plan.id, plan.role]]), locations: new Map([[plan.id, null]]), once: new Map([[plan.id, isOnceRRule(plan.scheduleRrule)]]), clocks: routineClocksOf([plan]),
    schedules: routineSchedulesOf([plan]), subAccounts: [], minutes: planMinutesOf([plan]), vendors: [], places: new Map([[plan.id, null]]), lineItems: new Map([['diner-line', null]]),
    accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }],
  });
};

test('T5 one naming: a plan’s created name is what the TYPE cell reads for that plan on its first day at its clock (oneOffNameOf, through planCellWrite as dayCellAsk reads it) — and the TYPE cell writes a plan’s line alone, never its name', () => {
  const v = valueOf({});
  const body = oneOffBody(v);
  if (v.rule === null) return assert.fail('a plan');
  const ledger = sheetOf(planOf(body.name, v.rule));
  const rows = ledger.sheet.filter((r) => r.description === 'Harbor Diner' && r.day === MON);
  assert.equal(rows.length, 1);
  const row: LedgerSheetRow = rows[0];
  const held = ledger.editing[row.key];
  if (!held.plan) return assert.fail('the row has no plan');
  const editing: LedgerEditingPlan = held;
  assert.deepEqual([editing.routineName, editing.once, row.time, row.description], [body.name, false, '18:00', 'Harbor Diner'], 'the plan as made: its name the body’s, a repeating plan, at its clock, its TYPE the line’s');
  // The TYPE cell's read on that day — the text read as on a one-off (dayCellAsk's own read): the name it gives is the create's.
  const typed = planCellWrite(row, { ...editing, once: true }, 'subAccountName', 'Harbor Diner');
  if (!typed.ok || typed.write.to !== 'type') return assert.fail('TYPE reads a type write');
  assert.equal(typed.write.name, body.name, 'one naming — TYPE · START DATE · START TIME');
  assert.equal(typed.write.name, oneOffRoutineName({ name: 'Harbor Diner', day: MON, time: '18:00', allDay: false }));
  // On a day of a repeating plan the TYPE cell writes its line's TYPE alone — this day by the split, every day after (its first day) the line itself.
  const ask = dayCellAsk(row, editing, 'subAccountName', 'Harbor Grill');
  if (ask === null || !ask.ok) return assert.fail('TYPE asks this day or every day after');
  assert.deepEqual(ask.answers.map((a) => a.write), [
    { to: 'split', routineId: 'diner', day: MON, reach: 'day', change: { to: 'line', lineId: 'diner-line', body: { activity: 'Harbor Grill' } } },
    { to: 'line', lineId: 'diner-line', body: { activity: 'Harbor Grill' } },
  ]);
});

// ── T6 · NAME'S LIMIT ────────────────────────────────────────────────────────

test('T6 NAME over ONE_OFF_NAME_MAX on a recurring row is refused before any write, as on a one-off — and a NAME at it fits the routine’s column, 200', () => {
  const long = 'H'.repeat(ONE_OFF_NAME_MAX + 1);
  for (const over of [{}, ONCE, ALL_DAY, { ...ONCE, ...ALL_DAY }]) {
    const got = read({ ...over, name: long });
    assert.deepEqual(got.ok ? ['ok'] : [got.field, got.message], ['name', NAME_LONG_WORDS], JSON.stringify(over));
  }
  const fits = 'H'.repeat(ONE_OFF_NAME_MAX);
  assert.deepEqual([nameOf({ name: fits }).length, nameOf({ name: fits, ...ALL_DAY }).length], [200, ONE_OFF_NAME_MAX + ' · YYYY-MM-DD'.length]);
  // The form: the rule's refusal returns before the create.
  const form = code(FORM);
  const refused = form.indexOf('if (!read.ok) { refuse(read.field, read.message); return; }');
  const created = form.indexOf('const created = await createOneOff(oneOffBody(v));');
  assert.ok(form.indexOf('const read = expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date());') < refused && refused > 0 && refused < created, 'read, refused, then created');
});

// ── T7 · THE PASTE, AS IT WAS ────────────────────────────────────────────────

test('T7 the paste’s rows still read \'one-time\' — it makes one-offs only — and its same-name check and its save’s create are unchanged', () => {
  const paste = code(PASTE);
  assert.equal(count(paste, "recurring: 'one-time', frequency: '',"), 1, 'every pasted row read one-time');
  assert.equal(count(paste, 'recurring: '), 1, 'and no other RECURRING');
  assert.match(paste, /const routine = oneOffRoutineName\(values\);\s*const first = fresh\.get\(routine\);\s*if \(first !== undefined\) return \{ kind: 'refused', head: 'Type', why: values\.allDay \? chargeTwiceWords\(first, values\.name\) : oneOffTwiceWords\(first, values\.name\) \};\s*fresh\.set\(routine, row\.number\);/);
  assert.equal(count(code(PASTE_SAVE), 'const created = await writers.createOneOff(oneOffBody(values));'), 1);
  // A pasted row's values are a one-off's: the name its same-name check holds is the body's.
  const v = valueOf(ONCE);
  assert.equal(oneOffRoutineName(v), oneOffBody(v).name);
});
