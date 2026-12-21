/**
 * LEDGER-04 (Alex, 2026-10-20) — THE TASK LEDGER AFTER ALEX'S FIRST READ: SUB
 * ACCOUNT NAME and DESCRIPTION, Excel-style filters and sort on every column,
 * the declarations folded into one closed "notes" toggle.
 *
 * "The ledger's rows are right; three things about the table are not. (1) The
 * stop's name IS the sub-account name — Brunch and Dinner under 6150 Dining Out
 * — so the column says so; what was NOTES is the description of the row. (2)
 * Filtering should work like a sheet: every column filterable, several at
 * once, and sortable — not three dropdowns. (3) The sentences under the table
 * read as noise next to the data; they fold into one closed toggle."
 *
 * The rules (src/lib/operations/ledger.ts) are DRIVEN over rows built in the
 * ledger's own shape: applyColumnFilters (OR within a column, AND across,
 * "(blank)" in and out, money bounds inclusive, contains-text), columnValues
 * (value · count, in the column's sort order), sortRows (every column's order,
 * blanks last both ways, the third click), boundCentsOf, nextSort and
 * notesCount. The section, the popover leaf, the expense form and the stop
 * form are anchored to their source with comments stripped (TEST-TRUTH-01).
 * The pins that moved in ledger01 and ledger02 carry dated notes there.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { BLANK } from '../budget/format';
import { dataAttr } from '@/components/table/dataAttr';
import type { StopRecordRow } from '../operations/stopRecord';
import {
  ALL_WORDS, BLANK_CHOICE_WORDS, CLEAR_FILTERS_WORDS, CLOSE_FILTER_WORDS, CONTAINS_WORDS, EXPENSE_FIELD_WORDS, FILTER_ON_MARK, FILTER_OPEN_WORDS, GROUP_WORDS, LEDGER_COLUMNS, LEDGER_HEAD_WORDS,
  MAX_WORDS, MIN_WORDS, MONEY_COLUMNS, NARROW_FROM, NARROW_WORDS, NONE_WORDS, NOTES_CLOSED_MARK, NOTES_OPEN_MARK, NO_COLUMN_FILTERS, NO_MONEY_FILTER, NO_TEXT_FILTER, NO_VALUE_FILTER, SORT_MARKS,
  TEXT_COLUMNS, VALUE_COLUMNS,
  anyColumnFilterOn, applyColumnFilters, boundCentsOf, boundDollarsOf, boundTypedWords, cellCentsOf, cellWordsOf, choiceWords, columnFilterOn, columnKind, columnValues, containsNeedle,
  filterLabelWords, headWordOf, ledgerCsv, leftOutTotal, nextSort, notesCount, notesToggleWords, requiredWords, rowPassesFilters, sortKeyOf, sortLabelWords, sortRows, weekdayNumber,
  type ColumnFilters, type LedgerColumn, type LedgerRow, type LedgerSaid, type LedgerSort,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
// IDIOM-01 (Alex, 2026-10-24): the leaf moved to the shared table (components/table/) and is generic over src/lib/table's spec — its attributes carry the caller's name.
const LEAF = 'src/components/table/ColumnFilter.tsx';
const TABLE = 'src/components/table/DataTable.tsx';
const EXPENSE_FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const STOP_FORM = 'src/components/workbench/operations/stops/StopForm.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';

/** SHEET-01 (2026-11-28): the one order this file pinned — the notes after the table, in their order — is pinned gone now; its helper went with it. */

// ── THE FIXTURE: five rows in the ledger's own shape and order (newest day first) ──

const row = (over: Partial<LedgerRow> & { readonly id: string }): LedgerRow => ({
  key: `routine:${over.id}:2026-10-13T00:30:00.000Z`, address: { kind: 'routine', id: over.id, instant: '2026-10-13T00:30:00.000Z' }, match: null, day: '2026-10-13', time: '07:30',
  place: { city: 'Chiang Mai', region: null, country: 'Thailand 🇹🇭' }, book: 'Personal', location: null, segments: { entity: 'P', location: null, category: '6150', type: null, code: 'P-6150' }, coa: { account: 'P-6150', name: 'Dining Out' }, vendor: null, instagramTag: null, bookedVia: null, bookedViaTag: null, why: null, host: null, description: 'Brunch', rating: null, note: null, notes: null, what: null, // TIMESHEET-04b (2026-11-27): the row's two new fields — no tag, no notes // VIA-01 (2026-11-30): booked direct — no booked via // PLANWHY-01 (2026-12-04): the row's why — none here // RECWHAT-01 (2026-12-05): and its what — none here // HOST-03 (2026-12-18): and its hosted event — none here
  cents: null, budgetState: 'none', outcome: 'done', actualCents: null, varianceCents: null, plannedMinutes: null, loggedMinutes: null, endDay: over.day ?? '2026-10-13', recurring: null, frequency: null, covers: null, ...over, // SHEET-02 (2026-11-29): END DATE its day, no plan line · TIME-03: the row's two minutes fields · COALEVELS-01 (2026-11-27): every row says its location (none) and its segments — its entity's letter and its account's code, as its `coa` says them; a row whose `coa` is its own says its own segments too
});
/** Saturday: the gym, skipped — a budget, no actual, no variance. */
const GYM = row({ id: 'e', day: '2026-10-17', segments: { entity: 'P', location: null, category: '5300', type: null, code: 'P-5300' }, coa: { account: 'P-5300', name: 'Fitness' }, vendor: 'Fitness First', description: 'Gym', rating: 3, note: 'leg day', outcome: 'skipped', cents: 1500, budgetState: 'matched' });
/** Tuesday: brunch at Luka Café, under, linked and readable. */
const BRUNCH = row({ id: 'a', vendor: 'Luka Café', description: 'Brunch', rating: 4, note: 'khao soi, worth it', cents: 2500, actualCents: 2200, varianceCents: -300, budgetState: 'matched', match: { cents: 2200, postings: 1, unreadable: 0, reversed: 0, splitOf: [] } }); // SPLIT-03 (2026-12-08): the match says the wholes of the shares it holds — none here, its links whole (splitOf []); the field absent until then
/** Tuesday: dinner, over, no vendor, no link. */
const DINNER = row({ id: 'b', description: 'Dinner', rating: 5, note: 'Pad thai', cents: 3000, actualCents: 3500, varianceCents: 500, budgetState: 'matched' });
/** Monday: yoga on a day no stay covers — no place, no book, no COA, no budget, no note. */
const YOGA = row({ id: 'c', day: '2026-10-12', place: null, book: null, location: null, segments: null, coa: null, description: 'Yoga', rating: 2, actualCents: 500 });
/** Sunday: a client lunch in Bangkok on the business book, even, linked but unreadable, no stars. */
const CLIENT = row({ id: 'd', day: '2026-10-11', place: { city: 'Bangkok', region: null, country: 'Thailand 🇹🇭' }, book: 'Business', location: null, segments: { entity: 'B', location: null, category: '6100', type: null, code: 'B-6100' }, coa: { account: 'B-6100', name: 'Client meals' }, vendor: 'Som Tam Nua', description: 'Client lunch', note: 'with Pim', cents: 2500, actualCents: 2500, varianceCents: 0, budgetState: 'matched', match: { cents: null, postings: 1, unreadable: 1, reversed: 0, splitOf: [] } }); // SPLIT-03 (2026-12-08): the match says the wholes of the shares it holds — none here, its links whole (splitOf []); the field absent until then
const ROWS: readonly LedgerRow[] = [GYM, BRUNCH, DINNER, YOGA, CLIENT];
const ids = (rows: readonly LedgerRow[]): string[] => rows.map((r) => r.id);
const withFilter = (over: Partial<ColumnFilters>): ColumnFilters => ({ ...NO_COLUMN_FILTERS, ...over });
const record = (id: string): StopRecordRow => ({ id, kind: 'routine', target_id: 'gym', occurrence_at: '2026-10-12T05:00:00.000Z', outcome: 'done', done_at: '2026-10-12T05:00:00.000Z', actual_cents: 100, rating: null, note: null, notes: null, what: null, actual_minutes: null }); // RECWHAT-01 (2026-12-05): and its what — none here
const NOTHING_SAID: LedgerSaid = { noLine: 0, doubled: 0, noPlace: 0, unplaced: [], notRecorded: 0, notPlaced: 0, leftOut: { journal: 0, plan: 0, execute: 0, all_day: 0 }, reversed: 0 }; // ROWPLACE-01 (2026-11-30): noPlace — noStay until then

// ── R1 · THE RENAMES ────────────────────────────────────────────────────────

