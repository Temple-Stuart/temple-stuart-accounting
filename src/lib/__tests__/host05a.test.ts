/**
 * HOST-05a (2026-12-19): EACH HOSTED EVENT CARRIES ITS ID AND ITS GUESTS COUNTED — ON ITS SHEET ROW AND IN WHAT ITS TRIP PAGE IS
 * HANDED. NOTHING NEW IS DRAWN. The sheet's one events read reads each event's guests' status — nothing else of a guest — and counts
 * them by the hosting rules' own: going (in and accepted) and applied. A sheet row's event carries its id and its two counts; the trip
 * page's kept read hands them on, with spots left and whether it is full, for exactly the rows it handed an event for already.
 *   T1 THE COUNTS · T2 THE READ · T3 WHAT THE TRIP PAGE IS HANDED · T4 NOTHING NEW IS DRAWN · T5 BY CONTENT · T6 NOTHING ELSE MOVED.
 * T1 RUNS the counting rules (hostedEvents.ts hostedCountsOf, spotsLeftOf, fullOf) and holds hostedStateOf and hostedPublicOf to main's
 * answers over a made-up grid. T2 RUNS the Time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the live tests' stand-in
 * client (liveStopFixture.ts standIn), and holds what its events read asks. T3 RUNS the pure reader (liveStops.ts liveStopsOf) over the
 * sheet that answer builds, as host04.test.ts readAt does. T4 RENDERS the stop's page (renderToStaticMarkup, as blogLive01.test.ts
 * markupOf does) and builds the front door's cards. T5 and T6 are held by content.
 * The stand-in hands each table's rows as given, whatever the select — so each made-up guest row carries, beside its status, every other
 * column of its table, as a read that selected them would hand them: the read is held to its select by what it asks (T2), and the
 * answers to none of the rest by what they hold (T2, T3). No database, no browser, no network, no clock. Every place, plan, event, guest,
 * invite, note, id, day, clock and amount here is made up — the live tests' made-up trip, and made-up guests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { FLIGHT, OWNER, PASS, STAY, TYPED, standIn, tablesOf, type Call, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { WENT_WORD, type LedgerSheetRow } from '../operations/ledger';
import { SKIPPED_WORD, recordsWindowOf } from '../operations/stopRecord';
import { GUEST_STATUSES, HOSTED_STATES, appliedOf, fullOf, goingOf, hostedCountsOf, hostedPublicOf, hostedStateOf, spotsLeftOf, type HostMode, type HostedEvent, type HostedGuest, type HostedPublic, type HostedState } from '../operations/hostedEvents';
import { LIVE_STOP_FACTS, livePasses, liveStopsOf, type LiveStop, type LiveStopHost, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { liveStopsAround } from '../liveStopWords';
import { liveStopCardsOf } from '../liveStopCards';
import LiveStopView from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React });

const HOSTED = 'src/lib/operations/hostedEvents.ts';
const LEDGER = 'src/lib/operations/ledger.ts';
const ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const READER = 'src/lib/liveStops.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const MIGRATIONS = 'prisma/migrations';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. Read once. */
const wholes = new Map<string, string>();
const whole = (file: string): string => {
  const read = wholes.get(file) ?? rejoin(code(file), comments(file));
  wholes.set(file, read);
  return read;
};
/** A file's lines as they stand, comments and all. */
const linesOf = (file: string): string[] => whole(file).replace(/\n$/, '').split('\n');
const count = (src: string, part: string): number => src.split(part).length - 1;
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

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the stay at Port Lark, 2027-03-04 → 2027-03-13, its flight in the day before and
// its pass — and twelve made-up plans of this file's, every clock UTC. The stop is read at noon on its first day: the flight and the
// morning's tide pools are behind it, everything else ahead.

/** A guest's row as its table holds it — every column, made up. */
interface DbGuest { readonly id: string; readonly event_id: string; readonly user_id: string; readonly status: string; readonly note: string | null; readonly decided_at: Date | null; readonly created_at: Date; readonly updated_at: Date }
/** A hosted event as its table holds it, on its plan's one line at that line's own instant — and its guests, as Prisma hands the relation. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly DbGuest[] }

const GUEST_NOTE = 'Made-up note: I can bring a spare paddle';
const DECIDED = '2027-02-11T10:00:00.000Z';
const JOINED = '2027-02-10T09:00:00.000Z';
const CHANGED = '2027-02-12T11:00:00.000Z';
/** An event's made-up guests, one row a status: an applicant's note, a time decided where the host answered, and the rest. */
const guestsOf = (eventId: string, statuses: readonly string[]): DbGuest[] => statuses.map((status, i) => ({
  id: `guest-row-${eventId}-${i + 1}`, event_id: eventId, user_id: `guest-user-made-up-${i + 1}`, status, note: status === 'applied' ? GUEST_NOTE : null,
  decided_at: status === 'accepted' || status === 'declined' ? new Date(DECIDED) : null, created_at: new Date(JOINED), updated_at: new Date(CHANGED),
}));
const eventOf = (plan: Plan, mode: HostMode, spots: number | null, rsvpBy: string | null, invite: string | null, statuses: readonly string[]): DbEvent => {
  if (plan.start === undefined || plan.start === null) return assert.fail(`${plan.id}: an event stands at its line's own clock`);
  const id = `ev-${plan.id}`;
  return { id, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite, guests: guestsOf(id, statuses) };
};

/** A day row behind the read: its morning has gone by. */
const TIDE_POOLS: Plan = { id: 'tidepools', kind: 'Tide Pools', account: '9960', day: '2027-03-04', start: '07:00', minutes: 60, dollars: 0 };
/** Four spots, four going. */
const KAYAK: Plan = { id: 'kayak', kind: 'Sea Kayak', account: '9960', day: '2027-03-05', start: '09:30', minutes: 120, dollars: 30 };
/** Two spots, three going: over its spots. */
const SWING: Plan = { id: 'swing', kind: 'Rope Swing', account: '9960', day: '2027-03-05', start: '14:00', minutes: 60, dollars: 5 };
/** A row that WENT, and one that was SKIPPED — each ahead of the read, each holding an event and its guests still. */
const NOODLES: Plan = { id: 'noodles', kind: 'Noodle Lunch', account: '9500', day: '2027-03-06', start: '12:30', minutes: 60, dollars: 10, record: { outcome: 'done', cents: 900 } };
const SAIL: Plan = { id: 'sail', kind: 'Sunset Sail', account: '9960', day: '2027-03-06', start: '17:00', minutes: 120, dollars: 40, record: { outcome: 'skipped' } };
/** No spots: none left, never full. */
const LANTERN: Plan = { id: 'lantern', kind: 'Lantern Walk', account: '9960', day: '2027-03-06', start: '20:00', minutes: 90, dollars: 0 };
/** Two spots, one going, three waiting: one spot left — not full. */
const PICNIC: Plan = { id: 'picnic', kind: 'Cliff Picnic', account: '9500', day: '2027-03-07', start: '12:00', minutes: 120, dollars: 12 };
/** No guest. */
const QUIZ: Plan = { id: 'quiz', kind: 'Pub Quiz', account: '9960', day: '2027-03-07', start: '19:00', minutes: 120, dollars: 8 };
/** A day row that hosts nothing. */
const MARKET: Plan = { id: 'market', kind: 'Night Market', account: '9500', day: '2027-03-07', start: '20:30', minutes: 90, dollars: 9 };
/** Three rows that fail the privacy list, each holding an event and its guests: a Homebase row, a row of the shop's book, and a row with no place. */
const STRETCH: Plan = { id: 'stretch', kind: 'Garden Stretch', account: '6150', day: '2027-03-07', start: '07:00', minutes: 60, dollars: 5, location: 'homebase' };
const SHOP: Plan = { id: 'shop', kind: 'Shop Talk', account: '9500', day: '2027-03-07', start: '11:00', minutes: 60, dollars: 30, entity: 'B' };
const NIGHT_SWIM: Plan = { id: 'nightswim', kind: 'Night Swim', account: '9960', day: '2027-03-07', start: '21:00', minutes: 60, dollars: 0, place: null };
const PLANS: readonly Plan[] = [FLIGHT, STAY, PASS, TIDE_POOLS, KAYAK, SWING, NOODLES, SAIL, LANTERN, PICNIC, QUIZ, MARKET, STRETCH, SHOP, NIGHT_SWIM];

