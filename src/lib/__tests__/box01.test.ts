/**
 * BOX-01 (Alex, 2026-12-02) — THE SHEET'S BOX: NO LINE OVER TOTAL, ITS SCROLLBARS ALWAYS DRAWN.
 *
 * Display only. The bookings line — the tfoot's second row, pinned with the tfoot to the box's bottom edge (LEDGER_TABLE_CLASS), so it was drawn
 * over TOTAL — is no longer drawn: TOTAL is the tfoot's one row, and its words are TOTAL BUDGET's title (LedgerSection.tsx — total.line, none when
 * it is null). The box draws its two scrollbars all the time: five ::-webkit-scrollbar rules on it in globals.css, theme tokens only. TOTAL's rule
 * and its words (ledger.ts totalBudgetOf) are unchanged; so are the box's classes and the tfoot's sticky cells.
 *
 * The component and the stylesheet are read from source with comments stripped (TEST-TRUTH-01); totalBudgetOf is driven over a made-up sheet.
 * Made-up names and amounts only ("Harbor Hostel", $70 for seven nights), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { code } from '../sourceText';
import { buildBookingBudgetLines, buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import { isOnceRRule } from '../operations/rruleHelpers';
import {
  BOOKINGS_FILTERED_WORDS, LEDGER_TABLE_CLASS, bookingSharesOf, bookingsLineWords, ledgerOf, planMinutesOf, routineClocksOf, routineSchedulesOf, totalBudgetOf,
} from '../operations/ledger';

const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const CSS = 'src/app/globals.css';
const BOX = '[data-ledger] div:has(> [data-ledger-table])';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
const tfootOf = (s: string): string => s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>') + '</tfoot>'.length);
/** Every source file under a directory, its path from the repo root. */
const filesUnder = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesUnder(join(dir, e.name)) : /\.(tsx?|jsx?)$/.test(e.name) ? [join(dir, e.name)] : []));

// ── T1 · THE TFOOT'S ONE ROW ─────────────────────────────────────────────────

test('T1 the tfoot holds one row — TOTAL (data-ledger-total) — and no component under src/components draws data-ledger-bookings-line', () => {
  const tfoot = tfootOf(code(SECTION));
  assert.equal(count(tfoot, '<tr'), 1, 'one row');
  assert.equal(count(tfoot, 'data-ledger-total>'), 1, 'TOTAL’s');
  assert.match(tfoot, /data-ledger-total-what \/>[^\n]*\n\s*<td className=\{cell\} data-ledger-total-why \/><td className=\{cell\} data-ledger-total-notes \/><td className=\{cell\} data-ledger-total-stars \/>[^\n]*\n\s*<\/tr>\n\s*<\/tfoot>/, 'TOTAL’s row closes the tfoot'); // SHEETGROUPS-01 (2026-12-21): Experience closes the row — a blank cell under WHAT, WHY, NOTES and STARS, STARS' the last; `data-ledger-total-notes \/>\n\s*<td className=\{cell\} data-ledger-total-what \/>` until then // RECWHAT-01 (2026-12-05): the TOTAL row's last cell stands under WHAT, after NOTES' — NOTES' closed the row until then
  const drawing = filesUnder('src/components').filter((f) => code(f).includes('data-ledger-bookings-line'));
  assert.deepEqual(drawing, [], 'no component draws the line');
  assert.equal(linesOf(SECTION).length, 671, 'the section’s length'); // RECWHAT-01 (2026-12-05): 664 — WHAT's cell and its note after NOTES', and the TOTAL row's blank cell under it; 661 until then // HOST-03 (2026-12-18): 671 — seven lines below :379: the clear's question asked first in commit, clearCell's branch, boxIn's note; 664 until then
});

// ── T2 · TOTAL BUDGET'S TITLE ────────────────────────────────────────────────

test('T2 TOTAL’s BUDGET cell carries the words as its title — total.line; null giving no title — the expression read as text, no ??', () => {
  const tfoot = tfootOf(code(SECTION));
  const cell = "<td className={`${money} ${total.cents === null ? BLANK_CLASS : ''}`} title={total.line === null ? undefined : total.line} data-ledger-total-budget>{budgetCellWords(total.cents)}</td>";
  assert.equal(count(tfoot, cell), 1);
  assert.equal(count(tfoot, 'title='), 1, 'the one title in the tfoot');
  assert.equal(count(tfoot, '??'), 0);
  assert.equal(count(code(SECTION), 'total.line'), 2, 'read once, in the title — `total.line === null ? undefined : total.line`');
  assert.equal(count(code(SECTION), 'const total = totalBudgetOf(shown, bookings, anyColumnFilterOn(filters), span);'), 1, 'TOTAL worked out as before');
});

