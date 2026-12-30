/**
 * HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE ON THE TIME SHEET — A HOSTED EVENT IS SET AND CLEARED FROM ITS ROW.
 * HOST-01 made the storage and the rules; HOST-02 the route that sets an event and clears one. Here the Time sheet draws it: four
 * columns after WHY, their heads the hosting rules' own; each row carries the event at its own address (LedgerHost — its RSVP BY said on
 * the row's own clock); one read joins the sheet's answer, by the caller's user_id; one box holds the four cells (HostBox); and two
 * writers call HOST-02's route exactly as it stands. A pick of no mode on a row that holds an event is a clear, asked first. Nothing public reads any of it.
 *   T1 THE COLUMNS · T2 THE ROW · T3 THE CELLS · T4 THE PICK · T5 THE WRITE'S RULE · T6 WHAT OPENS · T7 THE READ · T8 THE BOX ·
 *   T9 THE SHEET AND THE WRITERS · T10 NOTHING PUBLIC.
 * T2 to T6 RUN the sheet's rules over a hand-made sheet. T7 and T9 are held by content and RUN as well — the answer over a hand-made
 * database, the writers and the saves through a stand-in fetch. T8 draws the box to static markup and calls its handlers with hand-made
 * events: the box holds no state, so it is called as the plain function it is. No browser, no database, no network.
 * Every id, instant, zone, invite, plan, book, account and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // T8 draws the event's box — its JSX reads React as a global under tsx (sheet02.test.ts's way)
import { code, comments, functionBody, rejoin } from '../sourceText';
import { BLANK } from '../budget/format';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import {
  HOST_HEADS, HOST_MODES, HOST_WORDS, NO_EVENT_WORDS, RSVP_NEEDS_WORDS, cutoffAfterStartWords, cutoffPassedWords, hostPersonalWords, inviteLongWords, noCutoffWords, noSpotsWords, spotsWords, startedWords,
  type HostedEventDbRow, type HostedEventCounted, // HOST-05a (2026-12-19): an event as the sheet's answer hands it, its guests counted — type HostedEventRow until then
} from '../operations/hostedEvents';
import {
  BOOK_WORDS, CELL_REACH_WORDS, CLEAR_CELL_QUESTION, CLEAR_HOST_QUESTION, EXPENSE_FIELDS, HOST_BOX_WORDS, HOST_CHARGE_WORDS, HOST_COLUMNS, LEDGER_COLUMNS, LEDGER_CSV, LEDGER_HEAD_WORDS, LEDGER_TABLE_CLASS, MONEY_COLUMNS,
  NO_COLUMN_FILTERS, NO_HOST_PICK, NO_PLAN_LINE_WORDS, NO_TEXT_FILTER, NO_VALUE_FILTER, RSVP_BY_FORM_WORDS, TEXT_COLUMNS, TYPED_COLUMNS, VALUE_COLUMNS,
  applyColumnFilters, boxTextOf, cellOpens, cellReachWords, cellTextOf, cellWordsOf, columnKind, columnValues, dayCellAsk, headWordOf, hostCellWrite, hostClears, hostPickOf, hostPickOfRow, hostPickSet, hostPickText,
  isHostColumn, ledgerCsv, ledgerOf, nextOpeningColumn, planMinutesOf, routineClocksOf, routineSchedulesOf, rsvpByWords, sortKeyOf, sortRows,
  type HostColumn, type HostPick, type Ledger, type LedgerEditingPlan, type LedgerInput, type LedgerRecordInput, type LedgerSheetRow,
} from '../operations/ledger';
import { taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { isOnceRRule } from '../operations/rruleHelpers';
import type { StopRecordRow } from '../operations/stopRecord';
import ColumnBox from '../../components/workbench/operations/ledger/ColumnBox';
import HostBox, { type HostBoxProps } from '../../components/workbench/operations/ledger/HostBox';
import { clearHostCell, saveCell, saveHostCell } from '../../components/workbench/operations/ledger/cellSaves';
import { clearHostedEvent, setHostedEvent } from '../../components/workbench/operations/ledger/ledgerWrites';

const RULES = 'src/lib/operations/ledger.ts';
const HOSTED = 'src/lib/operations/hostedEvents.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const COLUMN_BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';
const HOST_BOX = 'src/components/workbench/operations/ledger/HostBox.tsx';
const SAVES = 'src/components/workbench/operations/ledger/cellSaves.ts';
const WRITES = 'src/components/workbench/operations/ledger/ledgerWrites.ts';
const ROUTE = 'src/app/api/operations/hosted-events/route.ts';
const LEDGER_ROUTE = 'src/app/api/operations/ledger/route.ts';
const HOME_LEDGER = 'src/app/api/home-ledger/route.ts';
const LIVE = 'src/lib/liveStops.ts';
const LIVE_READ = 'src/lib/liveStopsRead.ts';
const AUDIT_LOG = 'src/app/api/audit-log/route.ts';
const PATCH = 'src/app/api/operations/routines/[id]/route.ts';
const MOVE = 'src/app/api/operations/routines/move/route.ts';
/** The route's path as a writer names it, and the two tables of hosting. */
const ROUTE_PATH = 'hosted-events';
const EVENTS = 'operations_hosted_events';
const GUESTS = 'operations_event_guests';

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. Read once: the censuses ask for the same file many times. */
const wholes = new Map<string, string>();
const whole = (file: string): string => {
  const read = wholes.get(file) ?? rejoin(code(file), comments(file));
  wholes.set(file, read);
  return read;
};
/** A file's lines as they stand, comments and all. */
const linesOf = (file: string): string[] => whole(file).replace(/\n$/, '').split('\n');
/** A file's code, line for line — each comment blanked where it stood, so a line keeps its number. */
const codeLinesOf = (file: string): string[] => code(file).split('\n');
/** A file's code with nothing of its notes left — no blanked line, no trailing blank: what a change to a note alone cannot move. */
const bareCode = (file: string): string => code(file).split('\n').map((l) => l.trimEnd()).filter((l) => l !== '').join('\n');
const count = (src: string, part: string): number => src.split(part).length - 1;
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  let at = 0;
  for (const part of parts) {
    const i = src.indexOf(part, at);
    assert.ok(i >= at, `${what}: "${part}" in order`);
    at = i + part.length;
  }
};
/** Every .ts and .tsx file under a folder of the repo, by path. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...filesUnder(rel));
    else if (/\.tsx?$/.test(name)) out.push(rel);
  }
  return out;
}
const thrown = (run: () => unknown): string => { try { run(); } catch (error) { return error instanceof Error ? error.message : String(error); } return assert.fail('it did not throw'); };
/** A column's key as its cell is named in the markup: rsvpBy → rsvp-by. */
const kebab = (column: string): string => column.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
/** One line of an RFC 4180 CSV → its fields (a quoted field's doubled quotes read back as one). */
const csvFields = (line: string): string[] => {
  const out: string[] = [];
  let i = 0;
  while (i <= line.length) {
    if (line[i] === '"') {
      let field = '';
      i += 1;
      for (;;) {
        if (i >= line.length) return assert.fail(`a quoted field of ${JSON.stringify(line)} never closes`);
        if (line[i] === '"' && line[i + 1] === '"') { field += '"'; i += 2; } else if (line[i] === '"') { i += 1; break; } else { field += line[i]; i += 1; }
      }
      out.push(field);
      i += 1;
    } else {
      const comma = line.indexOf(',', i);
      const end = comma < 0 ? line.length : comma;
      out.push(line.slice(i, end));
      i = end + 1;
    }
  }
  return out;
};

// ── WHAT MAIN HOLDS (dc78bf17) — the bytes this step may not move, as sha256 ───────────────────────────────────

/** Files this step does not change at all, each whole. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: [LEDGER_ROUTE]: '88ee5b5279d06e73938291dff17aad0b076e0dd25daa229bffedce24257386a6',
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: [HOME_LEDGER]: '5dbce7ad852b78bf674ce1f901c636b5b376a587b516fdc4420afc0880f0ae54',
  [LIVE_READ]: 'c54c2c4ec0cc147a1359d015e5f82c6cdad3900f028f4d3c2946ce043e7a744e',
};
/** The sheet's lines the registry cites (:368, :371, :379), the two spans that follow the columns by themselves (:404, :448), and :372 as it stood. */
const MAIN_SECTION_LINE: Readonly<Record<number, string>> = {
  368: '89dfc129a50aba78a78161b97ad754ced24875253818aaf2fa0498be3155ac5b',
  371: '560b79dfd933b261c75587270c1ec28d91475aabc8d7632cc177fab82e496bbf',
  372: '0327eedb8b6345a4447552337261cc84a093411734c06f1c1622603b94c96bed', // SHEETGROUPS-01 (2026-12-21): re-pointed — :372 opens with VENDOR's cell carrying Commercial's line (withGroupLine), WHY's cell gone to Experience, and HOST-03's note before HOST's cell; '5852ce03a7f01770968c025c54bf315f7f94c0158aff5e13ac76217fe341de01' until then
  379: '933fbda9f6ee966eb387d1561e3f205a1376c9e924e8baec9aaa145ccd31183a',
  404: 'ed05a954e7bfb9496b47387a88cacfe98a8a29a4fa9f05e6e767aba876c2db15',
  448: '7ebe83b198303e4f412e1b519834efd0b99e300a98174ded6e6e184b04f4ea8b',
};
/** The sheet's :1–:379 without the three lines this step joins (:197, :212, :372) and the two FRAME-01 joins (:303, :308), and the answer's :1–:43 without its four (:8, :17, :19, :35). */
const MAIN_SECTION_HEAD = '3c7788de9754a3dbd9e69fdcfa63c3e99d50bb50d33256a30c2f706b845249db'; // FRAME-01 (2026-12-29): re-pointed — the lines left out are five now, :303 and :308 with the three: the box's height by the frame's measures, and the note under it; this is main's own hash over the rest, before that step and after it; '3aed3e90b0a407e5dd7f94ab0672bfed1fa3fa17e81c8e20d6cefa60e5f3e497', over all but the three, until then // SHEETGROUPS-01 (2026-12-21): re-pointed — :198 and :207 import the bands and the groups' line, and :364–:370 stand in the groups' order (RECURRING · FREQUENCY · COUNTRY and REGION · CITY and LOCATION · the note · ENTITY · CATEGORY); '5f3be106ed08596e034a1dc6162212ec5fab4dbba1b43c3bbbb0f61427e2ac7e' until then
const MAIN_ANSWER_HEAD = '066aa2bd658c185fa11e48b997f7a3d60bfbd9c9a381891dfff5a2f837f41f5b';
/** The blank row's form and HOST-02's route, each whole — and the one line of each this step re-says, as main holds it. */
const MAIN_FORM = 'f2ea741904148c2a83c8ef0a6021f3af6bb215bd434b08c5fcc32507b5b520c4'; // SHEETGROUPS-01 (2026-12-21): re-pointed — the blank row's cells carry their group's line (:44 imports withGroupLine, :286 its map); 'd284eb82bb5fe4cb71fe13e1f98c15e2d9a91a3416df29b84709fed18d90db43' until then // SHEETWORDS-01 (2026-12-21): re-pointed — ExpenseForm.tsx's thrown errors name their columns by headWordOf (:42, :187, :193, :200); '2e87c231885d14116306fb84b94485ae660f2b58f3626f92cb18ea888afca233' until then
const MAIN_FORM_263 = "      case 'went': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;";
// LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: const MAIN_ROUTE = '780798127353f3c8f66c448b1ac77bb020d929a91ecf0ad2109b8db23f77ab6e';
// LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: const MAIN_ROUTE_6 = ' * Every rule and every word it answers in is src/lib/operations/hostedEvents.ts; no page calls it yet.';
/** The hosting rules' code with nothing of its notes — this step re-says three of its sentences and changes no code. */
const MAIN_HOSTED_CODE = '339d9e3961ef1d86aeb1e1c46f4c1edf1c3e60bd7f9239085738a9e9382baa97'; // SHEETWORDS-01 (2026-12-21): re-pointed — HOST_HEADS imported from ledgerColumns.ts and re-exported (:34, :47); '68b89d9d8fdd6a83bf6a4f5f0b367b6d646b507f5369c3d35609bd5b6994c117' until then // HOST-05a (2026-12-19): an event's guests counted — countOf, goingOf and appliedOf take any rows that hold a status, and HostedCounts, HostedEventCounted, hostedCountsOf, spotsLeftOf and fullOf joined on :88 — and the state (:435) and the public event (:596) asking the one rule each, so the code is as HOST-05a leaves it; '7ac7a5fed7e9d4dbe8a5a389d0f4d111b989bc15db4c93114943d164db0e96a2', as HOST-04 left it, until then // HOST-04 (2026-12-18): the clock of an event is a function of its own — HOSTED_TIMES, HostedTime and hostedTimeOf joined in place, and hostedStateOf asks it — so the code is as HOST-04 left it; '10e4172210645f4c11fb18e87c59e9853959872a40bcceb578a7ee610cb0c84e', main's, until then
/** Lines 1..upTo of a file, without the ones named — joined. */
const headWithout = (file: string, upTo: number, without: readonly number[]): string => linesOf(file).slice(0, upTo).filter((_, i) => !without.includes(i + 1)).join('\n');

// ── THE MADE-UP SHEET ────────────────────────────────────────────────────────────────────────────────────────────
//
// Five days on one clock that changes inside them: the zone runs at UTC−3:30 until Sunday 2027-03-14, and at UTC−2:30 from then. So 18:00
// is 21:30Z on Friday and Saturday, and 20:30Z from Sunday on. Each instant below is worked out by hand.

const ZONE = 'America/St_Johns';
/** UTC+5:45 the year round — the clock of a record whose plan the sheet no longer lists. */
const FAR_ZONE = 'Asia/Kathmandu';
const FRI = '2027-03-12';
const SAT = '2027-03-13';
const SUN = '2027-03-14';
const MON = '2027-03-15';
const TUE = '2027-03-16';
/** Saturday 08:30 on the walk's clock: Friday's walk has started, every other stop is ahead. */
const NOW = new Date('2027-03-13T12:00:00.000Z');
/** Saturday 20:30 there: Sunday's cutoff (Saturday 18:00:17) has passed, Sunday's walk has not started. */
const LATER = new Date('2027-03-14T00:00:00.000Z');
const WALK_AT = { [FRI]: '2027-03-12T21:30:00.000Z', [SAT]: '2027-03-13T21:30:00.000Z', [SUN]: '2027-03-14T20:30:00.000Z', [MON]: '2027-03-15T20:30:00.000Z', [TUE]: '2027-03-16T20:30:00.000Z' } as const;
const PICNIC_AT = '2027-03-16T14:30:00.000Z'; // Tuesday 12:00
const PRINT_AT = '2027-03-16T12:30:00.000Z'; // Tuesday 10:00
const DESK_AT = '2027-03-16T11:30:00.000Z'; // Tuesday 09:00
const SHED_AT = '2027-03-16T02:30:00.000Z'; // Tuesday 00:00 — a charge's own instant
const GONE_AT = '2027-03-13T03:15:00.000Z'; // Saturday 09:00 on FAR_ZONE's clock
const KEY = {
  fri: `line:walk-line:${WALK_AT[FRI]}`, sat: `line:walk-line:${WALK_AT[SAT]}`, sun: `line:walk-line:${WALK_AT[SUN]}`, mon: `line:walk-line:${WALK_AT[MON]}`, tue: `line:walk-line:${WALK_AT[TUE]}`,
  picnic: `line:picnic-line:${PICNIC_AT}`, print: `line:print-line:${PRINT_AT}`, desk: `line:desk-line:${DESK_AT}`, shed: `line:shed-line:${SHED_AT}`, gone: `routine:gone:${GONE_AT}`,
} as const;