const KAYAK_BY = '2027-03-05T06:00:00.000Z';
const PICNIC_BY = '2027-03-06T18:00:00.000Z';
const KAYAK_INVITE = 'Four boats, bring a hat (made up)';
const STAY_INVITE = 'Share the bunk room (made up)';
const LANTERN_INVITE = 'Bring a lantern (made up)';
const QUIZ_INVITE = 'A team of four (made up)';
/** Made-up guests of each status — the counts read the status alone, whatever the mode. */
const EVENTS: readonly DbEvent[] = [
  eventOf(FLIGHT, 'open', null, null, 'Fly in together (made up)', ['in', 'applied']),
  eventOf(STAY, 'open', null, null, STAY_INVITE, ['in', 'in', 'declined']),
  eventOf(PASS, 'idea', null, null, null, []),
  eventOf(TIDE_POOLS, 'open', null, null, 'Low tide at seven (made up)', ['in', 'in']),
  eventOf(KAYAK, 'rsvp', 4, KAYAK_BY, KAYAK_INVITE, ['in', 'in', 'accepted', 'accepted', 'applied', 'declined', 'out']),
  eventOf(SWING, 'rsvp', 2, null, null, ['in', 'in', 'accepted']),
  eventOf(NOODLES, 'open', null, null, 'Noodles after (made up)', ['in', 'accepted', 'applied']),
  eventOf(SAIL, 'rsvp', 5, null, 'Sail at five (made up)', ['in', 'in', 'in', 'applied']),
  eventOf(LANTERN, 'open', null, null, LANTERN_INVITE, ['in', 'accepted', 'applied', 'applied', 'declined']),
  eventOf(PICNIC, 'apply', 2, PICNIC_BY, null, ['accepted', 'applied', 'applied', 'applied', 'out']),
  eventOf(QUIZ, 'idea', null, null, QUIZ_INVITE, []),
  eventOf(STRETCH, 'open', null, null, 'Stretch at home (made up)', ['in', 'applied']),
  eventOf(SHOP, 'open', null, null, 'Talk shop (made up)', ['accepted']),
  eventOf(NIGHT_SWIM, 'open', 3, null, 'A swim with no place (made up)', ['in', 'in', 'in']),
];
/** The same events with no guest. */
const BARE: readonly DbEvent[] = EVENTS.map((event) => ({ ...event, guests: [] }));

/** Noon on the stop's first day. */
const READ_AT = '2027-03-04T12:00:00.000Z';
/** One millisecond after the kayak's time to answer by. */
const KAYAK_CLOSED = '2027-03-05T06:00:00.001Z';

/** The tables the stand-in client answers from: the fixture's own for these plans, and the hosted events handed in. */
const tablesWith = (events: readonly DbEvent[]) => ({ ...tablesOf(PLANS), operations_hosted_events: events });
/** THE ONE READ, as liveStopsRead.ts makes it (host04.test.ts readAt) — the sheet's span, the sheet's answer, the pure reader — at one instant. */
async function readAt(now: string, events: readonly DbEvent[] = EVENTS): Promise<{ sheet: readonly LedgerSheetRow[]; live: LiveStopsAnswer }> {
  const db = standIn(tablesWith(events));
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return { sheet: answer.sheet, live: liveStopsOf(answer.sheet, TYPED, { today, readAt: now }) };
}
/** A stop's page as the route draws its body (blogLive01.test.ts markupOf): the answer's one stop, read when the answer was. */
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view

// ── WHAT A STOP HANDS, READ ──────────────────────────────────────────────────────────────────────────────────────

/** The sheet's answer at one instant, with every call the stand-in was asked and the events read's own arguments. */
async function answerAt(now: string, events: readonly DbEvent[] = EVENTS) {
  const calls: Call[] = [];
  const asked: unknown[] = [];
  const db = standIn(tablesWith(events), calls);
  const tables = db as unknown as Record<string, { findMany: (args: unknown) => Promise<unknown> }>;
  const read = tables.operations_hosted_events.findMany;
  tables.operations_hosted_events.findMany = async (args: unknown) => { asked.push(args); return read(args); };
  const span = await allSpanAsked(db, OWNER, utcDay(new Date(now)));
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return { span: { from: span.from, to: span.to }, answer, calls, asked };
}
const stopOf = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one stop'); return answer.stops[0]; };
/** Every row a stop hands: its days' rows, then its cost rows. */
const rowsOf = (stop: LiveStop): LiveStopRow[] => [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
const rowOf = (stop: LiveStop, kind: string): LiveStopRow => {
  const found = rowsOf(stop).filter((row) => row.kind === kind);
  assert.equal(found.length, 1, `one ${kind} on the stop`);
  return found[0];
};
/** Each row's event by its TYPE, in the order the stop hands its rows. */
const hostsOf = (stop: LiveStop): [string, LiveStopHost | null][] => rowsOf(stop).map((row) => [row.kind, row.host]);
/** Every handed row of an answer, found by walking ALL of it as JSON: any object that says `inDay` is one, wherever it sits. */
function handedIn(node: unknown): Record<string, unknown>[] {
  if (Array.isArray(node)) return node.flatMap(handedIn);
  if (node === null || typeof node !== 'object') return [];
  const here = Object.keys(node).includes('inDay') ? [node as Record<string, unknown>] : [];
  return [...here, ...Object.values(node).flatMap(handedIn)];
}
/** Every key an answer holds, at any depth. */
function keysIn(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(keysIn);
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([key, value]) => [key, ...keysIn(value)]);
}
/** What a guest's row holds that no answer may: each made-up value of every column but its status. */
const GUEST_VALUES = ['guest-row-', 'guest-user-made-up-', GUEST_NOTE, DECIDED, JOINED, CHANGED];
const GUEST_KEYS = ['guests', 'guest', 'event_id', 'user_id', 'userId', 'note', 'decided_at', 'decidedAt', 'created_at', 'updated_at', 'status'];

/** A handed event's eleven, in order — BLOG-04 (2026-12-21): and `past`, whether it already happened, the last; TEN, its ten, until then. */
const ELEVEN = ['id', 'mode', 'spots', 'going', 'applied', 'spotsLeft', 'full', 'rsvpBy', 'closed', 'invite', 'past'];
/** The eight columns a hosted event is read by (hostedEvents.ts HostedEventDbRow). */
const EIGHT = ['id', 'routine_id', 'step_id', 'occurrence_at', 'mode', 'spots', 'rsvp_by', 'invite'];
/** What the trip page is handed at noon on the first day — each typed: its id, its counts, spots left and full worked out here by hand. BLOG-04 (2026-12-21): each says `past` — none of these seven has happened at noon. STOPPAGE-01 (2026-12-21): each, and the three below, says `whatsapp` too — null, no TYPE of this world holds a link. */
const STAY_HOST: LiveStopHost = { id: 'ev-stay', mode: 'open', spots: null, going: 2, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: STAY_INVITE, past: false, whatsapp: null };
const PASS_HOST: LiveStopHost = { id: 'ev-pass', mode: 'idea', spots: null, going: 0, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: null, past: false, whatsapp: null };
const KAYAK_HOST: LiveStopHost = { id: 'ev-kayak', mode: 'rsvp', spots: 4, going: 4, applied: 1, spotsLeft: 0, full: true, rsvpBy: { date: '2027-03-05', time: '06:00' }, closed: false, invite: KAYAK_INVITE, past: false, whatsapp: null };
const SWING_HOST: LiveStopHost = { id: 'ev-swing', mode: 'rsvp', spots: 2, going: 3, applied: 0, spotsLeft: 0, full: true, rsvpBy: null, closed: false, invite: null, past: false, whatsapp: null };
const LANTERN_HOST: LiveStopHost = { id: 'ev-lantern', mode: 'open', spots: null, going: 2, applied: 2, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: LANTERN_INVITE, past: false, whatsapp: null };
const PICNIC_HOST: LiveStopHost = { id: 'ev-picnic', mode: 'apply', spots: 2, going: 1, applied: 3, spotsLeft: 1, full: false, rsvpBy: { date: '2027-03-06', time: '18:00' }, closed: false, invite: null, past: false, whatsapp: null };
const QUIZ_HOST: LiveStopHost = { id: 'ev-quiz', mode: 'idea', spots: null, going: 0, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: QUIZ_INVITE, past: false, whatsapp: null };
/** BLOG-04 (2026-12-21): handed now, each none until then — the tide pools' event, past at noon, and the flight in's, past; and the lunch's, ahead, its row recorded: it went. */
const TIDE_HOST: LiveStopHost = { id: 'ev-tidepools', mode: 'open', spots: null, going: 2, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: 'Low tide at seven (made up)', past: true, whatsapp: null };
const NOODLES_HOST: LiveStopHost = { id: 'ev-noodles', mode: 'open', spots: null, going: 2, applied: 1, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: 'Noodles after (made up)', past: false, whatsapp: null };
const FLIGHT_HOST: LiveStopHost = { id: 'ev-flight', mode: 'open', spots: null, going: 1, applied: 1, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: 'Fly in together (made up)', past: true, whatsapp: null };
const HANDED: readonly LiveStopHost[] = [TIDE_HOST, KAYAK_HOST, SWING_HOST, NOODLES_HOST, LANTERN_HOST, PICNIC_HOST, QUIZ_HOST, FLIGHT_HOST, STAY_HOST, PASS_HOST]; // BLOG-04 (2026-12-21): ten — and the tide pools', the lunch's and the flight in's; [KAYAK_HOST, SWING_HOST, LANTERN_HOST, PICNIC_HOST, QUIZ_HOST, STAY_HOST, PASS_HOST] until then
/** The same ten (BLOG-04, 2026-12-21: seven until then) with no guest: every count 0, every spot left, none full. */
const NO_GUEST = (host: LiveStopHost): LiveStopHost => ({ ...host, going: 0, applied: 0, spotsLeft: host.spots, full: false });

