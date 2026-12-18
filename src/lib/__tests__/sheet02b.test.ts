/**
 * SHEET-02b (Alex, 2026-11-29) — A RECURRING ROW STARTS ON ONE OF ITS OWN DAYS (SHEET-02's found #1, ruled: refuse it by name).
 *
 * A one-off made a plan keeps its first day — its record and vendor sit on it — and a recurring "+ expense" row writes its vendor and record on
 * its START DATE. So FREQUENCY's rule must fall on that day. ONE pure check (ledger.ts firstRuleDay): the first day on or after it that the rule
 * falls on, at most RULE_DAY_HORIZON (400) days ahead, read through the day module's anchored expansion (routineDay.ts routineOccurrencesOn) —
 * the plan anchored on that day, in the row's zone. FREQUENCY's Enter on a one-off is refused before anything is sent
 * (FREQUENCY_SKIPS_DAY_WORDS); the "+ expense" row's recurring path before any write (RECURRING_START_WORDS — with the first day it does fall
 * on, or none within 400 days).
 *
 * HERMETIC: the rule is driven over a fixture built the Budget's own way (budget/days.ts buildRoutineBudgetLines) — no database, no network,
 * the only clock the `now` handed in; the writers over a stand-in fetch. Every plan, place, amount and day below is made up. Source is read with
 * comments stripped (the reader law); no pin names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { shiftDay } from '../budget/reportView';
import { END_TIME_REQUIRED_WORDS, frequencyWords, isOnceRRule } from '../operations/rruleHelpers';
import { routineOccurrencesOn } from '../operations/routineDay';
import { instantToZoned } from '../time';
import { savePlanCell } from '../../components/workbench/operations/ledger/cellSaves';
import {
  EMPTY_EXPENSE, FREQUENCY_SKIPS_DAY_WORDS, RECURRING_START_WORDS, RULE_DAY_HORIZON, expenseInput, firstRuleDay, frequencyRuleOf, ledgerOf, oneOffBody,
  planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf, type LedgerEditingPlan, type LedgerInput, type LedgerSheetRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const LAW = 'scripts/assert-tool-registry.ts';

// ── THE FIXTURE ──────────────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round — a local clock is the instant's own
const TOKYO = 'Asia/Tokyo'; // UTC+9 the year round — ahead of UTC: a late evening's instant is earlier the same day; a morning's, or a charge's midnight, the day before
const FROM = '2027-04-05'; // a Monday
const TO = '2027-04-30';
const NOW = new Date('2027-04-08T12:00:00.000Z');
/** A routine's window clock as the loader's mapper carries it (a @db.Time's JSON). */
const window = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
/** A one-off's rule at a clock — the create route's own shape. */
const once = (clock: string): string => `FREQ=DAILY;COUNT=1;BYHOUR=${Number(clock.slice(0, 2))};BYMINUTE=${Number(clock.slice(3, 5))};BYSECOND=0`;
const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
const ROUTINES: RoutinePlanInput[] = [
  // A one-off on Tuesday at 12:30 for an hour.
  routine({ id: 'lunch', name: 'Lunch', scheduleRrule: once('12:30'), startDate: '2027-04-06', endDate: '2027-04-06', budgetAmount: 18, coaCode: '6150', startTime: window('12:30'), endTime: window('13:30') }),
  // A one-off in Tokyo on Tuesday at 06:30 — its instant is Monday evening in UTC.
  routine({ id: 'gym', name: 'Morning Gym', timezone: TOKYO, scheduleRrule: once('06:30'), startDate: '2027-04-06', endDate: '2027-04-06', budgetAmount: 4, coaCode: '6200', startTime: window('06:30'), endTime: window('07:30') }),
  // A one-off in Tokyo on Tuesday at 23:30 — late evening in a zone ahead of UTC.
  routine({ id: 'dinner', name: 'Dinner', timezone: TOKYO, scheduleRrule: once('23:30'), startDate: '2027-04-06', endDate: '2027-04-06', budgetAmount: 30, coaCode: '6150', startTime: window('23:30'), endTime: window('23:55') }),
  // A one-off charge in Tokyo on Thursday the 29th — all day; its midnight is the 28th in UTC.
  routine({ id: 'membership', name: 'Gym Membership', timezone: TOKYO, scheduleRrule: once('00:00'), startDate: '2027-04-29', endDate: '2027-04-29', budgetAmount: 45, coaCode: '6200', role: 'all_day' }),
];
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: r.timezone, steps: new Map() }]));
const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const INPUT: LedgerInput = {
  from: FROM, to: TO, now: NOW, records: [], links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: new Map(ROUTINES.map((r): [string, string] => [r.id, r.role])), // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map(ROUTINES.map((r): [string, string | null] => [r.id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */,
  accounts: [{ entityId: 'P', code: '6150', name: 'Dining Out' }, { entityId: 'P', code: '6200', name: 'Sport' }], books: [{ id: 'P', entityType: 'personal' }],
};
const ledger = ledgerOf(INPUT);
const rowOf = (name: string, day: string): LedgerSheetRow => {
  const found = ledger.sheet.filter((r) => r.description === name && r.day === day);
  assert.equal(found.length, 1, `${name} on ${day}: one row`);
  return found[0];
};
const planOf = (row: LedgerSheetRow): LedgerEditingPlan => {
  const entry = ledger.editing[row.key];
  if (!entry.plan) return assert.fail(`${row.key} has no plan line`);
  return entry;
};
const LUNCH = rowOf('Lunch', '2027-04-06');
const MORNING = rowOf('Morning Gym', '2027-04-06');
const DINNER = rowOf('Dinner', '2027-04-06');
const MEMBERSHIP = rowOf('Gym Membership', '2027-04-29');
/** FREQUENCY's rule at a clock and day, compiled by the Expenses form's own compiler (frequencyRuleOf) — or the test fails. */
const ruleOf = (text: string, clock: string, day: string): string => {
  const compiled = frequencyRuleOf(text, clock, day);
  if (!compiled.ok) return assert.fail(`${text} did not compile: ${compiled.words}`);
  return compiled.rule;
};
/** The blank row as he types a recurring row at Harbor Cafe — every box the rule requires, END TIME too. */
const DRAFT = { ...EMPTY_EXPENSE, day: '2027-04-29', time: '12:30', end: '13:30', name: 'Lunch', amount: '18.00', coa: '6150', book: 'P', vendorName: 'Harbor Cafe', recurring: 'recurring' };
type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** The writers over a stand-in fetch — each answer queued, each request kept. */
async function standIn<T>(queue: readonly (readonly [number, unknown])[], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  const left = [...queue];
  g.fetch = async (url: string, init?: RequestInit) => {
    if (init?.method === undefined) throw new Error(`a request to ${url} named no method — every writer names its own`);
    sent.push({ url, method: init.method, body: init.body === undefined ? null : JSON.parse(String(init.body)) });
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

// ── T1 THE ONE CHECK ─────────────────────────────────────────────────────────

test('T1 the one check: the first day on or after a day that a compiled rule falls on, at most 400 days ahead — weekly, daily, monthly on the Nth, every N months, yearly, monthly on the nth weekday; none past the horizon; read through the day module, anchored on the day', () => {
  const first = (text: string, day: string, clock = '12:30', zone = ZONE): string | null => firstRuleDay(ruleOf(text, clock, day), day, zone);
  // Weekly: a Tuesday with Thursday — the Thursday after; with Tuesday — the day itself.
  assert.equal(first('FREQ=WEEKLY;BYDAY=TH', '2027-04-06'), '2027-04-08');
  assert.equal(first('FREQ=WEEKLY;BYDAY=TU', '2027-04-06'), '2027-04-06');
  assert.equal(first('FREQ=WEEKLY;BYDAY=MO,TU,WE', '2027-04-06'), '2027-04-06');
  // Daily always falls — every day of a week, timed and at a charge's midnight.
  for (let n = 0; n < 7; n += 1) {
    const day = shiftDay('2027-04-05', n);
    assert.equal(first('FREQ=DAILY', day), day, `daily on ${day}`);
    assert.equal(first('FREQ=DAILY', day, '00:00', TOKYO), day, `daily on ${day}, a charge in Tokyo`);
  }
  // Monthly on the 15th from the 29th — the next 15th.
  assert.equal(first('FREQ=MONTHLY;BYMONTHDAY=15', '2027-04-29'), '2027-05-15');
  assert.equal(first('FREQ=MONTHLY;BYMONTHDAY=29', '2027-04-29'), '2027-04-29');
  // Every 2 months — counted from the row's own month: on the 16th from the 29th, June's (May is no month of it); on the 29th, the day itself.
  assert.equal(first('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=16;BYSECOND=0', '2027-04-29'), '2027-06-16');
  assert.equal(first('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=29;BYSECOND=0', '2027-04-29'), '2027-04-29');
  // Yearly: on its date, the day itself; another date, next year's.
  assert.equal(first('FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=6;BYSECOND=0', '2027-04-06'), '2027-04-06');
  assert.equal(first('FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=4;BYSECOND=0', '2027-04-06'), '2028-03-04');
  // Monthly on the nth weekday: the 6th is April's first Tuesday — the third is the 20th.
  assert.equal(first('FREQ=MONTHLY;BYDAY=1TU', '2027-04-06'), '2027-04-06');
  assert.equal(first('FREQ=MONTHLY;BYDAY=3TU', '2027-04-06'), '2027-04-20');
  // The horizon: 400 days, counted from the day — a first day 400 days ahead is found, 401 is none.
  assert.equal(RULE_DAY_HORIZON, 400);
  assert.equal(shiftDay('2027-04-30', 400), '2028-06-03');
  assert.equal(first('FREQ=MONTHLY;INTERVAL=14;BYMONTHDAY=3;BYSECOND=0', '2027-04-30'), '2028-06-03', 'exactly 400 days ahead');
  assert.equal(first('FREQ=MONTHLY;INTERVAL=14;BYMONTHDAY=4;BYSECOND=0', '2027-04-30'), null, '2028-06-04 is 401 days ahead');
  assert.equal(first('FREQ=MONTHLY;INTERVAL=13;BYMONTHDAY=15;BYSECOND=0', '2027-04-29'), '2028-05-15');
  assert.equal(first('FREQ=MONTHLY;INTERVAL=14;BYMONTHDAY=15;BYSECOND=0', '2027-04-29'), null);
  // The day module's own answer: the plan anchored on the day, its occurrences read in its zone — the check's first day is their first.
  const rule = ruleOf('FREQ=WEEKLY;BYDAY=TH', '12:30', '2027-04-06');
  const occurrences = routineOccurrencesOn({ timezone: ZONE, schedule_rrule: rule, start_date: new Date('2027-04-06T00:00:00.000Z'), end_date: null, removed_days: [] }, '2027-04-06', shiftDay('2027-04-06', 400));
  assert.equal(instantToZoned(occurrences[0], ZONE).date, firstRuleDay(rule, '2027-04-06', ZONE));
  // The source: one call of the day module, over the horizon; the day read in the zone; no expansion of this file's own (the one-off law).
  const rules = code(RULES);
  assert.match(rules, /export function firstRuleDay\(rule: string, day: string, zone: string\): string \| null \{\n\s*const plan: RoutineDayInput = \{ timezone: zone, schedule_rrule: rule, start_date: new Date\(`\$\{day\}T00:00:00\.000Z`\), end_date: null, removed_days: \[\] \};\n\s*const first = routineOccurrencesOn\(plan, day, shiftDay\(day, RULE_DAY_HORIZON\)\)\[0\];\n\s*return first === undefined \? null : instantToZoned\(first, zone\)\.date;\n\}/);
  assert.match(rules, /import \{ routineOccurrencesOn, type RoutineDayInput \} from '@\/lib\/operations\/routineDay';/);
  assert.doesNotMatch(rules, /\bexpand(?:Forward|Between)\(/, 'ledger.ts expands no schedule itself');
  const law = code(LAW);
  const callers = law.slice(law.indexOf('const ONEOFF_CALLERS = ['), law.indexOf('];', law.indexOf('const ONEOFF_CALLERS = [')));
  assert.ok(callers.includes("'src/lib/operations/routineDay.ts',"), 'the day module is one of the law’s anchored callers');
  assert.ok(!callers.includes('src/lib/operations/ledger.ts'), 'ledger.ts is none — it expands nothing');
});

// ── T2 THE ROW'S ZONE ────────────────────────────────────────────────────────

test('T2 the day is read in the row’s zone, not UTC: a late evening, a morning and a charge in Tokyo (ahead of UTC), a late evening in Los Angeles (behind it) — each falls on its own day; the sheet’s entry carries its routine’s zone', () => {
  const instantOf = (text: string, clock: string, day: string, zone: string): Date => {
    const rule = ruleOf(text, clock, day);
    return routineOccurrencesOn({ timezone: zone, schedule_rrule: rule, start_date: new Date(`${day}T00:00:00.000Z`), end_date: null, removed_days: [] }, day, day)[0];
  };
  const cases: readonly [string, string, string, string][] = [
    // label, clock, zone, the instant's UTC day
    ['a late evening in Tokyo', '23:30', TOKYO, '2027-04-06'],
    ['a morning in Tokyo', '06:30', TOKYO, '2027-04-05'],
    ['a charge in Tokyo', '00:00', TOKYO, '2027-04-05'],
    ['a late evening in Los Angeles', '23:30', 'America/Los_Angeles', '2027-04-07'],
  ];
  for (const [label, clock, zone, utcDay] of cases) {
    const rule = ruleOf('FREQ=WEEKLY;BYDAY=TU', clock, '2027-04-06');
    assert.equal(firstRuleDay(rule, '2027-04-06', zone), '2027-04-06', `${label}: Tuesday's rule falls on Tuesday`);
    assert.equal(instantOf('FREQ=WEEKLY;BYDAY=TU', clock, '2027-04-06', zone).toISOString().slice(0, 10), utcDay, `${label}: its instant's UTC day`);
  }
  // Late evening in Tokyo, read as Wednesday's rule: the next day, not Tuesday.
  assert.equal(firstRuleDay(ruleOf('FREQ=WEEKLY;BYDAY=WE', '23:30', '2027-04-06'), '2027-04-06', TOKYO), '2027-04-07');
  // A morning in Tokyo, read as Monday's rule — Monday is its instant's UTC day, and no day of it: the Monday after.
  assert.equal(firstRuleDay(ruleOf('FREQ=WEEKLY;BYDAY=MO', '06:30', '2027-04-06'), '2027-04-06', TOKYO), '2027-04-12');
  // The sheet: each row's entry carries its routine's zone — the one its day and clock are read in.
  assert.deepEqual([planOf(LUNCH).zone, planOf(MORNING).zone, planOf(DINNER).zone, planOf(MEMBERSHIP).zone], [ZONE, TOKYO, TOKYO, TOKYO]);
  assert.deepEqual([MORNING.time, DINNER.time, MEMBERSHIP.id === null && MEMBERSHIP.allDay], ['06:30', '23:30', true], 'each on its local day, at its local clock — the charge a plan row, all day');
  assert.match(code(RULES), /end: clock\.end, category: l\.code, schedule, zone: routine\.timezone \};/, 'the entry’s zone is its routine’s'); // ROWPLACE-01 (2026-11-30): the entry carries no trip — `trip: editingTripOf(stay), category: …` until then
});

// ── T3 FREQUENCY'S ENTER ON A ONE-OFF ────────────────────────────────────────

test('T3 FREQUENCY on a one-off: a Tuesday row with weekly Thu is refused by name, nothing sent; weekly Tue saved as before; daily, monthly on the nth weekday, every 2 months and yearly — each by whether it falls on the row’s day', async () => {
  const L = planOf(LUNCH);
  // Refused, in Alex's words — the frequency in the sheet's own FREQUENCY words.
  assert.equal(FREQUENCY_SKIPS_DAY_WORDS('weekly · Thu', '2027-04-06'), 'weekly · Thu does not fall on 2027-04-06 — this row\'s record and vendor sit on that day; pick a frequency that does');
  assert.deepEqual(planCellWrite(LUNCH, L, 'frequency', 'FREQ=WEEKLY;BYDAY=TH'), { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS('weekly · Thu', '2027-04-06') });
  const refused = await standIn([], () => savePlanCell(LUNCH, L, 'frequency', 'FREQ=WEEKLY;BYDAY=TH'));
  assert.deepEqual(refused.result, { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS('weekly · Thu', '2027-04-06') });
  assert.deepEqual(refused.sent, [], 'nothing sent');
  // Weekly Tue: the routines PATCH, as SHEET-02 made it.
  const body = { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=TU;BYHOUR=12;BYMINUTE=30;BYSECOND=0', start_time: '12:30', end_time: '13:30', end_date: null, name: 'Lunch · 2027-04-06 12:30' }; // PLANNAME-02 (2026-12-02): the one-off's TYPE, day and time — 'Lunch', its TYPE, until then
  assert.deepEqual(planCellWrite(LUNCH, L, 'frequency', 'FREQ=WEEKLY;BYDAY=TU'), { ok: true, write: { to: 'plan', routineId: 'lunch', body, name: 'Lunch · 2027-04-06 12:30' } }); // PLANNAME-02 (2026-12-02): the name sent — `type: 'Lunch'` until then
  const saved = await standIn([[200, { routine: { id: 'lunch' } }]], () => savePlanCell(LUNCH, L, 'frequency', 'FREQ=WEEKLY;BYDAY=TU'));
  assert.deepEqual(saved.result, { ok: true });
  assert.deepEqual(saved.sent, [{ url: '/api/operations/routines/lunch', method: 'PATCH', body }], 'one PATCH, its body as before');
  // Each kind by whether it falls on Tuesday the 6th — refused in the sheet's own FREQUENCY words of the rule picked.
  const kinds: readonly [string, boolean][] = [
    ['FREQ=DAILY', true],
    ['FREQ=WEEKLY;BYDAY=TU,TH', true],
    ['FREQ=MONTHLY;BYMONTHDAY=6', true],
    ['FREQ=MONTHLY;BYMONTHDAY=7', false],
    ['FREQ=MONTHLY;BYDAY=1TU', true],
    ['FREQ=MONTHLY;BYDAY=3TU', false],
    ['FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=6;BYSECOND=0', true],
    ['FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=16;BYSECOND=0', false],
    ['FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=6;BYSECOND=0', true],
    ['FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=4;BYSECOND=0', false],
  ];
  for (const [text, falls] of kinds) {
    const write = planCellWrite(LUNCH, L, 'frequency', text);
    if (falls) assert.ok(write.ok && write.write.to === 'plan', `${text}: saved`);
    else assert.deepEqual(write, { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS(frequencyWords(ruleOf(text, '12:30', '2027-04-06'), '2027-04-06'), '2027-04-06') }, `${text}: refused`);
  }
  // The words of three of them, as the sheet prints FREQUENCY.
  assert.deepEqual(['FREQ=MONTHLY;BYDAY=3TU', 'FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=16;BYSECOND=0', 'FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=4;BYSECOND=0'].map((t) => frequencyWords(ruleOf(t, '12:30', '2027-04-06'), '2027-04-06')), ['monthly · 3rd Tue', 'every 2 months · 16th', 'yearly · Mar 4']);
  // Read in the source: the check sits after the compile and before the body.
  const rules = code(RULES);
  assert.match(rules, /if \(!compiled\.ok\) return \{ ok: false, words: compiled\.words \};\n\s*if \(firstRuleDay\(compiled\.rule, row\.day, editing\.zone\) !== row\.day\) return \{ ok: false, words: FREQUENCY_SKIPS_DAY_WORDS\(frequencyWords\(compiled\.rule, row\.day\), row\.day\) \};\n\s*const end = endOf\(row\);/);
});

// ── T4 A CHARGE AND A TIMED ROW, IN A ZONE AHEAD OF UTC ──────────────────────

test('T4 a charge and a timed row in Tokyo: the charge repeats at its midnight on its own day, sends no time — monthly on the 15th from the 29th refused; the late evening and the morning fall on Tuesday, read in their zone, not UTC', async () => {
  const M = planOf(MEMBERSHIP);
  assert.deepEqual(planCellWrite(MEMBERSHIP, M, 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=29'), { ok: true, write: { to: 'plan', routineId: 'membership', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=MONTHLY;BYMONTHDAY=29;BYHOUR=0;BYMINUTE=0;BYSECOND=0', end_date: null, name: 'Gym Membership · 2027-04-29' }, name: 'Gym Membership · 2027-04-29' } }, 'a charge: no start, no end — named for its day alone'); // PLANNAME-02 (2026-12-02): `name: 'Gym Membership'` and `type: 'Gym Membership'` until then
  assert.ok(planCellWrite(MEMBERSHIP, M, 'frequency', 'FREQ=WEEKLY;BYDAY=TH').ok, 'Thursday the 29th, weekly Thu');
  assert.deepEqual(planCellWrite(MEMBERSHIP, M, 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=15'), { ok: false, words: 'monthly · 15th does not fall on 2027-04-29 — this row\'s record and vendor sit on that day; pick a frequency that does' });
  const nothing = await standIn([], () => savePlanCell(MEMBERSHIP, M, 'frequency', 'FREQ=MONTHLY;BYMONTHDAY=15'));
  assert.deepEqual(nothing.sent, [], 'nothing sent');
  // The late evening (23:30 Tuesday in Tokyo — 14:30 that day in UTC) and the morning (06:30 Tuesday in Tokyo — Monday evening in UTC).
  const D = planOf(DINNER);
  const dinner = planCellWrite(DINNER, D, 'frequency', 'FREQ=WEEKLY;BYDAY=TU');
  assert.deepEqual(dinner, { ok: true, write: { to: 'plan', routineId: 'dinner', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=TU;BYHOUR=23;BYMINUTE=30;BYSECOND=0', start_time: '23:30', end_time: '23:55', end_date: null, name: 'Dinner · 2027-04-06 23:30' }, name: 'Dinner · 2027-04-06 23:30' } }); // PLANNAME-02 (2026-12-02): `name: 'Dinner'` and `type: 'Dinner'` until then
  assert.deepEqual(planCellWrite(DINNER, D, 'frequency', 'FREQ=WEEKLY;BYDAY=WE'), { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS('weekly · Wed', '2027-04-06') });
  const G = planOf(MORNING);
  assert.ok(planCellWrite(MORNING, G, 'frequency', 'FREQ=WEEKLY;BYDAY=TU').ok, 'the morning: Tuesday in its zone');
  assert.deepEqual(planCellWrite(MORNING, G, 'frequency', 'FREQ=WEEKLY;BYDAY=MO'), { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS('weekly · Mon', '2027-04-06') }, 'Monday — its instant’s UTC day — is no day of the row');
});

// ── T5 THE "+ EXPENSE" ROW ───────────────────────────────────────────────────

test('T5 the "+ expense" row: a recurring row whose START DATE is not a day of its rule is refused before any write — with the first day it is, or none within 400 days; before its END TIME is asked; a charge and a late evening in Tokyo; one-time as it was', () => {
  const read = (over: Partial<typeof DRAFT>, zone = ZONE) => expenseInput({ ...DRAFT, ...over }, zone, NOW);
  // Monthly on the 15th from the 29th: refused, with the next 15th.
  assert.equal(RECURRING_START_WORDS('monthly · 15th', '2027-04-29', '2027-05-15'), 'monthly · 15th does not fall on 2027-04-29 — start it on a day it happens: 2027-05-15');
  assert.deepEqual(read({ frequency: 'FREQ=MONTHLY;BYMONTHDAY=15' }), { ok: false, field: 'frequency', message: RECURRING_START_WORDS('monthly · 15th', '2027-04-29', '2027-05-15') });
  // No such day within 400 days: refused, without one.
  assert.equal(RECURRING_START_WORDS('every 14 months · 15th', '2027-04-29', null), 'every 14 months · 15th does not fall on 2027-04-29');
  assert.deepEqual(read({ frequency: 'FREQ=MONTHLY;INTERVAL=14;BYMONTHDAY=15;BYSECOND=0' }), { ok: false, field: 'frequency', message: 'every 14 months · 15th does not fall on 2027-04-29' });
  // Started on the day it names, it is read — its rule anchored there.
  const started = read({ day: '2027-05-15', frequency: 'FREQ=MONTHLY;BYMONTHDAY=15' });
  assert.ok(started.ok);
  assert.equal(started.value.rule, 'FREQ=MONTHLY;BYMONTHDAY=15;BYHOUR=12;BYMINUTE=30;BYSECOND=0');
  assert.deepEqual([oneOffBody(started.value).start_date, oneOffBody(started.value).custom_rrule], ['2027-05-15', started.value.rule]);
  // Before the END TIME refusal: a Thursday with weekly Tue and no END TIME says the day first; weekly Thu with no END TIME, the END TIME.
  assert.deepEqual(read({ end: '', frequency: 'FREQ=WEEKLY;BYDAY=TU' }), { ok: false, field: 'frequency', message: RECURRING_START_WORDS('weekly · Tue', '2027-04-29', '2027-05-04') });
  assert.deepEqual(read({ end: '', frequency: 'FREQ=WEEKLY;BYDAY=TH' }), { ok: false, field: 'end', message: END_TIME_REQUIRED_WORDS });
  // A charge in Tokyo (no START TIME — its midnight is the 28th in UTC): Thursday the 29th, weekly Thu read; weekly Wed refused with the Wednesday after.
  const charge = read({ time: '', end: '', frequency: 'FREQ=WEEKLY;BYDAY=TH' }, TOKYO);
  assert.ok(charge.ok);
  assert.equal(charge.value.rule, 'FREQ=WEEKLY;BYDAY=TH;BYHOUR=0;BYMINUTE=0;BYSECOND=0');
  assert.deepEqual(read({ time: '', end: '', frequency: 'FREQ=WEEKLY;BYDAY=WE' }, TOKYO), { ok: false, field: 'frequency', message: RECURRING_START_WORDS('weekly · Wed', '2027-04-29', '2027-05-05') });
  // A late evening in Tokyo on Tuesday the 6th: weekly Tue read; weekly Wed refused with the Wednesday after — the day read in the row's zone.
  assert.ok(read({ day: '2027-04-06', time: '23:30', end: '23:55', frequency: 'FREQ=WEEKLY;BYDAY=TU' }, TOKYO).ok);
  assert.deepEqual(read({ day: '2027-04-06', time: '23:30', end: '23:55', frequency: 'FREQ=WEEKLY;BYDAY=WE' }, TOKYO), { ok: false, field: 'frequency', message: RECURRING_START_WORDS('weekly · Wed', '2027-04-06', '2027-04-07') });
  // A morning in Tokyo: Monday is its instant's UTC day, not its own.
  assert.deepEqual(read({ day: '2027-04-06', time: '06:30', end: '07:30', frequency: 'FREQ=WEEKLY;BYDAY=MO' }, TOKYO), { ok: false, field: 'frequency', message: RECURRING_START_WORDS('weekly · Mon', '2027-04-06', '2027-04-12') });
  // One-time as it was.
  const one = read({ recurring: 'one-time' });
  assert.ok(one.ok);
  assert.equal(one.value.rule, null);
  // Before any write: the form reads the rule first and stops on a refusal; the check sits after the compile, before the END TIME refusal.
  const form = code(FORM);
  const reads = form.indexOf('const read = expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date());'); // VIA-01 (2026-11-30): the draft read with the booked via picked or typed, as the vendor
  assert.ok(reads > 0 && form.indexOf('if (!read.ok) { refuse(read.field, read.message); return; }', reads) > reads, 'the form stops on the rule’s refusal');
  const writes = [...form.matchAll(/await (createStay|createOneOff|setLineMinutes|addVendor|setVendor|setVendorTag|setStopRecord)\(/g)];
  assert.deepEqual(writes.map((m) => m[1]), ['createOneOff', 'setLineMinutes', 'addVendor', 'addVendor', 'setVendor', 'setVendorTag', 'setVendorTag', 'setStopRecord'], 'its eight writes, in their order'); // VIA-01 (2026-11-30): eight — the booked via added after the vendor, its tag after the vendor's · ROWPLACE-01 (2026-11-30): six — createStay, the trip's write, first until then
  for (const m of writes) {
    if (m.index === undefined) return assert.fail(`${m[1]}: matched with no place in the form`);
    assert.ok(m.index > reads, `${m[1]} comes after the rule's reading`);
  }
  const rules = code(RULES);
  assert.match(rules, /if \(!compiled\.ok\) return refuseExpense\('frequency', compiled\.words\);\n\s*const first = firstRuleDay\(compiled\.rule, draft\.day, zone\);\n\s*if \(first !== draft\.day\) return refuseExpense\('frequency', RECURRING_START_WORDS\(frequencyWords\(compiled\.rule, draft\.day\), draft\.day, first\)\);\n\s*rule = compiled\.rule;/);
  assert.ok(rules.indexOf('const first = firstRuleDay(compiled.rule, draft.day, zone);') < rules.indexOf("if (rule !== null && !allDay && minutes === null) return refuseExpense('end', END_TIME_REQUIRED_WORDS);"), 'before the END TIME refusal');
});
