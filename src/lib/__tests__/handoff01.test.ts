/**
 * HANDOFF-01 (Alex, 2026-11-30 — "those cells should not have locked") — THE PLACE BOXES NEVER LOCK: A NEW PLACE TAKES ITS HAND-OFF DAY.
 *
 * PART 1 — the hand-off's pure rule (src/lib/operations/stay.ts handOffOf), the stays POST's handOff read as the repo reads its routes, and the
 * one client writer (stays/stayWrites.ts createStay).
 * PART 2 — "+ expense" (ledger/ExpenseForm.tsx): CITY · REGION · COUNTRY and TRIP ENDS boxes on every day, opening with the covering trip's place
 * (ledger.ts rowTripBoxesOf); the line saying what the row's trip will do before any save (ledger.ts rowTripPlan); the save writing exactly that.
 *
 * Made-up places only — "Harbor Town", "Pine Cove", "Gull Island" — and 2027 dates.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import {
  HANDOFF_FIELD_WORDS, HANDOFF_INSIDE_WORDS, HANDOFF_REPLACE_WORDS, HANDOFF_SHORTEN_WORDS, cleanPlace, handOffInput, handOffOf, overlapWords, placeKey, stayInput,
  type StayRow,
} from '../operations/stay';
import { changeStay, createStay } from '../../components/workbench/operations/stays/stayWrites';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PLACE_NEEDS_CITY_WORDS, REGION_NEEDS_COUNTRY_WORDS, coveringTripWords, noTripRowWords, rowTripBoxesOf, rowPlaceOf, rowTripPlan, type RowTripDraft } from '../operations/ledger'; // ROWPLACE-01 (2026-11-30): rowPlaceOf — the place rule's joiner, renamed from rowTripPlaceOf
import ExpenseRow from '../../components/workbench/operations/ledger/ExpenseForm';
import { OperationsEntityContext, type Entity } from '../../components/workbench/operations/EntitySelector';
Object.assign(globalThis, { React }); // the row is drawn — its JSX reads React as a global under tsx (sheet01.test.ts's way)

const ROUTE = 'src/app/api/operations/stays/route.ts';
const WRITER = 'src/components/workbench/operations/stays/stayWrites.ts';

/** The caller's trips, made up: a ten-day trip, a one-day trip the day after it ends, and a later one. */
const HARBOR: StayRow = { id: 'trip-harbor', place: 'Harbor Town', starts_on: '2027-03-01', ends_on: '2027-03-10' };
const PINE: StayRow = { id: 'trip-pine', place: 'Pine Cove', starts_on: '2027-03-11', ends_on: '2027-03-11' };
const GULL: StayRow = { id: 'trip-gull', place: 'Gull Island', starts_on: '2027-03-20', ends_on: '2027-03-25' };
const TRIPS: readonly StayRow[] = [HARBOR, PINE, GULL];

const handler = (src: string, method: string): string => {
  const start = src.indexOf(`export async function ${method}(`);
  if (start < 0) throw new Error(`handoff01: no ${method} handler`);
  const next = src.indexOf('\nexport ', start + 1);
  return next < 0 ? src.slice(start) : src.slice(start, next);
};
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  let at = 0;
  for (const part of parts) {
    const i = src.indexOf(part, at);
    assert.ok(i >= at, `${what}: "${part}" in order`);
    at = i + part.length;
  }
};

// ── PART 1 · T1 THE RULE ─────────────────────────────────────────────────────

