/**
 * FOOT-01 (Alex, 2026-12-03) — A STOP'S MONEY COUNTS ONCE IN THE CALENDAR'S DAILY TOTALS.
 *
 * The grid holds a tile on every day it spans, and both daily totals (the week/day footer and the month cell) add perDayBudget
 * for every tile a day holds. An all-day lodging stay over several days keeps its nightly split. Every other tile counts its
 * amount ONCE, on the first day the grid files it under (CalendarGrid.tsx firstDayOf — its instant's day in the display zone
 * when it carries a stored instant, else its startDate), and 0 on every other day it spans. Until then it was added on each of
 * them, and since CAL-END a stop past midnight spans its days.
 *
 * perDayBudget is driven directly (exported for this file alone); the two totals and the shared first-day rule are read as text
 * with comments stripped (code()). Made-up names and amounts only ("Harbor Lodge", $420), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import * as Grid from '../../components/shared/CalendarGrid';
import { perDayBudget, type CalendarEvent } from '../../components/shared/CalendarGrid';

const GRID = 'src/components/shared/CalendarGrid.tsx';
const MODES = ['local', 'home'] as const;

const tile = (over: Partial<CalendarEvent>): CalendarEvent => ({ id: 'harbor', source: 'routines', title: 'Harbor Lodge', startDate: '2027-03-01', ...over });
/** `count` day keys from `first`, one a day. */
const daysFrom = (first: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => new Date(Date.parse(`${first}T00:00:00.000Z`) + i * 86_400_000).toISOString().slice(0, 10));
const across = (e: CalendarEvent, days: readonly string[], mode: (typeof MODES)[number]) => days.map((d) => perDayBudget(e, d, mode));
const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);

// ── T1 · A TIMED STOP PAST MIDNIGHT COUNTS ONCE ──────────────────────────────

test('T1 a timed tile 2027-03-01 15:00 → endDate 2027-03-08, $420, coded 9400 → 420 on 03-01, 0 on 03-02 … 03-08', () => {
  const stop = tile({ title: 'Harbor Kayak Week', startDate: '2027-03-01', startTime: '15:00', endDate: '2027-03-08', endTime: '11:00', budgetAmount: 420, coaCode: 'P-9400' });
  for (const mode of MODES) {
    const daily = across(stop, daysFrom('2027-03-01', 8), mode);
    assert.deepEqual(daily, [420, 0, 0, 0, 0, 0, 0, 0], mode);
    assert.equal(sum(daily), 420, `${mode}: the week sums to the stop's price, once`);
  }
});

// ── T2 · AN ALL-DAY LODGING STAY KEEPS ITS NIGHTLY SPLIT ─────────────────────

test('T2 an all-day stay coded P-9200, 03-01 → 03-08, $420 → 60 on 03-01 … 03-07, 0 on 03-08 — as today', () => {
  const stay = tile({ title: 'Harbor Lodge', startDate: '2027-03-01', endDate: '2027-03-08', budgetAmount: 420, coaCode: 'P-9200' });
  for (const mode of MODES) {
    const daily = across(stay, daysFrom('2027-03-01', 8), mode);
    assert.deepEqual(daily, [60, 60, 60, 60, 60, 60, 60, 0], mode);
    assert.equal(sum(daily), 420);
  }
});

// ── T3 · A SINGLE-DAY TILE: ITS FULL AMOUNT ON ITS DAY ───────────────────────

test('T3 a single-day tile → its full amount on its day', () => {
  const kayak = tile({ title: 'Harbor Kayak', startDate: '2027-03-02', startTime: '09:00', endTime: '10:30', budgetAmount: 40, coaCode: 'P-9400' });
  for (const mode of MODES) assert.deepEqual(across(kayak, ['2027-03-01', '2027-03-02', '2027-03-03'], mode), [0, 40, 0], mode);
  // A stored @db.Date arrives as a full ISO datetime — the same day (parseDate reads its date part).
  assert.equal(perDayBudget({ ...kayak, startDate: '2027-03-02T00:00:00.000Z' }, '2027-03-02', 'local'), 40);
  assert.equal(perDayBudget(tile({ title: 'Harbor Pass', startDate: '2027-03-02' }), '2027-03-02', 'local'), 0, 'no amount, nothing added');
});

// ── T4 · AN ALL-DAY TILE NOT CODED 9200 COUNTS ONCE ──────────────────────────

test('T4 an all-day tile over three days not coded 9200, $90 → 90 on its first day, 0 on the other two', () => {
  const fair = tile({ title: 'Harbor Fair', startDate: '2027-03-03', endDate: '2027-03-05', budgetAmount: 90, coaCode: 'P-9400' });
  for (const mode of MODES) assert.deepEqual(across(fair, daysFrom('2027-03-03', 3), mode), [90, 0, 0], mode);
});