const timeJson = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'place', ...over,
});
const line = (id: string, budgetAmount: number, coaCode: string) => ({ id, stepOrder: 1, budgetAmount, coaCode, durationMinutes: 60, timeOfDay: null });
const once = (hour: number): string => `FREQ=DAILY;COUNT=1;BYHOUR=${hour};BYMINUTE=0;BYSECOND=0`;
const ROUTINES: RoutinePlanInput[] = [
  // A REPEATING Personal plan with a line of its own — every evening at 18:00, from Friday.
  routine({ id: 'walk', name: 'Lantern Walk', scheduleRrule: 'FREQ=DAILY;BYHOUR=18;BYMINUTE=0;BYSECOND=0', startDate: FRI, startTime: timeJson('18:00'), endTime: timeJson('19:00'), steps: [line('walk-line', 5, '6150')] }),
  // A Personal ONE-OFF, Tuesday at noon.
  routine({ id: 'picnic', name: 'Kite Picnic · 2027-03-16 12:00', scheduleRrule: once(12), startDate: TUE, endDate: TUE, startTime: timeJson('12:00'), steps: [line('picnic-line', 20, '6150')] }),
  // A BUSINESS one-off and a TRADING one, the same Tuesday.
  routine({ id: 'print', name: 'Print Run · 2027-03-16 10:00', entityId: 'B', entityType: 'sole_prop', scheduleRrule: once(10), startDate: TUE, endDate: TUE, startTime: timeJson('10:00'), steps: [line('print-line', 40, '6400')] }),
  routine({ id: 'desk', name: 'Chart Review · 2027-03-16 09:00', entityId: 'T', entityType: 'trading', scheduleRrule: once(9), startDate: TUE, endDate: TUE, startTime: timeJson('09:00'), steps: [line('desk-line', 15, '6500')] }),
  // A Personal CHARGE on its date — all day, no clock.
  routine({ id: 'shed', name: 'Shed Rent · 2027-03-16', scheduleRrule: once(0), startDate: TUE, endDate: TUE, role: 'all_day', steps: [line('shed-line', 300, '6300')] }),
];
const WORDS = new Map<string, RoutineWords>(ROUTINES.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: r.timezone, steps: new Map(r.steps.map((s) => [s.id, { activity: r.name.split(' · ')[0], timeOfDay: null }])) }]));
const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: over.occurrence_at, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over,
});
const RECORDS: LedgerRecordInput[] = [
  // Friday's walk, recorded on its own line.
  { record: record({ id: 'r-walk', kind: 'routine_line', target_id: 'walk-line', occurrence_at: WALK_AT[FRI], actual_cents: 450 }), routineId: 'walk', routineName: 'Lantern Walk', zone: ZONE, role: 'place', activity: 'Lantern Walk', timeOfDay: null, durationMinutes: 60 },
  // A record of a plan the sheet no longer lists — no line is joined to it; its clock is its record's zone.
  { record: record({ id: 'r-gone', kind: 'routine', target_id: 'gone', occurrence_at: GONE_AT, actual_cents: 900 }), routineId: 'gone', routineName: 'Tide Pool', zone: FAR_ZONE, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
];
/** A comma and quotes: the CSV quotes it. */
const LANTERN = 'Bring a lantern, and a "made-up" song';
const MAYBE = 'A maybe (made up)';
const KITES = 'Kites provided (made up)';
/** Friday's recorded walk — open: no spots, no cutoff. */
const E_FRI: HostedEventCounted = { id: 'e-fri', kind: 'routine_line', target_id: 'walk-line', occurrence_at: WALK_AT[FRI], mode: 'open', spots: null, rsvp_by: null, invite: LANTERN, going: 2, applied: 0 };
/** Saturday's walk — apply, answered by Friday 19:30 (23:00Z, at UTC−3:30): a cutoff that has passed at NOW, its stop still ahead. */
const E_SAT: HostedEventCounted = { id: 'e-sat', kind: 'routine_line', target_id: 'walk-line', occurrence_at: WALK_AT[SAT], mode: 'apply', spots: 4, rsvp_by: '2027-03-12T23:00:00.000Z', invite: null, going: 1, applied: 3 };
/** Sunday's walk — RSVP, answered by Saturday 18:00:17 (21:30:17Z): BEFORE the clock change, and with seconds that are not zero. */
const E_SUN: HostedEventCounted = { id: 'e-sun', kind: 'routine_line', target_id: 'walk-line', occurrence_at: WALK_AT[SUN], mode: 'rsvp', spots: 12, rsvp_by: '2027-03-13T21:30:17.000Z', invite: null, going: 5, applied: 0 };
/** Monday's walk — an idea. */
const E_MON: HostedEventCounted = { id: 'e-mon', kind: 'routine_line', target_id: 'walk-line', occurrence_at: WALK_AT[MON], mode: 'idea', spots: null, rsvp_by: null, invite: MAYBE, going: 0, applied: 0 };
/** The picnic — apply, answered by Sunday 18:00 (20:30Z, at UTC−2:30): AFTER the clock change. */
const E_PICNIC: HostedEventCounted = { id: 'e-picnic', kind: 'routine_line', target_id: 'picnic-line', occurrence_at: PICNIC_AT, mode: 'apply', spots: null, rsvp_by: '2027-03-14T20:30:00.000Z', invite: KITES, going: 0, applied: 2 };
/** The record with no plan — apply, answered by Saturday 01:45 on ITS clock (Friday 20:00Z, at UTC+5:45). */
const E_GONE: HostedEventCounted = { id: 'e-gone', kind: 'routine', target_id: 'gone', occurrence_at: GONE_AT, mode: 'apply', spots: 3, rsvp_by: '2027-03-12T20:00:00.000Z', invite: null, going: 3, applied: 1 };
const HOSTS: readonly HostedEventCounted[] = [E_FRI, E_SAT, E_SUN, E_MON, E_PICNIC, E_GONE]; // HOST-05a (2026-12-19): each made-up event above (:221–:231) carries its guests counted — going and applied, made up — as the sheet's answer hands ledgerOf an event (HostedEventCounted); each a HostedEventRow, the event alone, until then

const budgeted = buildRoutineBudgetLines(ROUTINES, FRI, TUE);
const opened = buildRoutineOpenLines(ROUTINES, FRI, TUE);
const input = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: FRI, to: TUE, now: NOW, records: RECORDS, links: [], hosts: HOSTS, lines: budgeted.lines, open: opened.open, notPlaced: [...budgeted.notPlaced, ...opened.notPlaced],
  lineItems: new Map(ROUTINES.flatMap((r) => r.steps.map((s): [string, null] => [s.id, null]))), routines: WORDS, roles: new Map(ROUTINES.map((r): [string, string] => [r.id, r.role]).concat([['gone', 'place']])),
  locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES),
  subAccounts: [], minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map(ROUTINES.map((r): [string, null] => [r.id, null]).concat([['gone', null]])),
  accounts: [{ entityId: 'P', code: '6150', name: 'Outings' }, { entityId: 'P', code: '6300', name: 'Rent' }, { entityId: 'B', code: '6400', name: 'Printing' }, { entityId: 'T', code: '6500', name: 'Data' }],
  books: [{ id: 'P', entityType: 'personal' }, { id: 'B', entityType: 'sole_prop' }, { id: 'T', entityType: 'trading' }], ...over,
});
/** The sheet, built once — inside the first test that asks for it, so a rule that throws fails that test by name. */
let held: Ledger | null = null;
const sheet = (): Ledger => {
  if (held === null) held = ledgerOf(input());
  return held;
};
const rowOf = (s: Ledger, key: string): LedgerSheetRow => s.sheet.find((r) => r.key === key) ?? assert.fail(`no row ${key} on the sheet`);
const planOf = (s: Ledger, key: string): LedgerEditingPlan => {
  const entry = s.editing[key];
  if (entry === undefined || !entry.plan) return assert.fail(`${key} has no plan`);
  return entry;
};
/** A pick as the box's one text. */
const text = (pick: HostPick): string => hostPickText(pick);
/** hostCellWrite on a row of the made-up sheet. */
const write = (key: string, pick: HostPick, now: Date = NOW) => { const s = sheet(); return hostCellWrite(rowOf(s, key), planOf(s, key), text(pick), now); };

// ── T1 · THE COLUMNS ─────────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE COLUMNS: thirty-eight — HOST · SPOTS · RSVP BY · INVITE straight after WHY in the keys and in the heads, the heads the hosting rules’ own and never retyped; the kinds; twenty-eight, five and thirty-one; EXPENSE_FIELDS still twenty-six; the CSV’s head line; NO_COLUMN_FILTERS; fifty classes, INVITE’s two after WHY’s; the hosting rules’ code as HOST-05a leaves it (2026-12-19: an event’s guests counted, and spots left and full one rule each; as HOST-04 left it until then — 2026-12-18: the clock of an event is a function of its own; as main held it before that)', () => {
  assert.deepEqual([LEDGER_COLUMNS.length, LEDGER_HEAD_WORDS.length], [38, 38]);
  const viaTag = LEDGER_COLUMNS.indexOf('bookedViaTag'); // SHEETGROUPS-01 (2026-12-21): the four open Participation, straight after BOOKED VIA's tag — Commercial's last; `const why = LEDGER_COLUMNS.indexOf('why')` until then
  assert.deepEqual(LEDGER_COLUMNS.slice(viaTag, viaTag + 6), ['bookedViaTag', 'host', 'spots', 'rsvpBy', 'invite', 'went'], 'the four straight after BOOKED VIA’s tag, before WENT'); // SHEETGROUPS-01 (2026-12-21): after BOOKED VIA's tag — WHY moved to Experience; ['why', …], 'the four straight after WHY, before WENT', until then
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(viaTag, viaTag + 6), ['Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): after Platform Instagram — Purpose moved to Experience; slice(why, why + 6), ['Purpose', …], until then
  assert.deepEqual(LEDGER_HEAD_WORDS.slice(viaTag + 1, viaTag + 5), [...HOST_HEADS], 'the four heads are HOST_HEADS’ own'); // SHEETGROUPS-01 (2026-12-21): counted from BOOKED VIA's tag; slice(why + 1, why + 5) until then
  assert.deepEqual([...HOST_COLUMNS], ['host', 'spots', 'rsvpBy', 'invite']);
  assert.deepEqual(HOST_COLUMNS.map(headWordOf), [...HOST_HEADS]);
  assert.deepEqual(LEDGER_COLUMNS.filter((c) => isHostColumn(c)), ['host', 'spots', 'rsvpBy', 'invite'], 'isHostColumn names the four and no other column');
  // Spread, never retyped: the sheet's rules type none of the four head words.
  const rules = code(RULES);
  // PINS-01 (SHEETGROUPS-01, 2026-12-21): the count of "'Purpose', ...HOST_HEADS, 'Attendance Status'" in ledgerColumns.ts — a file HOST-03 never changed — removed (the heads are read from the seven groups there now)
  for (const head of HOST_HEADS) assert.equal(count(rules, `'${head}'`), 0, `${head} is typed nowhere in the sheet's rules`);
  assert.equal(count(rules, "import { HOST_HEADS, HOST_MODES, HOST_WORDS, hostInput, hostPersonalWords, spotsWords, type HostMode, type HostedEventCounted } from '@/lib/operations/hostedEvents';"), 1); // HOST-05a (2026-12-19): the sheet's rules take an event with its guests counted — `type HostedEventRow }` until then
  // The hosting rules: no code changed (three sentences re-said), and still one import — no circle with the sheet's rules.
  { const hostedCode = bareCode(HOSTED).split('\n'); const keepFrom = hostedCode.indexOf('export interface HeldHost {'); const keepTo = hostedCode.indexOf("export const HOSTED_STATES = ['past', 'closed', 'full', 'open'] as const;"); assert.deepEqual([keepFrom > 0, keepTo - keepFrom], [true, 26], 'the one block HOST-03b added — twenty-six lines of code, straight before the states'); assert.equal(sha256([...hostedCode.slice(0, keepFrom), ...hostedCode.slice(keepTo)].join('\n')), MAIN_HOSTED_CODE, 'hostedEvents.ts holds the code HOST-05a leaves, to the byte — but for that one block'); } // HOST-05a (2026-12-19): an event's guests counted (HostedCounts, hostedCountsOf) and spots left and full one rule each (spotsLeftOf, fullOf) are in the code this hash holds — 'hostedEvents.ts holds the code HOST-04 left, to the byte — but for that one block' until then // HOST-04 (2026-12-18): the clock of an event (hostedTimeOf, which hostedStateOf asks) is in the code this hash holds — 'hostedEvents.ts holds main’s code, to the byte — but for that one block' until then // HOST-03b (2026-12-18): the code is still the code this step found, to the byte, but for the ONE block HOST-03b added (AN UPCOMING EVENT KEEPS ITS ROW — HeldHost to the end of hostKeptOf); `sha256(bareCode(HOSTED))`, the whole file's code, until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(code(HOSTED).split('\n').filter((l) => /^import\b/.test(l)).map((l) => l.trimEnd()), ["import { STOP_KINDS, holdsControl, instantOf } from './stopRecord'; import { HOST_HEADS } from './ledgerColumns';"]); // SHEETWORDS-01 (2026-12-21): re-pointed — and HOST_HEADS from ledgerColumns.ts, the leaf that imports nothing, on the same line; stopRecord.ts's alone until then
  const said = flat(comments(HOSTED)).replace(/ \* /g, ' ');
  assert.ok(said.includes('the four column heads — the Time sheet draws them, since HOST-03 — and every refusal'));
  assert.ok(said.includes('HOST-03 (Alex, 2026-12-18): the Time sheet draws the four heads and sets and clears an event from its row (ledger.ts and ledgerWrites.ts); no page drew them until then. This file stays PURE and still imports nothing but stopRecord.ts’s three names (and, since SHEETWORDS-01, 2026-12-21, ledgerColumns.ts’s HOST_HEADS — a leaf that imports nothing) — ledger.ts imports this file, never the other way.'.replaceAll('’', "'"))); // SHEETWORDS-01 (2026-12-21): re-pointed — the header says the leaf's one import too; // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual([count(said, 'in the step after this one'), count(said, 'No page draws them yet')], [0, 0], 'no sentence still says the step after this one, or that no page draws them');

  // The kinds: three VALUE columns and one TEXT column; every column has one kind.
  assert.deepEqual(HOST_COLUMNS.map(columnKind), ['value', 'value', 'value', 'text']);
  assert.deepEqual([VALUE_COLUMNS.length, MONEY_COLUMNS.length, TEXT_COLUMNS.length, TYPED_COLUMNS.length], [28, 5, 5, 31]);
  assert.deepEqual([...TEXT_COLUMNS], ['description', 'why', 'invite', 'notes', 'what']);
  const tag = VALUE_COLUMNS.indexOf('bookedViaTag');
  assert.deepEqual(VALUE_COLUMNS.slice(tag, tag + 5), ['bookedViaTag', 'host', 'spots', 'rsvpBy', 'went']);
  assert.deepEqual([...VALUE_COLUMNS, ...MONEY_COLUMNS, ...TEXT_COLUMNS].sort(), [...LEDGER_COLUMNS].sort(), 'each of the thirty-eight in exactly one list');
  const typedTag = TYPED_COLUMNS.indexOf('bookedViaTag'); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): TYPED_COLUMNS in the groups' order — the four after BOOKED VIA's tag; `const typedWhy = TYPED_COLUMNS.indexOf('why')` until then
  assert.deepEqual(TYPED_COLUMNS.slice(typedTag, typedTag + 6), ['bookedViaTag', 'host', 'spots', 'rsvpBy', 'invite', 'went']); // SHEETGROUPS-01 (2026-12-21): from BOOKED VIA's tag; slice(typedWhy, typedWhy + 6), ['why', …], until then
  assert.equal(count(rules, "export const HOST_COLUMNS = ['host', 'spots', 'rsvpBy', 'invite'] as const satisfies readonly TypedColumn[];"), 1);

  // The blank row hosts nothing: its fields stand at twenty-six, none of them the event's.
  assert.equal(EXPENSE_FIELDS.length, 26);
  assert.deepEqual((EXPENSE_FIELDS as readonly string[]).filter((f) => /host|spots|rsvp|invite/i.test(f)), []);

  // The CSV's head line — the thirty-eight heads, the four where the table has them.
  assert.equal(ledgerCsv([]), 'Day of Week,Start Date,Start Time,End Date,End Time,Recurrence,Frequency,Country,State / Province,City,Location Context,Entity,Category,Subcategory,Item / Service,Vendor,Vendor Instagram,Booking Platform,Platform Instagram,Access Type,Capacity,RSVP Deadline,Invitation Text,Attendance Status,Account Code,Budgeted Cost,Coverage Start,Coverage End,Coverage Days,Cost per Day,Actual Cost,Variance,Transaction Match,Budget Status,Description,Purpose,Reflection,Rating\r\n'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight names; the old order until then
  assert.deepEqual(Object.keys(LEDGER_CSV).sort(), [...LEDGER_COLUMNS].sort());

  // The filters: one for each of the thirty-eight, the four by kind.
  assert.deepEqual(Object.keys(NO_COLUMN_FILTERS).sort(), [...LEDGER_COLUMNS].sort());
  assert.ok(NO_COLUMN_FILTERS.host === NO_VALUE_FILTER && NO_COLUMN_FILTERS.spots === NO_VALUE_FILTER && NO_COLUMN_FILTERS.rsvpBy === NO_VALUE_FILTER, 'HOST, SPOTS and RSVP BY filter by a checklist');
  assert.ok(NO_COLUMN_FILTERS.invite === NO_TEXT_FILTER, 'INVITE filters by a contains-text');

  // The table's class: fifty, INVITE cut as WHY is — its two straight after WHY's — under a dated note.
  const classes = LEDGER_TABLE_CLASS.split(' ');
  assert.deepEqual([classes.length, new Set(classes).size], [53, 53]); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 2B): fifty-three — the band's three (it never wraps, h-6; the heads at top-6); [50, 50] until then
  const cut = classes.indexOf('[&_td[data-ledger-cell=why]]:max-w-[16rem]');
  assert.deepEqual(classes.slice(cut, cut + 4), ['[&_td[data-ledger-cell=why]]:max-w-[16rem]', '[&_td[data-ledger-cell=why]]:truncate', '[&_td[data-ledger-cell=invite]]:max-w-[16rem]', '[&_td[data-ledger-cell=invite]]:truncate']);
  const at = codeLinesOf(RULES).findIndex((l) => l.startsWith('export const LEDGER_TABLE_CLASS = '));
  assert.equal(codeLinesOf(RULES)[at], `export const LEDGER_TABLE_CLASS = '${LEDGER_TABLE_CLASS}';`, 'the string typed whole, on one line');
  assert.ok(comments(RULES).split('\n')[at - 1].startsWith('//   HOST-03 (Alex, 2026-12-18): SEVEN cells are cut now — INVITE, the seventh, after WHY’s and cut as WHY is (16rem, an ellipsis), said whole in its title. Fifty classes; forty-eight until then.'.replace('’', "'"))); // SHEETGROUPS-01 (2026-12-21): HOST-03's sentence still opens the line, to the byte — SHEETGROUPS-01's note on the band follows it on the same line, so no line of the file moved; assert.equal, the line whole, until then
});

