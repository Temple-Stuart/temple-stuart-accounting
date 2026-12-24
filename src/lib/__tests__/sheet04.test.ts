/**
 * SHEET-04 (Alex, 2026-11-30) — EVERY ROW, ALWAYS; ITEMS ON A STOP AHEAD ARE ITS PLANNED ITEMS.
 *
 * PART 1 — every row, always. ALL's span is worked out from the caller's own rows (ledger.ts allSpanOf, over ONE
 * user-scoped aggregate — ledgerAnswer.ts allSpanAsked); the ledger GET takes `all=1&today=YYYY-MM-DD` and nothing else
 * (allAskInput), its from/to read as before; the time sheet reads ALL once and after every write (ledgerReads.ts
 * readLedgerAll) — no period buttons, no ‹ ›, no date box; the span's words over the answer's own from and to.
 *
 * PART 2 — ITEMS on a stop that takes no record (a stop still ahead, a charge) are its planned items: kept with its VENDOR in the one
 * vendor write (vendorBody → the plan-vendors POST's own `items`), read by that route's own rule; no VENDOR → refused by name before any
 * write (ITEMS_PLANNED_NO_VENDOR_WORDS). ACTUAL, STARS and NOTES stay refused there; on a past stop ITEMS stay the record's.
 *
 * The rules are pure and DRIVEN; the aggregate is driven over a fake client; the client read over a fake fetch; the route
 * and the section are anchored to their source with comments stripped (TEST-TRUTH-01). Made-up names, 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import {
  ALL_MIX_WORDS, LEDGER_SPAN_MAX_DAYS, TODAY_ALONE_WORDS, allAskInput, allOrderWords, allParamWords, allSpanOf, spanInput, // SHEET-04b (2026-12-02): allSpanWords went — ALL has no day limit; spanInput keeps FROM and TO's
  ledgerFailedWords, noRowsWords, orderWords, periodWords, spanDays, spanWords, todayParamWords,
  EMPTY_EXPENSE, ITEMS_PLANNED_NO_VENDOR_WORDS, NOTE_CONTROL_WORDS, aheadFieldWords, chargeFieldWords, expenseInput, recordBody, vendorBody, type ExpenseDraft,
} from '../operations/ledger';
import { allSpanAsked } from '../operations/ledgerAnswer';
import { PLANNED_ITEMS_MAX, readPlannedItems } from '../operations/planVendor';
import { readLedgerAll } from '@/components/workbench/operations/ledger/ledgerReads';

const ROUTE = 'src/app/api/operations/ledger/route.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const READS = 'src/components/workbench/operations/ledger/ledgerReads.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const WRITES = 'src/components/workbench/operations/ledger/ledgerWrites.ts';

const TODAY = '2027-03-10';
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
const none = { firstStart: null, lastEnd: null, lastCoversTo: null, firstDays: [] } as const; // SHEET-04b (2026-12-02): AllSpanFacts' firstDays — each later open-ended plan's first day; none in this file's facts

function inOrder(text: string, parts: readonly string[], message: string): void {
  let at = -1;
  for (const part of parts) {
    const next = text.indexOf(part, at + 1);
    assert.notEqual(next, -1, `${message}: ${JSON.stringify(part.slice(0, 90))} — missing, or out of order`);
    at = next;
  }
}

// ── PART 1 · A · THE RULE (allSpanOf) ───────────────────────────────────────

test('P1-A1 allSpanOf: no routine → from = to = today; FROM the earliest start day; TO the latest of today, the latest end_date and the latest covers_to', () => {
  assert.deepEqual(allSpanOf(none, TODAY), { ok: true, from: TODAY, to: TODAY }, 'no routine: today alone');
  // An open-ended plan (no end) started earlier: it shows its days from its start through today.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: null, lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: '2027-01-04', to: TODAY }); // SHEET-04b (2026-12-02): firstDays none
  // A one-off ("Gull Island Ferry") or an ending plan whose last day is ahead: TO is that day.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-05-20', lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: '2027-01-04', to: '2027-05-20' }); // SHEET-04b (2026-12-02): firstDays none
  // A booking ("Harbor Hostel") whose COVERS TO is later still: TO is its covers_to.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-05-20', lastCoversTo: '2027-06-02', firstDays: [] }, TODAY), { ok: true, from: '2027-01-04', to: '2027-06-02' }); // SHEET-04b (2026-12-02): firstDays none
  // A covers_to before the latest end: the end wins.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-06-02', lastCoversTo: '2027-05-20', firstDays: [] }, TODAY), { ok: true, from: '2027-01-04', to: '2027-06-02' }); // SHEET-04b (2026-12-02): firstDays none
  // Last days behind today never pull TO back: today is always in the span.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-02-01', lastCoversTo: '2027-02-10', firstDays: [] }, TODAY), { ok: true, from: '2027-01-04', to: TODAY }); // SHEET-04b (2026-12-02): firstDays none
  // A start ahead of today with a last day after it (a future one-off): the span is the routine's own.
  assert.deepEqual(allSpanOf({ firstStart: '2027-04-01', lastEnd: '2027-04-03', lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: '2027-04-01', to: '2027-04-03' }); // SHEET-04b (2026-12-02): firstDays none
  // No routine names a start day (plans saved with no start_date) — FROM is today, as with no routine; an end ahead is still TO.
  assert.deepEqual(allSpanOf({ firstStart: null, lastEnd: '2027-04-01', lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: TODAY, to: '2027-04-01' }); // SHEET-04b (2026-12-02): firstDays none
});

test('P1-A2 (re-pointed by SHEET-04b, 2026-12-02 — Alex’s yes: ALL has no day limit; past LEDGER_SPAN_MAX_DAYS refused by name in spanWords’ terms until then) allSpanOf: any span whole, never clamped — FROM and TO keep their limit; a FROM after TO refused in orderWords’ terms; a day that is not one throws', () => {
  assert.equal(LEDGER_SPAN_MAX_DAYS, 400);
  assert.equal(spanDays('2027-01-01', '2028-02-04'), 400);
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-01', lastEnd: '2028-02-04', lastCoversTo: null, firstDays: [] }, TODAY), { ok: true, from: '2027-01-01', to: '2028-02-04' }, '400 days exactly'); // SHEET-04b (2026-12-02): firstDays none
  const whole = allSpanOf({ firstStart: '2027-01-01', lastEnd: null, lastCoversTo: '2028-02-05', firstDays: [] }, TODAY); // SHEET-04b (2026-12-02): `refused` until then
  assert.deepEqual(whole, { ok: true, from: '2027-01-01', to: '2028-02-05' }, '401 days: the whole span'); // SHEET-04b (2026-12-02): refused 'ALL, 2027-01-01 to 2028-02-05: from and to span 401 days — at most 400' until then
  assert.ok(whole.ok && spanDays(whole.from, whole.to) === 401, 'never clamped — the span is the rows’ own'); // SHEET-04b (2026-12-02): no span rode its refusal until then
  assert.deepEqual(spanInput('2027-01-01', '2028-02-05'), { ok: false, field: 'to', message: spanWords(401) }, 'FROM and TO keep their limit, in spanWords’ terms'); // SHEET-04b (2026-12-02): allSpanWords in spanWords' terms until then
  // Open-ended plans alone, each starting after today: the first day is after the last — refused, never turned round or moved.
  assert.deepEqual(allSpanOf({ firstStart: '2027-04-05', lastEnd: null, lastCoversTo: null, firstDays: [] }, TODAY), { ok: false, field: 'all', message: 'ALL, 2027-04-05 to 2027-03-10: to 2027-03-10 is before from 2027-04-05' }); // SHEET-04b (2026-12-02): firstDays none
  assert.equal(allOrderWords('2027-04-05', TODAY), `ALL, 2027-04-05 to ${TODAY}: ${orderWords('2027-04-05', TODAY)}`, 'in orderWords’ terms');
  assert.throws(() => allSpanOf(none, '2027-02-30'), /ledger: ALL's "2027-02-30" is not a 'YYYY-MM-DD' day/);
  assert.throws(() => allSpanOf({ firstStart: '03/01/2027', lastEnd: null, lastCoversTo: null, firstDays: [] }, TODAY), /is not a 'YYYY-MM-DD' day/); // SHEET-04b (2026-12-02): firstDays none
});

// ── PART 1 · B · THE ASK (allAskInput) ──────────────────────────────────────

test('P1-B1 allAskInput: all=1 with a real today, and nothing else; neither given → the span’s from and to as ever; a mix, all≠1, today alone or a today that is no day refused by name', () => {
  assert.deepEqual(allAskInput(null, null, '2027-03-01', '2027-03-31'), { ok: true, all: false }, 'from and to: the span, as ever');
  assert.deepEqual(allAskInput(null, null, null, null), { ok: true, all: false }, 'nothing: the span’s own refusal names from, as ever');
  assert.deepEqual(allAskInput('1', TODAY, null, null), { ok: true, all: true, today: TODAY });
  assert.deepEqual(allAskInput('1', null, null, null), { ok: false, field: 'today', message: "today null is not a 'YYYY-MM-DD' day" });
  assert.deepEqual(allAskInput('1', '2027-02-30', null, null), { ok: false, field: 'today', message: todayParamWords('2027-02-30') }, 'a real day — no Feb 30');
  for (const all of ['2', '', 'true', '0']) assert.deepEqual(allAskInput(all, TODAY, null, null), { ok: false, field: 'all', message: allParamWords(all) }, `all=${JSON.stringify(all)}`);
  assert.equal(allParamWords('2'), 'all "2" is 1, or absent');
  // A mix of both is refused by name, whichever of each is given.
  assert.deepEqual(allAskInput('1', TODAY, '2027-03-01', null), { ok: false, field: 'all', message: ALL_MIX_WORDS });
  assert.deepEqual(allAskInput('1', TODAY, null, '2027-03-31'), { ok: false, field: 'all', message: ALL_MIX_WORDS });
  assert.deepEqual(allAskInput(null, TODAY, '2027-03-01', '2027-03-31'), { ok: false, field: 'today', message: ALL_MIX_WORDS });
  assert.deepEqual(allAskInput(null, TODAY, null, null), { ok: false, field: 'today', message: TODAY_ALONE_WORDS });
  assert.equal(ALL_MIX_WORDS, 'all=1 with today asks for ALL; from and to ask for a span — ask one or the other');
  assert.equal(TODAY_ALONE_WORDS, 'today is asked with all=1');
});

// ── PART 1 · C · THE ONE AGGREGATE (allSpanAsked) ───────────────────────────

test('P1-C1 allSpanAsked: ONE aggregate, user-scoped, over the active routines — the earliest start_date, the latest end_date and covers_to, read as days; allSpanOf decides (re-pointed by SHEET-04b, 2026-12-02: then ONE read of the open-ended plans starting after its TO — none here)', async () => {
  const calls: unknown[] = [];
  const at = (day: string) => new Date(`${day}T00:00:00.000Z`);
  const dbOf = (answer: unknown) => ({ operations_routines: { aggregate: async (args: unknown) => { calls.push(args); return answer; }, findMany: async (args: unknown) => { calls.push(args); return []; } } }) as unknown as Parameters<typeof allSpanAsked>[0]; // SHEET-04b (2026-12-02): and the one read of later open-ended plans — none
  const read = await allSpanAsked(dbOf({ _min: { start_date: at('2027-01-04') }, _max: { end_date: at('2027-05-20'), covers_to: at('2027-06-02') } }), 'user-harbor', TODAY);
  assert.deepEqual(read, { ok: true, from: '2027-01-04', to: '2027-06-02' });
  assert.deepEqual(calls, [{ where: { user_id: 'user-harbor', is_active: true }, _min: { start_date: true }, _max: { end_date: true, covers_to: true } }, { where: { user_id: 'user-harbor', is_active: true, end_date: null, start_date: { gt: at('2027-06-02') } }, select: { schedule_rrule: true, timezone: true, start_date: true, end_date: true, removed_days: true } }], 'the aggregate, the caller’s active routines, three days — then the open-ended plans starting after its TO'); // SHEET-04b (2026-12-02): the aggregate alone until then
  assert.deepEqual(await allSpanAsked(dbOf({ _min: { start_date: null }, _max: { end_date: null, covers_to: null } }), 'user-harbor', TODAY), { ok: true, from: TODAY, to: TODAY }, 'no routine: today');
  assert.deepEqual(await allSpanAsked(dbOf({ _min: { start_date: at('2026-11-01') }, _max: { end_date: null, covers_to: at('2028-01-01') } }), 'user-harbor', TODAY), { ok: true, from: '2026-11-01', to: '2028-01-01' }, 'past 400 days: the whole span'); // SHEET-04b (2026-12-02): refused in allSpanWords until then
  const a = code(ANSWER);
  assert.equal((a.match(/\.aggregate\(/g) ?? []).length, 1, 'one aggregate in the file');
  const body = a.slice(a.indexOf('export async function allSpanAsked('));
  assert.doesNotMatch(body, /findFirst|prisma\./, 'the client is handed in'); assert.equal((body.match(/\.findMany\(/g) ?? []).length, 1, 'one read — the open-ended plans starting after the base TO'); // SHEET-04b (2026-12-02): /findMany|findFirst|prisma\./ — no rows read — until then
  assert.match(a, /export async function taskLedgerAnswerOf\(db: Db, userId: string, span: \{ from: string; to: string \}, now: Date\) \{/, 'the answer function as it was');
});

// ── PART 1 · D · THE GET ────────────────────────────────────────────────────

test('P1-D1 the GET: the gate, then ALL’s ask, then the span — ALL’s from the caller’s rows or spanInput’s from and to — refused by name, the one return reading the clock once', () => {
  const r = code(ROUTE);
  inOrder(r, [
    'const userEmail = await getVerifiedEmail();', "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    "const user = await prisma.users.findFirst({ where: { email: userEmail } });", "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });", // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
    "const asked = allAskInput(request.nextUrl.searchParams.get('all'), request.nextUrl.searchParams.get('today'), request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));",
    "if (!asked.ok) return NextResponse.json({ error: 'Validation', field: asked.field, message: asked.message }, { status: 400 });",
    "const span = asked.all ? await allSpanAsked(prisma, user.id, asked.today) : spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));",
    "if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field, message: span.message }, { status: 400 });",
    'const { from, to } = span;',
    'return NextResponse.json(await taskLedgerAnswerOf(prisma, user.id, { from, to }, new Date()));',
  ], 'the gate, the ask, the span, the one answer');
  assert.equal((r.match(/new Date\(\)/g) ?? []).length, 1, 'the clock read once');
  assert.equal((r.match(/prisma\.[a-z_]+\.(findMany|findFirst|aggregate)\(/g) ?? []).length, 1, 'the users row is the route’s own read — ALL’s aggregate is the answer file’s');
  assert.doesNotMatch(r, /export (const|function|async function) (?!GET\b)/, 'the handler is the only export');
  assert.doesNotMatch(r, /POST|PATCH|DELETE|\.create\(|\.update\(/, 'a read');
  assert.match(comments(ROUTE), /SHEET-04 \(Alex, 2026-11-30\): GET \?all=1&today=YYYY-MM-DD \(and nothing else\)/);
});

// ── PART 1 · E · THE CLIENT READ ────────────────────────────────────────────

test('P1-E1 readLedgerAll(today) asks all=1 with the caller’s today and reads the answer by the one check — a refusal is the route’s words, never an empty sheet', async () => {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const asked: string[] = [];
  const answer = (status: number, body: unknown) => async (url: string) => { asked.push(url); return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }); };
  const whole = { from: '2027-01-04', to: '2027-06-02', as_of: 'x', first_record: null, rows: [], sheet: [], tones: {}, recording: {}, editing: {}, said: {}, bookings: [] };
  try {
    g.fetch = answer(200, whole);
    const ok = await readLedgerAll(TODAY);
    assert.deepEqual(asked, [`/api/operations/ledger?all=1&today=${TODAY}`], 'all=1 and today, nothing else');
    assert.equal(ok.ok, true);
    assert.deepEqual(ok.ok ? [ok.value.from, ok.value.to] : null, ['2027-01-04', '2027-06-02'], 'the span is the answer’s own');
    g.fetch = answer(200, { ...whole, sheet: undefined });
    assert.deepEqual(await readLedgerAll(TODAY), { ok: false, words: ledgerFailedWords('the ledger came back without its sheet') }, 'the one check — as readLedger’s');
    const words = allOrderWords('2027-04-05', TODAY); // SHEET-04b (2026-12-02): ALL's one refusal left — allSpanWords('2026-11-01', '2028-01-01') until then
    g.fetch = answer(400, { error: 'Validation', field: 'all', message: words });
    assert.deepEqual(await readLedgerAll(TODAY), { ok: false, words: ledgerFailedWords(`Validation: ${words}`) }, 'ALL refused: its words on the sheet');
  } finally {
    g.fetch = real;
  }
  const reads = code(READS);
  assert.match(reads, /export async function readLedgerAll\(today: string\): Promise<Read<LedgerAnswer>> \{\n\s*return ledgerAnswerOf\(await readJson\(`\/api\/operations\/ledger\?\$\{new URLSearchParams\(\{ all: '1', today \}\)\.toString\(\)\}`\)\);/);
  assert.equal(linesOf(READS)[27], "  const read = await readJson(`/api/operations/ledger?${new URLSearchParams({ from, to }).toString()}`);", 'readLedger’s read stays on :28 — the registry’s cite');
});

// ── PART 1 · F · THE SHEET ──────────────────────────────────────────────────

test('P1-F1 the sheet: no period buttons, no ‹ ›, no date box, no no-first line; it reads ALL once and after every write, never blanked; the span’s words over the answer’s own from and to; an empty sheet says its own words', () => {
  const s = code(SECTION);
  assert.doesNotMatch(s, /data-ledger-period=|data-ledger-previous|data-ledger-next|data-ledger-anchor|type="date"|data-ledger-no-first/, 'no chips, no ‹ ›, no date box, no no-first line');
  assert.doesNotMatch(s, /PERIOD_KINDS|PERIOD_WORDS|PREVIOUS_WORDS|NEXT_WORDS|stepAnchor|periodOf\(|PeriodKind|setKind|setAnchor|firstRecord|first_record|NO_FIRST_RECORD_WORDS|firstRecordUnplacedWords|chipOn/, 'nothing the period read stays');
  assert.doesNotMatch(s, /readLedger\(/, 'no span of its own is read');
  assert.equal((s.match(/readLedgerAll\(/g) ?? []).length, 1, 'one read');
  assert.match(s, /useEffect\(\(\) => \{\n\s*if \(today === null\) return;\n\s*let live = true;\n\s*setReading\(true\);\n\s*\(async \(\) => \{\n\s*const read = await readLedgerAll\(today\);\n\s*if \(!live\) return;\n\s*setAnswer\(\{ read \}\);\n\s*setReading\(false\);\n\s*\}\)\(\);\n\s*return \(\) => \{ live = false; \};\n\s*\}, \[today, writes\]\);/, 'ALL once today is known, and again after every write');
  assert.doesNotMatch(s, /setAnswer\(null\)|setAnswer\(\(held\)/, 'never blanked');
  assert.ok((s.match(/setWrites\(\(n\) => n \+ 1\)/g) ?? []).length >= 4, 'every writer bumps the reads: "+ expense", the paste, a cell, the picker, the record form');
  assert.match(s, /const span: Period \| null = answer !== null && answer\.read\.ok \? \{ from: answer\.read\.value\.from, to: answer\.read\.value\.to \} : null;/);
  assert.match(s, /\{span !== null && <span className="font-semibold text-text-secondary" data-ledger-period-words>\{periodWords\(span\)\}<\/span>\}/);
  assert.match(s, /\{span !== null && rows\.length === 0 && <div className="text-xs text-text-muted" data-ledger-none>\{noRowsWords\(span\)\}<\/div>\}/);
  assert.match(s, /const csvPeriod: Period \| null = shown\.length > 0 \? span : null; const total = totalBudgetOf\(shown, bookings, anyColumnFilterOn\(filters\), span\);/, 'the CSV and TOTAL over the span read');
  assert.match(s, /\{today !== null && \(answer === null \|\| reading\) && <div className="text-xs text-text-muted" data-ledger-loading>\{LEDGER_LOADING_WORDS\}<\/div>\}/);
  const span = { from: '2027-01-04', to: '2027-06-02' };
  assert.equal(noRowsWords(span), `nothing planned or recorded ${periodWords(span)}`, 'the empty sheet’s own words, over the span');
  assert.equal(linesOf(SECTION).length, 671, 'every line above NOTES’ cell keeps its number — the registry cites :368, :371, :379 and more'); // RECWHAT-01 (2026-12-05): 664 — WHAT's cell and its note after NOTES', and the TOTAL row's blank cell under it; 661 until then // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then
});

// ── PART 2 · ITEMS ON A STOP THAT TAKES NO RECORD ARE ITS PLANNED ITEMS ─────
//
// "+ expense" on a stop still ahead, or on a charge (no START TIME): ITEMS are the stop's planned items — kept with its VENDOR, in the one
// vendor write (vendorBody → the plan-vendors POST's own `items`), read by that route's own rule; no VENDOR → refused by name before any
// write. ACTUAL, STARS and NOTES stay refused there. On a past stop, ITEMS stay the record's.

const ZONE = 'Africa/Nairobi'; // three hours ahead of UTC the year round
const NOW = new Date('2027-03-10T09:00:00.000Z'); // noon in the zone
const AHEAD_DAY = '2027-03-12';
const PAST_DAY = '2027-03-08';
const DRAFT: ExpenseDraft = { ...EMPTY_EXPENSE, day: AHEAD_DAY, time: '19:00', name: 'Dorm bed', amount: '42.00', coa: '6150', book: 'P' };

test('P2-A1 a stop ahead with a VENDOR: ITEMS are its planned items — the value’s `items`, no record’s note — and the one vendor write carries them', () => {
  const ahead = expenseInput({ ...DRAFT, vendorName: 'Harbor Hostel', note: '  two bunks,   one locker ' }, ZONE, NOW);
  assert.ok(ahead.ok);
  assert.equal(ahead.value.ahead, true);
  assert.equal(ahead.value.items, 'two bunks, one locker', 'trimmed, its spaces one — the route’s own reading');
  assert.equal(ahead.value.note, null, 'a stop ahead holds no record’s note');
  assert.deepEqual(vendorBody(ahead.value, 'line-harbor', 'vendor-harbor', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */), { kind: 'routine_line', id: 'line-harbor', instant: ahead.value.instant, vendorId: 'vendor-harbor', items: 'two bunks, one locker' });
  const known = expenseInput({ ...DRAFT, vendorId: 'vendor-harbor', note: 'two bunks' }, ZONE, NOW);
  assert.ok(known.ok);
  assert.deepEqual(vendorBody(known.value, 'line-harbor', 'vendor-harbor', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */), { kind: 'routine_line', id: 'line-harbor', instant: known.value.instant, vendorId: 'vendor-harbor', items: 'two bunks' }, 'a vendor of the book’s, the same');
  const bare = expenseInput({ ...DRAFT, vendorName: 'Harbor Hostel' }, ZONE, NOW);
  assert.ok(bare.ok);
  assert.equal(bare.value.items, null);
  assert.ok(!('items' in vendorBody(bare.value, 'line-harbor', 'vendor-harbor', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */)), 'no ITEMS typed: nothing said of items, as before');
});