// ── T5 · A TIMED TILE CODED 9200: ONCE — THE SPLIT IS AN ALL-DAY STAY'S ALONE ─

test('T5 a timed tile coded 9200 over several days → once, on its first day (the split is an all-day stay’s alone, as today’s test of it)', () => {
  const late = tile({ title: 'Harbor Lodge', startDate: '2027-03-01', startTime: '15:00', endDate: '2027-03-08', endTime: '11:00', budgetAmount: 420, coaCode: 'P-9200' });
  for (const mode of MODES) assert.deepEqual(across(late, daysFrom('2027-03-01', 8), mode), [420, 0, 0, 0, 0, 0, 0, 0], mode);
});

// ── T6 · BOTH TOTALS READ perDayBudget; THE FIRST DAY IS THE GRID'S OWN ──────

test('T6 both totals read perDayBudget with the zone toggle; the day buckets and the money read one first-day rule; the lodging split unchanged', () => {
  const grid = code(GRID);
  assert.match(grid, /const total = dayEvents\.reduce\(\(s, e\) => s \+ perDayBudget\(e, dateToKey\(day\), tzMode\), 0\);/, 'the week/day footer');
  assert.match(grid, /const dayTotal = dayEvents\.reduce\(\(sum, e\) => sum \+ perDayBudget\(e, dateToKey\(date\), tzMode\), 0\);/, 'the month cell');
  assert.equal((grid.match(/perDayBudget\(/g) ?? []).length, 3, 'its definition and the two totals — no other reader');
  assert.match(grid, /const \{ key: startKey, minute: startMinForSpan \} = firstDayOf\(e, tzMode\);\n\s*pushOn\(startKey, e\);/, 'the grid files a tile under firstDayOf’s day');
  assert.match(grid, /if \(!isLodgingSpannedAllDay\) return dayKey === firstDayOf\(e, tzMode\)\.key \? full : 0;/, 'and counts its money there');
  assert.equal((grid.match(/firstDayOf\(/g) ?? []).length, 3, 'its definition, the day buckets, the money');
  assert.match(grid, /const LODGING_COA_CODE = '9200';/);
  assert.match(grid, /isLodgingCoa\(e\.coaCode\) && !e\.startTime && !!e\.endDate && e\.endDate !== e\.startDate;/);
  assert.match(grid, /if \(nights <= 0\) return dayKey === dateToKey\(startD\) \? full : 0;\n\s*return dayKey === dateToKey\(endD\) \? 0 : full \/ nights;/);
  assert.deepEqual(Object.keys(Grid).sort(), ['default', 'monthStopRowsOf', 'monthStopsShown', 'perDayBudget'], 'perDayBudget exported for this file, the month list’s two pure functions for calMonth.test.ts, nothing else'); // CAL-MONTH (2026-12-04): monthStopRowsOf and monthStopsShown joined — ['default', 'perDayBudget'] until then
});

// ── T7 · A TILE WITH A STORED INSTANT: ONCE, ON THE DAY THE GRID FILES IT UNDER ─

test('T7 a tile with a stored instant counts once, on the first day the grid files it under — its instant’s day in the display zone — never dropped', () => {
  // 09:00 on 03-01 in its own zone (UTC+9) is 16:00 on 02-28 in the home anchor.
  const flight = tile({ id: 'harbor-air', source: 'trip', title: 'Harbor Air 12', startDate: '2027-03-01', startTime: '09:00', endDate: '2027-03-01', endTime: '14:00', durationMinutes: 300, startAt: '2027-03-01T00:00:00.000Z', startZone: 'Asia/Tokyo', budgetAmount: 300, coaCode: 'P-9100' });
  assert.deepEqual(across(flight, ['2027-02-28', '2027-03-01'], 'local'), [0, 300], 'Trip Local: its own zone’s day');
  assert.deepEqual(across(flight, ['2027-02-28', '2027-03-01'], 'home'), [300, 0], 'Home: the anchor’s day — the day the grid files it under, not its startDate');
  // 22:00 on 03-01 for ten hours: the grid files it on 03-01 and 03-02 (Trip Local) — counted once, on the first.
  const redEye = { ...flight, id: 'harbor-night', title: 'Harbor Air 14', endDate: '2027-03-02', endTime: '08:00', durationMinutes: 600, startAt: '2027-03-01T13:00:00.000Z', budgetAmount: 500 };
  assert.deepEqual(across(redEye, ['2027-03-01', '2027-03-02'], 'local'), [500, 0]);
  assert.deepEqual(across(redEye, ['2027-03-01', '2027-03-02'], 'home'), [500, 0], 'Home: 05:00 → 15:00 on 03-01');
});
