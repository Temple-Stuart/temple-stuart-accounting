/**
 * CAL-TWO (Alex, 2026-12-03) — THE CALENDAR SHOWS TWO TABS: WHAT IS ENTERED IN TIME, AND WHAT IS BOOKED IN TRAVEL.
 *
 * The Time layer is the time sheet's own rows (GET /api/operations/ledger for the range the grid shows): one tile per row, as the
 * sheet shows it (src/lib/hub/mapTimeRows.ts) — its TYPE, its day, its START and END (endOf), its BUDGET, its account, its place.
 * Tasks' routines, journals and planned blocks and the rows entered by hand before ONEOFF-01 leave the calendar, deleted from
 * nothing; Travel's bookings render as before. A Time tile's panel is owned by Time, offers no link, and its day part reads "Time".
 *
 * The mapper runs over stand-in sheet rows; HubCalendar, the panel and the registry are read as text with comments stripped
 * (code()). Made-up names, places and amounts only ("Harbor Kayak", $40, a town "Seaview"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { mapTimeRows, timeRowsFailedWords, timeTileId } from '../hub/mapTimeRows';
import { ROUTINES_SOURCE } from '../hub/mapOperationsRoutines';
import { ONE_TIME_WORDS, PLANNED_WORD, RECURRING_WORDS, endOf, startOf, type LedgerPlanRow, type LedgerRow } from '../operations/ledger';
import { ROLE_SHORT_WORDS } from '../operations/stopRole';
import { accountCodeWords, readAccountWords } from '../hub/tileAccount';
import { CALENDAR_SOURCES, EXCLUDED_CALENDAR_SOURCES, isRenderedCalendarSource } from '../calendar/sources';
import { TOOL_REGISTRY } from '../toolRegistry';
import { TOOL_GATE, claimLine } from '../offer';
import { navToolByName } from '../nav';
import { buildDrill } from '../calendar/chain';
import { parseRoutineTileId } from '../calendar/linkKeys';
import { buildDay, dayParts, partLine } from '../calendar/day';

const HUB = 'src/components/hub/HubCalendar.tsx';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';

/** A plan row of the sheet: a line of a plan, no record. Every field the sheet's type holds, stated. */
const planRow = (over: Partial<LedgerPlanRow> = {}): LedgerPlanRow => ({
  id: null, key: 'routine_line:kayak-line:2027-04-05T13:00:00.000Z', address: { kind: 'routine_line', id: 'kayak-line', instant: '2027-04-05T13:00:00.000Z' }, match: null,
  day: '2027-04-05', time: '13:00', place: { city: 'Seaview', region: 'North Cape', country: 'Testland' }, book: 'Personal', location: null,
  segments: { entity: 'P', location: null, category: '9400', type: null, code: 'P-9400' }, coa: { account: 'P-9400', name: 'Activities' },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Harbor Kayak', rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, // PLANWHY-01 (2026-12-04): the row's why — none here // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 4000, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: 300, loggedMinutes: null,
  endDay: '2027-04-05', recurring: RECURRING_WORDS, frequency: 'weekly', covers: null, allDay: false, went: PLANNED_WORD, ...over,
});
/** A recorded row of the sheet: a record on its line's row — an ACTUAL beside its BUDGET. */
const recordedRow = (over: Partial<LedgerRow> = {}): LedgerRow => ({
  id: 'record-diner', key: 'record:diner:2027-04-06T09:00:00.000Z', address: { kind: 'routine_line', id: 'diner-line', instant: '2027-04-06T09:00:00.000Z' }, match: null,
  day: '2027-04-06', time: '09:00', place: { city: 'Seaview', region: null, country: null }, book: 'Personal', location: null,
  segments: { entity: 'P', location: null, category: '5100', type: null, code: 'P-5100' }, coa: { account: 'P-5100', name: 'Dining' },
  vendor: 'Harbor Diner', instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Harbor Diner', rating: null, note: null, notes: null, what: null, // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  cents: 1200, budgetState: 'matched', outcome: 'done', actualCents: 1450, varianceCents: 250, plannedMinutes: 60, loggedMinutes: null,
  endDay: '2027-04-06', recurring: ONE_TIME_WORDS, frequency: null, covers: null, ...over,
});

