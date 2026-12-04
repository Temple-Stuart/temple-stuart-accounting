/**
 * CAL-MONTH (Alex, 2026-12-04) — A MONTH DAY LISTS ITS STOPS BY NAME.
 *
 * With monthStops (HubCalendar passes it; Trade Log's grid does not) a month day lists the stops it holds under its total:
 * each all-day tile by its all-day words; each stop over more than one midnight by its title on the days between its ends;
 * and each block the day and week views draw for the day, in start order, by its own label with its start at the right but
 * on an arrival half — and "+N more" when they do not fit, nothing cut off unsaid. Without it the month cell is the one it was.
 *
 * HERMETIC — the two pure functions run over stand-in tiles; the cell, the list and the mounts are read as text with comments
 * stripped (code()). Made-up names, places and amounts only ("Harbor Kayak", "Harbor Hostel", $40), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, functionBody } from '../sourceText';
import * as Grid from '../../components/shared/CalendarGrid';
import { monthStopRowsOf, monthStopsShown, type CalendarEvent, type SourceConfig } from '../../components/shared/CalendarGrid';
import { FLAG_TEXT } from '../calendar/extent';
import { GREY_QUARTET, quartetOf } from '../calendar/accountPalette';
import { ROUTINES_SOURCE } from '../hub/mapOperationsRoutines';

const GRID = 'src/components/shared/CalendarGrid.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const TRADE_LOG = 'src/app/trade-log/page.tsx';

/** A stand-in grid's colours: every source the stand-in tiles name, each with its dot. */
const CONFIG: Record<string, SourceConfig> = {
  trip: { label: 'Trips', icon: '✈️', bg: 'bg-cyan-50', dot: 'bg-cyan-500' },
  reservation: { label: 'Bookings', icon: '🏨', bg: 'bg-amber-50', dot: 'bg-amber-500' },
  [ROUTINES_SOURCE]: { label: 'Routines', icon: '🔁', bg: 'bg-teal-50', dot: 'bg-teal-500' },
};
const KAYAK_ACCOUNT = { book: 'P', code: '9400', name: 'Activities' };

const countOf = (text: string, word: RegExp): number => (text.match(word) ?? []).length;
/** A top-level `function NAME(` the file does not export (functionBody reads exported ones): from the keyword to its closing brace at a line's start. */
const declared = (source: string, name: string): string => {
  const from = source.indexOf(`\nfunction ${name}(`);
  assert.ok(from >= 0, `${name} is declared at the top level`);
  return source.slice(from + 1, source.indexOf('\n}\n', from) + 2);
};

// ── T1 · ONE DAY'S LIST, IN ITS ORDER ────────────────────────────────────────

test('T1 monthStopRowsOf over one day: the all-day lodging first, by its all-day words and no time; then the day’s blocks in start order — 7:30 AM, 9:00 AM, and the stop with no end by its flagged label at 12:00 PM', () => {
  const hostel: CalendarEvent = { id: 'hostel', source: 'trip', title: 'Harbor Hostel', startDate: '2027-04-04', endDate: '2027-04-07', itemType: 'lodging' };
  const kayak: CalendarEvent = { id: 'kayak', source: ROUTINES_SOURCE, title: 'Harbor Kayak', startDate: '2027-04-05', startTime: '09:00', endTime: '10:30', budgetAmount: 40, account: KAYAK_ACCOUNT, accountState: 'account' };
  const coffee: CalendarEvent = { id: 'coffee', source: ROUTINES_SOURCE, title: 'Harbor Coffee', startDate: '2027-04-05', startTime: '07:30', endTime: '08:00', accountState: 'none' };
  const lunch: CalendarEvent = { id: 'lunch', source: 'reservation', title: 'Harbor Lunch', startDate: '2027-04-05', startTime: '12:00' };
  assert.deepEqual(monthStopRowsOf('2027-04-05', [kayak, lunch, hostel, coffee], 'local', CONFIG), [
    { key: 'hostel', dot: 'bg-cyan-500', words: '⚠ Harbor Hostel · check-in time not stated', time: null },
    { key: 'coffee', dot: GREY_QUARTET.swatch, words: 'Harbor Coffee', time: '7:30 AM' },
    { key: 'kayak', dot: quartetOf(KAYAK_ACCOUNT).swatch, words: 'Harbor Kayak', time: '9:00 AM' },
    { key: 'lunch', dot: 'bg-amber-500', words: `⚠ Harbor Lunch · ${FLAG_TEXT['no-end']}`, time: '12:00 PM' },
  ]);
  assert.deepEqual(monthStopRowsOf('2027-04-05', [], 'local', CONFIG), [], 'a day holding nothing lists nothing');
});

