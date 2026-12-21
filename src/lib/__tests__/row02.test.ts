/**
 * ROW-02 (Alex, 2026-11-29 — "there should also be the ability to delete all recurring moving forward, like how apple calendars has for
 * recurring events") — A DAY OF A REPEATING PLAN: THIS DAY ONLY, OR THIS DAY AND EVERY DAY AFTER; EACH PERIOD'S TOTAL COUNTS ITS BOOKINGS' DAYS.
 *
 * PART 1 — THE SPLIT: the pure rule (src/lib/operations/splitDays.ts — readSplit, splitDays, splitColumns), the line PATCH's two rules moved to
 * routineInput.ts, the completions' carry (routineCompletion.ts carryCompletions), the routines PATCH's split read as the repo reads its routes,
 * and the vendor law's fifth and sixth exceptions.
 * PART 2 — THE SHEET ASKS: a day of a repeating plan's START, END, LOCATION, CATEGORY, TYPE, BUDGET, RECURRING and FREQUENCY (ledger.ts dayCellAsk,
 * isPlanFirstDayOf (planFirstDayOf until TIDY-01), cellOpens, rowDeleteOf), their writes (cellSaves.ts saveDayCell, ledgerWrites.ts splitDay) and the sheet's frame (LedgerSection.tsx).
 * PART 3 — TOTAL COUNTS A BOOKING'S DAYS: each booking's share of the period (ledger.ts bookingSharesOf over days.ts buildBookingBudgetLines), TOTAL's
 * BUDGET and the line under it (totalBudgetOf), the answer that carries the shares (ledgerAnswer.ts), its reader (ledgerReads.ts) and the TOTAL row.
 *
 * Made-up rows only: "Morning Swim", a weekly plan (Mon, Wed and Fri at 07:00, from Monday 2027-03-01), and "Harbor Hostel", a booking (seven nights
 * from Wednesday 2027-03-03), in a zone that is UTC the year round.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { buildBookingBudgetLines, buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import {
  CHANGE_DAY_QUESTION, CHANGE_DAY_WORDS, DAY_CELLS, END_AT_START_WORDS, FREQUENCY_SKIPS_DAY_WORDS, ITEMS_CELL_NO_VENDOR_WORDS, NAME_LONG_WORDS, ONE_OFF_NAME_MAX, ONE_TIME_WORDS, RECURRING_WORDS, REMOVE_DAYS_AFTER_WORDS,
  REPEATING_DATE_WORDS, DAY_COVERS_WORDS, REPEATING_WHOLE_WORDS, TAG_NEEDS_VENDOR_WORDS, TYPED_COLUMNS, VIA_NEEDS_VENDOR_WORDS, VIA_TAG_NEEDS_VIA_WORDS, WHY_NEEDS_VENDOR_WORDS, WHOLE_PLAN_QUESTION, cellOpens, dayCellAsk, deleteDayQuestion, frequencyRuleOf, frequencyUnreadWords, headWordOf, ledgerOf,
  planCellWrite, isPlanFirstDayOf, planMinutesOf, requiredWords, routineClocksOf, routineSchedulesOf, rowDeleteOf, timeTypedWords,
  type DayCellAsk, type DaySplitChange, type LedgerEditingPlan, type LedgerSheetRow, type PlanCellWrite, type TypedColumn,
  BOOKINGS_FILTERED_WORDS, NO_COLUMN_FILTERS, anyColumnFilterOn, applyColumnFilters, bookingSharesOf, bookingsLineWords, coversDaysOf, dailyCostCentsOf, ledgerFailedWords, ledgerTotals, totalBudgetOf,
  type ColumnFilters, type LedgerBookingShare,
} from '../operations/ledger';
import type { PlanBook } from '../operations/planMoney';
import { notPlannedDayWords } from '../operations/removeDays';
import { carryCompletions } from '../operations/routineCompletion';
import { lineActivityInput, lineMinutesInput } from '../operations/routineInput';
import { END_TIME_REQUIRED_WORDS, EMPTY_WINDOW_WORDS, START_TIME_REQUIRED_WORDS, frequencyWords, isOnceRRule } from '../operations/rruleHelpers';
import { taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { readLedger } from '../../components/workbench/operations/ledger/ledgerReads';
import {
  LINE_CHANGE_KEYS, ONE_OFF_SPLIT_WORDS, ROUTINE_CHANGE_KEYS, SPLIT_ALONE_WORDS, SPLIT_BODY_WORDS, SPLIT_FIRST_DAY_WORDS, SplitRefused, changeCarriesMoney, readSplit, splitColumns, splitDays,
  splitRoutineName, splitTwiceWords, type SplitAsk, type SplitPlanLine, type SplitPlanRow, type SplitSchedule,
} from '../operations/splitDays';
import { deleteRow, saveDayCell } from '../../components/workbench/operations/ledger/cellSaves';
import { splitDay } from '../../components/workbench/operations/ledger/ledgerWrites';

const ROUTE = 'src/app/api/operations/routines/[id]/route.ts';
const LINE_ROUTE = 'src/app/api/operations/routines/steps/[stepId]/route.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const SPLIT_RULE = 'src/lib/operations/splitDays.ts';
const COMPLETION = 'src/lib/operations/routineCompletion.ts';

// ── THE FIXTURE ──────────────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round — a local clock is the instant's own
const day0 = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
const at = (iso: string): Date => new Date(iso);
const clock = (hhmm: string): Date => new Date(`1970-01-01T${hhmm}:00.000Z`);
const iso = (dates: readonly Date[]): string[] => dates.map((d) => d.toISOString());
const pairs = (carry: ReadonlyMap<number, Date>): string[][] => [...carry.entries()].map(([from, to]) => [new Date(from).toISOString(), to.toISOString()]);
const SWIM_RULE = 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
/** Morning Swim — Mon, Wed and Fri at 07:00, from Monday 2027-03-01; no end, no day removed. */
const SWIM: SplitSchedule = { name: 'Morning Swim', timezone: ZONE, schedule_rrule: SWIM_RULE, start_date: day0('2027-03-01'), end_date: null, removed_days: [] };
const SWIM_ROW: SplitPlanRow = { id: 'swim', schedule_rrule: SWIM_RULE, role: 'place', start_time: clock('07:00'), end_time: clock('08:00'), location_class: 'homebase', place: null, budget_amount: null, coa_code: null }; // ROWPLACE-01 (2026-11-30): and its place — none
const decimal = (s: string): { toString(): string } => ({ toString: () => s });
const SWIM_LINES: readonly SplitPlanLine[] = [
  { id: 'swim-line', step_order: 0, activity: 'Morning Swim', budget_amount: decimal('12.50'), coa_code: '6400', duration_minutes: 60, time_of_day: null, items: null }, // ITEMS-01 (2026-12-01): and the line's own ITEMS — none here
  { id: 'swim-towel', step_order: 1, activity: 'Towel Hire', budget_amount: null, coa_code: null, duration_minutes: null, time_of_day: clock('07:05'), items: null }, // ITEMS-01 (2026-12-01): and the line's own ITEMS — none here
];
const BOOK: PlanBook = { id: 'P', name: 'Personal', entityType: 'personal', chart: [{ code: '6400', name: 'Travel', account_type: 'expense', is_archived: false }, { code: '6450', name: 'Ferries', account_type: 'expense', is_archived: false }] };
const ask = (day: string, reach: 'day' | 'after', change: SplitAsk['change'] = null): SplitAsk => ({ day, reach, change });
const FRI = '2027-03-05';
const WED2 = '2027-03-10';
const ONCE_AT_7 = 'FREQ=DAILY;COUNT=1;BYHOUR=7;BYMINUTE=0;BYSECOND=0';

// ── PART 1 · T1 THE BODY, READ EXACTLY · T2 REFUSED BY NAME ─────────────────

