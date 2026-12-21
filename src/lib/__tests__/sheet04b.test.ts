/**
 * SHEET-04b (Alex's yes, 2026-12-02 — "Yes, show every row") — ALL SHOWS EVERY ROW.
 *
 * ALL's span, nothing else. TO reaches the first day of every open-ended plan that starts after every other row's last day: after its ONE
 * aggregate, allSpanAsked (ledgerAnswer.ts) reads — once, user-scoped — the caller's active routines with no end_date starting after the base TO,
 * and hands each one's first day (ledger.ts firstPlanDayOf: the first day it still has from its START DATE, its removed days skipped, at most
 * RULE_DAY_HORIZON days on) to allSpanOf as firstDays. ALL has no day limit; a span asked by FROM and TO keeps LEDGER_SPAN_MAX_DAYS. The order
 * refusal stands. The registry's three cited lines do not move.
 *
 * Driven over made-up facts and plans and a stand-in client that records what it is asked — no database, no request. Made-up names, places and
 * amounts only ("Harbor Desk", $10 a day), 2027 and 2028 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { isPlanFirstDay } from '../operations/removeDays';
import { routineOccurrencesOn, type RoutineDayInput } from '../operations/routineDay';
import { allOrderWords, allSpanOf, firstPlanDayOf, spanDays, spanInput, spanWords } from '../operations/ledger';
import { allSpanAsked } from '../operations/ledgerAnswer';

const LEDGER = 'src/lib/operations/ledger.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';

const TODAY = '2027-03-10';
const at = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
const shift = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00.000Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** An open-ended plan as the routines table holds it — the five fields the read selects. */
const plan = (rule: string, start: string, zone: string, removed: readonly string[] = []): RoutineDayInput => ({ schedule_rrule: rule, timezone: zone, start_date: at(start), end_date: null, removed_days: removed.map(at) });
/** Harbor Desk — a desk rented every day at 09:00, $10 a day, from Monday 3 May 2027, no end. */
const DESK = (removed: readonly string[] = []): RoutineDayInput => plan('FREQ=DAILY;BYHOUR=9;BYMINUTE=0;BYSECOND=0', '2027-05-03', 'America/Los_Angeles', removed);

type Asked = readonly [string, unknown];
/** A stand-in client: every model's every method recorded with its arguments; the aggregate and findMany answer as handed. */
const standIn = (aggregate: unknown, plans: readonly RoutineDayInput[]) => {
  const asked: Asked[] = [];
  const db = new Proxy({}, {
    get: (_models, model) => new Proxy({}, {
      get: (_methods, method) => async (args: unknown) => {
        asked.push([`${String(model)}.${String(method)}`, args]);
        if (model === 'operations_routines' && method === 'aggregate') return aggregate;
        if (model === 'operations_routines' && method === 'findMany') return plans;
        throw new Error(`the stand-in was asked ${String(model)}.${String(method)}`);
      },
    }),
  }) as unknown as Parameters<typeof allSpanAsked>[0];
  return { db, asked };
};
const days = (first: string | null, lastEnd: string | null, lastCoversTo: string | null) => ({ _min: { start_date: first === null ? null : at(first) }, _max: { end_date: lastEnd === null ? null : at(lastEnd), covers_to: lastCoversTo === null ? null : at(lastCoversTo) } });

// ── T1 · A PLAN STARTING AFTER EVERY OTHER ROW ───────────────────────────────

test('T1 an open-ended daily plan starting after every other row’s last day: TO is its first day — the plan shows from it', async () => {
  assert.equal(firstPlanDayOf(DESK()), '2027-05-03');
  // The rows: from 2027-01-04, the last one-off ending 2027-03-20 — and Harbor Desk from 2027-05-03, no end.
  const { db } = standIn(days('2027-01-04', '2027-03-20', null), [DESK()]);
  assert.deepEqual(await allSpanAsked(db, 'user-harbor', TODAY), { ok: true, from: '2027-01-04', to: '2027-05-03' });
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-03-20', lastCoversTo: null, firstDays: ['2027-05-03'] }, TODAY), { ok: true, from: '2027-01-04', to: '2027-05-03' });
  // Without it, TO stopped at the last row: the plan saved, and no row of it showed.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-03-20', lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: '2027-01-04', to: '2027-03-20' });
});

// ── T2 · ITS START DATE REMOVED ──────────────────────────────────────────────

