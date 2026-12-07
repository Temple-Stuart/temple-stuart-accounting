import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { COCKPIT_PRIMARY_TOOL, TOOL_REGISTRY, registryLaw } from '../toolRegistry';
import { claimLine } from '../offer';
import { code } from '../sourceText';

// TRUTH-CAL — tool 01's row says what /calendar is after PLAN-01, and every
// file:line it prints resolves to the line it names.
// ONEOFF-01 — the calendar authors nothing: the commit beat is lost with the
// add form and its POST; record is kept by the same standard; two beats.

const lineOf = (f: string, n: number) => code(f).split('\n')[n - 1] ?? '';
const CAL = TOOL_REGISTRY.find((t) => t.name === 'Calendar')!;
const ROW = `${CAL.why ?? ''} ${CAL.citation} ${CAL.note ?? ''}`;

test('the beats are what the page renders — discover and record; no commit since ONEOFF-01, no decide', () => {
  assert.deepEqual(CAL.beats, { discover: true, decide: false, commit: false, record: true });
  assert.equal(CAL.status, 'PARTIAL', 'the census does not move');

  // discover — two GETs in the grid, and the grid itself writes nothing. CAL-TWO (2026-12-03): the time sheet's read — /api/operations/daily-plan/items and /api/hub/operations-routines until then.
  const grid = code('src/components/hub/HubCalendar.tsx');
  for (const feed of ['/api/calendar?']) { // CAL-EDIT (2026-12-07): the time sheet's feed is read through its own reader (below) — '/api/operations/ledger?' was typed in the grid until then
    assert.ok(grid.includes(feed), `the grid reads ${feed}`);
  }
  assert.ok(grid.includes('readLedger(range.from, range.to)') && code('src/components/workbench/operations/ledger/ledgerReads.ts').includes('/api/operations/ledger?'), 'the grid reads /api/operations/ledger? through the time sheet’s own reader'); // CAL-EDIT (2026-12-07)
  for (const gone of ['/api/operations/daily-plan/items', '/api/hub/operations-routines']) assert.equal(grid.includes(gone), false, `the grid no longer reads ${gone}`);

  // NO commit — ONEOFF-01: nothing is set here. The add form is gone, the route
  // exports no POST and inserts nothing; what remains re-states an existing row.
  assert.doesNotMatch(grid, /AddEventForm/);
  const route = code('src/app/api/calendar/events/route.ts');
  assert.doesNotMatch(route, /export async function POST\b/, 'the events route no longer answers POST');
  assert.doesNotMatch(route, /INSERT INTO calendar_events/);
  for (const verb of ['PATCH', 'DELETE']) {
    assert.match(route, new RegExp(`export async function ${verb}\\b`), `the events route still answers ${verb} for a pre-ruling row`);
  }
  assert.match(code('src/components/hub/CorrectEventForm.tsx'), /method: 'PATCH'/);

  // record — read back through the allowlist, counted into a named part, badged.
  assert.match(grid, /isRenderedCalendarSource\(e\.source\)/);
  assert.match(code('src/lib/calendar/day.ts'), /export function dayParts/);
  assert.match(code('src/lib/calendar/sources.ts'), /source: 'manual'/);
  assert.match(code('src/components/hub/DayView.tsx'), /MANUAL_EVENT_BADGE/);

  // decide — a draft event would have to be PERSISTED. Nothing writes one.
  for (const f of ['src/components/hub/CorrectEventForm.tsx', 'src/app/api/calendar/events/route.ts', 'src/lib/calendar/manualEvent.ts']) {
    assert.doesNotMatch(code(f), /\bdraft\b/i, `${f} persists no draft event — decide stays unclaimed`);
  }
});