test('P1-T1 readSplit reads { day, reach, change } exactly — a routine’s fields, a line’s by its id, or a line’s minutes; none on this day only; a name in it not taken; FREQUENCY’s rule on every day after alone — anything else refused in SPLIT_BODY_WORDS', () => {
  assert.deepEqual(readSplit({ day: FRI, reach: 'day' }), { ok: true, ask: { day: FRI, reach: 'day', change: null } });
  assert.deepEqual(readSplit({ day: FRI, reach: 'day', change: null }), { ok: true, ask: { day: FRI, reach: 'day', change: null } });
  // A name in the change is not taken — the split names the new routine itself.
  assert.deepEqual(readSplit({ day: FRI, reach: 'day', change: { to: 'routine', body: { start_time: '09:30', name: 'Morning Swim · 2027-03-05 · 09:30' } } }), { ok: true, ask: { day: FRI, reach: 'day', change: { to: 'routine', body: { start_time: '09:30' } } } });
  assert.deepEqual(readSplit({ day: WED2, reach: 'after', change: { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=7;BYMINUTE=0' } } }).ok, true);
  assert.deepEqual(readSplit({ day: FRI, reach: 'after', change: { to: 'line', lineId: 'swim-line', body: { coa_code: '6450' } } }), { ok: true, ask: { day: FRI, reach: 'after', change: { to: 'line', lineId: 'swim-line', body: { coa_code: '6450' } } } });
  assert.deepEqual(readSplit({ day: FRI, reach: 'day', change: { to: 'minutes', lineId: 'swim-line', minutes: 45 } }), { ok: true, ask: { day: FRI, reach: 'day', change: { to: 'minutes', lineId: 'swim-line', minutes: 45 } } });
  const bad = { ok: false, words: SPLIT_BODY_WORDS };
  for (const raw of [
    undefined, null, FRI, [FRI, 'day'], {}, { day: FRI }, { reach: 'day' }, { day: '2027-02-30', reach: 'day' }, { day: '2027-3-5', reach: 'day' }, { day: FRI, reach: 'every' }, { day: FRI, reach: 'day', every: true },
    // Every day after takes a change.
    { day: FRI, reach: 'after' }, { day: FRI, reach: 'after', change: null },
    // A routine body: its keys alone, at least one besides a name; FREQUENCY's rule on every day after, cadence custom, its rule a string.
    { day: FRI, reach: 'day', change: { to: 'routine', body: { start_date: FRI } } }, { day: FRI, reach: 'day', change: { to: 'routine', body: { end_date: FRI } } }, { day: FRI, reach: 'day', change: { to: 'routine', body: { entity_id: 'B' } } },
    { day: FRI, reach: 'day', change: { to: 'routine', body: { covers_from: FRI, covers_to: '2027-03-06' } } }, { day: FRI, reach: 'day', change: { to: 'routine', body: { name: 'Swim' } } }, { day: FRI, reach: 'day', change: { to: 'routine', body: {} } },
    { day: FRI, reach: 'day', change: { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=DAILY' } } }, { day: FRI, reach: 'after', change: { to: 'routine', body: { cadence_mode: 'weekly', custom_rrule: 'FREQ=DAILY' } } },
    { day: FRI, reach: 'after', change: { to: 'routine', body: { cadence_mode: 'custom' } } }, { day: FRI, reach: 'after', change: { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: 7 } } }, { day: FRI, reach: 'day', change: { to: 'routine', body: { start_time: '09:30' }, extra: 1 } },
    // A line body: its id and its keys alone, at least one; minutes: its id and the minutes.
    { day: FRI, reach: 'day', change: { to: 'line', body: { activity: 'Swim' } } }, { day: FRI, reach: 'day', change: { to: 'line', lineId: 'swim-line', body: {} } }, { day: FRI, reach: 'day', change: { to: 'line', lineId: 'swim-line', body: { notes: 'x' } } },
    { day: FRI, reach: 'day', change: { to: 'line', lineId: 7, body: { activity: 'Swim' } } }, { day: FRI, reach: 'day', change: { to: 'minutes', lineId: 'swim-line' } }, { day: FRI, reach: 'day', change: { to: 'minutes', minutes: 45 } },
    { day: FRI, reach: 'day', change: { to: 'type', lineId: 'swim-line', activity: 'Swim' } }, { day: FRI, reach: 'day', change: 'start' },
  ]) assert.deepEqual(readSplit(raw), bad, JSON.stringify(raw));
  // The keys, typed whole: the routines PATCH's and the line PATCH's own, as the sheet's cells send them.
  assert.deepEqual([...ROUTINE_CHANGE_KEYS], ['name', 'role', 'start_time', 'end_time', 'location_class', 'place', 'coa_code', 'budget_amount', 'cadence_mode', 'custom_rrule']); // ROWPLACE-01 (2026-11-30): and the row's own place, after the Location
  assert.deepEqual([...LINE_CHANGE_KEYS], ['activity', 'duration_minutes', 'coa_code', 'budget_amount', 'items']); // ITEMS-01 (2026-12-01): and the line's own ITEMS — the line PATCH's key the ITEMS cell sends; the four until then
  // The words, typed whole.
  assert.equal(SPLIT_ALONE_WORDS, 'a day of a plan is changed alone — save the other change first');
  assert.equal(SPLIT_BODY_WORDS, "split names its day (YYYY-MM-DD), its reach — 'day' or 'after' — and its change (a routine's fields, a line's, or a line's minutes; every day after takes one, and its rule only there), and nothing else");
  assert.equal(ONE_OFF_SPLIT_WORDS, 'a one-off changes itself — this row is not a day of a plan');
  assert.equal(SPLIT_FIRST_DAY_WORDS('Morning Swim'), '"Morning Swim" starts on this day — this day and every day after is the whole plan: change the plan itself, not a day of it');
  assert.equal(splitTwiceWords('Morning Swim', FRI, 2), 'the plan "Morning Swim" happens 2 times on 2027-03-05 — a day of it cannot become one row; change it on Expenses');
  // The new routine's name: the plan's and its day — or the day it carries on from.
  assert.deepEqual([splitRoutineName('Morning Swim', { day: FRI, reach: 'day' }), splitRoutineName('Morning Swim', { day: WED2, reach: 'after' })], ['Morning Swim · 2027-03-05', 'Morning Swim · from 2027-03-10']);
  const refusal = new SplitRefused(409, 'name', 'a routine with this name already exists', 'Duplicate');
  assert.deepEqual([refusal instanceof Error, refusal.name, refusal.status, refusal.field, refusal.label, refusal.message], [true, 'SplitRefused', 409, 'name', 'Duplicate', 'a routine with this name already exists']);
  assert.deepEqual([new SplitRefused(400, 'split', 'x').label, new SplitRefused(409, 'split', 'x').label, new SplitRefused(404, 'entity_id', 'Not found').label], ['Validation', 'Conflict', 'Not found']);
});

test('P1-T2 splitDays refuses by name before any write — a one-off (it changes itself); a day the plan does not happen on; a day it happens on twice; every day after on its first day (the first its rule falls on from its start); a rule that skips the day; a held day the new rule has no occurrence on, in the rekey’s words', () => {
  const once: SplitSchedule = { ...SWIM, name: 'Ferry Ride · 2027-03-05', schedule_rrule: 'FREQ=DAILY;COUNT=1;BYHOUR=7;BYMINUTE=0', start_date: day0(FRI), end_date: day0(FRI) };
  for (const reach of ['day', 'after'] as const) assert.deepEqual(splitDays(once, { day: FRI, reach }, ONCE_AT_7, []), { ok: false, words: ONE_OFF_SPLIT_WORDS });
  // Not a day of it: a Tuesday; a removed day; past its end; before its start.
  const notOn = (day: string) => ({ ok: false, words: notPlannedDayWords('Morning Swim', day) });
  assert.deepEqual(splitDays(SWIM, { day: '2027-03-02', reach: 'day' }, ONCE_AT_7, []), notOn('2027-03-02'));
  assert.deepEqual(splitDays({ ...SWIM, removed_days: [day0(FRI)] }, { day: FRI, reach: 'after' }, SWIM_RULE, []), notOn(FRI));
  assert.deepEqual(splitDays({ ...SWIM, end_date: day0('2027-03-04') }, { day: FRI, reach: 'day' }, ONCE_AT_7, []), notOn(FRI));
  assert.deepEqual(splitDays({ ...SWIM, start_date: day0('2027-03-08') }, { day: FRI, reach: 'day' }, ONCE_AT_7, []), notOn(FRI));
  // Twice that day: a day of it cannot become one row.
  assert.deepEqual(splitDays({ ...SWIM, schedule_rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=7,19;BYMINUTE=0' }, { day: FRI, reach: 'day' }, ONCE_AT_7, []), { ok: false, words: splitTwiceWords('Morning Swim', FRI, 2) });
  // Every day after on its first day is the whole plan — the sheet writes the plan itself then (Alex, 2026-11-30); this day only there is one day.
  const whole = { ok: false, words: SPLIT_FIRST_DAY_WORDS('Morning Swim') };
  assert.deepEqual(splitDays(SWIM, { day: '2027-03-01', reach: 'after' }, SWIM_RULE, []), whole);
  assert.deepEqual(splitDays({ ...SWIM, start_date: day0('2027-03-02') }, { day: '2027-03-03', reach: 'after' }, SWIM_RULE, []), whole, 'from a Tuesday, it first falls on Wednesday the 3rd');
  assert.equal(splitDays(SWIM, { day: '2027-03-01', reach: 'day' }, ONCE_AT_7, []).ok, true);
  assert.equal(splitDays({ ...SWIM, start_date: null }, { day: '2027-03-01', reach: 'after' }, SWIM_RULE, []).ok, true, 'with no start, a day the sheet shows is never its first');
  // A rule that does not fall on the day — FREQUENCY's own words.
  const mondays = 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
  assert.deepEqual(splitDays(SWIM, { day: FRI, reach: 'after' }, mondays, []), { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS(frequencyWords(mondays, FRI), FRI) });
  assert.equal(FREQUENCY_SKIPS_DAY_WORDS(frequencyWords(mondays, FRI), FRI), "weekly · Mon does not fall on 2027-03-05 — this row's record and vendor sit on that day; pick a frequency that does");
  // A held day the new rule has no occurrence on — the rekey's words; nothing written.
  assert.deepEqual(splitDays(SWIM, { day: WED2, reach: 'after' }, 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=7;BYMINUTE=0;BYSECOND=0', [at('2027-03-12T07:00:00.000Z')]), { ok: false, words: "cannot move the routine's history: the new rule has no occurrence on 2027-03-12, where 1 row sits — keep that day in the rule, or clear those rows first" });
  // Pure — no database, no request, no clock — its days read through the day card's one reader and its moves through the rekey's one rule.
  const r = code(SPLIT_RULE);
  assert.doesNotMatch(r, /prisma|next\/server|Date\.now|new Date\(\)|expandBetween\(|expandForward\(/);
  assert.equal((r.match(/routineOccurrencesOn\(/g) ?? []).length, 2, 'the day, and through the end');
  assert.equal((r.match(/rekeyPlan\(/g) ?? []).length, 1, 'the carry: the rekey’s own rule, once');
});

// ── PART 1 · T3 THIS DAY ONLY · T4 THIS DAY AND EVERY DAY AFTER ─────────────

test('P1-T3 this day only: the day’s occurrence moves off the plan — the day among its removed days; the new routine a one-off on the day (its rule the one-off’s at the day’s clock, its start and end the day, no removed day); the day’s rows carried to its occurrence — moved with START, a row off the plan’s clock or on another day left', () => {
  const day = splitDays({ ...SWIM, removed_days: ['2027-03-12', day0('2027-03-03')] }, ask(FRI, 'day'), ONCE_AT_7, [at('2027-03-05T07:00:00.000Z'), at('2027-03-05T07:30:00.000Z'), at('2027-03-08T07:00:00.000Z')]);
  if (!day.ok) return assert.fail(day.words);
  assert.deepEqual(iso(day.instants), ['2027-03-05T07:00:00.000Z']);
  assert.deepEqual(day.plan, { removedDays: ['2027-03-03', FRI, '2027-03-12'] }, 'a set, in order, whatever form a day stood in');
  assert.deepEqual(day.target, { rule: ONCE_AT_7, startDate: FRI, endDate: FRI, removedDays: [] });
  assert.equal(day.dayAt.toISOString(), '2027-03-05T07:00:00.000Z');
  assert.deepEqual(pairs(day.carry), [['2027-03-05T07:00:00.000Z', '2027-03-05T07:00:00.000Z']], 'the day’s row, at its own instant; 07:30 is off the clock, the 8th another day');
  // START moved to 09:30: the one-off's rule at 09:30, and the day's row with it.
  const moved = splitDays(SWIM, ask(FRI, 'day'), 'FREQ=DAILY;COUNT=1;BYHOUR=9;BYMINUTE=30;BYSECOND=0', [at('2027-03-05T07:00:00.000Z')]);
  if (!moved.ok) return assert.fail(moved.words);
  assert.deepEqual([pairs(moved.carry), moved.dayAt.toISOString()], [[['2027-03-05T07:00:00.000Z', '2027-03-05T09:30:00.000Z']], '2027-03-05T09:30:00.000Z']);
  // Nothing held: nothing carried — the one-off still has its day's instant (an every-day vendor is given there).
  const bare = splitDays(SWIM, ask(FRI, 'day'), ONCE_AT_7, []);
  assert.ok(bare.ok && bare.carry.size === 0 && bare.dayAt.toISOString() === '2027-03-05T07:00:00.000Z');
});

test('P1-T4 this day and every day after, on a later day: the plan ends the day before; the copy from that day — the plan’s rule (or the change’s), its end the plan’s, its removed days those on or after the day; every occurrence from the day through the end (no end: the last day a row sits) moves; the rows on and after it carried — with START, to its new clock; a row before it, or off the clock, left', () => {
  const held = [at('2027-03-03T07:00:00.000Z'), at('2027-03-10T07:00:00.000Z'), at('2027-03-12T07:00:00.000Z'), at('2027-03-15T07:30:00.000Z')];
  const after = splitDays({ ...SWIM, removed_days: ['2027-03-03', '2027-03-17'] }, ask(WED2, 'after'), SWIM_RULE, held);
  if (!after.ok) return assert.fail(after.words);
  assert.deepEqual(iso(after.instants), ['2027-03-10T07:00:00.000Z', '2027-03-12T07:00:00.000Z', '2027-03-15T07:00:00.000Z'], 'through the 15th, the last day a row sits');
  assert.deepEqual(after.plan, { endDate: '2027-03-09' });
  assert.deepEqual(after.target, { rule: SWIM_RULE, startDate: WED2, endDate: null, removedDays: ['2027-03-17'] }, 'the removed days on or after the day');
  assert.deepEqual(pairs(after.carry), [['2027-03-10T07:00:00.000Z', '2027-03-10T07:00:00.000Z'], ['2027-03-12T07:00:00.000Z', '2027-03-12T07:00:00.000Z']], 'the 3rd before the day stays; 07:30 on the 15th is off the clock');
  // With an end: through it, and the copy keeps it.
  const ending = splitDays({ ...SWIM, end_date: day0('2027-03-15') }, ask(WED2, 'after'), SWIM_RULE, []);
  assert.ok(ending.ok && ending.target.endDate === '2027-03-15' && iso(ending.instants).length === 3);
  // START moved to 08:00 (the rule follows the clock): every carried row to the new clock on its own day.
  const at8 = splitDays(SWIM, ask(WED2, 'after'), 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=8;BYMINUTE=0;BYSECOND=0', held);
  if (!at8.ok) return assert.fail(at8.words);
  assert.deepEqual(pairs(at8.carry), [['2027-03-10T07:00:00.000Z', '2027-03-10T08:00:00.000Z'], ['2027-03-12T07:00:00.000Z', '2027-03-12T08:00:00.000Z']]);
  // FREQUENCY — Wednesdays from the 10th: a Wednesday row moves with it; the copy's rule is the change's.
  const weds = 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
  const freq = splitDays(SWIM, ask(WED2, 'after'), weds, [at('2027-03-10T07:00:00.000Z'), at('2027-03-17T07:00:00.000Z')]);
  assert.ok(freq.ok && freq.target.rule === weds && freq.carry.size === 2);
});

// ── PART 1 · T5 THE CHANGE, BY THE PATCHES' OWN RULES ───────────────────────

test('P1-T5 splitColumns: the new routine’s columns and its lines are the plan’s, the change on them — each field by the routines PATCH’s own rule or the line PATCH’s, in their words: START (the clock, a one-off’s rule at it, a copy’s rule following it; blank refused; an empty window refused), a charge’s role, LOCATION, CATEGORY and BUDGET by the money rule, TYPE, END; a line not the plan’s the defensive 404', () => {
  const columns = (a: SplitAsk, times = {}, lines = SWIM_LINES, row: SplitPlanRow = SWIM_ROW) => splitColumns(row, lines, a, times, changeCarriesMoney(a.change) ? BOOK : null);
  const ok = (r: ReturnType<typeof splitColumns>) => (r.ok ? r : assert.fail(`refused: ${r.words}`));
  // RECURRING's this day only: the plan's columns, the one-off's rule at its clock; its lines copied — the six columns, the money as it stands.
  const plain = ok(columns(ask(FRI, 'day')));
  assert.deepEqual(plain.routine, { role: 'place', start_time: clock('07:00'), end_time: clock('08:00'), location_class: 'homebase', place: null, money: { amount: null, coaCode: null }, schedule_rrule: ONCE_AT_7 }); // ROWPLACE-01 (2026-11-30): the plan's place carried — none here
  assert.deepEqual(plain.lines, [
    { from: 'swim-line', step_order: 0, activity: 'Morning Swim', money: { amount: '12.50', coaCode: '6400' }, duration_minutes: 60, time_of_day: null, items: null }, // ITEMS-01 (2026-12-01): and the line's own ITEMS, copied — none here
    { from: 'swim-towel', step_order: 1, activity: 'Towel Hire', money: { amount: null, coaCode: null }, duration_minutes: null, time_of_day: clock('07:05'), items: null }, // ITEMS-01 (2026-12-01): and the line's own ITEMS, copied — none here
  ]);
  // START: the clock — a one-off at it; on every day after, the plan's rule following it (ROUTINE-02b's withClock).
  const start = ask(FRI, 'day', { to: 'routine', body: { start_time: '09:30' } });
  assert.deepEqual([ok(columns(start, { start: clock('09:30') })).routine.start_time, ok(columns(start, { start: clock('09:30') })).routine.schedule_rrule], [clock('09:30'), 'FREQ=DAILY;COUNT=1;BYHOUR=9;BYMINUTE=30;BYSECOND=0']);
  assert.equal(ok(columns(ask(WED2, 'after', { to: 'routine', body: { start_time: '06:45' } }), { start: clock('06:45') })).routine.schedule_rrule, 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=6;BYMINUTE=45;BYSECOND=0');
  assert.deepEqual(columns(start, { start: null }), { ok: false, status: 400, field: 'start_time', words: START_TIME_REQUIRED_WORDS }, 'a blank start time: the PATCH’s words');
  assert.deepEqual(columns(start, { start: clock('08:00') }), { ok: false, status: 400, field: 'end_time', words: EMPTY_WINDOW_WORDS }, 'a start at its end: an empty window');
  // A charge's START cleared: role all day — no window, the one-off at ALL_DAY_CLOCK.
  const charge = ok(columns(ask(FRI, 'day', { to: 'routine', body: { role: 'all_day' } })));
  assert.deepEqual([charge.routine.role, charge.routine.start_time, charge.routine.end_time, charge.routine.schedule_rrule], ['all_day', null, null, 'FREQ=DAILY;COUNT=1;BYHOUR=0;BYMINUTE=0;BYSECOND=0']);
  assert.deepEqual(columns(ask(FRI, 'day', { to: 'routine', body: { role: 'noon' } })).ok, false, 'a role not one of the six — roleInput’s words');
  // LOCATION, by its one rule.
  assert.equal(ok(columns(ask(FRI, 'day', { to: 'routine', body: { location_class: 'travel' } }))).routine.location_class, 'travel');
  assert.equal(columns(ask(FRI, 'day', { to: 'routine', body: { location_class: 'orbit' } })).ok, false);
  // CATEGORY and BUDGET on the line, by the money rule against the plan's book; a code the book lacks, the rule's words.
  const cat = ok(columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { coa_code: '6450' } })));
  assert.deepEqual(cat.lines[0].money, { amount: '12.50', coaCode: '6450' });
  assert.deepEqual(cat.lines[1], plain.lines[1], 'the other line, as it stood');
  assert.deepEqual(ok(columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { budget_amount: '15.00' } }))).lines[0].money, { amount: '15.00', coaCode: '6400' });
  const lacking = columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { coa_code: '6999' } }));
  assert.ok(!lacking.ok && lacking.status === 400 && lacking.field === 'coa_code');
  assert.throws(() => splitColumns(SWIM_ROW, SWIM_LINES, ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { coa_code: '6450' } }), {}, null), /carries money and no book was read for it/);
  // TYPE — the line's activity, by the line PATCH's rule; END — its minutes.
  assert.equal(ok(columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { activity: '  Sea   Swim ' } }))).lines[0].activity, 'Sea   Swim');
  assert.deepEqual(columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { activity: '   ' } })), { ok: false, status: 400, field: 'activity', words: 'activity cannot be empty' });
  assert.deepEqual(columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { activity: 'x'.repeat(201) } })), { ok: false, status: 400, field: 'activity', words: 'activity exceeds 200 characters' });
  assert.equal(ok(columns(ask(FRI, 'day', { to: 'minutes', lineId: 'swim-line', minutes: 45 }))).lines[0].duration_minutes, 45);
  assert.equal(ok(columns(ask(FRI, 'day', { to: 'line', lineId: 'swim-line', body: { duration_minutes: null } }))).lines[0].duration_minutes, null);
  assert.deepEqual(columns(ask(FRI, 'day', { to: 'minutes', lineId: 'swim-line', minutes: -5 })), { ok: false, status: 400, field: 'duration_minutes', words: 'must be a non-negative integer' });
  // A line not among the plan's active lines: the defensive 404.
  assert.deepEqual(columns(ask(FRI, 'day', { to: 'minutes', lineId: 'another-plans-line', minutes: 45 })), { ok: false, status: 404, field: 'split', words: 'Not found' });
  // FREQUENCY on every day after: the routines PATCH's own compile, at the clock — a rule naming another clock refused in its words.
  assert.equal(ok(columns(ask(WED2, 'after', { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=WE' } }))).routine.schedule_rrule, 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=7;BYMINUTE=0', 'the compile appends the clock to a rule naming none');
  const disagree = columns(ask(WED2, 'after', { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=9;BYMINUTE=0' } }));
  assert.ok(!disagree.ok && disagree.field === 'schedule_rrule' && /BYHOUR\/BYMINUTE/.test(disagree.words));
  // END cleared on a plan with no line of its own: a copy that repeats needs its end (the PATCH's words); a one-off's window is its day.
  const endless = { to: 'routine', body: { end_time: null } } as const;
  assert.deepEqual(columns(ask(WED2, 'after', endless), { end: null }, []), { ok: false, status: 400, field: 'end_time', words: END_TIME_REQUIRED_WORDS });
  assert.equal(ok(columns(ask(FRI, 'day', endless), { end: null }, [])).routine.end_time, null);
  // The money rule is asked for only when the change carries money.
  assert.deepEqual([changeCarriesMoney(null), changeCarriesMoney({ to: 'minutes', lineId: 'x', minutes: 1 }), changeCarriesMoney({ to: 'routine', body: { start_time: '09:30' } }), changeCarriesMoney({ to: 'line', lineId: 'x', body: { budget_amount: '1' } })], [false, false, false, true]);
});

// ── PART 1 · T6 THE LINE PATCH'S TWO RULES, MOVED · T7 THE COMPLETIONS' CARRY ─

test('P1-T6 the line PATCH’s activity and minutes rules live in routineInput.ts, word for word and in their order (Alex, 2026-11-30); the line PATCH calls them and keeps no copy; the split reads the same', () => {
  assert.deepEqual([lineActivityInput('  Sea Swim '), lineActivityInput(''), lineActivityInput('   '), lineActivityInput(7), lineActivityInput('x'.repeat(200)).hasOwnProperty('value'), lineActivityInput('x'.repeat(201))], [
    { value: 'Sea Swim' }, { error: { field: 'activity', message: 'activity cannot be empty' } }, { error: { field: 'activity', message: 'activity cannot be empty' } }, { error: { field: 'activity', message: 'activity cannot be empty' } }, true, { error: { field: 'activity', message: 'activity exceeds 200 characters' } },
  ]);
  assert.deepEqual([lineMinutesInput(null), lineMinutesInput(''), lineMinutesInput(45), lineMinutesInput('90'), lineMinutesInput(0), lineMinutesInput(-1), lineMinutesInput(1.5), lineMinutesInput('x')], [
    { value: null }, { value: null }, { value: 45 }, { value: 90 }, { value: 0 },
    { error: { field: 'duration_minutes', message: 'must be a non-negative integer' } }, { error: { field: 'duration_minutes', message: 'must be a non-negative integer' } }, { error: { field: 'duration_minutes', message: 'must be a non-negative integer' } },
  ]);
  const line = code(LINE_ROUTE);
  assert.match(line, /if \(body\.activity !== undefined\) \{\n\s*const a = lineActivityInput\(body\.activity\);\n\s*if \('error' in a\) return NextResponse\.json\(\{ error: 'Validation', \.\.\.a\.error \}, \{ status: 400 \}\);\n\s*data\.activity = a\.value;\n\s*\}/);
  assert.match(line, /if \(body\.duration_minutes !== undefined\) \{\n\s*const m = lineMinutesInput\(body\.duration_minutes\);\n\s*if \('error' in m\) return NextResponse\.json\(\{ error: 'Validation', \.\.\.m\.error \}, \{ status: 400 \}\);\n\s*data\.duration_minutes = m\.value;\n\s*\}/);
  assert.doesNotMatch(line, /'activity cannot be empty'|'activity exceeds 200 characters'|Number\(body\.duration_minutes\)|body\.duration_minutes === null/, 'no copy of either rule left in the route (sub_activity keeps its own words)');
  assert.equal((line.match(/must be a non-negative integer/g) ?? []).length, 1, 'the words stay once — step_order’s own rule');
  assert.ok(line.indexOf('lineActivityInput(') < line.indexOf('lineMinutesInput(') && line.indexOf('lineMinutesInput(') < line.indexOf('editedPlanMoney('), 'the order stands: the activity, the minutes, the money');
  assert.match(code(SPLIT_RULE), /import \{ lineActivityInput, lineMinutesInput \} from '\.\/routineInput';/);
});

test('P1-T7 carryCompletions — the completions’ one writer carries the plan’s completions at the carried instants to the new routine: routine_id and expected_at, each read then updated, in the caller’s transaction; each routine’s last_completed_at its latest completion’s again; nothing created or deleted; the rows before → after answered', async () => {
  const calls: { readonly op: string; readonly args: unknown }[] = [];
  const done = { id: 'c-fri', routine_id: 'swim', user_id: 'u-1', expected_at: at('2027-03-05T07:00:00.000Z'), completed_at: at('2027-03-05T07:50:00.000Z'), delta_minutes: 50, notes: null, created_at: at('2027-03-05T07:50:00.000Z') };
  const tx = {
    operations_routine_completions: {
      findMany: async (args: unknown) => { calls.push({ op: 'completions.findMany', args }); return [done]; },
      update: async (args: { data: Record<string, unknown> }) => { calls.push({ op: 'completions.update', args }); return { ...done, ...args.data }; },
      findFirst: async (args: { where: { routine_id: string } }) => { calls.push({ op: 'completions.findFirst', args }); return args.where.routine_id === 'swim-0305' ? { completed_at: done.completed_at } : null; },
    },
    operations_routines: { update: async (args: unknown) => { calls.push({ op: 'routines.update', args }); return {}; } },
  } as unknown as Parameters<typeof carryCompletions>[0];
  const carry = new Map([[at('2027-03-05T07:00:00.000Z').getTime(), at('2027-03-05T09:30:00.000Z')]]);
  const carried = await carryCompletions(tx, { userId: 'u-1', from: 'swim', to: 'swim-0305', carry });
  assert.deepEqual(calls.map((c) => c.op), ['completions.findMany', 'completions.update', 'completions.findFirst', 'routines.update', 'completions.findFirst', 'routines.update']);
  assert.deepEqual(calls[0].args, { where: { routine_id: 'swim', user_id: 'u-1', expected_at: { in: [at('2027-03-05T07:00:00.000Z')] } } });
  assert.deepEqual(calls[1].args, { where: { id: 'c-fri' }, data: { routine_id: 'swim-0305', expected_at: at('2027-03-05T09:30:00.000Z') } });
  assert.deepEqual([calls[3].args, calls[5].args], [{ where: { id: 'swim', user_id: 'u-1' }, data: { last_completed_at: null } }, { where: { id: 'swim-0305', user_id: 'u-1' }, data: { last_completed_at: done.completed_at } }]);
  assert.deepEqual(carried, [{ before: done, after: { ...done, routine_id: 'swim-0305', expected_at: at('2027-03-05T09:30:00.000Z') } }]);
  // Nothing at the carried instants: nothing written.
  const quiet: { op: string }[] = [];
  const empty = { operations_routine_completions: { findMany: async () => { quiet.push({ op: 'findMany' }); return []; } }, operations_routines: { update: async () => { quiet.push({ op: 'update' }); return {}; } } } as unknown as Parameters<typeof carryCompletions>[0];
  assert.deepEqual([await carryCompletions(empty, { userId: 'u-1', from: 'swim', to: 'n', carry }), quiet.map((q) => q.op)], [[], ['findMany']]);
  // The one writer: the carry is its update; it creates and deletes nothing; the routes write no completion.
  const w = code(COMPLETION);
  const carryFn = w.slice(w.indexOf('export async function carryCompletions('), w.indexOf('export async function lockRoutine('));
  assert.doesNotMatch(carryFn, /\.create\(|\.delete\(|\.deleteMany\(|consecutive_/);
  assert.doesNotMatch(code(ROUTE), /operations_routine_completions\.(delete|deleteMany|update|updateMany|create)\(/);
});

// ── PART 1 · T8 THE ROUTINES PATCH'S SPLIT, READ AS TEXT ────────────────────

test('P1-T8 the routines PATCH’s split, read as text — the gates first, in their order; the body the split alone, read exactly; the change’s times by the PATCH’s own rule before the transaction; ONE transaction, the plan locked first; every read and check before the first write; a linked day 409, nothing written; the new routine’s columns each named; the carry; nothing deleted; audited before → after', () => {
  const route = code(ROUTE);
  const patch = route.slice(route.indexOf('export async function PATCH('), route.indexOf('export async function DELETE('));
  const block = patch.slice(patch.indexOf("if ('split' in body) {"), patch.indexOf("if ('entity_id' in body) {"));
  const tx = block.slice(block.indexOf('const split = () => prisma.$transaction(async (tx) => {'), block.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  // The gates, in their order — the cookie, the user, the routine by id AND the caller, else 404 — then the remove, the split, the book move.
  const gates = [
    'const userEmail = await getVerifiedEmail();', "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });", "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
    'const existing = await loadAuthorizedRoutine(id, user.id);', "if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });", "if ('remove' in body) {", "if ('split' in body) {", "if ('entity_id' in body) {",
  ].map((t) => patch.indexOf(t));
  assert.ok(gates.every((p, i) => p >= 0 && (i === 0 || p > gates[i - 1])), `the gates, the remove, the split, the move: ${gates.join(' < ')}`);
  // The body: the split alone, read exactly; the change's times by the PATCH's own rule — all before the transaction opens.
  assert.ok(block.includes("if (Object.keys(body).length !== 1) return NextResponse.json({ error: 'Validation', field: 'split', message: SPLIT_ALONE_WORDS }, { status: 400 });"));
  assert.ok(block.includes("const read = readSplit((body as { split?: unknown }).split);") && block.includes("if (!read.ok) return NextResponse.json({ error: 'Validation', field: 'split', message: read.words }, { status: 400 });"));
  assert.ok(block.includes("const r = parseTimeOrNull(ask.change.body.start_time, 'start_time'); if (r.error) return r.error; times.start = r.value;") && block.includes("const r = parseTimeOrNull(ask.change.body.end_time, 'end_time'); if (r.error) return r.error; times.end = r.value;"));
  for (const before of ['Object.keys(body).length !== 1', 'readSplit(', 'parseTimeOrNull(']) assert.ok(block.indexOf(before) < block.indexOf('$transaction('), `${before} before the transaction`);
  // ONE transaction; the plan locked before anything is read in it, read again by id AND the caller; nothing past it inside.
  assert.equal((block.match(/\$transaction\(/g) ?? []).length, 1);
  assert.match(tx, /^const split = \(\) => prisma\.\$transaction\(async \(tx\) => \{\s*await lockRoutine\(tx, id, user\.id\);\s*const plan = await tx\.operations_routines\.findFirst\(\{ where: \{ id, user_id: user\.id \} \}\);/);
  assert.doesNotMatch(tx.slice(tx.indexOf('async (tx) =>')), /\bprisma\./, 'inside the transaction, nothing past it');
  // Every read and check before the first write: the change on the columns, the split's plan, the linked posting, the name, the rows read.
  const firstWrite = tx.search(/\.(create|update|updateMany|upsert|delete|deleteMany)\(/);
  for (const check of [
    'const columns = splitColumns(plan, lines, ask, times, book);', 'if (!columns.ok) throw new SplitRefused(columns.status, columns.field, columns.words);',
    'const parted = splitDays(plan, ask, columns.routine.schedule_rrule, held);', "if (!parted.ok) throw new SplitRefused(400, 'split', parted.words);",
    "const linked = await tx.planned_item_links.findMany({ where: { user_id: user.id, OR: linkOr, target_instant: { in: [...parted.instants] } }, select: { target_instant: true } });",
    "if (linked.length > 0) throw new SplitRefused(409, 'split', DAY_LINKED_WORDS(linkedDaysOf(linked.map((l) => l.target_instant as Date), plan.timezone)));",
    "if (await tx.operations_routines.findFirst({ where: { user_id: user.id, name }, select: { id: true } })) throw new SplitRefused(409, 'name', 'a routine with this name already exists', 'Duplicate');",
    'const records = await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: { in: carriedFrom } } });',
    'const vendorRows = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: { in: carriedFrom } } });',
    'const everyDay = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: null } });',
  ]) assert.ok(tx.indexOf(check) >= 0 && tx.indexOf(check) < firstWrite, check);
  // Every read in it names the caller; the book read only when the change carries money, inside it.
  for (const m of tx.matchAll(/tx\.(\w+)\.(findFirst|findMany)\(\{ where: \{ ([^\n]*)/g)) assert.ok(m[3].includes('user_id: user.id'), `${m[1]}.${m[2]} names the caller`);
  assert.ok(tx.includes('const book = changeCarriesMoney(ask.change) ? await loadPlanBook(tx, user.id, plan.entity_id) : null;'));
  // The writes, in their order: the new routine, its lines, the records, the vendor rows, the vendors given, the completions (their one writer), the plan.
  const order = ['const created = await tx.operations_routines.create({', 'const copy = await tx.operations_routine_steps.create({', 'const after = await tx.operations_stop_records.update({', 'const after = await tx.planned_item_vendors.update({', 'const row = await tx.planned_item_vendors.create({', 'const completions = await carryCompletions(tx, { userId: user.id, from: id, to: created.id, carry: parted.carry });', 'const routine = await tx.operations_routines.update({ where: { id }, data: { ...change, next_due_at: next } });'];
  assert.equal(firstWrite, tx.indexOf(order[0]) + 'const created = await tx.operations_routines'.length, 'the first write is the new routine');
  let last = -1;
  for (const step of order) { const p = tx.indexOf(step); assert.ok(p > last, step); last = p; }
  // The new routine: the plan's own columns, each named — the change on its own; none copied in silence.
  const create = tx.slice(tx.indexOf('const created = await tx.operations_routines.create({'), tx.indexOf('const lineMap'));
  for (const column of ['user_id: user.id', 'entity_id: plan.entity_id', 'name,', 'description: plan.description', 'schedule_rrule: target.rule', 'timezone: plan.timezone', 'next_due_at: expandForward(target.rule, plan.timezone, now, 1, target.removedDays, scheduleAnchor(asDate(target.startDate))', 'ideal_time_label: plan.ideal_time_label', 'fail_threshold_minutes: plan.fail_threshold_minutes', 'start_date: asDate(target.startDate)', 'end_date: target.endDate === null ? null : asDate(target.endDate)', 'removed_days: target.removedDays.map(asDate)', 'covers_from: null, covers_to: null', 'start_time: columns.routine.start_time', 'end_time: columns.routine.end_time', 'location: plan.location', 'latitude: plan.latitude', 'longitude: plan.longitude', 'is_active: plan.is_active', 'budget_amount: columns.routine.money.amount', 'coa_code: columns.routine.money.coaCode', 'role: columns.routine.role', 'location_class: columns.routine.location_class', 'created_by: userEmail']) assert.ok(create.includes(column), column);
  assert.ok(tx.includes('const copy = await tx.operations_routine_steps.create({ data: { routine_id: created.id, user_id: user.id, entity_id: plan.entity_id, step_order: l.step_order, activity: l.activity, budget_amount: l.money.amount, coa_code: l.money.coaCode, duration_minutes: l.duration_minutes, time_of_day: l.time_of_day, items: l.items, created_by: userEmail } });'), 'its lines: the seven columns copied'); // ITEMS-01 (2026-12-01): and the line's own ITEMS — `time_of_day: l.time_of_day, created_by: userEmail } });`, the six columns, until then
  // The carry: line to line, at the new instant; a record and a vendor row re-pointed, nothing else.
  assert.ok(tx.includes('const after = await tx.operations_stop_records.update({ where: { id: r.id }, data: { routine_id: r.routine_id === null ? null : created.id, step_id: r.step_id === null ? null : lineOf(r.step_id), occurrence_at: carryOf(r.occurrence_at) } });'));
  assert.ok(tx.includes('const givenAt = ask.reach === \'day\' ? parted.dayAt : null;'), 'an every-day vendor: its own row on the day, or an every-day row');
  // The plan: the day among its removed days, or its end the day before — next_due_at read again.
  assert.ok(tx.includes("const change = 'removedDays' in parted.plan ? { removed_days: parted.plan.removedDays.map(asDate) } : { end_date: asDate(parted.plan.endDate) };"));
  assert.ok(tx.includes('const next = expandForward(plan.schedule_rrule, plan.timezone, now, 1, removedDays, scheduleAnchor(plan.start_date), endDate)[0] ?? null;'));
  // Nothing deleted, no link written, no completion written by the route itself.
  assert.doesNotMatch(block, /\.(delete|deleteMany)\(|planned_item_links\.(create|update|updateMany|delete|deleteMany)\(|operations_routine_completions\.(create|update|delete)/);
  // A refusal said as its route words; the name's race in the routines POST's words.
  assert.ok(block.includes("if (error instanceof SplitRefused) return error.status === 404 ? NextResponse.json({ error: 'Not found' }, { status: 404 }) : NextResponse.json({ error: error.label, field: error.field, message: error.words }, { status: error.status });"));
  assert.ok(block.includes("if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return NextResponse.json({ error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' }, { status: 409 });"));
  // Audited after the commit: the plan before → after, every carried row before → after; the new routine as created.
  const audit = block.slice(block.indexOf('let carried:'));
  assert.equal((audit.match(/await writeAuditLog\(/g) ?? []).length, 2);
  assert.ok(audit.includes("payload: { before: existing, after: carried.routine, metadata: { split: { day: ask.day, reach: ask.reach, change: ask.change }, routine_id: carried.created.id, records: carried.records, vendor_rows: carried.vendorRows, vendors_given: carried.given, completions: carried.completions } },"));
  assert.ok(audit.includes("action: { type: 'operations_routine_created',") && audit.includes('payload: { after: carried.created, metadata: { split_from: id, day: ask.day, reach: ask.reach, lines: carried.lines } },'));
  assert.ok(audit.indexOf('carried = await split();') < audit.indexOf('await writeAuditLog('), 'after the commit');
  // The DELETE and the PATCH stand where the registry cites them.
  assert.match(route.split('\n')[187], /^export async function PATCH\(/);
  assert.match(route.split('\n')[944], /^export async function DELETE\(/);
});

// ── PART 1 · T9 THE VENDOR LAW'S FIFTH AND SIXTH EXCEPTIONS ─────────────────

test('P1-T9 the vendor law, edited in place (11,254 lines): SIX exceptions; the split’s carry — an update by id of routine_id, step_id and occurrence_at — and its give — a create of the every-day row’s vendor_id and items (VIA-01, 2026-11-30: and its booked_via_id) — each pinned on the rekey’s line, each once in the route and inside the split’s transaction; the check counts them; the ✔ line names them', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its 11,254 lines');
  assert.match(comments(LAW), /through a relation\. SIX exceptions, each pinned to its shape:/);
  assert.match(comments(LAW), /ROW-02 \(Alex, 2026-11-29 — "there should also be the ability to delete all recurring moving forward, like how apple calendars has for recurring events"; these exceptions his yes, HARD GATE 1, 2026-11-30\): a day of a repeating plan is split off/);
  const shapeLine = lawLines.find((l) => l.startsWith('const PV_REKEY_WRITE = /'));
  if (shapeLine === undefined) return assert.fail('the rekey’s line');
  const shapeOf = (name: string): RegExp => { const head = `const ${name} = /`; const from = shapeLine.indexOf(head) + head.length; return new RegExp(shapeLine.slice(from, shapeLine.indexOf('/;', from))); };
  const CARRY = shapeOf('PV_SPLIT_CARRY');
  const GIVE = shapeOf('PV_SPLIT_GIVE');
  assert.equal(CARRY.source, String.raw`\.planned_item_vendors\.update\(\{ where: \{ id: v\.id \}, data: \{ routine_id: v\.routine_id === null \? null : created\.id, step_id: v\.step_id === null \? null : lineOf\(v\.step_id\), occurrence_at: carryOf\(v\.occurrence_at as Date\) \} \}\)`, 'routine_id, step_id and occurrence_at, by id, and nothing else');
  assert.equal(GIVE.source, String.raw`\.planned_item_vendors\.create\(\{ data: \{ user_id: user\.id, routine_id: e\.routine_id === null \? null : created\.id, step_id: e\.step_id === null \? null : lineOf\(e\.step_id\), occurrence_at: givenAt, vendor_id: e\.vendor_id, booked_via_id: e\.booked_via_id, items: e\.items, why: e\.why \} \}\)`, 'the every-day row’s vendor_id, booked_via_id, items and why, the caller, nothing else'); // PLANWHY-01 (2026-12-04): the give copies the every-day row's why beside them — `items: e\.items` last until then · VIA-01 (2026-11-30): the give copies the every-day row's booked via beside its vendor — `vendor_id: e\.vendor_id, items: e\.items` until then
  // Each once in the route, inside the split's transaction.
  const route = code(ROUTE);
  const open = route.indexOf('const split = () => prisma.$transaction(async (tx) => {');
  const shut = route.indexOf('let carried: Awaited<ReturnType<typeof split>>;');
  for (const shape of [CARRY, GIVE]) {
    assert.equal((route.match(new RegExp(shape.source, 'g')) ?? []).length, 1);
    assert.ok(route.search(shape) > open && route.search(shape) < shut, 'inside the split’s transaction');
  }
  // The route's planned_item_vendors writes: the rekey's, the move's, the remove's, the carry and the give — five, each in its shape.
  assert.deepEqual([...route.matchAll(/\.planned_item_vendors\s*\.\s*(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(/g)].map((m) => m[1]), ['deleteMany', 'update', 'create', 'update', 'update']);
  // The check counts them and holds them inside the split's transaction; the ✔ line names them.
  const law = code(LAW);
  assert.ok(law.includes("const carries = (src.match(new RegExp(PV_SPLIT_CARRY.source, 'g')) ?? []).length; const gives = (src.match(new RegExp(PV_SPLIT_GIVE.source, 'g')) ?? []).length;"));
  assert.ok(law.includes("pvWrites.length !== rekeys + moves + removes + carries + gives || pvWrites.some((m) => m[1] !== 'update' && m[1] !== 'deleteMany' && m[1] !== 'create') || pvWrites.filter((m) => m[1] === 'create').length !== gives"));
  assert.ok(law.includes("(and, inside a split of a plan’s day by the same route alone, a moved day’s own row carried to the new routine — routine_id, step_id and occurrence_at, by id — and the new routine’s line given the vendor, booked via (VIA-01), items and why (PLANWHY-01) of the plan’s every-day row, once each — ROW-02)")); // PLANWHY-01 (2026-12-04): the ✔ line names the why — 'given the vendor, booked via (VIA-01) and items' until then · VIA-01 (2026-11-30): the ✔ line names the booked via — 'given the vendor and items' until then
  // The link law unchanged: the route moves a link only in its rekey; the split reads links and writes none.
  assert.equal((route.match(/planned_item_links\.update\(\{ where: \{ id: l\.id \}, data: \{ target_instant: to \} \}\)/g) ?? []).length, 1);
});

// ── PART 2 — THE SHEET ASKS: THIS DAY ONLY, OR THIS DAY AND EVERY DAY AFTER ──

const SHEET_RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const WRITERS = 'src/components/workbench/operations/ledger/ledgerWrites.ts';
const MON = '2027-03-01'; // Morning Swim's first day — the first its rule falls on from its start
const WED = '2027-03-03';
/** A routine's clock as the database's @db.Time reads into JSON. */
const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
/** Morning Swim on the sheet — its rule and zone as above, 07:00 to 08:00, from Monday 2027-03-01, in the personal book. */
const swimPlan = (over: Partial<RoutinePlanInput>): RoutinePlanInput => ({
  id: 'swim', name: 'Morning Swim', scheduleRrule: SWIM_RULE, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [], startTime: timeJson('07:00'), endTime: timeJson('08:00'), role: 'place', ...over,
});
/** With a line of its own — 12.50 on Travel, 60 minutes; with none — the 12.50 on the routine itself. */
const WITH_LINE = swimPlan({ steps: [{ id: 'swim-line', stepOrder: 0, budgetAmount: 12.5, coaCode: '6400', durationMinutes: 60, timeOfDay: null }] });
const NO_LINE = swimPlan({ budgetAmount: 12.5, coaCode: '6400' });
type Sheet = ReturnType<typeof ledgerOf>;
/** Monday to Friday on the sheet, its clock the Friday before — every row ahead, nothing recorded, no vendor. */
const sheetOf = (plan: RoutinePlanInput): Sheet => {
  const built = buildRoutineBudgetLines([plan], MON, FRI);
  const opened = buildRoutineOpenLines([plan], MON, FRI);
  const words: RoutineWords = { name: plan.name, timezone: ZONE, steps: new Map(plan.steps.map((s): [string, { activity: string; timeOfDay: null }] => [s.id, { activity: plan.name, timeOfDay: null }])) };
  return ledgerOf({
    from: MON, to: FRI, now: at('2027-02-26T12:00:00.000Z'), records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], // HOST-03 (2026-12-18): the input says its hosted events — none here
    lineItems: new Map([...words.steps.keys()].map((id): [string, null] => [id, null])) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: new Map([[plan.id, words]]), roles: new Map([[plan.id, plan.role]]), locations: new Map([[plan.id, null]]), once: new Map([[plan.id, false]]), clocks: routineClocksOf([plan]),
    schedules: routineSchedulesOf([plan]), subAccounts: [], minutes: planMinutesOf([plan]), vendors: [], places: new Map([[plan.id, null]]) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */,
    accounts: [{ entityId: 'P', code: '6400', name: 'Travel' }, { entityId: 'P', code: '6450', name: 'Ferries' }], books: [{ id: 'P', entityType: 'personal' }],
  });
};
const SWIM_SHEET = sheetOf(WITH_LINE);
const BARE_SHEET = sheetOf(NO_LINE);
/** Morning Swim's row on a day, and its plan entry. */
const swimOn = (sheetIn: Sheet, day: string): { readonly row: LedgerSheetRow; readonly plan: LedgerEditingPlan } => {
  const row = sheetIn.sheet.find((r) => r.description === 'Morning Swim' && r.day === day) ?? assert.fail(`no Morning Swim row on ${day}`);
  const plan = sheetIn.editing[row.key];
  if (!plan.plan) return assert.fail(`${row.key} has no plan`);
  return { row, plan };
};
const split = (day: string, reach: 'day' | 'after', change: DaySplitChange | null): PlanCellWrite => ({ to: 'split', routineId: 'swim', day, reach, change });
const QUESTION = (day: string): string => CHANGE_DAY_QUESTION('Morning Swim', day, 'Morning Swim');
/** The six's answers on a day that is not the first: this day only, then this day and every day after — each the split, the change on it. */
const bothSplits = (day: string, change: DaySplitChange): DayCellAsk => ({
  ok: true, question: QUESTION(day), answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split(day, 'day', change) }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: split(day, 'after', change) }],
});
/** Each of the six with a value it takes, and the change it makes on a plan with its line. */
const LINED: readonly (readonly [TypedColumn, string, DaySplitChange])[] = [
  ['start', '09:30', { to: 'routine', body: { start_time: '09:30' } }],
  ['end', '08:30', { to: 'minutes', lineId: 'swim-line', minutes: 90 }],
  ['location', 'travel', { to: 'routine', body: { location_class: 'travel' } }],
  ['accountName', '6450', { to: 'line', lineId: 'swim-line', body: { coa_code: '6450' } }],
  ['subAccountName', 'Lap Swim', { to: 'line', lineId: 'swim-line', body: { activity: 'Lap Swim' } }],
  ['budget', '14.25', { to: 'line', lineId: 'swim-line', body: { budget_amount: '14.25' } }],
];
const answersOf = (row: LedgerSheetRow, plan: LedgerEditingPlan, column: TypedColumn, typed: string) => {
  const said = dayCellAsk(row, plan, column, typed);
  if (said === null || !said.ok) return assert.fail(`${column} ${JSON.stringify(typed)} asked nothing`);
  return said.answers;
};
type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** A stand-in fetch (row01.test.ts's): every request recorded, each answered in turn from the queue handed in — and every answer queued is asked for. */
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

// ── PART 2 · T1 THE SIX ASK, THEIR VALUE READ FIRST ─────────────────────────

test('P2-T1 on a day of a repeating plan START, END, LOCATION, CATEGORY, TYPE and BUDGET each ask — the typed value read first, as on a one-off (planCellWrite’s own reading; a refusal said, nothing asked), then this day only or this day and every day after, each the routines PATCH’s split with the cell’s own write as its change, its name dropped — exactly the body the route reads', () => {
  assert.equal(QUESTION(FRI), 'Morning Swim on 2027-03-05 is a day of the plan "Morning Swim" — change this day only, or this day and every day after?');
  assert.deepEqual([...DAY_CELLS].map((c) => headWordOf(c)), ['Start Time', 'End Time', 'City', 'State / Province', 'Country', 'Location Context', 'Category', 'Subcategory', 'Budgeted Cost']); // ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY ask too — the row's own place; the six until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // With its line: START and LOCATION the routine's; END the line's minutes (its length from START — 07:00 to 08:30); CATEGORY, TYPE and BUDGET the line's.
  const fri = swimOn(SWIM_SHEET, FRI);
  for (const [column, typed, change] of LINED) assert.deepEqual(dayCellAsk(fri.row, fri.plan, column, typed), bothSplits(FRI, change), column);
  // With no line: each the routine's own field — END its end_time.
  const bare = swimOn(BARE_SHEET, FRI);
  const unlined: readonly (readonly [TypedColumn, string, DaySplitChange])[] = [
    ['start', '09:30', { to: 'routine', body: { start_time: '09:30' } }], ['end', '08:30', { to: 'routine', body: { end_time: '08:30' } }], ['location', 'travel', { to: 'routine', body: { location_class: 'travel' } }],
    ['accountName', '6450', { to: 'routine', body: { coa_code: '6450' } }], ['budget', '14.25', { to: 'routine', body: { budget_amount: '14.25' } }],
  ];
  for (const [column, typed, change] of unlined) assert.deepEqual(dayCellAsk(bare.row, bare.plan, column, typed), bothSplits(FRI, change), `no line: ${column}`);
  // The cell's own write, its name dropped: START on a one-off renames it by its clock; the split names the new routine itself.
  assert.deepEqual(planCellWrite(fri.row, { ...fri.plan, once: true }, 'start', '09:30'), { ok: true, write: { to: 'routine', routineId: 'swim', body: { start_time: '09:30', name: 'Morning Swim · 2027-03-05 09:30' } } });
  // Read first: each refusal the one-off's own, in its words — nothing asked.
  const refusals: readonly (readonly [TypedColumn, string, string])[] = [
    ['start', 'nine', timeTypedWords('nine')], ['end', '07:00', END_AT_START_WORDS], ['end', 'late', timeTypedWords('late')], ['subAccountName', '   ', requiredWords('name')],
    ['subAccountName', 'L'.repeat(ONE_OFF_NAME_MAX + 1), NAME_LONG_WORDS], ['frequency', 'FREQ=WEEKLY;BYDAY=TU', FREQUENCY_SKIPS_DAY_WORDS(frequencyWords('FREQ=WEEKLY;BYDAY=TU;BYHOUR=7;BYMINUTE=0;BYSECOND=0', FRI), FRI)],
    ['frequency', 'weekly', frequencyUnreadWords('weekly')], ['frequency', '', requiredWords('frequency')],
  ];
  for (const [column, typed, words] of refusals) {
    assert.deepEqual(dayCellAsk(fri.row, fri.plan, column, typed), { ok: false, words }, `${column} ${JSON.stringify(typed)}`);
    assert.deepEqual(planCellWrite(fri.row, { ...fri.plan, once: true }, column, typed), { ok: false, words }, `${column}: the one-off's own refusal`);
  }
  // The route reads every split the sheet sends exactly as sent (splitDays.ts readSplit) — the sheet's change and the route's body are one shape.
  for (const [column, typed] of [...LINED, ...unlined.map(([c, t]) => [c, t] as const)]) {
    for (const a of answersOf(fri.row, fri.plan, column, typed)) {
      if (a.write.to !== 'split') return assert.fail(`${column} ${a.reach}: not the split`);
      assert.deepEqual(readSplit({ day: a.write.day, reach: a.write.reach, change: a.write.change }), { ok: true, ask: { day: a.write.day, reach: a.write.reach, change: a.write.change } }, `${column} ${a.reach}`);
    }
  }
});

// ── PART 2 · T2 THE TWO BUTTONS · RECURRING ALONE · FREQUENCY ALONE ─────────

test('P2-T2 the answers: each of the six two buttons — this day only, then this day and every day after; RECURRING to one-time asks this day only alone (the day split off, no change); FREQUENCY asks this day and every day after alone (its rule read at the row’s clock, on its day); a cell outside them, a one-off and a row with no plan ask nothing', () => {
  const fri = swimOn(SWIM_SHEET, FRI);
  for (const [column, typed] of LINED) assert.deepEqual(answersOf(fri.row, fri.plan, column, typed).map((a) => [a.reach, a.words]), [['day', 'this day only'], ['after', 'this day and every day after']], column);
  assert.deepEqual([CHANGE_DAY_WORDS, REMOVE_DAYS_AFTER_WORDS], ['this day only', 'this day and every day after']);
  // RECURRING: one-time is this day only — the day split off as its own one-off, nothing else changed.
  assert.deepEqual(dayCellAsk(fri.row, fri.plan, 'recurring', ONE_TIME_WORDS), { ok: true, question: QUESTION(FRI), answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split(FRI, 'day', null) }] });
  assert.equal(thrown(() => dayCellAsk(fri.row, fri.plan, 'recurring', RECURRING_WORDS)), 'ledger: Recurrence on a day of the plan "Morning Swim" — it is recurring; "recurring" changes nothing'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // FREQUENCY: the plan from this day on — its rule compiled at the row's clock and day, the routines PATCH's custom cadence.
  const fridays = 'FREQ=WEEKLY;BYDAY=FR;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
  assert.deepEqual(frequencyRuleOf('FREQ=WEEKLY;BYDAY=FR', '07:00', FRI), { ok: true, rule: fridays });
  const cadence: DaySplitChange = { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: fridays } };
  assert.deepEqual(dayCellAsk(fri.row, fri.plan, 'frequency', 'FREQ=WEEKLY;BYDAY=FR'), { ok: true, question: QUESTION(FRI), answers: [{ reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: split(FRI, 'after', cadence) }] });
  assert.deepEqual(readSplit({ day: FRI, reach: 'after', change: cadence }), { ok: true, ask: { day: FRI, reach: 'after', change: cadence } });
  // Nothing else asks: every other cell, a one-off's cells, a row with no plan.
  const asking: readonly TypedColumn[] = [...DAY_CELLS, 'recurring', 'frequency', 'description']; // ITEMS-01 (2026-12-01): and ITEMS — kept nowhere, on a plan with a line, they are the line's and ask which days (items01 P2-I3); the eight until then
  for (const column of TYPED_COLUMNS.filter((c) => !asking.includes(c))) assert.equal(dayCellAsk(fri.row, fri.plan, column, 'x'), null, column);
  assert.equal(dayCellAsk(fri.row, { ...fri.plan, once: true }, 'start', '09:30'), null, 'a one-off writes itself');
  assert.equal(dayCellAsk(fri.row, { plan: false, words: 'no plan line' }, 'start', '09:30'), null, 'no plan'); // ROWPLACE-01 (2026-11-30): the entry carries no trip — `trip: null` beside its words until then
});

// ── PART 2 · T3 THE PLAN'S FIRST DAY — EVERY DAY AFTER IS THE WHOLE PLAN ────

test('P2-T3 (re-pointed by TIDY-01, 2026-11-30: the first day it still has from its start, its removed days skipped — isPlanFirstDayOf, the routes’ one reading; the first its rule falls on, firstRuleDay, until then) on the plan’s first day — this day and every day after is the whole plan: the cell’s own write sent as it is, to the plan itself, the routine’s own fields too (Alex, 2026-11-30); this day only splits the day off as on any other; FREQUENCY changes the plan’s rule; the sheet’s first day is the route’s', () => {
  const mon = swimOn(SWIM_SHEET, MON);
  assert.equal(isPlanFirstDayOf(mon.plan, MON), true); // TIDY-01 (2026-11-30): asked of the day — `planFirstDayOf(mon.plan)` answered the day until then
  const from = (startDate: string | null) => [MON, WED, FRI].filter((d) => (startDate === null || d >= startDate) && isPlanFirstDayOf({ ...mon.plan, schedule: { ...mon.plan.schedule, startDate } }, d));
  assert.deepEqual([from('2027-02-27'), from('2027-03-02'), from(null)], [[MON], [WED], []], 'from a Saturday, Monday; from a Tuesday, Wednesday; with no start, none'); // TIDY-01 (2026-11-30): the plan's days the sheet shows (on or after its start) asked in turn — the day answered until then
  const wholes: readonly PlanCellWrite[] = [
    { to: 'routine', routineId: 'swim', body: { start_time: '09:30' } }, { to: 'minutes', lineId: 'swim-line', minutes: 90 }, { to: 'routine', routineId: 'swim', body: { location_class: 'travel' } },
    { to: 'line', lineId: 'swim-line', body: { coa_code: '6450' } }, { to: 'line', lineId: 'swim-line', body: { activity: 'Lap Swim' } }, { to: 'line', lineId: 'swim-line', body: { budget_amount: '14.25' } },
  ];
  LINED.forEach(([column, typed, change], i) => assert.deepEqual(dayCellAsk(mon.row, mon.plan, column, typed), {
    ok: true, question: QUESTION(MON), answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split(MON, 'day', change) }, { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: wholes[i] }],
  }, column));
  // With no line: the routine's own fields, to the routine.
  const bareMon = swimOn(BARE_SHEET, MON);
  assert.deepEqual(answersOf(bareMon.row, bareMon.plan, 'budget', '14.25')[1].write, { to: 'routine', routineId: 'swim', body: { budget_amount: '14.25' } });
  assert.deepEqual(answersOf(bareMon.row, bareMon.plan, 'end', '08:30')[1].write, { to: 'routine', routineId: 'swim', body: { end_time: '08:30' } });
  // FREQUENCY: the plan's own rule, from its first day; RECURRING: this day only, the first day split off.
  const mondays = 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
  assert.deepEqual(dayCellAsk(mon.row, mon.plan, 'frequency', 'FREQ=WEEKLY;BYDAY=MO'), { ok: true, question: QUESTION(MON), answers: [{ reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: { to: 'routine', routineId: 'swim', body: { cadence_mode: 'custom', custom_rrule: mondays } } }] });
  assert.deepEqual(dayCellAsk(mon.row, mon.plan, 'recurring', ONE_TIME_WORDS), { ok: true, question: QUESTION(MON), answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split(MON, 'day', null) }] });
  // Wednesday is not its first day: every day after is the split.
  const wed = swimOn(SWIM_SHEET, WED);
  assert.deepEqual(dayCellAsk(wed.row, wed.plan, 'start', '09:30'), bothSplits(WED, { to: 'routine', body: { start_time: '09:30' } }));
  // The sheet's first day is the route's: every day after is refused by name on it alone (splitDays, PART 1) — one way to write the whole plan, not two.
  for (const day of [MON, WED, FRI]) {
    const routeSays = splitDays(SWIM, { day, reach: 'after' }, SWIM_RULE, []);
    assert.equal(isPlanFirstDayOf(swimOn(SWIM_SHEET, day).plan, day), !routeSays.ok && routeSays.words === SPLIT_FIRST_DAY_WORDS('Morning Swim'), day);
  }
});

// ── PART 2 · T4 END DATE, ENTITY AND A NO-LINE TYPE — THE WHOLE PLAN'S ──────

test('P2-T4 END DATE, ENTITY and the TYPE of a plan with no line of its own are the whole plan’s — refused before any typing in REPEATING_WHOLE_WORDS, by their head words; COVERS FROM and COVERS TO as they were (REPEATING_ROW_WORDS), DATE in its own words; none of them asks — TYPE with no line is the frame’s error, thrown by name', () => {
  assert.equal(REPEATING_WHOLE_WORDS('Morning Swim', 'End Date'), 'a day of the plan "Morning Swim" — its End Date is the whole plan\'s; it is changed on Expenses'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const refusedOn = (sheetIn: Sheet, day: string): Record<string, string> => {
    const { row, plan } = swimOn(sheetIn, day);
    return Object.fromEntries(TYPED_COLUMNS.flatMap((c) => { const refusal = cellOpens(c, row, sheetIn.recording[row.key], plan).refusal; return refusal === null ? [] : [[c, refusal]]; }));
  };
  const rest = { date: REPEATING_DATE_WORDS('Morning Swim'), coversFrom: DAY_COVERS_WORDS, coversTo: DAY_COVERS_WORDS, description: ITEMS_CELL_NO_VENDOR_WORDS, instagramTag: TAG_NEEDS_VENDOR_WORDS, bookedVia: VIA_NEEDS_VENDOR_WORDS, bookedViaTag: VIA_TAG_NEEDS_VIA_WORDS, why: WHY_NEEDS_VENDOR_WORDS }; // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan: it covers its own day (DAY_COVERS_WORDS) — REPEATING_ROW_WORDS until then · VIA-01 (2026-11-30): BOOKED VIA needs the vendor first; its tag a booked via · PLANWHY-01 (2026-12-04): WHY needs the vendor first
  const whole = { endDate: REPEATING_WHOLE_WORDS('Morning Swim', 'End Date'), book: REPEATING_WHOLE_WORDS('Morning Swim', 'Entity') }; // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const { description: itemsRefused, ...lined } = rest; assert.equal(itemsRefused, ITEMS_CELL_NO_VENDOR_WORDS); assert.deepEqual(refusedOn(SWIM_SHEET, FRI), { ...lined, ...whole }, 'with its line: the six, RECURRING, FREQUENCY and ITEMS open with no refusal'); // ITEMS-01 (2026-12-01): ITEMS kept nowhere, on a plan with a line, are the line's — they open and ask which days; refused in ITEMS_CELL_NO_VENDOR_WORDS (`{ ...rest, ...whole }`) until then
  assert.deepEqual(refusedOn(BARE_SHEET, FRI), { ...rest, ...whole, subAccountName: REPEATING_WHOLE_WORDS('Morning Swim', 'Subcategory') }, 'with none: its TYPE is its name'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual([refusedOn(SWIM_SHEET, MON), refusedOn(BARE_SHEET, MON)], [refusedOn(SWIM_SHEET, FRI), refusedOn(BARE_SHEET, FRI)], 'the first day the same');
  // None asks; TYPE with no line never reaches the question (the frame asks the refusal first — P2-T7) and throws by name if it did.
  const fri = swimOn(SWIM_SHEET, FRI);
  for (const column of ['endDate', 'book', 'coversFrom', 'coversTo', 'date'] as const) assert.equal(dayCellAsk(fri.row, fri.plan, column, MON), null, column);
  const bare = swimOn(BARE_SHEET, FRI);
  assert.equal(thrown(() => dayCellAsk(bare.row, bare.plan, 'subAccountName', 'Lap Swim')), 'ledger: Subcategory on a day of the plan "Morning Swim" is its routine\'s name — the whole plan\'s (REPEATING_WHOLE_WORDS, refused before any typing); no such cell asks'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // In the source: the rule's one line — ROW-01's REPEATING_ROW_WORDS for COVERS alone now. RECUR-03 (2026-12-02): DAY_COVERS_WORDS for COVERS now.
  const rules = code(SHEET_RULES);
  assert.ok(rules.includes("if (!editing.once && (column === 'book' || column === 'endDate' || (column === 'subAccountName' && editing.lineId === null))) return { refusal: REPEATING_WHOLE_WORDS(editing.routineName, headWordOf(column)) }; if (!editing.once && (column === 'coversFrom' || column === 'coversTo')) return { refusal: DAY_COVERS_WORDS };")); // RECUR-03 (2026-12-02): COVERS on a day of a repeating plan says it covers its own day — REPEATING_ROW_WORDS(editing.routineName) until then
  assert.equal((rules.match(/REPEATING_ROW_WORDS\(editing\.routineName\)/g) ?? []).length, 3, 'ITEMS, BOOKED VIA and WHY on an every-day vendor'); // RECUR-03 (2026-12-02): two — COVERS says DAY_COVERS_WORDS; 3 until then · VIA-01 (2026-11-30): three — BOOKED VIA on an every-day vendor refused as ITEMS there is; 2 until then · PLANWHY-01 (2026-12-04): three — WHY on an every-day vendor refused as BOOKED VIA there is; 2 until then
});

// ── PART 2 · T5 EACH ANSWER'S WRITE, THROUGH ITS WRITER ─────────────────────

test('P2-T5 each answer’s write through its writer (cellSaves.ts saveDayCell): the split — the routines PATCH, { split: { day, reach, change } } alone (ledgerWrites.ts splitDay); on the first day every day after the cell’s own write — the routines PATCH or the line’s; refused, the route’s words; a request that never reached it, its words', async () => {
  const fri = swimOn(SWIM_SHEET, FRI);
  const mon = swimOn(SWIM_SHEET, MON);
  // Friday's START: this day only, then every day after — each the split.
  for (const a of answersOf(fri.row, fri.plan, 'start', '09:30')) {
    const run = await standIn([[200, { routine: { id: 'swim-new' } }]], () => saveDayCell(a.write));
    assert.deepEqual([run.result, ...run.sent], [{ ok: true }, { url: '/api/operations/routines/swim', method: 'PATCH', body: { split: { day: FRI, reach: a.reach, change: { to: 'routine', body: { start_time: '09:30' } } } } }], a.reach);
  }
  // RECURRING to one-time: the day split off, no change.
  const once = await standIn([[200, { routine: { id: 'swim-new' } }]], () => saveDayCell(answersOf(fri.row, fri.plan, 'recurring', ONE_TIME_WORDS)[0].write));
  assert.deepEqual(once.sent, [{ url: '/api/operations/routines/swim', method: 'PATCH', body: { split: { day: FRI, reach: 'day', change: null } } }]);
  // Monday's every day after: the cell's own write — START the routines PATCH; END the line's minutes; CATEGORY and TYPE the line's PATCH; FREQUENCY the plan's rule.
  const wholeSent = async (column: TypedColumn, typed: string): Promise<readonly unknown[]> => {
    const after = answersOf(mon.row, mon.plan, column, typed).find((a) => a.reach === 'after') ?? assert.fail(column);
    const run = await standIn([[200, {}]], () => saveDayCell(after.write));
    return [run.result, ...run.sent];
  };
  assert.deepEqual(await wholeSent('start', '09:30'), [{ ok: true }, { url: '/api/operations/routines/swim', method: 'PATCH', body: { start_time: '09:30' } }]);
  assert.deepEqual(await wholeSent('end', '08:30'), [{ ok: true }, { url: '/api/operations/routines/steps/swim-line', method: 'PATCH', body: { duration_minutes: 90 } }]);
  assert.deepEqual(await wholeSent('accountName', '6450'), [{ ok: true }, { url: '/api/operations/routines/steps/swim-line', method: 'PATCH', body: { coa_code: '6450' } }]);
  assert.deepEqual(await wholeSent('subAccountName', 'Lap Swim'), [{ ok: true }, { url: '/api/operations/routines/steps/swim-line', method: 'PATCH', body: { activity: 'Lap Swim' } }]);
  assert.deepEqual(await wholeSent('frequency', 'FREQ=WEEKLY;BYDAY=MO'), [{ ok: true }, { url: '/api/operations/routines/swim', method: 'PATCH', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=7;BYMINUTE=0;BYSECOND=0' } }]);
  // Refused: the route's words, said on the line — one request, nothing else sent.
  const refused = await standIn([[409, { error: 'Conflict', field: 'split', message: splitTwiceWords('Morning Swim', FRI, 2) }]], () => saveDayCell(split(FRI, 'day', null)));
  assert.deepEqual([refused.result, refused.sent.length], [{ ok: false, words: splitTwiceWords('Morning Swim', FRI, 2) }, 1]);
  // Never reached: the request's own words.
  const lost = await standIn([], () => saveDayCell(split(FRI, 'day', null)));
  assert.deepEqual(lost.result, { ok: false, words: 'the request did not reach the server: no answer queued for /api/operations/routines/swim' });
  // The writer itself: one request, the answer read the file's one way, nothing of it read back.
  const change: DaySplitChange = { to: 'line', lineId: 'swim-line', body: { budget_amount: '14.25' } };
  const direct = await standIn([[200, { routine: { id: 'swim-new' } }]], () => splitDay('swim', { day: WED, reach: 'after', change }));
  assert.deepEqual([direct.result, ...direct.sent], [{ ok: true, value: null }, { url: '/api/operations/routines/swim', method: 'PATCH', body: { split: { day: WED, reach: 'after', change } } }]);
  // In the source: the writer, its case, and the save that wraps it.
  assert.match(code(WRITERS), /export async function splitDay\(routineId: string, split: \{ readonly day: string; readonly reach: 'day' \| 'after'; readonly change: DaySplitChange \| null \}\): Promise<WriteAnswer<null>> \{\n\s*const answer = await send\('PATCH', `\/api\/operations\/routines\/\$\{routineId\}`, \{ split \}\);\n\s*if \(!answer\.ok\) return answer;\n\s*return \{ ok: true, value: null \};\n\}/);
  const saves = code(SAVES);
  assert.ok(saves.includes("case 'split': return savedOf(await splitDay(write.routineId, { day: write.day, reach: write.reach, change: write.change }));"));
  assert.match(saves, /export async function saveDayCell\(write: PlanCellWrite\): Promise<CellSave> \{\n\s*try \{\n\s*return await writePlan\(write\);\n\s*\} catch \(error\) \{\n\s*return \{ ok: false, words: wordsOf\(error\) \};\n\s*\}\n\}/);
});

// ── PART 2 · T6 THE ✕ ON THE FIRST DAY ASKS AND DELETES ─────────────────────

test('P2-T6 the ✕ on the plan’s first day: remove this day as ROW-01; this day and every day after asks again — the whole plan, in its own words (WHOLE_PLAN_QUESTION) — and, answered, deletes it through the routines DELETE as it stands; on a later day the ✕ is ROW-01’s, whole none', async () => {
  const del = (sheetIn: Sheet, day: string) => { const { row, plan } = swimOn(sheetIn, day); return rowDeleteOf(row, sheetIn.recording[row.key], plan); };
  assert.equal(WHOLE_PLAN_QUESTION('Morning Swim', MON), '"Morning Swim" starts on 2027-03-01 — this day and every day after is the whole plan: delete it, with every record and vendor it holds?');
  const first = del(SWIM_SHEET, MON);
  assert.deepEqual(first, { kind: 'day', routineId: 'swim', day: MON, question: deleteDayQuestion('Morning Swim', MON, 'Morning Swim'), whole: WHOLE_PLAN_QUESTION('Morning Swim', MON) });
  assert.deepEqual(del(BARE_SHEET, MON), first, 'with no line, the same');
  for (const day of [WED, FRI]) assert.deepEqual(del(SWIM_SHEET, day), { kind: 'day', routineId: 'swim', day, question: deleteDayQuestion('Morning Swim', day, 'Morning Swim'), whole: null }, day);
  if (first === null || first.kind !== 'day' || first.whole === null) return assert.fail('no first-day ✕');
  // remove this day on the first day: ROW-01's remove — the routines PATCH, the day alone.
  const one = await standIn([[200, { routine: { id: 'swim' }, removed: { day: MON, after: false, records: 0, vendor_rows: 0, completions: 0 } }]], () => deleteRow(first, false));
  assert.deepEqual([one.result, ...one.sent], [{ ok: true }, { url: '/api/operations/routines/swim', method: 'PATCH', body: { remove: { day: MON, after: false } } }]);
  // every day after, asked again and answered: the frame hands the routine's ✕ — the whole plan's question — to the one writer: the routines DELETE.
  const all = await standIn([[200, { ok: true }]], () => deleteRow({ kind: 'routine', routineId: first.routineId, question: first.whole as string }, false));
  assert.deepEqual([all.result, ...all.sent], [{ ok: true }, { url: '/api/operations/routines/swim', method: 'DELETE', body: null }]);
  // A later day: every day after is ROW-01's remove.
  const fri = del(SWIM_SHEET, FRI);
  if (fri === null) return assert.fail('no ✕ on Friday');
  const after = await standIn([[200, { routine: { id: 'swim' }, removed: { day: FRI, after: true, records: 0, vendor_rows: 0, completions: 0 } }]], () => deleteRow(fri, true));
  assert.deepEqual([after.result, ...after.sent], [{ ok: true }, { url: '/api/operations/routines/swim', method: 'PATCH', body: { remove: { day: FRI, after: true } } }]);
  // In the source: the frame's second stage — set before anything is deleted; the ✕'s target then the routine, its question the whole plan's; the ask row as it stood.
  const s = code(SECTION);
  const asked = s.slice(s.indexOf('const deleteAsked = async (row: LedgerSheetRow, after: boolean) => {'), s.indexOf('const openCell = async'));
  const stage = asked.indexOf("if (after && target.kind === 'day' && target.whole !== null) { setAsking({ key: row.key, refusal: null, whole: true }); return; }");
  assert.ok(stage > -1 && stage < asked.indexOf('const done = await deleteRow(target, after);'), 'asked again before any delete');
  assert.ok(s.includes("const deleteOf = (row: LedgerSheetRow): RowDelete | null => { const target = rowDeleteOf(row, recording[row.key], editing[row.key]); return asking !== null && asking.key === row.key && asking.whole === true && target !== null && target.kind === 'day' && target.whole !== null ? { kind: 'routine', routineId: target.routineId, question: target.whole } : target; };"));
  assert.ok(s.includes('const askDelete = (row: LedgerSheetRow) => setAsking({ key: row.key, refusal: null });'), 'a ✕ pressed again asks from the start');
  assert.ok(s.includes("{deleteOf(row)?.kind === 'day' ? <>") && s.includes('onClick={() => void deleteAsked(row, false)} data-ledger-delete-yes>{DELETE_WORDS}</button>'));
  // The DELETE is the routines DELETE as it stands — its writer unchanged.
  assert.match(code(WRITERS), /export async function deleteRoutine\(routineId: string\): Promise<WriteAnswer<null>> \{\n\s*const answer = await send\('DELETE', `\/api\/operations\/routines\/\$\{routineId\}`, undefined\);/);
});

// ── PART 2 · T7 THE SHEET'S FRAME, READ AS TEXT ─────────────────────────────

test('P2-T7 the sheet’s frame, read as text: on commit, after the rule’s refusal and WENT’s clear, a day of a repeating plan is asked (dayCellAsk) — refused, the words on the line and nothing sent; else the question on the open cell’s line, its answers as buttons, nothing written until one is pressed; an answer saves through saveDayCell — refused, the route’s words and the box open; accepted, closed and the day told; another cell or a keystroke closes the question', () => {
  const s = code(SECTION);
  const commit = s.slice(s.indexOf('const commit = (): Promise<boolean> => {'), s.indexOf('const answerDay = '));
  const order = [
    'const ruled = refusalOf(row, at.column);',
    "if (at.column === 'went' && typed === '') { setClearing(true); return Promise.resolve(false); }",
    'const day = dayCellAsk(row, editing[row.key], at.column, typed); if (day !== null) { if (!day.ok) { refusedRef.current = typed; setCellRefusal(day.words); } else setAsked(day); return Promise.resolve(false); }',
    "if (at.column === 'recurring') {",
    'const saved = await saveOf(row, at.column, typed);',
  ].map((line) => commit.indexOf(line));
  assert.ok(order.every((i) => i > -1), JSON.stringify(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'in that order — asked before any save');
  assert.match(s, /const answerDay = \(row: LedgerSheetRow, write: PlanCellWrite\) => \{\n\s*if \(savingRef\.current !== null\) return;\n\s*const run = \(async \(\): Promise<boolean> => \{\n\s*setCellRefusal\(null\);\n\s*const saved = await saveDayCell\(write\);\n\s*if \(!saved\.ok\) \{ refusedRef\.current = textRef\.current; setAsked\(null\); setCellRefusal\(saved\.words\); return false; \}\n\s*setOpenCell\(null\);\n\s*written\(row\.day\);\n\s*return true;\n\s*\}\)\(\);\n\s*savingRef\.current = run;\n\s*void run\.finally\(\(\) => \{ savingRef\.current = null; \}\);\n\s*\};/);
  assert.ok(s.includes('{asked !== null && <><span className="text-brand-red" data-ledger-day-question>{asked.question}</span>{asked.answers.map((a) => <button key={a.reach} type="button" className={chip} onClick={() => answerDay(row, a.write)} data-ledger-day-answer={a.reach}>{a.words}</button>)}</>}'));
  const line = s.slice(s.indexOf('{open !== null && open.key === row.key && ('), s.indexOf('data-ledger-delete-ask={row.key}'));
  assert.ok(line.includes('data-ledger-day-question'), 'on the open cell’s own line, beneath its row');
  assert.ok(s.includes('const [asked, setAsked] = useState<Extract<DayCellAsk, { readonly ok: true }> | null>(null);'));
  assert.ok(s.includes('setOpen(next); setText(opened); setCellRefusal(ruled); setClearing(false); setAsked(null);'), 'another cell, or none, closes it');
  assert.ok(s.includes('const typeInCell = (value: string) => { textRef.current = value; refusedRef.current = null; setText(value); setClearing(false); setAsked(null); };'), 'a keystroke closes it');
  assert.deepEqual([(s.match(/dayCellAsk\(/g) ?? []).length, (s.match(/saveDayCell\(/g) ?? []).length], [1, 1], 'asked once, saved by its one writer');
});

// ── PART 3 — EACH PERIOD'S TOTAL COUNTS ITS BOOKINGS' DAYS ───────────────────

const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const READS = 'src/components/workbench/operations/ledger/ledgerReads.ts';
/** Harbor Hostel — a booking: a one-off on Wednesday 2027-03-03 at 15:00, $100 on Travel, covering seven nights, 03-03 to 03-10. */
const HOSTEL = swimPlan({
  id: 'hostel', name: 'Harbor Hostel · 2027-03-03 15:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0', startDate: WED, endDate: WED, covers: { from: WED, to: '2027-03-10' },
  startTime: timeJson('15:00'), endTime: null, steps: [{ id: 'hostel-line', stepOrder: 0, budgetAmount: 100, coaCode: '6400', durationMinutes: null, timeOfDay: null }],
});
const PLANS: readonly RoutinePlanInput[] = [WITH_LINE, HOSTEL];
/** Each plan's words — its lines' activity the plan's own name, before its one-off tail ("Harbor Hostel · 2027-03-03 15:00" → "Harbor Hostel"). */
const PLAN_WORDS = new Map<string, RoutineWords>(PLANS.map((p): [string, RoutineWords] => [p.id, {
  name: p.name, timezone: ZONE, steps: new Map(p.steps.map((s): [string, { activity: string; timeOfDay: null }] => [s.id, { activity: p.name.split(' · ')[0], timeOfDay: null }])),
}]));
const COVERED = PLANS.filter((p) => p.covers !== null);
/** A period on the sheet — its rows by ledgerOf, as the answer builds them — and each booking's share of its days, as the answer carries it. */
const periodOf = (from: string, to: string): { readonly rows: readonly LedgerSheetRow[]; readonly bookings: readonly LedgerBookingShare[] } => {
  const built = buildRoutineBudgetLines([...PLANS], from, to);
  const opened = buildRoutineOpenLines([...PLANS], from, to);
  const ledger = ledgerOf({
    from, to, now: at('2027-02-26T12:00:00.000Z'), records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], // HOST-03 (2026-12-18): the input says its hosted events — none here
    lineItems: new Map([...PLAN_WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: PLAN_WORDS, roles: new Map(PLANS.map((p): [string, string] => [p.id, p.role])), locations: new Map(PLANS.map((p): [string, null] => [p.id, null])),
    once: new Map(PLANS.map((p): [string, boolean] => [p.id, isOnceRRule(p.scheduleRrule)])), clocks: routineClocksOf(PLANS), schedules: routineSchedulesOf(PLANS), subAccounts: [], minutes: planMinutesOf(PLANS),
    vendors: [], places: new Map(PLANS.map((p): [string, null] => [p.id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */, accounts: [{ entityId: 'P', code: '6400', name: 'Travel' }], books: [{ id: 'P', entityType: 'personal' }],
  });
  return { rows: ledger.sheet, bookings: bookingSharesOf(buildBookingBudgetLines(COVERED, from, to).lines, PLAN_WORDS, COVERED) };
};
const A = periodOf(MON, FRI); // the hostel's row (Wednesday) and three of its nights
const QUIET = periodOf('2027-03-06', '2027-03-07'); // a weekend: no row of either plan, two of its nights
const B = periodOf('2027-03-08', '2027-03-12'); // Morning Swim's three; no row of the hostel, its last two nights
const share = (days: number, cents: number): LedgerBookingShare => ({ routineId: 'hostel', type: 'Harbor Hostel', days, of: 7, cents });

// ── PART 3 · T1 EACH BOOKING'S SHARE OF THE PERIOD, BY ROUTINE ──────────────

test('P3-T1 each booking’s share of the period — SHEET-03’s one split (buildBookingBudgetLines) over the period, read by routine: its TYPE as its row prints it, its days in the period, its DAYS, its cents; the periods’ shares sum to its price, a day’s share a cent off DAILY COST where the split falls so; a line it cannot read thrown by name', () => {
  assert.deepEqual([A.bookings, QUIET.bookings, B.bookings], [[share(3, 4285)], [share(2, 2857)], [share(2, 2858)]], 'three nights, two, the last two');
  assert.equal(4285 + 2857 + 2858, 10000, 'every night counted once, across the periods: its price');
  // The split's own days: ⌊P·(k+1)/D⌋ − ⌊P·k/D⌋ — 1428 and 1429 in turn; DAILY COST, half up, 1429 — a day's share can sit a cent off it.
  assert.deepEqual(buildBookingBudgetLines(COVERED, WED, '2027-03-09').lines.map((l) => l.cents), [1428, 1429, 1428, 1429, 1428, 1429, 1429]);
  const hostelRow = A.rows.find((r) => r.description === 'Harbor Hostel') ?? assert.fail('no Harbor Hostel row');
  assert.deepEqual([hostelRow.day, hostelRow.cents, coversDaysOf(hostelRow), dailyCostCentsOf(hostelRow)], [WED, 10000, 7, 1429], 'its row as SHEET-03 left it: its price on its START DATE, its DAYS, its DAILY COST');
  // A booking of several lines names each line's TYPE, joined; its days once; its cents summed.
  const twoLines = { ...HOSTEL, steps: [...HOSTEL.steps, { id: 'hostel-linen', stepOrder: 1, budgetAmount: 14, coaCode: '6400', durationMinutes: null, timeOfDay: null }] };
  const words = new Map<string, RoutineWords>([['hostel', { name: HOSTEL.name, timezone: ZONE, steps: new Map([['hostel-line', { activity: 'Harbor Hostel', timeOfDay: null }], ['hostel-linen', { activity: 'Linen Hire', timeOfDay: null }]]) }]]);
  assert.deepEqual(bookingSharesOf(buildBookingBudgetLines([twoLines], MON, FRI).lines, words, [twoLines]), [{ routineId: 'hostel', type: 'Harbor Hostel + Linen Hire', days: 3, of: 7, cents: 4285 + 600 }]);
  // With no line of its own: its TYPE the routine's name, as its row prints it.
  const bare = { ...HOSTEL, steps: [], budgetAmount: 100, coaCode: '6400' };
  assert.deepEqual(bookingSharesOf(buildBookingBudgetLines([bare], MON, FRI).lines, PLAN_WORDS, [bare]), [{ routineId: 'hostel', type: 'Harbor Hostel · 2027-03-03 15:00', days: 3, of: 7, cents: 4285 }]);
  // No booking in the period, no share; and each line it cannot read, thrown by name.
  assert.deepEqual(periodOf('2027-03-15', '2027-03-19').bookings, []);
  const line = buildBookingBudgetLines(COVERED, MON, FRI).lines[0];
  assert.throws(() => bookingSharesOf([{ ...line, sourceId: 'not-a-key' }], PLAN_WORDS, COVERED), /^Error: ledger: booking line "not-a-key" is no routine occurrence's key$/);
  assert.throws(() => bookingSharesOf([line], new Map(), COVERED), /names routine hostel, which the loader did not read$/);
  assert.throws(() => bookingSharesOf([line], PLAN_WORDS, []), /names "Harbor Hostel · 2027-03-03 15:00", which covers no days$/);
  assert.throws(() => bookingSharesOf([line], new Map([['hostel', { name: HOSTEL.name, timezone: ZONE, steps: new Map() }]]), COVERED), /names line hostel-line, which is not an active line of "Harbor Hostel · 2027-03-03 15:00"$/);
});

// ── PART 3 · T2 TOTAL'S BUDGET AND THE LINE UNDER IT ────────────────────────

test('P3-T2 TOTAL’s BUDGET: the rows shown that are not bookings, plus every booking’s share of the period — its row shown or not; the line under TOTAL names each in Alex’s words; with a filter on, the rows shown as always, and the line says so; the rows themselves unchanged', () => {
  const lineOf = (n: number, of: number, money: string) => `bookings, by their days in this period: Harbor Hostel ${n} of ${of} days ${money}`;
  // Its row shown: Morning Swim's three (3 × $12.50) and the hostel's three nights — not its $100 on Wednesday.
  assert.deepEqual(totalBudgetOf(A.rows, A.bookings, false, { from: MON, to: FRI }), { cents: 3750 + 4285, line: lineOf(3, 7, '$42.85') }); // TIDY-01 (2026-11-30): and the period read — a booking row shown with no night in it is named on the line (none here)
  assert.equal(ledgerTotals(A.rows).budgetCents, 3750 + 10000, 'the rows summed as they stand — what TOTAL counted until now');
  // Its row not shown: its nights still counted.
  assert.equal(B.rows.some((r) => r.description === 'Harbor Hostel'), false, 'no row of the hostel in this period');
  assert.deepEqual(totalBudgetOf(B.rows, B.bookings, false, { from: '2027-03-08', to: '2027-03-12' }), { cents: 3750 + 2858, line: lineOf(2, 7, '$28.58') }); // TIDY-01 (2026-11-30): and the period read — a booking row shown with no night in it is named on the line (none here)
  assert.deepEqual(totalBudgetOf(QUIET.rows, QUIET.bookings, false, { from: '2027-03-06', to: '2027-03-07' }), { cents: 2857, line: lineOf(2, 7, '$28.57') }, 'a period of no row at all'); // TIDY-01 (2026-11-30): and the period read — a booking row shown with no night in it is named on the line (none here)
  // The words, typed whole; two bookings, each named.
  assert.equal(bookingsLineWords([share(3, 4285)], []), 'bookings, by their days in this period: Harbor Hostel 3 of 7 days $42.85'); // TIDY-01 (2026-11-30): and the rows shown with no night here — none
  assert.equal(bookingsLineWords([share(3, 4285), { routineId: 'hostel-2', type: 'Harbor Hostel', days: 1, of: 2, cents: 3000 }], []), 'bookings, by their days in this period: Harbor Hostel 3 of 7 days $42.85 · Harbor Hostel 1 of 2 days $30');
  assert.equal(BOOKINGS_FILTERED_WORDS, 'a filter is on — a booking counts its price on its own row, where that row is shown');
  // A filter on: the rows shown, as always — the hostel at its price on its own row, where it is shown — and the line says so.
  const only = (dropped: readonly string[]): ColumnFilters => ({ ...NO_COLUMN_FILTERS, subAccountName: { dropped } });
  assert.deepEqual([anyColumnFilterOn(NO_COLUMN_FILTERS), anyColumnFilterOn(only(['Morning Swim']))], [false, true]);
  const hostelOnly = applyColumnFilters(A.rows, only(['Morning Swim']));
  assert.deepEqual(totalBudgetOf(hostelOnly, A.bookings, true, { from: MON, to: FRI }), { cents: 10000, line: BOOKINGS_FILTERED_WORDS });
  const swimOnly = applyColumnFilters(A.rows, only(['Harbor Hostel']));
  assert.deepEqual(totalBudgetOf(swimOnly, A.bookings, true, { from: MON, to: FRI }), { cents: 3750, line: BOOKINGS_FILTERED_WORDS }, 'its row filtered out: nothing of it counted, and the line says why');
  // No booking in the period: TOTAL as it always was, and no line — filter or none.
  const none = periodOf('2027-03-15', '2027-03-19');
  assert.deepEqual([totalBudgetOf(none.rows, none.bookings, false, { from: '2027-03-15', to: '2027-03-19' }), totalBudgetOf(none.rows, none.bookings, true, { from: '2027-03-15', to: '2027-03-19' })], [{ cents: 3750, line: null }, { cents: 3750, line: null }]);
  assert.deepEqual(totalBudgetOf([], [], false, null), { cents: null, line: null }, 'nothing shown, nothing counted: blank, never $0'); // TIDY-01 (2026-11-30): no period read — no row
  // The rows themselves are unchanged: the hostel's BUDGET is its price.
  assert.deepEqual(A.rows.map((r) => [r.day, r.description, r.cents]), [[MON, 'Morning Swim', 1250], [WED, 'Morning Swim', 1250], [WED, 'Harbor Hostel', 10000], [FRI, 'Morning Swim', 1250]]);
});

// ── PART 3 · T3 THE ANSWER CARRIES THE SHARES; THE TOTAL ROW DRAWS THEM ─────

test('P3-T3 the answer carries each booking’s share — the one split, once, over the covered routines the loader already read, no query added — after what is said; the read refuses an answer without them; the TOTAL row draws BUDGET by the rule and the line beneath it, spanning every column', async () => {
  const a = code(ANSWER);
  assert.ok(a.includes('const opened = buildRoutineOpenLines(routineInputs, from, to); const covered = routineInputs.filter((r) => r.covers !== null); const booked = buildBookingBudgetLines(covered, from, to);'));
  assert.ok(a.includes('const bookings = bookingSharesOf(booked.lines, routineWords, covered); return { from, to, as_of: now.toISOString(), first_record: firstRecord, rows: ledger.rows, sheet: ledger.sheet, tones: accountPlacesOf(routineInputs), recording: ledger.recording, editing: ledger.editing, said: ledger.said, bookings };'));
  assert.deepEqual([(a.match(/buildBookingBudgetLines\(/g) ?? []).length, (a.match(/bookingSharesOf\(/g) ?? []).length, (a.match(/db\.[a-z_]+\.(findMany|findFirst)\(/g) ?? []).length], [1, 1, 10], 'once each; the answer’s nine reads, and ALL’s one (allSpanAsked)'); // SHEET-04b (2026-12-02): nine — ALL’s one read of the open-ended plans starting after its TO (allSpanAsked) joined the answer’s eight; [1, 1, 8] until then · ROWPLACE-01 (2026-11-30): eight — the stays read gone; [1, 1, 9], 'the nine reads as they were', until then // HOST-03 (2026-12-18): ten — the caller's hosted events joined the answer's reads; [1, 1, 9], 'the answer’s eight reads', until then
  // Through the answer function, over a client's rows: the shares beside the sheet, the hostel's row at its price.
  const time = (clock: string): Date => new Date(`1970-01-01T${clock}:00.000Z`); // ROWPLACE-01 (2026-11-30): each routine row says its own place (none) — the roles read selects it
  const db0 = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
  const ROWS = [
    { id: 'swim', name: 'Morning Swim', role: 'place', location_class: null, place: null, is_active: true, start_date: db0(MON), end_date: null, removed_days: [], covers_from: null, covers_to: null, budget_amount: null, coa_code: null, schedule_rrule: SWIM_RULE, timezone: ZONE, start_time: time('07:00'), end_time: time('08:00'),
      steps: [{ id: 'swim-line', is_active: true, budget_amount: 12.5, coa_code: '6400', step_order: 0, activity: 'Morning Swim', time_of_day: null, duration_minutes: 60, items: null }] }, // ITEMS-01 (2026-12-01): the line's own ITEMS (none), as the database hands them — the roles read selects each active line's
    { id: 'hostel', name: 'Harbor Hostel · 2027-03-03 15:00', role: 'place', location_class: null, place: null, is_active: true, start_date: db0(WED), end_date: db0(WED), removed_days: [], covers_from: db0(WED), covers_to: db0('2027-03-10'), budget_amount: null, coa_code: null, schedule_rrule: 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0', timezone: ZONE, start_time: time('15:00'), end_time: null,
      steps: [{ id: 'hostel-line', is_active: true, budget_amount: 100, coa_code: '6400', step_order: 0, activity: 'Harbor Hostel', time_of_day: null, duration_minutes: null, items: null }] }, // ITEMS-01 (2026-12-01): the line's own ITEMS (none), as the database hands them — the roles read selects each active line's
  ];
  const tables: Readonly<Record<string, readonly unknown[]>> = {
    entities: [{ id: 'P', name: 'Personal', entity_type: 'personal' }], chart_of_accounts: [{ id: 'acct-6400', entity_id: 'P', code: '6400', name: 'Travel', account_type: 'expense', balance_type: 'D' }], chart_of_sub_accounts: [],
    operations_routines: ROWS, planned_item_vendors: [], operations_stop_records: [], planned_item_links: [], operations_hosted_events: [], // ROWPLACE-01 (2026-11-30): no stays served — the answer reads none (`operations_stays: [],` until then) // HOST-03 (2026-12-18): and the caller's hosted events — the answer's ninth read; none here
  };
  const db = Object.fromEntries(Object.keys(tables).map((t) => [t, { findMany: async () => [...tables[t]], findFirst: async () => (tables[t].length === 0 ? null : tables[t][0]) }])) as unknown as Parameters<typeof taskLedgerAnswerOf>[0];
  const answer = await taskLedgerAnswerOf(db, 'someone', { from: MON, to: FRI }, at('2027-02-26T12:00:00.000Z'));
  assert.deepEqual(answer.bookings, [share(3, 4285)]);
  assert.deepEqual(answer.sheet.map((r) => [r.day, r.description, r.cents]), [[MON, 'Morning Swim', 1250], [WED, 'Morning Swim', 1250], [WED, 'Harbor Hostel', 10000], [FRI, 'Morning Swim', 1250]]);
  assert.deepEqual(totalBudgetOf(answer.sheet, answer.bookings, false, { from: MON, to: FRI }), { cents: 8035, line: 'bookings, by their days in this period: Harbor Hostel 3 of 7 days $42.85' });
  assert.deepEqual(JSON.parse(JSON.stringify(answer.bookings)), answer.bookings, 'wire-shaped as built');
  // The read: the shares ride the one answer; an answer without them is a failure in words.
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const wire = { from: MON, to: FRI, as_of: 'x', first_record: null, rows: [], sheet: [], tones: {}, recording: {}, editing: {}, said: {}, bookings: [share(3, 4285)] };
  const answers = (body: unknown) => async () => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  try {
    g.fetch = answers(wire);
    const ok = await readLedger(MON, FRI);
    assert.deepEqual(ok.ok ? ok.value.bookings : null, [share(3, 4285)]);
    const { bookings: _gone, ...without } = wire;
    void _gone;
    for (const [label, bad] of [['absent', without], ['null', { ...wire, bookings: null }], ['an object', { ...wire, bookings: {} }]] as const) {
      g.fetch = answers(bad);
      assert.deepEqual(await readLedger(MON, FRI), { ok: false, words: ledgerFailedWords('the ledger came back without its bookings') }, `bookings ${label}`);
    }
  } finally {
    g.fetch = real;
  }
  const reads = code(READS);
  assert.ok(reads.includes("readonly said: LedgerSaid; readonly bookings: readonly LedgerBookingShare[];"), 'on the said line — the read the registry cites (:28) does not move');
  assert.match(reads.split('\n')[27] ?? '', /readJson\(`\/api\/operations\/ledger\?/);
  // The section: the shares read off the answer; TOTAL's BUDGET by the rule, a filter on or not; the line beneath the TOTAL row, every column wide; the other figures the rows'.
  const s = code(SECTION);
  assert.ok(s.includes('const bookings: readonly LedgerBookingShare[] = answer !== null && answer.read.ok ? answer.read.value.bookings : [];'));
  assert.ok(s.includes('const total = totalBudgetOf(shown, bookings, anyColumnFilterOn(filters), span);')); // SHEET-04 (2026-11-30): the span read, the answer's own from and to — `answer !== null && answer.read.ok ? answer.period : null` until then · TIDY-01 (2026-11-30): and the period read — `(shown, bookings, anyColumnFilterOn(filters))` until then
  assert.match(s, /const shown = sortRows\(applyColumnFilters\(rows, filters\), sort\);\n\s*const totals = ledgerTotals\(shown\);\n/, 'the other figures: the rows shown, as they were');
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.ok(tfoot.includes('<td className={`${money} ${total.cents === null ? BLANK_CLASS : \'\'}`} title={total.line === null ? undefined : total.line} data-ledger-total-budget>{budgetCellWords(total.cents)}</td>')); // BOX-01 (2026-12-02): and its title, the words — no title until then
  assert.ok(!tfoot.includes('data-ledger-bookings-line') && /data-ledger-total-what \/>[^\n]*\n\s*<td className=\{cell\} data-ledger-total-why \/><td className=\{cell\} data-ledger-total-notes \/><td className=\{cell\} data-ledger-total-stars \/>[^\n]*\n\s*<\/tr>\n\s*$/.test(tfoot), 'no line beneath the TOTAL row — its words are TOTAL BUDGET’s title'); // BOX-01 (2026-12-02): the line beneath the TOTAL row, every column wide, until then // RECWHAT-01 (2026-12-05): the row's last cell stands under WHAT, after NOTES' // SHEETGROUPS-01 (2026-12-21): Experience's four blank cells close the TOTAL row — WHAT's line, then WHY's, NOTES' and STARS'; NOTES' line then WHAT's until then
  assert.equal((s.match(/totalBudgetOf\(/g) ?? []).length, 1);
  assert.ok(comments(SECTION).includes("BUDGET's sum counts a booking by its days in the period (ledger.ts totalBudgetOf)"));
});