// ── T2 · A STOP OVER SEVERAL DAYS ────────────────────────────────────────────

test('T2 a stop from 2027-03-01 15:00 to 2027-03-08 11:00: its title and 3:00 PM on its first day, its title and no time on each day between, "arr 11:00 AM …" and no time on its last — the words the builder’s own blocks carry', () => {
  const week: CalendarEvent = { id: 'kayak-week', source: ROUTINES_SOURCE, title: 'Harbor Kayak Week', startDate: '2027-03-01', startTime: '15:00', endDate: '2027-03-08', endTime: '11:00', accountState: 'none' };
  const on = (day: string) => monthStopRowsOf(day, [week], 'local', CONFIG).map((row) => [row.words, row.time]);
  assert.deepEqual(on('2027-03-01'), [['Harbor Kayak Week', '3:00 PM']], 'its first day: the departure block, its start at the right');
  for (const day of ['2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07']) {
    assert.deepEqual(on(day), [['Harbor Kayak Week', null]], `${day}: a day between — no block is built for it, so its title, no time`);
  }
  assert.deepEqual(on('2027-03-08'), [['arr 11:00 AM Harbor Kayak Week', null]], 'its last day: the arrival half, its label, no time');
  // Never retyped: the list reads a block's label and start, and builds no clock and no "arr …" of its own.
  const rowsOf = functionBody(code(GRID), 'monthStopRowsOf') ?? '';
  assert.match(rowsOf, /const blocks = getBlocksForDay\(dayKey, \[\.\.\.dayEvents\], tzMode\);/);
  assert.match(rowsOf, /words: block\.label, time: timeOf\(block\)/);
  assert.match(rowsOf, /if \(block\.isArrive\) return null;/);
  assert.doesNotMatch(rowsOf, /formatTime12h|timeToMinutes|'arr |`arr /, 'no clock or label made here');
  assert.match(rowsOf, /\[\.\.\.blocks\]\.sort\(\(a, b\) => a\.startMin - b\.startMin\)/, 'in start order');
});

// ── T3 · THE DOT ─────────────────────────────────────────────────────────────

test('T3 a row’s dot: a tile with an account wears its quartet’s swatch; a source’s tile its sourceConfig dot; a source the config does not name is thrown, named — no grey, no default', () => {
  const day = '2027-05-10';
  const [accountRow] = monthStopRowsOf(day, [{ id: 'k', source: ROUTINES_SOURCE, title: 'Harbor Kayak', startDate: day, startTime: '09:00', endTime: '10:00', account: KAYAK_ACCOUNT, accountState: 'account' }], 'local', CONFIG);
  assert.equal(accountRow.dot, quartetOf(KAYAK_ACCOUNT).swatch);
  const [sourceRow] = monthStopRowsOf(day, [{ id: 'h', source: 'trip', title: 'Harbor Hostel', startDate: day }], 'local', CONFIG);
  assert.equal(sourceRow.dot, CONFIG.trip.dot);
  assert.throws(() => monthStopRowsOf(day, [{ id: 'f', source: 'harbor-ferry', title: 'Harbor Ferry', startDate: day }], 'local', CONFIG), /the source 'harbor-ferry' has no colour in this grid's sourceConfig/);
  assert.throws(() => monthStopRowsOf(day, [{ id: 'f', source: 'harbor-ferry', title: 'Harbor Ferry', startDate: day, startTime: '08:00', endTime: '09:00' }], 'local', CONFIG), /harbor-ferry/, 'a timed one too');
  assert.doesNotMatch(functionBody(code(GRID), 'monthStopRowsOf') ?? '', /bg-gray-400|\?\? '|\|\| '/, 'no grey and no default colour');
});

// ── T4 · HOW MANY SHOW ───────────────────────────────────────────────────────

test('T4 monthStopsShown: not measured → none and no "+N"; every row when every row fits; else the rows that fit less one, and "+N" for the rest', () => {
  assert.deepEqual(monthStopsShown(5, null), { shown: 0, more: 0 });
  assert.deepEqual(monthStopsShown(4, 6), { shown: 4, more: 0 });
  assert.deepEqual(monthStopsShown(6, 6), { shown: 6, more: 0 });
  assert.deepEqual(monthStopsShown(7, 6), { shown: 5, more: 2 });
  assert.deepEqual(monthStopsShown(3, 1), { shown: 0, more: 3 });
  assert.deepEqual(monthStopsShown(3, 0), { shown: 0, more: 3 });
  assert.deepEqual(monthStopsShown(0, 6), { shown: 0, more: 0 }, 'nothing held, nothing said');
});

// ── T5 · THE CELL AND THE LIST ───────────────────────────────────────────────

/** The month day's content column as main had it (6a50a449 :1085–:1108), each line trimmed — its one comment line left out. */
const TODAY_CELL: readonly string[] = [
  '<div className="flex-1 flex flex-col">',
  '{showDayTotal && (',
  '<div className={`text-sm font-bold font-mono tabular-nums ${moneyColorClass(dayTotal, dayKind)}`}>',
  '{formatMoney(dayTotal, { kind: dayKind, fractionDigits: 0 })}',
  '</div>',
  ')}',
  '{allDetails.length > 0 && (',
  '<div className="mt-0.5 space-y-px">',
  '{allDetails.slice(0, 2).map((detail, i) => (',
  '<div key={i} className="text-[10px] text-text-muted truncate leading-tight">{detail}</div>',
  '))}',
  '{allDetails.length > 2 && <div className="text-[9px] text-text-faint">+{allDetails.length - 2} more</div>}',
  '</div>',
  ')}',
  '{!showDayTotal && (',
  '<div className="flex flex-wrap gap-0.5 mt-auto">',
  '{dayEvents.slice(0, 4).map((e, i) => {',
  "const config = sourceConfig[e.source] || { dot: 'bg-gray-400' };",
  'const quartet = tileQuartetOf(e);',
  'return <div key={i} className={`w-2 h-2 rounded-full ${quartet ? quartet.swatch : config.dot}`} title={e.title} />;',
  '})}',
  '{dayEvents.length > 4 && <span className="text-[8px] text-text-faint">+{dayEvents.length - 4}</span>}',
  '</div>',
];
/** The content column's lines now, trimmed and non-empty: from its opening div through the dots' close. */
const cellNow = (): string[] => {
  const grid = code(GRID);
  const from = grid.indexOf("<div className={monthStops ? 'flex-1 min-h-0 flex flex-col' : 'flex-1 flex flex-col'}>");
  const last = '{dayEvents.length > 4 && <span className="text-[8px] text-text-faint">+{dayEvents.length - 4}</span>}';
  const to = grid.indexOf(last, from);
  assert.ok(from > 0 && to > from, 'the content column and its dots');
  const tail = grid.slice(to + last.length);
  return `${grid.slice(from, to + last.length)}${tail.slice(0, tail.indexOf('</div>') + '</div>'.length)}`.split('\n').map((line) => line.trim()).filter(Boolean);
};
/** A line as it reads without monthStops: each choice at its false arm, the list's line gone, the gate's guard dropped. */
const withoutMonth = (lines: readonly string[]): string[] => lines
  .filter((line) => !line.startsWith('{monthStops && <MonthStops '))
  .map((line) => line.replace(/className=\{monthStops \? '[^']*' : '([^']*)'\}/, 'className="$1"').replace(/^\{!monthStops && /, '{'));

test('T5 the cell: with monthStops its content column takes what the number leaves, the list after the total, the detail lines and the dots not drawn; without it, main’s lines; the list measures with a ResizeObserver, draws nothing unmeasured, and reads one row height', () => {
  const lines = cellNow();
  assert.equal(lines[0], "<div className={monthStops ? 'flex-1 min-h-0 flex flex-col' : 'flex-1 flex flex-col'}>", 'the content column’s choice');
  assert.deepEqual(withoutMonth(lines), [...TODAY_CELL], 'without monthStops, the cell main had, line for line');
  // With it: the total, then the list — the detail lines and the dots each behind !monthStops.
  const listAt = lines.indexOf('{monthStops && <MonthStops rows={monthStopRowsOf(dateToKey(date), dayEvents, tzMode, sourceConfig)} />}');
  assert.equal(listAt, 6, 'the list right after the total’s six lines');
  assert.deepEqual(lines.filter((line) => line.startsWith('{!monthStops && ')), ['{!monthStops && allDetails.length > 0 && (', '{!monthStops && !showDayTotal && ('], 'the detail lines and the dots, not drawn with it');
  // The list: measured as the day deck measures its plate, nothing drawn until it is.
  const list = declared(code(GRID), 'MonthStops');
  for (const part of ['const [height, setHeight] = useState<number | null>(null);', 'const measure = () => setHeight(el.clientHeight);', 'const ro = new ResizeObserver(measure);', 'ro.observe(el);', 'return () => ro.disconnect();', 'monthStopsShown(rows.length, height === null ? null : Math.floor(height / MONTH_STOP_ROW_PX))', 'rows.slice(0, shown)']) {
    assert.ok(list.includes(part), part);
  }
  assert.match(list, /<div ref=\{list\} className="flex-1 min-h-0 overflow-hidden" data-month-stops=\{rows\.length\}>/, 'it takes what the number and the total leave');
  assert.match(list, /title=\{row\.time === null \? row\.words : `\$\{row\.time\} \$\{row\.words\}`\} data-month-stop>/, 'a row’s hover title: its time and words');
  assert.match(list, /data-month-more=\{more\}>\+\{more\} more<\/div>/);
  // One row height: the constant, read by the count and by each drawn line, and no other.
  const grid = code(GRID);
  assert.equal(countOf(grid, /const MONTH_STOP_ROW_PX = 18;/g), 1);
  assert.equal(countOf(grid, /\bMONTH_STOP_ROW_PX\b/g), 4, 'its definition, the count, a row, the "+N more" line');
  assert.equal(countOf(list, /style=\{\{ height: MONTH_STOP_ROW_PX \}\}/g), 2);
});

// ── T6 · WHO PASSES IT; THE ALL-DAY WORDS; THE BUILDER ───────────────────────

test('T6 HubCalendar passes monthStops={true} and Trade Log’s grid passes none; allDayWords is read by the all-day row and by monthStopRowsOf; the builder span holds no new function and no Math.max', () => {
  const hub = code(HUB);
  assert.equal(countOf(hub, /\bmonthStops\b/g), 1);
  assert.match(hub, /\n {8}fillRoom=\{fillRoom\}\n {8}monthStops=\{true\}\n {6}\/>\n/);
  const tradeLog = code(TRADE_LOG);
  const tradeGrid = tradeLog.slice(tradeLog.indexOf('<CalendarGrid'), tradeLog.indexOf('/>', tradeLog.indexOf('<CalendarGrid')));
  assert.ok(tradeGrid.includes('defaultView="month"'), 'Trade Log’s grid is a month');
  assert.doesNotMatch(tradeGrid, /monthStops/);
  // The all-day words: one function, the expression once, read twice.
  const grid = code(GRID);
  assert.equal(countOf(grid, /event\.itemType === 'lodging' \? `⚠ \$\{event\.title\} · check-in time not stated` : event\.title/g), 1, 'the expression lives in one place');
  assert.match(declared(grid, 'allDayWords'), /return event\.itemType === 'lodging' \? `⚠ \$\{event\.title\} · check-in time not stated` : event\.title;/);
  // Exported: the two pure functions, for this test — nothing else new (perDayBudget is FOOT-01's).
  assert.deepEqual(Object.keys(Grid).sort(), ['default', 'monthStopRowsOf', 'monthStopsShown', 'perDayBudget']);
  assert.equal(countOf(grid, /\ballDayWords\(/g), 3, 'its definition, the all-day row, the month list');
  assert.match(grid, /\n\s*\{event\.startTime \? event\.title : allDayWords\(event\)\}\n\s*<\/div>/, 'the all-day row'); // CAL-BOOK (2026-12-04): a tile with a clock there is one of tilesBetween's, named by its title — {allDayWords(event)} until then
  assert.match(functionBody(grid, 'monthStopRowsOf') ?? '', /words: allDayWords\(event\)/, 'the month list');
  // The builder span — getBlocksForDay to the component — is the builder alone.
  const builder = grid.slice(grid.indexOf('function getBlocksForDay('), grid.indexOf('export default function CalendarGrid('));
  assert.deepEqual([...builder.matchAll(/\bfunction\s+(\w+)/g)].map((m) => m[1]), ['getBlocksForDay']);
  for (const name of ['allDayWords', 'MONTH_STOP_ROW_PX', 'MonthStopRow', 'monthStopRowsOf', 'monthStopsShown', 'MonthStops']) assert.ok(!builder.includes(name), `${name} stands outside the builder`);
  assert.doesNotMatch(builder, /Math\.max\(/);
  // The new code stands above the splitter, after perDayBudget, and holds no Math.max.
  const from = grid.indexOf('function allDayWords(');
  const to = grid.indexOf('interface DayBlock {');
  assert.ok(grid.indexOf('export function perDayBudget(') < from && from < grid.indexOf('function MonthStops(') && grid.indexOf('function MonthStops(') < to, 'after perDayBudget, above the splitter');
  assert.doesNotMatch(grid.slice(from, to), /Math\.max\(/);
});