// ── T2 · THE ROW ─────────────────────────────────────────────────────────────────────────────────────────────────

test('T2 THE ROW (ledgerOf RUN over hand-made input): an event on a recorded row and on a planned row, at its address — its id and its guests counted with it (HOST-05a, 2026-12-19; the five alone until then); none is null; a row of the same plan at another instant holds none; RSVP BY on the row’s own clock, in a zone that is not UTC, on both sides of its clock change — a recorded row’s in its record’s zone; two events at one address thrown by name; an event at an address no row holds is not drawn and nothing is thrown', () => {
  const s = sheet();
  // Each row's own address, and the event at it — or null.
  const fri = rowOf(s, KEY.fri);
  assert.deepEqual([fri.id, fri.address], ['r-walk', { kind: 'routine_line', id: 'walk-line', instant: WALK_AT[FRI] }], 'Friday’s walk is a recorded row');
  assert.deepEqual(fri.host, { id: 'e-fri', mode: 'open', spots: null, going: 2, applied: 0, rsvpBy: null, rsvpByAt: null, invite: LANTERN, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, going and applied, as the event holds them — the five alone until then
  const sun = rowOf(s, KEY.sun);
  assert.deepEqual([sun.id, sun.address], [null, { kind: 'routine_line', id: 'walk-line', instant: WALK_AT[SUN] }], 'Sunday’s walk is a planned row');
  assert.deepEqual(sun.host, { id: 'e-sun', mode: 'rsvp', spots: 12, going: 5, applied: 0, rsvpBy: '2027-03-13T21:30:17.000Z', rsvpByAt: { date: SAT, time: '18:00' }, invite: null, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, going and applied — the five alone until then
  assert.deepEqual(Object.fromEntries(s.sheet.map((r) => [r.key, r.host === null ? null : r.host.mode])), {
    [KEY.fri]: 'open', [KEY.sat]: 'apply', [KEY.sun]: 'rsvp', [KEY.mon]: 'idea', [KEY.tue]: null,
    [KEY.picnic]: 'apply', [KEY.print]: null, [KEY.desk]: null, [KEY.shed]: null, [KEY.gone]: 'apply',
  }, 'ten rows: each holds the event at its own address, and null with none — Tuesday’s walk holds none though four other days of its plan are hosted');
  // The rows' own instants show the clock change: 18:00 is 21:30Z on Saturday and 20:30Z on Sunday.
  assert.deepEqual([rowOf(s, KEY.sat).time, rowOf(s, KEY.sat).address.instant, sun.time, sun.address.instant], ['18:00', '2027-03-13T21:30:00.000Z', '18:00', '2027-03-14T20:30:00.000Z']);
  // RSVP BY on the row's own clock, both sides of the change: 23:00Z on Friday is 19:30 (UTC−3:30); 20:30Z on Sunday is 18:00 (UTC−2:30).
  assert.deepEqual(rowOf(s, KEY.sat).host, { id: 'e-sat', mode: 'apply', spots: 4, going: 1, applied: 3, rsvpBy: '2027-03-12T23:00:00.000Z', rsvpByAt: { date: FRI, time: '19:30' }, invite: null, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, going and applied — the five alone until then
  assert.deepEqual(rowOf(s, KEY.picnic).host, { id: 'e-picnic', mode: 'apply', spots: null, going: 0, applied: 2, rsvpBy: '2027-03-14T20:30:00.000Z', rsvpByAt: { date: SUN, time: '18:00' }, invite: KITES, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, going and applied — the five alone until then
  assert.deepEqual(rowOf(s, KEY.mon).host, { id: 'e-mon', mode: 'idea', spots: null, going: 0, applied: 0, rsvpBy: null, rsvpByAt: null, invite: MAYBE, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, going and applied — the five alone until then
  // A recorded row reads its record's zone: 20:00Z on Friday is Saturday 01:45 at UTC+5:45 (on the walk's clock it would be Friday 16:30).
  assert.deepEqual(rowOf(s, KEY.gone).host, { id: 'e-gone', mode: 'apply', spots: 3, going: 3, applied: 1, rsvpBy: '2027-03-12T20:00:00.000Z', rsvpByAt: { date: SAT, time: '01:45' }, invite: null, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, going and applied — the five alone until then

  // With no events every host is null, and nothing else of the sheet is another thing.
  const none = ledgerOf(input({ hosts: [] }));
  assert.ok(none.sheet.length === 10 && none.sheet.every((r) => r.host === null));
  const without = (l: Ledger) => ({ ...l, sheet: l.sheet.map((r) => ({ ...r, host: null })), rows: l.rows.map((r) => ({ ...r, host: null })) });
  assert.deepEqual(without(s), without(none), 'an event changes its row’s host and nothing else');

  // Two events at one address: the database's error, thrown by name — never read as the first.
  assert.equal(thrown(() => ledgerOf(input({ hosts: [...HOSTS, { ...E_SUN, id: 'e-twin', mode: 'idea', spots: null, rsvp_by: null }] }))), `ledger: two hosted events stand at routine_line:walk-line:${WALK_AT[SUN]} — the table's unique indexes hold one`);
  // An event at an address no row of the sheet holds: not drawn, not counted, nothing thrown — a minute off any occurrence of the walk's
  // line; a plan the sheet does not hold, at a row's instant; and a row's id and instant under the other kind.
  const strays: HostedEventCounted[] = [ // HOST-05a (2026-12-19): events as the answer hands ledgerOf one, each with its guests counted (none) — HostedEventRow[] until then
    { id: 'e-off', kind: 'routine_line', target_id: 'walk-line', occurrence_at: '2027-03-14T20:31:00.000Z', mode: 'open', spots: null, rsvp_by: null, invite: 'nobody sees this (made up)', going: 0, applied: 0 },
    { id: 'e-nowhere', kind: 'routine', target_id: 'nowhere', occurrence_at: WALK_AT[TUE], mode: 'rsvp', spots: 2, rsvp_by: null, invite: null, going: 0, applied: 0 },
    { id: 'e-other-kind', kind: 'routine', target_id: 'walk-line', occurrence_at: WALK_AT[TUE], mode: 'apply', spots: null, rsvp_by: null, invite: null, going: 0, applied: 0 },
  ];
  assert.deepEqual(ledgerOf(input({ hosts: [...HOSTS, ...strays] })), s, 'the same sheet, to the last field');
});

// ── T3 · THE CELLS ───────────────────────────────────────────────────────────────────────────────────────────────

test('T3 THE CELLS (RUN): the four cells’ words, INVITE’s text, their sort keys and their CSV fields — with an event and without; the checklist’s values, a filter and a sort through the shared idiom; RSVP BY sorts by its instant, not by its words', () => {
  const s = sheet();
  const words = (key: string): string[] => HOST_COLUMNS.map((c) => cellWordsOf(rowOf(s, key), c));
  assert.deepEqual(words(KEY.fri), ['Open', BLANK, BLANK, LANTERN]);
  assert.deepEqual(words(KEY.sat), ['Apply', '4', '2027-03-12 19:30', BLANK]);
  assert.deepEqual(words(KEY.sun), ['RSVP', '12', '2027-03-13 18:00', BLANK]);
  assert.deepEqual(words(KEY.mon), ['Idea', BLANK, BLANK, MAYBE]);
  assert.deepEqual(words(KEY.picnic), ['Apply', BLANK, '2027-03-14 18:00', KITES]);
  assert.deepEqual(words(KEY.gone), ['Apply', '3', '2027-03-13 01:45', BLANK]);
  for (const key of [KEY.tue, KEY.print, KEY.desk, KEY.shed]) assert.deepEqual(words(key), [BLANK, BLANK, BLANK, BLANK], `${key} hosts nothing`);
  assert.equal(BLANK, '—');
  assert.deepEqual(HOST_MODES.map((m) => HOST_WORDS[m]), ['Idea', 'Open', 'RSVP', 'Apply'], 'HOST prints the mode’s own word');
  assert.deepEqual([rsvpByWords(null), rsvpByWords(rowOf(s, KEY.fri).host), rsvpByWords(rowOf(s, KEY.sun).host)], [null, null, '2027-03-13 18:00']);

  // INVITE's text — what its contains-text reads; null is a blank cell.
  assert.deepEqual([KEY.fri, KEY.sun, KEY.tue].map((key) => cellTextOf(rowOf(s, key), 'invite')), [LANTERN, null, null]);

  // The sort keys: HOST by its place in HOST_MODES, SPOTS by the number, RSVP BY by its ISO instant, INVITE by its text; a blank is null.
  const keys = (key: string) => HOST_COLUMNS.map((c) => sortKeyOf(rowOf(s, key), c));
  assert.deepEqual(keys(KEY.mon), [{ kind: 'number', n: 0 }, null, null, { kind: 'text', t: MAYBE }]);
  assert.deepEqual(keys(KEY.fri), [{ kind: 'number', n: 1 }, null, null, { kind: 'text', t: LANTERN }]);
  assert.deepEqual(keys(KEY.sun), [{ kind: 'number', n: 2 }, { kind: 'number', n: 12 }, { kind: 'text', t: '2027-03-13T21:30:17.000Z' }, null]);
  assert.deepEqual(keys(KEY.picnic), [{ kind: 'number', n: 3 }, null, { kind: 'text', t: '2027-03-14T20:30:00.000Z' }, { kind: 'text', t: KITES }]);
  assert.deepEqual(keys(KEY.tue), [null, null, null, null]);
  // Through the idiom: blanks last both ways; ties keep the sheet's order.
  const sorted = (column: HostColumn, direction: 'asc' | 'desc'): string[] => sortRows(s.sheet, { column, direction }).filter((r) => r.host !== null).map((r) => r.key);
  const hosted = s.sheet.filter((r) => r.host !== null).length;
  assert.equal(hosted, 6);
  for (const column of HOST_COLUMNS) for (const direction of ['asc', 'desc'] as const) {
    const rows = sortRows(s.sheet, { column, direction });
    const firstBlank = rows.findIndex((r) => sortKeyOf(r, column) === null);
    assert.ok(rows.slice(firstBlank).every((r) => sortKeyOf(r, column) === null), `${column} ${direction}: every blank after every value`);
  }
  const applies = [KEY.sat, KEY.picnic, KEY.gone].sort((a, b) => s.sheet.findIndex((r) => r.key === a) - s.sheet.findIndex((r) => r.key === b));
  assert.deepEqual(sorted('host', 'asc'), [KEY.mon, KEY.fri, KEY.sun, ...applies], 'Idea, Open, RSVP, then the three Apply rows as the sheet holds them');
  assert.deepEqual(sortRows(s.sheet, { column: 'spots', direction: 'asc' }).slice(0, 3).map((r) => r.key), [KEY.gone, KEY.sat, KEY.sun], '3, 4, 12');
  // RSVP BY: by the instant — 20:00Z, 23:00Z (both Friday), then Saturday's, then Sunday's. By its words the first two would swap:
  // "2027-03-12 19:30" on the walk's clock reads before "2027-03-13 01:45" on the far one.
  assert.deepEqual(sortRows(s.sheet, { column: 'rsvpBy', direction: 'asc' }).slice(0, 4).map((r) => r.key), [KEY.gone, KEY.sat, KEY.sun, KEY.picnic]);
  assert.deepEqual(sortRows(s.sheet, { column: 'rsvpBy', direction: 'desc' }).slice(0, 4).map((r) => r.key), [KEY.picnic, KEY.sun, KEY.sat, KEY.gone]);
  assert.deepEqual(sortRows(s.sheet, { column: 'invite', direction: 'asc' }).slice(0, 3).map((r) => r.key), [KEY.mon, KEY.fri, KEY.picnic], 'A maybe…, Bring a lantern…, Kites…');

  // The checklist's values, in the column's own order, a blank last — and a filter by each kind.
  assert.deepEqual(columnValues(s.sheet, 'host'), [{ key: 'Idea', count: 1 }, { key: 'Open', count: 1 }, { key: 'RSVP', count: 1 }, { key: 'Apply', count: 3 }, { key: BLANK, count: 4 }]);
  assert.deepEqual(columnValues(s.sheet, 'spots'), [{ key: '3', count: 1 }, { key: '4', count: 1 }, { key: '12', count: 1 }, { key: BLANK, count: 7 }]);
  assert.deepEqual(columnValues(s.sheet, 'rsvpBy'), [{ key: '2027-03-13 01:45', count: 1 }, { key: '2027-03-12 19:30', count: 1 }, { key: '2027-03-13 18:00', count: 1 }, { key: '2027-03-14 18:00', count: 1 }, { key: BLANK, count: 6 }]);
  assert.deepEqual(applyColumnFilters(s.sheet, { ...NO_COLUMN_FILTERS, host: { dropped: [BLANK, 'Apply'] } }).map((r) => r.key).sort(), [KEY.fri, KEY.mon, KEY.sun].sort(), 'HOST: the unticked values dropped');
  assert.deepEqual(applyColumnFilters(s.sheet, { ...NO_COLUMN_FILTERS, invite: { contains: 'LANTERN' } }).map((r) => r.key), [KEY.fri], 'INVITE: a contains-text');

  // The CSV: HOST the word, SPOTS the number, RSVP BY the cell's own words, INVITE the line — '' for none; the four are fields 21 to 24.
  const csv = (key: string): string[] => HOST_COLUMNS.map((c) => LEDGER_CSV[c](rowOf(s, key)));
  assert.deepEqual(csv(KEY.fri), ['Open', '', '', LANTERN]);
  assert.deepEqual(csv(KEY.sun), ['RSVP', '12', '2027-03-13 18:00', '']);
  assert.deepEqual(csv(KEY.picnic), ['Apply', '', '2027-03-14 18:00', KITES]);
  assert.deepEqual(csv(KEY.tue), ['', '', '', '']);
  const file = ledgerCsv([rowOf(s, KEY.fri), rowOf(s, KEY.sun), rowOf(s, KEY.tue)]);
  assert.ok(file.endsWith('\r\n'));
  const lines = file.slice(0, -2).split('\r\n');
  assert.equal(lines.length, 4, 'the head and three rows');
  assert.deepEqual(csvFields(lines[0]), [...LEDGER_HEAD_WORDS]);
  const at = LEDGER_COLUMNS.indexOf('host');
  assert.equal(at, 19); // SHEETGROUPS-01 (2026-12-21): HOST is the twentieth column — Participation's first, WHY moved to Experience; 20 until then
  assert.deepEqual(lines.slice(1).map((l) => [csvFields(l).length, csvFields(l).slice(at, at + 4)]), [[38, ['Open', '', '', LANTERN]], [38, ['RSVP', '12', '2027-03-13 18:00', '']], [38, ['', '', '', '']]]);
  assert.ok(lines[1].includes(',Open,,,"Bring a lantern, and a ""made-up"" song",'), 'a comma and a quote in an invite are quoted, the quote doubled');
});

// ── T4 · THE PICK ────────────────────────────────────────────────────────────────────────────────────────────────

test('T4 THE PICK (RUN): hostPickText and hostPickOf there and back, the same pick always the same text; a text that is no pick is null; hostPickSet for each mode; hostPickOfRow; hostClears', () => {
  assert.deepEqual(NO_HOST_PICK, { mode: '', spots: '', rsvpBy: '', invite: '' });
  assert.equal(text(NO_HOST_PICK), '{"mode":"","spots":"","rsvpBy":"","invite":""}');
  const full: HostPick = { mode: 'rsvp', spots: '8', rsvpBy: '2027-03-14T09:15', invite: 'Tea, "cake" \\ and a kite\t(made up) \u{1F3AF}' };
  assert.equal(text(full), '{"mode":"rsvp","spots":"8","rsvpBy":"2027-03-14T09:15","invite":"Tea, \\"cake\\" \\\\ and a kite\\t(made up) \u{1F3AF}"}');
  // The same pick is the same text whatever order its fields were written in.
  assert.equal(text({ invite: full.invite, rsvpBy: full.rsvpBy, spots: full.spots, mode: full.mode }), text(full));
  for (const pick of [NO_HOST_PICK, full, { mode: 'idea', spots: '', rsvpBy: '', invite: MAYBE }, { mode: 'open', spots: '', rsvpBy: '', invite: '' }, { mode: 'apply', spots: 'x', rsvpBy: 'not a day', invite: '   ' }] as const) {
    assert.deepEqual(hostPickOf(text(pick)), pick, 'there and back — the pick is not judged here');
  }
  // No pick: not JSON; JSON that is no object of the four strings; a mode outside the five; and the four in any text the box does not write.
  for (const none of [
    '', 'x', '{', '[]', 'null', '"a"', '7', '{}', '{"mode":"rsvp"}',
    '{"mode":"party","spots":"","rsvpBy":"","invite":""}', '{"mode":"","spots":3,"rsvpBy":"","invite":""}', '{"mode":"","spots":"","rsvpBy":null,"invite":""}',
    '{"mode":"","spots":"","rsvpBy":"","invite":"","more":""}', '{"spots":"","mode":"","rsvpBy":"","invite":""}', '{"mode":"","spots":"","rsvpBy":"","invite":"" }', ' {"mode":"","spots":"","rsvpBy":"","invite":""}',
  ]) assert.equal(hostPickOf(none), null, `${JSON.stringify(none)} is no pick`);

  // The mode picked: none empties the pick; Idea and Open empty SPOTS and RSVP BY and keep the invite; RSVP and Apply keep all three.
  assert.deepEqual(hostPickSet(full, ''), NO_HOST_PICK);
  assert.deepEqual(hostPickSet(full, 'idea'), { mode: 'idea', spots: '', rsvpBy: '', invite: full.invite });
  assert.deepEqual(hostPickSet(full, 'open'), { mode: 'open', spots: '', rsvpBy: '', invite: full.invite });
  assert.deepEqual(hostPickSet(full, 'rsvp'), full);
  assert.deepEqual(hostPickSet(full, 'apply'), { ...full, mode: 'apply' });
  assert.deepEqual(hostPickSet(NO_HOST_PICK, 'rsvp'), { mode: 'rsvp', spots: '', rsvpBy: '', invite: '' });
  assert.deepEqual(hostPickSet(NO_HOST_PICK, ''), NO_HOST_PICK, 'none on nothing is the very pick the box opened with');

  // A row's event as a pick — RSVP BY on the row's own clock, as `${date}T${time}`; nothing with none.
  const s = sheet();
  assert.deepEqual(hostPickOfRow(rowOf(s, KEY.fri)), { mode: 'open', spots: '', rsvpBy: '', invite: LANTERN });
  assert.deepEqual(hostPickOfRow(rowOf(s, KEY.sun)), { mode: 'rsvp', spots: '12', rsvpBy: '2027-03-13T18:00', invite: '' });
  assert.deepEqual(hostPickOfRow(rowOf(s, KEY.picnic)), { mode: 'apply', spots: '', rsvpBy: '2027-03-14T18:00', invite: KITES });
  assert.deepEqual(hostPickOfRow(rowOf(s, KEY.gone)), { mode: 'apply', spots: '3', rsvpBy: '2027-03-13T01:45', invite: '' });
  assert.deepEqual(hostPickOfRow(rowOf(s, KEY.tue)), NO_HOST_PICK);
  assert.deepEqual(hostPickOfRow({ host: null }), NO_HOST_PICK);

  // A clear: the pick's mode is none AND the row holds an event.
  assert.equal(hostClears(rowOf(s, KEY.sun), text(NO_HOST_PICK)), true);
  assert.equal(hostClears(rowOf(s, KEY.sun), text(hostPickSet(hostPickOfRow(rowOf(s, KEY.sun)), ''))), true, 'the mode picked as none in the box');
  assert.equal(hostClears(rowOf(s, KEY.tue), text(NO_HOST_PICK)), false, 'none on a row that hosts nothing clears nothing');
  assert.equal(hostClears(rowOf(s, KEY.sun), text(hostPickOfRow(rowOf(s, KEY.sun)))), false, 'a mode is no clear');
  assert.equal(hostClears(rowOf(s, KEY.sun), text({ mode: 'idea', spots: '', rsvpBy: '', invite: '' })), false);
  assert.equal(hostClears(rowOf(s, KEY.sun), 'no pick at all'), false);
});

// ── T5 · THE WRITE'S RULE ────────────────────────────────────────────────────────────────────────────────────────

test('T5 THE WRITE’S RULE (hostCellWrite RUN): each mode’s body at the row’s own address; SPOTS not a number refused in the rule’s words; RSVP BY retyped is worked out in the row’s zone, either side of its clock change; RSVP BY not retyped sends the held instant byte for byte, seconds and all, and a held cutoff that has passed is kept; a bad form refused; RSVP with neither refused; a stop that has started refused in the rule’s words; a blank invite left out; a clear and a non-pick thrown by name', () => {
  const address = { kind: 'routine_line', id: 'walk-line', instant: WALK_AT[TUE] } as const;
  const ok = (body: Record<string, unknown>) => ({ ok: true, body });
  const no = (words: string) => ({ ok: false, words });
  // EACH MODE, on Tuesday's walk — a day of a repeating plan that hosts nothing yet.
  assert.deepEqual(write(KEY.tue, { mode: 'idea', spots: '', rsvpBy: '', invite: MAYBE }), ok({ ...address, mode: 'idea', invite: MAYBE }));
  assert.deepEqual(write(KEY.tue, { mode: 'open', spots: '', rsvpBy: '', invite: '' }), ok({ ...address, mode: 'open' }));
  // RSVP: 09:15 on Sunday is 11:45Z (UTC−2:30) — the row's zone, after its clock change. The invite goes as typed.
  const rsvp = write(KEY.tue, { mode: 'rsvp', spots: '8', rsvpBy: '2027-03-14T09:15', invite: '  two  spaces  ' });
  assert.deepEqual(rsvp, ok({ ...address, mode: 'rsvp', spots: 8, rsvp_by: '2027-03-14T11:45:00.000Z', invite: '  two  spaces  ' }));
  assert.deepEqual(rsvp.ok ? Object.keys(rsvp.body) : null, ['kind', 'id', 'instant', 'mode', 'spots', 'rsvp_by', 'invite'], 'the body’s keys, in the route’s order');
  // …and 09:15 on Saturday is 12:45Z (UTC−3:30): before the change. In UTC they would read 09:15Z both days.
  assert.deepEqual(write(KEY.tue, { mode: 'rsvp', spots: '', rsvpBy: '2027-03-13T09:15', invite: '' }), ok({ ...address, mode: 'rsvp', rsvp_by: '2027-03-13T12:45:00.000Z' }), 'RSVP with a time alone');
  assert.deepEqual(write(KEY.tue, { mode: 'rsvp', spots: '500', rsvpBy: '', invite: '' }), ok({ ...address, mode: 'rsvp', spots: 500 }), 'RSVP with spots alone');
  assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '', rsvpBy: '', invite: '' }), ok({ ...address, mode: 'apply' }), 'Apply takes neither');
  assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '007', rsvpBy: '2027-03-16T18:00', invite: KITES }), ok({ ...address, mode: 'apply', spots: 7, rsvp_by: WALK_AT[TUE], invite: KITES }), 'Apply takes both — a cutoff AT the start is kept');
  // A one-off's body is its own address.
  assert.deepEqual(write(KEY.picnic, { mode: 'open', spots: '', rsvpBy: '', invite: '' }), ok({ kind: 'routine_line', id: 'picnic-line', instant: PICNIC_AT, mode: 'open' }));

  // A BLANK INVITE IS LEFT OUT — the body holds no such key.
  const blank = write(KEY.tue, { mode: 'open', spots: '', rsvpBy: '', invite: '   ' });
  assert.deepEqual(blank.ok ? Object.keys(blank.body) : null, ['kind', 'id', 'instant', 'mode']);

  // SPOTS: digits alone are the number; anything else is refused in the rule's own words, as typed.
  assert.equal(spotsWords('12a'), 'spots "12a" is not a whole number from 1 to 500');
  for (const typed of ['12a', ' 7', '1.5', '-3', '１２', 'seven']) assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: typed, rsvpBy: '', invite: '' }), no(spotsWords(typed)), `Capacity ${JSON.stringify(typed)}`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '0', rsvpBy: '', invite: '' }), no('spots 0 is not a whole number from 1 to 500'), 'the one rule refuses a number out of its range');
  assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '501', rsvpBy: '', invite: '' }), no(spotsWords(501)));

  // RSVP BY: any other text than a day and a time is refused — before any instant is worked out.
  assert.equal(RSVP_BY_FORM_WORDS, 'RSVP Deadline is a day and a time'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  for (const typed of ['2027-03-14 09:15', '2027-03-14T9:15', '2027-02-30T09:15', '2027-03-14T24:00', '2027-03-14T09:15:00', '2027-03-14T09:15Z', 'tomorrow']) {
    assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '', rsvpBy: typed, invite: '' }), no(RSVP_BY_FORM_WORDS), `RSVP Deadline ${JSON.stringify(typed)}`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  }

  // THE ONE RULE reads the body before anything is sent — its message is the words.
  assert.deepEqual(write(KEY.tue, { mode: 'rsvp', spots: '', rsvpBy: '', invite: 'come along (made up)' }), no(RSVP_NEEDS_WORDS));
  assert.equal(RSVP_NEEDS_WORDS, 'RSVP needs spots, an rsvp_by, or both');
  assert.deepEqual(write(KEY.tue, { mode: 'idea', spots: '4', rsvpBy: '', invite: '' }), no('Idea takes no spots'));
  assert.deepEqual([noSpotsWords('idea'), noCutoffWords('open')], ['Idea takes no spots', 'Open takes no rsvp_by']);
  assert.deepEqual(write(KEY.tue, { mode: 'open', spots: '', rsvpBy: '2027-03-14T09:15', invite: '' }), no('Open takes no rsvp_by'));
  // A cutoff retyped to a time that has passed (Saturday 08:00 is 11:30Z, before NOW), and one after the stop's start (18:01 on its day).
  assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '', rsvpBy: '2027-03-13T08:00', invite: '' }), no(cutoffPassedWords(new Date('2027-03-13T11:30:00.000Z'))));
  assert.equal(cutoffPassedWords(new Date('2027-03-13T11:30:00.000Z')), 'rsvp_by 2027-03-13T11:30:00.000Z is not after now');
  assert.deepEqual(write(KEY.tue, { mode: 'apply', spots: '', rsvpBy: '2027-03-16T18:01', invite: '' }), no(cutoffAfterStartWords(new Date('2027-03-16T20:31:00.000Z'), new Date(WALK_AT[TUE]))));
  assert.deepEqual(write(KEY.tue, { mode: 'open', spots: '', rsvpBy: '', invite: 'x'.repeat(501) }), no(inviteLongWords(501)));

  // A STOP THAT HAS STARTED: Friday's walk, recorded — refused in the rule's words, whatever is picked.
  assert.equal(startedWords(new Date(WALK_AT[FRI])), 'instant 2027-03-12T21:30:00.000Z is not after now — an event that has started is not opened');
  assert.deepEqual(write(KEY.fri, { mode: 'open', spots: '', rsvpBy: '', invite: 'new words (made up)' }), no(startedWords(new Date(WALK_AT[FRI]))));
  assert.deepEqual(write(KEY.fri, hostPickOfRow(rowOf(sheet(), KEY.fri))), no(startedWords(new Date(WALK_AT[FRI]))), 'the event as it stands, saved again, is refused too');

  // RSVP BY NOT RETYPED: the held instant, as it stands. Sunday's cutoff is Saturday 18:00:17 — the box shows 18:00, and the same text
  // sends 21:30:17.000Z back byte for byte; worked out again it would be 21:30:00.000Z.
  const sun = hostPickOfRow(rowOf(sheet(), KEY.sun));
  assert.equal(sun.rsvpBy, '2027-03-13T18:00');
  const kept = { kind: 'routine_line', id: 'walk-line', instant: WALK_AT[SUN], mode: 'rsvp', spots: 12, rsvp_by: '2027-03-13T21:30:17.000Z' };
  assert.deepEqual(write(KEY.sun, { ...sun, invite: 'now with words (made up)' }), ok({ ...kept, invite: 'now with words (made up)' }));
  assert.deepEqual(write(KEY.sun, { ...sun, spots: '20' }), ok({ ...kept, spots: 20 }));
  // A HELD CUTOFF THAT HAS PASSED IS KEPT: at LATER Saturday 18:00:17 is behind the clock and Sunday's walk is ahead.
  assert.ok(new Date('2027-03-13T21:30:17.000Z') < LATER && LATER < new Date(WALK_AT[SUN]));
  assert.deepEqual(write(KEY.sun, { ...sun, invite: 'still on (made up)' }, LATER), ok({ ...kept, invite: 'still on (made up)' }));
  // …and Saturday's, whose cutoff (Friday 19:30) has passed at NOW already.
  const sat = hostPickOfRow(rowOf(sheet(), KEY.sat));
  assert.deepEqual(write(KEY.sat, { ...sat, spots: '6' }), ok({ kind: 'routine_line', id: 'walk-line', instant: WALK_AT[SAT], mode: 'apply', spots: 6, rsvp_by: '2027-03-12T23:00:00.000Z' }));
  // RETYPED, it is worked out — another minute is another instant, and a passed one is refused as any passed cutoff is.
  assert.deepEqual(write(KEY.sun, { ...sun, rsvpBy: '2027-03-13T18:01' }), ok({ ...kept, rsvp_by: '2027-03-13T21:31:00.000Z' }));
  assert.deepEqual(write(KEY.sun, { ...sun, rsvpBy: '2027-03-13T17:00' }, LATER), no(cutoffPassedWords(new Date('2027-03-13T20:30:00.000Z'))));
  assert.deepEqual(write(KEY.sat, { ...sat, rsvpBy: '2027-03-12T19:31' }), no(cutoffPassedWords(new Date('2027-03-12T23:01:00.000Z'))));
  // A held cutoff after the change, kept the same way; and a mode that takes none drops it (hostPickSet emptied it).
  assert.deepEqual(write(KEY.picnic, { ...hostPickOfRow(rowOf(sheet(), KEY.picnic)), spots: '9' }), ok({ kind: 'routine_line', id: 'picnic-line', instant: PICNIC_AT, mode: 'apply', spots: 9, rsvp_by: '2027-03-14T20:30:00.000Z', invite: KITES }));
  assert.deepEqual(write(KEY.sun, hostPickSet(sun, 'idea')), ok({ kind: 'routine_line', id: 'walk-line', instant: WALK_AT[SUN], mode: 'idea' }));

  // THE CALLER'S ERRORS, thrown by name: a clear (asked first, by the frame) and a text that is no pick.
  assert.equal(thrown(() => write(KEY.sun, NO_HOST_PICK)), `ledger: Access Type is none on ${KEY.sun} — a clear, asked first by the frame; no such cell saves`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const s = sheet();
  assert.equal(thrown(() => hostCellWrite(rowOf(s, KEY.sun), planOf(s, KEY.sun), 'no pick at all', NOW)), `ledger: the hosted event's box on ${KEY.sun} holds "no pick at all" — no text it writes`);
});

