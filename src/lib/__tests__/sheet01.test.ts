/**
 * SHEET-01 (Alex, 2026-11-28) — THE TIME SHEET IS ONE TABLE, LIKE HIS SHEET: every column on every view, the place on every row from
 * the Trip Name, "+ expense" a blank row with a box under every column, and nothing else on the page.
 *
 * PART 0 — what a charge says happened (src/lib/operations/pasteRows.ts): a placement that is a CHARGE says it takes no record, and its
 * WENT is the sheet's blank. PART 1 — the paste reads the Trip Name as trips, written first. PART 2 — the page is the table. PART 3 —
 * "+ expense" is the sheet's blank row. Each part's tests land in the commit that builds it.
 *
 * HERMETIC, on paste03.test.ts's model — no database, no network, and the only clock is the `now` handed in. The rules are DRIVEN
 * directly over made-up rows; the screens and the files that must not change are anchored to their source with comments stripped (the
 * reader law). PART 3 also DRAWS the blank row and the shared table to static markup (react-dom/server) — no effect runs there, so
 * nothing is read and nothing is written. Every place, trip, name, day, account and amount below is invented. No pin here names a line number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // PART 3 draws the blank row and the shared table — their JSX reads React as a global under tsx (booksPipe.test.ts's way)
import { code, comments } from '../sourceText';
import { BLANK } from '../budget/format';
import * as ledgerRule from '../operations/ledger';
import {
  CANCEL_EXPENSE_WORDS, EMPTY_EXPENSE, END_AT_START_WORDS, END_NEEDS_START_WORDS, EXPENSE_FIELDS, EXPENSE_FIELD_WORDS, EXPENSE_STEPS, EXPENSE_WORDS, LEDGER_COLUMNS, LEDGER_TABLE, LEDGER_TABLE_CLASS,
  LOCATION_CLASSES, LOCATION_WORDS, MINUTES_RANGE_WORDS, NOTES_CONTROL_WORDS, NOTES_LONG_WORDS, NO_BOOK_WORDS, NO_COLUMN_FILTERS, NO_LOCATION_WORDS, PLANNED_WORD,
  ROW_LATER_MARK, ROW_LATER_WORDS, ROW_TRIP_FIELD_WORDS, SAVE_EXPENSE_WORDS, STEP_WORDS, TAG_NEEDS_VENDOR_WORDS, TAG_SAME_WORDS, TAG_STANDS_WORDS, WENT_WORD,
  aheadFieldWords, applyColumnFilters, cellWordsOf, chargeFieldWords, expenseInput, headWordOf, ledgerTotals, minutesCellWords, minutesFromTo, outcomeWords,
  recordBody, rowPlannedMinutes, timeTypedWords, withNotTried,
  type ColumnFilters, type ExpenseDraft, type ExpenseField, type LedgerColumn, type LedgerPlanRow, type LedgerRecording, type LedgerRow, type LedgerSheetRow,
} from '../operations/ledger';
import { TOOL_REGISTRY } from '../toolRegistry';
import { MINUTES_MAX, NOTES_MAX, NOT_RECORDED_WORDS } from '../operations/stopRecord'; // SHEET-02 (2026-11-29): minutesTypedWords left with the blank row's LOGGED MIN box
import { NOT_A_STOP_RECORD_WORDS } from '../operations/stopRole';
// ROWPLACE-01 (2026-11-30): stay.ts was imported here — overlapWords, placeParts, stayInput and StayRow — for T7 and T24, and went with them.
import { INSTAGRAM_TAG_WORDS, readInstagramTag } from '../operations/planVendor';
import DataTable from '../../components/table/DataTable';
import ExpenseRow, { ExpenseOpen } from '../../components/workbench/operations/ledger/ExpenseForm';
import { OperationsEntityContext, type Entity } from '../../components/workbench/operations/EntitySelector';
import {
  CHARGE_HAPPENED_WORDS, CHARGE_TOTAL_WORDS, NO_TOTAL_WORDS, ON_TIME_SHEET_KEYS, PASTE_READ_HEADS, PASTE_TRIP_HEAD, PASTE_WORKED_OUT_HEADS, PLANNED_AHEAD_WORDS,
  headTwiceWords, isChargePlacement, kindKeyOf, notReadLines, pasteShown, placePaste, readPaste, recordedWentWords,
  type Paste, type PasteContext, type PasteHead, type PastePick, type PastePlacement, type PasteShownRow,
} from '../operations/pasteRows';
// ROWPLACE-01 (2026-11-30): pasteSave.ts was imported here for T9 — the trips' save — and went with it.
import {
  TRIP_NO_DATES_WORDS, readTripName, tripBackwardsWords, tripDatesWords, tripDayWords, tripMonthWords,
} from '../operations/tripName';

// ROWPLACE-01 (2026-11-30): LEAF — PasteRows.tsx, read by T10 — went with it.
const SHEET_RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const TIME_PAGE = 'src/app/time/page.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const REGISTRY = 'src/lib/toolRegistry.ts';
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
// ROWPLACE-01 (2026-11-30): TRIP_RULE — tripName.ts, read by T10 — went with it.
const countOf = (text: string, word: RegExp): number => (text.match(word) ?? []).length;
const inOrder = (text: string, parts: readonly string[], what: string): void => {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    assert.ok(at >= 0, `${what}: ${part} — not found after the part before it`);
    from = at + part.length;
  }
};

// ── THE ROWS — every name, day, account and amount made up ──────────────────

const NBO = 'Africa/Nairobi'; // three hours ahead of UTC the year round
const MON = '2027-08-09';
const WED = '2027-08-11';
/** Tuesday noon in the zone: Monday is past; Wednesday is ahead. */
const NOW = new Date('2027-08-10T09:00:00.000Z');
const at = (day: string, clock: string): string => new Date(`${day}T${clock}:00.000+03:00`).toISOString();

const TAB = '\t';
type Typed = Partial<Record<PasteHead, string>>;
const pasteOf = (...rows: readonly Typed[]): Paste => {
  const read = readPaste([PASTE_READ_HEADS.join(TAB), ...rows.map((typed) => PASTE_READ_HEADS.map((head) => (head in typed ? typed[head] : '')).join(TAB))].join('\n'));
  if (!read.ok) return assert.fail(`refused: ${read.words}`);
  return read.value;
};
const CONTEXT: PasteContext = {
  books: [{ id: 'P', name: 'Home', entityType: 'personal' }], sheet: [], recording: {}, charts: { P: [{ id: 'acct-6200', code: '6200', name: 'Recreation' }] }, subAccounts: { P: [] },
  vendors: [], zone: NBO, now: NOW,
};
const ONE_OFF: PastePick = { kind: 'oneOff', code: '6200' };
const placedAll = (paste: Paste, context: PasteContext = CONTEXT): PastePlacement[] => {
  const picks: Record<string, PastePick> = {};
  for (const row of paste.rows) if (row.kind === 'read') picks[kindKeyOf(row.cells)] = ONE_OFF;
  return placePaste(paste, picks, context);
};
const landOne = (typed: Typed, context: PasteContext = CONTEXT): { readonly placement: PastePlacement; readonly shown: PasteShownRow } => {
  const paste = pasteOf(typed);
  const [placement] = placedAll(paste, context);
  return { placement, shown: pasteShown(paste, [placement])[0] };
};
const wentOf = (shown: PasteShownRow): string => shown.sheet[ON_TIME_SHEET_KEYS.indexOf('went')];
const partsOf = (shown: PasteShownRow): readonly string[] => shown.lands.split(' · ');

/** A charge with no Start Time; the same with a Total (USD); the same on a day ahead. */
const LANTERN: Typed = { 'Start Date': '8/9/27', Category: 'Recreation', Entity: 'Personal', Type: 'Lantern walk' };
const LANTERN_TOTAL: Typed = { ...LANTERN, 'Total (USD)': '9' };
const LANTERN_AHEAD: Typed = { ...LANTERN, 'Start Date': '8/11/27' };
/** A timed row of the same kind. */
const KAYAK: Typed = { 'Start Date': '8/9/27', 'Start Time': '3:00 PM', Category: 'Recreation', Entity: 'Personal', Type: 'Kayak' };

/** A charge on a date as the sheet lists it: an all-day plan row — no time, no WENT, no budget; it takes no record. */
const chargeRow = (day: string): LedgerPlanRow => {
  const instant = at(day, '00:00');
  return {
    id: null, key: `line:lantern-line:${instant}`, address: { kind: 'routine_line', id: 'lantern-line', instant }, match: null, day, time: null, place: null, book: 'Personal', location: null,
    segments: { entity: 'P', location: null, category: '6200', type: null, code: 'P-6200' }, coa: { account: 'P-6200', name: 'Recreation' }, vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Lantern walk', // VIA-01 (2026-11-30): booked direct — no booked via · PLANWHY-01 (2026-12-04): the row's why — none here // HOST-03 (2026-12-18): and its hosted event — none here
    rating: null, note: null, plannedItems: null, itemsAt: null, notes: null, what: null, cents: null, outcome: null, actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null, allDay: true, went: null, // ITEMS-01 (2026-12-01): and where its ITEMS are kept — nowhere here // RECWHAT-01 (2026-12-05): and its what — none here
    endDay: day, recurring: 'one-time', frequency: null, covers: null, // SHEET-02 (2026-11-29): END DATE its day; a charge the paste writes is a one-off
  };
};
const onSheet = (rows: readonly LedgerPlanRow[]): PasteContext => ({
  ...CONTEXT, sheet: rows, recording: Object.fromEntries(rows.map((r): [string, LedgerRecording] => [r.key, { takes: false, words: NOT_A_STOP_RECORD_WORDS }])),
});

// ── T1 · A NEW CHARGE (ruling 0.1) ───────────────────────────────────────────

