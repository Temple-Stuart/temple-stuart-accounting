/**
 * HANDOFF-01 (Alex, 2026-11-30 — "those cells should not have locked") — THE PLACE BOXES NEVER LOCK: A NEW PLACE TAKES ITS HAND-OFF DAY.
 *
 * PART 1 — the hand-off's pure rule (src/lib/operations/stay.ts handOffOf), the stays POST's handOff read as the repo reads its routes, and the
 * one client writer (stays/stayWrites.ts createStay).
 * PART 2 — "+ expense" (ledger/ExpenseForm.tsx): CITY · REGION · COUNTRY and TRIP ENDS boxes on every day, opening with the covering trip's place
 * (ledger.ts rowTripBoxesOf); the line saying what the row's trip will do before any save (ledger.ts rowTripPlan); the save writing exactly that.
 * ROWPLACE-01 (2026-11-30): PART 2's tests went with what they tested — "+ expense" writes no trip.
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
// ROWPLACE-01 (2026-11-30): React, renderToStaticMarkup, ledger.ts's row-trip names, ExpenseRow and the entity provider were imported here for PART 2 —
// the row drawn under tsx, React set as a global — and went with it.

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

// ── PART 2 · THE FORM — removed by ROWPLACE-01 (Alex, 2026-11-30) ─────────────
// "THE SHEET WRITES NO TRIP": "+ expense" reads and writes no trip — its CITY · REGION · COUNTRY are the draft's own three boxes, the row's own place
// (rowplace01.test.ts PART 3). P2-T1 to P2-T4 — the boxes opening on the covering trip's place (rowTripBoxesOf), the line saying what the row's
// trip would do (rowTripPlan, coveringTripWords, noTripRowWords), the save writing it first, a refusal on its box — went with what they tested.
// PART 1 stands: Home's stay bar writes trips through the stays POST and its hand-off, as today.