// ── T6 · WHAT OPENS ──────────────────────────────────────────────────────────────────────────────────────────────

test('T6 WHAT OPENS (RUN): cellOpens for the four — no plan, a charge, a Business row and a Trading row refused by name; a Personal one-off and a day of a repeating plan open, recorded or not, whatever the clock; nextOpeningColumn from each of the four is the column after INVITE; dayCellAsk asks nothing; cellReachWords says this row; boxTextOf is the row’s event as the box’s one text', () => {
  const s = sheet();
  const opens = (l: Ledger, key: string): (string | null)[] => HOST_COLUMNS.map((c) => cellOpens(c, rowOf(l, key), l.recording[key], l.editing[key]).refusal);
  // No plan: the entry's own sentence, before the four are asked anything.
  assert.equal(s.editing[KEY.gone].plan, false);
  assert.deepEqual(opens(s, KEY.gone), [NO_PLAN_LINE_WORDS, NO_PLAN_LINE_WORDS, NO_PLAN_LINE_WORDS, NO_PLAN_LINE_WORDS]);
  // A charge — a planned row that is all day.
  assert.equal(HOST_CHARGE_WORDS, 'a charge hosts no event — give it a Start Time first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const shed = rowOf(s, KEY.shed);
  assert.deepEqual([shed.id, shed.id === null && shed.allDay, shed.book], [null, true, 'Personal'], 'the charge is Personal — its being a charge is what refuses it');
  assert.deepEqual(opens(s, KEY.shed), [HOST_CHARGE_WORDS, HOST_CHARGE_WORDS, HOST_CHARGE_WORDS, HOST_CHARGE_WORDS]);
  // A row whose book is not Personal.
  const personal = hostPersonalWords(BOOK_WORDS.personal);
  assert.equal(personal, 'only a Personal row is hosted');
  assert.deepEqual([rowOf(s, KEY.print).book, rowOf(s, KEY.desk).book], ['Business', 'Trading']);
  assert.deepEqual(opens(s, KEY.print), [personal, personal, personal, personal]);
  assert.deepEqual(opens(s, KEY.desk), [personal, personal, personal, personal]);
  // A Personal stop: a one-off, a day of a repeating plan, and a recorded day of it — each opens.
  assert.deepEqual([planOf(s, KEY.picnic).once, planOf(s, KEY.tue).once, planOf(s, KEY.fri).once], [true, false, false]);
  assert.deepEqual([rowOf(s, KEY.picnic).book, rowOf(s, KEY.tue).book, rowOf(s, KEY.fri).id], ['Personal', 'Personal', 'r-walk']);
  for (const key of [KEY.picnic, KEY.tue, KEY.mon, KEY.sun, KEY.sat, KEY.fri]) assert.deepEqual(opens(s, key), [null, null, null, null], `${key} opens`);
  // cellOpens reads no clock: with every stop of the sheet started, the same answers — a started stop is refused when it is saved (T5).
  const after = ledgerOf(input({ now: new Date('2027-04-01T00:00:00.000Z') }));
  for (const key of Object.values(KEY)) assert.deepEqual(opens(after, key), opens(s, key), `${key}, whatever the clock`);
  const body = flat(functionBody(code(RULES), 'cellOpens') ?? assert.fail('no cellOpens'));
  inOrder(body, [
    'if (!editing.plan) return { refusal: editing.words };',
    'if (isHostColumn(column)) return { refusal: row.id === null && row.allDay ? HOST_CHARGE_WORDS : row.book !== BOOK_WORDS.personal ? hostPersonalWords(BOOK_WORDS.personal) : null };',
    "if (column === 'date')",
  ], 'the four after the no-plan line, before every other plan cell');
  assert.doesNotMatch(body, /\bnow\b|new Date|Date\.now/, 'no clock in cellOpens');

  // Tab: the four are ONE box, left as one — from any of them, the typed column after INVITE.
  assert.deepEqual(HOST_COLUMNS.map((c) => nextOpeningColumn(c)), ['went', 'went', 'went', 'went']);
  assert.equal(TYPED_COLUMNS[TYPED_COLUMNS.indexOf('invite') + 1], 'went');
  assert.equal(nextOpeningColumn('bookedViaTag'), 'host', 'and Tab from BOOKED VIA’s tag walks into the box'); // SHEETGROUPS-01 (Alex, 2026-12-21, ruling 3A): Tab walks the groups' order — from Commercial's last into the four; nextOpeningColumn('why'), 'and Tab from WHY walks into the box', until then
  // The day's question is asked of none of the four, and each reaches this row.
  for (const key of [KEY.tue, KEY.sun, KEY.picnic]) for (const c of HOST_COLUMNS) {
    assert.equal(dayCellAsk(rowOf(s, key), s.editing[key], c, text({ mode: 'open', spots: '', rsvpBy: '', invite: 'x' })), null, `${c} of ${key} asks nothing`);
    assert.equal(cellReachWords(c, s.editing[key], rowOf(s, key).day), 'this row');
  }
  assert.equal(CELL_REACH_WORDS, 'this row');
  assert.deepEqual(HOST_COLUMNS.map((c) => cellReachWords(c, s.editing[KEY.gone], rowOf(s, KEY.gone).day)), ['this row', 'this row', 'this row', 'this row']);
  // The box's text: the row's event as ONE text — the same from any of the four.
  assert.deepEqual(HOST_COLUMNS.map((c) => boxTextOf(rowOf(s, KEY.sun), c, s.editing[KEY.sun])), Array(4).fill('{"mode":"rsvp","spots":"12","rsvpBy":"2027-03-13T18:00","invite":""}'));
  assert.deepEqual(HOST_COLUMNS.map((c) => boxTextOf(rowOf(s, KEY.tue), c, s.editing[KEY.tue])), Array(4).fill('{"mode":"","spots":"","rsvpBy":"","invite":""}'));
  for (const key of Object.values(KEY)) assert.equal(boxTextOf(rowOf(s, key), 'invite', s.editing[key]), text(hostPickOfRow(rowOf(s, key))));
});

// ── T7 · THE READ ────────────────────────────────────────────────────────────────────────────────────────────────

type Call = { readonly table: string; readonly method: string; readonly where: unknown; readonly select: unknown };
/** A hand-made database: each model's rows as given, every read recorded with its where and its select. */
function fakeDb(rows: Readonly<Record<string, readonly unknown[]>>, calls: Call[]) {
  const db: Record<string, { findMany: (args: { where?: unknown; select?: unknown }) => Promise<unknown[]>; findFirst: (args: { where?: unknown; select?: unknown }) => Promise<unknown> }> = {};
  for (const table of Object.keys(rows)) {
    db[table] = {
      findMany: async (args) => { calls.push({ table, method: 'findMany', where: args.where, select: args.select }); return [...rows[table]]; },
      findFirst: async (args) => { calls.push({ table, method: 'findFirst', where: args.where, select: args.select }); return rows[table].length === 0 ? null : rows[table][0]; },
    };
  }
  return db as unknown as Parameters<typeof taskLedgerAnswerOf>[0];
}
const HOST_ID = 'made-up-host-03';
/** A record of a stepless plan, and the event at its address — as the database holds each. */
const DB_AT = new Date('2027-03-14T20:30:00.000Z');
const DB_RECORD = {
  id: 'rec-kite', routine_id: 'r-kite', step_id: null, occurrence_at: DB_AT, outcome: 'done', done_at: DB_AT, actual_cents: 700, rating: null, note: null, notes: null, what: null, actual_minutes: null,
  routine: { name: 'Kite Morning (made up)', timezone: ZONE, role: 'place', start_time: new Date('1970-01-01T18:00:00.000Z'), end_time: new Date('1970-01-01T19:00:00.000Z') },
  step: null,
} as const;
const DB_EVENT: HostedEventDbRow & { readonly guests: readonly { readonly status: string }[] } = { id: 'ev-kite', routine_id: 'r-kite', step_id: null, occurrence_at: DB_AT, mode: 'rsvp', spots: 6, rsvp_by: new Date('2027-03-13T21:30:17.000Z'), invite: KITES, guests: [{ status: 'in' }, { status: 'accepted' }, { status: 'in' }, { status: 'applied' }, { status: 'declined' }, { status: 'out' }] }; // HOST-05a (2026-12-19): and its guests, each its status alone, as the one read selects them — made up: three going (two in, one accepted), one applied, one declined, one out; the event alone until then
const tables = (events: readonly HostedEventDbRow[]): Readonly<Record<string, readonly unknown[]>> => ({
  entities: [], chart_of_accounts: [], chart_of_sub_accounts: [], operations_routines: [{ id: 'r-kite', role: 'place', location_class: null, place: null, steps: [] }], planned_item_vendors: [],
  operations_stop_records: [DB_RECORD], planned_item_links: [], [EVENTS]: events,
});

test('T7 THE READ: by content — one read of the caller’s hosted events, by user_id and the records’ window, its eight columns HostedEventDbRow’s and each guest’s status alone (HOST-05a, 2026-12-19; the eight alone until then), the last inside the Promise.all; each row through hostedEventRowOf, its guests counted by hostedCountsOf; :42–:43 as main holds them and :1–:43 keeping their numbers; RUN over a hand-made database — the ninth read, with the caller’s id and the records’ own window, its event riding its row; an impossible row thrown by name; the ledger route, the home-ledger route and liveStopsRead.ts byte for byte main’s', async () => {
  const a = flat(code(ANSWER));
  const READ = 'db.operations_hosted_events.findMany({ where: { user_id: userId, occurrence_at: recordsWindowOf(from, to) }, select: { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, guests: { select: { status: true } } }, }),'; // HOST-05a (2026-12-19): and each guest's status alone, in the same read — `invite: true }, }),` its end until then
  assert.equal(count(a, READ), 1, 'the one read, by user_id and the records’ window');
  assert.equal(count(a, EVENTS), 2, 'the model is named twice in the code: the Db type, and the one read');
  assert.equal(count(a, 'db.operations_hosted_events.'), 1);
  assert.ok(a.includes("type Db = Pick<PrismaClient, 'entities' | 'chart_of_accounts' | 'chart_of_sub_accounts' | 'operations_routines' | 'planned_item_vendors' | 'operations_stop_records' | 'planned_item_links' | 'operations_hosted_events'>;"));
  // Inside the Promise.all — its ninth and last read, straight after the links'.
  const open = a.indexOf('const [chart, routineGroups, roles, subAccountRows, planVendors, recordRows, firstRow, linkRows, hostRows] = await Promise.all([');
  const close = a.indexOf(']);', open);
  assert.ok(open > 0 && close > open);
  assert.ok(a.slice(open, close + 3).endsWith(`orderBy: { linked_at: 'asc' }, }), ${READ} ]);`), 'the last of the nine, after the links’ read');
  assert.equal(count(a, 'recordsWindowOf(from, to)'), 3, 'the records, the links and the hosted events share the one window');
  // Its eight columns are the ones HostedEventDbRow names, in its order.
  const iface = /export interface HostedEventDbRow \{([^}]*)\}/.exec(code(HOSTED)) ?? assert.fail('no HostedEventDbRow');
  const columns = [...iface[1].matchAll(/readonly (\w+):/g)].map((m) => m[1]);
  assert.deepEqual(columns, ['id', 'routine_id', 'step_id', 'occurrence_at', 'mode', 'spots', 'rsvp_by', 'invite']);
  const select = /db\.operations_hosted_events\.findMany\(\{ where: \{[^}]*\}, select: \{ ([^}]*), guests: \{ select: \{ status: true \} \} \}, \}\)/.exec(a) ?? assert.fail('no select'); // HOST-05a (2026-12-19): the eight columns, then each guest's status alone — `select: \{ ([^}]*) \}, \}\)` until then
  assert.deepEqual(select[1].split(', ').map((pair) => pair.split(': ')), columns.map((c) => [c, 'true']));
  // The rows go to the rule through hostedEventRowOf, as `hosts`, after the links.
  inOrder(a, ['const ledger = ledgerOf({', 'links: linkRows.map(linkInputOf),', 'hosts: hostRows.map((row) => ({ ...hostedEventRowOf(row), ...hostedCountsOf(row.id, row.guests) })),', 'lines: built.lines,'], 'ledgerOf’s input'); // HOST-05a (2026-12-19): each with its guests counted — 'hosts: hostRows.map(hostedEventRowOf),' until then
  assert.equal(count(a, 'hostRows'), 2, 'read, and handed on — nothing else is done with the rows');
  assert.ok(a.includes("import { recordsWindowOf, refusedWords, stopRecordRowOf } from '@/lib/operations/stopRecord'; import { hostedCountsOf, hostedEventRowOf } from '@/lib/operations/hostedEvents';"), 'the import joins a line that stands'); // HOST-05a (2026-12-19): and hostedCountsOf — `import { hostedEventRowOf }` until then
  // The answer's keys stand: the event rides each row.
  assert.ok(a.includes('return { from, to, as_of: now.toISOString(), first_record: firstRecord, rows: ledger.rows, sheet: ledger.sheet, tones: accountPlacesOf(routineInputs), recording: ledger.recording, editing: ledger.editing, said: ledger.said, bookings };'));
  // The lines the registry cites, as main holds them; :1–:43 keep their numbers — four of them re-said in place.
  const lines = linesOf(ANSWER);
  assert.deepEqual(lines.slice(40, 44), [
    'const RECORD_PLAN = {',
    '  routine: { select: { name: true, timezone: true, role: true, start_time: true, end_time: true } },',
    '  step: { select: { activity: true, time_of_day: true, duration_minutes: true, routine_id: true, routine: { select: { name: true, timezone: true, role: true } } } },',
    '} as const;',
  ]);
  assert.equal(sha256(headWithout(ANSWER, 43, [8, 17, 19, 35])), MAIN_ANSWER_HEAD, ':1–:43 are main’s but :8, :17, :19 and :35');
  assert.ok(lines[16].includes("the nine reads (HOST-03 (2026-12-18): the caller's hosted events in the records' window joined them — eight until then;"), 'the header’s count, re-said on :17');
  assert.ok(lines[18].includes('the occurrence links with each posting’s lines, the hosted events in that window), the words,'.replace('’', "'")), ':19');

  // RUN: nine reads in order; the hosted one with the caller's id and the very window the records are read by; its eight columns.
  const calls: Call[] = [];
  const answer = await taskLedgerAnswerOf(fakeDb(tables([DB_EVENT]), calls), HOST_ID, { from: SUN, to: SUN }, NOW);
  assert.deepEqual(calls.map((c) => `${c.table}.${c.method}`), ['entities.findMany', 'chart_of_accounts.findMany', 'operations_routines.findMany', 'chart_of_sub_accounts.findMany', 'planned_item_vendors.findMany', 'operations_stop_records.findMany', 'operations_stop_records.findFirst', 'planned_item_links.findMany', 'operations_hosted_events.findMany']);
  const hosted = calls[8];
  const records = calls[5].where as { readonly occurrence_at: { readonly gte: Date; readonly lt: Date } };
  assert.deepEqual(hosted.where, { user_id: HOST_ID, occurrence_at: records.occurrence_at }, 'by the caller, in the records’ window — and by nothing else');
  assert.deepEqual([records.occurrence_at.gte.toISOString(), records.occurrence_at.lt.toISOString()], ['2027-03-13T10:00:00.000Z', '2027-03-15T12:00:00.000Z'], 'the any-zone window over the span');
  assert.deepEqual(hosted.select, { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, guests: { select: { status: true } } }); // HOST-05a (2026-12-19): and each guest's status alone — the eight alone until then
  // The event rides its row — through hostedEventRowOf (Dates in, ISO text out) and the rule, its RSVP BY on its routine's clock.
  assert.deepEqual(answer.sheet.map((r) => [r.id, r.address, r.host]), [['rec-kite', { kind: 'routine', id: 'r-kite', instant: '2027-03-14T20:30:00.000Z' }, { id: 'ev-kite', mode: 'rsvp', spots: 6, going: 3, applied: 1, rsvpBy: '2027-03-13T21:30:17.000Z', rsvpByAt: { date: SAT, time: '18:00' }, invite: KITES, whatsapp: null }]]); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; the eight until then // HOST-05a (2026-12-19): and the event's id, and its guests counted — three going, one applied; the five alone until then
  assert.deepEqual(JSON.parse(JSON.stringify(answer)), answer, 'wire-shaped as built');
  assert.deepEqual(Object.keys(answer), ['from', 'to', 'as_of', 'first_record', 'rows', 'sheet', 'tones', 'recording', 'editing', 'said', 'bookings'], 'the answer’s keys stand');
  // With no event the row hosts nothing; an impossible row is thrown by name where it is read.
  const bare = await taskLedgerAnswerOf(fakeDb(tables([]), []), HOST_ID, { from: SUN, to: SUN }, NOW);
  assert.deepEqual(bare.sheet.map((r) => r.host), [null]);
  await assert.rejects(taskLedgerAnswerOf(fakeDb(tables([{ ...DB_EVENT, id: 'ev-none', routine_id: null }]), []), HOST_ID, { from: SUN, to: SUN }, NOW), { message: "hostedEvents: row ev-none names no plan — the migration's CHECK holds exactly one" });

  // The three callers of the answer, and the file between the public page and it: main's bytes.
  for (const file of [LIVE_READ]) assert.equal(sha256(whole(file)), MAIN_WHOLE[file], `${file} is byte for byte main’s`); // LOOKUP-EXACT-01 (2026-12-24): [LIVE_READ] alone — the two routes’ whole-file hashes are removed above (PINS-01); [LEDGER_ROUTE, HOME_LEDGER, LIVE_READ] until then
  assert.deepEqual([LEDGER_ROUTE, HOME_LEDGER, LIVE_READ].map((file) => count(code(file), 'taskLedgerAnswerOf(')), [1, 1, 1], 'each calls the one function, once');
});