test('R1 the heads: TYPE (COALEVELS-01, 2026-11-27 — SUB ACCOUNT NAME since LEDGER-04) where DESCRIPTION stood, ITEMS (COALEVELS-01 — DESCRIPTION since LEDGER-04) where NOTES stood; the CSV header follows; the fields keep their names and say which column each prints to; the expense form says the sheet’s words and the stop form its own; the summary’s groups in his sheet’s words; the registry untouched', () => {
  // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13.
  assert.deepEqual(LEDGER_HEAD_WORDS, ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Recurrence', 'Frequency', 'Country', 'State / Province', 'City', 'Location Context', 'Entity', 'Category', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text', 'Attendance Status', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Description', 'Purpose', 'Reflection', 'Rating']); // VIA-01 (2026-11-30): thirty-two — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): thirty — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET · SHEET-02 (2026-11-29): twenty-six — START DATE · START TIME · END DATE · END TIME, RECURRING · FREQUENCY after LOCATION, PLANNED MIN · LOGGED MIN gone · TIMESHEET-01 (Alex, 2026-11-24): twenty-one — START · END after DATE, WENT after VENDOR, nothing else moved; eighteen until then · TIMESHEET-04b (2026-11-27): twenty-three — INSTAGRAM TAG after VENDOR, NOTES after DESCRIPTION, nothing else moved; twenty-one until then · COALEVELS-01 (2026-11-27): twenty-five, in his sheet's words and order — REGION after CITY, LOCATION after COUNTRY; CATEGORY · ENTITY · TYPE · ITEMS where ACCOUNT NAME · BOOK · SUB ACCOUNT NAME · DESCRIPTION stood; COA (was ACCOUNT) before BUDGET; NOTES last — twenty-three until then · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — thirty-three // RECWHAT-01 (2026-12-05): WHAT after NOTES — thirty-four head words // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE after WHY — thirty-eight head words; thirty-four until then · SHEETWORDS-01 (2026-12-21): re-pointed — the thirty-eight new names, in the same order; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.equal(ledgerCsv([]).split('\r\n')[0], 'Day of Week,Start Date,Start Time,End Date,End Time,Recurrence,Frequency,Country,State / Province,City,Location Context,Entity,Category,Subcategory,Item / Service,Vendor,Vendor Instagram,Booking Platform,Platform Instagram,Access Type,Capacity,RSVP Deadline,Invitation Text,Attendance Status,Account Code,Budgeted Cost,Coverage Start,Coverage End,Coverage Days,Cost per Day,Actual Cost,Variance,Transaction Match,Budget Status,Description,Purpose,Reflection,Rating'); // VIA-01 (2026-11-30): the header is the thirty-two head words — BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): the header is the thirty head words — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET · SHEET-02 (2026-11-29): the header is the twenty-six head words · TIMESHEET-04b (2026-11-27): the header gains INSTAGRAM TAG after VENDOR and NOTES at its end · COALEVELS-01 (2026-11-27): the header is the twenty-five head words · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): the CSV's thirty-fourth head word — WHAT after NOTES // HOST-03 (2026-12-18): the thirty-eight heads — HOST · SPOTS · RSVP BY · INVITE after WHY; thirty-four until then · SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  // The row's fields keep their names; the CSV line is as LEDGER-02 wrote it — description eighth, note sixteenth. TIMESHEET-01 (Alex, 2026-11-24): tenth and twenty-first now — START 07:30, an empty END (no minutes) and WENT went ride the line.
  const line = ledgerCsv([BRUNCH]).split('\r\n')[1];
  assert.equal(line, 'Tuesday,2026-10-13,07:30,2026-10-13,,,,Thailand 🇹🇭,,Chiang Mai,,Personal,Dining Out,Brunch,"khao soi, worth it",Luka Café,,,,,,,,went,P-6150,25.00,,,,,22.00,-3.00,22.00,under,,,,4', 'the stop’s name fourteenth and the note (quoted — it holds a comma) fifteenth, after it (SHEET-03 (2026-11-29): four empty fields after BUDGET — the row covers no days; SHEET-02 (2026-11-29): END DATE after START TIME, RECURRING and FREQUENCY — empty, no plan line — after LOCATION; no minutes after STARS — eleventh and twelfth until then); the whole code before BUDGET; the empty NOTES at its end (COALEVELS-01, 2026-11-27 — the name tenth and the note before the NOTES until then); an empty INSTAGRAM TAG after the vendor (TIMESHEET-04b, 2026-11-27); TIME-03: two empty minutes fields after the stars; TIMESHEET-01: START and an empty END after the date, WENT after the vendor'); // VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields after INSTAGRAM TAG · COALEVELS-01 (2026-11-27): the line's fields follow the columns' new order — an empty REGION after CITY and an empty LOCATION after COUNTRY (no place of this fixture names a region, no routine says a Location); CATEGORY · ENTITY · TYPE · ITEMS; the COA before BUDGET; NOTES last · PLANWHY-01 (2026-12-04): thirty-three fields — WHY after BOOKED VIA INSTAGRAM TAG, an empty field with none said // RECWHAT-01 (2026-12-05): and the empty WHAT after the empty NOTES — one field more at the line's end // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields after WHY's — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the line in the seven groups' order, the same fields; the old order until then
  const rules = code(RULES);
  assert.match(rules, /readonly description: string;\n\s*readonly rating: number \| null;\n\s*readonly note: string \| null;/, 'no field rename — the route’s payload is unchanged');
  assert.match(comments(RULES), /LEDGER-04 \(Alex, 2026-10-20\): printed under SUB ACCOUNT NAME/);
  assert.match(comments(RULES), /LEDGER-04 \(Alex, 2026-10-20\): printed under DESCRIPTION — what was ordered/);
  for (const f of ['src/app/api/operations/ledger/route.ts', 'src/lib/operations/ledgerAnswer.ts']) assert.doesNotMatch(code(f), /subAccountName|SUB ACCOUNT|\bTYPE\b|\bITEMS\b/, `${f} knows nothing of the heads`); // COALEVELS-01 (2026-11-27): the answer function READS the chart's sub-accounts now (subAccountRows, subAccounts — a table's rows, not a head word), so the pin names the column's key and the head words, old and new — `/subAccount|SUB ACCOUNT/`, 'knows nothing of the rename', until then. READS-01b (2026-11-07): the route and its answer function
  // The "+ expense" form's labels — the ledger's own heads for the stop's name and the note; the refusal names the field by its label. COALEVELS-01 (2026-11-27): THE FORMS SAY THE SHEET'S WORDS — TYPE and ITEMS; SUB ACCOUNT NAME and DESCRIPTION until then.
  assert.deepEqual([EXPENSE_FIELD_WORDS.name, EXPENSE_FIELD_WORDS.note], ['Subcategory', 'Item / Service']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(requiredWords('name'), 'Subcategory is required'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.match(code('src/components/workbench/operations/ledger/ColumnBox.tsx'), /aria-label=\{EXPENSE_FIELD_WORDS\.name\}/, 'the form labels each box by the one map — its boxes are ColumnBox’s'); assert.match(code('src/components/workbench/operations/ledger/ColumnBox.tsx'), /aria-label=\{EXPENSE_FIELD_WORDS\.note\}/); assert.match(code(EXPENSE_FORM), /<ColumnBox column="subAccountName" value=\{draft\.name\} onChange=\{set\('name'\)\} \/>/, 'the blank row draws the box under TYPE'); // SHEET-01 (2026-11-28): a box's label is its aria-label — the row prints no word beside its boxes; the printed label until then; EDIT-01 (2026-11-28): the boxes are the one box of their column (ColumnBox.tsx), which the blank row draws
  // The stop form's note box: the aria-label says Description; its placeholder words are the role's, unchanged.
  const stop = code(STOP_FORM);
  assert.match(stop, /placeholder=\{draft\.outcome === 'skipped' \? 'why — required' : NOTE_PROMPT_WORDS\[role\]\} aria-label="Description" className=\{`\$\{box\} w-56`\} maxLength=\{280\} data-stop-note \/>/);
  assert.doesNotMatch(stop, /aria-label="Note"/);
  // The summary's group words, and the registry's Time row — untouched by the rename. COALEVELS-01 (2026-11-27): the groups are ten and their chips say his sheet's words (Category, Type, Entity) — the seven in the app's words, 'untouched', until then.
  assert.deepEqual(GROUP_WORDS, { day: 'Day', week: 'Week', month: 'Month', city: 'City', region: 'Region', country: 'Country', location: 'Location', coa: 'Category', type: 'Type', book: 'Entity' });
  assert.doesNotMatch(code(REGISTRY), /SUB ACCOUNT|LEDGER-04/);
});

// ── R2 · THE COLUMN FILTERS ─────────────────────────────────────────────────

test('R2 the columns: thirty keys in the head’s order (SHEET-03 (2026-11-29); twenty-six since SHEET-02 (2026-11-29); twenty-five since COALEVELS-01; twenty-three since TIMESHEET-04b; twenty-one since TIMESHEET-01; eighteen since TIME-03), each a VALUE, MONEY or TEXT column; the cell key is the words the table prints, "—" for a blank; the money figure is the CSV’s own', () => {
  assert.equal(LEDGER_COLUMNS.length, 38); // VIA-01 (2026-11-30): bookedVia and bookedViaTag after instagramTag — 30 until then · SHEET-03 (2026-11-29): coversFrom, coversTo, days and dailyCost after budget — 26 until then · SHEET-02 (2026-11-29): endDate after start, recurring and frequency after location, plannedMinutes and loggedMinutes gone — 25 until then · COALEVELS-01 (2026-11-27): region after city, location after country, the rest in the sheet's order — 23 until then. TIMESHEET-04b (2026-11-27): instagramTag after vendor, notes after description — 21 until then. TIMESHEET-01 (Alex, 2026-11-24): start and end after date, went after vendor — 18 until then. TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. · PLANWHY-01 (2026-12-04): 'why' after 'bookedViaTag' — 32 until then // RECWHAT-01 (2026-12-05): what after notes — 33 until then // HOST-03 (2026-12-18): host, spots, rsvpBy and invite after why — 34 until then
  assert.deepEqual(LEDGER_COLUMNS.map(headWordOf), [...LEDGER_HEAD_WORDS], 'LEDGER_COLUMNS[i] is LEDGER_HEAD_WORDS[i]');
  assert.deepEqual([...VALUE_COLUMNS, ...MONEY_COLUMNS, ...TEXT_COLUMNS].sort(), [...LEDGER_COLUMNS].sort(), 'every column has one kind');
  assert.deepEqual(VALUE_COLUMNS, ['day', 'date', 'start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'book', 'account', 'accountName', 'subAccountName', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'host', 'spots', 'rsvpBy', 'went', 'stars', 'coversFrom', 'coversTo', 'days', 'underOver']); // VIA-01 (2026-11-30): BOOKED VIA and its tag are VALUE columns, as VENDOR and INSTAGRAM TAG · SHEET-03 (2026-11-29): COVERS FROM, COVERS TO and DAYS are VALUE columns, before UNDER / OVER as in the heads · SHEET-02 (2026-11-29): endDate, recurring and frequency are VALUE columns; the minutes left with their columns · TIME-03: the minutes are VALUE columns. TIMESHEET-01: start, end and went too — thirteen until then · TIMESHEET-04b (2026-11-27): INSTAGRAM TAG is a VALUE column, after vendor · COALEVELS-01 (2026-11-27): region and location are VALUE columns — nineteen; seventeen until then // HOST-03 (2026-12-18): HOST, SPOTS and RSVP BY are VALUE columns, after the booked via's tag as in the head — twenty-eight; INVITE is a TEXT column
  assert.deepEqual(MONEY_COLUMNS, ['budget', 'dailyCost', 'actual', 'variance', 'match']); // SHEET-03 (2026-11-29): DAILY COST is a MONEY column, after BUDGET
  assert.deepEqual(TEXT_COLUMNS, ['description', 'why', 'invite', 'notes', 'what']); // TIMESHEET-04b (2026-11-27): NOTES is a TEXT column beside DESCRIPTION — one TEXT column until then · PLANWHY-01 (2026-12-04): WHY is a TEXT column between them — two until then // RECWHAT-01 (2026-12-05): WHAT is a TEXT column after NOTES — three until then // HOST-03 (2026-12-18): INVITE is a TEXT column after WHY — four until then
  assert.deepEqual(LEDGER_COLUMNS.map(columnKind), ['value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'text', 'value', 'value', 'value', 'value', 'value', 'value', 'value', 'text', 'value', 'value', 'money', 'value', 'value', 'value', 'money', 'money', 'money', 'money', 'value', 'text', 'text', 'text', 'value']); // VIA-01 (2026-11-30): BOOKED VIA and its tag value columns after INSTAGRAM TAG · SHEET-03 (2026-11-29): COVERS FROM · COVERS TO · DAYS value, DAILY COST money, after BUDGET · SHEET-02 (2026-11-29): fourteen value columns before ITEMS (END DATE, RECURRING and FREQUENCY among them), five after it to the money — the minutes' two gone · TIMESHEET-04b (2026-11-27): sixteen value columns before the money (INSTAGRAM TAG among them) and two TEXT columns at the end — fifteen and one until then. TIMESHEET-01 (Alex, 2026-11-24): fifteen value columns before the money — twelve until then · COALEVELS-01 (2026-11-27): the kinds follow the columns' new order — the description's TEXT after the TYPE, the account's VALUE before the money, the notes' TEXT last · PLANWHY-01 (2026-12-04): WHY a text column after BOOKED VIA INSTAGRAM TAG // RECWHAT-01 (2026-12-05): WHAT a TEXT column, the last — after NOTES // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY value and INVITE text, after WHY — four kinds more // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.deepEqual(LEDGER_COLUMNS.map((c) => cellWordsOf(BRUNCH, c)), ['Tuesday', '2026-10-13', '07:30', '2026-10-13', BLANK, BLANK, BLANK, 'Thailand 🇹🇭', BLANK, 'Chiang Mai', BLANK, 'Personal', 'Dining Out', 'Brunch', 'khao soi, worth it', 'Luka Café', BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, 'went', 'P-6150', '$25', BLANK, BLANK, BLANK, BLANK, '$22', '−$3.00', '$22', 'under', BLANK, BLANK, BLANK, '★★★★']); // VIA-01 (2026-11-30): BOOKED VIA and its tag blank — booked direct · SHEET-03 (2026-11-29): a row that covers no days — COVERS FROM, COVERS TO, DAYS and DAILY COST blank · SHEET-02 (2026-11-29): END DATE the row's day; RECURRING and FREQUENCY blank (no plan line); the minutes' two blank cells gone · TIMESHEET-04b (2026-11-27): INSTAGRAM TAG after the vendor and NOTES at the end, both blank in this fixture · TIME-03: the minutes cells, blank in this fixture. TIMESHEET-01: START the row's clock, END blank (no minutes), WENT went · COALEVELS-01 (2026-11-27): twenty-five cells in the columns' new order — a blank REGION and a blank LOCATION; the COA cell is the row's whole code · PLANWHY-01 (2026-12-04): WHY blank — none said // RECWHAT-01 (2026-12-05): WHAT at the end, blank in this fixture // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE blank after WHY — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.deepEqual(LEDGER_COLUMNS.map((c) => cellWordsOf(YOGA, c)), ['Monday', '2026-10-12', '07:30', '2026-10-12', BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, 'Yoga', BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, 'went', BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, '$5', BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, '★★'], 'a blank cell is BLANK, as the table prints it'); // VIA-01 (2026-11-30): BOOKED VIA and its tag blank · SHEET-03 (2026-11-29): the booking's four blank after BUDGET · SHEET-02 (2026-11-29): END DATE the row's day; RECURRING and FREQUENCY blank; no minutes' cells · TIMESHEET-04b (2026-11-27): INSTAGRAM TAG and NOTES, blank · TIMESHEET-01 (Alex, 2026-11-24): START, END and WENT in their places · COALEVELS-01 (2026-11-27): twenty-five — the same order · PLANWHY-01 (2026-12-04): WHY blank — none said // RECWHAT-01 (2026-12-05): WHAT blank — none said // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE blank after WHY — the row hosts no event // SHEETGROUPS-01 (2026-12-21): re-pointed — the seven groups' order, the same thirty-eight; the old order until then
  assert.equal(cellWordsOf(GYM, 'actual'), 'skipped', 'the ACTUAL cell’s own words');
  assert.deepEqual(MONEY_COLUMNS.map((c) => cellCentsOf(BRUNCH, c)), [2500, null, 2200, -300, 2200]); // SHEET-03 (2026-11-29): no DAILY COST — the row covers no days
  assert.deepEqual(MONEY_COLUMNS.map((c) => cellCentsOf(CLIENT, c)), [2500, null, 2500, 0, null], 'an unreadable posting: no MATCH figure (readableMatchCents)');
  assert.deepEqual(MONEY_COLUMNS.map((c) => cellCentsOf(GYM, c)), [1500, null, null, null, null]);
  assert.deepEqual([choiceWords(BLANK), choiceWords('Chiang Mai')], ['(blank)', 'Chiang Mai']);
});

test('R2 applyColumnFilters: all ticked is no filter; within a column the ticks are OR; across columns AND; "(blank)" dropped and kept; money bounds inclusive, blanks kept or dropped; DESCRIPTION contains, case-insensitive and trimmed', () => {
  assert.deepEqual(ids(applyColumnFilters(ROWS, NO_COLUMN_FILTERS)), ['e', 'a', 'b', 'c', 'd'], 'nothing filtered: every row, in the order given');
  assert.deepEqual(Object.keys(NO_COLUMN_FILTERS).sort(), [...LEDGER_COLUMNS].sort(), 'one filter per column');
  assert.ok(Object.isFrozen(NO_COLUMN_FILTERS) && Object.isFrozen(NO_VALUE_FILTER) && Object.isFrozen(NO_MONEY_FILTER) && Object.isFrozen(NO_TEXT_FILTER));
  assert.deepEqual([NO_VALUE_FILTER, NO_MONEY_FILTER, NO_TEXT_FILTER], [{ dropped: [] }, { minCents: null, maxCents: null, blank: true }, { contains: '' }]);
  // A VALUE column: the values dropped are out; the rest (OR) stay — a blank cell among them until "(blank)" is dropped too.
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ city: { dropped: ['Bangkok'] } }))), ['e', 'a', 'b', 'c']);
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ city: { dropped: ['Bangkok', BLANK] } }))), ['e', 'a', 'b'], '"(blank)" dropped: the row with no place is out');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ city: { dropped: ['Bangkok', 'Chiang Mai'] } }))), ['c'], 'only the blank kept');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ city: { dropped: ['Bangkok', 'Chiang Mai', BLANK] } }))), [], '"none": every value present dropped');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ day: { dropped: ['Tuesday'] } }))), ['e', 'c', 'd']);
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ stars: { dropped: ['★★★★★', BLANK] } }))), ['e', 'a', 'c']);
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ underOver: { dropped: ['over', 'even', BLANK] } }))), ['a']);
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ subAccountName: { dropped: ['Brunch', 'Dinner'] } }))), ['e', 'c', 'd']);
  // Across columns: AND.
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ city: { dropped: [BLANK] }, vendor: { dropped: [BLANK] } }))), ['e', 'a', 'd'], 'a city AND a vendor');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ city: { dropped: ['Bangkok', BLANK] }, book: { dropped: ['Personal'] } }))), [], 'Chiang Mai AND not Personal: none');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ book: { dropped: ['Business', BLANK] }, actual: { minCents: 1000, maxCents: null, blank: false } }))), ['a', 'b'], 'Personal AND an actual of $10 or more');
  // A MONEY column: min and max inclusive, either side open; blank cells kept at first, dropped by the tick.
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ actual: { minCents: 2200, maxCents: 2500, blank: true } }))), ['e', 'a', 'd'], 'both bounds inclusive; the blank (skipped) kept');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ actual: { minCents: 2200, maxCents: 2500, blank: false } }))), ['a', 'd'], 'the blank dropped');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ actual: { minCents: 1000, maxCents: null, blank: true } }))), ['e', 'a', 'b', 'd'], 'a min alone');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ actual: { minCents: null, maxCents: 2200, blank: true } }))), ['e', 'a', 'c'], 'a max alone');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ actual: { minCents: null, maxCents: null, blank: false } }))), ['a', 'b', 'c', 'd'], 'no bound — the blank tick alone');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ variance: { minCents: -300, maxCents: 0, blank: false } }))), ['a', 'd'], 'a negative bound');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ match: { minCents: 2200, maxCents: null, blank: false } }))), ['a'], 'MATCH by the readable sum — the unreadable is a blank');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ budget: { minCents: 2500, maxCents: 2500, blank: false } }))), ['a', 'd']);
  // DESCRIPTION: contains, case-insensitive, trimmed; a blank description never matches a non-empty text.
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ description: { contains: ' KHAO ' } }))), ['a']);
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ description: { contains: 'pad' } }))), ['b']);
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ description: { contains: 'a' } }))), ['e', 'a', 'b'], 'every description with an a ("with Pim" has none) — the blank left out');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ description: { contains: '   ' } }))), ['e', 'a', 'b', 'c', 'd'], 'blank text is no filter');
  assert.deepEqual(ids(applyColumnFilters(ROWS, withFilter({ description: { contains: 'xyz' } }))), []);
  assert.deepEqual([containsNeedle('  Khao '), containsNeedle('   ')], ['khao', '']);
  assert.equal(rowPassesFilters(BRUNCH, withFilter({ description: { contains: 'khao' }, city: { dropped: ['Chiang Mai'] } })), false);
  // Which columns are on — the header's mark and the "clear filters" chip.
  assert.equal(anyColumnFilterOn(NO_COLUMN_FILTERS), false);
  for (const c of LEDGER_COLUMNS) assert.equal(columnFilterOn(NO_COLUMN_FILTERS, c), false, `${c} off at first`);
  assert.equal(columnFilterOn(withFilter({ city: { dropped: ['Bangkok'] } }), 'city'), true);
  assert.equal(columnFilterOn(withFilter({ actual: { minCents: null, maxCents: null, blank: false } }), 'actual'), true, 'the blank tick alone is a filter');
  assert.equal(columnFilterOn(withFilter({ actual: { minCents: 100, maxCents: null, blank: true } }), 'actual'), true);
  assert.equal(columnFilterOn(withFilter({ description: { contains: '   ' } }), 'description'), false, 'blank text is no filter');
  assert.equal(columnFilterOn(withFilter({ description: { contains: 'a' } }), 'description'), true);
  assert.equal(anyColumnFilterOn(withFilter({ vendor: { dropped: [BLANK] } })), true);
});

