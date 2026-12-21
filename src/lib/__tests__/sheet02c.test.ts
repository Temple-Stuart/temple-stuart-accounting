/**
 * SHEET-02c (Alex, 2026-11-29) — A STOP MAY RUN PAST A DAY.
 *
 * PART 1 — THE LENGTH RUNS ACROSS DAYS. A one-time row's length, in whole minutes on the clock, runs from START DATE at START TIME to END DATE
 * at END TIME (ledger.ts lengthMinutesOf): (END DATE − START DATE) days × 1,440 + (END − START). On one day it is minutesFromTo's — an END
 * before its START ends the next day, an END equal to its START refused; on a later day it is never 0 — equal clocks are whole days. Its reverse
 * (lengthEndOf): END TIME as endClockOf gives it, END DATE ⌊(START + minutes) / 1,440⌋ days after its day. "+ expense" reads a one-time row's
 * END TIME on its END DATE; the sheet's END TIME on a one-off with a line reads it on the row's END DATE as shown; the sheet's END DATE on a
 * timed one-off with an END TIME and a line keeps its END TIME — its line's minutes; a row's END DATE is its length's day; FREQUENCY on a one-off
 * a day or more long is refused. PART 2 — the database CHECK takes a window that crosses midnight (its migration, read as text).
 *
 * HERMETIC: the rule is driven over a fixture built the Budget's own way (budget/days.ts buildRoutineBudgetLines) — no database, no network,
 * the only clock the `now` handed in; the writers over a stand-in fetch. Every plan, place, amount and day below is made up. Source is read with
 * comments stripped (the reader law); no pin names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import { savePlanCell } from '../../components/workbench/operations/ledger/cellSaves';
import {
  END_AT_START_WORDS, EMPTY_EXPENSE, FREQUENCY_DAY_LONG_WORDS, LEDGER_CSV, cellWordsOf, dayLongOneOff, dayTypedWords, endDateBeforeWords, endDayOf, endOf,
  expenseInput, ledgerOf, lengthEndOf, lengthMinutesOf, minutesFromTo, oneOffBody, planCellWrite, planMinutesOf, routineClocksOf, routineSchedulesOf,
  type LedgerEditingPlan, type LedgerInput, type LedgerSheetRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';

// ── THE FIXTURE ──────────────────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round — a local clock is the instant's own
const FROM = '2027-05-03'; // a Monday
const TO = '2027-05-09'; // the Sunday
const NOW = new Date('2027-05-01T12:00:00.000Z'); // before every row — each is still ahead
/** A one-off's rule at a clock — the create route's own shape; a charge's at midnight. */
const once = (clock: string): string => `FREQ=DAILY;COUNT=1;BYHOUR=${Number(clock.slice(0, 2))};BYMINUTE=${Number(clock.slice(3, 5))};BYSECOND=0`;
const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
/** A one-off "+ expense" makes: its dated name, its one line — the TYPE, its budget and code, its minutes. */
const oneOff = (id: string, type: string, day: string, clock: string | null, minutes: number | null, endDate: string, budget: number): RoutinePlanInput => routine({
  id, name: `${type} · ${day}${clock === null ? '' : ` ${clock}`}`, scheduleRrule: once(clock === null ? '00:00' : clock), startDate: day, endDate, role: clock === null ? 'all_day' : 'place',
  steps: [{ id: `${id}-line`, stepOrder: 1, budgetAmount: budget, coaCode: '6400', durationMinutes: minutes, timeOfDay: null }],
});
const ROUTINES: RoutinePlanInput[] = [
  // Monday at 18:30 for a day — 24 hours; its stored end_date (Thursday) later than its length's day.
  oneOff('haul', 'Long Haul', '2027-05-03', '18:30', 1440, '2027-05-06', 900),
  // Tuesday at 23:30 for 7 hours — overnight, ending Wednesday at 06:30.
  oneOff('redeye', 'Red-eye', '2027-05-04', '23:30', 420, '2027-05-05', 300),
  // Wednesday at 22:00 for two hours — ending at midnight exactly.
  oneOff('shift', 'Night Shift', '2027-05-05', '22:00', 120, '2027-05-05', 80),
  // Thursday, all day — a charge whose stored end_date is Saturday.
  oneOff('visa', 'Visa Fee', '2027-05-06', null, null, '2027-05-08', 60),
  // Friday at 09:00 with no END TIME — its stored end_date Sunday.
  oneOff('transfer', 'Transfer', '2027-05-07', '09:00', null, '2027-05-09', 40),
  // Saturday at 14:00 for ninety minutes — a row of one day.
  oneOff('layover', 'Layover', '2027-05-08', '14:00', 90, '2027-05-08', 25),
];
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, {
  name: r.name, timezone: r.timezone, steps: new Map(r.steps.map((s) => [s.id, { activity: r.name.slice(0, r.name.indexOf(' · ')), timeOfDay: null }])),
}]));
const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const INPUT: LedgerInput = {
  from: FROM, to: TO, now: NOW, records: [], links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: new Map(ROUTINES.map((r): [string, string] => [r.id, r.role])), // HOST-03 (2026-12-18): the input says its hosted events — none here
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map(ROUTINES.map((r): [string, string | null] => [r.id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */,
  accounts: [{ entityId: 'P', code: '6400', name: 'Travel' }], books: [{ id: 'P', entityType: 'personal' }],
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
const HAUL = rowOf('Long Haul', '2027-05-03');
const REDEYE = rowOf('Red-eye', '2027-05-04');
const SHIFT = rowOf('Night Shift', '2027-05-05');
const VISA = rowOf('Visa Fee', '2027-05-06');
const TRANSFER = rowOf('Transfer', '2027-05-07');
const LAYOVER = rowOf('Layover', '2027-05-08');
/** The blank row as he types a one-time stop — every box the rule requires. */
const DRAFT = { ...EMPTY_EXPENSE, day: '2027-05-03', time: '18:30', name: 'Long Haul', amount: '900.00', coa: '6400', book: 'P' };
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

// ── T1 THE RULE ──────────────────────────────────────────────────────────────

test('T1 the rule: a one-time row’s length from START DATE at START TIME to END DATE at END TIME — 24 hours, 7 hours overnight, 42 hours, 48 hours, no cap at a day; on one day minutesFromTo’s (an END before its START the next day, an END at its START 0); an END DATE before its START DATE thrown by name', () => {
  assert.equal(lengthMinutesOf('2027-05-03', '18:30', '2027-05-04', '18:30'), 1440, '24 hours — equal clocks a day apart');
  assert.equal(lengthMinutesOf('2027-05-04', '23:30', '2027-05-05', '06:30'), 420, '7 hours overnight, its END DATE the next day');
  assert.equal(lengthMinutesOf('2027-05-03', '18:30', '2027-05-05', '12:30'), 2520, '42 hours — its END TIME six hours short of its START TIME, a day after the next');
  assert.equal(lengthMinutesOf('2027-05-03', '18:30', '2027-05-05', '18:30'), 2880, '48 hours');
  assert.equal(lengthMinutesOf('2027-05-03', '00:00', '2027-06-02', '00:00'), 30 * 1440, 'thirty days — no cap at a day');
  assert.equal(lengthMinutesOf('2027-05-03', '23:59', '2027-05-04', '00:00'), 1, 'a later day is never 0 — one minute past midnight');
  // On one day: minutesFromTo's — the same as before.
  for (const [start, end] of [['18:00', '20:00'], ['23:30', '06:30'], ['22:00', '00:00'], ['09:15', '09:14']] as const) {
    assert.equal(lengthMinutesOf('2027-05-04', start, '2027-05-04', end), minutesFromTo(start, end), `${start}–${end} on one day`);
  }
  assert.equal(lengthMinutesOf('2027-05-04', '23:30', '2027-05-04', '06:30'), 420, 'an END before its START ends the next day');
  assert.equal(lengthMinutesOf('2027-05-03', '18:30', '2027-05-03', '18:30'), 0, 'an END at its START on one day — 0, refused by the callers');
  assert.throws(() => lengthMinutesOf('2027-05-03', '18:30', '2027-05-02', '20:00'), /End Date 2027-05-02 is before Start Date 2027-05-03/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // Read in the source: one rule — one day by minutesFromTo, a later day by the sum (the span's days, the clocks' difference).
  assert.match(code(RULES), /export function lengthMinutesOf\(startDay: string, start: string, endDay: string, end: string\): number \{\n\s*if \(endDay < startDay\) throw new Error\([^\n]*\);\n\s*if \(endDay === startDay\) return minutesFromTo\(start, end\);\n\s*return \(spanDays\(startDay, endDay\) - 1\) \* DAY_MINUTES \+ clockMinutesOf\(end\) - clockMinutesOf\(start\);\n\}/);
});

// ── T2 ITS REVERSE ───────────────────────────────────────────────────────────

test('T2 its reverse: END DATE and END TIME from START and minutes — ⌊(START + minutes) / 1,440⌋ days after its day, the clock endClockOf’s; one ending at midnight exactly; the rule and its reverse agree', () => {
  assert.deepEqual(lengthEndOf('2027-05-03', '18:30', 1440), { endDay: '2027-05-04', end: '18:30' });
  assert.deepEqual(lengthEndOf('2027-05-04', '23:30', 420), { endDay: '2027-05-05', end: '06:30' });
  assert.deepEqual(lengthEndOf('2027-05-03', '18:30', 2520), { endDay: '2027-05-05', end: '12:30' });
  assert.deepEqual(lengthEndOf('2027-05-05', '22:00', 120), { endDay: '2027-05-06', end: '00:00' }, 'midnight exactly — the next day at 00:00');
  assert.deepEqual(lengthEndOf('2027-05-05', '22:00', 119), { endDay: '2027-05-05', end: '23:59' }, 'a minute short of it — the same day');
  assert.deepEqual(lengthEndOf('2027-05-08', '14:00', 90), { endDay: '2027-05-08', end: '15:30' }, 'a row of one day');
  assert.deepEqual(lengthEndOf('2027-05-08', '14:00', 0), { endDay: '2027-05-08', end: '14:00' }, 'no minutes past START');
  assert.deepEqual(lengthEndOf('2027-05-31', '20:00', 300), { endDay: '2027-06-01', end: '01:00' }, 'across a month');
  for (const minutes of [1, 59, 420, 1439, 1440, 1441, 2520, 2880, 10_000]) {
    const { endDay, end } = lengthEndOf('2027-05-03', '18:30', minutes);
    assert.equal(lengthMinutesOf('2027-05-03', '18:30', endDay, end), minutes, `${minutes} minutes there and back`);
  }
  // The sheet's END DATE reads it: a row with a START and minutes ends on its length's day — not its one-off's stored end_date; with no length, as before.
  assert.equal(endDayOf('2027-05-03', '18:30', 1440, '2027-05-06'), '2027-05-04', 'its length, not its later end_date');
  assert.equal(endDayOf('2027-05-07', '09:00', null, '2027-05-09'), '2027-05-09', 'no END TIME: its later end_date');
  assert.equal(endDayOf('2027-05-06', null, null, '2027-05-08'), '2027-05-08', 'a charge: its later end_date');
  assert.equal(endDayOf('2027-05-06', null, null, null), '2027-05-06', 'a charge of one day: its day');
});

// ── T3 "+ EXPENSE" ───────────────────────────────────────────────────────────

test('T3 "+ expense": a one-time row’s END TIME read on its END DATE — 24 hours, 7 hours and 42 hours saved with those minutes, the END step writing them; equal clocks on one day refused; END DATE blank as before; an END DATE before START DATE refused; a recurring row reads END TIME on its own day, as before', () => {
  const read = (over: Partial<typeof DRAFT>) => expenseInput({ ...DRAFT, ...over }, ZONE, NOW);
  for (const [day, time, endDate, end, minutes] of [['2027-05-03', '18:30', '2027-05-04', '18:30', 1440], ['2027-05-04', '23:30', '2027-05-05', '06:30', 420], ['2027-05-03', '18:30', '2027-05-05', '12:30', 2520]] as const) {
    const v = read({ day, time, endDate, end });
    assert.ok(v.ok, `${day} ${time} → ${endDate} ${end}`);
    assert.equal(v.value.minutes, minutes, `${minutes} minutes`);
    assert.equal(v.value.rule, null, 'one-time');
    const body = oneOffBody(v.value);
    assert.deepEqual([body.start_date, body.end_date, body.start_time, body.end_time], [day, endDate, time, ''], 'its days, its START — its END on its line');
  }
  // Equal clocks on one day — refused, in the rule's words; END DATE blank is its START DATE.
  assert.deepEqual(read({ endDate: '2027-05-03', end: '18:30' }), { ok: false, field: 'end', message: END_AT_START_WORDS });
  assert.deepEqual(read({ end: '18:30' }), { ok: false, field: 'end', message: END_AT_START_WORDS }, 'END DATE blank — one day');
  const overnight = read({ day: '2027-05-04', time: '23:30', end: '06:30' });
  assert.ok(overnight.ok && overnight.value.minutes === 420 && overnight.value.endDate === '2027-05-04', 'END DATE blank: an END before its START ends the next day, as before');
  assert.deepEqual(read({ endDate: '2027-05-02', end: '20:00' }), { ok: false, field: 'endDate', message: endDateBeforeWords('2027-05-03', '2027-05-02') });
  // A recurring row: END TIME on its own day — two hours, not a day and two.
  const recurring = read({ recurring: 'recurring', frequency: 'FREQ=WEEKLY;BYDAY=MO', end: '20:30' }); // SHEET-03 (2026-11-29): no END DATE — one on a recurring row is refused by name now (RECURRING_END_DATE_WORDS, sheet03.test.ts); `endDate: '2027-05-04'` until then · RECUR-01 (2026-11-30): an END DATE on a recurring row is the plan's last day now (`until`, recur01.test.ts); this row still types none
  assert.ok(recurring.ok);
  assert.equal(recurring.value.minutes, 120);
  assert.deepEqual(read({ recurring: 'recurring', frequency: 'FREQ=WEEKLY;BYDAY=MO', end: '18:30' }), /* SHEET-03 (2026-11-29): no END DATE, as above */ { ok: false, field: 'end', message: END_AT_START_WORDS }, 'a recurring row at its START: refused, as before');
  // The END step writes those minutes on the line; the rule reads them by the one rule.
  assert.match(code(FORM), /if \(v\.minutes !== null\) \{\n\s*const timed = await setLineMinutes\(line\.value\.lineId, v\.minutes\);/);
  assert.match(code(RULES), /minutes = rule === null \? lengthMinutesOf\(draft\.day, draft\.time, endDate, draft\.end\) : minutesFromTo\(draft\.time, draft\.end\);\n\s*if \(minutes === 0\) return refuseExpense\('end', END_AT_START_WORDS\);/);
});

// ── T4 THE SHEET'S END TIME ──────────────────────────────────────────────────

test('T4 the sheet’s END TIME on a one-off with a line: read on the row’s END DATE as shown — a ‘minutes’ write of the across-days minutes; a row of one day as before; its START refused there', () => {
  // Friday 09:00, no END TIME yet, its END DATE Sunday (its stored end_date): END TIME 11:00 is two days and two hours.
  assert.equal(TRANSFER.endDay, '2027-05-09');
  assert.deepEqual(planCellWrite(TRANSFER, planOf(TRANSFER), 'end', '11:00'), { ok: true, write: { to: 'minutes', lineId: 'transfer-line', minutes: 2 * 1440 + 120 } });
  // Monday 18:30 for a day: END TIME 20:30 on Tuesday — 26 hours; 18:30 — the day it is.
  assert.deepEqual(planCellWrite(HAUL, planOf(HAUL), 'end', '20:30'), { ok: true, write: { to: 'minutes', lineId: 'haul-line', minutes: 1560 } });
  assert.deepEqual(planCellWrite(HAUL, planOf(HAUL), 'end', '18:30'), { ok: true, write: { to: 'minutes', lineId: 'haul-line', minutes: 1440 } });
  // Wednesday 22:00, ending Thursday 00:00: END TIME 01:00 on Thursday — three hours.
  assert.deepEqual(planCellWrite(SHIFT, planOf(SHIFT), 'end', '01:00'), { ok: true, write: { to: 'minutes', lineId: 'shift-line', minutes: 180 } });
  // A row of one day: an END before its START still ends the next day; at its START, refused.
  assert.equal(LAYOVER.endDay, LAYOVER.day);
  assert.deepEqual(planCellWrite(LAYOVER, planOf(LAYOVER), 'end', '13:00'), { ok: true, write: { to: 'minutes', lineId: 'layover-line', minutes: 1380 } });
  assert.deepEqual(planCellWrite(LAYOVER, planOf(LAYOVER), 'end', '14:00'), { ok: false, words: END_AT_START_WORDS });
  assert.match(code(RULES), /const minutes = editing\.lineId === null \? minutesFromTo\(clock, end\) : lengthMinutesOf\(row\.day, clock, row\.endDay, end\);/);
});

// ── T5 THE SHEET'S END DATE ──────────────────────────────────────────────────

test('T5 the sheet’s END DATE: on a timed one-off with an END TIME and a line its END TIME is kept — a ‘minutes’ write; before its START DATE, or at its START on its own day, refused before anything is sent; a charge and a row with no END TIME write end_date as before', async () => {
  const H = planOf(HAUL);
  assert.deepEqual(planCellWrite(HAUL, H, 'endDate', '2027-05-05'), { ok: true, write: { to: 'minutes', lineId: 'haul-line', minutes: 2880 } }, 'Wednesday at 18:30 — 48 hours');
  assert.deepEqual(planCellWrite(HAUL, H, 'endDate', '2027-05-04'), { ok: true, write: { to: 'minutes', lineId: 'haul-line', minutes: 1440 } });
  assert.deepEqual(planCellWrite(HAUL, H, 'endDate', ''), { ok: false, words: END_AT_START_WORDS }, 'blank — its START DATE, at its START TIME');
  assert.deepEqual(planCellWrite(HAUL, H, 'endDate', '2027-05-03'), { ok: false, words: END_AT_START_WORDS });
  assert.deepEqual(planCellWrite(HAUL, H, 'endDate', '2027-05-02'), { ok: false, words: endDateBeforeWords('2027-05-03', '2027-05-02') });
  assert.deepEqual(planCellWrite(HAUL, H, 'endDate', 'soon'), { ok: false, words: dayTypedWords('soon') });
  const nothing = await standIn([], () => savePlanCell(HAUL, H, 'endDate', '2027-05-02'));
  assert.deepEqual(nothing.result, { ok: false, words: endDateBeforeWords('2027-05-03', '2027-05-02') });
  assert.deepEqual(nothing.sent, [], 'nothing sent');
  const kept = await standIn([[200, { step: { id: 'haul-line' } }]], () => savePlanCell(HAUL, H, 'endDate', '2027-05-05'));
  assert.deepEqual(kept.result, { ok: true });
  assert.deepEqual(kept.sent, [{ url: '/api/operations/routines/steps/haul-line', method: 'PATCH', body: { duration_minutes: 2880 } }], 'the line’s minutes — no end_date');
  // Overnight: its START DATE keeps the 7 hours; Thursday makes it 31.
  assert.deepEqual(planCellWrite(REDEYE, planOf(REDEYE), 'endDate', '2027-05-04'), { ok: true, write: { to: 'minutes', lineId: 'redeye-line', minutes: 420 } });
  assert.deepEqual(planCellWrite(REDEYE, planOf(REDEYE), 'endDate', '2027-05-06'), { ok: true, write: { to: 'minutes', lineId: 'redeye-line', minutes: 1860 } });
  // A charge, and a timed row with no END TIME: end_date, as before.
  assert.deepEqual(planCellWrite(VISA, planOf(VISA), 'endDate', '2027-05-10'), { ok: true, write: { to: 'routine', routineId: 'visa', body: { end_date: '2027-05-10' } } });
  assert.deepEqual(planCellWrite(VISA, planOf(VISA), 'endDate', ''), { ok: true, write: { to: 'routine', routineId: 'visa', body: { end_date: '2027-05-06' } } });
  assert.deepEqual(planCellWrite(TRANSFER, planOf(TRANSFER), 'endDate', '2027-05-10'), { ok: true, write: { to: 'routine', routineId: 'transfer', body: { end_date: '2027-05-10' } } });
});

// ── T6 A ROW'S END DATE FROM ITS LENGTH ──────────────────────────────────────

test('T6 a row’s END DATE from its length — a one-off whose stored end_date is later than its length’s day shows its length’s day; overnight, midnight exactly, one day; a charge and a row with no END TIME as before; the cells and the file say so', () => {
  assert.deepEqual([HAUL.endDay, endOf(HAUL)], ['2027-05-04', '18:30'], 'Monday 18:30 for a day — Tuesday 18:30, not its stored Thursday');
  assert.deepEqual([REDEYE.endDay, endOf(REDEYE)], ['2027-05-05', '06:30']);
  assert.deepEqual([SHIFT.endDay, endOf(SHIFT)], ['2027-05-06', '00:00'], 'midnight exactly — the next day');
  assert.deepEqual([LAYOVER.endDay, endOf(LAYOVER)], ['2027-05-08', '15:30']);
  assert.deepEqual([VISA.endDay, endOf(VISA)], ['2027-05-08', null], 'a charge: its stored end_date');
  assert.deepEqual([TRANSFER.endDay, endOf(TRANSFER)], ['2027-05-09', null], 'no END TIME: its stored end_date');
  assert.deepEqual([cellWordsOf(HAUL, 'endDate'), cellWordsOf(HAUL, 'end'), LEDGER_CSV.endDate(HAUL), LEDGER_CSV.end(HAUL)], ['2027-05-04', '18:30', '2027-05-04', '18:30']);
  assert.match(code(RULES), /export function endDayOf\(day: string, start: string \| null, minutes: number \| null, oneOffEnd: string \| null\): string \{\n\s*if \(start !== null && minutes !== null\) return lengthEndOf\(day, start, minutes\)\.endDay;\n\s*return oneOffEnd !== null && oneOffEnd > day \? oneOffEnd : day;\n\}/);
});

// ── T7 FREQUENCY ON A ONE-OFF A DAY OR MORE LONG ─────────────────────────────

test('T7 FREQUENCY on a one-off a day or more long — 24 hours, a charge or a row with no END TIME ending on a later day — refused before anything is sent; on a 2-hour one-off and a 7-hour overnight one, as before', async () => {
  assert.equal(FREQUENCY_DAY_LONG_WORDS('2027-05-04', '18:30'), 'this row ends 2027-05-04 18:30, a day or more after it starts — a plan\'s window is shorter than a day; bring End Date and End Time inside it first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(FREQUENCY_DAY_LONG_WORDS('2027-05-08', null), 'this row ends 2027-05-08, a day or more after it starts — a plan\'s window is shorter than a day; bring End Date and End Time inside it first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(planCellWrite(HAUL, planOf(HAUL), 'frequency', 'FREQ=WEEKLY;BYDAY=MO'), { ok: false, words: FREQUENCY_DAY_LONG_WORDS('2027-05-04', '18:30') });
  const nothing = await standIn([], () => savePlanCell(HAUL, planOf(HAUL), 'frequency', 'FREQ=WEEKLY;BYDAY=MO'));
  assert.deepEqual(nothing.sent, [], 'nothing sent');
  assert.deepEqual(planCellWrite(VISA, planOf(VISA), 'frequency', 'FREQ=WEEKLY;BYDAY=TH'), { ok: false, words: FREQUENCY_DAY_LONG_WORDS('2027-05-08', null) }, 'a charge ending on a later day');
  assert.deepEqual(planCellWrite(TRANSFER, planOf(TRANSFER), 'frequency', 'FREQ=WEEKLY;BYDAY=FR'), { ok: false, words: FREQUENCY_DAY_LONG_WORDS('2027-05-09', null) }, 'no END TIME, ending on a later day');
  assert.deepEqual([HAUL, VISA, TRANSFER, SHIFT, REDEYE, LAYOVER].map(dayLongOneOff), [true, true, true, false, false, false]);
  // Two hours, ending at midnight — as before: the plan, its START and END TIME, no end.
  assert.deepEqual(planCellWrite(SHIFT, planOf(SHIFT), 'frequency', 'FREQ=WEEKLY;BYDAY=WE'), { ok: true, write: { to: 'plan', routineId: 'shift', body: { cadence_mode: 'custom', custom_rrule: 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=22;BYMINUTE=0;BYSECOND=0', start_time: '22:00', end_time: '00:00', end_date: null, name: 'Night Shift · 2027-05-05 22:00' }, name: 'Night Shift · 2027-05-05 22:00' } }); // PLANNAME-02 (2026-12-02): `name: 'Night Shift'` and `type: 'Night Shift'` until then
  // Seven hours overnight — shorter than a day: as before.
  assert.ok(planCellWrite(REDEYE, planOf(REDEYE), 'frequency', 'FREQ=WEEKLY;BYDAY=TU').ok);
  assert.match(code(RULES), /case 'frequency': \{\n\s*if \(row\.covers !== null\) return \{ ok: false, words: COVERS_REPEAT_WORDS \};\n\s*if \(dayLongOneOff\(row\)\) return \{ ok: false, words: FREQUENCY_DAY_LONG_WORDS\(row\.endDay, endOf\(row\)\) \};/); // SHEET-03 (2026-11-29): a covered one-off's refusal comes first (sheet03.test.ts)
});

// ── T8 PART 2 · THE MIGRATION ────────────────────────────────────────────────

test('T8 the migration, read as text: the May CHECK dropped if it exists, the same name added as MOVE-01’s rule — an end not equal to its start — and nothing else; authored, not applied; schema.prisma holds no CHECK', () => {
  const MIGRATION = 'prisma/migrations/20261129130000_sheet_02c_time_window/migration.sql';
  const statements = code(MIGRATION).split(';').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  assert.deepEqual(statements, [
    'ALTER TABLE "operations_routines" DROP CONSTRAINT IF EXISTS "operations_routines_time_window_check"',
    'ALTER TABLE "operations_routines" ADD CONSTRAINT "operations_routines_time_window_check" CHECK (start_time IS NULL OR end_time IS NULL OR end_time <> start_time)',
  ], 'the drop if it exists, the new CHECK — nothing else');
  // The rule it replaces: the May migration's, end after start — the only migration that named it until now.
  assert.match(code('prisma/migrations/20260518200000_pr_ops_4_8_5_routine_timing/migration.sql'), /ADD CONSTRAINT "operations_routines_time_window_check"\s+CHECK \(start_time IS NULL OR end_time IS NULL OR end_time > start_time\);/);
  // The routes' own rule it takes: only an end equal to its start is refused.
  assert.match(code('src/lib/operations/rruleHelpers.ts'), /export const EMPTY_WINDOW_WORDS = 'end_time equals start_time — the window is empty; an end before the start ends the next day';/);
  // Its header says what applies it, and that it was not applied here.
  const header = comments(MIGRATION);
  for (const words of ['AUTHORED, NOT APPLIED', 'scripts/migrate-gate.ts', 'prisma migrate deploy', 'no psql step', 'IF EXISTS', 'Prisma holds no CHECK']) assert.ok(header.includes(words), `the header says: ${words}`);
  assert.doesNotMatch(code('prisma/schema.prisma'), /time_window_check/, 'schema.prisma holds no CHECK');
});
