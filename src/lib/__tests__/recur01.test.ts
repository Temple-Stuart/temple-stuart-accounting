/**
 * RECUR-01 (Alex, 2026-11-30) — A RECURRING ROW'S END DATE IS ITS LAST DAY.
 *
 * "+ expense" takes END DATE on a recurring row as the plan's last day: SHEET-03's refusal (RECURRING_END_DATE_WORDS) is lifted, and the row's create
 * body carries it as end_date. END DATE is read as before — a day, not before START DATE. The value carries `until`: a recurring row's END DATE as
 * typed (one equal to its START DATE is a plan of one day), null when blank (a plan with no end), null on a one-time row. `endDate` keeps its
 * meaning: a one-time row's last day; on a recurring row its START DATE, the day its END TIME is read on. The create route reads end_date as it
 * did (parseDateOrNull, on or after start_date) — unchanged. Nothing else moves: COVERS stay a one-time row's; ITEMS on a stop still ahead still
 * need its VENDOR; the form's END DATE box, the paste's one-time drafts and a repeating day's whole-plan END DATE cell are as they were.
 *
 * The rule is DRIVEN; the route, the form, the paste and the cell are anchored to their source with comments stripped (TEST-TRUTH-01).
 * Made-up names only ("Harbor Diner"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import * as ledgerRule from '../operations/ledger';
import {
  COVERS_END_WORDS, EMPTY_EXPENSE, ITEMS_PLANNED_NO_VENDOR_WORDS, dayTypedWords, endDateBeforeWords, expenseInput, oneOffBody, type ExpenseDraft, // RECUR-02 (2026-12-01): COVERS_RECURRING_WORDS imported here until then — the refusal is lifted
} from '../operations/ledger';

const SHEET_RULES = 'src/lib/operations/ledger.ts';
const ROUTE = 'src/app/api/operations/routines/route.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const PASTE = 'src/lib/operations/pasteRows.ts';

const ZONE = 'Africa/Nairobi'; // UTC+3 the year round
/** A Monday — the plan's first day. */
const MON = '2027-03-01';
/** The clock: the week before — every stop of the plan is still ahead. */
const NOW = new Date('2027-02-22T09:00:00.000Z');
/** Dinner at Harbor Diner, 19:30 to 20:30, daily from Monday — a recurring row with a START TIME and its END TIME. */
const DAILY: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '19:30', end: '20:30', name: 'Harbor Diner', amount: '12.50', coa: '6150', book: 'P', recurring: 'recurring', frequency: 'FREQ=DAILY' };
const read = (over: Partial<ExpenseDraft>) => expenseInput({ ...DAILY, ...over }, ZONE, NOW);
const valueOf = (over: Partial<ExpenseDraft>) => {
  const got = read(over);
  if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
  return got.value;
};

test('R1 a recurring row with END DATE: `until` is it — the plan’s last day; `endDate` stays its START DATE; the create body’s end_date is it', () => {
  const v = valueOf({ endDate: '2027-03-10' });
  assert.equal(v.until, '2027-03-10');
  assert.equal(v.endDate, MON, 'its START DATE — the day its END TIME is read on');
  assert.ok(v.rule !== null && v.rule.startsWith('FREQ=DAILY'), 'a plan');
  assert.equal(v.minutes, 60, 'END TIME read on its own day');
  const body = oneOffBody(v);
  assert.deepEqual([body.start_date, body.end_date, body.cadence_mode, body.custom_rrule], [MON, '2027-03-10', 'custom', v.rule]);
  assert.equal(body.name, 'Harbor Diner · 2027-03-01 19:30', 'a plan is named as a one-off is — its TYPE, its START DATE and its START TIME'); // PLANNAME-01 (2026-12-02): 'Harbor Diner' until then — its bare TYPE
});

test('R2 END DATE blank on a recurring row: `until` null — a plan with no end; the create body’s end_date \'\', as before', () => {
  const v = valueOf({ endDate: '' });
  assert.equal(v.until, null);
  assert.equal(v.endDate, MON);
  assert.equal(oneOffBody(v).end_date, '', 'the route reads \'\' as none');
  assert.equal(valueOf({ endDate: '   ' }).until, null, 'spaces are blank');
});