// ── T3 · TOTAL'S RULE, UNCHANGED ─────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const FROM = '2027-03-01'; // a Monday
const TO = '2027-03-06';
const window = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const routine = (id: string, name: string, rule: string, start: string, end: string | null, cents: number, clock: string, over: Partial<RoutinePlanInput> = {}): RoutinePlanInput => ({
  id, name, scheduleRrule: rule, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: start, endDate: end, covers: null, removedDays: [], budgetAmount: null, coaCode: null,
  steps: [{ id: `${id}-line`, stepOrder: 0, budgetAmount: cents / 100, coaCode: '6150', durationMinutes: 60, timeOfDay: null }], startTime: window(clock), endTime: null, role: 'place', ...over,
});
/** Harbor Diner — every day at 19:00, $12 a day. */
const DINER = routine('diner', 'Harbor Diner', 'FREQ=DAILY;BYHOUR=19;BYMINUTE=0;BYSECOND=0', FROM, null, 1200, '19:00');
/** Harbor Hostel — a booking from Thursday, seven nights, $70: three of them in the period. */
const HOSTEL = routine('hostel', 'Harbor Hostel · 2027-03-04 15:00', 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0;BYSECOND=0', '2027-03-04', '2027-03-04', 7000, '15:00', { covers: { from: '2027-03-04', to: '2027-03-11' } });
const sheetOf = (plans: readonly RoutinePlanInput[]) => {
  const built = buildRoutineBudgetLines(plans, FROM, TO);
  const opened = buildRoutineOpenLines(plans, FROM, TO);
  const routines = new Map(plans.map((p): [string, RoutineWords] => [p.id, { name: p.name, timezone: ZONE, steps: new Map([[`${p.id}-line`, { activity: p.name.split(' · ')[0], timeOfDay: null }]]) }]));
  const ledger = ledgerOf({
    from: FROM, to: TO, now: new Date('2027-02-22T09:00:00.000Z'), records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], routines, // HOST-03 (2026-12-18): the input says its hosted events — none here
    roles: new Map(plans.map((p): [string, string] => [p.id, p.role])), locations: new Map(plans.map((p): [string, null] => [p.id, null])),
    once: new Map(plans.map((p): [string, boolean] => [p.id, isOnceRRule(p.scheduleRrule)])), clocks: routineClocksOf(plans), schedules: routineSchedulesOf(plans), subAccounts: [],
    minutes: planMinutesOf(plans), vendors: [], places: new Map(plans.map((p): [string, null] => [p.id, null])), lineItems: new Map(plans.map((p): [string, null] => [`${p.id}-line`, null])),
    accounts: [{ entityId: 'P', code: '6150', name: 'Meals' }], books: [{ id: 'P', entityType: 'personal' }],
  });
  const covered = plans.filter((p) => p.covers !== null);
  return { shown: ledger.sheet, bookings: bookingSharesOf(buildBookingBudgetLines(covered, FROM, TO).lines, routines, covered) };
};

test('T3 totalBudgetOf unchanged — a booking period: the same cents and the same words (Harbor Hostel, 3 of 7 days); a filter on: BOOKINGS_FILTERED_WORDS; no booking: no words', () => {
  const both = sheetOf([DINER, HOSTEL]);
  assert.deepEqual(both.bookings.map((b) => [b.type, b.days, b.of, b.cents]), [['Harbor Hostel', 3, 7, 3000]]);
  const total = totalBudgetOf(both.shown, both.bookings, false, { from: FROM, to: TO });
  assert.deepEqual(total, { cents: 6 * 1200 + 3000, line: 'bookings, by their days in this period: Harbor Hostel 3 of 7 days $30' });
  assert.equal(total.line, bookingsLineWords(both.bookings, []));
  assert.deepEqual(totalBudgetOf(both.shown, both.bookings, true, { from: FROM, to: TO }), { cents: 6 * 1200 + 7000, line: BOOKINGS_FILTERED_WORDS }, 'a filter on: the rows shown, the booking at its price on its own row');
  assert.deepEqual(totalBudgetOf(sheetOf([DINER]).shown, [], false, { from: FROM, to: TO }), { cents: 6 * 1200, line: null }, 'no booking: no words, no title');
  assert.equal(BOOKINGS_FILTERED_WORDS, 'a filter is on — a booking counts its price on its own row, where that row is shown');
});

