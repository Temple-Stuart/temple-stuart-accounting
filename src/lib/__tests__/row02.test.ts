/**
 * ROW-02 (Alex, 2026-11-29 — "there should also be the ability to delete all recurring moving forward, like how apple calendars has for
 * recurring events") — A DAY OF A REPEATING PLAN: THIS DAY ONLY, OR THIS DAY AND EVERY DAY AFTER; EACH PERIOD'S TOTAL COUNTS ITS BOOKINGS' DAYS.
 *
 * PART 1 — THE SPLIT: the pure rule (src/lib/operations/splitDays.ts — readSplit, splitDays, splitColumns), the line PATCH's two rules moved to
 * routineInput.ts, the completions' carry (routineCompletion.ts carryCompletions), the routines PATCH's split read as the repo reads its routes,
 * and the vendor law's fifth and sixth exceptions.
 *
 * Made-up rows only: "Morning Swim", a weekly plan (Mon, Wed and Fri at 07:00, from Monday 2027-03-01), in a zone that is UTC the year round.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { FREQUENCY_SKIPS_DAY_WORDS } from '../operations/ledger';
import type { PlanBook } from '../operations/planMoney';
import { notPlannedDayWords } from '../operations/removeDays';
import { carryCompletions } from '../operations/routineCompletion';
import { lineActivityInput, lineMinutesInput } from '../operations/routineInput';
import { END_TIME_REQUIRED_WORDS, EMPTY_WINDOW_WORDS, START_TIME_REQUIRED_WORDS, frequencyWords } from '../operations/rruleHelpers';
import {
  LINE_CHANGE_KEYS, ONE_OFF_SPLIT_WORDS, ROUTINE_CHANGE_KEYS, SPLIT_ALONE_WORDS, SPLIT_BODY_WORDS, SPLIT_FIRST_DAY_WORDS, SplitRefused, changeCarriesMoney, readSplit, splitColumns, splitDays,
  splitRoutineName, splitTwiceWords, type SplitAsk, type SplitPlanLine, type SplitPlanRow, type SplitSchedule,
} from '../operations/splitDays';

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
const SWIM_ROW: SplitPlanRow = { id: 'swim', schedule_rrule: SWIM_RULE, role: 'place', start_time: clock('07:00'), end_time: clock('08:00'), location_class: 'homebase', budget_amount: null, coa_code: null };
const decimal = (s: string): { toString(): string } => ({ toString: () => s });
const SWIM_LINES: readonly SplitPlanLine[] = [
  { id: 'swim-line', step_order: 0, activity: 'Morning Swim', budget_amount: decimal('12.50'), coa_code: '6400', duration_minutes: 60, time_of_day: null },
  { id: 'swim-towel', step_order: 1, activity: 'Towel Hire', budget_amount: null, coa_code: null, duration_minutes: null, time_of_day: clock('07:05') },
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
  assert.deepEqual([...ROUTINE_CHANGE_KEYS], ['name', 'role', 'start_time', 'end_time', 'location_class', 'coa_code', 'budget_amount', 'cadence_mode', 'custom_rrule']);
  assert.deepEqual([...LINE_CHANGE_KEYS], ['activity', 'duration_minutes', 'coa_code', 'budget_amount']);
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
  assert.deepEqual(plain.routine, { role: 'place', start_time: clock('07:00'), end_time: clock('08:00'), location_class: 'homebase', money: { amount: null, coaCode: null }, schedule_rrule: ONCE_AT_7 });
  assert.deepEqual(plain.lines, [
    { from: 'swim-line', step_order: 0, activity: 'Morning Swim', money: { amount: '12.50', coaCode: '6400' }, duration_minutes: 60, time_of_day: null },
    { from: 'swim-towel', step_order: 1, activity: 'Towel Hire', money: { amount: null, coaCode: null }, duration_minutes: null, time_of_day: clock('07:05') },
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
  assert.ok(tx.includes('const copy = await tx.operations_routine_steps.create({ data: { routine_id: created.id, user_id: user.id, entity_id: plan.entity_id, step_order: l.step_order, activity: l.activity, budget_amount: l.money.amount, coa_code: l.money.coaCode, duration_minutes: l.duration_minutes, time_of_day: l.time_of_day, created_by: userEmail } });'), 'its lines: the six columns copied');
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

test('P1-T9 the vendor law, edited in place (11,254 lines): SIX exceptions; the split’s carry — an update by id of routine_id, step_id and occurrence_at — and its give — a create of the every-day row’s vendor_id and items — each pinned on the rekey’s line, each once in the route and inside the split’s transaction; the check counts them; the ✔ line names them', () => {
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
  assert.equal(GIVE.source, String.raw`\.planned_item_vendors\.create\(\{ data: \{ user_id: user\.id, routine_id: e\.routine_id === null \? null : created\.id, step_id: e\.step_id === null \? null : lineOf\(e\.step_id\), occurrence_at: givenAt, vendor_id: e\.vendor_id, items: e\.items \} \}\)`, 'the every-day row’s vendor_id and items, the caller, nothing else');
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
  assert.ok(law.includes("(and, inside a split of a plan’s day by the same route alone, a moved day’s own row carried to the new routine — routine_id, step_id and occurrence_at, by id — and the new routine’s line given the vendor and items of the plan’s every-day row, once each — ROW-02)"));
  // The link law unchanged: the route moves a link only in its rekey; the split reads links and writes none.
  assert.equal((route.match(/planned_item_links\.update\(\{ where: \{ id: l\.id \}, data: \{ target_instant: to \} \}\)/g) ?? []).length, 1);
});