test('no registry string names a surface the tool no longer has', () => {
  // PLAN-01 moved the routine builder to /tasks. The row may not name it, nor
  // any of the routes that were its citation.
  for (const dead of [
    /routine builder/i,
    /api\/operations\/routines/,
    /routines\/\[id\]/,
    /completions/,
    // ONEOFF-01: the add form is gone too.
    /AddEventForm/,
    /Add an event/i,
  ]) assert.doesNotMatch(ROW, dead, `the Calendar row still names a surface it lost: ${dead}`);

  // DAY-01 deleted the bare source filter; the note may only mention it as history.
  assert.doesNotMatch(CAL.note ?? '', /The grid shows only calendar_events with source "trip"/);
  assert.match(CAL.note ?? '', /src\/lib\/calendar\/sources\.ts/, 'the note points at the allowlist that replaced it');

  // The `why` is customer copy — the citation law forbids a path in a rendered line.
  assert.doesNotMatch(CAL.why ?? '', /\.tsx?:|src\//);

  // And the cockpit section points at the tool that owns routines.
  // WORK-01 (Alex, 2026-10-24): the cockpit's Routines and Projects tabs retired — neither key is in the map now (work01 pins it);
  // Tasks owns both pipes still (THE SORT, nav.ts), and /tasks is its one page.
  assert.equal(COCKPIT_PRIMARY_TOOL.routines, undefined);
  assert.equal(COCKPIT_PRIMARY_TOOL.projects, undefined);
});

test('every file:line the row prints resolves to the line it names', () => {
  // The table is the claim; the assertion is that the file really says so.
  // CAL-01 (2026-09-23): the sources.ts lines moved — a tenth tint and the
  // `reservation` entry were appended. The landmarks are the same, re-read.
  // CAL-01 (2026-10-24): moved again — the seven retired tools' sources left the
  // allowlist for EXCLUDED and the header records it. Same tokens, re-pointed:
  // 83→99 · 85→101 · 174→134 · 187→153 · 196→190.
  // CAL-TWO (2026-12-03): the row re-stated — the two GETs (:208 the time sheet's), the Time layer's tile, the two rendered sources and
  // manual's exclusion; DayView.tsx:221, the events route's :82 and :123 and sources.ts:101 left the citation with the hand-entered rows.
  const CITED: ReadonlyArray<readonly [string, number, string]> = [
    ['src/components/hub/HubCalendar.tsx', 201, '/api/calendar?'], // CAL-EDIT (2026-12-07): HubCalendar's lines moved with the Time box — :192, :199 and :208 until then
    ['src/components/hub/HubCalendar.tsx', 208, 'isRenderedCalendarSource'],
    ['src/components/hub/HubCalendar.tsx', 217, 'readLedger(range.from, range.to)'], // CAL-EDIT (2026-12-07): the time sheet's own reader — '/api/operations/ledger?', the readJson call's, until then
    ['src/lib/hub/mapTimeRows.ts', 43, 'export function timeTileOf'],
    ['src/lib/calendar/day.ts', 304, 'export function dayParts'],
    ['src/lib/calendar/sources.ts', 110, "source: 'trip'"],
    ['src/lib/calendar/sources.ts', 126, "source: 'reservation'"],
    ['src/lib/calendar/sources.ts', 107, 'export const CALENDAR_SOURCES'],
    ['src/lib/calendar/sources.ts', 133, '] as const;'],
    ['src/lib/calendar/sources.ts', 193, "source: 'manual'"],
    ['src/lib/calendar/sources.ts', 155, 'export const EXCLUDED_CALENDAR_SOURCES'],
    ['src/lib/calendar/sources.ts', 196, '] as const;'],
  ];
  for (const [file, n, token] of CITED) {
    assert.ok(existsSync(`${process.cwd()}/${file}`), `${file} exists`);
    assert.ok(lineOf(file, n).includes(token), `${file}:${n} should carry "${token}" — it reads: ${lineOf(file, n).trim()}`);
  }

  // Both directions: every pair the row prints is in the table above, so a new
  // uncited line number cannot slip in unchecked. A bare ":N" continues the
  // file named before it, which is the citation's own convention.
  // A range "file:76-149" is two pairs: both ends must resolve, not just the first.
  const pairs: string[] = [];
  let current = '';
  for (const m of ROW.matchAll(/([\w/.[\]@-]+\.tsx?):(\d+)(?:-(\d+))?|(?:^|[\s·])(?::(\d+)(?:-(\d+))?)/g)) {
    if (m[1]) current = m[1];
    const ends = [m[2] ?? m[4], m[3] ?? m[5]].filter(Boolean) as string[];
    assert.ok(current, `a bare :${ends[0]} with no file named before it`);
    for (const n of ends) pairs.push(`${current}:${n}`);
  }
  const table = new Set(CITED.map(([f, n]) => `${f}:${n}`));
  for (const p of pairs) assert.ok(table.has(p), `${p} is printed by the Calendar row but is not checked above`);
  assert.ok(pairs.length >= 10, `the row prints ${pairs.length} file:line pairs — the citation lost its evidence`);
});

test('the row still satisfies the registry law, and its claim line follows the beats', () => {
  assert.deepEqual(registryLaw({ throwOnFail: false }), []);
  // TRUTH-01b: fewer than four beats keeps the beats form, so the claim line is
  // the beats — the `why` is what the rail and the sheet print (nav.ts).
  // ONEOFF-01: two beats now.
  assert.equal(claimLine(CAL), 'partial — discover · record');
});