test('T2 the same plan with its START DATE removed: TO is its next day', async () => {
  assert.equal(firstPlanDayOf(DESK(['2027-05-03'])), '2027-05-04');
  const { db } = standIn(days('2027-01-04', '2027-03-20', null), [DESK(['2027-05-03'])]);
  assert.deepEqual(await allSpanAsked(db, 'user-harbor', TODAY), { ok: true, from: '2027-01-04', to: '2027-05-04' });
  assert.equal(firstPlanDayOf(DESK(['2027-05-03', '2027-05-04', '2027-05-05'])), '2027-05-06', 'every removed day skipped');
});

// ── T3 · EVERY DAY WITHIN THE HORIZON REMOVED ────────────────────────────────

test('T3 every day of it within RULE_DAY_HORIZON removed: it adds nothing — and, the only routine, FROM after TO is refused in allOrderWords’ terms, as before', async () => {
  const gone = DESK(Array.from({ length: 401 }, (_, i) => shift('2027-05-03', i)));
  assert.equal(firstPlanDayOf(gone), null, 'no day to show');
  const withRows = standIn(days('2027-01-04', '2027-03-20', null), [gone]);
  assert.deepEqual(await allSpanAsked(withRows.db, 'user-harbor', TODAY), { ok: true, from: '2027-01-04', to: '2027-03-20' }, 'TO as the other rows make it');
  const alone = standIn(days('2027-05-03', null, null), [gone]);
  assert.deepEqual(await allSpanAsked(alone.db, 'user-harbor', TODAY), { ok: false, field: 'all', message: allOrderWords('2027-05-03', TODAY) });
  assert.equal(allOrderWords('2027-05-03', TODAY), 'ALL, 2027-05-03 to 2027-03-10: to 2027-03-10 is before from 2027-05-03');
});

// ── T4 · NO DAY LIMIT ON ALL ─────────────────────────────────────────────────

test('T4 ALL over 416 days and over three years: its FROM and TO as worked out, no refusal — a span asked by FROM and TO still refuses 401 days in spanWords’ terms', () => {
  assert.equal(spanDays('2027-01-01', '2028-02-20'), 416);
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-01', lastEnd: '2028-02-20', lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: '2027-01-01', to: '2028-02-20' });
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-01', lastEnd: '2028-02-20', lastCoversTo: '2029-11-30', firstDays: ['2030-02-01'] }, TODAY), { ok: true, from: '2027-01-01', to: '2030-02-01' }, 'three years and a month');
  assert.deepEqual(spanInput('2027-01-01', '2028-02-05'), { ok: false, field: 'to', message: spanWords(401) });
  assert.deepEqual(spanInput('2027-01-01', '2028-02-04'), { ok: true, from: '2027-01-01', to: '2028-02-04' }, '400 days, as before');
});

// ── T5 · THE ONE READ ────────────────────────────────────────────────────────