test('T1 a new charge says it takes no record — with a Total (USD) and without, past and ahead — and its WENT is the sheet’s blank; what the placement holds as happened stands', () => {
  assert.equal(CHARGE_HAPPENED_WORDS, 'a charge on its date: no record');
  for (const [typed, happened] of [[LANTERN, 'not recorded'], [LANTERN_TOTAL, 'not recorded'], [LANTERN_AHEAD, 'planned']] as const) {
    const { placement, shown } = landOne(typed);
    assert.ok(placement.kind === 'oneOff' && placement.start === null, `placed: ${placement.kind}`);
    assert.equal(placement.happened.kind, happened, 'the placement’s happened is chargeHappened’s, as it was');
    assert.equal(isChargePlacement(placement), true);
    assert.equal(wentOf(shown), BLANK, 'the sheet’s blank, as the time sheet prints an all-day line');
    const parts = partsOf(shown);
    assert.equal(parts.filter((p) => p === CHARGE_HAPPENED_WORDS).length, 1, shown.lands);
    for (const not of [NO_TOTAL_WORDS, PLANNED_AHEAD_WORDS]) assert.equal(parts.includes(not), false, `${not} — ${shown.lands}`);
  }
  // With a Total (USD): the Total is still said as not written, beside the charge's own words — the two no longer disagree.
  const parts = partsOf(landOne(LANTERN_TOTAL).shown);
  assert.ok(parts.includes(CHARGE_TOTAL_WORDS) && parts.includes(CHARGE_HAPPENED_WORDS), parts.join(' · '));
});

// ── T2 · A CHARGE THAT STANDS (ruling 0.1) ───────────────────────────────────

test('T2 a row on the charge of its own name that stands says it takes no record, past and ahead, with a Total (USD) or none; its WENT is the stop’s own cell, the sheet’s blank', () => {
  for (const [day, typed, happened] of [[MON, LANTERN, 'not recorded'], [MON, LANTERN_TOTAL, 'not recorded'], [WED, LANTERN_AHEAD, 'planned']] as const) {
    const stop = chargeRow(day);
    const { placement, shown } = landOne(typed, onSheet([stop]));
    assert.ok(placement.kind === 'plan' && placement.standing && placement.record === null, `placed: ${placement.kind}`);
    assert.equal(placement.happened.kind, happened);
    assert.equal(isChargePlacement(placement), true);
    assert.equal(wentOf(shown), cellWordsOf(stop, 'went'));
    assert.equal(wentOf(shown), BLANK);
    const parts = partsOf(shown);
    assert.equal(parts.filter((p) => p === CHARGE_HAPPENED_WORDS).length, 1, shown.lands);
    for (const not of [NO_TOTAL_WORDS, PLANNED_AHEAD_WORDS]) assert.equal(parts.includes(not), false, `${not} — ${shown.lands}`);
  }
});

// ── T3 · A TIMED ROW IS AS IT WAS (ruling 0.1) ───────────────────────────────

test('T3 a timed row’s words and WENT are as they were — not recorded with no Total (USD), recorded went with one, planned ahead; none is a charge, nor is a row placed nowhere', () => {
  const past = landOne(KAYAK);
  assert.equal(isChargePlacement(past.placement), false);
  assert.ok(partsOf(past.shown).includes(NO_TOTAL_WORDS), past.shown.lands);
  assert.equal(wentOf(past.shown), NOT_RECORDED_WORDS);
  const went = landOne({ ...KAYAK, 'Total (USD)': '14' });
  assert.ok(partsOf(went.shown).includes(recordedWentWords(1400)), went.shown.lands);
  assert.equal(wentOf(went.shown), WENT_WORD);
  const ahead = landOne({ ...KAYAK, 'Start Date': '8/11/27' });
  assert.ok(partsOf(ahead.shown).includes(PLANNED_AHEAD_WORDS), ahead.shown.lands);
  assert.equal(wentOf(ahead.shown), PLANNED_WORD);
  for (const shown of [past.shown, went.shown, ahead.shown]) assert.equal(partsOf(shown).includes(CHARGE_HAPPENED_WORDS), false);
  // Placed nowhere: a date with nothing on it, and a row with no Start Date — neither is a charge.
  const [blank, refused] = placedAll(pasteOf({ 'Start Date': '8/9/27' }, { ...LANTERN, 'Start Date': '' }));
  assert.deepEqual([blank.kind, isChargePlacement(blank)], ['blank', false]);
  assert.deepEqual([refused.kind, isChargePlacement(refused)], ['refused', false]);
});

// ── T4 · ONE TRIP NAME, READ (ruling 1.1) ────────────────────────────────────

const read = (text: string) => readTripName(text);
const days = (text: string): readonly [string, string, string] => {
  const r = read(text);
  return r.ok ? [r.place, r.startsOn, r.endsOn] : assert.fail(`refused: ${r.why}`);
};

test('T4 a Trip Name is read in its three shapes, the dash with or without spaces, the month in any case — the place before the LAST " (" by the stay’s own place rule, a first day with no year taking the last day’s, or the year before', () => {
  assert.deepEqual(days('Pine Cove, Lake District, Norland (April 2 - 6, 2028)'), ['Pine Cove, Lake District, Norland', '2028-04-02', '2028-04-06']);
  assert.deepEqual(days('  Pine   Cove  (april 2-6, 2028) '), ['Pine Cove', '2028-04-02', '2028-04-06'], 'trimmed, runs of spaces one, the dash bare, the month in small letters');
  assert.deepEqual(days('Pine Cove (APRIL 2 -6, 2028)'), ['Pine Cove', '2028-04-02', '2028-04-06']);
  assert.deepEqual(days('Pine Cove (April 28 - May 3, 2028)'), ['Pine Cove', '2028-04-28', '2028-05-03'], 'Month D - Month D, YYYY');
  assert.deepEqual(days('Pine Cove (December 28, 2027 - January 3, 2028)'), ['Pine Cove', '2027-12-28', '2028-01-03'], 'Month D, YYYY - Month D, YYYY');
  // The year rule: a first day with no year takes the last day's — or the year before, when its month comes after the last day's.
  assert.deepEqual(days('Pine Cove (December 28 - January 3, 2028)'), ['Pine Cove', '2027-12-28', '2028-01-03']);
  assert.deepEqual(days('Pine Cove (March 30 - April 2, 2028)'), ['Pine Cove', '2028-03-30', '2028-04-02']);
  assert.deepEqual(days('Pine Cove (May 9 - May 9, 2028)'), ['Pine Cove', '2028-05-09', '2028-05-09'], 'a one-day trip');
  // The place is what stands before the LAST " (" — a parenthesis inside it is its own.
  assert.deepEqual(days('Old Mill (East), Lake District, Norland (April 2 - 6, 2028)'), ['Old Mill (East), Lake District, Norland', '2028-04-02', '2028-04-06']);
});

// ── T5 · A TRIP NAME REFUSED, BY NAME (ruling 1.1) ───────────────────────────

test('T5 a Trip Name that is not one is refused by name — no dates in parentheses, a fourth shape, a word that is not a month, a day that is not one, a last day before the first, the stay’s own place rule — and nothing is guessed: "???" is no day', () => {
  const why = (text: string): string => { const r = read(text); return r.ok ? assert.fail(`read: ${text}`) : r.why; };
  assert.equal(TRIP_NO_DATES_WORDS, 'no dates in parentheses after the place');
  assert.equal(why('Pine Cove'), TRIP_NO_DATES_WORDS);
  assert.equal(why('Pine Cove (April 2 - 6, 2028) and more'), TRIP_NO_DATES_WORDS, 'the closing parenthesis ends the text');
  assert.equal(why('(April 2 - 6, 2028)'), TRIP_NO_DATES_WORDS, 'no place before the parenthesis');
  for (const dates of ['April 2, 2028', 'April 2 - ???', '??? - 6, 2028', 'April 2, 2028 - 6, 2028', '2 April - 6, 2028', 'April 2 - 6 2028', 'April 2 - 6, 28', 'April 2 - May 3 - 6, 2028']) {
    assert.equal(why(`Pine Cove (${dates})`), tripDatesWords(dates), dates);
  }
  assert.equal(tripDatesWords('April 2 - ???'), '"April 2 - ???" is not "Month D - Month D, YYYY"');
  assert.equal(why('Pine Cove (Aprl 2 - 6, 2028)'), tripMonthWords('Aprl'));
  assert.equal(why('Pine Cove (April 28 - Mai 3, 2028)'), tripMonthWords('Mai'));
  assert.equal(tripMonthWords('Mai'), '"Mai" is not a month');
  assert.equal(why('Pine Cove (February 30 - March 2, 2028)'), tripDayWords('2028-02-30'));
  assert.equal(why('Pine Cove (April 2 - 31, 2028)'), tripDayWords('2028-04-31'));
  assert.equal(tripDayWords('2028-04-31'), '2028-04-31 is not a day');
  assert.equal(why('Pine Cove (April 6 - 2, 2028)'), tripBackwardsWords('2028-04-06', '2028-04-02'));
  assert.equal(why('Pine Cove (December 28, 2028 - January 3, 2028)'), tripBackwardsWords('2028-12-28', '2028-01-03'));
  assert.equal(tripBackwardsWords('2028-04-06', '2028-04-02'), 'its last day 2028-04-02 is before its first 2028-04-06');
  // The place, by stay.ts stayInput's own rule — its message, after "the place — ".
  assert.equal(why(`${'x'.repeat(81)} (April 2 - 6, 2028)`), 'the place — at most 80 characters (81 given)');
  assert.equal(why('Pine\u0001Cove (April 2 - 6, 2028)'), 'the place — control characters are not a place');
});

// ── T6 · THE PASTE'S TRIPS — removed by ROWPLACE-01 (Alex, 2026-11-30) ───────
// "THE SHEET WRITES NO TRIP": tripName.ts tripsOf (the paste's distinct names, THE SHARED DAY) is gone, and T6 — its test — went with it. A row's
// Trip Name is that row's own place now (pasteRows.ts tripPlaceOf — rowplace01.test.ts PART 3).

// ── T7 · EACH TRIP AGAINST THE STAYS — removed by ROWPLACE-01 (Alex, 2026-11-30) ──
// tripName.ts tripAddsOf (each trip standing, meeting a stay, or added) and the trips' words are gone, and T7 — their test — went with them.

// ── T8 · THE PASTE READS THE TRIP NAME (ruling 1.2) ──────────────────────────

const HEADS_WITH_TRIP = [...PASTE_READ_HEADS, PASTE_TRIP_HEAD] as const;
const pasteText = (heads: readonly string[], rows: readonly Readonly<Record<string, string>>[]): string =>
  [heads.join(TAB), ...rows.map((typed) => heads.map((head) => typed[head] ?? '').join(TAB))].join('\n');