/** Main's cards at each read — hashed from main's own code (ab43cf5c) over this file's made-up stop, with its guests and with none: the same. And the entries its section draws. BLOG-01 (2026-12-20): main's page for these rows, by its hash at each read, stood beside the entries until then — a page LiveStopView.tsx draws, a file HOST-05a never changed, so removed, not re-pointed (PINS-01). */
const ENTRIES: Readonly<Record<string, number>> = { // BLOG-01 (2026-12-20): `MAIN_PAGES: Readonly<Record<string, readonly [string, number]>>`, each read's page hash and its entries, until then
  [READ_AT]: 9, // BLOG-04 (2026-12-21): the tide pools', past, and the lunch's, gone, among them — the flight in's, handed too, lands the day before the stop, on no day of it, so no entry; 7 until then
  [KAYAK_CLOSED]: 9, // BLOG-04 (2026-12-21): the tide pools' and the stay's, past, and the lunch's, gone, among them; 6 until then
};
/** BLOG-04 (2026-12-21): the entries at each read of events that already happened — each a card with no button row. */
const PAST_AT: Readonly<Record<string, number>> = { [READ_AT]: 1, [KAYAK_CLOSED]: 2 };
const MAIN_CARDS = '1a8623cb84378ea2d6b87763d5243db66e231900dec17f0ae37aea7ecc8a2671';

// ── T1 · THE COUNTS ──────────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE COUNTS (RUN hostedCountsOf, spotsLeftOf, fullOf): in and accepted going; applied applied; declined and out neither; none → 0 and 0; a status outside the five thrown, naming the event and the status — never read as out. Over spots (none, 1, 4) × going (0, 1, 3, 4, 6): spots left never below 0, and none with no spots; full only with spots and going at or above them. hostedStateOf and hostedPublicOf, over a made-up grid of events, guests and instants, answer what main’s answered, each typed — the four states reached', () => {
  assert.deepEqual([...GUEST_STATUSES], ['in', 'applied', 'accepted', 'declined', 'out'], 'the five stand');
  const rows = (...statuses: string[]): { status: string }[] => statuses.map((status) => ({ status }));
  // EACH STATUS ALONE: in and accepted are going; applied is applied; declined and out are neither.
  assert.deepEqual(GUEST_STATUSES.map((status) => hostedCountsOf('ev-made-up', rows(status))), [{ going: 1, applied: 0 }, { going: 0, applied: 1 }, { going: 1, applied: 0 }, { going: 0, applied: 0 }, { going: 0, applied: 0 }]);
  // None → 0 and 0; the answer is the two, in order, and no other key.
  assert.deepEqual(hostedCountsOf('ev-made-up', []), { going: 0, applied: 0 });
  assert.deepEqual(Object.keys(hostedCountsOf('ev-made-up', rows('in', 'applied'))), ['going', 'applied']);
  // Together, typed.
  assert.deepEqual(hostedCountsOf('ev-made-up', rows('in', 'in', 'accepted', 'accepted', 'applied', 'declined', 'out')), { going: 4, applied: 1 });
  assert.deepEqual(hostedCountsOf('ev-made-up', rows('accepted', 'applied', 'applied', 'applied', 'out')), { going: 1, applied: 3 });
  assert.deepEqual(hostedCountsOf('ev-made-up', rows('declined', 'out', 'declined', 'out')), { going: 0, applied: 0 });
  // The status alone is read: a row that holds more counts as its status does.
  const wide = [{ status: 'in', id: 'guest-row-made-up', user_id: 'guest-user-made-up', note: GUEST_NOTE, decided_at: new Date(DECIDED) }];
  assert.deepEqual(hostedCountsOf('ev-made-up', wide), { going: 1, applied: 0 });
  // The same counts as goingOf and appliedOf over a guest's row as the rules read it — their answers are what they were.
  const guestRows = (statuses: readonly HostedGuest['status'][]): HostedGuest[] => statuses.map((status, i) => ({ userId: `guest-user-made-up-${i + 1}`, status, note: status === 'applied' ? GUEST_NOTE : null }));
  for (const statuses of [[], ['in'], ['accepted', 'declined'], ['applied', 'applied', 'out'], [...GUEST_STATUSES, ...GUEST_STATUSES]] as readonly HostedGuest['status'][][]) {
    assert.deepEqual(hostedCountsOf('ev-made-up', rows(...statuses)), { going: goingOf(guestRows(statuses)), applied: appliedOf(guestRows(statuses)) }, statuses.join(', '));
  }
  // A STATUS OUTSIDE THE FIVE is the database's error: thrown, naming the event and the status — never read as out, wherever it stands.
  for (const bad of ['maybe', '', 'IN', 'in ', 'Accepted', 'outside']) {
    assert.throws(() => hostedCountsOf('ev-made-up-7', rows('in', bad, 'out')), (thrown: unknown) => thrown instanceof Error && thrown.message === `hostedEvents: event ev-made-up-7 holds a guest row with status ${JSON.stringify(bad)} — not one of in, applied, accepted, declined, out`, JSON.stringify(bad));
    assert.throws(() => hostedCountsOf('ev-made-up-8', rows(bad)), (thrown: unknown) => thrown instanceof Error && thrown.message.startsWith('hostedEvents: event ev-made-up-8 holds a guest row with status '));
  }

  // SPOTS LEFT AND FULL, over spots (none, 1, 4) × going (0, 1, 3, 4, 6) — each typed.
  const SPOTS: readonly (number | null)[] = [null, 1, 4];
  const GOING_N = [0, 1, 3, 4, 6];
  const LEFT: readonly (readonly (number | null)[])[] = [[null, null, null, null, null], [1, 0, 0, 0, 0], [4, 3, 1, 0, 0]];
  const FULL: readonly (readonly boolean[])[] = [[false, false, false, false, false], [false, true, true, true, true], [false, false, false, true, true]];
  SPOTS.forEach((spots, i) => {
    assert.deepEqual(GOING_N.map((going) => spotsLeftOf(spots, going)), LEFT[i], `spots left, ${spots} spots`);
    assert.deepEqual(GOING_N.map((going) => fullOf(spots, going)), FULL[i], `full, ${spots} spots`);
    for (const going of GOING_N) {
      const left = spotsLeftOf(spots, going);
      assert.equal(left === null, spots === null, `${spots} spots, ${going} going: none left exactly where there are no spots`);
      if (left !== null) assert.ok(left >= 0, `${spots} spots, ${going} going: never below 0`);
      assert.equal(fullOf(spots, going), spots !== null && going >= spots, `${spots} spots, ${going} going: full only with spots and going at or above them`);
      if (spots !== null) assert.equal(fullOf(spots, going), left === 0, `${spots} spots, ${going} going: full exactly where no spot is left`);
    }
  });

  // THE STATE AND THE PUBLIC FACE, over a grid — four events, seven sets of guests, six instants: each answer typed, and each what main's rules answer.
  const AT = new Date('2027-03-05T09:30:00.000Z');
  const BY = new Date('2027-03-05T06:00:00.000Z');
  const ms = (from: Date, plus: number): Date => new Date(from.getTime() + plus);
  const event = (mode: HostMode, spots: number | null, rsvpBy: Date | null, invite: string | null): HostedEvent => ({ mode, instant: AT, spots, rsvpBy, invite });
  const EVENTS_GRID: readonly [string, HostedEvent][] = [['no spots, no time to answer by', event('open', null, null, 'Come along (made up)')], ['a time to answer by', event('rsvp', null, BY, null)], ['two spots', event('apply', 2, null, null)], ['two spots and a time to answer by', event('rsvp', 2, BY, 'Two places (made up)')]];
  const GUESTS_GRID: readonly [string, HostedGuest[]][] = [
    ['no guest', []],
    ['one in', guestRows(['in'])],
    ['one in, one accepted', guestRows(['in', 'accepted'])],
    ['one of each status', guestRows(['in', 'applied', 'accepted', 'declined', 'out'])],
    ['three going, two waiting', guestRows(['in', 'in', 'accepted', 'applied', 'applied'])],
    ['none going, one waiting', guestRows(['declined', 'out', 'applied'])], ['one in, one waiting — two, but one going', guestRows(['in', 'applied'])],
  ];
  const GOING = [0, 1, 2, 2, 3, 0, 1];
  const APPLIED = [0, 0, 0, 1, 2, 1, 1];
  const NOWS = [ms(BY, -1), BY, ms(BY, 1), ms(AT, -1), AT, ms(AT, 1)];
  const OPEN: HostedState[] = ['open', 'open', 'open', 'open', 'past', 'past'];
  const CLOSES: HostedState[] = ['open', 'open', 'closed', 'closed', 'past', 'past'];
  const FULL_STATE: HostedState[] = ['full', 'full', 'full', 'full', 'past', 'past'];
  const FULL_THEN_CLOSED: HostedState[] = ['full', 'full', 'closed', 'closed', 'past', 'past'];
  const TYPED_GRID: readonly (readonly HostedState[][])[] = [
    [OPEN, OPEN, OPEN, OPEN, OPEN, OPEN, OPEN],
    [CLOSES, CLOSES, CLOSES, CLOSES, CLOSES, CLOSES, CLOSES],
    [OPEN, OPEN, FULL_STATE, FULL_STATE, FULL_STATE, OPEN, OPEN],
    [CLOSES, CLOSES, FULL_THEN_CLOSED, FULL_THEN_CLOSED, FULL_THEN_CLOSED, CLOSES, CLOSES],
  ];
  const SPOTS_LEFT: readonly (readonly (number | null)[])[] = [[null, null, null, null, null, null, null], [null, null, null, null, null, null, null], [2, 1, 0, 0, 0, 2, 1], [2, 1, 0, 0, 0, 2, 1]];
  /** Main's rules (ab43cf5c, hostedEvents.ts :432–:437 and :590–:601), typed here as main held them. */
  const stateOnMain = (e: HostedEvent, going: number, now: Date): HostedState => {
    if (now.getTime() >= e.instant.getTime()) return 'past';
    if (e.rsvpBy !== null && now.getTime() > e.rsvpBy.getTime()) return 'closed';
    if (e.spots !== null && going >= e.spots) return 'full';
    return 'open';
  };
  const publicOnMain = (e: HostedEvent, guests: readonly HostedGuest[], now: Date): HostedPublic => {
    const going = guests.filter((g) => g.status === 'in' || g.status === 'accepted').length;
    return { mode: e.mode, state: stateOnMain(e, going, now), spots: e.spots, spotsLeft: e.spots === null ? null : Math.max(0, e.spots - going), rsvpBy: e.rsvpBy === null ? null : e.rsvpBy.toISOString(), going, applied: guests.filter((g) => g.status === 'applied').length, invite: e.invite };
  };
  const seen = new Set<HostedState>();
  EVENTS_GRID.forEach(([what, e], i) => GUESTS_GRID.forEach(([who, guests], j) => {
    const states = NOWS.map((now) => hostedStateOf(e, guests, now));
    assert.deepEqual(states, TYPED_GRID[i][j], `${what}, ${who}: the state, typed`);
    assert.deepEqual(states, NOWS.map((now) => stateOnMain(e, GOING[j], now)), `${what}, ${who}: the state main’s rule answers`);
    NOWS.forEach((now, k) => {
      const shown = hostedPublicOf(e, guests, now);
      assert.deepEqual(shown, publicOnMain(e, guests, now), `${what}, ${who}, instant ${k}: what main’s rule shows`);
      assert.deepEqual(Object.keys(shown), ['mode', 'state', 'spots', 'spotsLeft', 'rsvpBy', 'going', 'applied', 'invite'], 'the eight, in main’s order');
      assert.deepEqual([shown.state, shown.spotsLeft, shown.going, shown.applied], [TYPED_GRID[i][j][k], SPOTS_LEFT[i][j], GOING[j], APPLIED[j]], `${what}, ${who}, instant ${k}: typed`);
    });
    for (const state of states) seen.add(state);
  }));
  assert.deepEqual([...seen].sort(), [...HOSTED_STATES].sort(), 'the grid reaches each of the four');
  assert.equal(EVENTS_GRID.length * GUESTS_GRID.length * NOWS.length, 168);
});

