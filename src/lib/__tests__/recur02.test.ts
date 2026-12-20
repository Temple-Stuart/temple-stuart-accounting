/**
 * RECUR-02 (Alex, 2026-12-01) — A RECURRING ROW REPEATS WITHIN ITS COVERS, AND ITS BUDGET IS THEIR TOTAL.
 *
 * "+ expense" takes COVERS on a recurring row: SHEET-03's refusal (COVERS_RECURRING_WORDS) is lifted. COVERS are read as on a one-time row (both or
 * neither, each a day, COVERS TO after COVERS FROM); then COVERS FROM must be its START DATE (COVERS_FROM_START_WORDS), an END DATE typed must be
 * COVERS TO — its last day (COVERS_END_WORDS), and a BUDGET is required (COVERS_BUDGET_WORDS): their total, shared over the rule's days from START
 * DATE through COVERS TO (the day module's own expansion, routineDay.ts routineOccurrencesOn, as firstRuleDay reads them) to the cent — else refused
 * with the two nearest totals that do (COVERS_UNEVEN_WORDS). The value: amount the day's share, `until` COVERS TO, `covers` null — a plan stores no
 * COVERS — and `share` { total, days, each } in cents. oneOffBody is unchanged: the line's BUDGET is the share, end_date COVERS TO. Under the row,
 * COVERS_SHARE_WORDS says it before any save. A one-time row's COVERS stay a booking; a recurring row with no COVERS is as it was (RECUR-01).
 *
 * The rule is DRIVEN — through expenseInput and oneOffBody, and the saved plan run through the ledger rule (buildRoutineBudgetLines, ledgerOf) over a
 * window; the form, the route and the paste are anchored to their source with comments stripped (TEST-TRUTH-01). Made-up names and amounts only
 * ("Harbor Diner", $96 over 8 days → $12 a day), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { COVERS_ORDER_WORDS, compileFormToRRule, isOnceRRule } from '../operations/rruleHelpers';
import { routineOccurrencesOn } from '../operations/routineDay';
import * as ledgerRule from '../operations/ledger';
import {
  COVERS_BUDGET_WORDS, COVERS_END_WORDS, COVERS_FROM_START_WORDS, COVERS_ONE_BLANK_WORDS, COVERS_SHARE_WORDS, COVERS_UNEVEN_WORDS, EMPTY_EXPENSE,
  dayTypedWords, expenseInput, ledgerOf, ledgerTotals, oneOffBody, planMinutesOf, routineClocksOf, routineSchedulesOf, totalBudgetOf, type ExpenseDraft, type ExpenseValues,
} from '../operations/ledger';

const SHEET_RULES = 'src/lib/operations/ledger.ts';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const ROUTE = 'src/app/api/operations/routines/route.ts';
const PASTE = 'src/lib/operations/pasteRows.ts';

const ZONE = 'Africa/Nairobi'; // UTC+3 the year round
/** A Monday — the plan's START DATE and its COVERS FROM. */
const MON = '2027-03-01';
/** COVERS TO — the Monday after: eight days, MON through it. */
const LAST = '2027-03-08';
/** The clock: the week before — every day of the plan is still ahead. */
const NOW = new Date('2027-02-22T09:00:00.000Z');
/** Supper at Harbor Diner, 19:30 to 20:30, daily within its COVERS — $96.00 their total, $12.00 a day. */
const DAILY: ExpenseDraft = { ...EMPTY_EXPENSE, day: MON, time: '19:30', end: '20:30', name: 'Harbor Diner', amount: '96.00', coa: '6150', book: 'P', recurring: 'recurring', frequency: 'FREQ=DAILY', coversFrom: MON, coversTo: LAST };
const read = (over: Partial<ExpenseDraft>) => expenseInput({ ...DAILY, ...over }, ZONE, NOW);
const valueOf = (over: Partial<ExpenseDraft>): ExpenseValues => {
  const got = read(over);
  if (!got.ok) return assert.fail(`refused on ${got.field}: ${got.message}`);
  return got.value;
};

