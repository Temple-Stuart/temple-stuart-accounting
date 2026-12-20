/**
 * HOST-05b (2026-12-19): THE GUESTS' ROUTE. A signed-in person joins, applies to or leaves an event a trip page hands, and reads their own
 * answer back (src/app/api/operations/hosted-events/guests/route.ts); what that route asks besides the hosting rules is one pure file
 * (src/lib/operations/guestMoves.ts).
 *   T1 THE BODY · T2 HANDED · T3 THE WRITE · T4 THE ROUTE, BY CONTENT · T5 ONE LOCK · T6 NOTHING ELSE MOVED.
 * T1 RUNS the body's reader (guestBodyOf). T2 RUNS the one question the route asks the kept read (eventHandedOf) over the answers the
 * pure reader gives (liveStops.ts liveStopsOf) of sheets the Time sheet's own answer builds (ledgerAnswer.ts taskLedgerAnswerOf, over the
 * live tests' stand-in client — liveStopFixture.ts), read as host04.test.ts readAt reads them. T3 RUNS what a move writes (guestWriteOf)
 * over the hosting rules' own answers (hostedEvents.ts guestMoveOf). T4 and T5 read the route by content; T6 holds everything else to
 * main's bytes, by hashes typed from main, and runs the front door law's own clause over the tree.
 * No database, no browser, no network, no clock. Every place, plan, event, guest, id, day and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { code, comments, functionBody, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { FLIGHT, OWNER, PASS, STAY, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { liveJoinsOf, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { GUEST_MOVES, OWN_EVENT_WORDS, guestMoveOf, type GuestMove, type GuestMoveResult, type HostMode, type HostedEvent, type HostedGuest } from '../operations/hostedEvents';
import { GUEST_BODY_WORDS, GUEST_MOVE_LIMIT, GUEST_MOVE_LIMIT_WORDS, GUEST_MOVE_WORDS, GUEST_RACE_WORDS, GuestRefused, eventHandedOf, guestBodyOf, guestWriteOf, type GuestWrite } from '../operations/guestMoves';
import { closingOf, judgeWrites, writeSites } from '../security/ownershipLaw';

const ROUTE = 'src/app/api/operations/hosted-events/guests/route.ts';
const MOVES = 'src/lib/operations/guestMoves.ts';
const HOSTING = 'src/app/api/operations/hosted-events/route.ts';
const LOCK = 'src/lib/operations/routineCompletion.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const MIDDLEWARE = 'src/middleware.ts';
const MIGRATIONS = 'prisma/migrations';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. Read once. */
const wholes = new Map<string, string>();
const whole = (file: string): string => {
  const read = wholes.get(file) ?? rejoin(code(file), comments(file));
  wholes.set(file, read);
  return read;
};
const count = (src: string, part: string): number => src.split(part).length - 1;
/** Code as one line: every run of white space one space — the comments code() blanked go with it. */
const flat = (src: string): string => src.replace(/\s+/g, ' ');
/** Every file under a folder of the repo, by path — whatever its kind. */
function everyFileUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...everyFileUnder(rel));
    else out.push(rel);
  }
  return out;
}
/** A folder as one hash: each of its files by path and by its bytes' hash, in path order. */
const folderHash = (files: readonly string[]): string => sha256(files.map((file) => `${file} ${sha256(whole(file))}`).join('\n'));
/** Each marker once in the text, each after the one before. */
function inOrder(text: string, markers: readonly string[], what: string): void {
  let at = -1;
  for (const marker of markers) {
    assert.equal(count(text, marker), 1, `${what}: «${marker}» stands once`);
    const i = text.indexOf(marker);
    assert.ok(i > at, `${what}: «${marker}» comes after the step before it`);
    at = i;
  }
}

// ── T1 · THE BODY ────────────────────────────────────────────────────────────────────────────────────────────────

const ID = '0e0e0e0e-0000-4000-8000-000000000001';

test('T1 THE BODY (RUN guestBodyOf): not an object — text, a number, true, null, nothing, an array — → 400 naming body; an event missing or no id → the 404 an event no page hands gets, read before the move; a move missing or not one of the three → 400 naming move, in words that name the three; a good body → its event, its move and its note as given, untouched, and nothing else of it', () => {
  const notABody = { ok: false, status: 400, field: 'body', words: GUEST_BODY_WORDS };
  for (const raw of ['join', 7, true, null, undefined, [], [{ event: ID, move: 'join' }]]) assert.deepEqual(guestBodyOf(raw), notABody, `${JSON.stringify(raw)} is no body`);
  assert.equal(GUEST_BODY_WORDS, 'the body must be an object — the event, the move and, to apply, a note');
  // the event first: no id is the same 404 as an event no trip page hands
  for (const event of [undefined, null, 7, '', 'not-an-id', `${ID}x`, ID.replace(/-/g, ''), ` ${ID}`, ID.slice(1), { id: ID }, [ID]]) {
    assert.deepEqual(guestBodyOf({ event, move: 'join' }), { ok: false, status: 404 }, `event ${JSON.stringify(event)} is no id`);
  }
  assert.deepEqual(guestBodyOf({ move: 'join' }), { ok: false, status: 404 }, 'no event at all');
  assert.deepEqual(guestBodyOf({}), { ok: false, status: 404 }, 'an empty object: the event is read first');
  assert.deepEqual(guestBodyOf({ event: 'nope', move: 'dance' }), { ok: false, status: 404 }, 'a bad event and a bad move: the event first');
  // then the move
  const notAMove = { ok: false, status: 400, field: 'move', words: GUEST_MOVE_WORDS };
  for (const move of [undefined, null, '', 'Join', 'JOIN', ' join', 'join ', 'accept', 'decline', 'in', 'out', 7, ['join']]) assert.deepEqual(guestBodyOf({ event: ID, move }), notAMove, `move ${JSON.stringify(move)}`);
  assert.deepEqual(guestBodyOf({ event: ID }), notAMove, 'no move at all');
  assert.equal(GUEST_MOVE_WORDS, 'move must be one of join, apply, leave');
  assert.deepEqual([...GUEST_MOVES], ['join', 'apply', 'leave']);
  // a good body: the note as given — guestMoveOf reads it, never guestBodyOf
  const note = { made: 'up' };
  for (const move of GUEST_MOVES) {
    const read = guestBodyOf({ event: ID, move, note });
    assert.deepEqual(read, { ok: true, body: { event: ID, move, note } }, move);
    assert.ok(read.ok);
    assert.equal(read.body.note, note, `${move}: the note handed on untouched — the very object`);
  }
  assert.deepEqual(guestBodyOf({ event: ID.toUpperCase(), move: 'apply', note: '  made   up  ' }), { ok: true, body: { event: ID.toUpperCase(), move: 'apply', note: '  made   up  ' } }, 'an id in capitals is an id (isValidUuid); a note is never trimmed here');
  assert.deepEqual(guestBodyOf({ event: ID, move: 'leave' }), { ok: true, body: { event: ID, move: 'leave', note: undefined } }, 'no note: none');
  const extra = guestBodyOf({ event: ID, move: 'join', note: 'x', user_id: 'someone-else', id: 'a-row', status: 'accepted' });
  assert.ok(extra.ok);
  assert.deepEqual(Object.keys(extra.body), ['event', 'move', 'note'], 'nothing else of a body is handed on — no user, no row, no status');
});

