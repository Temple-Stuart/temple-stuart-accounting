/**
 * CAL-BOOK (Alex, 2026-12-04) — A BOOKING IS ON EVERY DAY IT COVERS, WITH THAT DAY'S SHARE.
 *
 * The time sheet's row holds a booking's days and price (row.covers, row.cents); its Time tile now carries them — bookedDays and
 * budgetByDay (mapTimeRows.ts timeTileOf, over ledger.ts bookingDaysOf) — and the grid reads them: it files the tile under each day it
 * covers, counts each day's share as the time sheet's TOTAL does (perDayBudget), and names the days between a stop's ends above the
 * hours (tilesBetween — the all-day row and a month day's list). The split is ONE function, budget/days.ts bookingShareCents, which the
 * Budget's booking lines read too — their cents unchanged.
 *
 * HERMETIC — the functions run over stand-in rows and tiles; the grid is read as text with comments stripped (code()). Made-up names,
 * places and amounts only ("Harbor Scooter", "Harbor Hostel", $420), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, functionBody } from '../sourceText';
import { bookingShareCents, buildBookingBudgetLines, type RoutinePlanInput } from '../budget/days';
import { ONE_TIME_WORDS, PLANNED_WORD, bookingDaysOf, type LedgerPlanRow } from '../operations/ledger';
import { timeTileOf } from '../hub/mapTimeRows';
import * as Grid from '../../components/shared/CalendarGrid';
import { monthStopRowsOf, perDayBudget, type CalendarEvent, type SourceConfig } from '../../components/shared/CalendarGrid';
import { GREY_QUARTET } from '../calendar/accountPalette';
import { ROUTINES_SOURCE } from '../hub/mapOperationsRoutines';

const DAYS_FILE = 'src/lib/budget/days.ts';
const GRID = 'src/components/shared/CalendarGrid.tsx';
const SEVEN = ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07'];
const countOf = (text: string, word: RegExp): number => (text.match(word) ?? []).length;
const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** A booking's plan row on the sheet: Harbor Scooter, 2027-03-01 15:00 → 2027-03-08 11:00, $420, covering 03-01 → 03-08 (seven nights). */
const bookingRow = (over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: 'routine_line:scooter-line:2027-03-01T15:00:00.000Z', address: { kind: 'routine_line', id: 'scooter-line', instant: '2027-03-01T15:00:00.000Z' }, match: null,
  day: '2027-03-01', time: '15:00', place: { city: 'Seaview', region: null, country: null }, book: 'Personal', location: null,
  segments: { entity: 'P', location: null, category: '9300', type: null, code: 'P-9300' }, coa: { account: 'P-9300', name: 'Rentals' },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Harbor Scooter', rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // PLANWHY-01 (2026-12-04): the row's why — none here // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 42000, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: 9840, loggedMinutes: null,
  endDay: '2027-03-08', recurring: ONE_TIME_WORDS, frequency: null, covers: { from: '2027-03-01', to: '2027-03-08' }, allDay: false, went: PLANNED_WORD, ...over,
});

// ── T1 · THE SPLIT, ONE FUNCTION ─────────────────────────────────────────────

