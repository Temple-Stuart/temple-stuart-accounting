/**
 * CAL-END (Alex, 2026-12-03) — THE CALENDAR DRAWS A STOP FROM ITS START TO ITS END, AS THE SHEET DOES.
 *
 * A routine with exactly ONE active line is drawn as that line's row on the time sheet: START the line's own clock, else the
 * routine's start_time; END the line's minutes by the one rule (supersession.ts plannedMinutesOf), through the sheet's own END
 * function (ledger.ts lengthEndOf) on the occurrence's day — its end clock the tile's endTime, the day it reaches the tile's
 * endDate when later. No minutes → no endTime: the grid's "no end time" marker, never the routine's end_time. A routine with
 * no line, or several, is drawn on its own window, as before. The window route sends each line's stored duration_minutes.
 *
 * The mapper runs over stand-in window answers; the route, the mapper and the grid are read as text with comments stripped
 * (code()). Made-up names and amounts only ("Harbor Kayak", $40), 2027 days, a zone at UTC all year so an instant is its clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { ROUTINES_SOURCE, mapOperationsRoutines, type RoutineWindowEntry } from '../hub/mapOperationsRoutines';
import { lengthEndOf } from '../operations/ledger';
import { FLAG_TEXT, blockExtent } from '../calendar/extent';
import { minutesOf } from '../calendar/day';

const MAPPER = 'src/lib/hub/mapOperationsRoutines.ts';
const ROUTE = 'src/app/api/hub/operations-routines/route.ts';
const GRID = 'src/components/shared/CalendarGrid.tsx';
const LINES = 'src/lib/operations/routineLines.ts';
const ZONE = 'Atlantic/Reykjavik';

type Line = NonNullable<RoutineWindowEntry['steps']>[number];
/** A @db.Time as the window route sends it. */
const timeJson = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const line = (over: Partial<Line> = {}): Line => ({ id: 'kayak-line', is_active: true, step_order: 0, activity: 'Harbor Kayak', time_of_day: null, duration_minutes: null, budget_amount: 40, coa_code: null, ...over });
const routine = (over: Partial<RoutineWindowEntry> = {}): RoutineWindowEntry => ({
  routine_id: 'r-kayak', name: 'Harbor Kayak', entity_id: 'P', timezone: ZONE,
  start_time: timeJson('13:00'), end_time: timeJson('16:00'), occurrences: ['2027-04-05T13:00:00.000Z'],
  coa_code: null, budget_amount: null, steps: [line()], location: null, latitude: null, longitude: null, cadence: 'weekly', ...over,
});
const tilesOf = (...routines: RoutineWindowEntry[]) => mapOperationsRoutines({ routines, truncated: false });
const minutes = (clock: string | null | undefined): number => {
  const m = minutesOf(clock);
  assert.ok(m !== null, `${clock} is a clock`);
  return m;
};

// ── T1 · A ONE-LINE PLAN IS DRAWN TO ITS LINE'S END ─────────────────────────

test('T1 a one-line plan whose routine says 13:00–16:00 and whose line holds 300 minutes → its tiles 13:00–18:00 (an archived line beside it is not counted)', () => {
  const tiles = tilesOf(routine({ occurrences: ['2027-04-05T13:00:00.000Z', '2027-04-12T13:00:00.000Z', '2027-04-19T13:00:00.000Z'], steps: [line({ duration_minutes: 300 })] }));
  assert.deepEqual(tiles.map((t) => [t.startDate, t.startTime, t.endTime]), [['2027-04-05', '13:00', '18:00'], ['2027-04-12', '13:00', '18:00'], ['2027-04-19', '13:00', '18:00']]);
  for (const t of tiles) assert.equal('endDate' in t, false, 'a same-day tile keeps the shape it had — no endDate');
  assert.deepEqual(lengthEndOf('2027-04-05', '13:00', 300), { endDay: '2027-04-05', end: '18:00' }, 'the sheet’s own END for the row');
  const withArchived = tilesOf(routine({ steps: [line({ duration_minutes: 300 }), line({ id: 'old-line', step_order: 1, is_active: false, duration_minutes: 30 })] }))[0];
  assert.deepEqual([withArchived.startTime, withArchived.endTime], ['13:00', '18:00'], 'one ACTIVE line, as routinePlanned counts it — an explicit is_active false is not');
});

// ── T2 · A ONE-OFF FROM "+ expense" IS DRAWN TO ITS END ─────────────────────

test('T2 a one-off whose routine has no end_time and whose line holds 150 minutes at 09:00 → 09:00–11:30, drawn exactly', () => {
  const [tile] = tilesOf(routine({ routine_id: 'r-ferry', name: 'Harbor Ferry', start_time: timeJson('09:00'), end_time: null, occurrences: ['2027-05-02T09:00:00.000Z'], cadence: 'once', steps: [line({ id: 'ferry-line', activity: 'Harbor Ferry', duration_minutes: 150 })] }));
  assert.deepEqual([tile.startDate, tile.startTime, tile.endTime, tile.isRecurring], ['2027-05-02', '09:00', '11:30', false]);
  assert.deepEqual(blockExtent(minutes(tile.startTime), minutes(tile.endTime)), { startMin: 540, endMin: 690, flag: null }, 'the grid’s leaf draws it start → end, no marker');
});