// ── T2 · HANDED ──────────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the stay at Port Lark, 2027-03-04 → 2027-03-13, its flight in the day before and
// its pass — and eight made-up plans of this file's. Every clock is UTC. Read at NOON on the stay's first day.

/** Two day rows whose events a trip page hands at NOON, beside the stay's and the pass's: one Open, one that takes applications. */
const KAYAK: Plan = { id: 'kayak', kind: 'Bay Kayak', account: '9960', day: '2027-03-05', start: '09:00', minutes: 90, dollars: 20 };
const TABLE: Plan = { id: 'table', kind: 'Long Table', account: '9500', day: '2027-03-06', start: '20:00', minutes: 120, dollars: 30 };
/** On the page, none handing its event at NOON: a row whose event is past, a row that went, a row that was skipped. */
const DAWN: Plan = { id: 'dawn', kind: 'Dawn Swim', account: '9960', day: '2027-03-04', start: '07:00', minutes: 60, dollars: 5 };
const LUNCH: Plan = { id: 'lunch', kind: 'Harbor Lunch', account: '9500', day: '2027-03-05', start: '12:00', minutes: 60, dollars: 15, record: { outcome: 'done', cents: 1400 } };
const CAVE: Plan = { id: 'cave', kind: 'Cave Tour', account: '9960', day: '2027-03-06', start: '10:00', minutes: 120, dollars: 25, record: { outcome: 'skipped' } };
/** On no page, each holding an event: a Homebase row, a row of the shop's book, a row with no place. */
const GYM: Plan = { id: 'gym', kind: 'Home Gym', account: '6150', day: '2027-03-07', start: '07:00', minutes: 60, dollars: 5, location: 'homebase' };
const PITCH: Plan = { id: 'pitch', kind: 'Client Pitch', account: '9500', day: '2027-03-07', start: '11:00', minutes: 60, dollars: 30, entity: 'B' };
const DRIFT: Plan = { id: 'drift', kind: 'Reef Drift', account: '9960', day: '2027-03-07', start: '14:00', minutes: 60, dollars: 40, place: null };
const PLANS: readonly Plan[] = [FLIGHT, STAY, PASS, KAYAK, TABLE, DAWN, LUNCH, CAVE, GYM, PITCH, DRIFT];

/** Each plan's event, by a made-up id — and an id no event holds. */
const idOf = (n: number): string => `0e0e0e0e-0000-4000-8000-${String(n).padStart(12, '0')}`;
const EV = { flight: idOf(11), stay: idOf(12), pass: idOf(13), kayak: idOf(14), table: idOf(15), dawn: idOf(16), lunch: idOf(17), cave: idOf(18), gym: idOf(19), pitch: idOf(20), drift: idOf(21) } as const;
const NO_EVENT = idOf(99);

/** A hosted event as its table holds it: on its plan's one line, at that line's own instant (UTC). */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly { readonly status: string }[] }
const lineAt = (plan: Plan): string => {
  if (typeof plan.start !== 'string') return assert.fail(`${plan.id}: a made-up plan of this file has its clock`);
  return `${plan.day}T${plan.start}:00.000Z`;
};
const eventOn = (plan: Plan, id: string, mode: HostMode = 'open', spots: number | null = null, rsvpBy: string | null = null): DbEvent => ({ id, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(lineAt(plan)), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite: null, guests: [] });
const EVENTS: readonly DbEvent[] = [
  eventOn(FLIGHT, EV.flight), eventOn(STAY, EV.stay), eventOn(PASS, EV.pass, 'idea'), eventOn(KAYAK, EV.kayak),
  eventOn(TABLE, EV.table, 'apply', 4, '2027-03-06T12:00:00.000Z'), eventOn(DAWN, EV.dawn), eventOn(LUNCH, EV.lunch, 'rsvp', 6, null), eventOn(CAVE, EV.cave),
  eventOn(GYM, EV.gym), eventOn(PITCH, EV.pitch), eventOn(DRIFT, EV.drift),
];

/** Noon on the stay's first day: the dawn swim's event is past; every other event is ahead. */
const NOON = '2027-03-04T12:00:00.000Z';
/** Three days before the stay: every event is ahead — the flight in's too. */
const EARLY = '2027-03-01T08:00:00.000Z';