// ── T8 · THE BOX ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The box drawn — with the frame's autoFocus, or (asked: false) with no such prop at all. */
const boxOf = (pick: HostPick, at: HostColumn, asked = true): string => renderToStaticMarkup(createElement(HostBox, asked ? { value: text(pick), onChange: () => undefined, autoFocus: true, at } : { value: text(pick), onChange: () => undefined, at }));
/** The box's fields as drawn: each tag with its attributes, by its data-ledger-host-field. */
const fieldsOf = (html: string) => [...html.matchAll(/<(select|input) ([^>]*?)\/?>/g)].map((m) => {
  const attr = (name: string): string | null => { const found = new RegExp(` ${name}="([^"]*)"`).exec(` ${m[2]}`); return found === null ? null : found[1]; };
  return { tag: m[1], field: attr('data-ledger-host-field'), label: attr('aria-label'), type: attr('type'), disabled: attr('disabled') !== null, focus: attr('autofocus') !== null, value: attr('value'), placeholder: attr('placeholder'), maxLength: attr('maxLength'), inputMode: attr('inputMode') };
});
const PICKS: readonly HostPick[] = [
  NO_HOST_PICK,
  { mode: 'idea', spots: '', rsvpBy: '', invite: MAYBE },
  { mode: 'open', spots: '', rsvpBy: '', invite: '' },
  { mode: 'rsvp', spots: '12', rsvpBy: '2027-03-13T18:00', invite: '' },
  { mode: 'apply', spots: '', rsvpBy: '2027-03-14T18:00', invite: KITES },
];
/** The box called as the plain function it is — its group's props and its four fields' — with what it is handed recorded. */
type Field = { readonly type: string; readonly props: { readonly onChange: (e: { target: { value: string } }) => void; readonly disabled?: boolean } };
type Group = { readonly type: string; readonly props: { readonly onKeyDown: (e: unknown) => void; readonly onBlur: (e: unknown) => void; readonly children: readonly Field[] } };
const drawn = (pick: HostPick) => {
  const said: string[] = [];
  const props: HostBoxProps = { value: text(pick), at: 'host', onChange: (value) => said.push(`change ${value}`), onKeyDown: (e) => said.push(`key ${e.key}`), onBlur: () => said.push('left') };
  return { group: (HostBox as unknown as (p: HostBoxProps) => Group)(props), said };
};
const key = (name: string, field: HostColumn, shiftKey = false) => ({ key: name, shiftKey, target: { dataset: { ledgerHostField: field } } });