test('R3 END DATE equal to START DATE: a plan of one day — `until` that day, sent as end_date', () => {
  const v = valueOf({ endDate: MON });
  assert.equal(v.until, MON);
  assert.equal(oneOffBody(v).end_date, MON);
});

test('R4 END DATE before START DATE on a recurring row: refused by endDateBeforeWords, as on a one-time row; one that is not a day, by dayTypedWords', () => {
  assert.deepEqual(read({ endDate: '2027-02-28' }), { ok: false, field: 'endDate', message: endDateBeforeWords(MON, '2027-02-28') });
  assert.deepEqual(read({ recurring: 'one-time', frequency: '', endDate: '2027-02-28' }), { ok: false, field: 'endDate', message: endDateBeforeWords(MON, '2027-02-28') }, 'the same on a one-time row');
  assert.deepEqual(read({ endDate: 'next week' }), { ok: false, field: 'endDate', message: dayTypedWords('next week') });
});

test('R5 the last day need not be a day the rule falls on — end_date bounds the rule’s days, as for every plan', () => {
  const v = valueOf({ frequency: 'FREQ=WEEKLY;BYDAY=MO', endDate: '2027-03-17' }); // Mondays, to a Wednesday
  assert.equal(v.until, '2027-03-17');
  assert.equal(oneOffBody(v).end_date, '2027-03-17');
});

test('R6 a one-time row is unchanged: `until` null; `endDate` its own last day, sent as end_date', () => {
  const later = valueOf({ recurring: 'one-time', frequency: '', endDate: '2027-03-03' });
  assert.deepEqual([later.until, later.rule, later.endDate, oneOffBody(later).end_date], [null, null, '2027-03-03', '2027-03-03']);
  const oneDay = valueOf({ recurring: 'one-time', frequency: '', endDate: '' });
  assert.deepEqual([oneDay.until, oneDay.endDate, oneOffBody(oneDay).end_date], [null, MON, MON], 'blank: its START DATE, as before');
});

test('R7 nothing else lifts: ITEMS on a stop still ahead still need its VENDOR (ITEMS-01, 2026-12-01: on a one-time row — a recurring row’s are its line’s, no VENDOR needed) — and COVERS on a recurring row (RECUR-02, 2026-12-01: the days it repeats within; refused, END DATE or none, until then) take END DATE as their last day', () => {
  // RECUR-02 (2026-12-01): COVERS on a recurring row are the days it repeats within — END DATE blank, its last day COVERS TO; one that is not COVERS TO, refused on END DATE.
  assert.deepEqual(read({ endDate: '2027-03-10', coversFrom: '2027-03-01', coversTo: '2027-03-05' }), { ok: false, field: 'endDate', message: COVERS_END_WORDS }); // RECUR-02 (2026-12-01): { ok: false, field: 'coversFrom', message: COVERS_RECURRING_WORDS }, END DATE '' or '2027-03-10', until then
  const within = valueOf({ endDate: '', coversFrom: '2027-03-01', coversTo: '2027-03-05' }); assert.deepEqual([within.until, within.covers, within.share, within.amount], ['2027-03-05', null, { total: 1250, days: 5, each: 250 }, '2.50'], 'five days, 12.50 their total');
  // RECUR-02 (2026-12-01): COVERS_RECURRING_WORDS — 'a booking does not repeat — leave COVERS blank on a recurring row' — pinned here until then.
  assert.deepEqual(read({ recurring: 'one-time', frequency: '', note: 'the set dinner' }), { ok: false, field: 'note', message: ITEMS_PLANNED_NO_VENDOR_WORDS }, 'a one-time row ahead still needs its VENDOR'); const lined = valueOf({ endDate: '2027-03-10', note: 'the set dinner' }); assert.deepEqual([lined.lineItems, lined.items, oneOffBody(lined).lines[0].items], ['the set dinner', null, 'the set dinner'], 'a recurring row’s are its line’s — no VENDOR needed, the vendor write none'); // ITEMS-01 (2026-12-01): a recurring row's ITEMS are its line's — refused on it in ITEMS_PLANNED_NO_VENDOR_WORDS until then
  const withVendor = valueOf({ endDate: '2027-03-10', note: 'the set dinner', vendorName: 'Harbor Diner' });
  assert.deepEqual([withVendor.items, withVendor.lineItems, withVendor.until], [null, 'the set dinner', '2027-03-10'], 'with its VENDOR too: the line’s ITEMS, the vendor’s none — and its last day'); // ITEMS-01 (2026-12-01): the vendor's planned items ('the set dinner') until then
});