test('P1-T1 handOffOf: plain where no trip covers the day; same for the covering trip’s own place (spacing and case aside); shorten on its last day; replace for a one-day trip; refused on a first day of several or a middle day, by name; refused when the new span would meet another trip', () => {
  // plain — no trip covers 2027-03-15: the POST's own create.
  assert.deepEqual(handOffOf(TRIPS, 'Gull Island', '2027-03-15', '2027-03-16'), { kind: 'plain' });
  // same — read as stayInput reads a place, letters' case ignored: nothing written, the row joins it.
  assert.deepEqual(handOffOf(TRIPS, '  harbor   TOWN ', '2027-03-05', '2027-03-07'), { kind: 'same', stay: HARBOR });
  assert.equal(placeKey('  harbor   TOWN '), placeKey('Harbor Town'));
  assert.deepEqual([cleanPlace('  Harbor   Town '), stayInput({ place: '  Harbor   Town ', starts_on: '2027-03-01', ends_on: '2027-03-01' })], ['Harbor Town', { ok: true, value: { place: 'Harbor Town', startsOn: '2027-03-01', endsOn: '2027-03-01' } }], 'stayInput reads a place by the one reading');
  // shorten — the covering trip's last day, and it started before: it ends the day before, the new trip is created.
  assert.deepEqual(handOffOf(TRIPS, 'Gull Island', '2027-03-10', '2027-03-10'), {
    kind: 'shorten', from: HARBOR, shorten: { id: 'trip-harbor', ends_on: '2027-03-09' }, create: { place: 'Gull Island', starts_on: '2027-03-10', ends_on: '2027-03-10' },
    words: 'Gull Island takes 2027-03-10 → 2027-03-10 · Harbor Town ends 2027-03-09',
  });
  // replace — a one-day trip on the day becomes the new trip, its id kept.
  assert.deepEqual(handOffOf(TRIPS, 'Gull Island', '2027-03-11', '2027-03-14'), {
    kind: 'replace', from: PINE, id: 'trip-pine', to: { place: 'Gull Island', starts_on: '2027-03-11', ends_on: '2027-03-14' },
    words: 'Gull Island takes 2027-03-11 → 2027-03-14 · the one-day trip Pine Cove on 2027-03-11 becomes it',
  });
  // refused — the first day of several, and a middle day.
  const inside = '2027-03-01 is inside the trip "Harbor Town" (2027-03-01 → 2027-03-10) — a trip\'s first day or middle is changed on Home\'s stay bar';
  assert.deepEqual(handOffOf(TRIPS, 'Pine Cove', '2027-03-01', '2027-03-02'), { kind: 'refused', words: inside });
  assert.deepEqual(handOffOf(TRIPS, 'Pine Cove', '2027-03-05', '2027-03-05'), { kind: 'refused', words: HANDOFF_INSIDE_WORDS('2027-03-05', HARBOR) });
  // refused — the new span would meet another trip once the covering one stands as it would.
  assert.deepEqual(handOffOf(TRIPS, 'Gull Island', '2027-03-10', '2027-03-11'), { kind: 'refused', words: overlapWords({ startsOn: '2027-03-10', endsOn: '2027-03-11' }, PINE) }, 'the shorten’s new span meets the one-day trip after it');
  assert.deepEqual(handOffOf(TRIPS, 'Harbor Town', '2027-03-11', '2027-03-20'), { kind: 'refused', words: '2027-03-11 to 2027-03-20 meets the stay "Gull Island" (2027-03-20 to 2027-03-25)' }, 'the replace’s new span meets the later trip');
  assert.equal(handOffOf(TRIPS, 'Gull Island', '2027-03-10', '2027-03-10').kind, 'shorten', 'the shortened trip itself is not met — it stands as it would');
  // The words, each by name.
  assert.equal(HANDOFF_SHORTEN_WORDS('Pine Cove', '2027-04-02', '2027-04-05', 'Harbor Town', '2027-04-01'), 'Pine Cove takes 2027-04-02 → 2027-04-05 · Harbor Town ends 2027-04-01');
  assert.equal(HANDOFF_REPLACE_WORDS('Pine Cove', '2027-04-02', '2027-04-02', 'Gull Island'), 'Pine Cove takes 2027-04-02 → 2027-04-02 · the one-day trip Gull Island on 2027-04-02 becomes it');
  assert.throws(() => handOffOf(TRIPS, 'Pine Cove', '2027-03-12', '2027-03-11'), /a hand-off is asked for a span/);
});