// ── T1 · A TIMED PLAN ROW, AS THE SHEET SHOWS IT ───────────────────────────

test('T1 mapTimeRows over a stand-in sheet: a timed plan row → its TYPE, its day, START, END equal to endOf’s, BUDGET, its account’s book, code and name, recurring', () => {
  const row = planRow();
  const [tile] = mapTimeRows([row]);
  assert.equal(endOf(row), '18:00', 'the sheet’s own END: 13:00 and 300 minutes');
  assert.deepEqual(tile, {
    id: `time:${row.key}`, source: ROUTINES_SOURCE, title: 'Harbor Kayak', startDate: '2027-04-05', startTime: '13:00', endTime: endOf(row), budgetAmount: 40,
    account: { book: 'P', code: '9400', name: 'Activities' }, accountState: 'account', location: 'Seaview, North Cape, Testland', isRecurring: true,
  });
  assert.equal(accountCodeWords(tile.account!), row.coa.account, 'the tile’s code words are the sheet’s COA cell');
  assert.equal(mapTimeRows([planRow({ recurring: ONE_TIME_WORDS, frequency: null })])[0].isRecurring, false, 'a one-time row is no recurring tile');
  assert.deepEqual(mapTimeRows([]), []);
});

// ── T2 · AN END ON A LATER DAY ─────────────────────────────────────────────

test('T2 a row whose END reaches a later day → endDate that day; a same-day row carries none', () => {
  const late = planRow({ time: '22:00', plannedMinutes: 180, endDay: '2027-04-06' });
  const [tile] = mapTimeRows([late]);
  assert.deepEqual([tile.startDate, tile.startTime, tile.endDate, tile.endTime], ['2027-04-05', '22:00', '2027-04-06', endOf(late)]);
  assert.equal(endOf(late), '01:00');
  assert.equal('endDate' in mapTimeRows([planRow()])[0], false);
});

// ── T3 · AN ALL-DAY PLAN ROW ───────────────────────────────────────────────

test('T3 an all-day plan row → an all-day tile (startOf’s own test); its BUDGET and account ride with it', () => {
  const allDay = planRow({ description: 'Harbor Pass', allDay: true, time: null, plannedMinutes: null, went: null, endDay: '2027-04-07' });
  assert.equal(startOf(allDay), ROLE_SHORT_WORDS.all_day);
  const [tile] = mapTimeRows([allDay]);
  for (const k of ['startTime', 'endTime', 'endDate']) assert.equal(k in tile, false, `${k} omitted — the grid draws it all day`);
  assert.deepEqual([tile.title, tile.startDate, tile.budgetAmount, tile.accountState], ['Harbor Pass', '2027-04-05', 40, 'account']);
});

// ── T4 · A RECORDED ROW ────────────────────────────────────────────────────

test('T4 a recorded row (an ACTUAL beside its BUDGET) → its BUDGET, its key’s id; the ACTUAL is not the tile’s figure', () => {
  const row = recordedRow();
  const [tile] = mapTimeRows([row]);
  assert.equal(tile.id, timeTileId(row));
  assert.equal(tile.id, 'time:record:diner:2027-04-06T09:00:00.000Z');
  assert.equal(tile.budgetAmount, 12, 'BUDGET, $12 — never the ACTUAL $14.50');
  assert.deepEqual([tile.title, tile.startTime, tile.endTime, tile.location, tile.isRecurring], ['Harbor Diner', '09:00', '10:00', 'Seaview', false]);
  assert.equal('budgetAmount' in mapTimeRows([recordedRow({ cents: null })])[0], false, 'a row naming no BUDGET carries no amount — never $0');
});