test('R2 columnValues: every distinct cell word among the rows loaded with its count, in the column’s own sort order, the blank last; the money bound parser; the leaf', () => {
  assert.deepEqual(columnValues(ROWS, 'city'), [{ key: 'Bangkok', count: 1 }, { key: 'Chiang Mai', count: 3 }, { key: BLANK, count: 1 }]);
  assert.deepEqual(columnValues(ROWS, 'day'), [{ key: 'Monday', count: 1 }, { key: 'Tuesday', count: 2 }, { key: 'Saturday', count: 1 }, { key: 'Sunday', count: 1 }], 'DAY in weekday order, Monday first');
  assert.deepEqual(columnValues(ROWS, 'stars'), [{ key: '★★', count: 1 }, { key: '★★★', count: 1 }, { key: '★★★★', count: 1 }, { key: '★★★★★', count: 1 }, { key: BLANK, count: 1 }]);
  assert.deepEqual(columnValues(ROWS, 'book'), [{ key: 'Business', count: 1 }, { key: 'Personal', count: 3 }, { key: BLANK, count: 1 }]);
  assert.deepEqual(columnValues(ROWS, 'account'), [{ key: 'B-6100', count: 1 }, { key: 'P-5300', count: 1 }, { key: 'P-6150', count: 2 }, { key: BLANK, count: 1 }]);
  assert.deepEqual(columnValues(ROWS, 'underOver'), [{ key: 'even', count: 1 }, { key: 'over', count: 1 }, { key: 'under', count: 1 }, { key: BLANK, count: 2 }]);
  assert.deepEqual(columnValues(ROWS, 'date').map((v) => v.key), ['2026-10-11', '2026-10-12', '2026-10-13', '2026-10-17']);
  assert.deepEqual(columnValues([], 'city'), []);
  // A money bound as typed: dollars, a sign allowed, two decimals at most; empty is no bound; anything else is refused by name and sets nothing.
  assert.deepEqual([boundCentsOf(''), boundCentsOf('  '), boundCentsOf(' 12 '), boundCentsOf('8.5'), boundCentsOf('8.50'), boundCentsOf('-3'), boundCentsOf('0.05'), boundCentsOf('0')],
    [{ ok: true, cents: null }, { ok: true, cents: null }, { ok: true, cents: 1200 }, { ok: true, cents: 850 }, { ok: true, cents: 850 }, { ok: true, cents: -300 }, { ok: true, cents: 5 }, { ok: true, cents: 0 }]);
  for (const bad of ['1.234', '$12', 'abc', '1,000', '--3', '.5', '12.']) assert.deepEqual(boundCentsOf(bad), { ok: false, words: boundTypedWords(bad) }, bad);
  assert.equal(boundTypedWords('$12'), '"$12" is not dollars — 12, 8.50 or -3');
  assert.deepEqual([boundDollarsOf(1200), boundDollarsOf(850), boundDollarsOf(-350), boundDollarsOf(0), boundDollarsOf(null)], ['12.00', '8.50', '-3.50', '0.00', '']);
  // The words.
  assert.deepEqual([ALL_WORDS, NONE_WORDS, FILTER_OPEN_WORDS, FILTER_ON_MARK, CLEAR_FILTERS_WORDS, BLANK_CHOICE_WORDS, NARROW_FROM, NARROW_WORDS, MIN_WORDS, MAX_WORDS, CONTAINS_WORDS, CLOSE_FILTER_WORDS],
    ['all', 'none', '▾', '●', 'clear filters', '(blank)', 10, 'type to narrow', 'min $', 'max $', 'contains', 'close']);
  assert.deepEqual([filterLabelWords('CITY'), sortLabelWords('ACTUAL')], ['filter CITY', 'sort by ACTUAL']);
  // The leaf: one popover by the column's kind — the checklist with its links, counts and narrow box (over NARROW_FROM values); the two bounds and the blank tick; the contains box; closed by its button, Escape, a click outside or a scroll; fixed at the point given; nothing stored.
  const leaf = code(LEAF);
  assert.match(leaf, /^'use client';/m);
  assert.doesNotMatch(leaf, /\bfetch\s*\(|\/api\/|localStorage|sessionStorage|document\.cookie/, 'nothing fetched, nothing stored');
  assert.match(leaf, /\| \{ readonly kind: 'value'; readonly values: readonly ColumnValue\[\]; readonly filter: ValueFilter; readonly onChange: \(filter: ValueFilter\) => void \}\n\s*\| \{ readonly kind: 'money'; readonly filter: MoneyFilter; readonly onChange: \(filter: MoneyFilter\) => void \}\n\s*\| \{ readonly kind: 'text'; readonly filter: TextFilter; readonly onChange: \(filter: TextFilter\) => void \}/, 'the rule’s own shapes, by kind');
  // IDIOM-01 (Alex, 2026-10-24): the leaf is the shared table's and writes the caller's name (dataAttr) — `data-ledger-*` for the ledger, byte for byte; each attribute pinned in that form, dataAttr pinned to write it, and the leaf pinned to know no ledger.
  for (const attr of [`dataAttr(name, 'popover', column)`, `dataAttr(name, 'popover-head')`, `dataAttr(name, 'popover-close')`, `dataAttr(name, 'choice-all')`, `dataAttr(name, 'choice-none')`, `dataAttr(name, 'narrow')`, `dataAttr(name, 'choices')`, `dataAttr(name, 'choice', v.key)`, `dataAttr(name, 'choice-words')`, `dataAttr(name, 'choice-count')`, `dataAttr(name, 'min')`, `dataAttr(name, 'max')`, `dataAttr(name, 'blank')`, `dataAttr(name, 'popover-words')`, `dataAttr(name, 'contains')`]) {
    assert.ok(leaf.includes(`{...${attr}}`), `the leaf carries ${attr}`);
  }
  assert.deepEqual([dataAttr('ledger', 'popover', 'city'), dataAttr('ledger', 'choice-all'), dataAttr('ledger', 'filter-on', ''), dataAttr('ledger', 'filter-on', undefined)], [{ 'data-ledger-popover': 'city' }, { 'data-ledger-choice-all': true }, { 'data-ledger-filter-on': '' }, {}], 'the name, the part, the value; a bare attribute is true (React writes "true", as the bare JSX attribute did); undefined is no attribute');
  assert.doesNotMatch(leaf, /operations\/ledger|data-ledger/, 'the leaf knows no ledger: the name is handed in');
  assert.match(code(SECTION), /<DataTable\n\s*name="ledger"/, 'the ledger’s name');
  assert.match(leaf, /onClick=\{\(\) => onChange\(\{ dropped: \[\] \}\)\} \{\.\.\.dataAttr\(name, 'choice-all'\)\}>\{ALL_WORDS\}<\/button>/, '"all" ticks every value');
  assert.match(leaf, /onClick=\{\(\) => onChange\(\{ dropped: values\.map\(\(v\) => v\.key\) \}\)\} \{\.\.\.dataAttr\(name, 'choice-none'\)\}>\{NONE_WORDS\}<\/button>/, '"none" drops every value present');
  assert.match(leaf, /\{values\.length > NARROW_FROM && <input type="text" value=\{narrow\}/, 'the narrow box only past ten values');
  assert.match(leaf, /const listed = needle === '' \? values : values\.filter\(\(v\) => choiceWords\(v\.key\)\.toLowerCase\(\)\.includes\(needle\)\);/, 'it narrows the list, not the rows');
  assert.match(leaf, /<input type="checkbox" checked=\{!filter\.dropped\.includes\(v\.key\)\} onChange=\{\(e\) => tick\(v\.key, e\.target\.checked\)\} \{\.\.\.dataAttr\(name, 'choice', v\.key\)\} \/>/, 'ticked unless dropped');
  assert.match(leaf, /const read = boundCentsOf\(typed\);\n\s*if \(!read\.ok\) \{ setWords\(read\.words\); return; \}\n\s*setWords\(null\);\n\s*onChange\(\{ \.\.\.filter, \[which\]: read\.cents \}\);/, 'a refusal is said and sets nothing');
  assert.match(leaf, /<input type="checkbox" checked=\{filter\.blank\} onChange=\{\(e\) => onChange\(\{ \.\.\.filter, blank: e\.target\.checked \}\)\} \{\.\.\.dataAttr\(name, 'blank'\)\} \/>/);
  assert.match(leaf, /onChange=\{\(e\) => onChange\(\{ contains: e\.target\.value \}\)\} className=\{`\$\{box\} w-48`\} \{\.\.\.dataAttr\(name, 'contains'\)\} \/>/);
  assert.match(leaf, /const follow = \(\) => setAt\(below\(anchor\)\);\n\s*document\.addEventListener\('mousedown', onDown\);\n\s*document\.addEventListener\('keydown', onKey\);\n\s*window\.addEventListener\('scroll', follow, true\);\n\s*window\.addEventListener\('resize', follow\);/, 'closed by a click outside or Escape; follows its ▾ on a scroll or a resize');
  assert.match(leaf, /export const POPOVER_WIDTH = 352;\nexport const below = \(anchor: HTMLElement\): PopoverAt => \{ const r = anchor\.getBoundingClientRect\(\); return \{ left: Math\.max\(8, Math\.min\(r\.left, window\.innerWidth - POPOVER_WIDTH - 8\)\), top: r\.bottom \+ 2 \}; \};/, 'just under the ▾, kept on screen (22rem = 352px, the popover’s max width)');
  assert.match(leaf, /max-w-\[22rem\]/);
  assert.match(leaf, /style=\{\{ position: 'fixed', left: at\.left, top: at\.top \}\}/, 'fixed under the ▾ — never clipped by the table’s scroll box');
  assert.match(leaf, /role="dialog" aria-label=\{filterLabelWords\(head\)\}/, 'IDIOM-01: the head word is handed in — the leaf reads no ledger');
  const printed = [...leaf.matchAll(/>\{([^}]+)\}<\//g)].map((m) => m[1]);
  assert.ok(printed.length >= 6);
  for (const p of printed) assert.doesNotMatch(p, /^'[^']*'$|^"[^"]*"$|^`[^`]*`$/, `${p} is not a literal sentence`);
  assert.doesNotMatch(leaf, />[A-Za-z][^<>{}]*[a-z][^<>{}]*</, 'no bare prose between tags');
});

// ── R3 · THE SORT ───────────────────────────────────────────────────────────

test('R3 sortRows: one column, ascending then descending, blanks last both ways; money by cents, dates by day, DAY by weekday number, STARS by number, text by localeCompare with numeric; ties keep the ledger’s order; the third click is the ledger’s own order', () => {
  const by = (column: LedgerColumn, direction: LedgerSort['direction']) => ids(sortRows(ROWS, { column, direction }));
  assert.deepEqual(by('actual', 'asc'), ['c', 'a', 'd', 'b', 'e'], '$5 · $22 · $25 · $35 · the blank last');
  assert.deepEqual(by('actual', 'desc'), ['b', 'd', 'a', 'c', 'e'], 'the blank still last');
  assert.deepEqual(by('budget', 'asc'), ['e', 'a', 'd', 'b', 'c'], '$15 · $25 · $25 (ties in the ledger’s order) · $30 · the blank');
  assert.deepEqual(by('variance', 'asc'), ['a', 'd', 'b', 'e', 'c'], '−$3 · $0 · +$5 · the blanks in the ledger’s order');
  assert.deepEqual(by('match', 'desc'), ['a', 'e', 'b', 'c', 'd'], 'the one readable sum, then every blank (the unreadable among them)');
  assert.deepEqual(by('day', 'asc'), ['c', 'a', 'b', 'e', 'd'], 'Monday · Tuesday · Tuesday · Saturday · Sunday — by weekday number, not by name');
  assert.deepEqual(by('day', 'desc'), ['d', 'e', 'a', 'b', 'c'], 'Sunday first; the two Tuesdays keep their order');
  assert.deepEqual(by('date', 'asc'), ['d', 'c', 'a', 'b', 'e']);
  assert.deepEqual(by('date', 'desc'), ['e', 'a', 'b', 'c', 'd']);
  assert.deepEqual(by('stars', 'asc'), ['c', 'e', 'a', 'b', 'd'], '2 · 3 · 4 · 5 · no stars last');
  assert.deepEqual(by('stars', 'desc'), ['b', 'a', 'e', 'c', 'd']);
  assert.deepEqual(by('city', 'asc'), ['d', 'e', 'a', 'b', 'c'], 'Bangkok · Chiang Mai ×3 (the ledger’s order) · no place last');
  assert.deepEqual(by('city', 'desc'), ['e', 'a', 'b', 'd', 'c']);
  assert.deepEqual(by('country', 'asc'), ['e', 'a', 'b', 'd', 'c'], 'one country, ties in order; the blank last');
  assert.deepEqual(by('book', 'asc'), ['d', 'e', 'a', 'b', 'c']);
  assert.deepEqual(by('account', 'asc'), ['d', 'e', 'a', 'b', 'c'], 'B-6100 · P-5300 · P-6150 ×2 · blank');
  assert.deepEqual(by('accountName', 'asc'), ['d', 'a', 'b', 'e', 'c'], 'Client meals · Dining Out ×2 · Fitness · blank');
  assert.deepEqual(by('subAccountName', 'asc'), ['a', 'd', 'b', 'e', 'c'], 'Brunch · Client lunch · Dinner · Gym · Yoga');
  assert.deepEqual(by('vendor', 'asc'), ['e', 'a', 'd', 'b', 'c'], 'Fitness First · Luka Café · Som Tam Nua · the two blanks in order');
  assert.deepEqual(by('vendor', 'desc'), ['d', 'a', 'e', 'b', 'c']);
  assert.deepEqual(by('underOver', 'asc'), ['d', 'b', 'a', 'e', 'c'], 'even · over · under · the blanks');
  assert.deepEqual(by('description', 'asc'), ['a', 'e', 'b', 'd', 'c'], 'khao soi · leg day · Pad thai (case does not order) · with Pim · the blank');
  assert.deepEqual(by('description', 'desc'), ['d', 'b', 'e', 'a', 'c']);
  // Numeric text: "P-10" after "P-9", not before.
  const ten = row({ id: 't', segments: { entity: 'P', location: null, category: '10', type: null, code: 'P-10' }, coa: { account: 'P-10', name: null } });
  const nine = row({ id: 'n', segments: { entity: 'P', location: null, category: '9', type: null, code: 'P-9' }, coa: { account: 'P-9', name: null } });
  assert.deepEqual(ids(sortRows([ten, nine], { column: 'account', direction: 'asc' })), ['n', 't']);
  // The ledger's own order: null gives the rows as they came, a copy.
  const own = sortRows(ROWS, null);
  assert.deepEqual(ids(own), ['e', 'a', 'b', 'c', 'd']);
  assert.notEqual(own, ROWS);
  assert.deepEqual(ROWS.map((r) => r.id), ['e', 'a', 'b', 'c', 'd'], 'the rows given are not reordered');
  // The clicks: ascending, descending, then the ledger's order; another column starts ascending.
  const first = nextSort(null, 'actual');
  assert.deepEqual(first, { column: 'actual', direction: 'asc' });
  const second = nextSort(first, 'actual');
  assert.deepEqual(second, { column: 'actual', direction: 'desc' });
  assert.equal(nextSort(second, 'actual'), null, 'the third click');
  assert.deepEqual(nextSort(second, 'city'), { column: 'city', direction: 'asc' }, 'one column at a time');
  assert.deepEqual([weekdayNumber('2026-10-12'), weekdayNumber('2026-10-17'), weekdayNumber('2026-10-18')], [1, 6, 7], 'Monday 1 … Sunday 7');
  assert.deepEqual([sortKeyOf(GYM, 'actual'), sortKeyOf(GYM, 'day'), sortKeyOf(CLIENT, 'underOver'), sortKeyOf(YOGA, 'city')], [null, { kind: 'number', n: 6 }, { kind: 'text', t: 'even' }, null]);
  assert.deepEqual(SORT_MARKS, { asc: '▲', desc: '▼' });
});

// ── R4 · THE NOTES ──────────────────────────────────────────────────────────

test('R4 notesCount: the lines with something to say — the four coverage lines while a row is shown (TIME-03: VARIANCE, MATCH, PLANNED HOURS, LOGGED HOURS; two until then), each said line whose count is above 0; the TODAY rule and the every-book line never counted; the toggle’s words', () => {
  assert.equal(notesCount(NOTHING_SAID, 0), 0, 'nothing shown, nothing said');
  assert.equal(notesCount(NOTHING_SAID, 3), 4, 'rows shown: the VARIANCE, MATCH, PLANNED HOURS and LOGGED HOURS coverage lines'); // TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13.
  assert.equal(notesCount({ ...NOTHING_SAID, notRecorded: 2 }, 0), 1, 'the one fact the table cannot show');
  assert.equal(notesCount({ ...NOTHING_SAID, noLine: 2, doubled: 1, noPlace: 3, unplaced: [{ record: record('r-mars'), detail: 'x' }], notRecorded: 2, notPlaced: 1, leftOut: { journal: 1, plan: 0, execute: 0, all_day: 0 } }, 7), 10, 'every line'); // TIME-03: four coverage lines · ROWPLACE-01 (2026-11-30): noPlace — noStay until then
  assert.equal(notesCount({ ...NOTHING_SAID, doubled: 1 }, 0), 0, 'doubled rides the no-line words — not a line of its own');
  assert.equal(leftOutTotal({ journal: 1, plan: 2, execute: 0, all_day: 0 }), 3);
  assert.deepEqual([notesToggleWords(0, false), notesToggleWords(1, false), notesToggleWords(3, true)], ['0 notes ▸', '1 note ▸', '3 notes ▾']);
  assert.deepEqual([NOTES_CLOSED_MARK, NOTES_OPEN_MARK], ['▸', '▾']);
});

// ── THE SECTION ─────────────────────────────────────────────────────────────

test('the section: no dropdown; every header a sort button and a ▾; one popover at a time, built from the rows LOADED; the rows shown filtered then sorted, feeding the TOTAL row, the coverage, the summary and the CSV; the filters reset with the period, not with a write; "clear filters" beside the CSV; the notes toggle closed on every load, its lines guarded by their counts; nothing stored', () => {
  const s = code(SECTION);
  // IDIOM-01 (Alex, 2026-10-24): the headers, the one popover, the table element, the CSV button, "clear filters" and the "no row matches" state are the shared
  // DataTable's (components/table/DataTable.tsx); their pins moved there, generalized only where they named a ledger type or a `data-ledger-*` attribute (the
  // table writes the caller's name — dataAttr; the section hands "ledger"). The state — the filters, the sort, the column open — stays here and is handed in
  // (controlled); `shown` is still filtered then sorted here; the filters still reset with the period.
  const t = code(TABLE);
  assert.doesNotMatch(s, /<select|<option|FILTER_KEYS|choicesOf|filterRows|NO_FILTERS/, 'the three dropdowns are gone');
  assert.doesNotMatch(s, /\bfetch\s*\(|\/api\/|localStorage|sessionStorage|document\.cookie/, 'nothing fetched here, nothing stored');
  assert.doesNotMatch(t, /\bfetch\s*\(|\/api\/|localStorage|sessionStorage|document\.cookie|operations\/ledger/, 'the shared table fetches nothing, stores nothing, and knows no ledger');
  assert.match(s, /const \[filters, setFilters\] = useState<ColumnFilters>\(NO_COLUMN_FILTERS\);\n\s*const \[sort, setSort\] = useState<LedgerSort \| null>\(null\);\n\s*const \[openFilter, setOpenFilter\] = useState<LedgerColumn \| null>\(null\);/, 'React state only: the filters, the sort, the column open'); assert.doesNotMatch(s, /notesOpen|setNotesOpen/, 'no notes toggle — the notes are gone'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.match(t, /const filterButtons = useRef\(new Map<Key, HTMLButtonElement>\(\)\);/, 'the ▾ buttons in a ref map — the table’s, where the buttons render');
  assert.match(s, /<DataTable\n\s*name="ledger"\n\s*columns=\{LEDGER_TABLE\}\n\s*rows=\{rows\}\n\s*shown=\{shown\}\n\s*loaded=\{answer !== null && answer\.read\.ok\}\n\s*tableClassName=\{LEDGER_TABLE_CLASS\}\n\s*filters=\{filters\}\n\s*onFilters=\{setFilters\}\n\s*noFilters=\{NO_COLUMN_FILTERS\}\n\s*sort=\{sort\}\n\s*onSort=\{setSort\}\n\s*openFilter=\{openFilter\}\n\s*onOpenFilter=\{setOpenFilter\}\n\s*csv=\{csv\}/, 'the ledger’s name, its spec, the rows loaded and shown, its width, and the state handed in — controlled'); // TIMEWIDE-01 (Alex, 2026-11-24): the table's class is the rule file's LEDGER_TABLE_CLASS — its floor still min-w-[96rem], and its head cells may wrap (timewide01.test.ts); `tableClassName="min-w-[96rem]"` until then
  assert.match(s, /const shown = sortRows\(applyColumnFilters\(rows, filters\), sort\);\n\s*const totals = ledgerTotals\(shown\);\n/, 'filtered, then sorted; the totals and the summary follow'); // SHEET-01 (2026-11-28): the totals follow the rows shown; the summary's groups are gone (no ledgerSummary, no `by`)
  assert.match(t, /new Blob\(\[tableCsv\(columns, shown\)\]/, 'the CSV in the shown order — the idiom’s writer over the spec (ledgerCsv is the same call: idiom01.test.ts)');
  // The filters reset when the period changed — its own effect; the read effect never touched them. SHEET-04 (Alex, 2026-11-30): no period changes now (ALL is the one span), so the reset is gone; a re-read still keeps them.
  assert.doesNotMatch(s, /setFilters\(NO_COLUMN_FILTERS\);\n\s*setOpenFilter\(null\);\n\s*\}, \[period/, 'no reset on a period'); // SHEET-04 (2026-11-30): the reset effect keyed on [period?.from, period?.to] until then
  const readEffect = s.slice(s.indexOf('const read = await readLedgerAll(today);'), s.indexOf('return () => { live = false; };')); // SHEET-04 (2026-11-30): from `readLedger(period.from, period.to)` until then
  assert.doesNotMatch(readEffect, /setFilters|setSort/, 'a re-read keeps the filters and the sort');
  assert.match(comments(SECTION), /THE\s*\n?\s*\*?\s*FILTERS RESET WHEN THE PERIOD CHANGES/, 'the doc says so, and why');
  // The headers: the head word sorts (nextSort), the mark shows the direction; the ▾ opens the popover at its corner; a mark while the filter is on.
  // PINS-01 (SHEETGROUPS-01, 2026-12-21): the match of DataTable.tsx's heads map and its first three lines — a file LEDGER-04 never changed — removed
  // ROUTINES-03 (Alex, 2026-10-25): the head word carries the column's tooltip (title={c.title}) — a CALCULATED column names its rule there; a column without one has none.
  assert.match(t, /<button type="button" className="hover:text-text-primary" onClick=\{\(\) => onSort\(nextSort\(sort, c\.key\)\)\} aria-label=\{sortLabelWords\(h\)\} title=\{c\.title\} \{\.\.\.dataAttr\(name, 'sort', c\.key\)\} \{\.\.\.dataAttr\(name, 'sort-direction', sorted \? sort\.direction : undefined\)\}>\{h\}<\/button>/);
  assert.match(t, /\{sorted && <span \{\.\.\.dataAttr\(name, 'sort-mark'\)\}>\{SORT_MARKS\[sort\.direction\]\}<\/span>\}/);
  assert.match(t, /<button type="button" ref=\{\(el\) => \{ if \(el === null\) filterButtons\.current\.delete\(c\.key\); else filterButtons\.current\.set\(c\.key, el\); \}\} className=\{on \? 'text-brand-purple' : 'hover:text-text-primary'\} onClick=\{\(\) => onOpenFilter\(c\.key\)\} aria-label=\{filterLabelWords\(h\)\} aria-expanded=\{openFilter === c\.key\} \{\.\.\.dataAttr\(name, 'filter', c\.key\)\} \{\.\.\.dataAttr\(name, 'filter-on', on \? '' : undefined\)\}>/);
  assert.match(t, /\{on && <span \{\.\.\.dataAttr\(name, 'filter-mark'\)\}>\{FILTER_ON_MARK\}<\/span>\}\n\s*<span \{\.\.\.dataAttr\(name, 'filter-open'\)\}>\{FILTER_OPEN_WORDS\}<\/span>/);
  // One popover: the leaf by the column's kind, the checklist over the rows LOADED (not the rows shown), the filter handed back whole.
  assert.match(t, /const anchor = filterButtons\.current\.get\(key\);\n\s*if \(anchor === undefined\) return null;/, 'under its own ▾');
  assert.match(t, /if \(c\.kind === 'value'\) return <ColumnFilter kind="value" name=\{name\} column=\{key\} head=\{c\.label\} anchor=\{anchor\} values=\{columnValuesOf\(rows, c\)\} filter=\{valueFilterOf\(filters, key\)\} onChange=\{\(f\) => onFilters\(withFilter\(filters, key, f\)\)\} onClose=\{closeFilter\} \/>;/);
  assert.match(t, /if \(c\.kind === 'money'\) return <ColumnFilter kind="money" name=\{name\} column=\{key\} head=\{c\.label\} anchor=\{anchor\} filter=\{moneyFilterOf\(filters, key\)\}/);
  assert.match(t, /return <ColumnFilter kind="text" name=\{name\} column=\{key\} head=\{c\.label\} anchor=\{anchor\} filter=\{textFilterOf\(filters, key\)\}/);
  assert.match(t, /\{openFilter !== null && popover\(openFilter\)\}/);
  assert.match(t, /const closeFilter = useCallback\(\(\) => onOpenFilter\(null\), \[onOpenFilter\]\);/);
  assert.equal((t.match(/<ColumnFilter /g) ?? []).length, 3, 'one mount per kind, one open at a time');
  assert.match(t, /\{loaded && \(rows\.length > 0 \|\| first !== undefined\) && \(\n\s*<div className="overflow-x-auto border border-border rounded bg-white">\n\s*<table className=\{`w-full \$\{tableClassName\} border-collapse text-xs`\} \{\.\.\.dataAttr\(name, 'table'\)\}>/, 'the table — its headers hold the filters — stays while rows are loaded, even when a filter leaves none shown, and while a first row is given'); // SHEET-01 (2026-11-28): DataTable's one new prop — the table stands for a first row with no row loaded
  assert.match(t, /\{loaded && rows\.length > 0 && shown\.length === 0 && <div className="text-xs text-text-muted" \{\.\.\.dataAttr\(name, 'none-shown'\)\}>\{NO_ROWS_SHOWN_WORDS\}<\/div>\}/, 'and says no row matches');
  // "clear filters" beside "download CSV", only while a filter is on.
  assert.match(t, /\{\.\.\.dataAttr\(name, 'csv'\)\}>\{CSV_DOWNLOAD_WORDS\}<\/button>\n\s*\{anyFilterOn\(columns, filters\) && <button type="button" className=\{chipClass\} onClick=\{\(\) => onFilters\(noFilters\)\} \{\.\.\.dataAttr\(name, 'clear-filters'\)\}>\{CLEAR_FILTERS_WORDS\}<\/button>\}/);
  // The cells: row.description under TYPE (the sub-account's name), what descriptionOf says under ITEMS (the description), after it on its line; the notes' cell the row's last; the TOTAL row's last cell. COALEVELS-01 (2026-11-27): the TYPE's code before its word, each cut cell's title, and the description's cell moved up from the notes' line — the cells in the app's order until then.
  assert.match(s, /data-ledger-cell="sub-account-name" title=\{titleOf\(row, 'subAccountName', row\.description\)\} onClick=\{\(e\) => clickCell\(e, row, 'subAccountName'\)\}>\{boxIn\(row, 'subAccountName'\) \?\? <>\{row\.segments !== null && row\.segments\.type !== null && <span className=\{CODE_CLASS\}>\{row\.segments\.type\}<\/span>\}\{row\.description\}<\/>\}<\/td><td [^\n]*data-ledger-cell="description" data-ledger-planned=\{plannedDescription\(row\) \? '' : undefined\} title=\{titleOf\(row, 'description', plannedDescription\(row\) \? `\$\{PLANNED_ITEMS_TITLE_WORDS\} — \$\{noteCellWords\(descriptionOf\(row\)\)\}` : descriptionOf\(row\) \?\? undefined\)\} onClick=\{\(e\) => clickCell\(e, row, 'description'\)\}>\{boxIn\(row, 'description'\) \?\? noteCellWords\(descriptionOf\(row\)\)\}<\/td>\n/); // EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  assert.match(s, /\n\s*<td [^\n]*data-ledger-cell="what" title=\{titleOf\(row, 'what', row\.what \?\? undefined\)\} onClick=\{\(e\) => clickCell\(e, row, 'what'\)\}>\{boxIn\(row, 'what'\) \?\? noteCellWords\(row\.what\)\}<\/td>\n\s*\{\s*\}<td [^\n]*data-ledger-cell="notes" title=\{titleOf\(row, 'notes', row\.notes \?\? undefined\)\} onClick=\{\(e\) => clickCell\(e, row, 'notes'\)\}>\{boxIn\(row, 'notes'\) \?\? noteCellWords\(row\.notes\)\}<\/td>[^\n]*\n\s*<\/tr>/); // COALEVELS-01 (2026-11-27): the notes' cell alone on the row's last line — the description's cell stood before it on this line until then. TIMESHEET-04b (2026-11-27): DESCRIPTION prints what descriptionOf says of the row — a plan row's planned items, marked and titled; a recorded row's note; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box // RECWHAT-01 (2026-12-05): WHAT's cell on the row's last line, after NOTES' on its own — drawn as NOTES' is // SHEETGROUPS-01 (2026-12-21): Experience closes the row — WHAT's cell on its own line, then the note and WHY's, NOTES' and STARS' cells on the row's last; NOTES' line, the note, then WHAT's, until then
  assert.match(s, /<td className=\{withGroupLine\('what', cell\)\} data-ledger-total-what \/>[^\n]*\n\s*<td className=\{cell\} data-ledger-total-why \/><td className=\{cell\} data-ledger-total-notes \/><td className=\{cell\} data-ledger-total-stars \/>[^\n]*\n\s*<\/tr>\n\s*<\/tfoot>/); /* BOX-01 (2026-12-02): TOTAL's row closes the tfoot — the line under TOTAL, on the row's closing line, until then */ assert.doesNotMatch(s, /data-ledger-total-description/); // COALEVELS-01 (2026-11-27): the TOTAL row's last cell stands under NOTES — the description's cell left the row (ITEMS is under the label's span) · ROW-02 (2026-11-30) (PART 3): the line under TOTAL, on the row's closing line — `</tr>` then `</tfoot>` until then // RECWHAT-01 (2026-12-05): the TOTAL row's last cell stands under WHAT, after NOTES' // SHEETGROUPS-01 (2026-12-21): Experience's four blank cells close the TOTAL row — WHAT's with its group's line, then WHY's, NOTES' and STARS'; NOTES' then WHAT's until then
  // The notes: the toggle under the TOTAL row with the count's words; open, the lines each guarded by its count; the two uncounted lines unguarded.
  assert.doesNotMatch(s, /<button type="button" className="hover:text-text-primary" onClick=\{\(\) => setNotesOpen\(!notesOpen\)\} aria-expanded=\{notesOpen\} data-ledger-notes-toggle>\{notesToggleWords\(notesCount\(answer\.read\.value\.said, shown\.length\), notesOpen\)\}<\/button>/); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  // IDIOM-01 (Alex, 2026-10-24): the table element is DataTable's — the notes follow its mount in the section, as they followed </table>.
  for (const gone of ['data-ledger-notes>', 'data-ledger-notes-toggle', '{notesOpen && (', 'data-ledger-said>', // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
    '{shown.length > 0 && <p data-ledger-said-variance>{varianceCoverageWords(totals.withVariance, shown.length)}</p>}',
    '{shown.length > 0 && <p data-ledger-said-match>{matchCoverageWords(totals.withMatch, shown.length)}</p>}',
    '{answer.read.value.said.noLine > 0 && <p data-ledger-said-no-line>{noLineWords(answer.read.value.said.noLine, answer.read.value.said.doubled)}</p>}',
    '{answer.read.value.said.noStay > 0 && <p data-ledger-said-no-stay>{noStayWords(answer.read.value.said.noStay)}</p>}',
    '{answer.read.value.said.unplaced.length > 0 && <p data-ledger-said-unplaced>{unplacedWords(answer.read.value.said.unplaced)}</p>}',
    '{answer.read.value.said.notRecorded > 0 && <p data-ledger-said-not-recorded>{notRecordedWords(answer.read.value.said.notRecorded)}</p>}',
    '{leftOutTotal(answer.read.value.said.leftOut) > 0 && <p data-ledger-said-left-out>{leftOutWords(answer.read.value.said.leftOut)}</p>}',
    '{answer.read.value.said.notPlaced > 0 && <p data-ledger-said-not-placed>{notPlacedWords(answer.read.value.said.notPlaced)}</p>}',
    '<p data-ledger-said-today-rule>{TODAY_RULE_WORDS}</p>', '<p data-ledger-said-every-book>{EVERY_BOOK_WORDS}</p>', 'data-ledger-summary']) assert.equal(s.includes(gone), false, `${gone} — the notes and the summary are gone`); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.equal((s.match(/data-ledger-said>/g) ?? []).length, 0, 'no block'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  // No sentence of its own.
  const printed = [...s.matchAll(/>\{([^}]+)\}<\//g)].map((m) => m[1]);
  assert.ok(printed.length > 20);
  for (const p of printed) assert.doesNotMatch(p, /^'[^']*'$|^"[^"]*"$|^`[^`]*`$/, `${p} is not a literal sentence`);
  assert.doesNotMatch(s, />[A-Za-z][^<>{}]*[a-z][^<>{}]*</, 'no bare prose between tags');
  // IDIOM-01: the shared table prints no sentence of its own either — every word it prints is words.ts's.
  const printedT = [...t.matchAll(/>\{([^}]+)\}<\//g)].map((m) => m[1]);
  assert.ok(printedT.length >= 5);
  for (const p of printedT) assert.doesNotMatch(p, /^'[^']*'$|^"[^"]*"$|^`[^`]*`$/, `${p} is not a literal sentence`);
  assert.doesNotMatch(t, />[A-Za-z][^<>{}]*[a-z][^<>{}]*</, 'no bare prose between tags');
  // R5 nothing else: the picker, the route, the schema and the day card (beyond the one aria-label) are untouched. SHEET-04 (2026-11-30): the period controls, untouched here, are gone since — re-pointed to their absence below.
  assert.doesNotMatch(s, /PERIOD_KINDS\.map/); // SHEET-04 (2026-11-30): the period's chips stood until then
  assert.doesNotMatch(s, /disabled=\{kind === 'all'/); // SHEET-04 (2026-11-30): ‹ › (disabled on ALL) stood until then
  assert.match(s, /<LinkPicker kind=\{row\.address\.kind\} id=\{row\.address\.id\} instant=\{row\.address\.instant\} near=\{row\.day\} onChanged=\{\(\) => setWrites\(\(n\) => n \+ 1\)\} onClose=\{\(\) => setPicking\(null\)\} splitRows=\{splitDayRows\(rows, row\.day\)\} \/>/); // SPLIT-02 (2026-12-08): and the rows of the record's day for the split box — the rows loaded, never the rows shown (split02.test.ts); without splitRows until then
  for (const f of ['src/app/api/operations/ledger/route.ts', 'src/lib/operations/ledgerAnswer.ts', 'src/components/workbench/operations/ledger/LinkPicker.tsx', 'src/components/workbench/operations/day/DayCard.tsx', 'src/components/workbench/operations/day/dayCard.ts']) { // READS-01b (2026-11-07): the route's answer function too
    assert.doesNotMatch(code(f), /ColumnFilter|applyColumnFilters|sortRows|notesCount|SUB ACCOUNT/, `${f} knows nothing of LEDGER-04`);
  }
  assert.match(comments(RULES), /LEDGER-04 \(Alex, 2026-10-20\) — THE TABLE AFTER THE FIRST READ/);
  assert.match(comments(SECTION), /LEDGER-04 \(Alex, 2026-10-20\): AFTER THE FIRST READ/);
});