// ── T3 · A BLANK END IS THE GRID'S "no end time" MARKER ─────────────────────

test('T3 a one-line routine with a window 07:00–08:00 and a line with no minutes → no endTime, and the grid’s block for it flagged no-end; the mapper decides no extent', () => {
  const [tile] = tilesOf(routine({ start_time: timeJson('07:00'), end_time: timeJson('08:00'), occurrences: ['2027-06-01T07:00:00.000Z'], steps: [line({ duration_minutes: null })] }));
  assert.equal(tile.startTime, '07:00');
  assert.equal(tile.endTime, undefined, 'no minutes, no END — the routine’s 08:00 is not read');
  assert.equal('endDate' in tile, false);
  // The grid reads a tile's end at :371 and hands it to the leaf on the same-day path (:381) — read as text, then run here.
  const grid = code(GRID);
  assert.match(grid, /const storedEndMin = event\.endTime \? timeToMinutes\(event\.endTime\) : null;/);
  assert.match(grid, /if \(evtStartKey === evtEndKey \|\| !event\.endDate\) \{\s*if \(dayKey === evtStartKey\) \{\s*const ext = blockExtent\(startMin, storedEndMin\);/);
  const storedEndMin = tile.endTime ? minutes(tile.endTime) : null;
  const ext = blockExtent(minutes(tile.startTime), storedEndMin);
  assert.equal(ext.flag, 'no-end');
  assert.equal(FLAG_TEXT['no-end'], 'no end time');
  // The extent law (GRID-01) as written: the mapper states an END and decides none.
  assert.doesNotMatch(code(MAPPER), /\bMARKER_MINUTES\b|blockExtent\(|\+\s*120\b|\+\s*60\b/);
});

// ── T4 · PAST MIDNIGHT: THE DAY THE END REACHES ─────────────────────────────

test('T4 22:00 and 180 minutes → endTime 01:00, endDate the next day; 10:00 and 3,000 minutes → 12:00 two days on — each equal to lengthEndOf’s, read through it', () => {
  const [late] = tilesOf(routine({ start_time: timeJson('22:00'), end_time: null, occurrences: ['2027-06-10T22:00:00.000Z'], steps: [line({ duration_minutes: 180 })] }));
  const lateEnd = lengthEndOf('2027-06-10', '22:00', 180);
  assert.deepEqual(lateEnd, { endDay: '2027-06-11', end: '01:00' });
  assert.deepEqual([late.startDate, late.startTime, late.endDate, late.endTime], ['2027-06-10', '22:00', lateEnd.endDay, lateEnd.end]);
  assert.deepEqual(blockExtent(0, minutes(late.endTime)), { startMin: 0, endMin: 60, flag: null }, 'its arrival day: midnight → 01:00, exactly');
  const [long] = tilesOf(routine({ start_time: timeJson('10:00'), end_time: null, occurrences: ['2027-06-14T10:00:00.000Z'], steps: [line({ duration_minutes: 3000 })] }));
  const longEnd = lengthEndOf('2027-06-14', '10:00', 3000);
  assert.deepEqual(longEnd, { endDay: '2027-06-16', end: '12:00' });
  assert.deepEqual([long.startDate, long.endDate, long.endTime], ['2027-06-14', longEnd.endDay, longEnd.end]);
  // Reuse, never restate: the three rules are imported and called; no clock arithmetic of the mapper's own.
  const m = code(MAPPER);
  assert.match(m, /import \{ clockOf, plannedMinutesOf \} from '@\/lib\/operations\/supersession';/);
  assert.match(m, /import \{ lengthEndOf \} from '@\/lib\/operations\/ledger';/);
  assert.match(m, /clockOf\(line\.time_of_day\)/);
  assert.match(m, /plannedMinutesOf\(\{ kind: 'line', duration_minutes: line\.duration_minutes \}\)/);
  assert.match(m, /const \{ end, endDay \} = lengthEndOf\(day, start, minutes\);/);
  assert.doesNotMatch(m, /1440|DAY_MINUTES|\*\s*60\b|\/\s*60\b|%|Math\.floor|getUTCHours|getHours|shiftDay/, 'no clock arithmetic in the mapper');
});

// ── T5 · A LINE'S OWN CLOCK IS ITS START ────────────────────────────────────

test('T5 a line with its own clock 07:30 under a routine starting 07:00, 45 minutes → 07:30–08:15', () => {
  const [tile] = tilesOf(routine({ start_time: timeJson('07:00'), end_time: timeJson('09:00'), occurrences: ['2027-07-01T07:00:00.000Z'], steps: [line({ time_of_day: timeJson('07:30'), duration_minutes: 45 })] }));
  assert.deepEqual([tile.startDate, tile.startTime, tile.endTime], ['2027-07-01', '07:30', '08:15']);
});

// ── T6 · NO LINE, OR SEVERAL: THE ROUTINE'S OWN WINDOW, AS BEFORE ───────────

test('T6 a stepless routine and a two-line routine → exactly as before: their own window, the lines’ clocks and minutes not read', () => {
  const pier = routine({ routine_id: 'r-pier', name: 'Harbor Pier Walk', start_time: timeJson('07:00'), end_time: timeJson('09:00'), occurrences: ['2027-04-05T07:00:00.000Z'], budget_amount: 40, steps: [] });
  const dock = routine({ routine_id: 'r-dock', name: 'Harbor Dock Shift', start_time: timeJson('06:00'), end_time: timeJson('14:00'), occurrences: ['2027-04-05T06:00:00.000Z'],
    steps: [line({ id: 'dock-a', time_of_day: timeJson('05:00'), duration_minutes: 999 }), line({ id: 'dock-b', step_order: 1, time_of_day: timeJson('12:00'), duration_minutes: 30 })] });
  const [a, b] = tilesOf(pier, dock);
  const shape = { source: ROUTINES_SOURCE, isRecurring: true, href: '/calendar', coaCode: null, location: null, latitude: null, longitude: null };
  assert.deepEqual(a, { ...shape, id: 'routine:r-pier:2027-04-05T07:00:00.000Z', title: 'Harbor Pier Walk', startDate: '2027-04-05', startTime: '07:00', endTime: '09:00', budgetAmount: 40 });
  assert.deepEqual(b, { ...shape, id: 'routine:r-dock:2027-04-05T06:00:00.000Z', title: 'Harbor Dock Shift', startDate: '2027-04-05', startTime: '06:00', endTime: '14:00', budgetAmount: 80 });
  const absent = tilesOf(routine({ routine_id: 'r-pier', name: 'Harbor Pier Walk', start_time: timeJson('07:00'), end_time: null, occurrences: ['2027-04-05T07:00:00.000Z'], steps: null }))[0];
  assert.deepEqual([absent.startTime, absent.endTime], ['07:00', undefined], 'a routine with no end of its own, and no line, is start-only — as before');
});

// ── T7 · NO START ANYWHERE: ALL-DAY, AS BEFORE ──────────────────────────────

test('T7 a one-line routine with no start and a line with no clock → an all-day tile, as before', () => {
  const [tile] = tilesOf(routine({ start_time: null, end_time: null, occurrences: ['2027-08-01T00:00:00.000Z'], steps: [line({ time_of_day: null, duration_minutes: 60 })] }));
  assert.equal(tile.startDate, '2027-08-01');
  for (const k of ['startTime', 'endTime', 'endDate']) assert.equal(k in tile, false, `${k} omitted — CalendarGrid draws it all-day`);
});

// ── T8 · THE WINDOW ROUTE SENDS EACH LINE'S MINUTES; ITS READ IS UNCHANGED ──

test('T8 the window route’s step map carries duration_minutes and its read is unchanged — user-scoped, is_active, the active lines; the mapper’s line declares both fields', () => {
  const route = code(ROUTE);
  assert.match(route, /time_of_day: string \| null; duration_minutes: number \| null; budget_amount: number \| null; coa_code: string \| null \}\[\];/, 'the step type');
  assert.match(route, /time_of_day: st\.time_of_day \? st\.time_of_day\.toISOString\(\) : null,\n\s*duration_minutes: st\.duration_minutes,[ \t]*\n\s*budget_amount: st\.budget_amount != null \? Number\(st\.budget_amount\) : null,/, 'the stored value, as stored');
  assert.equal((route.match(/prisma\.operations_routines\.findMany\(/g) ?? []).length, 1, 'one routine read');
  assert.match(route, /where: \{ user_id: user\.id, is_active: true \},\n\s*orderBy: \{ name: 'asc' \},/, 'user-scoped, active routines');
  assert.match(route, /include: \{ steps: \{ where: \{ is_active: true \}, orderBy: \{ step_order: 'asc' \} \} \},/, 'the active lines, every column');
  assert.match(route, /const userEmail = await getVerifiedEmail\(\);\n\s*if \(!userEmail\) return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\);/, 'the gate first');
  const m = code(MAPPER);
  assert.match(m, /export interface RoutineLineTimes \{\n\s*time_of_day: string \| null;[ \t]*\n\s*duration_minutes: number \| null;[ \t]*\n\}/, 'declared, not optional');
  assert.match(m, /steps\?: \(RoutineLineInput & RoutineLineAccount & RoutineLineTimes\)\[\] \| null;/);
  const input = code(LINES).slice(code(LINES).indexOf('export interface RoutineLineInput {'));
  const inputBody = input.slice(0, input.indexOf('\n}'));
  assert.match(inputBody, /readonly time_of_day\?: string \| null;/, 'RoutineLineInput untouched');
  assert.doesNotMatch(inputBody, /duration_minutes/);
});