test('T8 THE BOX: HostBox drawn to static markup for no event and for each mode — one group, four fields each labelled by its head word, SPOTS and RSVP BY shut unless the mode is RSVP or Apply, INVITE shut while nothing is hosted, the focus on the clicked column’s field when it is open and on HOST’s when it is not; the Tab rule and the leaving, by content and RUN over hand-made events; every change handed back whole; a value that is no pick thrown by name; ColumnBox’s ’hosting’', () => {
  assert.equal(HOST_BOX_WORDS, 'Access Type · Capacity · RSVP Deadline · Invitation Text'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(count(code(RULES), "export const HOST_BOX_WORDS = HOST_HEADS.join(' · ');"), 1, 'the four heads joined, never retyped');
  // The focus's field, by the mode (down) and the column clicked (across: HOST, SPOTS, RSVP BY, INVITE).
  const FOCUS: readonly (readonly HostColumn[])[] = [
    ['host', 'host', 'host', 'host'],
    ['host', 'host', 'host', 'invite'],
    ['host', 'host', 'host', 'invite'],
    ['host', 'spots', 'rsvpBy', 'invite'],
    ['host', 'spots', 'rsvpBy', 'invite'],
  ];
  PICKS.forEach((pick, p) => {
    const html = boxOf(pick, 'host');
    const limits = pick.mode === 'rsvp' || pick.mode === 'apply';
    // One group, named by the four heads, in FrequencyBox's idiom.
    assert.ok(html.startsWith('<span role="group" aria-label="Access Type · Capacity · RSVP Deadline · Invitation Text" class="inline-flex flex-wrap items-center gap-1" data-ledger-expense-box="host"><select ') && html.endsWith('/></span>'), `${pick.mode}: one group`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    assert.equal(count(html, 'role="group"'), 1);
    const fields = fieldsOf(html);
    assert.deepEqual(fields.map((f) => [f.tag, f.field, f.label]), [['select', 'host', 'Access Type'], ['input', 'spots', 'Capacity'], ['input', 'rsvpBy', 'RSVP Deadline'], ['input', 'invite', 'Invitation Text']], `${pick.mode}: four fields, each labelled by its own head word`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    // HOST: none, then the four modes by their words; the pick's mode selected.
    assert.deepEqual([...html.matchAll(/<option value="([a-z]*)"( selected="")?>([^<]*)<\/option>/g)].map((m) => [m[1], m[3], m[2] !== undefined]), [['', '—', pick.mode === ''], ['idea', 'Idea', pick.mode === 'idea'], ['open', 'Open', pick.mode === 'open'], ['rsvp', 'RSVP', pick.mode === 'rsvp'], ['apply', 'Apply', pick.mode === 'apply']]);
    // SPOTS a numeric text box of at most three characters; RSVP BY a datetime-local; INVITE a text box with no maxLength. SPOTS and INVITE say their head word as placeholder.
    assert.deepEqual(fields.slice(1).map((f) => [f.type, f.inputMode, f.maxLength, f.placeholder, f.value]), [['text', 'numeric', '3', 'Capacity', pick.spots], ['datetime-local', null, null, null, pick.rsvpBy], ['text', null, null, 'Invitation Text', pick.invite]]); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
    // Which are shut.
    assert.deepEqual(fields.map((f) => f.disabled), [false, !limits, !limits, pick.mode === ''], `${pick.mode}: the right ones disabled`);
    // The focus: one field, the clicked column's when it is open, else HOST's.
    HOST_COLUMNS.forEach((at, c) => {
      const focused = fieldsOf(boxOf(pick, at)).filter((f) => f.focus).map((f) => f.field);
      assert.deepEqual(focused, [FOCUS[p][c]], `${pick.mode || 'none'}, ${at} clicked`);
      assert.ok(!fieldsOf(boxOf(pick, at)).some((f) => f.focus && f.disabled), 'the focus is never on a shut field');
    });
    assert.deepEqual(HOST_COLUMNS.map((at) => fieldsOf(boxOf(pick, at, false)).filter((f) => f.focus).length), [0, 0, 0, 0], 'no focus unless the frame asks for it');
    assert.equal(count(renderToStaticMarkup(createElement(HostBox, { value: text(pick), onChange: () => undefined, autoFocus: false, at: 'host' })), 'autofocus'), 0);
  });
  assert.equal(thrown(() => renderToStaticMarkup(createElement(HostBox, { value: 'nope', onChange: () => undefined, at: 'host' }))), 'HostBox: the box holds "nope" — no text it writes');

  // BY CONTENT: which fields are open, the focus, the last open field, the Tab rule, the leaving — and the group alone hands the keys and the leaving on.
  const box = code(HOST_BOX);
  inOrder(box, [
    'const pick = hostPickOf(value);',
    'if (pick === null) throw new Error(`HostBox: the box holds ${JSON.stringify(value)} — no text it writes`);',
    'const set = (next: HostPick) => onChange(hostPickText(next));',
    "set(hostPickSet(pick, raw as '' | HostMode));",
    "const limits = pick.mode === 'rsvp' || pick.mode === 'apply';",
    "const open: Readonly<Record<HostColumn, boolean>> = { host: true, spots: limits, rsvpBy: limits, invite: pick.mode !== '' };",
    "const focused: HostColumn = open[at] ? at : 'host';",
    'const opened = HOST_COLUMNS.filter((column) => open[column]);',
    'const last = opened[opened.length - 1];',
    "if (e.key === 'Tab' && !e.shiftKey && (e.target as HTMLElement).dataset.ledgerHostField !== last) return;",
    'if (onKeyDown !== undefined) onKeyDown(e);',
    'if (onBlur !== undefined && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur();',
    '<span role="group" aria-label={HOST_BOX_WORDS} className="inline-flex flex-wrap items-center gap-1" data-ledger-expense-box="host" onKeyDown={keys} onBlur={leave}>',
    '<select value={pick.mode} onChange={(e) => pickMode(e.target.value)} aria-label={headWordOf(\'host\')}',
    '<option value="">{BLANK}</option>',
    '{HOST_MODES.map((mode) => <option key={mode} value={mode}>{HOST_WORDS[mode]}</option>)}',
    "<input type=\"text\" inputMode=\"numeric\" value={pick.spots} onChange={(e) => set({ ...pick, spots: e.target.value })} maxLength={3} placeholder={headWordOf('spots')} aria-label={headWordOf('spots')} disabled={!open.spots}",
    "<input type=\"datetime-local\" value={pick.rsvpBy} onChange={(e) => set({ ...pick, rsvpBy: e.target.value })} aria-label={headWordOf('rsvpBy')} disabled={!open.rsvpBy}",
    "<input type=\"text\" value={pick.invite} onChange={(e) => set({ ...pick, invite: e.target.value })} placeholder={headWordOf('invite')} aria-label={headWordOf('invite')} disabled={!open.invite}",
  ], 'HostBox');
  assert.deepEqual([count(box, 'onKeyDown='), count(box, 'onBlur='), count(box, 'maxLength=')], [1, 1, 1], 'the keys and the leaving are the group’s alone; SPOTS alone is cut');
  assert.doesNotMatch(box, /\buse[A-Z]\w*\(|\bfetch\(|localStorage|sessionStorage|document\.cookie|setTimeout/, 'it reads nothing, writes nothing and stores nothing');
  assert.deepEqual(box.split('\n').filter((l) => /^import\b/.test(l)), [
    "import type { FocusEvent, KeyboardEvent } from 'react';",
    "import { BLANK } from '@/lib/budget/format';",
    "import { HOST_MODES, HOST_WORDS, type HostMode } from '@/lib/operations/hostedEvents';",
    "import { HOST_BOX_WORDS, HOST_COLUMNS, headWordOf, hostPickOf, hostPickSet, hostPickText, type HostColumn, type HostPick } from '@/lib/operations/ledger';",
  ]);

  // RUN — THE TAB RULE: Tab from a field that is not the group's last open field is the browser's own and is NOT handed to the frame;
  // Tab from the last open field, Enter and Esc are. (Shift+Tab is handed on as every key is — the frame's keys read no Shift+Tab.)
  const rsvp = drawn(PICKS[3]);
  assert.deepEqual([rsvp.group.type, rsvp.group.props.children.map((f) => f.type)], ['span', ['select', 'input', 'input', 'input']]);
  for (const field of ['host', 'spots', 'rsvpBy'] as const) rsvp.group.props.onKeyDown(key('Tab', field));
  assert.deepEqual(rsvp.said, [], 'RSVP: Tab from HOST, SPOTS and RSVP BY stays in the box');
  rsvp.group.props.onKeyDown(key('Tab', 'invite'));
  rsvp.group.props.onKeyDown(key('Enter', 'spots'));
  rsvp.group.props.onKeyDown(key('Escape', 'host'));
  rsvp.group.props.onKeyDown(key('Tab', 'spots', true));
  assert.deepEqual(rsvp.said, ['key Tab', 'key Enter', 'key Escape', 'key Tab'], 'Tab from INVITE — the last open field — Enter, Esc and Shift+Tab are the frame’s');
  // Idea and Open: SPOTS and RSVP BY are shut, so the last open field is still INVITE and Tab from HOST goes to it.
  for (const pick of [PICKS[1], PICKS[2]]) {
    const two = drawn(pick);
    two.group.props.onKeyDown(key('Tab', 'host'));
    assert.deepEqual(two.said, []);
    two.group.props.onKeyDown(key('Tab', 'invite'));
    assert.deepEqual(two.said, ['key Tab']);
  }
  // Nothing hosted: HOST is the one open field — its Tab is the frame's.
  const none = drawn(NO_HOST_PICK);
  none.group.props.onKeyDown(key('Tab', 'host'));
  assert.deepEqual(none.said, ['key Tab']);
  // RUN — THE LEAVING is the whole group's: focus moved between two of its fields is no leaving.
  const leaving = drawn(PICKS[3]);
  leaving.group.props.onBlur({ currentTarget: { contains: () => true }, relatedTarget: {} });
  assert.deepEqual(leaving.said, []);
  leaving.group.props.onBlur({ currentTarget: { contains: () => false }, relatedTarget: null });
  assert.deepEqual(leaving.said, ['left']);
  // RUN — EVERY CHANGE IS HANDED BACK WHOLE, as the pick's one text; HOST's through hostPickSet.
  const changing = drawn(PICKS[3]);
  const [host, spots, rsvpBy, invite] = changing.group.props.children;
  spots.props.onChange({ target: { value: '9' } });
  rsvpBy.props.onChange({ target: { value: '2027-03-13T17:45' } });
  invite.props.onChange({ target: { value: 'x'.repeat(600) } });
  host.props.onChange({ target: { value: 'open' } });
  host.props.onChange({ target: { value: '' } });
  assert.deepEqual(changing.said, [
    `change ${text({ ...PICKS[3], spots: '9' })}`,
    `change ${text({ ...PICKS[3], rsvpBy: '2027-03-13T17:45' })}`,
    `change ${text({ ...PICKS[3], invite: 'x'.repeat(600) })}`,
    `change ${text({ mode: 'open', spots: '', rsvpBy: '', invite: '' })}`,
    `change ${text(NO_HOST_PICK)}`,
  ], 'each change is the whole pick; the box cuts no invite; Open empties Capacity and RSVP Deadline; none empties all'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(thrown(() => host.props.onChange({ target: { value: 'party' } })), 'HostBox: "party" is no mode the box offers');

  // ColumnBox: 'hosting' is the box of the four, as 'covers' is the box of two — `part` the column clicked.
  const column = code(COLUMN_BOX);
  assert.match(column, /export type BoxColumn = 'date' \| [^\n]* \| 'coversFrom' \| 'coversTo' \| 'covers' \| 'actual' \| 'notes' \| 'what' \| 'hosting';/);
  assert.deepEqual([count(column, "import HostBox from './HostBox';"), count(column, 'readonly part?: HostColumn;'), count(column, "case 'hosting':")], [1, 1, 1]);
  inOrder(column, [
    "case 'covers': {",
    "case 'hosting': {",
    "if (part === undefined) throw new Error('ColumnBox: a hosted event’s box opens from one of its four columns — none was handed in');",
    'return <HostBox value={value} onChange={onChange} onKeyDown={onKeyDown} onBlur={onBlur} autoFocus={autoFocus} at={part} />;',
    "case 'actual':",
  ], 'ColumnBox');
  const through = (part: HostColumn | undefined, value: string): string => renderToStaticMarkup(createElement(ColumnBox, { column: 'hosting', part, value, onChange: () => undefined, autoFocus: true }));
  for (const at of HOST_COLUMNS) assert.equal(through(at, text(PICKS[3])), boxOf(PICKS[3], at), `ColumnBox draws HostBox, the focus on ${at}`);
  assert.equal(thrown(() => through(undefined, text(PICKS[3]))), 'ColumnBox: a hosted event’s box opens from one of its four columns — none was handed in');
  assert.equal(thrown(() => through('host', '2027-03-13')), 'HostBox: the box holds "2027-03-13" — no text it writes');
});

// ── T9 · THE SHEET AND THE WRITERS ───────────────────────────────────────────────────────────────────────────────

type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
/** A stand-in fetch: every request recorded, each answered in turn from the queue — a status and a JSON body, or an error the request meets. */
async function standIn<T>(queue: readonly (readonly [number, unknown] | Error)[], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  const left = [...queue];
  g.fetch = async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method ?? 'GET', body: init?.body === undefined ? null : JSON.parse(String(init.body)) });
    const next = left.shift();
    if (next === undefined) throw new Error(`no answer queued for ${url}`);
    if (next instanceof Error) throw next;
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
const HOST_CELL = "<td className={withGroupLine('host', `${cell} whitespace-nowrap ${row.host === null ? BLANK_CLASS : ''}`)} data-ledger-cell=\"host\" title={titleOf(row, 'host')} onClick={(e) => clickCell(e, row, 'host')}>{boxIn(row, 'host') ?? cellWordsOf(row, 'host')}</td>"; // SHEETGROUPS-01 (2026-12-21): HOST, Participation's first column — its class with the group's line (ledger.ts withGroupLine); bare until then
const SPOTS_CELL = "<td className={`${cell} whitespace-nowrap ${row.host === null || row.host.spots === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"spots\" title={titleOf(row, 'spots')} onClick={(e) => clickCell(e, row, 'spots')}>{boxIn(row, 'spots') ?? cellWordsOf(row, 'spots')}</td>";
const RSVP_BY_CELL = "<td className={`${cell} whitespace-nowrap tabular-nums ${row.host === null || row.host.rsvpBy === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"rsvp-by\" title={titleOf(row, 'rsvpBy')} onClick={(e) => clickCell(e, row, 'rsvpBy')}>{boxIn(row, 'rsvpBy') ?? cellWordsOf(row, 'rsvpBy')}</td>";
const INVITE_CELL = "<td className={`${cell} ${row.host === null || row.host.invite === null ? BLANK_CLASS : 'text-text-muted'}`} data-ledger-cell=\"invite\" title={titleOf(row, 'invite', row.host === null || row.host.invite === null ? undefined : row.host.invite)} onClick={(e) => clickCell(e, row, 'invite')}>{boxIn(row, 'invite') ?? cellWordsOf(row, 'invite')}</td>";
const LATER_CELL = '<span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>';

test('T9 THE SHEET, by content: the four cells on :372 after WHY’s, whole and in the head’s order; :368, :371 and :379 as main holds them and :1–:379 keeping their numbers; the two spans that follow the columns by themselves; boxIn’s ’hosting’; the clear asked before any save; the question’s words by column; clearCell’s branch; the blank row’s :263', () => {
  const lines = linesOf(SECTION);
  const sheetCode = codeLinesOf(SECTION);
  // :372 — main's five cells as they stood, then the four, whole, and nothing after them.
  const row = sheetCode[371];
  assert.deepEqual([...row.matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]), ['vendor', 'instagram-tag', 'booked-via', 'booked-via-tag', 'host', 'spots', 'rsvp-by', 'invite']); // SHEETGROUPS-01 (2026-12-21): WHY's cell left :372 for Experience (:398) — Commercial's four, then Participation's four; 'why' between them until then
  const at = lines[371].indexOf(HOST_CELL);
  assert.equal(sha256(lines[371].slice(0, at)), MAIN_SECTION_LINE[372], ':372 opens with main’s :372, to the byte');
  assert.equal(row.slice(row.indexOf(HOST_CELL)).replace(/\{\s+\}/, ''), `${HOST_CELL}${SPOTS_CELL}${RSVP_BY_CELL}${INVITE_CELL}`, 'the four cells, whole — each prints cellWordsOf, is faint with no event (Capacity, RSVP Deadline and Invitation Text also where the event says none), opens by clickCell and draws boxIn; one note between them, and nothing after'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.ok(sheetCode[375].trimStart().startsWith("<td className={`${cell} whitespace-nowrap ${wentOf(row) === null ? BLANK_CLASS : ''}`} data-ledger-cell=\"went\""), 'WENT’s cell opens :376, as it did');
  // In the head's order: every cell of the row, named as its column is.
  assert.deepEqual([...code(SECTION).matchAll(/data-ledger-cell="([a-z-]+)"/g)].map((m) => m[1]), LEDGER_COLUMNS.map(kebab), 'thirty-eight cells, in LEDGER_COLUMNS’ order');
  // The lines the registry cites, and every other line of :1–:379 but the three this step joins.
  for (const n of [368, 371, 379]) assert.equal(sha256(lines[n - 1]), MAIN_SECTION_LINE[n], `:${n} as main holds it`);
  assert.equal(sha256(headWithout(SECTION, 379, [197, 212, 303, 308, 372])), MAIN_SECTION_HEAD, ':1–:379 are main’s but :197, :212 and :372, and FRAME-01’s :303 and :308'); // FRAME-01 (2026-12-29): re-pointed — [197, 212, 372] until then
  assert.ok(sheetCode[196].startsWith("import { clearHostCell, clearRecordCell, deleteRow, readCellVendors, saveCell, saveDayCell, type CellSave, type CellVendors } from './cellSaves';"), ':197 — the clear’s writer joins the import that stands');
  assert.ok(sheetCode[211].includes(' CLEAR_HOST_QUESTION, hostClears, isHostColumn,') && sheetCode[211].trimEnd().endsWith('matchSplitWords, CLEAR_HOST_QUESTION, hostClears, isHostColumn,'), ':212 — the three names join the rules’ import, at its end');
  // The two spans follow the columns by themselves: neither line changed, and each still adds up.
  for (const n of [404, 448]) assert.equal(sha256(lines[n - 1]), MAIN_SECTION_LINE[n], `:${n} as main holds it`);
  assert.ok(sheetCode[403].includes('<td colSpan={LEDGER_COLUMNS.length} className={cell}>') && sheetCode[447].includes("<th scope=\"row\" colSpan={LEDGER_COLUMNS.indexOf('account')} className={`${cell} text-left`}>{TOTAL_WORDS}</th>"));
  const totalAt = sheetCode.findIndex((l) => l.includes('data-ledger-total>'));
  const total = sheetCode.slice(totalAt, sheetCode.findIndex((l, i) => i > totalAt && l.trim() === '</tr>') + 1).join('\n');
  assert.deepEqual([count(total, '<th '), count(total, '<td ')], [1, 14], 'the TOTAL row: one label, then COA, the nine after it and Experience’s four'); // SHEETGROUPS-01 (2026-12-21): Experience's four blank cells close the row; [1, 12], 'then COA and the eleven after it', until then
  assert.deepEqual([LEDGER_COLUMNS.indexOf('account'), LEDGER_COLUMNS.indexOf('account') + 14, LEDGER_COLUMNS.length], [24, 38, 38], 'the label spans the twenty-four columns before COA — the four among them — and the row adds up to thirty-eight'); // SHEETGROUPS-01 (2026-12-21): twenty-four — Experience moved after the Financials; + 12 and [26, 38, 38], 'the twenty-six columns', until then

  // boxIn: one of the four draws the ONE box of the four, `part` the column clicked — as COVERS' two draw 'covers'.
  const section = code(SECTION);
  assert.equal(count(section, "return <ColumnBox column={isHostColumn(column) ? 'hosting' : column === 'coversFrom' || column === 'coversTo' ? 'covers' : column} part={isHostColumn(column) ? column : undefined} value={text} onChange={typeInCell} {...listsOf(row, column)} onKeyDown={(e) => keyOf(e, row, column)} onBlur={() => void commit()} autoFocus />;"), 1);
  // commit: a clear is ASKED before any save — after the ruled refusal and WENT's none, before the day's question and the save.
  const commit = section.slice(section.indexOf('const commit = (): Promise<boolean> => {'), section.indexOf('const answerDay = '));
  inOrder(commit, [
    'if (row === undefined || textRef.current === heldRef.current) { setOpenCell(null); return Promise.resolve(true); }',
    'const ruled = refusalOf(row, at.column);',
    "if (at.column === 'went' && typed === '') { setClearing(true); return Promise.resolve(false); }",
    'if (isHostColumn(at.column) && hostClears(row, typed)) { setClearing(true); return Promise.resolve(false); }',
    'const day = dayCellAsk(row, editing[row.key], at.column, typed);',
    'const saved = await saveOf(row, at.column, typed);',
  ], 'commit');
  assert.equal(count(section, 'hostClears('), 1, 'asked in one place');
  // The question: the event's words on one of the four, the record's otherwise — the same two chips.
  assert.equal(CLEAR_HOST_QUESTION, "clear this row's hosted event?");
  assert.equal(CLEAR_CELL_QUESTION, "clear this row's record?");
  assert.equal(count(section, '{clearing && <><span className="text-brand-red" data-ledger-cell-clear>{isHostColumn(open.column) ? CLEAR_HOST_QUESTION : CLEAR_CELL_QUESTION}</span><button type="button" className={chip} onClick={() => void clearCell(row)} data-ledger-cell-clear-yes>{CLEAR_RECORD_WORDS}</button><button type="button" className={chip} onClick={() => setOpenCell(null)} data-ledger-cell-keep>{KEEP_WORDS}</button></>}'), 1);
  assert.deepEqual([count(section, 'data-ledger-cell-clear-yes'), count(section, 'data-ledger-cell-keep')], [1, 1], 'clear · keep are the same two chips');
  // clearCell: on one of the four, the event's clear; else the record's — one tail for both: refused, its words and the box still open; accepted, shut and read again.
  const clear = section.slice(section.indexOf('const clearCell = async (row: LedgerSheetRow) => {'), section.indexOf('const deleteOf = '));
  inOrder(flat(clear), [
    'const at = openRef.current;',
    'let cleared: CellSave;',
    'if (at !== null && isHostColumn(at.column)) cleared = await clearHostCell(row);',
    'else {',
    'if (!entry.takes || entry.held === null) throw new Error(`LedgerSection: ${row.key} was asked to clear a record it does not hold`);',
    'cleared = await clearRecordCell(entry.held);',
    'if (!cleared.ok) { setClearing(false); refusedRef.current = textRef.current; setCellRefusal(cleared.words); return; }',
    'setOpenCell(null);',
    'written(row.day);',
  ], 'clearCell');
  assert.deepEqual([count(section, 'clearHostCell('), count(section, 'clearRecordCell(')], [1, 1]);

  // THE BLANK ROW — ExpenseForm :263: the four join WENT's line, each with WENT's mark and words; the file is main's but that line.
  const form = linesOf(FORM);
  assert.equal(form.length, 308);
  assert.equal(sha256(`${form.map((l, i) => (i === 262 ? MAIN_FORM_263 : l)).join('\n')}\n`), MAIN_FORM, 'ExpenseForm.tsx is main’s but :263');
  assert.equal(flat(codeLinesOf(FORM)[262]), `case 'host': return ${LATER_CELL}; case 'spots': return ${LATER_CELL}; case 'rsvpBy': return ${LATER_CELL}; case 'invite': return ${LATER_CELL}; case 'went': return ${LATER_CELL};`);
  assert.equal(codeLinesOf(FORM)[262].trimEnd().endsWith(MAIN_FORM_263.trim()), true, 'WENT’s own case closes the line, as main holds it');
});

test('T9 THE WRITERS AND THE SAVES, by content and RUN through a stand-in fetch: setHostedEvent POSTs the body; clearHostedEvent DELETEs with the address in the query, all three; both through the file’s one request — no second fetch; a refusal is the route’s own message; saveCell sends each of the four to saveHostCell, after the record’s branch and the no-plan throw; a body the rule refuses is never sent; the route named by ledgerWrites.ts alone under src/components (HOST-05c, 2026-12-20: and by the join button, which asks the guests’ route); HOST-02’s route main’s but :6', async () => { // EVENTGUESTS-01 (2026-12-24): under src/components the card's people and the opened event's guests name their own routes too, whose paths hold the route's
  const writes = code(WRITES);
  const set = flat(functionBody(writes, 'setHostedEvent') ?? assert.fail('no setHostedEvent'));
  const clear = flat(functionBody(writes, 'clearHostedEvent') ?? assert.fail('no clearHostedEvent'));
  assert.equal(set, "export async function setHostedEvent(body: HostCellBody): Promise<WriteAnswer<null>> { const answer = await send('POST', '/api/operations/hosted-events', body); if (!answer.ok) return answer; return { ok: true, value: null }; }");
  assert.equal(clear, "export async function clearHostedEvent(address: LedgerAddress): Promise<WriteAnswer<null>> { const query = new URLSearchParams({ kind: address.kind, id: address.id, instant: address.instant }); const answer = await send('DELETE', `/api/operations/hosted-events?${query.toString()}`, undefined); if (!answer.ok) return answer; return { ok: true, value: null }; }");
  assert.equal(count(writes, 'fetch('), 1, 'ONE fetch in the file — the one request every writer goes through');
  assert.equal(count(writes, ROUTE_PATH), 2, 'the route is named by its two writers, and by no other code of the file');
  const exported = [...writes.matchAll(/^export async function (\w+)\(/gm)].map((m) => m[1]);
  assert.deepEqual(exported.slice(-2), ['setHostedEvent', 'clearHostedEvent'], 'the two join the file’s end');

  // RUN — the two writers.
  const s = sheet();
  const body = { kind: 'routine_line', id: 'walk-line', instant: WALK_AT[TUE], mode: 'rsvp', spots: 8, rsvp_by: '2027-03-14T11:45:00.000Z', invite: KITES } as const;
  const posted = await standIn([[201, { event: { id: 'made-up-event' }, changed: true }]], () => setHostedEvent(body));
  assert.deepEqual([posted.result, posted.sent], [{ ok: true, value: null }, [{ url: '/api/operations/hosted-events', method: 'POST', body }]]);
  const cleared = await standIn([[200, { cleared: true, event: { id: 'made-up-event' } }]], () => clearHostedEvent(rowOf(s, KEY.sun).address));
  assert.deepEqual([cleared.result, cleared.sent], [{ ok: true, value: null }, [{ url: '/api/operations/hosted-events?kind=routine_line&id=walk-line&instant=2027-03-14T20%3A30%3A00.000Z', method: 'DELETE', body: null }]]);
  assert.deepEqual([...new URL(cleared.sent[0].url, 'https://made-up.example').searchParams.entries()], [['kind', 'routine_line'], ['id', 'walk-line'], ['instant', WALK_AT[SUN]]], 'the address in the query — all three, and nothing else');
  // A refusal is the route's own message; the 404 for a plan that is not the caller's carries `error` alone.
  const refused = await standIn([[409, { error: 'Conflict', field: 'mode', message: '2 guests stand on this event — it stays RSVP while they do' }]], () => setHostedEvent(body));
  assert.deepEqual(refused.result, { ok: false, words: '2 guests stand on this event — it stays RSVP while they do' });
  const missing = await standIn([[404, { error: 'Not found' }]], () => clearHostedEvent(rowOf(s, KEY.sun).address));
  assert.deepEqual(missing.result, { ok: false, words: 'Not found' });

  // saveCell: the four go to saveHostCell — after the record's branch and the no-plan throw, before the plan's line.
  const saves = code(SAVES);
  inOrder(flat(functionBody(saves, 'saveCell') ?? assert.fail('no saveCell')), [
    "if (isRecordCell(column, recording) || (column === 'description' && itemsWritesRecord(row, recording))) {",
    "if (!editing.plan) throw new Error(`cellSaves: ${column} of ${row.key} is the plan's, and the row has none to change`);",
    'if (isHostColumn(column)) return saveHostCell(row, editing, text, now);',
    "return column === 'vendor' ? saveVendorCell(row, editing, text, vendors)",
  ], 'saveCell');
  assert.equal(flat(functionBody(saves, 'saveHostCell') ?? assert.fail('no saveHostCell')), 'export async function saveHostCell(row: LedgerSheetRow, editing: LedgerEditingPlan, text: string, now: Date): Promise<CellSave> { try { const read = hostCellWrite(row, editing, text, now); if (!read.ok) return { ok: false, words: read.words }; return savedOf(await setHostedEvent(read.body)); } catch (error) { return { ok: false, words: wordsOf(error) }; } }');
  assert.equal(flat(functionBody(saves, 'clearHostCell') ?? assert.fail('no clearHostCell')), 'export async function clearHostCell(row: LedgerSheetRow): Promise<CellSave> { try { return savedOf(await clearHostedEvent(row.address)); } catch (error) { return { ok: false, words: wordsOf(error) }; } }');
  assert.deepEqual([count(saves, 'setHostedEvent('), count(saves, 'clearHostedEvent('), count(saves, 'fetch(')], [1, 1, 0], 'each writer is called in one place; the saves fetch nothing themselves');

  // RUN — from any of the four cells the event is saved whole: the same one POST.
  const picked: HostPick = { mode: 'rsvp', spots: '8', rsvpBy: '2027-03-14T09:15', invite: KITES };
  for (const column of HOST_COLUMNS) {
    const saved = await standIn([[201, { event: { id: 'made-up-event' }, changed: true }]], () => saveCell(rowOf(s, KEY.tue), s.recording[KEY.tue], s.editing[KEY.tue], column, text(picked), { kind: 'reading' }, NOW));
    assert.deepEqual([saved.result, saved.sent], [{ ok: true }, [{ url: '/api/operations/hosted-events', method: 'POST', body }]], `${column}: the event, whole`);
  }
  // Refused by the rule: its words, and NOTHING is sent.
  const neither = await standIn([], () => saveCell(rowOf(s, KEY.tue), s.recording[KEY.tue], s.editing[KEY.tue], 'spots', text({ mode: 'rsvp', spots: '', rsvpBy: '', invite: '' }), { kind: 'reading' }, NOW));
  assert.deepEqual([neither.result, neither.sent], [{ ok: false, words: RSVP_NEEDS_WORDS }, []]);
  const started = await standIn([], () => saveHostCell(rowOf(s, KEY.fri), planOf(s, KEY.fri), text({ mode: 'open', spots: '', rsvpBy: '', invite: '' }), NOW));
  assert.deepEqual([started.result, started.sent], [{ ok: false, words: startedWords(new Date(WALK_AT[FRI])) }, []]);
  // A clear handed to the save is the frame's error: what the rule throws by name comes back as words, and no request is made of it.
  const unasked = await standIn([], () => saveCell(rowOf(s, KEY.sun), s.recording[KEY.sun], s.editing[KEY.sun], 'host', text(NO_HOST_PICK), { kind: 'reading' }, NOW));
  assert.deepEqual([unasked.result, unasked.sent], [{ ok: false, words: `ledger: Access Type is none on ${KEY.sun} — a clear, asked first by the frame; no such cell saves` }, []]); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The route's refusal, and a request that never reached it, are words for the line.
  const below = await standIn([[409, { error: 'Conflict', field: 'spots', message: 'spots cannot go below the 9 going' }]], () => saveCell(rowOf(s, KEY.tue), s.recording[KEY.tue], s.editing[KEY.tue], 'invite', text(picked), { kind: 'reading' }, NOW));
  assert.deepEqual(below.result, { ok: false, words: 'spots cannot go below the 9 going' });
  const lost = await standIn([new Error('the made-up wire is down')], () => saveCell(rowOf(s, KEY.tue), s.recording[KEY.tue], s.editing[KEY.tue], 'host', text(picked), { kind: 'reading' }, NOW));
  assert.deepEqual(lost.result, { ok: false, words: 'the request did not reach the server: the made-up wire is down' });
  // A row with no plan: a cell of the four saved on it is the frame's error, thrown by name.
  assert.equal(thrown(() => void saveCell(rowOf(s, KEY.gone), s.recording[KEY.gone], s.editing[KEY.gone], 'host', text(picked), { kind: 'reading' }, NOW)), `cellSaves: host of ${KEY.gone} is the plan's, and the row has none to change`);
  // RUN — the clear: one DELETE at the row's own address; refused, the route's words.
  const gone = await standIn([[200, { cleared: true, event: { id: 'made-up-event' } }]], () => clearHostCell(rowOf(s, KEY.picnic)));
  assert.deepEqual([gone.result, gone.sent], [{ ok: true }, [{ url: '/api/operations/hosted-events?kind=routine_line&id=picnic-line&instant=2027-03-16T14%3A30%3A00.000Z', method: 'DELETE', body: null }]]);
  const nothing = await standIn([[404, { error: 'Not found', message: NO_EVENT_WORDS }]], () => clearHostCell(rowOf(s, KEY.tue)));
  assert.deepEqual(nothing.result, { ok: false, words: 'no hosted event at this address' });

  // Under src/components the route is named by the one writers' file — the box, the sheet and the saves name no route. · HOST-05c (2026-12-20): and the join button, which asks the guests' route from a trip page
  const components = filesUnder('src/components');
  assert.ok(components.length > 100 && components.includes(HOST_BOX) && components.includes(SECTION) && components.includes(SAVES));
  assert.deepEqual(components.filter((f) => whole(f).includes(ROUTE_PATH)), ['src/components/hub/TimeGuests.tsx', 'src/components/trip/LiveJoinButton.tsx', 'src/components/trip/LivePeople.tsx', WRITES]); // EVENTGUESTS-01 (2026-12-24): the opened event's guests and the card's people each name their own route, whose path holds the route's — the join button and the writers' file until then // HOST-05c (2026-12-20): the join button names the guests' route, whose path holds the route's — [WRITES] until then
  assert.deepEqual(components.filter((f) => whole(f).includes(EVENTS) || whole(f).includes(GUESTS)), [], 'no component names a table of hosting');
  // HOST-02's route: 241 lines, main's but the one sentence of its header on :6 — every byte of its code.
  const route = linesOf(ROUTE);
  assert.equal(route.length, 241);
  assert.equal(route[5], " * Every rule and every word it answers in is src/lib/operations/hostedEvents.ts; the Time sheet's four cells call it (ledgerWrites.ts) — HOST-03, 2026-12-18; no page called it until then.");
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: assert.equal(sha256(`${route.map((l, i) => (i === 5 ? MAIN_ROUTE_6 : l)).join('\n')}\n`), MAIN_ROUTE, 'the route is main’s but :6');
});

// ── T10 · NOTHING PUBLIC ─────────────────────────────────────────────────────────────────────────────────────────

test('T10 NOTHING PUBLIC BUT A ROW’S EVENT (HOST-04, 2026-12-18; nothing public at all until then): handOver hands the twenty-four fields main had, field by field, and a twenty-fifth, `host`, by its own function alone — nothing spread; liveStops.ts’s code naming no guest (BLOG-01, 2026-12-20: its bytes no longer pinned, a file this step never changed — “liveStops.ts is as HOST-05a leaves it (2026-12-19: a handed event carries its id, its guests counted, its spots left and whether it is full; as HOST-04 left it until then)” until then) and the file no table and no route of hosting; no page under src/app names the route or a table of hosting, and under src/app/api only the files that did (HOST-05b, 2026-12-19: and the guests’ route, whose path holds the route’s and which names both tables); the events’ table is read by the three routes that read it and, now, the sheet’s answer (HOST-05b, 2026-12-19: and by the guests’ route, which reads the caller’s own guest row too) — and written as host02.test.ts H9 counts (HOST-05c, 2026-12-20: the route’s path is said by the join button too, and by liveJoinAct.ts’s header; neither reads or writes a table)', () => { // EVENTGUESTS-01 (2026-12-24): and three routes more under the route's path, which name no table; the read they ask (eventPeopleRead.ts) reads the events' table twice and a guest's row once, and writes none
  // The public reader hands a row over field by field — a literal of twenty-four keys, none spread from the row.
  const live = code(LIVE);
  const from = live.indexOf('function handOver(row: LedgerSheetRow, stay: boolean, readAt: string): LiveStopRow {'); // HOST-04 (2026-12-18): and the read's own instant, its third argument — '…stay: boolean): LiveStopRow {' until then
  const hand = live.slice(from, live.indexOf('\n}\n', from));
  assert.ok(from > 0 && hand.includes('return {'));
  const fields = [...hand.slice(hand.indexOf('return {')).matchAll(/^ {4}(\w+)[:,]/gm)].map((m) => m[1]);
  assert.deepEqual(fields, ['day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars', 'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what', 'booking', 'stay', 'inDay']);
  assert.equal(fields.length, 24);
  assert.equal(count(hand, '...'), 0, 'nothing is spread from the row'); assert.equal(count(hand, ', host: handOverHost(row, readAt),'), 1, 'and the twenty-fifth, the row’s hosted event, by its own function — joined on inDay’s line'); // HOST-04 (2026-12-18): the twenty-four above stand, each on its own line; `host` rides the last of them
  assert.deepEqual([...hand.matchAll(/\bhost\b|rsvp|invite|spots/gi)].map((m) => m[0]), ['host'], 'the event is named once, by its key — every part of it is handOverHost’s to hand'); // HOST-04 (2026-12-18): assert.doesNotMatch(hand, /\bhost\b|\.host\b|rsvp|invite|spots/i, 'none of its fields is the event') until then
  // BLOG-01 (2026-12-20): liveStops.ts byte for byte, by its hash as HOST-05a left it — a file HOST-03 never changed, so removed, not re-pointed (PINS-01)
  assert.doesNotMatch(code(LIVE), /guest/i, 'its code names nothing of a guest'); for (const what of [ROUTE_PATH, EVENTS, GUESTS]) assert.ok(!whole(LIVE).includes(what), `the file names no ${what} — in its code or its notes`); // HOST-04 (2026-12-18): the reader names a row's hosted event now — never a guest, a table or the route; assert.doesNotMatch(whole(LIVE), /host|rsvp|invite|spots/i, 'the file names nothing of hosting — in its code or its notes') until then
  assert.doesNotMatch(whole(LIVE_READ), /host|rsvp|invite|spots/i);

  // A census of src/app: no page names the route or either table; under src/app/api, the files that named them before this step, alone — and, HOST-05b (2026-12-19), the guests' route: its path holds the route's, and it reads both tables.
  const names = (file: string, what: string): boolean => whole(file).includes(what);
  const app = filesUnder('src/app');
  const pages = app.filter((f) => !f.startsWith('src/app/api/'));
  const api = app.filter((f) => f.startsWith('src/app/api/'));
  assert.ok(pages.length > 50 && api.length > 100, 'the census reads the pages and the routes');
  for (const what of [ROUTE_PATH, EVENTS, GUESTS]) assert.deepEqual(pages.filter((f) => names(f, what)), [], `no page names ${what}`);
  assert.deepEqual(api.filter((f) => names(f, ROUTE_PATH)), [AUDIT_LOG, 'src/app/api/operations/hosted-events/answers/route.ts', 'src/app/api/operations/hosted-events/guests/route.ts', 'src/app/api/operations/hosted-events/people/picture/route.ts', 'src/app/api/operations/hosted-events/people/route.ts', ROUTE], 'the route’s path: itself, a note in the audit-log route, and the four routes under it, whose own paths hold it — no other route'); // EVENTGUESTS-01 (2026-12-24): the answers', the people's and the picture's routes, under it — itself, the note and the guests' route until then // HOST-05b (2026-12-19): the guests’ route, under the route’s own path — `[AUDIT_LOG, ROUTE]` until then
  assert.deepEqual(api.filter((f) => names(f, EVENTS)), ['src/app/api/operations/hosted-events/guests/route.ts', ROUTE, PATCH, MOVE], 'the events’ table: the guests’ route, the route, the routines PATCH and the dated move — no other route joined them'); // HOST-05b (2026-12-19): the guests’ route reads an event, its owner and its guests — `[ROUTE, PATCH, MOVE]` until then
  assert.deepEqual(api.filter((f) => names(f, GUESTS)), ['src/app/api/operations/hosted-events/guests/route.ts'], 'the guests’ route alone names the guests’ table'); // HOST-05b (2026-12-19): `[]` until then

  // A census of src: who reads the events' table, and who writes either table.
  const files = filesUnder('src').filter((f) => !/\.test\.tsx?$/.test(f));
  assert.ok(files.length > 1000 && files.includes(ROUTE) && files.includes(ANSWER) && files.includes(WRITES), 'the census reads src');
  const READS = /\b(operations_hosted_events|operations_event_guests)\s*\.\s*(find\w*|count|aggregate|groupBy)\s*\(/g;
  const WRITE = /\b(operations_hosted_events|operations_event_guests)\s*\.\s*(create\w*|update\w*|upsert|delete\w*)\s*\(/g;
  const readers: [string, number][] = [];
  const writers: [string, string[]][] = [];
  for (const file of files) {
    const src = code(file);
    const reads = [...src.matchAll(READS)].map((m) => m[1]);
    assert.ok(reads.every((table) => table === EVENTS || (table === GUESTS && (file === 'src/app/api/operations/hosted-events/guests/route.ts' || file === 'src/lib/operations/eventPeopleRead.ts'))), `${file} reads no guest — but the guests’ route, the caller’s own row, and the read of who is there, one guest’s for their picture`); // EVENTGUESTS-01 (2026-12-24): and eventPeopleRead.ts, one guest's row with its event, whose picture is asked for — the guests' route alone until then // HOST-05b (2026-12-19): the guests' route reads the caller's own guest row (its GET, by the one-per-guest key) — `(table) => table === EVENTS` and `reads no guest` until then
    if (reads.length > 0) readers.push([file, reads.length]);
    const writes = [...src.matchAll(WRITE)].map((m) => `${m[1]}.${m[2]}`);
    if (writes.length > 0) writers.push([file, writes]);
  }
  // ONE read is added by this step — the answer's; the three routes read as they did. HOST-05b (2026-12-19): and the guests' route's four — the event's owner and the caller's own row (GET), the plan and the event with its guests under the lock (POST).
  assert.deepEqual(readers, [['src/app/api/operations/hosted-events/guests/route.ts', 4], [ROUTE, 2], [PATCH, 7], [MOVE, 1], ['src/lib/operations/eventPeopleRead.ts', 3], ['src/lib/operations/hostKeep.ts', 2], [ANSWER, 1]]); // EVENTGUESTS-01 (2026-12-24): eventPeopleRead.ts joins with three — an event with its guests, by its id; the same, by its id and its host; a guest with their event — five files and the guests' route until then // HOST-05b (2026-12-19): the guests' route reads four times, first in src's order — `[[ROUTE, 2],` until then // HOST-03b (2026-12-18): hostKeep.ts joined the readers with two reads — a plan's events before a write, and the held ones again after it, each by the caller's user_id; four files until then
  // The writers are host02.test.ts H9's, to the file and the verb: this step writes through HOST-02's route, and adds no writer.
  assert.deepEqual(writers, [['src/app/api/operations/hosted-events/guests/route.ts', [`${GUESTS}.upsert`]], // HOST-05b (2026-12-19): the guests’ route upserts a guest’s own row, as host02.test.ts H9 holds it — `[` alone until then
    [ROUTE, [`${EVENTS}.update`, `${EVENTS}.create`, `${EVENTS}.delete`]],
    [PATCH, [`${EVENTS}.update`]],
  ]);
  // And the route's path, across src: the route, the audit-log route's note, the rules' header — and the Time sheet's one writers' file. HOST-05b (2026-12-19): and the guests' route, which says its own path. HOST-05c (2026-12-20): and the join button, which asks the guests' route, and liveJoinAct.ts's header.
  assert.deepEqual(files.filter((f) => names(f, ROUTE_PATH)), [AUDIT_LOG, 'src/app/api/operations/hosted-events/answers/route.ts', 'src/app/api/operations/hosted-events/guests/route.ts', 'src/app/api/operations/hosted-events/people/picture/route.ts', 'src/app/api/operations/hosted-events/people/route.ts', ROUTE, 'src/components/hub/TimeGuests.tsx', 'src/components/trip/LiveJoinButton.tsx', 'src/components/trip/LivePeople.tsx', WRITES, 'src/lib/liveJoinAct.ts', 'src/lib/operations/eventPeople.ts', HOSTED]); // EVENTGUESTS-01 (2026-12-24): and the three routes of who is there, the two components that ask them, and eventPeople.ts, which says where a picture is handed — the seven until then // HOST-05b (2026-12-19): the guests' route says its own path, which holds the route's — `[AUDIT_LOG, ROUTE, WRITES, HOSTED]` until then · HOST-05c (2026-12-20): the join button and liveJoinAct.ts join, in src's order — the five until then
});