/** THE ONE READ, as liveStopsRead.ts makes it and host04.test.ts readAt reads it — the sheet's span, the sheet's answer, the pure reader — at one instant. */
async function liveAt(now: string): Promise<LiveStopsAnswer> {
  const db = standIn({ ...tablesOf(PLANS), operations_hosted_events: EVENTS });
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
const onlyStop = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one stop'); return answer.stops[0]; };
/** Every row a stop hands: its days' rows, then its cost rows. */
const rowsOf = (stop: LiveStop): LiveStopRow[] => [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
const rowOf = (stop: LiveStop, kind: string): LiveStopRow => {
  const found = rowsOf(stop).filter((row) => row.kind === kind);
  assert.equal(found.length, 1, `one ${kind} on the stop`);
  return found[0];
};

test('T2 HANDED (RUN eventHandedOf over liveStopsOf’s answers, read as host04’s readAt): an event a row of the page hands — a day row’s, a cost row’s, Open, Idea, Apply — → true; a past event’s, a recorded row’s, a skipped row’s, a Homebase, a Business and a no-place row’s, the flight in’s (its row holds it, on no day of the joins) and an id no event holds → false; the kept answer read back from JSON says the same', async () => {
  const noon = await liveAt(NOON);
  const stop = onlyStop(noon);
  // the joins at NOON: the rows whose event the page hands, in the page's own order
  assert.deepEqual(liveJoinsOf(stop).map(({ day, item }) => [day.date, item.row.kind, item.row.host?.id]), [
    ['2027-03-04', 'Harbor Hostel', EV.stay],
    ['2027-03-05', 'Reef Pass', EV.pass],
    ['2027-03-05', 'Bay Kayak', EV.kayak],
    ['2027-03-06', 'Long Table', EV.table],
  ]);
  const handed = [EV.stay, EV.pass, EV.kayak, EV.table];
  for (const id of handed) assert.equal(eventHandedOf(noon.stops, id), true, `${id} is handed`);
  const notHanded: readonly [string, string][] = [
    ['a past event’s', EV.dawn], ['a recorded row’s', EV.lunch], ['a skipped row’s', EV.cave],
    ['a Homebase row’s', EV.gym], ['a Business row’s', EV.pitch], ['a no-place row’s', EV.drift],
    ['the flight in’s, past', EV.flight], ['an id no event holds', NO_EVENT],
  ];
  for (const [what, id] of notHanded) assert.equal(eventHandedOf(noon.stops, id), false, `${what}: not handed`);
  // on the page, each with no event handed: past, went, skipped
  for (const kind of ['Dawn Swim', 'Harbor Lunch', 'Cave Tour']) assert.equal(rowOf(stop, kind).host, null, `${kind}: on the page, its event not handed`);
  // on no page at all — privacy
  for (const kind of ['Home Gym', 'Client Pitch', 'Reef Drift']) assert.deepEqual(noon.stops.flatMap(rowsOf).filter((row) => row.kind === kind), [], `${kind}: on no page`);
  assert.equal(EVENTS.length, 11, 'every one of them holds an event');
  // the kept answer, as next/cache keeps it — read back from JSON: the same answers
  const kept = (JSON.parse(JSON.stringify(noon)) as LiveStopsAnswer).stops;
  for (const id of handed) assert.equal(eventHandedOf(kept, id), true, `${id}, kept: handed`);
  for (const [what, id] of notHanded) assert.equal(eventHandedOf(kept, id), false, `${what}, kept: not handed`);
  // no stop, no day: nothing handed
  assert.equal(eventHandedOf([], EV.stay), false, 'no stop');
  assert.equal(eventHandedOf([{ days: [], costs: stop.costs }], EV.stay), false, 'a cost row on no day of the stop hands nothing');
  // EARLY: every event ahead — the dawn swim's handed; the flight in's on its row, on no day of the joins: not handed
  const early = await liveAt(EARLY);
  const before = onlyStop(early);
  assert.equal(eventHandedOf(early.stops, EV.dawn), true, 'the dawn swim’s event, ahead: handed');
  assert.equal(rowOf(before, 'Flight').host?.id, EV.flight, 'the flight in’s row holds its event');
  assert.equal(eventHandedOf(early.stops, EV.flight), false, 'it lands before the stop’s first day: on no day of the joins, not handed');
  assert.deepEqual(liveJoinsOf(before).map(({ item }) => item.row.host?.id), [EV.dawn, EV.stay, EV.pass, EV.kayak, EV.table]);
});

// ── T3 · THE WRITE ───────────────────────────────────────────────────────────────────────────────────────────────

const NOW = new Date(NOON);
const HOST_ID = 'host-made-up-1';
const GUEST_ID = 'guest-made-up-1';
const OPEN: HostedEvent = { mode: 'open', instant: new Date('2027-03-05T09:00:00.000Z'), spots: null, rsvpBy: null, invite: null };
const RSVP: HostedEvent = { mode: 'rsvp', instant: new Date('2027-03-06T07:00:00.000Z'), spots: 6, rsvpBy: new Date('2027-03-05T18:00:00.000Z'), invite: 'made up' };
const APPLY: HostedEvent = { mode: 'apply', instant: new Date('2027-03-06T20:00:00.000Z'), spots: 4, rsvpBy: new Date('2027-03-06T12:00:00.000Z'), invite: null };
const moveOf = (event: HostedEvent, guests: readonly HostedGuest[], move: GuestMove, note?: unknown): GuestMoveResult => guestMoveOf({ event, guests, hostId: HOST_ID, guestId: GUEST_ID, move, note, now: NOW });
const writeOf = (result: GuestMoveResult): GuestWrite => {
  if (!result.ok) return assert.fail(`refused: ${result.words}`);
  return guestWriteOf(result);
};
const own = (status: HostedGuest['status'], note: string | null = null): HostedGuest[] => [{ userId: GUEST_ID, status, note }, { userId: 'another-made-up', status: 'in', note: null }];

test('T3 THE WRITE (RUN guestWriteOf over guestMoveOf’s answers): join → in, no note, though one was given; apply → applied, its note as the rules read it; leave → out, no note, from in, applied and accepted; back in after out; decided_at none in every one, and nothing else written of the row; a refusal is GuestRefused, its words', () => {
  const IN: GuestWrite = { status: 'in', note: null, decided_at: null };
  const OUT: GuestWrite = { status: 'out', note: null, decided_at: null };
  assert.deepEqual(writeOf(moveOf(OPEN, [], 'join', 'a note no join keeps')), IN, 'join an Open event');
  assert.deepEqual(writeOf(moveOf(RSVP, own('out'), 'join')), IN, 'join an RSVP event, back after out');
  assert.deepEqual(writeOf(moveOf(APPLY, [], 'apply', '  Glad   to help  ')), { status: 'applied', note: 'Glad to help', decided_at: null }, 'apply: the note as the rules read it');
  assert.deepEqual(writeOf(moveOf(APPLY, own('out', 'an old note'), 'apply')), { status: 'applied', note: null, decided_at: null }, 'apply again, no note: none — the old one is not kept');
  assert.deepEqual(writeOf(moveOf(OPEN, own('in'), 'leave', 'a note no leave keeps')), OUT, 'leave from in');
  assert.deepEqual(writeOf(moveOf(APPLY, own('applied', 'an old note'), 'leave')), OUT, 'leave from applied: the note goes');
  assert.deepEqual(writeOf(moveOf(APPLY, own('accepted', 'an old note'), 'leave')), OUT, 'leave from accepted: decided_at none — the host’s answer stood for the application it answered');
  for (const write of [writeOf(moveOf(OPEN, [], 'join')), writeOf(moveOf(APPLY, [], 'apply', 'made up')), writeOf(moveOf(OPEN, own('in'), 'leave'))]) {
    assert.deepEqual(Object.keys(write), ['status', 'note', 'decided_at'], 'the row’s three — never its event, never its user');
    assert.equal(write.decided_at, null);
  }
  // a refusal writes nothing: the route throws it inside the transaction, answered 409
  assert.deepEqual(guestMoveOf({ event: OPEN, guests: [], hostId: HOST_ID, guestId: HOST_ID, move: 'join', now: NOW }), { ok: false, words: OWN_EVENT_WORDS }, 'the host is no guest of their own event');
  const refused = new GuestRefused(OWN_EVENT_WORDS);
  assert.ok(refused instanceof Error);
  assert.ok(refused instanceof GuestRefused);
  assert.deepEqual([refused.name, refused.message, refused.words], ['GuestRefused', OWN_EVENT_WORDS, OWN_EVENT_WORDS]);
  assert.equal(GUEST_RACE_WORDS, 'your answer to this event was written moments ago — read the event again');
});

// ── T4 · THE ROUTE, BY CONTENT ───────────────────────────────────────────────────────────────────────────────────

const CALLER = [
  'const userEmail = await getVerifiedEmail();',
  "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
  "const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });",
  "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
];
const HANDED = "if (!eventHandedOf((await loadLiveStops()).stops, eventId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });";
const GET_STEPS = [
  ...CALLER,
  "const eventId = request.nextUrl.searchParams.get('event');",
  "if (!isValidUuid(eventId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
  HANDED,
  'const event = await prisma.operations_hosted_events.findFirst({ where: { id: eventId }, select: { user_id: true } });',
  "if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
  'const own = await prisma.operations_event_guests.findUnique({ where: { event_id_user_id: { event_id: eventId, user_id: user.id } }, select: { id: true, user_id: true, status: true, note: true } });',
  'return NextResponse.json({ hosting: event.user_id === user.id, status: own === null ? null : hostedGuestOf(own).status });',
];
const UPSERT = 'const row = await tx.operations_event_guests.upsert({ where: { event_id_user_id: { event_id: held.id, user_id: user.id } }, create: { event_id: held.id, user_id: user.id, ...write }, update: write, });';
const AUDIT = "await writeAuditLog({ actor: { user_id: user.id, email: userEmail, type: 'human_user' }, action: { type: 'operations_event_guest_set', description: `A guest's ${move} on hosted event ${after.event_id}: ${before === null ? 'no answer' : before.status} → ${after.status}` }, target: { table: 'operations_event_guests', id: after.id }, payload: { before, after }, });";
const POST_STEPS = [
  ...CALLER,
  'await rateLimit(`guest-move:${user.id}`, GUEST_MOVE_LIMIT);',
  "if (error instanceof RateLimitError) return NextResponse.json({ error: 'Too many requests', message: GUEST_MOVE_LIMIT_WORDS }, { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } });",
  'raw = await request.json();',
  "return NextResponse.json({ error: 'Validation', field: 'body', message: BODY_NOT_JSON_WORDS }, { status: 400 });",
  'const read = guestBodyOf(raw);',
  "if (!read.ok) return read.status === 404 ? NextResponse.json({ error: 'Not found' }, { status: 404 }) : NextResponse.json({ error: 'Validation', field: read.field, message: read.words }, { status: 400 });",
  'const { event: eventId, move, note } = read.body;',
  HANDED,
  'const now = new Date();',
  'moved = await prisma.$transaction(async (tx) => {',
  'const plan = await tx.operations_hosted_events.findFirst({ where: { id: eventId } });',
  'if (plan === null) return null;',
  'const owner = plan.user_id;',
  'const at = hostedEventRowOf(plan);',
  "if (at.kind === 'routine_line') { const line = await tx.operations_routine_steps.findFirst({ where: { id: at.target_id }, select: { routine_id: true } }); if (line === null) return null; routineId = line.routine_id; } else { routineId = at.target_id; }",
  'await lockRoutine(tx, routineId, owner);',
  'const held = await tx.operations_hosted_events.findFirst({ where: { id: eventId, user_id: owner }, include: { guests: true } });',
  'if (held === null) return null;',
  'const event = hostedEventOf(held);',
  'const result = guestMoveOf({ event, guests: held.guests.map(hostedGuestOf), hostId: owner, guestId: user.id, move, note, now });',
  'if (!result.ok) throw new GuestRefused(result.words);',
  'const own = held.guests.filter((g) => g.user_id === user.id);',
  'const before = own.length === 0 ? null : guestRowOf(own[0]);',
  'const write = guestWriteOf(result);',
  UPSERT,
  'const guests = [...held.guests.filter((g) => g.user_id !== user.id), row].map(hostedGuestOf);',
  'return { before, after: guestRowOf(row), status: hostedGuestOf(row).status, event: hostedPublicOf(event, guests, now) };',
  "if (error instanceof GuestRefused) return NextResponse.json({ error: 'Conflict', field: 'move', message: error.words }, { status: 409 });",
  "if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') { return NextResponse.json({ error: 'Conflict', field: 'move', message: GUEST_RACE_WORDS }, { status: 409 }); } throw error;",
  "if (moved === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
  'const { before, after, status, event } = moved;',
  AUDIT,
  'return NextResponse.json({ status, event });',
];
const IMPORTS = ['next/server', '@prisma/client', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/audit/writeAuditLog', '@/lib/rateLimit', '@/lib/liveStopsLoad', '@/lib/operations/hostedEvents', '@/lib/operations/guestMoves', '@/lib/operations/parseUuid', '@/lib/operations/routineCompletion', '@/lib/operations/stopRecord'];

test('T4 THE ROUTE, BY CONTENT: each handler’s steps in order — the cookie, the user, (POST) the limit, the body, guestBodyOf, eventHandedOf, ONE transaction; in it the lock before the guests’ read, guestMoveOf before the upsert, the upsert keyed by the event and the CALLER; the audit after the transaction; every not-found a 404 and no 403; one table written; no paid service; GET reads the caller’s own row alone', () => {
  const route = code(ROUTE);
  const get = functionBody(route, 'GET');
  const post = functionBody(route, 'POST');
  if (get === null || post === null) return assert.fail('the route exports GET and POST');
  assert.deepEqual([...route.matchAll(/export (?:async )?function (\w+)\(/g)].map((m) => m[1]), ['GET', 'POST'], 'two handlers, no other');
  assert.equal(count(route, 'export '), 2, 'nothing else exported');
  inOrder(flat(get), GET_STEPS, 'GET');
  inOrder(flat(post), POST_STEPS, 'POST');
  // the caller first: nothing is read before the cookie and the user
  for (const [name, body] of [['GET', get], ['POST', post]] as const) {
    const head = flat(body).slice(0, flat(body).indexOf(CALLER[3]));
    assert.deepEqual([...head.matchAll(/\b(?:prisma|tx)\.(\w+)/g)].map((m) => m[1]), ['users'], `${name}: the user row is the one read before the caller is known`);
    assert.equal(count(head, 'request.'), 0, `${name}: the request is not read before the caller is known`);
  }
  // the transaction: the lock, the rule and the write inside it; the audit after it
  const open = post.indexOf('prisma.$transaction(') + 'prisma.$transaction('.length - 1;
  const close = closingOf(post, open);
  const inside = flat(post.slice(open, close + 1));
  for (const part of ['await lockRoutine(tx, routineId, owner);', 'include: { guests: true }', 'guestMoveOf(', UPSERT]) assert.equal(count(inside, part), 1, `«${part}» inside the transaction`);
  assert.ok(inside.indexOf('await lockRoutine(') < inside.indexOf('include: { guests: true }'), 'the lock before the guests are read');
  assert.equal(count(route, 'guests: true'), 1, 'the guests read once — under the lock');
  assert.equal(count(inside, 'writeAuditLog'), 0, 'no audit inside the transaction');
  assert.ok(flat(post.slice(close)).includes(AUDIT), 'the audit after the transaction');
  assert.equal(count(route, 'writeAuditLog('), 1);
  assert.equal(count(route, '$transaction('), 1, 'one transaction, the POST’s');
  // every refusal by its status: every not-found a 404, never a 403
  const statuses = [...route.matchAll(/status: (\d{3})/g)].map((m) => m[1]).sort();
  assert.deepEqual(statuses, ['400', '400', '401', '401', '404', '404', '404', '404', '404', '404', '404', '404', '409', '409', '429']);
  assert.equal(count(route, "NextResponse.json({ error: 'Not found' }, { status: 404 })"), 6);
  assert.equal(count(route, "NextResponse.json({ error: 'User not found' }, { status: 404 })"), 2);
  assert.equal(count(route, '403'), 0, 'no 403 anywhere');
  // one table written, the caller's own row, by the one-per-guest key
  assert.deepEqual(writeSites(route).map((site) => `${site.kind} ${site.model}.${site.op}`), ['orm operations_event_guests.upsert']);
  assert.deepEqual(judgeWrites(route).map((verdict) => [verdict.ok, verdict.how, verdict.fn]), [[true, 'caller', 'POST']], 'the ownership law reads the caller in its where');
  for (const raw of ['$executeRaw', '$queryRaw', 'fetch(', 'process.env']) assert.equal(count(route, raw), 0, `no ${raw}`);
  // GET: the caller's own row alone — nothing of another guest
  assert.deepEqual([...get.matchAll(/\bprisma\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['users.findFirst', 'operations_hosted_events.findFirst', 'operations_event_guests.findUnique']);
  assert.deepEqual([count(get, 'guests:'), count(get, 'findMany')], [0, 0], 'GET reads no event’s guests — no include, no list');
  // POST: what it reads and writes, each once
  assert.deepEqual([...post.matchAll(/\b(?:prisma|tx)\.(\w+)\.(\w+)\(/g)].map((m) => `${m[1]}.${m[2]}`), ['users.findFirst', 'operations_hosted_events.findFirst', 'operations_routine_steps.findFirst', 'operations_hosted_events.findFirst', 'operations_event_guests.upsert']);
  // no paid service: the imports, each named
  assert.deepEqual(specsOf(route, ROUTE), IMPORTS);
  // the pure file: the hosting rules, the id check and the live stops' reader alone
  const moves = code(MOVES);
  assert.deepEqual(specsOf(moves, MOVES), ['./hostedEvents', './parseUuid', '../liveStops']);
  for (const word of ['prisma', 'next', 'react', 'Date', 'fetch', 'await', 'process']) assert.doesNotMatch(moves, new RegExp(`\\b${word}\\b`, 'i'), `guestMoves.ts names no ${word}`);
  assert.deepEqual(GUEST_MOVE_LIMIT, { limit: 30, windowSeconds: 3600 });
  assert.equal(GUEST_MOVE_LIMIT_WORDS, 'at most 30 moves in 60 minutes — try again later');
});

// ── T5 · ONE LOCK ────────────────────────────────────────────────────────────────────────────────────────────────

test('T5 ONE LOCK: the guests’ route and the hosting route lock through lockRoutine alone — the hosting route the caller’s routine, the caller its owner (POST and DELETE); the guests’ route the event’s routine, its line’s or its own, with the event’s owner; no other lock in either; the lock as main holds it', () => {
  const hosting = code(HOSTING);
  const guests = code(ROUTE);
  assert.equal(sha256(whole(HOSTING)), '5fa703048cd156cf954ae4b82c2038096917d03887a8a4fcc0b3b4307f00ec51', 'the hosting route: main’s, byte for byte');
  assert.deepEqual([count(hosting, 'lockRoutine('), count(hosting, 'await lockRoutine(tx, routine.id, user.id);')], [2, 2], 'the hosting route: its POST and its DELETE, each the caller’s routine — the caller its owner');
  assert.deepEqual([count(guests, 'lockRoutine('), count(guests, 'await lockRoutine(tx, routineId, owner);')], [1, 1], 'the guests’ route: once');
  const post = functionBody(guests, 'POST');
  if (post === null) return assert.fail('the route exports POST');
  inOrder(flat(post), [
    'const plan = await tx.operations_hosted_events.findFirst({ where: { id: eventId } });',
    'const owner = plan.user_id;',
    'let routineId: string;',
    "if (at.kind === 'routine_line') {",
    'routineId = line.routine_id;',
    'routineId = at.target_id;',
    'await lockRoutine(tx, routineId, owner);',
  ], 'the event’s routine, held for its owner');
  assert.equal(count(code(ROUTE), 'user.id);'), 1, 'the caller’s id closes no lock — it keys the rate limit alone');
  for (const file of [HOSTING, ROUTE]) {
    const src = code(file);
    assert.equal(count(src, "import { lockRoutine } from '@/lib/operations/routineCompletion';"), 1, `${file}: the one lock, imported`);
    for (const other of ['FOR NO KEY UPDATE', 'FOR UPDATE', 'FOR SHARE', '$queryRaw', '$executeRaw', 'pg_advisory', 'isolationLevel']) assert.equal(count(src, other), 0, `${file}: no ${other}`);
  }
  const lock = code(LOCK);
  assert.equal(count(lock, 'export async function lockRoutine(tx: Tx, routineId: string, userId: string): Promise<void> {'), 1);
  assert.equal(count(lock, 'const held = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM operations_routines WHERE id = ${routineId}::uuid AND user_id = ${userId} FOR NO KEY UPDATE`;'), 1, 'the routine’s row, by its id and its owner');
  const get = functionBody(guests, 'GET');
  if (get === null) return assert.fail('the route exports GET');
  assert.deepEqual([count(get, 'lockRoutine'), count(get, '$transaction')], [0, 0], 'GET locks nothing and writes nothing');
});

// ── T6 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

/** Main's, each folder by its count and one hash of its files — the new files and the law apart (AUTH-01, 2026-12-19: and nextAuthOptions.ts, which AUTH-01 changes) (AUTH-02, 2026-12-20: src and src/app hold the nextauth route as AUTH-02 changes it) (HOST-05c, 2026-12-20: and HOST-05c’s five apart — liveJoinAct.ts and LiveJoinButton.tsx, added; liveJoinWords.ts, LiveStopView.tsx and globals.css, changed). */
const MAIN_SRC: readonly [number, string] = [1194, 'd0290f13cd23e5eeab92324668d9f72de3ef3cc5867e6a7c2dafa080da4e8a96']; // AUTH-01 (2026-12-19): main's files but nextAuthOptions.ts, which AUTH-01 changes, typed from main — [1198, '685e0f551fa306b406a0fbc512f5f563a89fe07c9f5cad404d65bc11fcf8ff7f'] until then · AUTH-02 (2026-12-20): and the nextauth route as AUTH-02 changes it, every other file main's — [1197, 'd598373c245c5109c4c330476c71788864c966ac7a3c38be98fcd28498d837a6'] until then · HOST-05c (2026-12-20): main's files but liveJoinWords.ts, LiveStopView.tsx and globals.css, which HOST-05c changes, typed from main — [1197, '66163700abb57a7ad183275b2dc03e1ba12cc07688ec162ff5aadef9f2b19021'] until then
const MAIN_FOLDERS: Readonly<Record<string, readonly [number, string]>> = {
  'src/app': [392, '32321d5c4fce9d5708f5a337f4fe73fc3c823081adf96bdcf688bc2dec535603'], // AUTH-02 (2026-12-20): the nextauth route as AUTH-02 changes it, every other file main's — [393, '5d2a92319921d715008900841404f6414284a09ca8b5324bd67f618c7b2330af'] until then · HOST-05c (2026-12-20): main's files but globals.css, which HOST-05c changes, typed from main — [393, '4ce2f79459faa3e7b4323cc9b7aca5e3de8f2fde845709eb972d4f89df1ad289'] until then
  'src/components': [331, '579099c093aed351b1d981f15fe7bb748f6fee87bce4e16386810be2c8cb896e'], // HOST-05c (2026-12-20): main's files but LiveStopView.tsx, which HOST-05c changes, typed from main — LiveJoinButton.tsx, added, apart too — [332, 'e71576c98ab29dc9f61bfc7562a0751230a59673dd37d917af5dac96ae294912'] until then
  'src/lib': [450, '7e7d1ad921b8f79891c18979b064b5d78ec7a45257ed3df49a97ff5e8abee9a1'], // AUTH-01 (2026-12-19): main's files but nextAuthOptions.ts, which AUTH-01 changes, typed from main — [452, '27311ff479af137abd16578e9d0c5e5963533a5e2d9956a379e1807f1da99d1b'] until then · HOST-05c (2026-12-20): main's files but liveJoinWords.ts, which HOST-05c changes, typed from main — liveJoinAct.ts, added, apart too — [451, '6682d682cc95d76339250ea5febdd78015c6b981ec3ce0f5bc85081548863975'] until then
  prisma: [184, '46d4468c897d700ca83f2c75b1534f1e402103b78af0b37cf0532e2eb7bb3469'],
  scripts: [63, '10677ec10872a01d23a3daaf082753cd2aefa1157bc69cf39c5871769311cc64'],
};
const MAIN_MIDDLEWARE = 'ff9605472791a196de79de6bf59f6f0ef60d9791db71cfd1080c380dc6a24a43';
const MAIN_LAW_BUT_ONE = '3278588e819a0a193de91a97c7dbca52784a0e7f5a107da5f6e6b1c579f24e13';
const MAIN_LAW_LINE = 'f10027ed073794fa0c9523c5c37bcbb9b075b5058353548683b5eef637f2e11c';
const MAIN_MIGRATIONS = '24788451d5bff4c7fabb92e77a76c72e27019810fafa6b5fe9a214d396e072fb';
/** The new files, and what each folder holds besides main's. */
const ADDED: Readonly<Record<string, readonly string[]>> = { 'src/app': [ROUTE, 'src/app/globals.css'], 'src/components': ['src/components/trip/LiveJoinButton.tsx', 'src/components/trip/LiveStopView.tsx'], 'src/lib': ['src/lib/auth/nextAuthOptions.ts', 'src/lib/auth/providerEmail.ts', 'src/lib/liveJoinAct.ts', 'src/lib/liveJoinWords.ts', MOVES], prisma: [], scripts: [LAW] }; // AUTH-01 (2026-12-19): src/lib also holds providerEmail.ts, added, and nextAuthOptions.ts, changed — 'src/lib': [MOVES] until then · HOST-05c (2026-12-20): and HOST-05c's five, each folder's in path order — src/app globals.css, changed; src/components LiveJoinButton.tsx, added, and LiveStopView.tsx, changed; src/lib liveJoinAct.ts, added, and liveJoinWords.ts, changed — 'src/app': [ROUTE], 'src/components': [] and 'src/lib' without them until then

const FD = 'src/lib/liveStopsFrontDoor.ts';
const FL = 'src/lib/liveStopsLoad.ts';
const FM = 'src/app/my-trip/[id]/page.tsx';
/** The front door law's sentence on loadLiveStops' namers, as it says it. */
const namedBy = (files: readonly string[]): string => `front door law: loadLiveStops is named by [${[...files].sort().join(', ')}] — exactly four files under src, tests apart: the loader itself (${FL}), the live stop page (${FM}), ${FD} and, by ruling (HOST-05b, 2026-12-19), the guests’ route (${ROUTE}), which asks the kept answer one question — does a trip page hand this event (guestMoves.ts eventHandedOf) — and answers nothing of a row; another reader of the owner rows is a ruling, not an import (HOME-LIVE-01)`;
/** Every .ts / .tsx file under src that is no test, with its code: the list the build's law reads. */
function lawFiles(dir = 'src'): { file: string; src: string }[] {
  return readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) return name === '__tests__' || name === 'node_modules' ? [] : lawFiles(rel);
    return /\.tsx?$/.test(name) ? [{ file: rel, src: code(rel) }] : [];
  });
}

test('T6 NOTHING ELSE MOVED: every file under src but the tests, the route and the pure file (AUTH-01, 2026-12-19: and AUTH-01’s two — providerEmail.ts, added, and nextAuthOptions.ts, changed) (AUTH-02, 2026-12-20: and the nextauth route, as AUTH-02 changes it) — src/app, src/components, src/lib, the middleware with them — prisma, and every line of the law but its one clause, byte for byte main’s; the route and the pure file the only files added (AUTH-01, 2026-12-19: and providerEmail.ts) (HOST-05c, 2026-12-20: and HOST-05c’s five apart — liveJoinAct.ts and LiveJoinButton.tsx, added; liveJoinWords.ts, LiveStopView.tsx and globals.css, changed); no migration; the front door law, run over the tree, passes with the guests’ route its fourth namer, and a fifth fails', () => {
  // src, the tests apart: main's files, and the two new ones — AUTH-01 (2026-12-19): and AUTH-01's two, providerEmail.ts added and nextAuthOptions.ts changed · HOST-05c (2026-12-20): and HOST-05c's five, two added and three changed
  const src = everyFileUnder('src').filter((file) => !file.startsWith('src/lib/__tests__/'));
  assert.deepEqual(src.filter((file) => file === ROUTE || ADDED['src/lib'].includes(file)), [ROUTE, ...ADDED['src/lib']]); // AUTH-01 (2026-12-19): and AUTH-01's two, in path order — [ROUTE, MOVES] until then
  const rest = src.filter((file) => file !== ROUTE && !Object.values(ADDED).flat().includes(file)); // AUTH-01 (2026-12-19): AUTH-01's two apart too — ROUTE and MOVES alone until then · HOST-05c (2026-12-20): every folder's added and changed files apart, src/app's and src/components' too — ROUTE and ADDED['src/lib'] alone until then
  assert.deepEqual([rest.length, folderHash(rest)], [...MAIN_SRC], 'every other file under src, main’s — none added, none gone, none changed');
  for (const [dir, [files, sha]] of Object.entries(MAIN_FOLDERS)) {
    const found = everyFileUnder(dir).filter((file) => !file.startsWith('src/lib/__tests__/'));
    for (const added of ADDED[dir]) assert.ok(found.includes(added), `${added} is on file`);
    const mains = found.filter((file) => !ADDED[dir].includes(file));
    assert.equal(mains.length, files, `${dir} holds main’s ${files} files besides ${JSON.stringify(ADDED[dir])}`);
    assert.equal(folderHash(mains), sha, `every other file under ${dir} is main’s, byte for byte`);
  }
  assert.equal(sha256(whole(MIDDLEWARE)), MAIN_MIDDLEWARE, 'the middleware: main’s — PUBLIC_PATHS as it stood');
  // the law: every line but the front door clause, main's
  const law = whole(LAW).split('\n');
  assert.equal(law.length, 11255, 'the law keeps its 11,254 lines and the last line break');
  assert.equal(sha256(law.filter((_, i) => i !== 11242).join('\n')), MAIN_LAW_BUT_ONE, 'every other line of the law, main’s');
  assert.notEqual(sha256(law[11242]), MAIN_LAW_LINE, 'the front door clause is re-said');
  assert.ok(law[11242].startsWith("}); { const before = violations.length; const FD = 'src/lib/liveStopsFrontDoor.ts';"), 'on line 11,243, where it stood');
  assert.ok(comments(LAW).includes('THE RULING (HOST-05b, Alex, 2026-12-19)'), 'the ruling, in the law’s own words');
  // no migration
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  assert.equal(sha256(migrations.join('\n')), MAIN_MIGRATIONS, 'the migrations’ folder is main’s');
  assert.deepEqual(migrations.filter((name) => /host_?05/i.test(name)), []);
  // THE FRONT DOOR LAW, its own code run over the tree as it stands
  const lines = code(LAW).split('\n');
  const line = lines[11242].trimEnd();
  assert.equal(count(line, "'") % 2, 0, 'its single quotes pair (the activity law blanks quoted spans over the law’s code)');
  const compiled = ts.transpileModule(line.slice('}); '.length), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  type Files = readonly { file: string; src: string }[];
  const run = (files: Files): { violations: string[]; said: string[] } => {
    const violations: string[] = [];
    const said: string[] = [];
    new Function('violations', 'srcFiles', 'console', compiled)(violations, files, { log: (words: string): void => { said.push(words); } });
    return { violations, said };
  };
  const tree = lawFiles();
  const swap = (file: string, change: (was: string) => string): Files => {
    const held = tree.find((f) => f.file === file);
    if (held === undefined) return assert.fail(`${file} is under src`);
    const now = change(held.src);
    assert.notEqual(now, held.src, `(the break changes ${file})`);
    return tree.map((f) => (f.file === file ? { file, src: now } : f));
  };
  const clean = run(tree);
  assert.deepEqual(clean.violations, [], 'of the tree as it stands the law says nothing');
  assert.equal(clean.said.length, 1);
  assert.ok(clean.said[0].startsWith(`✔ The front door law passed — the front door’s live stops are read in one place: ${FD} is the only file under src beside the loader, the live stop page and the guests’ route (${ROUTE} — by ruling, HOST-05b 2026-12-19: it asks the kept answer whether a trip page hands an event, and answers nothing of a row) that names loadLiveStops, and the only one of the 9 live stop files that holds a catch — one; `), clean.said[0]);
  const elsewhere = 'src/app/elsewhere/page.tsx';
  const breaks: [what: string, files: Files, says: string][] = [
    ['a fifth namer', [...tree, { file: elsewhere, src: "import { loadLiveStops } from '@/lib/liveStopsLoad';\nexport default async function Elsewhere() { return (await loadLiveStops()).stops.length; }" }], namedBy([FL, FM, FD, ROUTE, elsewhere])],
    ['the pure file reaching the kept read itself', swap(MOVES, (was) => `${was}\nexport const kept = async () => (await import('../liveStopsLoad')).loadLiveStops();`), namedBy([FL, FM, FD, ROUTE, MOVES])],
    ['the guests’ route gone', tree.filter((f) => f.file !== ROUTE), namedBy([FL, FM, FD])],
    ['the guests’ route asking another read', swap(ROUTE, (was) => was.replace(/\bloadLiveStops\b/g, 'loadOtherStops')), namedBy([FL, FM, FD])],
  ];
  for (const [what, files, says] of breaks) {
    const { violations, said } = run(files);
    assert.deepEqual(violations, [says], `${what}: the law says it, by name`);
    assert.deepEqual(said, ['✖ The front door law FAILED — 1 violation(s).'], `${what}: and the verdict`);
  }
});