test('C1 a daily row within its COVERS: amount the day’s share, `until` COVERS TO, `covers` null — a plan stores none — `share` its total, days and each; the create body’s line BUDGET the share, end_date COVERS TO, no COVERS', () => {
  const v = valueOf({});
  assert.deepEqual([v.amount, v.until, v.covers, v.share], ['12.00', LAST, null, { total: 9600, days: 8, each: 1200 }]);
  assert.deepEqual([v.day, v.endDate], [MON, MON], 'its START DATE — the day its END TIME is read on (RECUR-01)');
  assert.ok(v.rule !== null && v.rule.startsWith('FREQ=DAILY'), 'a plan');
  const body = oneOffBody(v);
  assert.deepEqual([body.cadence_mode, body.start_date, body.end_date, body.covers_from, body.covers_to, body.budget_amount], ['custom', MON, LAST, '', '', '']);
  assert.deepEqual(body.lines, [{ activity: 'Harbor Diner', budget_amount: '12.00', coa_code: '6150' }], 'its line’s BUDGET the day’s share');
  assert.equal(compileFormToRRule(body), body.custom_rrule, 'the create route’s own compile reads its rule back');
  assert.equal(valueOf({ amount: '96' }).amount, '12.00', 'the share in the money form the BUDGET is read in, however the total was typed');
});

test('C2 a weekly rule within its COVERS: its days are the rule’s — counted by the day module’s own expansion, the plan anchored on START DATE, ending COVERS TO', () => {
  const twice = valueOf({ frequency: 'FREQ=WEEKLY;BYDAY=MO,TH', coversTo: '2027-03-14' }); // Mondays and Thursdays: the 1st, 4th, 8th and 11th
  assert.deepEqual([twice.share, twice.amount, twice.until], [{ total: 9600, days: 4, each: 2400 }, '24.00', '2027-03-14']);
  const onLast = valueOf({ frequency: 'FREQ=WEEKLY;BYDAY=MO,TH', coversTo: '2027-03-15' }); // COVERS TO a Monday — its own day counts
  assert.deepEqual([onLast.share, onLast.amount], [{ total: 9600, days: 5, each: 1920 }, '19.20']);
  if (twice.rule === null) return assert.fail('a plan');
  const plan = { timezone: ZONE, schedule_rrule: twice.rule, start_date: new Date(`${MON}T00:00:00.000Z`), end_date: new Date('2027-03-14T00:00:00.000Z'), removed_days: [] };
  assert.equal(routineOccurrencesOn(plan, MON, '2027-03-14').length, 4, 'the same count, read straight from the day module');
});

test('C3 a total that does not share to the cent: refused by name on BUDGET, with the two nearest totals that do — each day’s cents rounded down and up, × its days; each of those two saves', () => {
  assert.deepEqual(read({ amount: '95.00' }), { ok: false, field: 'amount', message: COVERS_UNEVEN_WORDS(9500, 8, 9496, 9504) });
  assert.equal(COVERS_UNEVEN_WORDS(9500, 8, 9496, 9504), '$95.00 does not share evenly over 8 days — $11.87 a day is $94.96, $11.88 a day is $95.04');
  assert.deepEqual([valueOf({ amount: '94.96' }).share, valueOf({ amount: '94.96' }).amount], [{ total: 9496, days: 8, each: 1187 }, '11.87']);
  assert.deepEqual([valueOf({ amount: '95.04' }).share, valueOf({ amount: '95.04' }).amount], [{ total: 9504, days: 8, each: 1188 }, '11.88']);
});