test('P2-A2 a stop ahead with no VENDOR: ITEMS refused by name — ITEMS_PLANNED_NO_VENDOR_WORDS — before any write', () => {
  assert.deepEqual(expenseInput({ ...DRAFT, note: 'two bunks' }, ZONE, NOW), { ok: false, field: 'note', message: ITEMS_PLANNED_NO_VENDOR_WORDS });
  assert.deepEqual(expenseInput({ ...DRAFT, note: 'two\u0001bunks' }, ZONE, NOW), { ok: false, field: 'note', message: ITEMS_PLANNED_NO_VENDOR_WORDS }, 'named before its own reading');
  assert.equal(ITEMS_PLANNED_NO_VENDOR_WORDS, 'Item / Service on a stop that takes no record are its planned items, kept with its Vendor — name a Vendor, or leave Item / Service blank'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // Before any write: the form reads the rule, and returns on its refusal, before its first write.
  const form = code(FORM);
  inOrder(form, ['const read = expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date());', 'if (!read.ok)', 'createOneOff(oneOffBody(v))'], 'the rule first, then the writes'); // VIA-01 (2026-11-30): the draft read with the booked via picked or typed, as the vendor · ROWPLACE-01 (2026-11-30): the first write is the stop's — 'createStay(' (the trip) before it until then
});

test('P2-A3 a charge (no START TIME): ITEMS are its planned items with a VENDOR, refused by name with none', () => {
  const charge = expenseInput({ ...DRAFT, day: PAST_DAY, time: '', name: 'Ferry ticket', vendorName: 'Gull Island Ferry', note: 'deck seats, bikes' }, ZONE, NOW);
  assert.ok(charge.ok);
  assert.deepEqual([charge.value.allDay, charge.value.ahead, charge.value.items, charge.value.note], [true, false, 'deck seats, bikes', null], 'a past charge too: it takes no record');
  assert.deepEqual(vendorBody(charge.value, 'line-ferry', 'vendor-ferry', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */), { kind: 'routine_line', id: 'line-ferry', instant: charge.value.instant, vendorId: 'vendor-ferry', items: 'deck seats, bikes' });
  const later = expenseInput({ ...DRAFT, time: '', name: 'Ferry ticket', vendorName: 'Gull Island Ferry', note: 'deck seats' }, ZONE, NOW);
  assert.ok(later.ok && later.value.allDay && later.value.items === 'deck seats', 'a charge ahead, the same');
  assert.deepEqual(expenseInput({ ...DRAFT, time: '', name: 'Ferry ticket', note: 'deck seats' }, ZONE, NOW), { ok: false, field: 'note', message: ITEMS_PLANNED_NO_VENDOR_WORDS });
});

test('P2-A4 a past stop: ITEMS stay the record’s — its note, read by the record’s own rule; the vendor write says nothing of items', () => {
  const past = expenseInput({ ...DRAFT, day: PAST_DAY, vendorName: 'Harbor Hostel', note: 'two bunks' }, ZONE, NOW);
  assert.ok(past.ok);
  assert.deepEqual([past.value.ahead, past.value.allDay, past.value.note, past.value.items], [false, false, 'two bunks', null]);
  assert.ok(!('items' in vendorBody(past.value, 'line-harbor', 'vendor-harbor', null /* VIA-01 (2026-11-30): booked direct — no bookedViaId */)), 'nothing said of items');
  assert.equal(recordBody(past.value, 'line-harbor').note, 'two bunks', 'the record carries them');
  assert.deepEqual(expenseInput({ ...DRAFT, day: PAST_DAY, vendorName: 'Harbor Hostel', note: 'two\u0001bunks' }, ZONE, NOW), { ok: false, field: 'note', message: NOTE_CONTROL_WORDS }, 'the record’s reading');
});

test('P2-A5 ACTUAL, STARS and NOTES stay refused on a stop ahead and on a charge — ITEMS with a VENDOR beside them change nothing', () => {
  const boxes: readonly (readonly [Partial<ExpenseDraft>, 'actual' | 'stars' | 'notes'])[] = [[{ actual: '42' }, 'actual'], [{ stars: '4' }, 'stars'], [{ notes: 'late check-in' }, 'notes']];
  for (const [over, field] of boxes) {
    assert.deepEqual(expenseInput({ ...DRAFT, vendorName: 'Harbor Hostel', note: 'two bunks', ...over }, ZONE, NOW), { ok: false, field, message: aheadFieldWords(field) }, `ahead: ${field}`);
    assert.deepEqual(expenseInput({ ...DRAFT, time: '', name: 'Ferry ticket', vendorName: 'Gull Island Ferry', note: 'deck seats', ...over }, ZONE, NOW), { ok: false, field, message: chargeFieldWords(field) }, `a charge: ${field}`);
  }
});

test('P2-A6 planned items are read by the plan-vendors route’s own rule (readPlannedItems), in its words — that write is never refused after the stop is made', () => {
  const words = (raw: string): string => { const read = readPlannedItems(raw); assert.ok(!read.ok); return read.message; };
  assert.deepEqual(expenseInput({ ...DRAFT, vendorName: 'Harbor Hostel', note: 'two\u0001bunks' }, ZONE, NOW), { ok: false, field: 'note', message: words('two\u0001bunks') });
  assert.equal(words('two\u0001bunks'), 'control characters are not planned items');
  const long = 'b'.repeat(PLANNED_ITEMS_MAX + 1);
  assert.deepEqual(expenseInput({ ...DRAFT, vendorName: 'Harbor Hostel', note: long }, ZONE, NOW), { ok: false, field: 'note', message: `planned items are at most ${PLANNED_ITEMS_MAX} characters — these are ${PLANNED_ITEMS_MAX + 1}` });
  const most = expenseInput({ ...DRAFT, vendorName: 'Harbor Hostel', note: 'b'.repeat(PLANNED_ITEMS_MAX) }, ZONE, NOW);
  assert.ok(most.ok && most.value.items === 'b'.repeat(PLANNED_ITEMS_MAX), 'at most, taken');
});

test('P2-B1 the save: ONE setVendor — vendorBody, which carries the planned items — then the record step said as before (a charge, ahead, else the record); a planned item with no vendor is the rule’s error, thrown', () => {
  const form = code(FORM);
  assert.equal((form.match(/setVendor\(/g) ?? []).length, 1, 'one vendor write');
  assert.match(form, /const setAnswer = await setVendor\(vendorBody\(v, line\.value\.lineId, onStop, viaOnStop\)\);/); // VIA-01 (2026-11-30): the one vendor write carries the booked via
  assert.doesNotMatch(form, /items:/, 'the form builds no items of its own — vendorBody does');
  assert.match(form, /if \(v\.allDay\) \{\n\s*done\.push\(\{ step: 'record', state: 'charge', words: '' \}\);\n\s*\} else if \(v\.ahead\) \{\n\s*done\.push\(\{ step: 'record', state: 'ahead', words: '' \}\);\n\s*\} else \{/, 'the record step, said as today');
  assert.match(form, /if \(v\.items !== null\) throw new Error\(`ExpenseForm: planned \$\{headWordOf\('description'\)\} with no vendor on the stop — the rule refuses them before any write \(ITEMS_PLANNED_NO_VENDOR_WORDS\)`\); if \(viaOnStop !== null\) throw new Error\(`ExpenseForm: a \$\{headWordOf\('bookedVia'\)\} with no vendor on the stop — the rule refuses one before any write \(VIA_NEEDS_VENDOR_WORDS\)`\); done\.push\(\{ step: 'vendor', state: 'not asked', words: '' \}\);/); // VIA-01 (2026-11-30): and a BOOKED VIA with no vendor, thrown by name the same way · SHEETWORDS-01 (2026-12-21): re-pointed — the two throws name their columns through headWordOf
  assert.match(code(WRITES), /export async function setVendor\(body: \{ readonly kind: 'routine_line' \| 'routine'; readonly id: string; readonly instant: string \| null; readonly vendorId: string; readonly items\?: string; readonly bookedViaId\?: string \| null; readonly why\?: string \| null \}\)/, 'the writer as it stands — its items'); // VIA-01 (2026-11-30): and the booked via beside the vendor · PLANWHY-01 (2026-12-04): and the why beside them
  assert.match(linesOf(FORM)[77], /^export default function ExpenseRow\(/, 'ExpenseForm.tsx:78 — the registry’s cite — did not move');
  assert.equal(linesOf(FORM).length, 308, 'the form’s length — the guard stands on the line it joined'); // ROWPLACE-01 (2026-11-30): 303 — the trip's read, plan, step and line left the form; 359 until then · RECUR-02 (2026-12-01): 307 — the share's read (three lines) and its line (one) joined the form; 303 until then // RECWHAT-01 (2026-12-05): 308 — WHAT's box, a case after NOTES' (below the guard's line); 307 until then
});