test('T8 (re-pointed by ROWPLACE-01 (2026-11-30) — each row keeps its Trip Name; until then the paste read the column as its trips, the distinct cells in the paste’s order) the paste keeps each row’s Trip Name as typed, cleaned — \'\' for a blank cell and for a paste with no such column; a known head, never "not one of the sheet’s columns"; twice is refused', () => {
  assert.equal(PASTE_TRIP_HEAD, 'Trip Name');
  assert.equal((PASTE_WORKED_OUT_HEADS as readonly string[]).includes(PASTE_TRIP_HEAD), false, 'no longer worked out by the app');
  const typed = { ...LANTERN } as Record<string, string>;
  const text = pasteText(HEADS_WITH_TRIP, [
    { ...typed, 'Trip Name': 'Pine Cove (April 2 - 9, 2028)' },
    {},
    { ...typed, 'Trip Name': '  Ridge   Camp (April 9 - 12, 2028) ' },
    { ...typed, 'Trip Name': 'Pine Cove (April 2 - 9, 2028)' },
    { ...typed },
    { 'Trip Name': 'Shell Bay (April 12, 2028 - ???)' },
  ]);
  const pasted = readPaste(text);
  assert.ok(pasted.ok, pasted.ok ? '' : pasted.words);
  assert.deepEqual(pasted.value.rows.map((r) => r.typed.trip), ['Pine Cove (April 2 - 9, 2028)', 'Ridge Camp (April 9 - 12, 2028)', 'Pine Cove (April 2 - 9, 2028)', '', 'Shell Bay (April 12, 2028 - ???)'], 'each row its own, cleaned'); assert.equal('trips' in pasted.value, false, 'no list of the paste’s trips'); // ROWPLACE-01 (2026-11-30): `pasted.value.trips` — the three distinct names — until then
  assert.deepEqual([pasted.value.unknown, pasted.value.workedOut], [[], []]);
  assert.equal(notReadLines(pasted.value).some((line) => line.includes(PASTE_TRIP_HEAD)), false, 'the Trip Name is read — no line names it as not read');
  assert.equal(pasted.value.rows.length, 5, 'the blank row is skipped; a row with only its Trip Name is a row');
  // The head word by the paste's own rule: case and spacing aside.
  const lower = readPaste(pasteText([...PASTE_READ_HEADS, '  trip   NAME '], [{ ...typed, '  trip   NAME ': 'Pine Cove (April 2 - 9, 2028)' }]));
  assert.ok(lower.ok && lower.value.rows.length === 1 && lower.value.rows[0].typed.trip === 'Pine Cove (April 2 - 9, 2028)'); // ROWPLACE-01 (2026-11-30): the row's own — `lower.value.trips` until then
  // No Trip Name column: every row's Trip Name blank. ROWPLACE-01 (2026-11-30): `pasteOf(LANTERN).trips` — no trips — until then.
  assert.deepEqual(pasteOf(LANTERN).rows.map((r) => r.typed.trip), pasteOf(LANTERN).rows.map(() => ''));
  // Twice: refused, as a read head twice is.
  const twice = readPaste(pasteText([...HEADS_WITH_TRIP, PASTE_TRIP_HEAD], [{ ...typed }]));
  assert.deepEqual(twice, { ok: false, words: headTwiceWords(PASTE_TRIP_HEAD) });
  assert.equal(headTwiceWords(PASTE_TRIP_HEAD), 'the header row has "Trip Name" twice');
});

// ── T9 · THE SAVE WRITES THE TRIPS FIRST — removed by ROWPLACE-01 (Alex, 2026-11-30) ──
// pasteSave.ts's step 'stay', the writer addStay, PasteTripWrite, the trips' outcomes, tripOutcomeWords and the button's trip count are gone, and
// T9 — their test — went with them. A new one-off carries its row's own place in its create (rowplace01.test.ts PART 3).

// ── T10 · THE LEAF'S TRIPS — removed by ROWPLACE-01 (Alex, 2026-11-30) ─────────
// PasteRows.tsx's stays read, createStay, addStay, tripsOf / tripAddsOf / tripWrites, the runner's trips and the trips' block are gone, and T10 —
// their test — went with them; the save runs when there are writes (rowplace01.test.ts PART 3 pins the leaf as it stands).

// ── T11 · NO FOLD (ruling 2.1) ───────────────────────────────────────────────

test('T11 no fold export is left in ledger.ts — the TIMEDAY-01 block is deleted, a dated note where it stood — and the section passes its own class alone: every view draws the thirty columns (SHEET-03 (2026-11-29); twenty-six since SHEET-02 (2026-11-29); twenty-five until then)', () => {
  for (const name of ['DAY_FOLD_COLUMNS', 'isOneDay', 'DAY_FOLD_CLASS', 'dayFoldClass', 'dayFoldCount', 'dayPlaceWords']) {
    assert.equal(name in ledgerRule, false, `${name} is no export`);
    assert.doesNotMatch(code(SHEET_RULES), new RegExp(`\\b${name}\\b`), `${name} is typed nowhere in the rule file's code`);
    assert.doesNotMatch(code(SECTION), new RegExp(`\\b${name}\\b`), `${name} is read nowhere in the section`);
  }
  assert.match(comments(SHEET_RULES), /SHEET-01 \(Alex, 2026-11-28\): THE DAY VIEW FOLDS NOTHING — the TIMEDAY-01 block stood here/);
  assert.doesNotMatch(comments(SHEET_RULES), /── TIMEDAY-01/, 'its heading went with it');
  const s = code(SECTION);
  assert.match(s, /<section className="space-y-1\.5 \[&_div:has\(>\[data-ledger-table\]\)\]:max-h-\[calc\(100dvh-var\(--fr-head\)-var\(--fr-band\)-3\.5rem\)\] \[&_div:has\(>\[data-ledger-table\]\)\]:overflow-y-auto" data-ledger>/, 'its own class — a plain literal, handed no period'); // FRAME-01 (2026-12-29): re-pointed — the box's height is the window less the frame's header and band, by the stylesheet's own two measures, and 3.5rem; the window less 8rem until then
  assert.doesNotMatch(s, /:hidden|data-ledger-day-place/, 'no class takes a column off the screen; no place line above the table');
  assert.equal(LEDGER_COLUMNS.length, 38); // VIA-01 (2026-11-30): BOOKED VIA and its tag after INSTAGRAM TAG — 30 until then · SHEET-03 (2026-11-29): COVERS FROM, COVERS TO, DAYS and DAILY COST in, after BUDGET — 26 until then · SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY in, PLANNED MIN and LOGGED MIN out — 25 until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
});

// ── T12 · NOTHING UNDER THE TABLE (ruling 2.2) ───────────────────────────────

/** The rule file's exports only the deleted notes and summary called — they stay in ledger.ts, with their tests; the page stops calling them. */
const UNCALLED = [
  'BY_WORDS', 'EVERY_BOOK_WORDS', 'GROUP_KEYS', 'GROUP_WORDS', 'SUMMARY_HEAD_WORDS', 'SUMMARY_TITLE_WORDS', 'TODAY_RULE_WORDS', 'averageStarsWords', 'daysWords', 'ledgerSummary', 'leftOutTotal', 'leftOutWords',
  'matchCoverageWords', 'noLineWords', 'noPlaceWords', 'notPlacedWords', 'notRecordedWords', 'notesCount', 'notesToggleWords', 'perDayWords', 'unplacedWords', 'varianceCoverageWords', 'hoursWords', 'loggedCoverageWords', 'plannedCoverageWords', // ROWPLACE-01 (2026-11-30): noPlaceWords — noStayWords, its words on the rows no stay covered, until then
] as const;

test('T12 the section draws no notes and no summary — nothing stands under the table; the state and the imports only they used are gone; a dated comment stands where they stood; their words stay in ledger.ts, uncalled by the page', () => {
  const s = code(SECTION);
  for (const gone of ['data-ledger-notes', 'data-ledger-said', 'data-ledger-summary', 'data-ledger-group', 'data-ledger-by', 'notesOpen', 'setNotesOpen', 'setBy', 'useState<GroupKey>', 'const groups', 'headClass as head', 'reversedLinkedWords']) {
    assert.equal(s.includes(gone), false, `${gone} — gone with the notes and the summary`);
  }
  // Nothing after the shared table but the section's end and the dated comment.
  const after = code(SECTION).slice(code(SECTION).indexOf('</DataTable>') + '</DataTable>'.length);
  assert.match(after, /^\n\s*\{\s*\}\n\s*<\/section>\n\s*\);\n\}\n\s*type OpenCell = \{ readonly key: string; readonly column: TypedColumn \};\n\s*function useCellFrame\(/, 'only the dated comment stands under the table — the section ends, and its frame hook follows it in the file'); // EDIT-01 (2026-11-28): the open cell's frame (useCellFrame) stands below the section in its file — no markup
  assert.match(comments(SECTION), /SHEET-01 \(Alex, 2026-11-28\): "just one, bad ass table … built like an excel table"\. THE NOTES stood here/);
  // The words stay, each still the rule file's export — and the page calls none.
  for (const name of UNCALLED) {
    assert.ok(name in ledgerRule, `${name} stays in ledger.ts`);
    assert.doesNotMatch(s, new RegExp(`\\b${name}\\b`), `${name} — the page calls it no more`);
  }
  assert.ok(code(SHEET_RULES).includes('export type GroupKey'), 'the summary’s key type stays too');
});

// ── T13 · THE TOTAL ROW SUMS THE MINUTES (ruling 2.2) ────────────────────────

/** A plan row — its planned minutes, no logged ones; and a recorded row — both. */
const planRow = (key: string, city: string, planned: number | null): LedgerPlanRow => ({
  ...chargeRow(MON), key, allDay: false, time: '09:00', place: { city, region: null, country: 'Norland' }, plannedMinutes: planned, went: NOT_RECORDED_WORDS,
});
const recordedRow = (id: string, city: string, planned: number | null, logged: number | null): LedgerRow => ({
  id, key: `routine:${id}:${MON}T06:00:00.000Z`, address: { kind: 'routine', id, instant: `${MON}T06:00:00.000Z` }, match: null, day: MON, time: '09:00',
  place: { city, region: null, country: 'Norland' }, book: 'Personal', location: null, segments: { entity: 'P', location: null, category: '6200', type: null, code: 'P-6200' }, coa: { account: 'P-6200', name: 'Recreation' },
  vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Kayak', rating: null, note: null, notes: null, what: null, cents: 650, budgetState: 'matched', outcome: 'done', actualCents: 690, varianceCents: 40, plannedMinutes: planned, loggedMinutes: logged, // VIA-01 (2026-11-30): booked direct — no booked via // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  endDay: MON, recurring: 'one-time', frequency: null, covers: null, // SHEET-02 (2026-11-29): END DATE its day; its plan a one-off
});