test('C4 COVERS FROM that is not its START DATE: refused by name on COVERS FROM — after it or before it', () => {
  assert.equal(COVERS_FROM_START_WORDS, 'on a recurring row Coverage Start is its Start Date — its first day'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  for (const coversFrom of ['2027-03-02', '2027-02-26']) assert.deepEqual(read({ coversFrom }), { ok: false, field: 'coversFrom', message: COVERS_FROM_START_WORDS }, coversFrom);
});

test('C5 an END DATE other than COVERS TO: refused by name on END DATE — within the COVERS or past them; END DATE equal to COVERS TO saves', () => {
  assert.equal(COVERS_END_WORDS, 'on a recurring row Coverage End is its last day — make End Date that day, or leave it blank'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  for (const endDate of ['2027-03-05', '2027-03-09']) assert.deepEqual(read({ endDate }), { ok: false, field: 'endDate', message: COVERS_END_WORDS }, endDate);
  const same = valueOf({ endDate: LAST });
  assert.deepEqual([same.until, same.share], [LAST, { total: 9600, days: 8, each: 1200 }]);
});

test('C6 END DATE blank: its last day is COVERS TO — `until`, and the create body’s end_date', () => {
  for (const endDate of ['', '   ']) {
    const v = valueOf({ endDate });
    assert.deepEqual([v.until, oneOffBody(v).end_date], [LAST, LAST], JSON.stringify(endDate));
  }
});

test('C7 no BUDGET: refused by name on BUDGET — COVERS share one', () => {
  assert.equal(COVERS_BUDGET_WORDS, 'on a recurring row COVERS share a Budgeted Cost — type their total'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  for (const amount of ['', '   ']) assert.deepEqual(read({ amount }), { ok: false, field: 'amount', message: COVERS_BUDGET_WORDS }, JSON.stringify(amount));
});

test('C8 COVERS read as on a one-time row: one box blank refused on that box (COVERS_ONE_BLANK_WORDS); a box that is no day, and COVERS TO not after COVERS FROM, refused as before', () => {
  assert.deepEqual(read({ coversTo: '' }), { ok: false, field: 'coversTo', message: COVERS_ONE_BLANK_WORDS });
  assert.deepEqual(read({ coversFrom: '' }), { ok: false, field: 'coversFrom', message: COVERS_ONE_BLANK_WORDS });
  assert.deepEqual(read({ coversTo: '2027-03-32' }), { ok: false, field: 'coversTo', message: dayTypedWords('2027-03-32') });
  assert.deepEqual(read({ coversTo: MON }), { ok: false, field: 'coversTo', message: COVERS_ORDER_WORDS });
});

test('C9 the line under the row, before any save: COVERS_SHARE_WORDS from expenseInput’s own value — its total over its days, START DATE → COVERS TO, each day’s share; read as he types, beside the zone words', () => {
  assert.equal(COVERS_SHARE_WORDS(valueOf({})), '$96.00 over 8 days, 2027-03-01 → 2027-03-08 — $12.00 a day');
  assert.equal(COVERS_SHARE_WORDS(valueOf({ frequency: 'FREQ=WEEKLY;BYDAY=MO,TH', coversTo: '2027-03-14' })), '$96.00 over 4 days, 2027-03-01 → 2027-03-14 — $24.00 a day');
  assert.throws(() => COVERS_SHARE_WORDS(valueOf({ coversFrom: '', coversTo: '' })), /reads with no share/, 'said only of a row that reads with one');
  const f = code(FORM);
  assert.match(f, /const said = zone === null \? null : expenseInput\(\{ \.\.\.draft, vendorName: vendorTyped, viaName: viaTyped \}, zone, new Date\(\)\);/, 'the rule, read as he types — the VENDOR typed among the boxes'); // VIA-01 (2026-11-30): and the BOOKED VIA typed
  assert.match(f, /\{zone !== null && <span className="text-text-muted" data-ledger-expense-zone>\{zoneWords\(zone\)\}<\/span>\}\n\s*\{said !== null && said\.ok && said\.value\.share !== null && <span className="text-text-muted" data-ledger-expense-share>\{COVERS_SHARE_WORDS\(said\.value\)\}<\/span>\}/, 'the line beside the zone words, while the row reads with a share');
});

test('C10 the saved plans on the sheet: each routine as the create body makes it, run through the ledger rule over a window — its rows number its days, each the day’s share, and sum to its total; TOTAL counts both', () => {
  const FROM = '2027-02-22';
  const TO = '2027-03-21';
  const window = (clock: string): string => `1970-01-01T${clock}:00.000Z`;
  /** The routine the create route makes of the body (routines/route.ts) — no COVERS and no routine-level money ('' is none), its rule its own compile, its one line at step 0 — and its words as the loader reads them. */
  const savedOf = (id: string, v: ExpenseValues): { readonly plan: RoutinePlanInput; readonly words: RoutineWords } => {
    const body = oneOffBody(v);
    assert.deepEqual([body.covers_from, body.covers_to, body.budget_amount, body.coa_code, body.role, body.lines.length], ['', '', '', '', 'place', 1]);
    const line = { id: `${id}-line`, stepOrder: 0, budgetAmount: body.lines[0].budget_amount, coaCode: body.lines[0].coa_code, durationMinutes: null, timeOfDay: null };
    return {
      plan: {
        id, name: body.name, entityId: body.entity_id, entityType: 'personal', timezone: body.timezone, scheduleRrule: compileFormToRRule(body), startDate: body.start_date, endDate: body.end_date,
        covers: null, removedDays: [], budgetAmount: null, coaCode: null, startTime: window(body.start_time), endTime: window(body.end_time), role: 'place', steps: [line],
      },
      words: { name: body.name, timezone: body.timezone, steps: new Map([[line.id, { activity: body.lines[0].activity, timeOfDay: line.timeOfDay }]]) },
    };
  };
  const saved = [savedOf('diner', valueOf({})), savedOf('lessons', valueOf({ name: 'Pier Lessons', time: '08:00', end: '09:00', frequency: 'FREQ=WEEKLY;BYDAY=MO,TH', coversTo: '2027-03-14' }))];
  const plans = saved.map((s) => s.plan);
  const built = buildRoutineBudgetLines(plans, FROM, TO);
  assert.deepEqual(built.notPlaced, []);
  const ledger = ledgerOf({
    from: FROM, to: TO, now: NOW, records: [], links: [], hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, // HOST-03 (2026-12-18): the input says its hosted events — none here
    lineItems: new Map(saved.flatMap((s) => [...s.words.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: new Map(saved.map((s): [string, RoutineWords] => [s.plan.id, s.words])), roles: new Map(plans.map((r): [string, string] => [r.id, r.role])),
    locations: new Map(plans.map((r): [string, null] => [r.id, null])), once: new Map(plans.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
    clocks: routineClocksOf(plans), schedules: routineSchedulesOf(plans), subAccounts: [], minutes: planMinutesOf(plans), vendors: [], places: new Map(plans.map((r): [string, string | null] => [r.id, null])),
    accounts: [{ entityId: 'P', code: '6150', name: 'Suppers' }], books: [{ id: 'P', entityType: 'personal' }],
  });
  const diner = ledger.sheet.filter((r) => r.description === 'Harbor Diner');
  assert.deepEqual(diner.map((r) => r.day).sort(), ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07', '2027-03-08'], 'eight rows — its days, none past COVERS TO');
  assert.deepEqual(diner.map((r) => r.cents), Array(8).fill(1200), 'each the day’s share');
  assert.equal(ledgerTotals(diner).budgetCents, 9600, 'their TOTAL its total');
  const lessons = ledger.sheet.filter((r) => r.description === 'Pier Lessons');
  assert.deepEqual(lessons.map((r) => r.day).sort(), ['2027-03-01', '2027-03-04', '2027-03-08', '2027-03-11']);
  assert.deepEqual(lessons.map((r) => r.cents), Array(4).fill(2400));
  assert.equal(ledgerTotals(lessons).budgetCents, 9600);
  assert.equal(ledger.sheet.length, 12, 'nothing else on the sheet');
  assert.equal(totalBudgetOf(ledger.sheet, [], false, { from: FROM, to: TO }).cents, 19200, 'TOTAL counts both plans — each at its total');
});

test('C11 a one-time row’s COVERS: a booking, exactly as before — its days kept, its BUDGET its price, no share, no `until`; the body sends the days', () => {
  const stay = valueOf({ recurring: 'one-time', frequency: '' });
  assert.deepEqual([stay.covers, stay.amount, stay.share, stay.until, stay.rule], [{ from: MON, to: LAST }, '96.00', null, null, null]);
  const body = oneOffBody(stay);
  assert.deepEqual([body.covers_from, body.covers_to, body.cadence_mode, body.lines[0].budget_amount], [MON, LAST, 'once', '96.00']);
  assert.ok(read({ recurring: 'one-time', frequency: '', amount: '95.00' }).ok, 'a booking’s price need not share evenly — its DAILY COST is the sheet’s, half up');
});

test('C12 a recurring row with no COVERS, as before: BUDGET each day’s, no share; END DATE its last day (RECUR-01), or none', () => {
  const plain = valueOf({ coversFrom: '', coversTo: '' });
  assert.deepEqual([plain.amount, plain.share, plain.until, plain.covers], ['96.00', null, null, null]);
  assert.deepEqual([oneOffBody(plain).lines[0].budget_amount, oneOffBody(plain).end_date], ['96.00', '']);
  const ending = valueOf({ coversFrom: '', coversTo: '', endDate: '2027-03-05' });
  assert.deepEqual([ending.until, ending.share, oneOffBody(ending).end_date], ['2027-03-05', null, '2027-03-05']);
  assert.ok(read({ coversFrom: '', coversTo: '', amount: '' }).ok, 'a plan with no BUDGET, as before');
});

test('C13 in the source: SHEET-03’s refusal and its words are gone; a recurring row’s COVERS read in order; oneOffBody, the create route and the paste stand', () => {
  assert.equal('COVERS_RECURRING_WORDS' in ledgerRule, false, 'the words are gone');
  const rules = code(SHEET_RULES);
  assert.doesNotMatch(rules, /COVERS_RECURRING_WORDS/);
  assert.match(rules, /if \(coversTo <= coversFrom\) return refuseExpense\('coversTo', COVERS_ORDER_WORDS\);\n\s*if \(rule === null\) \{\n\s*covers = \{ from: coversFrom, to: coversTo \};\n\s*\} else \{\n\s*if \(coversFrom !== draft\.day\) return refuseExpense\('coversFrom', COVERS_FROM_START_WORDS\);\n\s*if \(until !== null && until !== coversTo\) return refuseExpense\('endDate', COVERS_END_WORDS\);\n\s*if \(budgetCents === null\) return refuseExpense\('amount', COVERS_BUDGET_WORDS\);\n\s*const days = routineOccurrencesOn\(/, 'read as on a one-time row; then COVERS FROM, END DATE, BUDGET, in that order; its days the day module’s');
  // oneOffBody, unchanged: the line's BUDGET the value's amount; COVERS a booking's alone.
  assert.ok(rules.includes('lines: [{ activity: v.name, budget_amount: v.amount, coa_code: v.coa, ...(v.lineItems === null ? {} : { items: v.lineItems }) }],')); // ITEMS-01 (2026-12-01): and a recurring row's ITEMS on its line — a one-time row's line carries no `items` key; `coa_code: v.coa }],` until then
  assert.match(rules, /covers_from: v\.covers === null \? '' : v\.covers\.from, covers_to: v\.covers === null \? '' : v\.covers\.to,/);
  // The create route, unchanged: COVERS on a plan refused — a plan sends none; end_date read as it was.
  const route = code(ROUTE);
  assert.match(route, /if \(!once && coversFromResult\.value !== null\) \{\n\s*return NextResponse\.json\(\{ error: 'Validation', field: 'covers_from', message: COVERS_ONE_OFF_WORDS \}, \{ status: 400 \}\);/);
  assert.ok(route.includes("const endResult = parseDateOrNull(body.end_date, 'end_date');"));
  // The paste's drafts, one-time.
  assert.ok(code(PASTE).includes("end: '', tag: '', viaTag: '', why: cells.whyPicked === null ? '' : cells.whyPicked, notes: '', what: '', recurring: 'one-time', frequency: '',")); // VIA-01 (2026-11-30): the paste hands the booked via's tag blank too — set LAST, as the vendor's · PLANWHY-01 (2026-12-04): the paste hands the row's Why in its box // RECWHAT-01 (2026-12-05): the draft says its WHAT — blank: the paste reads no What column in this part
});
