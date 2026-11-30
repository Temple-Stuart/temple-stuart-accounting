/**
 * SHEET-04 (Alex, 2026-11-30) — EVERY ROW, ALWAYS; ITEMS ON A STOP AHEAD ARE ITS PLANNED ITEMS.
 *
 * PART 1 — every row, always. ALL's span is worked out from the caller's own rows (ledger.ts allSpanOf, over ONE
 * user-scoped aggregate — ledgerAnswer.ts allSpanAsked); the ledger GET takes `all=1&today=YYYY-MM-DD` and nothing else
 * (allAskInput), its from/to read as before; the time sheet reads ALL once and after every write (ledgerReads.ts
 * readLedgerAll) — no period buttons, no ‹ ›, no date box; the span's words over the answer's own from and to.
 *
 * The rules are pure and DRIVEN; the aggregate is driven over a fake client; the client read over a fake fetch; the route
 * and the section are anchored to their source with comments stripped (TEST-TRUTH-01). Made-up names, 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import {
  ALL_MIX_WORDS, LEDGER_SPAN_MAX_DAYS, TODAY_ALONE_WORDS, allAskInput, allOrderWords, allParamWords, allSpanOf, allSpanWords,
  ledgerFailedWords, noRowsWords, orderWords, periodWords, spanDays, spanWords, todayParamWords,
} from '../operations/ledger';
import { allSpanAsked } from '../operations/ledgerAnswer';
import { readLedgerAll } from '@/components/workbench/operations/ledger/ledgerReads';

const ROUTE = 'src/app/api/operations/ledger/route.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const READS = 'src/components/workbench/operations/ledger/ledgerReads.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';

const TODAY = '2027-03-10';
const linesOf = (file: string): string[] => code(file).replace(/\n$/, '').split('\n');
const none = { firstStart: null, lastEnd: null, lastCoversTo: null } as const;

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
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: null, lastCoversTo: null }, TODAY), { ok: true, from: '2027-01-04', to: TODAY });
  // A one-off ("Gull Island Ferry") or an ending plan whose last day is ahead: TO is that day.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-05-20', lastCoversTo: null }, TODAY), { ok: true, from: '2027-01-04', to: '2027-05-20' });
  // A booking ("Harbor Hostel") whose COVERS TO is later still: TO is its covers_to.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-05-20', lastCoversTo: '2027-06-02' }, TODAY), { ok: true, from: '2027-01-04', to: '2027-06-02' });
  // A covers_to before the latest end: the end wins.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-06-02', lastCoversTo: '2027-05-20' }, TODAY), { ok: true, from: '2027-01-04', to: '2027-06-02' });
  // Last days behind today never pull TO back: today is always in the span.
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-04', lastEnd: '2027-02-01', lastCoversTo: '2027-02-10' }, TODAY), { ok: true, from: '2027-01-04', to: TODAY });
  // A start ahead of today with a last day after it (a future one-off): the span is the routine's own.
  assert.deepEqual(allSpanOf({ firstStart: '2027-04-01', lastEnd: '2027-04-03', lastCoversTo: null }, TODAY), { ok: true, from: '2027-04-01', to: '2027-04-03' });
  // No routine names a start day (plans saved with no start_date) — FROM is today, as with no routine; an end ahead is still TO.
  assert.deepEqual(allSpanOf({ firstStart: null, lastEnd: '2027-04-01', lastCoversTo: null }, TODAY), { ok: true, from: TODAY, to: '2027-04-01' });
});

test('P1-A2 allSpanOf: past LEDGER_SPAN_MAX_DAYS refused by name in spanWords’ terms — never clamped; a FROM after TO refused in orderWords’ terms; a day that is not one throws', () => {
  assert.equal(LEDGER_SPAN_MAX_DAYS, 400);
  assert.equal(spanDays('2027-01-01', '2028-02-04'), 400);
  assert.deepEqual(allSpanOf({ firstStart: '2027-01-01', lastEnd: '2028-02-04', lastCoversTo: null }, TODAY), { ok: true, from: '2027-01-01', to: '2028-02-04' }, '400 days exactly');
  const refused = allSpanOf({ firstStart: '2027-01-01', lastEnd: null, lastCoversTo: '2028-02-05' }, TODAY);
  assert.deepEqual(refused, { ok: false, field: 'all', message: 'ALL, 2027-01-01 to 2028-02-05: from and to span 401 days — at most 400' }, '401 days: refused by name');
  assert.ok(!('from' in refused) && !('to' in refused), 'never clamped — no span rides a refusal');
  assert.equal(allSpanWords('2027-01-01', '2028-02-05'), `ALL, 2027-01-01 to 2028-02-05: ${spanWords(401)}`, 'in spanWords’ terms');
  // Open-ended plans alone, each starting after today: the first day is after the last — refused, never turned round or moved.
  assert.deepEqual(allSpanOf({ firstStart: '2027-04-05', lastEnd: null, lastCoversTo: null }, TODAY), { ok: false, field: 'all', message: 'ALL, 2027-04-05 to 2027-03-10: to 2027-03-10 is before from 2027-04-05' });
  assert.equal(allOrderWords('2027-04-05', TODAY), `ALL, 2027-04-05 to ${TODAY}: ${orderWords('2027-04-05', TODAY)}`, 'in orderWords’ terms');
  assert.throws(() => allSpanOf(none, '2027-02-30'), /ledger: ALL's "2027-02-30" is not a 'YYYY-MM-DD' day/);
  assert.throws(() => allSpanOf({ firstStart: '03/01/2027', lastEnd: null, lastCoversTo: null }, TODAY), /is not a 'YYYY-MM-DD' day/);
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

test('P1-C1 allSpanAsked: ONE aggregate, user-scoped, over the active routines — the earliest start_date, the latest end_date and covers_to, read as days; allSpanOf decides', async () => {
  const calls: unknown[] = [];
  const at = (day: string) => new Date(`${day}T00:00:00.000Z`);
  const dbOf = (answer: unknown) => ({ operations_routines: { aggregate: async (args: unknown) => { calls.push(args); return answer; } } }) as unknown as Parameters<typeof allSpanAsked>[0];
  const read = await allSpanAsked(dbOf({ _min: { start_date: at('2027-01-04') }, _max: { end_date: at('2027-05-20'), covers_to: at('2027-06-02') } }), 'user-harbor', TODAY);
  assert.deepEqual(read, { ok: true, from: '2027-01-04', to: '2027-06-02' });
  assert.deepEqual(calls, [{ where: { user_id: 'user-harbor', is_active: true }, _min: { start_date: true }, _max: { end_date: true, covers_to: true } }], 'one call, the caller’s active routines, three days');
  assert.deepEqual(await allSpanAsked(dbOf({ _min: { start_date: null }, _max: { end_date: null, covers_to: null } }), 'user-harbor', TODAY), { ok: true, from: TODAY, to: TODAY }, 'no routine: today');
  assert.deepEqual(await allSpanAsked(dbOf({ _min: { start_date: at('2026-11-01') }, _max: { end_date: null, covers_to: at('2028-01-01') } }), 'user-harbor', TODAY), { ok: false, field: 'all', message: allSpanWords('2026-11-01', '2028-01-01') }, 'past 400 days: refused');
  const a = code(ANSWER);
  assert.equal((a.match(/\.aggregate\(/g) ?? []).length, 1, 'one aggregate in the file');
  const body = a.slice(a.indexOf('export async function allSpanAsked('));
  assert.doesNotMatch(body, /findMany|findFirst|prisma\./, 'not the rows; the client is handed in');
  assert.match(a, /export async function taskLedgerAnswerOf\(db: Db, userId: string, span: \{ from: string; to: string \}, now: Date\) \{/, 'the answer function as it was');
});

// ── PART 1 · D · THE GET ────────────────────────────────────────────────────

test('P1-D1 the GET: the gate, then ALL’s ask, then the span — ALL’s from the caller’s rows or spanInput’s from and to — refused by name, the one return reading the clock once', () => {
  const r = code(ROUTE);
  inOrder(r, [
    'const userEmail = await getVerifiedEmail();', "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    "const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });", "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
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
    const words = allSpanWords('2026-11-01', '2028-01-01');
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
  assert.equal(linesOf(SECTION).length, 661, 'every line keeps its number — the registry cites :368, :371, :379 and more');
});