test('T1 bookingShareCents: 42000 over 7 → 6000 each; 100 over 3 → 33, 33, 34; −100 over 3 sums to −100; every split sums to P — and buildBookingBudgetLines reads it, holds no second copy, and its lines are the cents they were', () => {
  const split = (cents: number, nights: number): number[] => Array.from({ length: nights }, (_, k) => bookingShareCents(cents, nights, k));
  assert.deepEqual(split(42000, 7), [6000, 6000, 6000, 6000, 6000, 6000, 6000]);
  assert.deepEqual(split(100, 3), [33, 33, 34]);
  assert.deepEqual(split(-100, 3), [-34, -33, -33]);
  assert.equal(sum(split(-100, 3)), -100);
  for (const cents of [1, 2, 99, 100, 101, 4000, 42000, 99999, -1, -42001]) {
    for (const nights of [1, 2, 3, 4, 6, 7, 30, 31]) assert.equal(sum(split(cents, nights)), cents, `${cents} over ${nights}`);
  }
  // The Budget's booking lines read the one function — no inline copy of the split is left there.
  const builder = functionBody(code(DAYS_FILE), 'buildBookingBudgetLines') ?? '';
  assert.equal(countOf(builder, /bookingShareCents\(cents\.cents, nights, d\.k\)/g), 2, 'the line and the money that cannot be placed');
  assert.doesNotMatch(builder, /floorDiv\(|shareOf|BigInt\(/, 'no second copy');
  assert.match(functionBody(code(DAYS_FILE), 'bookingShareCents') ?? '', /return Number\(floorDiv\(whole \* BigInt\(k \+ 1\), over\) - floorDiv\(whole \* BigInt\(k\), over\)\);/, 'the expression, verbatim');
  // A booking of 100 cents over three nights inside the range: its lines, cent for cent.
  const scooter: RoutinePlanInput = {
    id: 'scooter', name: 'Harbor Scooter · 2027-03-01 09:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=9;BYMINUTE=0;BYSECOND=0', entityId: 'P', entityType: 'personal', timezone: 'Atlantic/Reykjavik',
    startDate: '2027-03-01', endDate: '2027-03-01', covers: { from: '2027-03-01', to: '2027-03-04' }, removedDays: [], budgetAmount: null, coaCode: null,
    steps: [{ id: 'scooter-line', stepOrder: 0, budgetAmount: 1, coaCode: '6150', durationMinutes: 60, timeOfDay: null }], startTime: '1970-01-01T09:00:00.000Z', endTime: null, role: 'place',
  };
  const built = buildBookingBudgetLines([scooter], '2027-03-01', '2027-03-06');
  assert.deepEqual(built.lines.map((line) => [line.day, line.cents]), [['2027-03-01', 33], ['2027-03-02', 33], ['2027-03-03', 34]]);
  assert.deepEqual(built.notPlaced, []);
});

// ── T2 · A BOOKING ROW'S DAYS ────────────────────────────────────────────────

test('T2 bookingDaysOf: covers 2027-03-01 → 2027-03-08 and 42000 cents → seven days, 03-01 … 03-07, 6000 each; no BUDGET → the seven days, cents null; a row that covers nothing → null', () => {
  assert.deepEqual(bookingDaysOf(bookingRow()), SEVEN.map((day) => ({ day, cents: 6000 })));
  assert.deepEqual(bookingDaysOf(bookingRow({ cents: null })), SEVEN.map((day) => ({ day, cents: null })));
  assert.equal(bookingDaysOf(bookingRow({ covers: null })), null);
  // The uneven price: the days sum to it, by the Budget's own split.
  const uneven = bookingDaysOf(bookingRow({ cents: 100 })) ?? [];
  assert.deepEqual(uneven.map((d) => d.cents), SEVEN.map((_, k) => bookingShareCents(100, 7, k)));
  assert.equal(sum(uneven.map((d) => d.cents ?? Number.NaN)), 100);
});

// ── T3 · THE TILE CARRIES THEM ───────────────────────────────────────────────

test('T3 timeTileOf: the booking row → bookedDays its seven days and budgetByDay 60 on each; with no BUDGET → bookedDays and no budgetByDay; a row that covers nothing → neither', () => {
  const tile = timeTileOf(bookingRow());
  assert.deepEqual(tile.bookedDays, SEVEN);
  assert.deepEqual(tile.budgetByDay, Object.fromEntries(SEVEN.map((day) => [day, 60])));
  assert.equal(tile.budgetAmount, 420, 'its BUDGET as before');
  const unpriced = timeTileOf(bookingRow({ cents: null }));
  assert.deepEqual(unpriced.bookedDays, SEVEN);
  assert.equal('budgetByDay' in unpriced, false);
  const plain = timeTileOf(bookingRow({ covers: null }));
  assert.deepEqual(['bookedDays' in plain, 'budgetByDay' in plain], [false, false]);
  // Its days' money sums to its BUDGET, and its last day — COVERS TO — counts nothing.
  assert.equal(sum([...SEVEN, '2027-03-08'].map((day) => perDayBudget(tile, day, 'local'))), 420);
  assert.equal(perDayBudget(tile, '2027-03-08', 'local'), 0);
});

// ── T4 · A DAY'S MONEY ───────────────────────────────────────────────────────

test('T4 perDayBudget: a tile with budgetByDay → that day’s amount, 0 on a day it does not name (its own first day when that is not covered, and its last); a tile without it → FOOT-01’s rule, and an all-day lodging stay its nightly split', () => {
  const booking: CalendarEvent = {
    id: 'scooter', source: ROUTINES_SOURCE, title: 'Harbor Scooter', startDate: '2027-02-28', startTime: '15:00', endDate: '2027-03-08', endTime: '11:00', budgetAmount: 420,
    bookedDays: SEVEN, budgetByDay: Object.fromEntries(SEVEN.map((day) => [day, 60])),
  };
  assert.equal(perDayBudget(booking, '2027-03-03', 'local'), 60);
  assert.equal(perDayBudget(booking, '2027-02-28', 'local'), 0, 'its first day, not covered');
  assert.equal(perDayBudget(booking, '2027-03-08', 'local'), 0, 'its last day');
  // Without it: FOOT-01's one day, as before.
  const kayak: CalendarEvent = { id: 'kayak', source: ROUTINES_SOURCE, title: 'Harbor Kayak', startDate: '2027-03-01', startTime: '09:00', endTime: '10:00', budgetAmount: 40 };
  assert.deepEqual([perDayBudget(kayak, '2027-03-01', 'local'), perDayBudget(kayak, '2027-03-02', 'local')], [40, 0]);
  // And a Travel-tab stay with no stated check-in: its nightly split, as before.
  const hostel: CalendarEvent = { id: 'hostel', source: 'trip', title: 'Harbor Hostel', startDate: '2027-03-01', endDate: '2027-03-04', coaCode: 'P-9200', budgetAmount: 300 };
  assert.deepEqual(['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04'].map((day) => perDayBudget(hostel, day, 'local')), [100, 100, 100, 0]);
  // budgetByDay is read first.
  assert.match(functionBody(code(GRID), 'perDayBudget') ?? '', /^export function perDayBudget\(e: CalendarEvent, dayKey: string, tzMode: TzMode\): number \{\n {2}if \(e\.budgetByDay !== undefined\) return dayKey in e\.budgetByDay \? e\.budgetByDay\[dayKey\] : 0;\n/);
});

// ── T5 · THE GRID ────────────────────────────────────────────────────────────

test('T5 the grid: eventsByDateKey files a tile under each booked day; the all-day row lists the all-day tiles then tilesBetween’s, a between tile by its title and an all-day tile by allDayWords; tilesBetween is read by the row and the month list, stands outside the builder span, and the span holds no new function and no Math.max', () => {
  const grid = code(GRID);
  assert.match(grid, /pushOn\(startKey, e\);\s*if \(e\.bookedDays !== undefined\) for \(const day of e\.bookedDays\) pushOn\(day, e\);/, 'filed under each booked day, after its first');
  assert.match(grid, /return \[\.\.\.dayEvts\.filter\(e => !e\.startTime\), \.\.\.tilesBetween\(dayEvts, getBlocksForDay\(dateToKey\(day\), dayEvts, tzMode\)\)\];/, 'the all-day tiles, then the days between');
  assert.match(grid, /\n\s*\{event\.startTime \? event\.title : allDayWords\(event\)\}\n\s*<\/div>/, 'a between tile by its title, an all-day tile by allDayWords');
  assert.match(grid, /data-lodging-unstated=\{!event\.startTime && event\.itemType === 'lodging' \? 'true' : undefined\}/, 'the stay flag on an all-day tile only');
  assert.match(grid, /\{evts\.slice\(0, 3\)\.map\(\(event, i\) => \{/, 'the three-a-day cap stands');
  assert.match(grid, /\{evts\.length > 3 && <div className="text-\[10px\] text-text-muted px-1">\+\{evts\.length - 3\}<\/div>\}/, 'and its "+N"');
  // tilesBetween: one function, read twice, the month list's inline filter gone.
  assert.equal(countOf(grid, /\btilesBetween\(/g), 3, 'its definition, the all-day row, the month list');
  assert.match(functionBody(grid, 'monthStopRowsOf') ?? '', /const between = tilesBetween\(dayEvents, blocks\)\.map\(/);
  assert.doesNotMatch(functionBody(grid, 'monthStopRowsOf') ?? '', /blocks\.some\(/, 'no second copy in the list');
  assert.deepEqual(Object.keys(Grid).sort(), ['default', 'monthStopRowsOf', 'monthStopsShown', 'perDayBudget'], 'tilesBetween is not exported');
  // It stands above the splitter, after perDayBudget; the builder span holds the builder alone and no Math.max.
  const at = grid.indexOf('function tilesBetween(');
  assert.ok(grid.indexOf('export function perDayBudget(') < at && at < grid.indexOf('interface DayBlock {'), 'above the splitter');
  const builder = grid.slice(grid.indexOf('function getBlocksForDay('), grid.indexOf('export default function CalendarGrid('));
  assert.deepEqual([...builder.matchAll(/\bfunction\s+(\w+)/g)].map((m) => m[1]), ['getBlocksForDay']);
  assert.doesNotMatch(builder, /Math\.max\(|tilesBetween|bookedDays|budgetByDay/);
});

// ── T6 · A MONTH DAY LISTS A BOOKED DAY ──────────────────────────────────────

test('T6 monthStopRowsOf handed a booking’s tile on a covered day outside its START … END → its title, no time', () => {
  const config: Record<string, SourceConfig> = { [ROUTINES_SOURCE]: { label: 'Routines', icon: '🔁', bg: 'bg-teal-50', dot: 'bg-teal-500' } };
  // Its START and END on one day (2027-03-01 09:00–10:00); its COVERS the week.
  const scooter: CalendarEvent = {
    id: 'scooter', source: ROUTINES_SOURCE, title: 'Harbor Scooter', startDate: '2027-03-01', startTime: '09:00', endTime: '10:00', budgetAmount: 420, accountState: 'none',
    bookedDays: SEVEN, budgetByDay: Object.fromEntries(SEVEN.map((day) => [day, 60])),
  };
  assert.deepEqual(monthStopRowsOf('2027-03-04', [scooter], 'local', config), [{ key: 'scooter', dot: GREY_QUARTET.swatch, words: 'Harbor Scooter', time: null }]);
  assert.deepEqual(monthStopRowsOf('2027-03-01', [scooter], 'local', config).map((row) => [row.words, row.time]), [['Harbor Scooter', '9:00 AM']], 'its own day: its block, its start');
});