// ── T5 · NO ACCOUNT · A CODE THE CHART DOES NOT NAME ───────────────────────

test('T5 a row with no account → accountState none; a code the chart does not name → missing, its code kept', () => {
  const [none] = mapTimeRows([recordedRow({ coa: null, segments: null })]);
  assert.deepEqual([none.account, none.accountState], [null, 'none']);
  assert.equal(readAccountWords(none), 'no account');
  const [missing] = mapTimeRows([planRow({ coa: { account: 'P-9999', name: null }, segments: { entity: 'P', location: null, category: '9999', type: null, code: 'P-9999' } })]);
  assert.deepEqual([missing.account, missing.accountState], [{ book: 'P', code: '9999', name: null }, 'missing']);
  assert.equal(readAccountWords(missing), 'P-9999 — not in the chart');
  assert.throws(() => mapTimeRows([planRow({ segments: null })]), /names its account P-9400 without its levels/, 'an account without its levels is the sheet’s error, said');
});

// ── T6 · TWO GETS, NO MORE ─────────────────────────────────────────────────

test('T6 HubCalendar sends two GETs — /api/calendar and /api/operations/ledger with the range — and none to the daily-plan items or the routines window', () => {
  const hub = code(HUB);
  assert.equal((hub.match(/\bfetch\(/g) ?? []).length + (hub.match(/\breadJson\(/g) ?? []).length + (hub.match(/\breadLedger\(/g) ?? []).length, 2, 'two reads'); // CAL-EDIT (2026-12-07): readLedger( counted with fetch( and readJson( — the time sheet's own reader holds the second; readJson( until then
  assert.match(hub, /fetch\(`\/api\/calendar\?from=\$\{range\.from\}&to=\$\{range\.to\}`\)/);
  assert.match(hub, /readLedger\(range\.from, range\.to\)/); // CAL-EDIT (2026-12-07): the time sheet's own reader, for the range — `readJson\(`\/api\/operations\/ledger\?from=…&to=…`\)` until then
  for (const gone of ['/api/operations/daily-plan/items', '/api/hub/operations-routines', 'mapOperationsRoutines', 'mapOperationsBlocks', 'HubEventCard', 'routinePlanned', 'parseRoutineTileId']) {
    assert.equal(hub.includes(gone), false, `${gone} is read by the calendar no more`);
  }
  assert.match(hub, /loadCalendar\(\); loadTimeRows\(\);/, 'the effect loads the two');
  assert.match(hub, /return \[\.\.\.calendarSourceEvents, \.\.\.timeEvents\];/, 'the grid: the calendar’s own rows and the Time layer');
  // A failed read is said above the grid and draws no Time tile — never an empty week passed off as a quiet one.
  assert.match(hub, /if \(!read\.ok\) \{ setTimeRows\(\[\]\); setTimeRowsFailed\(read\.words\); return; \}/);
  assert.match(hub, /\{timeRowsFailed !== null && \(\n\s*<p className="px-4 py-2 text-xs text-brand-red" data-calendar-time-failed>\{timeRowsFailedWords\(timeRowsFailed\)\}<\/p>/);
  assert.equal(timeRowsFailedWords('the route answered 500'), 'Time rows could not be read — the route answered 500');
});

// ── T7 · THE HAND-ENTERED ROWS, EXCLUDED BY NAME ───────────────────────────

test('T7 manual is excluded with its reason and does not render; trip and reservation render', () => {
  assert.deepEqual(CALENDAR_SOURCES.map((s) => s.source), ['trip', 'reservation']);
  const manual = EXCLUDED_CALENDAR_SOURCES.find((e) => e.source === 'manual');
  assert.ok(manual, 'manual is named EXCLUDED');
  assert.match(manual!.why, /CAL-TWO \(Alex, 2026-12-03, "one tab at a time"\): the calendar shows the Time and Travel tabs only — these rows stay stored in calendar_events and return when their tab is finished$/);
  assert.equal(isRenderedCalendarSource('manual'), false);
  for (const s of ['trip', 'reservation']) assert.equal(isRenderedCalendarSource(s), true, `${s} renders`);
  assert.match(code(HUB), /isRenderedCalendarSource\(e\.source\)/, 'the hub still asks the allowlist');
  // The build law's EVENT-01 law 2, re-stated in place by Alex's yes (2026-12-03): manual is NAMED — rendered, or excluded with its reason.
  assert.match(code('scripts/assert-tool-registry.ts'), /if \(!CALENDAR_SOURCES\.some\(\(r\) => r\.source === MANUAL_EVENT_SOURCE\) && !EXCLUDED_CALENDAR_SOURCES\.some\(\(e\) => e\.source === MANUAL_EVENT_SOURCE && e\.why !== ''\)\) \{/);
});

// ── T8 · THE REGISTRY'S CALENDAR ROW ───────────────────────────────────────

test('T8 the Calendar registry row: PARTIAL, two beats; its why and customer line name Time and Travel; its citation names the two GETs', () => {
  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar')!;
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true });
  assert.equal(claimLine(cal), 'partial — discover · record');
  assert.match(cal.customer ?? '', /time sheet/);
  assert.match(cal.customer ?? '', /Travel/);
  assert.match(cal.why ?? '', /^the Time tab's rows and the Travel tab's bookings on one grid/);
  assert.match(cal.citation, /HubCalendar\.tsx:201 \(\/api\/calendar — Travel's bookings\) · :217 \(\/api\/operations\/ledger/); // CAL-EDIT (2026-12-07): re-pointed, the words as they stood — :192 and :208 until then
  assert.match(cal.note ?? '', /two calendar_events sources render — trip and reservation/);
  assert.match(cal.note ?? '', /manual is EXCLUDED at :193 with its reason/);
});

// ── T9 · A TIME TILE'S DRILL ───────────────────────────────────────────────

test('T9 a Time tile’s drill: owner Time, its BUDGET planned, no lines, no link target, the account row’s words', () => {
  const [tile] = mapTimeRows([planRow()]);
  const drill = buildDrill({
    id: tile.id, source: tile.source, title: tile.title, startDate: tile.startDate, endDate: tile.endDate, startTime: tile.startTime, endTime: tile.endTime,
    location: tile.location, coaCode: tile.coaCode, budgetAmount: tile.budgetAmount ?? null, account: tile.account, accountState: tile.accountState,
  });
  assert.deepEqual([drill.kind, drill.owner, drill.planned, drill.lines], ['routine', 'Time', 40, undefined]);
  assert.ok(navToolByName('Time', TOOL_GATE).href, 'the door is the Time tab’s');
  assert.equal(readAccountWords(drill), 'P-9400 Activities');
  // No link target: the panel's routine branch parses the id, and a Time tile's id carries no routine instant.
  assert.equal(parseRoutineTileId(tile.id), null);
  assert.match(code(PANEL), /const parsed = parseRoutineTileId\(row\.id\);\n\s*return parsed \? \{ kind: 'routine', id: parsed\.routineId, instant: parsed\.instant \} : null;/);
});

// ── T10 · THE DAY'S PART READS TIME ────────────────────────────────────────

test('T10 the day’s part for Time tiles is labeled Time and still carries its coverage', () => {
  const tiles = mapTimeRows([planRow(), planRow({ key: 'routine_line:pier-line:2027-04-05T07:00:00.000Z', description: 'Harbor Pier Walk', time: '07:00', cents: null })]);
  const rows = buildDay(tiles.map((e) => ({ ...e, budgetAmount: e.budgetAmount ?? null })), '2027-04-05');
  const part = dayParts(rows).parts.find((p) => p.key === 'routines')!;
  assert.equal(part.label, 'Time');
  assert.deepEqual(part.total, { total: 40, covered: 1, of: 2 });
  assert.equal(partLine(part), 'Time: $40 planned across 1 of 2 stops');
});