// ── T2 · THE READ ────────────────────────────────────────────────────────────────────────────────────────────────

test('T2 THE READ (RUN taskLedgerAnswerOf over the tests’ stand-in database, liveStopFixture.ts standIn, made-up events with made-up guests of each status): the one events read, by user_id and the records’ window as today, selects the eight columns and its guests’ status alone — no guest’s id, user_id, note or decided_at; each hosted row’s host carries the event’s id, going and applied as counted; an event with no guest → 0 and 0; a row with no event → null; a guest row with an unknown status → thrown by name; the answer round-trips JSON', async () => {
  const { span, answer, calls, asked } = await answerAt(READ_AT);
  // THE ONE EVENTS READ: asked once, and the table asked nothing else.
  assert.deepEqual(calls.filter((c) => c.table === 'operations_hosted_events').map((c) => c.method), ['findMany'], 'one events read');
  assert.equal(asked.length, 1);
  // By the caller's user_id and the records' window — the very window the records' read asks by, as today.
  const window = recordsWindowOf(span.from, span.to);
  const recordsRead = calls.filter((c) => c.table === 'operations_stop_records' && c.method === 'findMany');
  assert.equal(recordsRead.length, 1);
  assert.deepEqual((recordsRead[0].where as { occurrence_at: unknown }).occurrence_at, window, 'the records’ window');
  const args = asked[0] as { where: unknown; select: Record<string, unknown> };
  assert.deepEqual(Object.keys(args), ['where', 'select'], 'a where and a select, and nothing else asked');
  assert.deepEqual(args.where, { user_id: OWNER, occurrence_at: window }, 'by the caller’s user_id and the records’ window');
  // The eight columns, then its guests' status ALONE.
  assert.deepEqual(Object.keys(args.select), [...EIGHT, 'guests'], 'the eight columns, then its guests');
  for (const column of EIGHT) assert.equal(args.select[column], true, column);
  assert.deepEqual(args.select.guests, { select: { status: true } }, 'its guests’ status alone');
  const guestSelect = (args.select.guests as { select: Record<string, unknown> }).select;
  assert.deepEqual(Object.keys(guestSelect), ['status']);
  for (const column of ['id', 'event_id', 'user_id', 'note', 'decided_at', 'created_at', 'updated_at', 'user']) assert.ok(!(column in guestSelect), `no guest’s ${column}`);
  // No second query: the answer asks the tables main's asks, and no table of the guests'.
  assert.deepEqual([...new Set(calls.map((c) => c.table))].sort(), ['chart_of_accounts', 'chart_of_sub_accounts', 'entities', 'operations_hosted_events', 'operations_routines', 'operations_stop_records', 'planned_item_links', 'planned_item_vendors']);

  // EACH HOSTED ROW'S HOST carries the event's id, going and applied as counted — every row of the sheet, in its order, typed.
  assert.deepEqual(answer.sheet.map((row) => [row.description, row.host === null ? null : [row.host.id, row.host.going, row.host.applied]]), [
    ['Flight', ['ev-flight', 1, 1]], ['Tide Pools', ['ev-tidepools', 2, 0]], ['Harbor Hostel', ['ev-stay', 2, 0]], ['Reef Pass', ['ev-pass', 0, 0]],
    ['Sea Kayak', ['ev-kayak', 4, 1]], ['Rope Swing', ['ev-swing', 3, 0]], ['Noodle Lunch', ['ev-noodles', 2, 1]], ['Sunset Sail', ['ev-sail', 3, 1]],
    ['Lantern Walk', ['ev-lantern', 2, 2]], ['Garden Stretch', ['ev-stretch', 1, 1]], ['Shop Talk', ['ev-shop', 1, 0]], ['Cliff Picnic', ['ev-picnic', 1, 3]],
    ['Pub Quiz', ['ev-quiz', 0, 0]], ['Night Market', null], ['Night Swim', ['ev-nightswim', 3, 0]],
  ]);
  // …each the event's own: its id, and its guests counted by their status.
  for (const event of EVENTS) {
    const onSheet = answer.sheet.filter((row) => row.host !== null && row.host.id === event.id);
    assert.equal(onSheet.length, 1, `${event.id} rides one row`);
    const statuses = event.guests.map((guest) => guest.status);
    assert.deepEqual([onSheet[0].host?.going, onSheet[0].host?.applied], [statuses.filter((s) => s === 'in' || s === 'accepted').length, statuses.filter((s) => s === 'applied').length], `${event.id}: counted`);
    assert.equal(onSheet[0].address.id, event.step_id, `${event.id}: at its own address`);
  }
  // A host whole — its keys in order — the id first, the counts after the spots.
  const kayak = (answer.sheet.find((row) => row.description === 'Sea Kayak') ?? assert.fail('the kayak is on the sheet')).host;
  if (kayak === null) return assert.fail('the kayak holds its event');
  assert.deepEqual(kayak, { id: 'ev-kayak', mode: 'rsvp', spots: 4, going: 4, applied: 1, rsvpBy: KAYAK_BY, rsvpByAt: { date: '2027-03-05', time: '06:00' }, invite: KAYAK_INVITE, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link; `…, invite: KAYAK_INVITE }` until then
  assert.deepEqual(Object.keys(kayak), ['id', 'mode', 'spots', 'going', 'applied', 'rsvpBy', 'rsvpByAt', 'invite', 'whatsapp']); // STOPPAGE-01 (2026-12-21): and 'whatsapp', last — the eight until then
  // An event with no guest → 0 and 0; a row with no event → null.
  for (const kind of ['Reef Pass', 'Pub Quiz']) assert.deepEqual([answer.sheet.find((row) => row.description === kind)?.host?.going, answer.sheet.find((row) => row.description === kind)?.host?.applied], [0, 0], `${kind}: no guest`);
  assert.equal((answer.sheet.find((row) => row.description === 'Night Market') ?? assert.fail('the market is on the sheet')).host, null);
  // The answer's rows carry the same event as the sheet's, wherever one does.
  const onSheetById = new Map(answer.sheet.flatMap((row) => (row.host === null ? [] : [[row.host.id, row.host] as const])));
  const rowHosts = answer.rows.flatMap((row) => (row.host === null ? [] : [row.host]));
  assert.ok(rowHosts.length > 0, 'the rows hold events too');
  for (const host of rowHosts) assert.deepEqual(host, onSheetById.get(host.id), `${host.id}: the row’s event is the sheet’s`);
  // The same events with no guest: every count 0.
  const bare = (await answerAt(READ_AT, BARE)).answer;
  assert.deepEqual(bare.sheet.flatMap((row) => (row.host === null ? [] : [[row.host.going, row.host.applied]])), EVENTS.map(() => [0, 0]));

  // A GUEST ROW WITH AN UNKNOWN STATUS → thrown by name, naming the event and the status — the whole answer refused, never read as out.
  for (const bad of ['maybe', '', 'Declined']) {
    const broken = EVENTS.map((event) => (event.id === 'ev-quiz' ? { ...event, guests: [...guestsOf('ev-quiz', ['in']), ...guestsOf('ev-quiz', [bad])] } : event));
    await assert.rejects(answerAt(READ_AT, broken), (thrown: unknown) => thrown instanceof Error && thrown.message === `hostedEvents: event ev-quiz holds a guest row with status ${JSON.stringify(bad)} — not one of in, applied, accepted, declined, out`, JSON.stringify(bad));
  }

  // THE ANSWER ROUND-TRIPS JSON — and holds nothing of a guest's own: no guest's id, user, note or time decided, and no key of a guest's row.
  const text = JSON.stringify(answer);
  assert.deepEqual(JSON.parse(text), answer, 'it comes back from JSON as it went');
  for (const value of GUEST_VALUES) assert.ok(!text.includes(value), `no guest’s ${value}`);
  const keys = new Set(keysIn(JSON.parse(text)));
  for (const key of ['guests', 'guest', 'event_id', 'user_id', 'decided_at', 'decidedAt', 'created_at', 'updated_at']) assert.ok(!keys.has(key), `no key ${key}`);
});

// ── T3 · WHAT THE TRIP PAGE IS HANDED ────────────────────────────────────────────────────────────────────────────

test('T3 WHAT THE TRIP PAGE IS HANDED (RUN liveStopsOf, read as host04.test.ts readAt reads it): a handed event’s keys exactly the ten, in order; its id the event’s; going and applied as counted; spots 4 with 4 going → 0 left and full; over its spots → 0 left, never below, and full; one short of them → one left, not full; no spots → none left, not full; closed and full each its own; a past event, a recorded row, a skipped row, and a Homebase, a Business and a no-place row hand nothing, as HOST-04 holds; the same events with no guest — every count 0, every spot left, none full; the answer as JSON holds each handed event’s id and counts, and no address, no instant of an event, and no guest’s id, user, note or decided-at (BLOG-04, 2026-12-21: the eleven, `past` the last; a past event and a recorded row that went hand theirs now — the tide pools’, the flight in’s and the lunch’s — and a skipped row still none)', async () => {
  const { sheet, live } = await readAt(READ_AT);
  const stop = stopOf(live);
  // Every row the stop hands, by its TYPE, in the stop's order — its days' rows, then its cost rows — and the event each hands, typed.
  assert.deepEqual(hostsOf(stop), [
    ['Tide Pools', TIDE_HOST], ['Sea Kayak', KAYAK_HOST], ['Rope Swing', SWING_HOST], ['Noodle Lunch', NOODLES_HOST], ['Sunset Sail', null], ['Lantern Walk', LANTERN_HOST], ['Cliff Picnic', PICNIC_HOST], ['Pub Quiz', QUIZ_HOST], ['Night Market', null], // BLOG-04 (2026-12-21): the tide pools' event, past, and the lunch's, gone, handed — each null until then
    ['Flight', FLIGHT_HOST], ['Harbor Hostel', STAY_HOST], ['Reef Pass', PASS_HOST], // BLOG-04 (2026-12-21): the flight in's, past, handed — null until then
  ]);
  // Its id the event's; going and applied the sheet's own — as counted.
  for (const host of HANDED) {
    const onSheet = sheet.find((row) => row.host !== null && row.host.id === host.id) ?? assert.fail(`${host.id} is on the sheet`);
    assert.deepEqual([host.id, host.going, host.applied], [onSheet.host?.id, onSheet.host?.going, onSheet.host?.applied], `${host.id}: as the sheet counts it`);
  }
  // Spots 4 with 4 going → 0 left and full; two spots with three going → 0 left (never below) and full; two with one going → one left, not full; no spots → none left, not full.
  assert.deepEqual([rowOf(stop, 'Sea Kayak').host?.spotsLeft, rowOf(stop, 'Sea Kayak').host?.full], [0, true]);
  assert.deepEqual([rowOf(stop, 'Rope Swing').host?.going, rowOf(stop, 'Rope Swing').host?.spotsLeft, rowOf(stop, 'Rope Swing').host?.full], [3, 0, true]);
  assert.deepEqual([rowOf(stop, 'Lantern Walk').host?.going, rowOf(stop, 'Lantern Walk').host?.spotsLeft, rowOf(stop, 'Lantern Walk').host?.full], [2, null, false]);
  assert.deepEqual([rowOf(stop, 'Cliff Picnic').host?.going, rowOf(stop, 'Cliff Picnic').host?.spotsLeft, rowOf(stop, 'Cliff Picnic').host?.full], [1, 1, false]);
  // Closed and full are each its own: after the kayak's time to answer by it is closed — and full still.
  assert.deepEqual(rowOf(stopOf((await readAt(KAYAK_CLOSED)).live), 'Sea Kayak').host, { ...KAYAK_HOST, closed: true });

  // NOTHING HANDED, AS HOST-04 HOLDS — each of these holds its event and its guests on the sheet still. BLOG-04 (2026-12-21): the skipped row's alone hands none now — the past events and the row that went hand theirs, each saying `past`
  for (const [kind, handed] of [['Tide Pools', TIDE_HOST], ['Flight', FLIGHT_HOST], ['Noodle Lunch', NOODLES_HOST], ['Sunset Sail', null]] as const) { // BLOG-04 (2026-12-21): each with what it hands — the four kinds alone, each handing none, until then
    const onSheet = sheet.find((row) => row.description === kind) ?? assert.fail(`${kind} is on the sheet`);
    assert.ok(onSheet.host !== null && onSheet.host.going > 0, `${kind} holds its event, and those going, on the sheet`);
    assert.deepEqual(rowOf(stop, kind).host, handed, `${kind}: ${handed === null ? 'hands none' : 'hands its event'}`); // BLOG-04 (2026-12-21): assert.equal(rowOf(stop, kind).host, null, `${kind} hands none`) until then
  }
  assert.ok(new Date('2027-03-04T07:00:00.000Z') < new Date(READ_AT) && new Date('2027-03-03T09:00:00.000Z') < new Date(READ_AT), 'the tide pools and the flight are past');
  assert.deepEqual([rowOf(stop, 'Noodle Lunch').went, rowOf(stop, 'Sunset Sail').went], [WENT_WORD, SKIPPED_WORD], 'one went, one was skipped — each ahead of the read');
  assert.equal(rowOf(stop, 'Night Market').host, null, 'a row with no event');
  // A Homebase row, a row of the shop's book and a row with no place: on the sheet with their counts, on no page — nothing of them leaves the reader.
  const json = JSON.stringify(live);
  for (const [kind, id] of [['Garden Stretch', 'ev-stretch'], ['Shop Talk', 'ev-shop'], ['Night Swim', 'ev-nightswim']] as const) {
    const onSheet = sheet.find((row) => row.description === kind) ?? assert.fail(`${kind} is on the sheet`);
    assert.equal(onSheet.host?.id, id, `${kind} holds its event on the sheet`);
    assert.equal(livePasses(onSheet), false, `${kind} fails the privacy list`);
    assert.equal(rowsOf(stop).filter((row) => row.kind === kind).length, 0, `${kind} is no row of the stop`);
    const invite = onSheet.host?.invite;
    if (invite === undefined || invite === null) return assert.fail(`${kind}: its event holds an invite`);
    assert.ok(!json.includes(kind) && !json.includes(id) && !json.includes(invite), `${kind}: neither its name, its event’s id nor its invite is in the answer`);
  }

  // THE SAME EVENTS WITH NO GUEST: the same rows hand the same ten (BLOG-04, 2026-12-21: seven until then) — every count 0, every spot left, none full.
  const bareLive = (await readAt(READ_AT, BARE)).live;
  assert.deepEqual(hostsOf(stopOf(bareLive)), hostsOf(stop).map(([kind, host]) => [kind, host === null ? null : NO_GUEST(host)]));
  assert.deepEqual(rowOf(stopOf(bareLive), 'Sea Kayak').host, { ...KAYAK_HOST, going: 0, applied: 0, spotsLeft: 4, full: false });

  // A HANDED EVENT'S KEYS: exactly the eleven, in order (BLOG-04, 2026-12-21: the ten until then) — found by walking each whole answer as JSON, wherever a row sits.
  for (const [answer, handed] of [[live, HANDED], [bareLive, HANDED.map(NO_GUEST)]] as const) {
    const text = JSON.stringify(answer);
    const wire: unknown = JSON.parse(text);
    assert.deepEqual(wire, answer, 'the answer is wire-shaped');
    const hosts = handedIn(wire).flatMap((row) => (row.host === null ? [] : [row.host as Record<string, unknown>]));
    assert.equal(hosts.length, 10, 'ten events handed, each once'); // BLOG-04 (2026-12-21): ten — the tide pools', the lunch's and the flight in's among them; 7, 'seven events handed, each once', until then
    for (const host of hosts) {
      assert.deepEqual(Object.keys(host), [...ELEVEN, 'whatsapp'], `${String(host.id)}: exactly the twelve, in order`); // STOPPAGE-01 (2026-12-21): and `whatsapp` — ELEVEN, `…: exactly the eleven, in order`, until then // BLOG-04 (2026-12-21): and `past` — TEN, `…: exactly the ten, in order`, until then
      if (host.rsvpBy !== null) assert.deepEqual(Object.keys(host.rsvpBy as object), ['date', 'time']);
    }
    // THE ANSWER AS JSON: each handed event whole — its id and its counts; no address; no instant of an event; nothing of a guest's own.
    for (const host of handed) assert.ok(text.includes(JSON.stringify(host)), `${host.id}: its eleven, as typed`); // BLOG-04 (2026-12-21): `…: its ten, as typed` until then
    const handedIds = handed.map((host) => host.id);
    for (const event of EVENTS) {
      assert.equal(text.includes(`"${event.id}"`), handedIds.includes(event.id), `${event.id}: in the answer exactly where its event is handed`);
      assert.ok(!text.includes(event.step_id), `no address: ${event.step_id}`);
      assert.ok(!text.includes(event.occurrence_at.toISOString()), `no instant: ${event.id}’s own`);
      if (event.rsvp_by !== null) assert.ok(!text.includes(event.rsvp_by.toISOString()), `no instant: ${event.id}’s time to answer by`);
      for (const guest of event.guests) assert.ok(!text.includes(guest.id) && !text.includes(guest.user_id), `nothing of ${guest.id}`);
    }
    for (const value of GUEST_VALUES) assert.ok(!text.includes(value), `no guest’s ${value}`);
    assert.deepEqual(text.match(/\d{4}-\d{2}-\d{2}T[0-9:.]+Z/g), [answer.readAt], 'the one instant the answer holds is the read’s own');
    const keys = new Set(keysIn(wire));
    for (const key of ['address', 'instant', 'occurrence_at', 'rsvpByAt', 'rsvp_by', 'step_id', 'routine_id', ...GUEST_KEYS]) assert.ok(!keys.has(key), `no key ${key}`);
    assert.doesNotMatch(text, /guest|routine_line/i, 'nothing of a guest');
    assert.deepEqual([...new Set([...text.matchAll(/"id":"([^"]*)"/g)].map((m) => m[1]))].sort(), [stopOf(answer).id, ...handedIds].sort(), 'the ids it holds: the stop’s, and each handed event’s own');
  }
});

// ── T4 · NOTHING NEW IS DRAWN ────────────────────────────────────────────────────────────────────────────────────

test('T4 NOTHING NEW IS DRAWN (RUN the view as the live tests run it, blogLive01.test.ts markupOf): a stop’s page over made-up events with made-up guests is byte for byte the page over the same events with none (BLOG-01, 2026-12-20: “— and main’s for the same rows, by a hash taken from main” until then, a page this step never drew); neither holds an event’s id (HOST-05c, 2026-12-20: but each entry’s Going line, which draws how many are in — the page with guests is no longer the page with none — and, after it, the entry’s button row: every other byte the same). The front door’s cards (liveStopCardsOf) over the two answers are the same — main’s, by a hash taken from main — and hold no id of an event (BLOG-04, 2026-12-21: the events handed past too — a past card’s Going line its count alone, and no button row on it)', async () => {
  for (const at of [READ_AT, KAYAK_CLOSED]) {
    const withGuests = (await readAt(at)).live;
    const withNone = (await readAt(at, BARE)).live;
    assert.notDeepEqual(withGuests, withNone, 'the two answers differ — by the counts the read hands');
    // THE PAGE: byte for byte, with guests or with none — and it draws the events, so the two are pages that hold them.
    const page = markupOf(withGuests);
    const bare = markupOf(withNone);
    const GOING_AT: Readonly<Record<string, readonly [string[], string[]]>> = { [READ_AT]: [['2', '2', 'No one yet', 'Full · 4 of 4', 'Full · 3 of 2', '2', '2', '1 of 2 · 1 left', 'No one yet'], ['0', 'No one yet', 'No one yet', 'No one yet · 4 left', 'No one yet · 2 left', 'No one yet', 'No one yet', 'No one yet · 2 left', 'No one yet']], [KAYAK_CLOSED]: [['2', '2', 'No one yet', 'Full · 4 of 4', 'Full · 3 of 2', '2', '2', '1 of 2 · 1 left', 'No one yet'], ['0', '0', 'No one yet', 'No one yet · 4 left', 'No one yet · 2 left', 'No one yet', 'No one yet', 'No one yet · 2 left', 'No one yet']] }; /* BLOG-04 (2026-12-21): a past card's Going line its count alone — the tide pools' first, and at KAYAK_CLOSED the stay's after it — and the lunch's, gone, before the lantern's; the seven and the six of the events ahead until then */ const GOING = /(<div data-live-join-line="going"><p class="ts-live-words__label">Spots \/ Going<\/p><p class="ts-live-words__text">)([^<]*)(<\/p><\/div>)/g; /* CARDS-01 (2026-12-21): labelled Spots / Going — Going until then */ assert.notEqual(page, bare, `${at}: the page with guests draws how many are in`); assert.equal(page.replace(GOING, '$1$3'), bare.replace(GOING, '$1$3'), `${at}: but each entry’s Going line, the page with guests is the page with none, byte for byte`); assert.deepEqual([[...page.matchAll(GOING)].map((m) => m[2]), [...bare.matchAll(GOING)].map((m) => m[2])], GOING_AT[at], `${at}: the Going lines, with guests and with none`); // HOST-05c (2026-12-20): the Going line draws how many are in, and the spots left or Full — the page with guests and the page with none differ there alone; `assert.equal(page, bare, …)` until then
    const entries = ENTRIES[at]; // BLOG-01 (2026-12-20): `const [mainPage, entries] = MAIN_PAGES[at];` until then
    const HOST_05C = /<div data-live-join-line="going"><p class="ts-live-words__label">Spots \/ Going<\/p><p class="ts-live-words__text">[^<]*<\/p><\/div>|<div class="ts-live-events__buttons"><button type="button" class="ts-live-summary__button ts-live-summary__button--primary" disabled=""><img class="ts-live-events__crest" src="\/brand\/temple-stuart-crest-gold.png" alt=""\/>[^<]*<\/button><\/div>/g; /* CARDS-01 (2026-12-21): the going line labelled Spots / Going, and the button's row the card's own, the crest before its words — Going, and ts-live-summary__buttons with no crest, until then */ assert.equal([...page.matchAll(HOST_05C)].length, 2 * entries - PAST_AT[at], `${at}: a Going line an entry, and a button row an entry still ahead`); /* BLOG-04 (2026-12-21): no button row on a past card — 2 * entries, `${at}: a Going line and a button row an entry`, until then */ // BLOG-01 (2026-12-20): less each entry’s Going line and its button row, main’s page for the same rows by its hash — a page LiveStopView.tsx draws, a file HOST-05a never changed, so removed, not re-pointed (PINS-01); HOST-05c (2026-12-20): `sha256(page)` until then
    assert.equal(count(page, 'data-live-join='), entries, `${at}: the section draws an entry for each event handed`);
    for (const [name, html] of [['with guests', page], ['with none', bare]] as const) for (const event of EVENTS) assert.ok(!html.includes(event.id), `${name}: the page holds no ${event.id}`);
    // THE FRONT DOOR'S CARDS: the same over the two answers, and no id of an event.
    const cards = liveStopCardsOf(withGuests.stops, {});
    assert.deepEqual(cards, liveStopCardsOf(withNone.stops, {}), `${at}: the cards are the same`);
    const cardText = JSON.stringify(cards);
    for (const event of EVENTS) assert.ok(!cardText.includes(event.id), `the cards hold no ${event.id}`);
    assert.equal(sha256(cardText), MAIN_CARDS, `${at}: main’s cards for the same rows`);
  }
});

// ── T5 · BY CONTENT ──────────────────────────────────────────────────────────────────────────────────────────────

/** Every file of code under src — no test. */
const SOURCES = everyFileUnder('src').filter((file) => /\.tsx?$/.test(file) && !file.includes('/__tests__/') && !/\.test\.tsx?$/.test(file));
/** Each file's code by its lines, read once. */
const codeLines = new Map<string, string[]>();
const codeLinesOf = (file: string): string[] => {
  const read = codeLines.get(file) ?? code(file).split('\n');
  codeLines.set(file, read);
  return read;
};
/** Each match of a pattern in the code of every file under src, by file and line. */
const census = (pattern: RegExp): string[] => SOURCES.flatMap((file) => codeLinesOf(file).flatMap((line, i) => [...line.matchAll(pattern)].map((m) => `${file}:${i + 1} ${m[0]}`)));
/** Spots set against a count: a subtraction or a comparison with spots on either side. */
const SPOTS_AGAINST = /[\w.]*\bspots\b\s*(?:<=?|>=?|\s-\s)\s*[\w.(]+|[\w.)\]]+\s*(?:<=?|>=?|\s-\s)\s*[\w.]*\bspots\b/g;
const MAIN_FACTS_LINES = '7164f6e4767ac7e8bd861fe8ed490be475693a40be9819e77b2ae2b4693d441e';
const MAIN_PASSES_LINES = '5ada4872cb1228c11d10d7db52adacb55a2194fb9b723849d8be183ec41130a6';

test('T5 BY CONTENT: the read’s select — the eight and its guests’ status, by the same where, no query added; hostedCountsOf called once, in ledgerAnswer.ts; spots left and full worked out nowhere in src but spotsLeftOf and fullOf — asked by hostedStateOf, hostedPublicOf and the hand-over alike; liveStops.ts reads no clock and imports no prisma, next or react; LIVE_STOP_FACTS and livePasses as main has them; the loader’s key', () => { // EVENTGUESTS-01 (2026-12-24): spots left and full are asked by the read of who is there too (eventPeopleRead.ts), over the count it reads
  // THE READ'S SELECT, in its one read — by the same where; the guests' status alone; no table of the guests' named; no query added.
  const answer = code(ANSWER);
  const flat = answer.replace(/\s+/g, ' ');
  assert.equal(count(flat, 'db.operations_hosted_events.findMany({ where: { user_id: userId, occurrence_at: recordsWindowOf(from, to) }, select: { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, guests: { select: { status: true } } }, })'), 1);
  assert.equal(count(answer, 'operations_hosted_events'), 2, 'its table: in the client’s type and in its one read');
  assert.equal(count(answer, 'guests'), 2, 'its guests: selected, then counted');
  // Where src reads an event's guests: the hosting route's two and the plan's count (hostKeep.ts), as main has them — and the sheet's one events read, their status alone. No code asks the guests' table on its own. HOST-05b (2026-12-19): but the guests' route — its GET asks it for the caller's own row, by the one-per-guest key; its POST reads an event's guests under the lock and upserts the caller's own row by the same key; none of its three until then.
  assert.deepEqual(census(/\.operations_event_guests\b|\bguests\s*:\s*(?:\{|true)/g), ['src/app/api/operations/hosted-events/guests/route.ts:91 .operations_event_guests', 'src/app/api/operations/hosted-events/guests/route.ts:150 guests: true', 'src/app/api/operations/hosted-events/guests/route.ts:158 .operations_event_guests', 'src/app/api/operations/hosted-events/route.ts:149 guests: true', 'src/app/api/operations/hosted-events/route.ts:220 guests: true', 'src/lib/operations/eventPeopleRead.ts:39 guests: {', 'src/lib/operations/eventPeopleRead.ts:96 .operations_event_guests', 'src/lib/operations/hostKeep.ts:70 guests: true', 'src/lib/operations/ledgerAnswer.ts:110 guests: {']); // EVENTGUESTS-01 (2026-12-24): eventPeopleRead.ts reads an event's guests (:39) and one guest's row (:96) — the seven until then // HOST-05b (2026-12-19): the guests’ route’s three first, in src’s order — the four alone until then
  assert.deepEqual([count(flat, '.findMany('), count(flat, '.findFirst('), count(flat, '.aggregate(')], [9, 1, 1], 'main’s nine, one and one — no query added');
  // HOSTEDCOUNTSOF: typed once, in the hosting rules; called once, in the sheet's answer, over each event's own guests.
  assert.deepEqual(census(/\bhostedCountsOf\(/g), ['src/lib/operations/hostedEvents.ts:88 hostedCountsOf(', 'src/lib/operations/ledgerAnswer.ts:154 hostedCountsOf(']);
  assert.equal(count(code(HOSTED), 'export function hostedCountsOf(eventId: string, rows: readonly { readonly status: string }[]): HostedCounts {'), 1, 'typed in the hosting rules');
  assert.equal(linesOf(ANSWER)[153].split(' // ')[0], '    hosts: hostRows.map((row) => ({ ...hostedEventRowOf(row), ...hostedCountsOf(row.id, row.guests) })),', 'called in the sheet’s answer, on :154');
  assert.equal(count(code(HOSTED), "const proven = rows.map((row): Pick<HostedGuest, 'status'> => { if (!isStatus(row.status)) throw new Error("), 1, 'each status proven by isStatus, else thrown');
  assert.equal(count(code(HOSTED), 'return { going: goingOf(proven), applied: appliedOf(proven) };'), 1, 'then counted by goingOf and appliedOf');
  // SPOTS LEFT AND FULL: worked out nowhere in src but spotsLeftOf and fullOf, on :88 — every place spots are set against a count, in the code of every file under src.
  assert.deepEqual(census(SPOTS_AGAINST), [
    'src/lib/operations/hostedEvents.ts:88 spots - going',
    'src/lib/operations/hostedEvents.ts:88 going >= spots',
    'src/lib/operations/hostedEvents.ts:274 next.spots < going',
    'src/lib/operations/hostedEvents.ts:563 ]) >= event.spots',
  ]);
  assert.deepEqual(census(/Math\.max\(\s*0\s*,[^)]*\bspots/g), ['src/lib/operations/hostedEvents.ts:88 Math.max(0, spots']);
  const hosted = linesOf(HOSTED);
  assert.equal(count(code(HOSTED), 'export const spotsLeftOf = (spots: number | null, going: number): number | null => (spots === null ? null : Math.max(0, spots - going)); export const fullOf = (spots: number | null, going: number): boolean => spots !== null && going >= spots;'), 1, 'the two rules, on :88');
  // The two others are rules of their own, as main has them: a host may not set fewer spots than those going (hostChangeOf), and may not accept past the spots, counting those accepted (hostDecisionOf).
  assert.equal(hosted[273], "    if (next.spots < going) return { ok: false, field: 'spots', words: spotsBelowGoingWords(going) };");
  assert.equal(hosted[562], "    if (event.spots !== null && countOf(guests, ['accepted']) >= event.spots) return { ok: false, words: SPOTS_TAKEN_WORDS };");
  // Each rule asked by the three alike: hostedStateOf (:435), hostedPublicOf (:596) and the hand-over (liveStops.ts :375 — BLOG-01, 2026-12-20: fifteen lines down, the places he has been above it; :360 until then).
  assert.deepEqual(census(/\bspotsLeftOf\b/g), ['src/lib/liveStops.ts:33 spotsLeftOf', 'src/lib/liveStops.ts:375 spotsLeftOf', 'src/lib/operations/eventPeopleRead.ts:31 spotsLeftOf', 'src/lib/operations/eventPeopleRead.ts:79 spotsLeftOf', 'src/lib/operations/hostedEvents.ts:88 spotsLeftOf', 'src/lib/operations/hostedEvents.ts:596 spotsLeftOf']); // EVENTGUESTS-01 (2026-12-24): and the read of who is there, over the count it reads — the reader and the hosting rules until then // BLOG-01 (2026-12-20): liveStops.ts:375 — liveStops.ts:360 until then
  assert.deepEqual(census(/\bfullOf\b/g), ['src/lib/liveStops.ts:33 fullOf', 'src/lib/liveStops.ts:375 fullOf', 'src/lib/operations/eventPeopleRead.ts:31 fullOf', 'src/lib/operations/eventPeopleRead.ts:79 fullOf', 'src/lib/operations/hostedEvents.ts:88 fullOf', 'src/lib/operations/hostedEvents.ts:435 fullOf']); // EVENTGUESTS-01 (2026-12-24): and the read of who is there, over the count it reads — the reader and the hosting rules until then // BLOG-01 (2026-12-20): liveStops.ts:375 — liveStops.ts:360 until then
  assert.equal(hosted[434].split(' // ')[0], "  if (fullOf(event.spots, goingOf(guests))) return 'full';");
  assert.equal(hosted[595].split(' // ')[0], '    spotsLeft: spotsLeftOf(event.spots, going),');
  const reader = code(READER);
  assert.equal(count(reader, 'spotsLeft: spotsLeftOf(row.host.spots, row.host.going), full: fullOf(row.host.spots, row.host.going),'), 1, 'the hand-over asks each rule');
  assert.equal(count(reader, 'return { id: row.host.id, mode: row.host.mode, spots: row.host.spots, going: row.host.going, applied: row.host.applied,'), 1, 'and hands the id and the counts by name, as the row holds them');
  assert.deepEqual(census(/\bspotsLeft\b\s*:[^,;]*/g).filter((found) => !found.includes(': number | null')), ['src/lib/liveStops.ts:375 spotsLeft: spotsLeftOf(row.host.spots', 'src/lib/operations/eventPeopleRead.ts:79 spotsLeft: spotsLeftOf(spots', 'src/lib/operations/hostedEvents.ts:596 spotsLeft: spotsLeftOf(event.spots'], 'every spots left in src is spotsLeftOf’s'); // EVENTGUESTS-01 (2026-12-24): and the read of who is there — two until then // BLOG-01 (2026-12-20): liveStops.ts:375 — liveStops.ts:360 until then
  // LIVESTOPS.TS reads no clock, makes no Date, and imports no prisma, nothing of next and no react — its imports main's.
  assert.doesNotMatch(reader, /Date\.now|new Date|performance\.now|process\.hrtime|process\.env|\bfetch\s*\(/, 'no clock, no Date, no env, no fetch');
  const specs = specsOf(reader, READER);
  assert.deepEqual(specs, ['./wasHere', './wasHereWords', './experienceWords', './tripFigures', './tripPostPageWords', './liveStopWords', './operations/stopRecord', './operations/hostedEvents', './operations/locationClass', './operations/ledger']);
  for (const spec of specs) assert.doesNotMatch(spec, /prisma|^next\b|^react\b/, spec);
  // …and the hosting rules stay pure: stopRecord.ts alone, and no clock.
  assert.deepEqual(specsOf(code(HOSTED), HOSTED), ['./stopRecord', './ledgerColumns']); // SHEETWORDS-01 (2026-12-21): re-pointed — and ledgerColumns.ts, the leaf that imports nothing (HOST_HEADS); stopRecord.ts alone until then
  assert.doesNotMatch(code(HOSTED), /Date\.now|new Date\(\s*\)/);
  // LIVE_STOP_FACTS AND LIVEPASSES, as main has them — typed, and by their lines' hash: the event is no fact.
  const lines = linesOf(READER);
  assert.deepEqual(lines.slice(57, 61), [
    'export const LIVE_STOP_FACTS = [',
    "  'day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars',",
    "  'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what',",
    '] as const;',
  ]);
  assert.equal(sha256(lines.slice(57, 61).join('\n')), MAIN_FACTS_LINES);
  assert.deepEqual(lines.slice(313, 317), [ // BLOG-01 (2026-12-20): :314–:317, the places he has been above them — lines.slice(298, 302), :299–:302, until then
    'export function livePasses(row: LedgerSheetRow): boolean {',
    '  const account = accountOf(row);',
    '  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null;',
    '}',
  ]);
  assert.equal(sha256(lines.slice(313, 317).join('\n')), MAIN_PASSES_LINES); // BLOG-01 (2026-12-20): :314–:317, the places he has been above them — lines.slice(298, 302), :299–:302, until then
  assert.equal(LIVE_STOP_FACTS.length, 21);
  for (const name of ['id', 'going', 'applied', 'spotsLeft', 'full']) assert.ok(!(LIVE_STOP_FACTS as readonly string[]).includes(name), `${name} is no fact`);
  // THE LOADER'S KEY: 17 — an answer kept under 10 holds no event's id and no count (BLOG-01, 2026-12-20: 12 — and one kept under 11 no place he has been; 11 until then) (BLOG-02, 2026-12-20: 13 — and one kept under 12 the places been alone; 12 until then) (ITIN-01, 2026-12-20: 14 — and one kept under 13 a place all of whose rows were skipped, and a skipped row's budget in a plan; 13 until then) (BLOG-04, 2026-12-21: 15 — and one kept under 14 no past event and no `past`; 14 until then) (STOPPAGE-01, 2026-12-21: 16 — and one kept under 15 no figure's budget, paid or difference, and no event's WhatsApp link; 15 until then) (REELS-01, 2026-12-22: 17 — and one kept under 16 no reel series; 16 until then).
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-17';"), 1); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — 'live-stops-11' until then
  assert.deepEqual(load.match(/live-stops-\d+/g), ['live-stops-17'], 'no code of the loader names another key'); // REELS-01 (2026-12-22): ['live-stops-17'] — ['live-stops-16'] until then // STOPPAGE-01 (2026-12-21): ['live-stops-16'] — ['live-stops-15'] until then // BLOG-04 (2026-12-21): ['live-stops-15'] — ['live-stops-14'] until then // ITIN-01 (2026-12-20): ['live-stops-14'] — ['live-stops-13'] until then // BLOG-02 (2026-12-20): ['live-stops-13'] — ['live-stops-12'] until then // BLOG-01 (2026-12-20): ['live-stops-12'] — ['live-stops-11'] until then
  assert.ok(comments(LOAD).includes("'live-stops-10' until a row's hosted event carried its id and its guests counted (HOST-05a, 2026-12-19); an answer kept under that key holds neither."), 'the key’s dated note, in that line’s own way');
});

// ── T6 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

/** The files this step does not change, each whole — main's bytes, by hash. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  // STATEMENTS-01 (2026-12-20): 'src/lib/toolRegistry.ts', whole — a file HOST-05a never changed; removed
  // BLOG-01 (2026-12-20): src/app/globals.css by its hash — a file HOST-05a never changed, so removed, not re-pointed (PINS-01)
  // BLOG-01 (2026-12-20): src/lib/liveStopWords.ts by its hash — a file HOST-05a never changed, so removed, not re-pointed (PINS-01)
  // BLOG-04 (2026-12-21): src/lib/liveJoinWords.ts by its hash, as HOST-05c left it — a file HOST-05a never changed, so removed, not re-pointed (PINS-01)
  // BLOG-04 (2026-12-21): src/lib/liveDayBars.ts by its hash — a file HOST-05a never changed, so removed, not re-pointed (PINS-01)
  'src/lib/liveStopCards.ts': '88b6bf9ede8be87994130526151586fd683ba6a7223acbb5812ea99efbdc9037',
  'src/lib/liveStopsFrontDoor.ts': '8989c03e40ae6b18cac7529657e649a6e311528e2efbdf3fdd19fc0e279da68d',
  'src/lib/liveStopsRead.ts': 'c54c2c4ec0cc147a1359d015e5f82c6cdad3900f028f4d3c2946ce043e7a744e',
  'src/lib/stopDays.ts': '4f83042c58cfd4a1dbf6f9801623fa1cfee99b96c25b32a7c36d9acc9c41990d',
  'src/lib/stopSummary.ts': '733b2b0695fa40283f15dd0c6874962fc6dcc63802a840186cd8fc7d541d7e64',
  'src/lib/operations/hostKeep.ts': '25a99f69260580db08d6650ab80b92cf96c07ca27c1ef702f9b44ae74a36be67',
};

test('T6 NOTHING ELSE MOVED: the files under “Not changed at all” byte for byte main’s — everything under scripts, prisma, src/app and src/components (HOST-05b, 2026-12-19: but the front door law’s clause, re-said by ruling, and the guests’ route) (AUTH-02, 2026-12-20: and the nextauth route, as AUTH-02 changes it) (HOST-05c, 2026-12-20: and the join button, added, and the view that mounts it — the styles and the join’s words below as HOST-05c leaves them: the bar fixes, and every entry’s Going line), the registry, the middleware, the join’s words (BLOG-01, 2026-12-20: “the styles, the words’ leaf,” before them until then — files this step never changed), the journal’s bars, the cards, the front door, the one read, the two prompts’ files and hostKeep.ts; the five lengths; no migration; no new route but the guests’ route (HOST-05b, 2026-12-19; none until then) (BLOG-04, 2026-12-21: the join’s words and the day bars by their hashes — files this step never changed — removed (PINS-01))', () => {
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file} is main’s, byte for byte`);
  assert.equal(Object.keys(MAIN_WHOLE).length, 6); // WORKLOG-01b (2026-12-22): 6 — src/middleware.ts removed (a comment there re-said, FD-1d’s line, a file HOST-05a never changed — PINS-01); 7 until then. BLOG-04 (2026-12-21): 7 — the join's words and the day bars removed; 9 until then. STATEMENTS-01 (2026-12-20): 9 — the registry's entry removed; 10 until then. BLOG-01 (2026-12-20): 10 — the styles and the words' leaf gone from it; 12 until then
  // PINS-01 (2026-12-20): four folders (scripts, prisma, src/app and src/components), each by its files' count and one hash — a snapshot of main; removed
  // THE FIVE LENGTHS: every addition joined a line that stood.
  assert.deepEqual([HOSTED, LEDGER, ANSWER, READER, LOAD].map((file) => linesOf(file).length), [602, 4117, 203, 827, 40]); // SHEETGROUPS-01 (2026-12-21): the rule file's 4,117 — six lines appended at its end (the groups' lines); 4,111 until then // BLOG-01 (2026-12-20): the reader's 827 — the places he has been; 771 until then
  // NO MIGRATION: the folder as main lists it, its latest dated one HOST-02's; none names this step.
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  // PINS-01 (2026-12-20): the migrations list's hash, its count, its dated count and its newest — a snapshot of main; removed
  assert.deepEqual(migrations.filter((name) => /host_?05/i.test(name)), []);
  // PINS-01 (2026-12-20): every route file under src/app, by its count and one hash — a snapshot of main; removed
});