test('P1-T2 handOff on the stays POST: true or absent, anything else refused by name', () => {
  assert.equal(HANDOFF_FIELD_WORDS, 'handOff is true, or absent');
  assert.deepEqual(handOffInput({ place: 'Gull Island', starts_on: '2027-03-15', ends_on: '2027-03-15' }), { ok: true, handOff: false }, 'absent: exactly the POST as before');
  assert.deepEqual(handOffInput({ place: 'Gull Island', starts_on: '2027-03-15', ends_on: '2027-03-15', handOff: true }), { ok: true, handOff: true });
  for (const bad of [false, 'true', 1, null, {}]) assert.deepEqual(handOffInput({ handOff: bad }), { ok: false, message: HANDOFF_FIELD_WORDS }, JSON.stringify(bad));
});

// ── PART 1 · T3 THE POST ─────────────────────────────────────────────────────

test('P1-T3 the stays POST: handOff read beside the stay’s three keys; the trips read once; the rule decides — refused 409 in its words, same answered with nothing written, the shorten (its ends_on, then the new trip) and the replace (its place and ends_on, its id kept) each in ONE transaction; the race a 409; absent, the POST exactly as before', () => {
  const post = handler(code(ROUTE), 'POST');
  inOrder(post, [
    'const userEmail = await getVerifiedEmail();',
    'const user = await prisma.users.findFirst(',
    'const body: unknown = await request.json();',
    'const read = stayInput(body);',
    "return NextResponse.json({ error: 'Validation', field: read.field, message: read.message }, { status: 400 });",
    'const asked = handOffInput(body);',
    "if (!asked.ok) return NextResponse.json({ error: 'Validation', field: 'handOff', message: asked.message }, { status: 400 });",
    'const others = (await prisma.operations_stays.findMany({ where: { user_id: user.id } })).map(stayRowOf);',
    'if (asked.handOff) {',
    'const plan = handOffOf(others, place, startsOn, endsOn);',
    "if (plan.kind === 'refused') return NextResponse.json({ error: 'Conflict', message: plan.words }, { status: 409 });",
    "if (plan.kind === 'same') return NextResponse.json({ stay: plan.stay, handOff: 'same' });",
    'written = await prisma.$transaction(async (tx) => {',
    "if (plan.kind === 'shorten') {",
    'tx.operations_stays.update({ where: { id: plan.shorten.id, user_id: user.id }, data: { ends_on: asDate(plan.shorten.ends_on) } })',
    'tx.operations_stays.create({ data: { user_id: user.id, place: plan.create.place, starts_on: asDate(plan.create.starts_on), ends_on: asDate(plan.create.ends_on) } })',
    'tx.operations_stays.update({ where: { id: plan.id, user_id: user.id }, data: { place: plan.to.place, ends_on: asDate(plan.to.ends_on) } })',
    'if (error instanceof Error && error.message.includes(OVERLAP_TAG)) {',
    "return NextResponse.json({ error: 'Conflict', message: RACE_WORDS(startsOn, endsOn) }, { status: 409 });",
    "return NextResponse.json({ stay: written.created, handOff: 'shorten', shortened: written.changed }, { status: 201 });",
    "return NextResponse.json({ stay: written.changed, handOff: 'replace' });",
    // Absent (and 'plain'): the POST as before — the overlap by name, the create, the race, the audit.
    'const met = meeting(others, { startsOn, endsOn });',
    "if (met.length > 0) return NextResponse.json({ error: 'Conflict', message: overlapWords({ startsOn, endsOn }, met[0]) }, { status: 409 });",
    'created = stayRowOf(await prisma.operations_stays.create({',
    'data: { user_id: user.id, place, starts_on: asDate(startsOn), ends_on: asDate(endsOn) },',
    "return NextResponse.json({ stay: created }, { status: 201 });",
  ], 'POST');
  // Every hand-off write inside the one transaction; nothing written, nothing audited before the rule has decided.
  const tx = post.slice(post.indexOf('written = await prisma.$transaction(async (tx) => {'), post.indexOf('} catch (error) {', post.indexOf('written = await prisma.$transaction')));
  assert.equal((tx.match(/tx\.operations_stays\.(update|create)\(/g) ?? []).length, 3, 'the shorten’s update and create, the replace’s update — all inside');
  assert.equal((post.match(/prisma\.\$transaction\(/g) ?? []).length, 1, 'one transaction');
  assert.equal((post.match(/prisma\.operations_stays\.(update|create|delete|upsert)\(/g) ?? []).length, 1, 'outside the transaction, only the plain create');
  const before = post.slice(0, post.indexOf('written = await prisma.$transaction'));
  assert.doesNotMatch(before, /writeAuditLog|\.create\(|\.update\(/, 'the same place and a refusal write nothing and audit nothing');
  assert.equal((post.match(/export async function POST\(/g) ?? []).length, 1);
  assert.equal((code(ROUTE).match(/^export async function (\w+)\(/gm) ?? []).length, 2, 'GET and POST, no new handler');
});

test('P1-T4 each trip write audited as the stays routes audit: "Changed a stay: … (handed off)" for the trip that gave up its day, "Set a stay: …" for the new one — after the transaction', () => {
  const post = handler(code(ROUTE), 'POST');
  const after = post.slice(post.indexOf('} catch (error) {', post.indexOf('written = await prisma.$transaction')));
  inOrder(after, [
    "action: { type: 'operations_stay_set', description: `Changed a stay: ${written.changed.place}, ${written.changed.starts_on} to ${written.changed.ends_on} (handed off)` },",
    'target: { table: \'operations_stays\', id: written.changed.id },',
    'payload: { before: plan.from, after: written.changed },',
    'if (written.created !== null) {',
    "action: { type: 'operations_stay_set', description: `Set a stay: ${written.created.place}, ${written.created.starts_on} to ${written.created.ends_on}` },",
    'payload: { before: null, after: written.created },',
  ], 'the audits');
  assert.match(post, /action: \{ type: 'operations_stay_set', description: `Set a stay: \$\{place\}, \$\{startsOn\} to \$\{endsOn\}` \},/, 'the plain create audited as before');
});

// ── PART 1 · T5 THE WRITER ───────────────────────────────────────────────────

test('P1-T5 the one writer: createStay takes handOff — the body as before without it, handOff: true with it; changeStay unchanged', async () => {
  const sent: { url: string; method: string | undefined; body: unknown }[] = [];
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  g.fetch = async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method, body: init?.body === undefined ? null : JSON.parse(String(init.body)) });
    return new Response(JSON.stringify({ stay: { id: 'trip-new' } }), { status: 201, headers: { 'content-type': 'application/json' } });
  };
  try {
    const values = { place: 'Gull Island', starts_on: '2027-03-10', ends_on: '2027-03-12' };
    assert.deepEqual([await createStay(values), await createStay(values, true), await changeStay('trip-harbor', values)], [{ ok: true }, { ok: true }, { ok: true }]);
  } finally {
    g.fetch = real;
  }
  assert.deepEqual(sent, [
    { url: '/api/operations/stays', method: 'POST', body: { place: 'Gull Island', starts_on: '2027-03-10', ends_on: '2027-03-12' } },
    { url: '/api/operations/stays', method: 'POST', body: { place: 'Gull Island', starts_on: '2027-03-10', ends_on: '2027-03-12', handOff: true } },
    { url: '/api/operations/stays/trip-harbor', method: 'PATCH', body: { place: 'Gull Island', starts_on: '2027-03-10', ends_on: '2027-03-12' } },
  ]);
  assert.match(code(WRITER), /export async function createStay\(values: StayBody, handOff\?: true\): Promise<StayAnswer> \{/);
  assert.match(code(WRITER), /body: JSON\.stringify\(handOff === true \? \{ \.\.\.values, handOff: true \} : values\),/);
});

// ── PART 2 · THE FORM ────────────────────────────────────────────────────────

const FORM = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
/** The trips the row reads, made up: a week of three parts, a one-day trip the day after it ends, a later trip. */
const WEEK: StayRow = { id: 'trip-week', place: 'Harbor Town, Pine Cove, Gull Island', starts_on: '2027-04-01', ends_on: '2027-04-07' };
const ONE_DAY: StayRow = { id: 'trip-one', place: 'Pine Cove, Gull Island', starts_on: '2027-04-08', ends_on: '2027-04-08' };
const LATER: StayRow = { id: 'trip-later', place: 'Gull Island', starts_on: '2027-04-20', ends_on: '2027-04-22' };
const ROW_TRIPS: readonly StayRow[] = [WEEK, ONE_DAY, LATER];
const boxes = (over: Partial<RowTripDraft>, endsOn: string): RowTripDraft => ({ city: '', region: '', country: '', ...over, endsOn });

test('P2-T1 the place boxes on every day — on a day a trip covers they open holding its place’s three parts (an empty box for a part it has none of); three empty boxes on a day none covers; TRIP ENDS follows DATE as before', () => {
  assert.deepEqual(rowTripBoxesOf(WEEK), { city: 'Harbor Town', region: 'Pine Cove', country: 'Gull Island' });
  assert.deepEqual(rowTripBoxesOf(ONE_DAY), { city: 'Pine Cove', region: '', country: 'Gull Island' });
  assert.deepEqual(rowTripBoxesOf(LATER), { city: 'Gull Island', region: '', country: '' });
  assert.deepEqual(rowTripBoxesOf(null), { city: '', region: '', country: '' });
  assert.equal(rowPlaceOf(rowTripBoxesOf(WEEK)), WEEK.place, 'the boxes make the place back'); // ROWPLACE-01 (2026-11-30): rowPlaceOf — rowTripPlaceOf until then
  const f = code(FORM);
  assert.ok(f.includes("setTripRead(read.ok ? { kind: 'read', day: draft.day, covering: read.value.covering, stays: read.value.stays } : { kind: 'failed', words: read.words });"));
  assert.ok(f.includes('if (read.ok) setTrip((t) => ({ ...t, ...rowTripBoxesOf(read.value.covering) }));'), 'the boxes open holding the covering trip’s place');
  assert.ok(f.includes('const setDay = (value: string) => { setDraft((d) => ({ ...d, day: value })); setTrip((t) => ({ ...t, endsOn: value })); };'), 'TRIP ENDS follows DATE');
  for (const part of ['city', 'region', 'country']) assert.ok(f.includes(`return <ColumnBox column="${part}" value={trip.${part}} onChange={setTripBox('${part}')} />;`), `${part}: a box`);
  assert.doesNotMatch(f, /data-ledger-expense-trip-part|placeParts\(covering\.place\)|if \(covering !== null\) return/, 'no place cell is text any more');
  // Drawn, the row's three place cells are boxes.
  const books: Entity[] = [{ id: 'P', name: 'Home', entity_type: 'personal', is_default: true }];
  const html = renderToStaticMarkup(React.createElement('table', null, React.createElement('tbody', null,
    React.createElement(OperationsEntityContext.Provider, { value: { entities: books, selectedEntityId: null, setSelectedEntityId: () => undefined, selectedEntity: null } },
      React.createElement(ExpenseRow, { onWritten: () => undefined, close: () => undefined })))));
  for (const part of ['city', 'region', 'country']) {
    const at = html.indexOf(`data-ledger-expense-cell="${part}"`);
    assert.match(html.slice(at, html.indexOf('</td>', at)), /<input /, `${part}: a box, drawn`);
  }
});

test('P2-T2 the line says what the row’s trip will do, before any save: the boxes as the covering trip holds them (or emptied) → coveringTripWords; a changed place on its last day or a one-day trip → the hand-off’s words; any other day → the refusal, on CITY; a day no trip covers → noTripRowWords as before', () => {
  // The boxes as the trip holds them — its own parts, spacing and case aside, or all three emptied: the row joins it; TRIP ENDS is not read.
  for (const held of [rowTripBoxesOf(WEEK), { city: ' harbor  town', region: 'PINE COVE', country: 'gull island' }, { city: '', region: '', country: '' }]) {
    assert.deepEqual(rowTripPlan(boxes(held, ''), '2027-04-03', ROW_TRIPS), { kind: 'same', stay: WEEK, words: coveringTripWords(WEEK) }, JSON.stringify(held));
  }
  // A trip saved with a comma unspaced opens as its boxes make it — and those boxes, left alone, still join it (no hand-off asked).
  const TIGHT: StayRow = { id: 'trip-tight', place: 'Harbor Town,Pine Cove', starts_on: '2027-05-01', ends_on: '2027-05-01' };
  assert.deepEqual(rowTripPlan(boxes(rowTripBoxesOf(TIGHT), '2027-05-01'), '2027-05-01', [TIGHT]), { kind: 'same', stay: TIGHT, words: coveringTripWords(TIGHT) });
  // A changed place on the trip's last day: the shorten.
  assert.deepEqual(rowTripPlan(boxes({ city: 'Gull Island' }, '2027-04-07'), '2027-04-07', ROW_TRIPS), {
    kind: 'handOff', add: { place: 'Gull Island', startsOn: '2027-04-07', endsOn: '2027-04-07', handOff: true },
    words: HANDOFF_SHORTEN_WORDS('Gull Island', '2027-04-07', '2027-04-07', WEEK.place, '2027-04-06'),
  });
  // A changed place on a one-day trip: the replace.
  assert.deepEqual(rowTripPlan(boxes({ city: 'Harbor Town' }, '2027-04-10'), '2027-04-08', ROW_TRIPS), {
    kind: 'handOff', add: { place: 'Harbor Town', startsOn: '2027-04-08', endsOn: '2027-04-10', handOff: true },
    words: 'Harbor Town takes 2027-04-08 → 2027-04-10 · the one-day trip Pine Cove, Gull Island on 2027-04-08 becomes it',
  });
  // Any other day of a trip: refused on CITY, in the rule's words — and said in the line.
  for (const day of ['2027-04-01', '2027-04-04']) {
    const words = HANDOFF_INSIDE_WORDS(day, WEEK);
    assert.deepEqual(rowTripPlan(boxes({ city: 'Gull Island' }, day), day, ROW_TRIPS), { kind: 'refused', field: 'city', message: words, words }, day);
  }
  // The new span meeting another trip: refused, in overlapWords.
  const met = overlapWords({ startsOn: '2027-04-08', endsOn: '2027-04-20' }, LATER);
  assert.deepEqual(rowTripPlan(boxes({ city: 'Harbor Town' }, '2027-04-20'), '2027-04-08', ROW_TRIPS), { kind: 'refused', field: 'city', message: met, words: met });
  // A changed place whose boxes do not read: the box's own refusal, said in the line.
  assert.deepEqual(rowTripPlan(boxes({ region: 'Pine Cove', country: 'Gull Island' }, '2027-04-07'), '2027-04-07', ROW_TRIPS), { kind: 'refused', field: 'city', message: PLACE_NEEDS_CITY_WORDS, words: PLACE_NEEDS_CITY_WORDS });
  // A day no trip covers: the line as before; a place, a trip to add (no hand-off); a box refused said on save.
  assert.deepEqual(rowTripPlan(boxes({}, '2027-04-15'), '2027-04-15', ROW_TRIPS), { kind: 'none', words: noTripRowWords('2027-04-15') });
  assert.deepEqual(rowTripPlan(boxes({ city: 'Gull Island' }, '2027-04-16'), '2027-04-15', ROW_TRIPS), { kind: 'add', add: { place: 'Gull Island', startsOn: '2027-04-15', endsOn: '2027-04-16' }, words: noTripRowWords('2027-04-15') });
  assert.deepEqual(rowTripPlan(boxes({ city: 'Gull Island', region: 'Pine Cove' }, '2027-04-15'), '2027-04-15', ROW_TRIPS), { kind: 'refused', field: 'country', message: REGION_NEEDS_COUNTRY_WORDS, words: noTripRowWords('2027-04-15') });
  // The form says the plan as he types: its words, and TRIP ENDS a box on every day.
  const f = code(FORM);
  assert.ok(f.includes('const tripPlan = tripRead.kind === \'read\' && tripRead.day === draft.day ? rowTripPlan(trip, draft.day, tripRead.stays) : null;'), 'the plan for this DATE only');
  assert.match(f, /\{tripPlan !== null && \(\n\s*<span className=\{`inline-flex items-center gap-1 \$\{[^`]*\}`\} data-ledger-expense-trip=\{tripPlan\.kind\}>\n\s*<span data-ledger-expense-trip-words>\{tripPlan\.words\}<\/span>\n\s*<input type="date" value=\{trip\.endsOn\}[^\n]*data-ledger-expense-trip-ends \/>/);
  assert.doesNotMatch(f, /data-ledger-expense-trip-none|tripRead\.kind === 'read' && covering === null/, 'TRIP ENDS is not kept to a day no trip covers');
});

test('P2-T3 the save writes what the line said: the same place no trip write; the shorten or the replace createStay with handOff; a place on a day no trip covers createStay as before — the trip still the FIRST write, a failed trip write stopping the save', () => {
  const f = code(FORM);
  const save = f.slice(f.indexOf('const save = async () => {'), f.indexOf('const onKeyDown = ('));
  inOrder(save, [
    "if (tripRead.kind !== 'read' || tripRead.day !== draft.day) { refuse('city', STAY_LOADING_WORDS); return; }",
    'const plan = rowTripPlan(trip, draft.day, tripRead.stays);',
    "if (plan.kind === 'refused') { refuse(plan.field, plan.message); return; }",
    "if (plan.kind === 'add' || plan.kind === 'handOff') tripToAdd = plan.add;",
    'if (tripToAdd !== null) {',
    'added = await createStay({ place: tripToAdd.place, starts_on: tripToAdd.startsOn, ends_on: tripToAdd.endsOn }, tripToAdd.handOff);',
    "if (!added.ok) { failed('trip', added.message); return; }",
    "done.push({ step: 'trip', state: 'written', words: '' });",
    "done.push({ step: 'trip', state: 'not asked', words: '' });",
    'const created = await createOneOff(oneOffBody(v));',
  ], 'the save');
  assert.match(f, /let tripToAdd: RowTripAdd \| null = null;/);
  // The plan's add carries handOff only for a hand-off day.
  const handOff = rowTripPlan(boxes({ city: 'Gull Island' }, '2027-04-07'), '2027-04-07', ROW_TRIPS);
  const plain = rowTripPlan(boxes({ city: 'Gull Island' }, '2027-04-16'), '2027-04-15', ROW_TRIPS);
  assert.deepEqual([handOff.kind === 'handOff' ? handOff.add.handOff : 'no', plain.kind === 'add' ? plain.add.handOff : 'no'], [true, undefined]);
  assert.equal(rowTripPlan(boxes(rowTripBoxesOf(WEEK), '2027-04-07'), '2027-04-07', ROW_TRIPS).kind, 'same', 'its own place on its last day: no trip write');
});

test('P2-T4 a refusal stops the save before any write — said on its box (a hand-off’s on CITY), nothing sent', () => {
  const f = code(FORM);
  const save = f.slice(f.indexOf('const save = async () => {'), f.indexOf('const onKeyDown = ('));
  const refusedAt = save.indexOf("if (plan.kind === 'refused') { refuse(plan.field, plan.message); return; }");
  assert.ok(refusedAt > 0);
  for (const write of ['createStay(', 'createOneOff(', 'setStopRecord(', 'addVendor(', 'setVendor(', 'setVendorTag(', 'setLineMinutes(', 'setBusy(true)']) assert.ok(save.indexOf(write) > refusedAt, `${write} after the trip's refusal`);
  assert.equal(rowTripPlan(boxes({ city: 'Gull Island' }, '2027-04-04'), '2027-04-04', ROW_TRIPS).kind, 'refused');
  assert.match(f, /\{refusal !== null && <span className="text-brand-red" data-ledger-expense-refused=\{refusal\.field\}>\{refusal\.message\}<\/span>\}/, 'said on its box');
});