test('T13 the TOTAL row — SHEET-02 (2026-11-29): re-pointed to the minutes’ absence: its label spans LEDGER_COLUMNS.indexOf(\'account\') — every column before COA, worked out — then COA’s cell empty, then BUDGET …; no minutes sum is drawn (ledgerTotals still sums them, and no cell reads them). Until then: its label spans LEDGER_COLUMNS.indexOf(\'plannedMinutes\') — the sixteen before PLANNED MIN, worked out — then PLANNED MIN and LOGGED MIN, each ledgerTotals’ sum over the rows shown (filter a city: that city’s minutes; "—" when no row shown carries one), then COA’s cell empty, then BUDGET … NOTES', () => {
  const s = code(SECTION);
  const tfoot = s.slice(s.indexOf('<tfoot>'), s.indexOf('</tfoot>'));
  assert.ok(tfoot.includes("<th scope=\"row\" colSpan={LEDGER_COLUMNS.indexOf('account')} className={`${cell} text-left`}>{TOTAL_WORDS}</th>"), 'the span worked out, never typed'); // SHEET-02 (2026-11-29): before COA — before PLANNED MIN until then
  assert.doesNotMatch(tfoot, /colSpan=\{\d/, 'no number typed for the span');
  assert.equal(LEDGER_COLUMNS.indexOf('account'), 24); // VIA-01 (2026-11-30): BOOKED VIA and its tag before it — 19 until then · SHEET-02 (2026-11-29): indexOf('plannedMinutes') was 16 until then · PLANWHY-01 (2026-12-04): WHY before it — 21 until then // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE before it — 22 until then // SHEETGROUPS-01 (2026-12-21): twenty-four — WHY and STARS stand after COA now, in Experience; 26 until then
  assert.deepEqual([...tfoot.matchAll(/data-ledger-total-([a-z-]+)/g)].map((m) => m[1]), ['account', 'budget', 'covers-from', 'covers-to', 'days', 'daily-cost', 'actual', 'variance', 'match', 'under-over', 'what', 'why', 'notes', 'stars']); // SHEET-03 (2026-11-29): the booking's four, each an empty cell under its column, after BUDGET · SHEET-02 (2026-11-29): 'planned-minutes' and 'logged-minutes' first until then // RECWHAT-01 (2026-12-05): and a blank cell under WHAT, the row's last // SHEETGROUPS-01 (2026-12-21): Experience's four blank cells close the row — WHAT, WHY, NOTES, STARS; 'notes', 'what' until then
  assert.doesNotMatch(tfoot, /data-ledger-total-(?:planned|logged)-minutes|minutesCellWords/, 'no minutes sum drawn'); // SHEET-02 (2026-11-29): the two sums, each minutesCellWords of its total, until then
  assert.match(tfoot, /<td className=\{withGroupLine\('account', cell\)\} data-ledger-total-account \/>/, 'COA’s cell, empty — with the Financials’ line, the group’s first'); // SHEETGROUPS-01 (2026-12-21): COA's cell starts the Financials and carries its line (withGroupLine); className={cell} until then
  assert.equal(LEDGER_COLUMNS.indexOf('account') + [...tfoot.slice(0, tfoot.indexOf('</tr>')).matchAll(/<td\b/g)].length, LEDGER_COLUMNS.length, 'the label and its cells fill the twenty-six'); // SHEET-02 (2026-11-29): from PLANNED MIN, the twenty-five, until then · ROW-02 (2026-11-30) (PART 3): the TOTAL row's own cells — the line under it is a row of its own (the whole tfoot until then)
  assert.match(s, /const shown = sortRows\(applyColumnFilters\(rows, filters\), sort\);\n\s*const totals = ledgerTotals\(shown\);/, 'the totals are the rows shown’s');
  // The sums, over the rows shown — by any filter. SHEET-02 (2026-11-29): ledgerTotals still sums both; no cell draws them now.
  const rows: readonly LedgerSheetRow[] = [planRow('a', 'Pine Cove', 30), recordedRow('b', 'Pine Cove', 45, 20), planRow('c', 'Ridge Camp', 60), recordedRow('d', 'Ridge Camp', null, 50), planRow('e', 'Ridge Camp', null)];
  const all = ledgerTotals(rows);
  assert.deepEqual([all.plannedMinutes, all.loggedMinutes], [135, 70], 'every row shown: the planned and the logged, each summed where a row carries one');
  const pine = ledgerTotals(applyColumnFilters(rows, { ...NO_COLUMN_FILTERS, city: { dropped: ['Ridge Camp'] } }));
  assert.deepEqual([pine.plannedMinutes, pine.loggedMinutes], [75, 20], 'filter a city: that city’s minutes');
  const none = ledgerTotals([planRow('e', 'Ridge Camp', null)]);
  assert.deepEqual([minutesCellWords(none.plannedMinutes), minutesCellWords(none.loggedMinutes)], [BLANK, BLANK], '"—" when no row shown carries one');
});

// ── T14 · /time IS THE TABLE (rulings 2.3, 2.4) ──────────────────────────────

test('T14 /time mounts LedgerSection alone — the journal tables imported and mounted nowhere there, kept as files; its dated paragraph says why; the law’s TIME_MOUNTS is the ledger alone and its container check wants the ledger', () => {
  const page = code(TIME_PAGE);
  const box = page.slice(page.indexOf('data-tool-page="Time"'), page.indexOf('</OperationsEntityProvider>'));
  assert.deepEqual([...box.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['LedgerSection']);
  assert.doesNotMatch(page, /MorningJournalTable|EveningJournalTable/);
  assert.match(comments(TIME_PAGE), /SHEET-01 \(Alex, 2026-11-28\) — THE PAGE IS THE TABLE\. "we dont want this on here\n \* either!" — of the summary under the sheet and the two journals\./);
  assert.match(comments(TIME_PAGE), /journal is still written on the day card, on the\n \* home page \(\/home\)/);
  for (const table of ['MorningJournalTable', 'EveningJournalTable']) {
    assert.match(code(`src/components/workbench/operations/journal/${table}.tsx`), new RegExp(`export default function ${table}\\(\\)`), `${table} is kept`);
  }
  const law = code(LAW);
  assert.match(law, /const TIME_MOUNTS = \['<LedgerSection \/>'\];/);
  assert.match(law, /if \(timeMounts\.join\(' '\) !== 'LedgerSection'\) twoListsFail\(`\$\{TIME_PAGE\} mounts \[\$\{timeMounts\.join\(' '\)\}\] in the Time container — the page is the table: exactly the task ledger, nothing else \(SHEET-01, 2026-11-28; the two journal tables beside it until then — HOME-01;/);
  assert.match(comments(LAW), /SHEET-01 \(Alex, 2026-11-28\): the page is the table — the task ledger alone; the morning and the evening journal tables after it until then \(HOME-01\)/);
  assert.equal(linesOf(LAW).length, 11254, 'the law edited in place');
});

// ── T15 · THE REGISTRY'S TIME ROW (ruling 2.5) ───────────────────────────────

test('T15 the registry’s Time row: LIVE with its four beats; the customer line verbatim; no journal cite; the hours the TOTAL row’s two sums (SHEET-02 (2026-11-29): re-pointed — the minutes’ three cites left the citation with their column); every re-cited line holds what it names; the dated note on the slug line; the file’s line count unchanged', () => {
  const time = TOOL_REGISTRY.find((t) => t.name === 'Time');
  assert.ok(time);
  assert.deepEqual([time.status, time.beats, time.home, time.why], ['LIVE', { discover: true, decide: true, commit: true, record: true }, '/time', undefined]);
  assert.equal(time.customer, 'You can see every stop you logged, day by day — what each cost — filter and export them; the day itself is entered on the home dashboard.'); // SHEET-02 (2026-11-29): the line names no minutes — "how long it took against its plan, and where the hours went over any period" until then
  assert.doesNotMatch(time.citation, /journalReads|MorningJournalTable|EveningJournalTable|JournalDayTable|SUMMARY_HEAD_WORDS|their coverage said at|PLANNED HOURS · LOGGED HOURS — the summary/, 'no journal read, no journal table, no summary cite');
  assert.match(time.citation, /decide: src\/app\/api\/operations\/journal\/route\.ts:61 \(PUT/, 'decide stands: the journal’s PUT from the day card');
  const cited = (re: RegExp): number => { const m = time.citation.match(re); if (m === null) return assert.fail(`the citation names ${re}`); return Number(m[1]); };
  const at = (file: string, n: number): string => linesOf(file)[n - 1] ?? '';
  assert.match(at('src/components/workbench/operations/ledger/ledgerReads.ts', cited(/ledger\/ledgerReads\.ts:(\d+)/)), /readJson\(`\/api\/operations\/ledger\?/);
  // SHEET-02 (2026-11-29) (Alex — "not sure that mins logged, mins planned is honestly needed"): the minutes left the sheet, and their three cites the citation — LedgerSection.tsx (the two cells),
  // LedgerSection.tsx (the TOTAL row's two sums, PLANNED MIN · LOGGED MIN …) and ledger.ts (LEDGER_HEAD_WORDS …), each walked to its line here until then.
  assert.doesNotMatch(time.citation, /\(the two cells\)|the TOTAL row's two sums|ledger\.ts:\d+ \(LEDGER_HEAD_WORDS|PLANNED MIN|LOGGED MIN/, 'no minutes cite stands');
  assert.match(code(REGISTRY), /slug: 'time', status: 'LIVE', beats: ALL, home: '\/time',/);
  assert.match(comments(REGISTRY), /SHEET-01 \(Alex, 2026-11-28\): the page is the table — the journal's read and its two tables leave the citation/);
  assert.equal(linesOf(REGISTRY).length, 761, 'no line added or removed — Landing.tsx cites lines of this file');
});

// ── PART 3 — "+ EXPENSE" IS THE SHEET'S BLANK ROW ────────────────────────────

const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const TABLE = 'src/components/table/DataTable.tsx';
const rx = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A row as he types it — Monday at nine, past; every box the rule requires, and none of the four new ones. */
const ROW: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '09:00', name: 'Kayak', coa: '6200', book: 'P' };
const readRow = (boxes: Partial<ExpenseDraft>) => expenseInput({ ...ROW, ...boxes }, NBO, NOW);
const valueOf = (boxes: Partial<ExpenseDraft>) => {
  const read = readRow(boxes);
  if (!read.ok) return assert.fail(`refused on ${read.field}: ${read.message}`);
  return read.value;
};
const refusedOn = (boxes: Partial<ExpenseDraft>): readonly [ExpenseField, string] => {
  const read = readRow(boxes);
  if (read.ok) return assert.fail(`read: ${JSON.stringify(boxes)}`);
  return [read.field, read.message];
};

// ── T16 · THE BOXES ARE THE SHEET'S HEAD WORDS (ruling 3.2) ──────────────────

test('T16 EXPENSE_FIELDS are fourteen boxes in the sheet’s order (SHEET-02 (2026-11-29): LOGGED MIN left with its column — fifteen until then; ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY joined after END TIME), each worded by its own column’s head word (headWordOf) — none typed; the draft gained END, INSTAGRAM TAG and NOTES, each blank in EMPTY_EXPENSE', () => {
  assert.deepEqual(EXPENSE_FIELDS, ['day', 'time', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'coa', 'book', 'name', 'note', 'vendor', 'tag', 'via', 'viaTag', 'why', 'stars', 'amount', 'coversFrom', 'coversTo', 'actual', 'notes', 'what']); // RECWHAT-01 (2026-12-05): 'what' after 'notes' — twenty-six boxes · VIA-01 (2026-11-30): BOOKED VIA and BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY after END TIME — the row's own place · SHEET-03 (2026-11-29) (PART 1): COVERS FROM and COVERS TO after BUDGET · SHEET-02 (2026-11-29) (PART 2): END DATE after START TIME · SHEET-02 (2026-11-29): 'logged' after 'stars' until then · PLANWHY-01 (2026-12-04): 'why' after 'viaTag'
  const COLUMN_OF = {
    day: 'date', time: 'start', endDate: 'endDate', /* SHEET-02 (2026-11-29) (PART 2) */ end: 'end', city: 'city', region: 'region', country: 'country', /* ROWPLACE-01 (2026-11-30) */ location: 'location', recurring: 'recurring', frequency: 'frequency', /* SHEET-02 (2026-11-29) (PART 3) */ coa: 'accountName', book: 'book', name: 'subAccountName', note: 'description', vendor: 'vendor', tag: 'instagramTag', via: 'bookedVia', viaTag: 'bookedViaTag', /* VIA-01 (2026-11-30) */ why: 'why', /* PLANWHY-01 (2026-12-04) */
    stars: 'stars', amount: 'budget', coversFrom: 'coversFrom', coversTo: 'coversTo', /* SHEET-03 (2026-11-29) */ actual: 'actual', notes: 'notes', what: 'what', /* RECWHAT-01 (2026-12-05) */ // SHEET-02 (2026-11-29): logged → loggedMinutes stood here
  } as const satisfies Record<ExpenseField, LedgerColumn>;
  for (const field of EXPENSE_FIELDS) assert.equal(EXPENSE_FIELD_WORDS[field], headWordOf(COLUMN_OF[field]), field);
  assert.deepEqual(EXPENSE_FIELDS.map((f) => EXPENSE_FIELD_WORDS[f]), /* SHEET-02 (2026-11-29) (PART 3): RECURRING and FREQUENCY after LOCATION */ ['Start Date', 'Start Time', 'End Date', 'End Time', 'City', 'State / Province', 'Country', 'Location Context', 'Recurrence', 'Frequency', 'Category', 'Entity', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Purpose', 'Rating', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Actual Cost', 'Reflection', 'Description']); /* RECWHAT-01 (2026-12-05): WHAT after NOTES — its own column's head word · VIA-01 (2026-11-30): BOOKED VIA and BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY after END TIME */ // SHEET-03 (2026-11-29) (PART 1): COVERS FROM and COVERS TO after BUDGET · SHEET-02 (2026-11-29) (PART 2): END DATE's box after START TIME's · SHEET-02 (2026-11-29): each its column's head word as it reads now — DATE, START, END and LOGGED MIN until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const at = EXPENSE_FIELDS.map((f) => LEDGER_COLUMNS.indexOf(COLUMN_OF[f]));
  assert.ok(at.every((i) => i >= 0) && new Set(at).size === at.length, 'each box under a column of its own — the blank row draws them in LEDGER_COLUMNS’ order (ExpenseForm.tsx :286)'); // SHEETGROUPS-01 (2026-12-21): the row's map draws the boxes in the groups' order; EXPENSE_FIELDS keeps its own order, which no code reads (its type alone is read) — assert.deepEqual(at, [...at].sort(…)), 'the boxes run left to right as the sheet’s columns do', until then
  const words = code(SHEET_RULES).match(/^export const EXPENSE_FIELD_WORDS: Readonly<Record<ExpenseField, string>> = \{[^\n]*\};/m)?.[0] ?? assert.fail('EXPENSE_FIELD_WORDS on its one line');
  assert.equal(countOf(words, /headWordOf\('\w+'\)/g), EXPENSE_FIELDS.length);
  assert.doesNotMatch(words, /'[A-Z]/, 'no head word typed');
  for (const box of ['end', 'tag', 'notes', 'city', 'region', 'country'] as const) assert.equal(EMPTY_EXPENSE[box], '', `${box}: blank`); // SHEET-02 (2026-11-29): 'logged' too until then · ROWPLACE-01 (2026-11-30): and the three place boxes
});

// ── T17 · END (ruling 3.2) ───────────────────────────────────────────────────

test('T17 END, read after ITEMS: blank is none; typed with no START, refused — a charge has no clock; not HH:MM, timeTypedWords; at START, refused; else the minutes START to END, across midnight, by minutesFromTo — the one arithmetic', () => {
  assert.equal(END_NEEDS_START_WORDS, 'End Time needs a Start Time — with no Start Time this is a charge on its date, and a charge has no clock'); // SHEET-02 (2026-11-29): the boxes read by their head words — 'END needs a START — with no START …' until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(END_AT_START_WORDS, 'End Time is Start Time — give the stop a length, or leave End Time blank'); // SHEET-02 (2026-11-29): the boxes read by their head words — 'END is START — … leave END blank' until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(valueOf({}).minutes, null);
  assert.equal(valueOf({ end: '   ' }).minutes, null, 'spaces are blank');
  assert.deepEqual(refusedOn({ time: '', end: '10:00' }), ['end', END_NEEDS_START_WORDS]);
  for (const typed of ['9:30', '24:00', '10:60', 'noon', '10.30']) assert.deepEqual(refusedOn({ end: typed }), ['end', timeTypedWords(typed)], typed);
  assert.deepEqual(refusedOn({ end: '09:00' }), ['end', END_AT_START_WORDS]);
  assert.equal(valueOf({ end: '10:30' }).minutes, 90);
  assert.equal(valueOf({ time: '22:30', end: '01:15' }).minutes, 165, 'across midnight');
  assert.equal(valueOf({ end: '08:59' }).minutes, 1439, 'a minute short of a day');
  assert.deepEqual([minutesFromTo('09:00', '10:30'), minutesFromTo('22:30', '01:15'), minutesFromTo('09:00', '09:00'), minutesFromTo('00:00', '23:59')], [90, 165, 0, 1439]);
  assert.throws(() => minutesFromTo('9:00', '10:00'), /^Error: ledger: "9:00" is not a time \(HH:MM\)$/);
  assert.equal(refusedOn({ note: 'two\u0001paddles', end: 'noon' })[0], 'note', 'ITEMS first');
  assert.equal(refusedOn({ end: 'noon', vendorName: 'Cove Kayaks', tag: 'cove kayaks' })[0], 'end', 'then END, before INSTAGRAM TAG');
});

// ── T18 · INSTAGRAM TAG (ruling 3.2) ─────────────────────────────────────────

test('T18 INSTAGRAM TAG, read after END: blank is none; typed with no VENDOR, refused — the tag is the vendor’s; else planVendor.ts readInstagramTag, its words — for a vendor of the book and for a new name alike', () => {
  assert.equal(TAG_NEEDS_VENDOR_WORDS, "a Vendor Instagram is the vendor's — pick a Vendor or name a new one"); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then; 'a', as the new name is said, where 'an' stood
  assert.equal(valueOf({ vendorName: 'Cove Kayaks' }).tag, null);
  assert.deepEqual(refusedOn({ tag: '@cove.kayaks' }), ['tag', TAG_NEEDS_VENDOR_WORDS]);
  for (const vendor of [{ vendorId: 'vendor-cove' }, { vendorName: 'Cove Kayaks' }]) {
    assert.equal(valueOf({ ...vendor, tag: '@cove.kayaks' }).tag, 'cove.kayaks', 'the @ is the handle’s mark');
    assert.equal(valueOf({ ...vendor, tag: ' cove_kayaks ' }).tag, 'cove_kayaks');
    for (const bad of ['cove kayaks', '@cove-kayaks', 'c'.repeat(31)]) {
      const read = readInstagramTag(bad);
      if (read.ok) return assert.fail(`${bad} read`);
      assert.match(read.message, new RegExp(`^${rx(INSTAGRAM_TAG_WORDS)} — `));
      assert.deepEqual(refusedOn({ ...vendor, tag: bad }), ['tag', read.message], bad);
    }
  }
  assert.equal(refusedOn({ vendorName: 'Cove Kayaks', tag: 'cove kayaks', notes: 'calm\u0007water' })[0], 'tag', 'before NOTES');
});

// ── T19 · NOTES (ruling 3.2) ─────────────────────────────────────────────────

test('T19 NOTES, read after INSTAGRAM TAG: trimmed, its spaces one; for a charge, chargeFieldWords(\'notes\') — the sentence names START; ahead, aheadFieldWords(\'notes\'); then the record form’s own reading — a control character, then longer than NOTES_MAX', () => {
  assert.equal(valueOf({}).notes, null);
  assert.equal(valueOf({ notes: '  calm   water\tall day ' }).notes, 'calm water all day');
  assert.deepEqual(refusedOn({ time: '', notes: 'calm water' }), ['notes', chargeFieldWords('notes')]);
  assert.equal(chargeFieldWords('notes'), "Reflection is the record's, and with no Start Time this is a charge on its date — it takes no record; give it a Start Time, or leave this blank"); // SHEET-02 (2026-11-29): the box's word is START TIME — START until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(refusedOn({ day: WED, notes: 'calm water' }), ['notes', aheadFieldWords('notes')]);
  assert.equal(aheadFieldWords('notes'), "Reflection is the record's, and this stop is still ahead — leave it blank, and record it on its row once its time has come"); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(refusedOn({ notes: 'calm\u0007water' }), ['notes', NOTES_CONTROL_WORDS]);
  assert.deepEqual(refusedOn({ notes: 'w'.repeat(NOTES_MAX + 1) }), ['notes', NOTES_LONG_WORDS]);
  assert.deepEqual(refusedOn({ notes: `\u0007${'w'.repeat(NOTES_MAX + 1)}` }), ['notes', NOTES_CONTROL_WORDS], 'controls before length');
  assert.equal(valueOf({ notes: 'w'.repeat(NOTES_MAX) }).notes, 'w'.repeat(NOTES_MAX), 'NOTES_MAX itself is read');
  // SHEET-02 (2026-11-29): NOTES was read before LOGGED MIN here (a NOTES refusal named first) — LOGGED MIN left the rule with its column.
});

// ── T20 · LOGGED MIN (ruling 3.2) ────────────────────────────────────────────

test('T20 LOGGED MIN — SHEET-02 (2026-11-29): re-pointed to its absence: the blank row has no LOGGED MIN box — the rule reads none, the value carries none, and the record it writes says no minutes; the record form keeps its own reading and word (MINUTES_RANGE_WORDS). Until then: read last — blank none; a charge and ahead refused by name; not a whole number, minutesTypedWords; above MINUTES_MAX, MINUTES_RANGE_WORDS', () => {
  assert.ok(!(EXPENSE_FIELDS as readonly string[]).includes('logged'), 'no box');
  assert.ok(!('logged' in EMPTY_EXPENSE), 'the draft holds no minutes box');
  assert.ok(!('logged' in valueOf({})), 'the value carries no minutes');
  assert.equal(recordBody(valueOf({}), 'line-kayak').actual_minutes, null, 'the record says no minutes');
  assert.equal(MINUTES_RANGE_WORDS, `LOGGED MIN is 0 to ${MINUTES_MAX}`, 'the record form’s range, in its own word');
});

// ── T21 · IN ORDER, AND THE RECORD CARRIES THEM (ruling 3.2) ─────────────────

test('T21 the new boxes are read after ITEMS in the ruled order — END, INSTAGRAM TAG, NOTES (SHEET-02 (2026-11-29): LOGGED MIN, fourth, left with its column) — the first bad one named; the value carries them last; recordBody carries NOTES, and says no minutes', () => {
  const bad: Partial<ExpenseDraft> = { end: '09:00', tag: 'cove kayaks', notes: 'calm\u0007water' };
  const fixed = { end: '10:30', tag: '@cove.kayaks', notes: 'calm water' } as const;
  let boxes: Partial<ExpenseDraft> = { vendorName: 'Cove Kayaks', ...bad };
  const named: ExpenseField[] = [];
  for (const box of ['end', 'tag', 'notes'] as const) {
    named.push(refusedOn(boxes)[0]);
    boxes = { ...boxes, [box]: fixed[box] };
  }
  assert.deepEqual(named, ['end', 'tag', 'notes']); // SHEET-02 (2026-11-29): 'logged' fourth until then
  assert.equal(refusedOn({ vendorName: 'Cove Kayaks', ...bad, note: 'two\u0001paddles' })[0], 'note', 'ITEMS before all four');
  const v = valueOf({ vendorName: 'Cove Kayaks', ...fixed, actual: '7.50', stars: '4', note: 'two paddles' });
  assert.deepEqual(Object.keys(v).slice(-14), ['minutes', 'tag', 'via', 'viaTag', 'why', 'notes', 'what', 'endDate', 'rule', 'covers', 'place', 'until', 'share', 'lineItems']); // VIA-01 (2026-11-30): the booked via and its tag after the vendor's tag — slice(-10) until then · ROWPLACE-01 (2026-11-30): and the row's own place, last — slice(-6), ending on 'covers', until then · SHEET-03 (2026-11-29) (PART 1): and the booking's days, last · SHEET-02 (2026-11-29) (PART 3): and the rule, last · SHEET-02 (2026-11-29) (PART 2): the day it ends, last · SHEET-02 (2026-11-29): 'logged' last until then · RECUR-01 (2026-11-30): and a recurring row's last day, last — slice(-7), ending on 'place', until then · RECUR-02 (2026-12-01): and a recurring row's share within its COVERS, last — slice(-8), ending on 'until', until then · ITEMS-01 (2026-12-01): and a recurring row's own line ITEMS, last — slice(-9), ending on 'share', until then · PLANWHY-01 (2026-12-04): 'why' after 'viaTag' · PLANWHY-01 (2026-12-04): and the why after the booked via's tag — slice(-12) until then // RECWHAT-01 (2026-12-05): and the what after the notes — slice(-13) until then
  assert.deepEqual([v.minutes, v.tag, v.notes], [90, 'cove.kayaks', 'calm water']);
  assert.deepEqual(recordBody(v, 'line-kayak'), {
    kind: 'routine_line', id: 'line-kayak', instant: v.instant, outcome: 'done', done_at: v.instant, actual_cents: 750, rating: 4, note: 'two paddles', notes: 'calm water', what: null, actual_minutes: null, // RECWHAT-01 (2026-12-05): the body says its what, after its notes — null, none typed
  }); // SHEET-02 (2026-11-29): the record says no minutes — 75, LOGGED MIN typed, until then
  const bare = valueOf({});
  assert.deepEqual(recordBody(bare, 'line-kayak'), {
    kind: 'routine_line', id: 'line-kayak', instant: bare.instant, outcome: 'done', done_at: bare.instant, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, // RECWHAT-01 (2026-12-05): the body says its what, after its notes — null, none typed
  }, 'none typed: null and null');
});

// ── T22 · THE EIGHT STEPS (ruling 3.2) ───────────────────────────────────────

test('T22 (re-pointed by ROWPLACE-01 (2026-11-30) — seven: the trip’s step, first, is gone) the writes are eight steps — the trip first, END’s minutes after the line, the tag after the vendor; a tag that stands is said in its own words — the same handle, or the one the vendor carries; every step after a failure, not tried', () => {
  assert.deepEqual(EXPENSE_STEPS, ['stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'tag', 'viaTag', 'record']); // VIA-01 (2026-11-30): nine — the booked via added after the vendor, its tag after the vendor’s · ROWPLACE-01 (2026-11-30): 'trip' first until then
  assert.deepEqual([STEP_WORDS.minutes, STEP_WORDS.tag], ["the stop's End Time", "the vendor's Instagram tag"]); assert.equal('trip' in STEP_WORDS, false); // ROWPLACE-01 (2026-11-30): STEP_WORDS.trip, 'the trip — the place of every row on its days', first until then // SHEET-02 (2026-11-29): END read by its head word — "the stop's END" until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(TAG_STANDS_WORDS('cove.paddles'), 'not written — the vendor already carries @cove.paddles');
  assert.equal(TAG_SAME_WORDS('cove.kayaks'), "@cove.kayaks — already the vendor's");
  assert.equal(outcomeWords({ step: 'tag', state: 'stands', words: TAG_SAME_WORDS('cove.kayaks') }), "the vendor's Instagram tag — @cove.kayaks — already the vendor's");
  assert.equal(outcomeWords({ step: 'tag', state: 'stands', words: TAG_STANDS_WORDS('cove.paddles') }), "the vendor's Instagram tag — not written — the vendor already carries @cove.paddles");
  assert.deepEqual(withNotTried([{ step: 'stop', state: 'failed', words: 'refused' }]).map((o) => `${o.step}:${o.state}`), // ROWPLACE-01 (2026-11-30): the trip's step failed first until then
    ['stop:failed', 'line:not tried', 'minutes:not tried', 'directory:not tried', 'viaDirectory:not tried', 'vendor:not tried', 'tag:not tried', 'viaTag:not tried', 'record:not tried']); // VIA-01 (2026-11-30): the booked via's two steps among them
});

// ── T23 · PLANNED MIN AS HE TYPES (ruling 3.2) ───────────────────────────────

test('T23 rowPlannedMinutes — PLANNED MIN as he types: START and END both HH:MM and not the same, their minutes (across midnight); else none — the sheet’s blank', () => {
  const planned = (time: string, end: string): number | null => rowPlannedMinutes({ time, end });
  assert.deepEqual([planned('09:00', '10:30'), planned('22:30', '01:15')], [90, 165]);
  for (const [time, end] of [['09:00', '09:00'], ['09:00', ''], ['', '10:30'], ['', ''], ['9:00', '10:30'], ['09:00', '10:3'], ['09:00', 'noon']] as const) {
    assert.equal(planned(time, end), null, `${time} → ${end}`);
  }
  assert.equal(minutesCellWords(planned('09:00', '')), BLANK);
  assert.equal(minutesCellWords(planned('09:00', '10:30')), minutesCellWords(90));
});

// ── T24 · THE ROW'S TRIP — removed by ROWPLACE-01 (Alex, 2026-11-30) ─────────
// rowTripInput, tripEndsBeforeWords, coveringTripWords and noTripRowWords are gone, and T24 — their test — went with them. The row's own place
// is rowPlaceInput's (rowplace01.test.ts P2-B1); TRIP_ENDS_WORDS and ROW_TRIP_FIELD_WORDS stay, ColumnBox.tsx naming the three place boxes by it (T25).

// ── T25 · THE BLANK ROW, DRAWN (ruling 3.4) ──────────────────────────────────

/** Four made-up books: one personal, two of one type (they say their names), one of a type the sheet has no word for (it says its name). */
const BOOKS: Entity[] = [
  { id: 'P', name: 'Home', entity_type: 'personal', is_default: true },
  { id: 'B1', name: 'Cove Studio', entity_type: 'sole_prop', is_default: false },
  { id: 'B2', name: 'Ridge Works', entity_type: 'sole_prop', is_default: false },
  { id: 'L', name: 'Pine Holdings', entity_type: 'llc', is_default: false },
];
const drawRow = (entities: Entity[]): string => renderToStaticMarkup(createElement('table', null, createElement('tbody', null,
  createElement(OperationsEntityContext.Provider, { value: { entities, selectedEntityId: null, setSelectedEntityId: () => undefined, selectedEntity: null } },
    createElement(ExpenseRow, { onWritten: () => undefined, close: () => undefined })))));
const cellIn = (row: string, key: LedgerColumn): string => {
  const at = row.indexOf(`data-ledger-expense-cell="${key}"`);
  assert.ok(at >= 0, `the ${key} cell`);
  return row.slice(at, row.indexOf('</td>', at));
};

test('T25 the blank row, drawn: one cell under every column, in LEDGER_COLUMNS’ order — a box under every column he types, each labelled by its word; DAY worked out as he types (SHEET-02 (2026-11-29): PLANNED MIN beside it until then); END DATE, RECURRING and FREQUENCY the sheet’s blank until saved; WENT, COA, VARIANCE, MATCH and UNDER / OVER the sheet’s blank until saved; the row beneath, one cell across the twenty-five', () => {
  const html = drawRow(BOOKS);
  const row = html.slice(html.indexOf('data-ledger-expense-form'), html.indexOf('data-ledger-expense-said'));
  const beneath = html.slice(html.indexOf('data-ledger-expense-said'));
  assert.deepEqual([...row.matchAll(/data-ledger-expense-cell="(\w+)"/g)].map((m) => m[1]), [...LEDGER_COLUMNS], 'one cell a column, in its order');
  assert.equal(countOf(row, /<td\b/g), LEDGER_COLUMNS.length);
  // A box under every column he types — the rule's own, CITY · REGION · COUNTRY among them (ROWPLACE-01, 2026-11-30: the trip's three until then) — each labelled by its word.
  assert.deepEqual([...row.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]),
    /* SHEET-02 (2026-11-29) (PART 3): RECURRING's and FREQUENCY's boxes after LOCATION's */ ['Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', ledgerRule.FREQUENCY_FIELD_WORDS.kind, 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Actual Cost', 'Description', 'Purpose', 'Reflection', 'Rating']); // VIA-01 (2026-11-30): BOOKED VIA's and its tag's boxes after INSTAGRAM TAG's · SHEET-03 (2026-11-29) (PART 1): COVERS FROM's and COVERS TO's boxes after BUDGET's · SHEET-02 (2026-11-29) (PART 2): END DATE's box after START TIME's · SHEET-02 (2026-11-29): the head words as they read now; LOGGED MIN's box gone — DATE, START and END until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three // RECWHAT-01 (2026-12-05): WHAT after NOTES · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the boxes in the seven groups' order, as the row's map draws them; the old order until then
  const words = new Set<string>([...Object.values(EXPENSE_FIELD_WORDS), ...Object.values(ROW_TRIP_FIELD_WORDS), ...Object.values(ledgerRule.FREQUENCY_FIELD_WORDS)]); // SHEET-02 (2026-11-29) (PART 3): and FREQUENCY's own fields — its box a group (FREQUENCY) of them, "how often" first
  for (const m of row.matchAll(/aria-label="([^"]+)"/g)) assert.ok(words.has(m[1]), `${m[1]} is a box’s word`);
  assert.deepEqual([...row.matchAll(/data-ledger-expense-box="(\w+)"/g)].map((m) => m[1]).sort(), [...EXPENSE_FIELDS].sort()); // ROWPLACE-01 (2026-11-30): the three are EXPENSE_FIELDS' own — `[...EXPENSE_FIELDS, 'city', 'region', 'country']` until then
  // The three place boxes are the draft's, 80 at most, named by ROW_TRIP_FIELD_WORDS (ColumnBox.tsx). ROWPLACE-01 (2026-11-30): 'No trip read yet (no DATE): the trip's three are boxes' until then.
  for (const key of ['city', 'region', 'country'] as const) assert.match(cellIn(row, key), new RegExp(`<input type="text" maxLength="80" aria-label="${ROW_TRIP_FIELD_WORDS[key]}"`));
  // DAY nothing until DATE is a day (SHEET-02 (2026-11-29): PLANNED MIN's blank beside it until then — the column is gone).
  assert.equal(cellIn(row, 'day'), 'data-ledger-expense-cell="day">');
  // The eight the rule works out once saved — SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY joined the five.
  for (const key of ['went', 'account', 'days', 'dailyCost', 'variance', 'match', 'underOver'] as const) { // SHEET-03 (2026-11-29) (PART 1): DAYS and DAILY COST joined them — worked out once saved · SHEET-02 (2026-11-29) (PART 2): END DATE has its box — the eight until then; SHEET-02 (2026-11-29) (PART 3): RECURRING and FREQUENCY theirs — the five again
    assert.match(cellIn(row, key), new RegExp(`><span title="${rx(ROW_LATER_WORDS)}" data-ledger-expense-later="true">${rx(ROW_LATER_MARK)}</span>$`), key);
  }
  assert.equal(countOf(row, /data-ledger-expense-later/g), 11); // SHEET-03 (2026-11-29) (PART 1): seven — DAYS and DAILY COST; five until then · SHEET-02 (2026-11-29) (PART 3): five — RECURRING's and FREQUENCY's boxes · SHEET-02 (2026-11-29) (PART 2): seven — END DATE's box · SHEET-02 (2026-11-29): eight — five until then // HOST-03 (2026-12-18): eleven — HOST · SPOTS · RSVP BY · INVITE: a new row hosts nothing until it is saved; seven until then
  // LOCATION: none, then the rule file's classes in its words. ENTITY: each book by its sheet word.
  const options = (cell: string): string[][] => [...cell.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(options(cellIn(row, 'location')), [['', NO_LOCATION_WORDS], ...LOCATION_CLASSES.map((c) => [c, LOCATION_WORDS[c]])]);
  assert.deepEqual(options(cellIn(row, 'book')), [['P', 'Personal'], ['B1', 'Business — Cove Studio'], ['B2', 'Business — Ridge Works'], ['L', 'Pine Holdings']]);
  assert.match(cellIn(drawRow([]), 'book'), new RegExp(`data-ledger-expense-no-book="true">${rx(NO_BOOK_WORDS)}</span>$`));
  // CATEGORY: the book's chart, in a group that carries the box's word. VENDOR: ONE typed box over the book's vendors.
  assert.match(cellIn(row, 'accountName'), /<div role="group" aria-label="Category" data-ledger-expense-box="coa"><select /); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const vendor = cellIn(row, 'vendor');
  assert.equal(countOf(vendor, /<input\b/g), 1);
  assert.doesNotMatch(vendor, /<select\b/);
  assert.match(vendor, /<input type="text" list="ledger-expense-vendors" aria-label="Vendor"[^>]*\/><datalist id="ledger-expense-vendors" data-ledger-expense-vendors="true"><\/datalist>$/); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The row beneath: one cell across the twenty-six (SHEET-02 (2026-11-29)) — save (waiting for the zone, read on mount) and cancel; nothing read yet, nothing said.
  assert.equal(countOf(beneath, /<td\b/g), 1);
  assert.match(beneath, new RegExp(`<td colSpan="${LEDGER_COLUMNS.length}" `));
  assert.match(beneath, new RegExp(`disabled="" aria-busy="false" data-ledger-expense-save="true">${rx(SAVE_EXPENSE_WORDS)}</button>`));
  assert.match(beneath, new RegExp(`data-ledger-expense-cancel="true">${rx(CANCEL_EXPENSE_WORDS)}</button>`));
  assert.doesNotMatch(beneath, /data-ledger-expense-(zone|trip|refused|outcome|landed)/);
  assert.equal(countOf(html, /<tr class="border-t border-border bg-amber-50"/g), 2, 'both rows in the light tint');
});

// ── T26 · THE FORM'S SOURCE (rulings 3.4, 3.5) ───────────────────────────────

test('T26 (re-pointed by ROWPLACE-01 (2026-11-30) — the form reads and writes no trip: no stays read, no trip step, the three place boxes the draft’s, kept after a save) the form: "+ expense" opens and shuts the row; the cells drawn from the list; the vendors by the directory’s GET and vendorsOf, the trip by readStays — both again after a save; VENDOR one of the book’s by pastedVendorOf; the writes in EXPENSE_STEPS’ order — the trip first and only on add, END’s minutes by setLineMinutes, the tag never over a standing one; nothing stored in the browser', () => {
  // "+ expense", drawn shut and open: pressed while open, outlined — no dark fill.
  const shut = renderToStaticMarkup(createElement(ExpenseOpen, { open: false, onToggle: () => undefined }));
  const open = renderToStaticMarkup(createElement(ExpenseOpen, { open: true, onToggle: () => undefined }));
  assert.match(shut, new RegExp(`aria-pressed="false" data-ledger-expense-open="true">${rx(EXPENSE_WORDS)}</button>$`));
  assert.match(open, new RegExp(`aria-pressed="true" data-ledger-expense-open="true">${rx(EXPENSE_WORDS)}</button>$`));
  assert.notEqual(shut.match(/class="([^"]+)"/)?.[1], open.match(/class="([^"]+)"/)?.[1], 'the pressed class while open');
  assert.doesNotMatch(open, /bg-brand-purple|text-white/);
  const f = code(FORM);
  assert.match(f, /export function ExpenseOpen\(\{ open, onToggle \}: \{ open: boolean; onToggle: \(\) => void \}\) \{\n\s*return <button type="button" className=\{open \? chipOn : chip\} onClick=\{onToggle\} aria-pressed=\{open\} data-ledger-expense-open>\{EXPENSE_WORDS\}<\/button>;/);
  assert.match(f, /export default function ExpenseRow\(\{ onWritten, close \}: \{ onWritten: \(day: string\) => void; close: \(\) => void \}\) \{/);
  assert.match(f, /onClick=\{close\} data-ledger-expense-cancel>/, 'cancel shuts the row');
  // The cells drawn from LEDGER_COLUMNS — never a retyped list; a case a column, in its order; a column with no case is the file's error.
  assert.ok(f.includes('{LEDGER_COLUMNS.map((key) => <td key={key} className={withGroupLine(key, `${cell} align-middle`)} data-ledger-expense-cell={key}>{cellOf(key)}</td>)}')); // SHEETGROUPS-01 (2026-12-21): each cell's class with its group's line, on the column that starts a group (ledger.ts withGroupLine); className={`${cell} align-middle`} until then
  assert.doesNotMatch(f, /data-ledger-expense-cell="/, 'no cell typed by hand');
  assert.deepEqual([...f.matchAll(/(?:^\s*|; )case '(\w+)':/gm)].map((m) => m[1]).sort(), [...LEDGER_COLUMNS].sort()); // VIA-01 (2026-11-30): BOOKED VIA's and its tag's cases stand on INSTAGRAM TAG's line, after it — the file keeps its 307 lines // SHEETGROUPS-01 (2026-12-21): a case a column, each once — the map above draws the cells in LEDGER_COLUMNS' order; the switch's own order, untouched, is not read; [...LEDGER_COLUMNS], in its order, until then
  assert.ok(f.includes('default: { const none: never = key; throw new Error(`ExpenseForm: no cell for the column ${String(none)}`); }'));
  // The reads — again after a save.
  assert.match(f, /const listed = await readJson\('\/api\/operations\/vendor-directory'\);\n\s*if \(!live\) return;\n\s*if \(!listed\.ok\) \{ setVendorsRead\(\{ kind: 'failed', words: vendorsUnreadWords\(listed\.words\) \}\); return; \}\n\s*const read = vendorsOf\(listed\.value\);/);
  assert.match(f, /setVendorsRead\(read\.ok \? \{ kind: 'read', vendors: read\.vendors \} : \{ kind: 'failed', words: vendorsUnreadWords\(read\.words\) \}\);/);
  assert.doesNotMatch(f, /useDirectory/, 'the Budget’s directory reader is read no more');
  assert.doesNotMatch(f, /readStays|setTripRead|tripRead/, 'no trip read for DATE'); // ROWPLACE-01 (2026-11-30): the trip covering DATE read by readStays — `setTripRead(…)` — until then // HANDOFF-01 (2026-11-30): and the day it was read for, and every trip — `{ kind: 'read', covering }` until then
  assert.match(f, /\}, \[reads\]\);/);
  assert.doesNotMatch(f, /\}, \[draft\.day, reads\]\);/, 'the one read left runs on `reads` alone'); // ROWPLACE-01 (2026-11-30): the trip's read ran on DATE and `reads` until then
  // DATE is set as every box is — TRIP ENDS followed it (setDay) until ROWPLACE-01 (2026-11-30).
  assert.doesNotMatch(f, /setDay|setTrip|TRIP_ENDS/, 'no TRIP ENDS, no trip boxes');
  assert.ok(f.includes('<ColumnBox column="date" value={draft.day} onChange={set(\'day\')} />')); // EDIT-01 (2026-11-28): DATE's box is ColumnBox's · ROWPLACE-01 (2026-11-30): handed set('day') — setDay, so TRIP ENDS followed it, until then
  // The save.
  const save = f.slice(f.indexOf('const save = async () => {'), f.indexOf('const onKeyDown = ('));
  assert.doesNotMatch(save, /tripRead|rowTripPlan|tripToAdd|STAY_LOADING_WORDS/, 'no trip planned before the rule'); // ROWPLACE-01 (2026-11-30): the trip's read and plan, refused on CITY, until then
  assert.equal(countOf(save, /\bcreateStay\(/g), 0, 'no trip written'); // ROWPLACE-01 (2026-11-30): one until then
  assert.doesNotMatch(save, /step: 'trip'/, 'no trip step — written, or not asked'); // ROWPLACE-01 (2026-11-30): the trip only on add or a hand-off, else not asked, until then
  assert.match(save, /if \(vendorsRead\.kind === 'reading'\) \{ refuse\(field, VENDORS_LOADING_WORDS\); return null; \}\n\s*if \(vendorsRead\.kind === 'failed'\) \{ refuse\(field, vendorsRead\.words\); return null; \}\n\s*const picked = pastedVendorOf\(typed, \{ id: draft\.book \}, vendorsRead\.vendors\);/, 'never guessed while unread'); // VIA-01 (2026-11-30): the one pick for VENDOR and BOOKED VIA — each refused on its own box
  assert.match(save, /carries: own\.instagram_tag \}/, 'what the vendor carries is the directory’s, as read'); // VIA-01 (2026-11-30): the one pick answers what the vendor — or the booked via — carries, as read
  assert.match(save, /if \(v\.minutes !== null\) \{\n\s*const timed = await setLineMinutes\(line\.value\.lineId, v\.minutes\);[\s\S]*?\} else \{\n\s*done\.push\(\{ step: 'minutes', state: 'not asked', words: '' \}\);/);
  assert.equal(countOf(save, /\bsetVendorTag\(/g), 2); // VIA-01 (2026-11-30): the vendor's tag, then the booked via's — 1 until then
  assert.match(save, /\} else if \(carries !== null\) \{\n\s*done\.push\(\{ step: 'tag', state: 'stands', words: instagramTagKey\(carries\) === instagramTagKey\(v\.tag\) \? TAG_SAME_WORDS\(v\.tag\) : TAG_STANDS_WORDS\(carries\) \}\);\n\s*\} else \{\n\s*const tagged = await setVendorTag\(onStop, v\.tag\);/, 'the tag only on a vendor that carries none');
  inOrder(save, [
    /* ROWPLACE-01 (2026-11-30): 'rowTripPlan(trip, draft.day, tripRead.stays)' first and 'createStay(' before the stop, until then */ 'pastedVendorOf(typed', 'expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date())', 'createOneOff(oneOffBody(v))', 'readOneOffLine(created.value.routineId)', // VIA-01 (2026-11-30): the draft read with the booked via picked or typed, as the vendor
    'setLineMinutes(line.value.lineId, v.minutes)', 'addVendor(v.bookId, v.vendor.name)', 'setVendor(vendorBody(v, line.value.lineId, onStop, viaOnStop))', 'setVendorTag(onStop, v.tag)', 'setStopRecord(recordBody(v, line.value.lineId))', // VIA-01 (2026-11-30): the one vendor write carries the booked via
    'setOutcome(done);', 'setDraft((d) => ({ ...EMPTY_EXPENSE, book: d.book, city: d.city, region: d.region, country: d.country }));', /* ROWPLACE-01 (2026-11-30): the book and the three place boxes kept — the book alone, then setTrip(EMPTY_ROW_TRIP), until then */ 'setVendorTyped(\'\');', 'setReads((n) => n + 1);', 'onWritten(v.day);',
  ], 'the save');
  // Enter in a box saves; nothing is stored in the browser.
  assert.match(f, /const onKeyDown = \(e: KeyboardEvent<HTMLTableRowElement>\) => \{\n\s*if \(e\.key !== 'Enter'\) return;[\s\S]*?void save\(\);\n\s*\};/);
  assert.ok(f.includes('<tr className={`border-t border-border ${ROW_TINT}`} onKeyDown={onKeyDown} data-ledger-expense-form>'));
  assert.doesNotMatch(f, /localStorage|sessionStorage|indexedDB|document\.cookie/);
});

// ── T27 · THE SHARED TABLE'S ONE NEW PROP (rulings 3.1, 3.5) ─────────────────

test('T27 DataTable’s `first`: drawn before the rows shown; while given, the table stands once loaded with no row loaded; not given, the table draws what it drew; the time sheet alone passes it — the blank row, while "+ expense" is open (WORKLOG-01b, 2026-12-22: and the work log’s blank row — the census of callers removed, PINS-01)', () => {
  const draw = (rows: readonly LedgerSheetRow[], first: ReactNode, loaded = true): string => renderToStaticMarkup(createElement(DataTable<LedgerSheetRow, LedgerColumn, ColumnFilters>, {
    name: 'ledger', columns: LEDGER_TABLE, rows, shown: rows, loaded, tableClassName: LEDGER_TABLE_CLASS, renderRow: (row: LedgerSheetRow) => createElement('tr', { key: row.key, 'data-ledger-row': row.key }), foot: null,
    filters: NO_COLUMN_FILTERS, onFilters: () => undefined, noFilters: NO_COLUMN_FILTERS, sort: null, onSort: () => undefined, openFilter: null, onOpenFilter: () => undefined, csv: null, controls: null, first,
  }));
  const body = (html: string): string => html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>') + '</tbody>'.length);
  const FIRST = createElement('tr', { 'data-sheet01-first': '' });
  const kayak = recordedRow('kayak', 'Pine Cove', 30, 20);
  assert.equal(body(draw([], FIRST)), '<tbody><tr data-sheet01-first=""></tr></tbody>', 'given, with no row loaded: the table stands, the blank row in its body');
  assert.equal(body(draw([kayak], FIRST)), `<tbody><tr data-sheet01-first=""></tr><tr data-ledger-row="${kayak.key}"></tr></tbody>`, 'drawn before the rows shown');
  assert.equal(body(draw([kayak], undefined)), `<tbody><tr data-ledger-row="${kayak.key}"></tr></tbody>`, 'not given: as it was');
  assert.doesNotMatch(draw([], undefined), /<table\b/, 'not given, no row loaded: no table, as it was');
  assert.doesNotMatch(draw([], FIRST, false), /<table\b/, 'not loaded: no table, given or not');
  // The source: one optional prop, destructured with the rest; the table's condition; the body.
  const t = code(TABLE);
  assert.match(t, /readonly children\?: ReactNode;\n\s*readonly first\?: ReactNode;\n\}/);
  assert.ok(t.includes('onOpenFilter, csv, controls, trailing, children, first } = props;'));
  assert.ok(t.includes('{loaded && (rows.length > 0 || first !== undefined) && ('));
  assert.match(t, /<tbody>\n\s*\{first\}\n\s*\{shown\.map\(renderRow\)\}\n\s*<\/tbody>/);
  // WORKLOG-01b (2026-12-22): the census of every caller removed — the work log's blank row passes it too (src/components/worklog/WorkLogTable.tsx, a file SHEET-01 never wrote; PINS-01); the time sheet's own pass stands.
  assert.equal(countOf(code(SECTION), /\bfirst=\{/g), 1, SECTION);
  // The section: `adding`, shut at first; the chip in the controls; the blank row handed in while open.
  const s = code(SECTION);
  assert.ok(s.includes("import ExpenseRow, { ExpenseOpen } from './ExpenseForm';"));
  assert.ok(s.includes('const [adding, setAdding] = useState(false);'));
  const mount = s.slice(s.indexOf('<DataTable'), s.indexOf('</DataTable>'));
  assert.ok(mount.includes('first={adding ? <ExpenseRow onWritten={(day) => { setWrites((n) => n + 1); announceDayWritten(day); }} close={() => setAdding(false)} /> : undefined}'));
  assert.ok(mount.includes('<ExpenseOpen open={adding} onToggle={() => setAdding((open) => !open)} />'));
  assert.equal(countOf(s, /<ExpenseRow\b/g), 1);
  assert.equal(countOf(s, /<ExpenseOpen\b/g), 1);
});