test('T5 allSpanAsked asks the one aggregate, then one findMany — the caller’s, active, no end_date, starting after the base TO, the five fields — and nothing else', async () => {
  const select = { schedule_rrule: true, timezone: true, start_date: true, end_date: true, removed_days: true };
  const aggregate = { where: { user_id: 'user-harbor', is_active: true }, _min: { start_date: true }, _max: { end_date: true, covers_to: true } };
  // The base TO: the latest of today, the last end_date and the last covers_to — here a booking's last day.
  const booked = standIn(days('2027-01-04', '2027-03-20', '2027-04-02'), []);
  assert.deepEqual(await allSpanAsked(booked.db, 'user-harbor', TODAY), { ok: true, from: '2027-01-04', to: '2027-04-02' });
  assert.deepEqual(booked.asked, [
    ['operations_routines.aggregate', aggregate],
    ['operations_routines.findMany', { where: { user_id: 'user-harbor', is_active: true, end_date: null, start_date: { gt: at('2027-04-02') } }, select }],
  ]);
  // Today the latest: the bound is today.
  const quiet = standIn(days('2027-01-04', '2027-02-01', null), []);
  await allSpanAsked(quiet.db, 'user-harbor', TODAY);
  assert.deepEqual(quiet.asked[1], ['operations_routines.findMany', { where: { user_id: 'user-harbor', is_active: true, end_date: null, start_date: { gt: at(TODAY) } }, select }]);
  // In the source: one aggregate and one findMany in the function, the client handed in.
  const a = code(ANSWER);
  const body = a.slice(a.indexOf('export async function allSpanAsked('));
  assert.deepEqual([(body.match(/\.aggregate\(/g) ?? []).length, (body.match(/\.findMany\(/g) ?? []).length, (body.match(/\.findFirst\(|prisma\./g) ?? []).length], [1, 1, 0]);
});

// ── T6 · ONE READING OF A PLAN'S FIRST DAY ───────────────────────────────────

test('T6 firstPlanDayOf agrees with isPlanFirstDay — a daily, a weekly and a monthly plan, with and without removed days, in a zone behind UTC and one ahead — and it is a day the plan happens on, read in its zone', () => {
  const RULES = { daily: 'FREQ=DAILY;BYHOUR=6;BYMINUTE=0;BYSECOND=0', weekly: 'FREQ=WEEKLY;BYDAY=WE;BYHOUR=18;BYMINUTE=30;BYSECOND=0', monthly: 'FREQ=MONTHLY;BYMONTHDAY=15;BYHOUR=7;BYMINUTE=0;BYSECOND=0' } as const;
  // From Tuesday 1 June 2027: the first day of each, and the next when it is removed.
  const WANT: Readonly<Record<keyof typeof RULES, readonly [string, string]>> = { daily: ['2027-06-01', '2027-06-02'], weekly: ['2027-06-02', '2027-06-09'], monthly: ['2027-06-15', '2027-07-15'] };
  for (const zone of ['America/Los_Angeles', 'Pacific/Auckland']) {
    for (const [kind, rule] of Object.entries(RULES) as [keyof typeof RULES, string][]) {
      const [first, next] = WANT[kind];
      for (const [removed, want] of [[[], first], [[first], next]] as const) {
        const p = plan(rule, '2027-06-01', zone, removed);
        const day = firstPlanDayOf(p);
        assert.equal(day, want, `${kind} in ${zone}${removed.length > 0 ? ', its first day removed' : ''}`);
        if (day === null) return assert.fail('a first day');
        assert.equal(isPlanFirstDay(p, day), true, `isPlanFirstDay agrees — ${kind} in ${zone}`);
        assert.equal(routineOccurrencesOn(p, day, day).length, 1, 'a day the plan happens on');
        const after = routineOccurrencesOn(p, shift(day, 1), shift(day, 40)).length > 0;
        assert.ok(after, 'and days after it');
      }
    }
  }
  // A plan with no START DATE has none to read from.
  assert.throws(() => firstPlanDayOf({ ...DESK(), start_date: null }), /ledger: a plan with no Start Date has no first day to read/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
});

// ── T7 · THE REGISTRY'S LINES ────────────────────────────────────────────────

test('T7 the three lines held in place are where they were — ledger.ts:1645 and ledgerAnswer.ts:42 and :43, read as text — and the new lines sit below them (PLANWHY-01, 2026-12-04: the first of the three is at ledger.ts:1667 now — the rule file grew above it)', () => {
  const ledger = code(LEDGER).split('\n');
  const answer = code(ANSWER).split('\n');
  assert.equal(ledger[1720], "    case 'days': return daysCellWords(row);"); // PLANWHY-01 (2026-12-04): :1667 — the rule file grew above it (the row's why on both row types, its read at its grain, WHY's cell words); :1645 until then. The registry's Time row cites no line of the rule file (timewide01 T8) — the :1645 in its prose is the dated note of a cite that left with the minutes // RECWHAT-01 (2026-12-05): :1673 — the rule file grew above it again (the row's what on both row types and in both builders); :1667 until then // HOST-03 (2026-12-18): :1721 — the rule file grew above it again (the row's event on both row types and in ledgerOf, the four cells' words); :1673 until then
  assert.equal(answer[41], '  routine: { select: { name: true, timezone: true, role: true, start_time: true, end_time: true } },');
  assert.ok(answer[42].startsWith('  step: { select: { activity: true, time_of_day: true, duration_minutes: true, routine_id: true, routine: { select: { name: true, timezone: true, role: true } } } },'));
  // The new lines sit below them: firstPlanDayOf beside firstRuleDay, allSpanAsked at the answer file's foot.
  assert.ok(ledger.findIndex((l) => l.startsWith('export function firstPlanDayOf(')) > 1672); // RECWHAT-01 (2026-12-05): below :1673 now
  assert.ok(answer.findIndex((l) => l.startsWith('export async function allSpanAsked(')) > 42);
});