// ── T4 · THE FIVE RULES ──────────────────────────────────────────────────────

test('T4 globals.css draws the box’s scrollbars: five rules on its selector, each colour a theme token, no var() with a second argument, no scrollbar-width or scrollbar-color on it; seated among the base rules; the two hidden bars as they were', () => {
  const css = code(CSS);
  const rules: ReadonlyArray<readonly [string, string]> = [
    ['::-webkit-scrollbar', 'width: 14px; height: 14px;'],
    ['::-webkit-scrollbar-track', 'background: rgb(var(--ts-bg-row));'],
    ['::-webkit-scrollbar-thumb', 'background: var(--ts-text-faint); border-radius: 7px; border: 3px solid rgb(var(--ts-bg-row));'],
    ['::-webkit-scrollbar-thumb:hover', 'background: var(--ts-text-muted);'],
    ['::-webkit-scrollbar-corner', 'background: rgb(var(--ts-bg-row));'],
  ];
  for (const [pseudo, body] of rules) assert.equal(count(css, `${BOX}${pseudo} { ${body} }`), 1, pseudo);
  const mine = css.split('\n').filter((l) => l.includes('[data-ledger]'));
  assert.equal(mine.length, 5, 'the five, and no other rule on the box');
  for (const line of mine) {
    assert.doesNotMatch(line, /#[0-9a-f]{3,8}\b|rgb\(\s*\d/i, `no literal colour: ${line}`);
    assert.doesNotMatch(line, /var\([^)]*,/, `no var() with a second argument: ${line}`);
    assert.doesNotMatch(line, /scrollbar-(width|color)/, `no scrollbar-width or scrollbar-color: ${line}`);
    for (const token of line.match(/var\(--[a-z-]+\)/g) ?? []) assert.ok(['var(--ts-bg-row)', 'var(--ts-text-faint)', 'var(--ts-text-muted)'].includes(token), token);
  }
  // The tokens the rules read are the theme's own.
  const lines = linesOf(CSS);
  assert.match(lines[57], /^\s*--ts-bg-row:\s/);
  assert.match(lines[62], /^\s*--ts-text-muted:\s/);
  assert.match(lines[63], /^\s*--ts-text-faint:\s/);
  // Its seat: among the base rules — under :root, above body: no port reads it (HOME-TRIM-01, ruling g), and the menu's block stays the file's last (HOME-MENU-01, ruling i).
  const box = css.indexOf(`${BOX}::-webkit-scrollbar {`);
  assert.ok(css.indexOf(':root {') < box && box < css.indexOf('\nbody {'), 'among the base rules, under :root and above body');
  // The two hidden bars, as they were.
  assert.equal(count(css, '.ts-story-row::-webkit-scrollbar { display: none; }'), 1);
  assert.equal(count(css, '.ts-post-tabs__row::-webkit-scrollbar { display: none; }'), 1);
});

// ── T5 · THE BOX AND THE TFOOT, AS THEY WERE ─────────────────────────────────

test('T5 the box’s classes (LedgerSection :303) and LEDGER_TABLE_CLASS’s tfoot sticky cells are as they were', () => {
  assert.equal(linesOf(SECTION)[302], '    <section className="space-y-1.5 [&_div:has(>[data-ledger-table])]:max-h-[calc(100dvh-var(--fr-head)-var(--fr-band)-3.5rem)] [&_div:has(>[data-ledger-table])]:overflow-y-auto" data-ledger>'); // FRAME-01 (2026-12-29): re-pointed — the box's height is the window less the frame's header and band, by the stylesheet's own two measures, and 3.5rem; the window less 8rem until then
  for (const variant of ['[&_tfoot_th]:sticky', '[&_tfoot_th]:bottom-0', '[&_tfoot_td]:sticky', '[&_tfoot_td]:bottom-0']) assert.equal(count(LEDGER_TABLE_CLASS, variant), 1, variant);
  assert.equal(count(code('src/components/table/DataTable.tsx'), '<div className="overflow-x-auto border border-border rounded bg-white">'), 1, 'the box DataTable draws');
});