test('R8 in the source: SHEET-03’s refusal and its words are gone; `until` read after the rule; the create route reads end_date as it did; the form’s END DATE box, the paste’s one-time drafts and a repeating day’s whole-plan END DATE cell stand', () => {
  const rules = code(SHEET_RULES);
  assert.equal('RECURRING_END_DATE_WORDS' in ledgerRule, false, 'the words are gone');
  assert.doesNotMatch(rules, /RECURRING_END_DATE_WORDS|refuseExpense\('endDate', RECURRING/);
  assert.match(rules, /\} else if \(draft\.frequency\.trim\(\) !== ''\) return refuseExpense\('frequency', FREQUENCY_ONE_TIME_WORDS\);\n\s*const until = rule !== null && draft\.endDate\.trim\(\) !== '' \? endDate : null;/, '`until` read where the refusal stood, after the rule');
  assert.ok(rules.includes("endDate: rule === null ? endDate : draft.day, rule, covers, place: place.kind === 'place' ? place.place : null, until: share === null ? until : coversTo, share,"), 'the value'); // RECUR-02 (2026-12-01): and within its COVERS, its last day COVERS TO, and its share — `until,` until then
  assert.match(rules, /start_date: v\.day, end_date: v\.rule === null \? v\.endDate\s*: v\.until === null \? ''\s*: v\.until\s*,/, 'the create body: a one-time row’s endDate; a recurring row’s `until`, or \'\' with none');
  // The create route, unchanged: end_date read by parseDateOrNull ('' is none), one before start_date refused.
  const route = code(ROUTE);
  assert.ok(route.includes("const endResult = parseDateOrNull(body.end_date, 'end_date');"));
  assert.match(route, /if \(startResult\.value && endResult\.value && startResult\.value > endResult\.value\) \{\n\s*return NextResponse\.json\(\n\s*\{ error: 'Validation', field: 'end_date', message: 'end_date must be on or after start_date' \},\n\s*\{ status: 400 \}\n\s*\);\n\s*\}/);
  assert.ok(route.includes("if (v === null || v === undefined || v === '') return { value: null, error: null };"), "'' read as none");
  // The form, the paste and the cell, as they were.
  assert.ok(code(FORM).includes("case 'endDate': return <ColumnBox column=\"endDate\" value={draft.endDate} onChange={set('endDate')} />;"), 'END DATE a box on every row');
  assert.ok(code(PASTE).includes("end: '', tag: '', viaTag: '', why: cells.whyPicked === null ? '' : cells.whyPicked, notes: '', what: '', recurring: 'one-time', frequency: '',"), 'the paste’s drafts one-time'); // VIA-01 (2026-11-30): the paste hands the booked via's tag blank too — set LAST, as the vendor's · PLANWHY-01 (2026-12-04): the paste hands the row's Why in its box // RECWHAT-01 (2026-12-05): the draft says its WHAT — blank: the paste reads no What column in this part
  assert.match(rules, /if \(!editing\.once && \(column === 'book' \|\| column === 'endDate' \|\| \(column === 'subAccountName' && editing\.lineId === null\)\)\) return \{ refusal: REPEATING_WHOLE_WORDS\(editing\.routineName, headWordOf\(column\)\) \};/, 'on a day of a repeating plan, END DATE the whole plan’s');
});
