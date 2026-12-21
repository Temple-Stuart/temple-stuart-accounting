/**
 * HOST-05c (2026-12-20): THE JOIN BUTTON AND THE GOING LINE ON THE TRIP PAGE. Each entry of a stop page's join section draws, among its
 * lines, those going — in and accepted — and the spots left, or Full: never those who asked. After its lines, a button: handed its event's
 * id, its mode, and whether it was closed or full when the page was read, it asks the guests' route from the visitor's browser and draws what
 * the button's leaf says for the answer — until the route answers, the mode's own button, disabled.
 *   T1 THE GOING LINE · T2 WHAT THE BUTTON SAYS · T3 THE BUTTON, BY CONTENT · T4 THE PAGE · T5 THE BARS' STYLE · T6 NOTHING ELSE MOVED.
 * T1 RUNS the going words (liveJoinWords.ts liveJoinGoingWords, liveJoinItemOf) over a made-up grid and over the made-up stop's read. T2
 * RUNS the button's leaf (liveJoinAct.ts joinPendingOf, joinActOf, joinFactsOf) over every answer, every mode, closed and full. T3 reads the
 * button's code with TypeScript's own parser, RENDERS it before the route answers, and RUNS its two requests (LiveJoinButton.tsx joinReadOf,
 * joinMoveOf) against a stand-in fetch. T4 RENDERS the stop's page (renderToStaticMarkup, as host04.test.ts T5 does) and reads it whole —
 * and holds it to main's, by hashes typed from main (75a0a3c0). T5 and T6 are held by content.
 * The stop is read as host05a.test.ts reads it: the Time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the live tests'
 * stand-in client (liveStopFixture.ts standIn), then the pure reader (liveStops.ts liveStopsOf). No database, no browser, no network, no
 * clock. Every place, plan, event, guest, invite, note, message, id, day, clock and amount here is made up — the live tests' made-up trip,
 * and made-up events and guests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { DURING, FLIGHT, LIVED, OWNER, PASS, STAY, TRIP, TYPED, liveOf, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { GUEST_MOVES, GUEST_STATUSES, HOST_MODES, fullOf, spotsLeftOf, type GuestMove, type GuestStatus, type HostMode } from '../operations/hostedEvents';
import { liveDayItemsOf, liveJoinsOf, liveStopsOf, type LiveDayItem, type LiveJoin, type LiveStop, type LiveStopHost, type LiveStopsAnswer } from '../liveStops';
import { liveStopsAround } from '../liveStopWords';
import { LIVE_JOIN_LABELS, LIVE_JOIN_LINE_KEYS, liveJoinGoingWords, liveJoinItemOf } from '../liveJoinWords';
import { JOIN_BUTTON_WORDS, JOIN_WORDS, joinActOf, joinFactsOf, joinFailedWords, joinPendingOf, type JoinAct, type JoinAnswer, type JoinFacts } from '../liveJoinAct';
import LiveStopView from '@/components/trip/LiveStopView';
import LiveJoinButton, { joinMoveOf, joinReadOf } from '@/components/trip/LiveJoinButton'; import LivePlaces from '@/components/trip/LivePlaces'; // BLOG-01 (2026-12-20): the events' body, which hands each Join me card its button

Object.assign(globalThis, { React });

const ACT = 'src/lib/liveJoinAct.ts';
const BUTTON = 'src/components/trip/LiveJoinButton.tsx';
const LEAF = 'src/lib/liveJoinWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx'; const PLACES_BODY = 'src/components/trip/LivePlaces.tsx'; const PLACES_LEAF = 'src/lib/livePlaces.ts'; // BLOG-01 (2026-12-20): the events' body and leaf, the button's and the join leaf's one importers now
const GLOBALS = 'src/app/globals.css';
const TESTS = 'src/lib/__tests__';
/** The guests' route, as the button names it. */
const GUESTS = '/api/operations/hosted-events/guests';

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
const one = <T>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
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
// its pass — and seven made-up plans of this file's, every clock UTC. The stop is read at noon on its first day: the flight is behind it,
// every hosted row ahead, and the paddle's time to answer by gone.

/** A guest's row as its table holds it — every column, made up. */
interface DbGuest { readonly id: string; readonly event_id: string; readonly user_id: string; readonly status: GuestStatus; readonly note: string | null; readonly decided_at: Date | null; readonly created_at: Date; readonly updated_at: Date }
/** A hosted event as its table holds it, on its plan's one line at that line's own instant — and its guests, as Prisma hands the relation. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly DbGuest[] }

const GUEST_NOTE = 'Made-up note: I can bring a spare paddle';
const DECIDED = '2027-02-14T10:00:00.000Z';
const JOINED = '2027-02-12T09:00:00.000Z';
const CHANGED = '2027-02-15T11:00:00.000Z';
/** An event's made-up guests, one row a status: an applicant's note, a time decided where the host answered, and the rest. */
const guestsOf = (eventId: string, statuses: readonly GuestStatus[]): DbGuest[] => statuses.map((status, i) => ({
  id: `guest-row-${eventId}-${i + 1}`, event_id: eventId, user_id: `guest-user-made-up-${i + 1}`, status, note: status === 'applied' ? GUEST_NOTE : null,
  decided_at: status === 'accepted' || status === 'declined' ? new Date(DECIDED) : null, created_at: new Date(JOINED), updated_at: new Date(CHANGED),
}));
const eventOf = (plan: Plan, mode: HostMode, spots: number | null, rsvpBy: string | null, invite: string | null, statuses: readonly GuestStatus[]): DbEvent => {
  if (plan.start === undefined || plan.start === null) return assert.fail(`${plan.id}: an event stands at its line's own clock`);
  const id = `ev-${plan.id}`;
  return { id, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite, guests: guestsOf(id, statuses) };
};

/** RSVP, four spots, one going: its time to answer by gone at the read — closed. */
const PADDLE: Plan = { id: 'paddle', kind: 'Dawn Paddle', account: '9960', day: '2027-03-05', start: '07:00', minutes: 60, dollars: 15 };
/** RSVP, six spots: three going, two asking, one declined, one out — three left. */
const CANOE: Plan = { id: 'canoe', kind: 'Canoe Trip', account: '9960', day: '2027-03-05', start: '10:00', minutes: 120, dollars: 20 };
/** Apply, one spot: one going, three asking — full, and still asking. */
const DRUMS: Plan = { id: 'drums', kind: 'Drum Circle', account: '9960', day: '2027-03-05', start: '18:00', minutes: 90, dollars: 0 };
/** Open, no spots: one going, one asking. */
const KITES: Plan = { id: 'kites', kind: 'Kite Flying', account: '9960', day: '2027-03-06', start: '11:00', minutes: 60, dollars: 0 };
/** An idea, three spots, no guest. */
const SKETCH: Plan = { id: 'sketch', kind: 'Quay Sketching', account: '9960', day: '2027-03-06', start: '15:00', minutes: 60, dollars: 5 };
/** RSVP, two spots, two going: full. */
const CHOIR: Plan = { id: 'choir', kind: 'Shanty Choir', account: '9960', day: '2027-03-07', start: '19:30', minutes: 90, dollars: 0 };
/** A day row that hosts nothing. */
const MARKET: Plan = { id: 'market', kind: 'Night Market', account: '9500', day: '2027-03-07', start: '20:30', minutes: 90, dollars: 9 };
const PLANS: readonly Plan[] = [FLIGHT, STAY, PASS, PADDLE, CANOE, DRUMS, KITES, SKETCH, CHOIR, MARKET];

/** Noon on the stop's first day — and the paddle's time to answer by, three hours before it. */
const READ_AT = '2027-03-04T12:00:00.000Z';
const PADDLE_BY = '2027-03-04T09:00:00.000Z';
const STAY_INVITE = 'Share the bunk room (made up)';
const CANOE_INVITE = 'Two to a canoe (made up)';
/** Made-up guests of each status — the counts read the status alone, whatever the mode. */
const EVENTS: readonly DbEvent[] = [
  eventOf(STAY, 'open', null, null, STAY_INVITE, ['in', 'in', 'applied']),
  eventOf(PASS, 'idea', null, null, null, ['applied', 'applied']),
  eventOf(PADDLE, 'rsvp', 4, PADDLE_BY, null, ['in']),
  eventOf(CANOE, 'rsvp', 6, null, CANOE_INVITE, ['in', 'in', 'accepted', 'applied', 'applied', 'declined', 'out']),
  eventOf(DRUMS, 'apply', 1, null, null, ['accepted', 'applied', 'applied', 'applied']),
  eventOf(KITES, 'open', null, null, null, ['in', 'applied']),
  eventOf(SKETCH, 'idea', 3, null, null, []),
  eventOf(CHOIR, 'rsvp', 2, null, null, ['in', 'in']),
];
/** The same events with no guest who asked — and with no guest at all. */
const NO_APPLIED: readonly DbEvent[] = EVENTS.map((event) => ({ ...event, guests: event.guests.filter((guest) => guest.status !== 'applied') }));
const NO_GUEST: readonly DbEvent[] = EVENTS.map((event) => ({ ...event, guests: [] }));

/** The tables the stand-in client answers from: the fixture's own for these plans, and the hosted events handed in. */
const tablesWith = (events: readonly DbEvent[]) => ({ ...tablesOf(PLANS), operations_hosted_events: events });
/** THE ONE READ, as liveStopsRead.ts makes it (host05a.test.ts readAt) — the sheet's span, the sheet's answer, the pure reader — at one instant. */
async function readAt(now: string, events: readonly DbEvent[] = EVENTS): Promise<LiveStopsAnswer> {
  const db = standIn(tablesWith(events));
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
/** A stop's page as the route draws its body (host04.test.ts markupOf): the answer's one stop, read when the answer was. */
const propsOf = (answer: LiveStopsAnswer) => ({ stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null });
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, propsOf(answer)));

const stopOf = (answer: LiveStopsAnswer): LiveStop => one(answer.stops, 'stop');
/** A join of the stop by its row's TYPE. */
const joinOf = (stop: LiveStop, kind: string): LiveJoin => one(liveJoinsOf(stop).filter((join) => join.item.row.kind === kind), `join of ${kind}`);
/** An item with its row's event changed — the rest of the row as the read handed it. */
const withHost = (item: LiveDayItem, host: Partial<LiveStopHost>): LiveDayItem => ({ ...item, row: { ...item.row, host: { ...(item.row.host ?? assert.fail(`${item.row.kind} hands an event`)), ...host } } });

/** Each entry, in the section's order: its name as the page draws it, its Going line, its button before the route answers, and the facts
 *  its button is handed — each typed, worked out here by hand from the events above: going counts in and accepted, never applied. */
const ENTRIES: readonly (readonly [string, string, string, JoinFacts])[] = [
  ['Harbor Hostel', '2', 'I’m in', { eventId: 'ev-stay', mode: 'open', closed: false, full: false }],
  ['Dawn Paddle', '1 of 4 · 3 left', 'I’m in', { eventId: 'ev-paddle', mode: 'rsvp', closed: true, full: false }],
  ['three days of the reef', 'No one yet', 'I’d come', { eventId: 'ev-pass', mode: 'idea', closed: false, full: false }],
  ['Canoe Trip', '3 of 6 · 3 left', 'I’m in', { eventId: 'ev-canoe', mode: 'rsvp', closed: false, full: false }],
  ['Drum Circle', 'Full · 1 of 1', 'Ask to come', { eventId: 'ev-drums', mode: 'apply', closed: false, full: true }],
  ['Kite Flying', '1', 'I’m in', { eventId: 'ev-kites', mode: 'open', closed: false, full: false }],
  ['Quay Sketching', 'No one yet · 3 left', 'I’d come', { eventId: 'ev-sketch', mode: 'idea', closed: false, full: false }],
  ['Shanty Choir', 'Full · 2 of 2', 'I’m in', { eventId: 'ev-choir', mode: 'rsvp', closed: false, full: true }],
];

// ── WHAT MAIN HOLDS (75a0a3c0) ───────────────────────────────────────────────────────────────────────────────────

/** Pages as MAIN draws them, as [sha256, length] — worked out on main's own tree, drawn as markupOf draws them: this file's stop with no hosted
 *  event, and with the events above (main draws no count and no button, so its page with guests is its page with none); and the live tests'
 *  made-up trip three days before the stay, and lived, each holding no hosted row (liveStopFixture.ts liveOf). BLOG-01 (2026-12-20): each as BLOG-01 draws it, worked out on this tree — its note names main's until then. */
const MAIN_PAGE_NO_EVENT: readonly [string, number] = ['14ebf2a5bb978fb4fbe94f65cbfe2054af710cd557f828e1aac5823f8429e294', 22537]; // BLOG-04 (2026-12-21): as BLOG-04 draws it, worked out on this tree — no hosted event, so no events section: its tab and its section gone (the places in it), the itinerary '02' and the costs '03', every other byte ITIN-01's; ['90293a8f03092238eda7941fdc1d752d47ab840da1644e886b491d1ca8aaf1d3', 24760] until then // ITIN-01 (2026-12-20): as ITIN-01 draws it, worked out on this tree — the days section in the itinerary's own words, its tab, its label, its small heading, its title and its line, every other byte BLOG-02's; ['f29b54f2d31bb18e269c515161899175fbc688fec0b66ccafb70082ac85e08d2', 24782] until then // BLOG-02 (2026-12-20): as BLOG-02 draws it, worked out on this tree — the stay a place, so the events drawn where none was, holding it; less the events, their tab and the numbering, BLOG-01's page byte for byte; ['b694878f3513b11529ddb1c96381a988453383df0aa198ae36fafbb43123bf51', 22559], BLOG-01's, until then // BLOG-01 (2026-12-20): as BLOG-01 draws it — the days before the costs, the same bytes in another order; ['a9b01967aac244cd8f3cd5cf1b9113c3b3b7557b83b60150fd6ed89c391b0342', 22559], main's, until then
// CARDS-01 (2026-12-21): MAIN_PAGE_JOINS — the page with joins less its going lines and rows, as BLOG-04 drew it, by its hash — removed with its check (T4): PINS-01, CARDS-01 redrew each card in lines HOST-05c never wrote
const MAIN_PAGE_TRIP: readonly [string, number] = ['40f0ba1f590ea17dc84822b59df51fb2cdfd0567b33821723571b4971ce833b9', 27138]; // BLOG-04 (2026-12-21): as BLOG-04 draws it, worked out on this tree — no hosted event, so no events section: its tab and its section gone (the places in it), the itinerary '02' and the costs '03', every other byte ITIN-01's; ['eeb6ad4c425959dadf087e48dbe108404e27f4e32f65a4cca93fb0c46caab955', 32701] until then // ITIN-01 (2026-12-20): as ITIN-01 draws it, worked out on this tree — the days section in the itinerary's own words, its tab, its label, its small heading, its title and its line, every other byte BLOG-02's; ['e3fe39278b0e805f816321572533f385237a0ab54ed0c7ce5d3517988c053aa6', 32723] until then // BLOG-02 (2026-12-20): as BLOG-02 draws it, worked out on this tree — the three places on the plan, each still ahead, in the events drawn where none was; less the events, their tab and the numbering, BLOG-01's page byte for byte; ['e835513e56eadcfbd30f0d20f312df5ff8eff7a5f7a3f97bc01e2f4861e804c7', 27160], BLOG-01's, until then // BLOG-01 (2026-12-20): as BLOG-01 draws it — no place been and no join, so no events section where the picks stood, and the days before the costs; ['f3d21bea6f364dc65d1b562e0ef662d4eb8d8aac09aa6ff7dce26809e6038cde', 28136], main's, until then
const MAIN_PAGE_LIVED: readonly [string, number] = ['082d4d64663f330a005641c7f4d076eb0237062eb5f7062663691bb910090f65', 26860]; // BLOG-04 (2026-12-21): as BLOG-04 draws it, worked out on this tree — no hosted event, so no events section: its tab and its section gone (the places in it), the itinerary '02' and the costs '03', every other byte ITIN-01's; ['22b0db81a1efa12d5024e9bbce2fc81d1edb6562201dd018867daceedf291b14', 35005] until then // ITIN-01 (2026-12-20): as ITIN-01 draws it, worked out on this tree — the days section in the itinerary's own words, its tab, its label, its small heading, its title and its line, every other byte BLOG-02's; ['4bef707977e70d2b5032f26f7ccf66a3a59aa9b9568aaa4bc6603b8a75d3355b', 35027] until then // BLOG-02 (2026-12-20): as BLOG-02 draws it, worked out on this tree — every place on the plan in the events, been or not, the one title and its total beside it; less the events, their tab and the numbering, BLOG-01's page byte for byte; ['ef308a2ad112d57ca836a69f88c356b04678e955d3cb16398d742cd1df46d856', 34386], BLOG-01's, until then // BLOG-01 (2026-12-20): as BLOG-01 draws it — the places he has been in the events where the picks stood, and the days before the costs; ['e0eb609fe0ccf219a4b9020c78d1f1e16c764401fa0567ceb6581688e626de18', 28335], main's, until then
// CARDS-01 (2026-12-21): MAIN_GLOBALS — the stylesheet whole, as BLOG-02 left it, by its hash — removed with its check (T5): PINS-01, CARDS-01 changed :248, a line HOST-05c never wrote
/** The two additions of :259, each as it stands — its declarations and its dated note, inside its rule's braces. */
const ADDED_CSS = [
  'padding-right: 6px; box-sizing: border-box; /* HOST-05c (2026-12-20): the hour\'s label keeps off its line */ ',
  'min-width: 0; overflow-wrap: anywhere; /* HOST-05c (2026-12-20): a long word wraps inside its bar */ ',
];
/** The files this step does not change at all, each whole. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  'src/app/api/operations/hosted-events/guests/route.ts': '9a6edd3cc21f1e0e8fa9db7d95f1aff09b6fe8a30ffb9c98a47cc347405fa435',
  'src/middleware.ts': 'ff9605472791a196de79de6bf59f6f0ef60d9791db71cfd1080c380dc6a24a43',
  'prisma/schema.prisma': 'b86b5ed3262eaf4132d9336d84874b07c2cade49718fc92dc388ee79089262fc', // WORKLOG-01a (2026-12-21): the schema with the work log's two models after its last model (:4985–:5056), :1–:4984 main's byte for byte; '4766432686b1ddb342212daf5a175fcfc203f2927659345f431dc461d9d5d835' until then
  // STATEMENTS-01 (2026-12-20): 'scripts/assert-tool-registry.ts', whole — a file HOST-05c never changed; removed
};
/** The three files HOST-05c changes — each change joined to a line that stands. */
const CHANGED_FILES = [GLOBALS, VIEW, LEAF];

// ── A RENDERED PAGE, READ (host04.test.ts) ───────────────────────────────────────────────────────────────────────

/** An element of a rendered page: its tag, its attributes, and what it holds — elements and runs of text, in order. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
/** A run of the markup's text, or an attribute's value, as it reads. */
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** A rendered page, read whole: every tag closed by its own, and every character of the markup accounted for. */
function readPage(html: string): El {
  const page: El = { tag: '#page', attrs: {}, kids: [] };
  const opened: El[] = [page];
  const token = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s[A-Za-z-]+="[^"]*")*)\/?>|([^<]+)/gy; // CARDS-01 (2026-12-21): `\/?` — an <img/>, a Join me button's crest, closes itself; no tag did until then
  let at = 0;
  for (let m = token.exec(html); m !== null; m = token.exec(html)) {
    at = token.lastIndex;
    const top = opened[opened.length - 1];
    if (m[1] !== undefined) { assert.equal(top.tag, m[1], `</${m[1]}> closes <${top.tag}>`); opened.pop(); continue; }
    if (m[2] !== undefined) {
      const el: El = { tag: m[2], attrs: Object.fromEntries([...m[3].matchAll(/\s([A-Za-z-]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])])), kids: [] };
      top.kids.push(el);
      if (m[0].endsWith('/>')) { assert.equal(m[2], 'img', `<${m[2]}/> closes itself: an <img> alone`); continue; } opened.push(el); // CARDS-01 (2026-12-21): an <img/> closes itself, and no other tag; every tag was pushed here until then
      continue;
    }
    top.kids.push(plain(m[4]));
  }
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}: ${JSON.stringify(html.slice(at, at + 80))}`);
  assert.equal(opened.length, 1, 'every tag is closed');
  return page;
}
const textOf = (node: El | string): string => (typeof node === 'string' ? node : node.kids.map(textOf).join(''));
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
/** Every element under one that passes, in the page's order. */
function under(el: El, pass: (e: El) => boolean): El[] {
  return elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
}
const classesOf = (el: El): string[] => (el.attrs.class === undefined ? [] : el.attrs.class.split(' '));
const sectionsOf = (page: El): El[] => under(page, (e) => e.tag === 'section' && classesOf(e).includes('ts-post-section'));
/** An element as its tag, its attributes and what it holds — nothing set aside, so a stray node or attribute fails. */
type Drawn = [string, Readonly<Record<string, string>>, (Drawn | string)[]];
const drawnOf = (el: El): Drawn => [el.tag, el.attrs, el.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid)))];
/** An entry's button row before the guests' route answers: the mode's own button, disabled — as React draws it. */
const pendingRow = (label: string): Drawn => ['div', { class: 'ts-live-events__buttons' }, [['button', { type: 'button', class: 'ts-live-summary__button ts-live-summary__button--primary', disabled: '' }, [['img', { class: 'ts-live-events__crest', src: '/brand/temple-stuart-crest-gold.png', alt: '' }, []], label]]]]; // CARDS-01 (2026-12-21): the card's own row, the crest before the words — ['div', { class: 'ts-live-summary__buttons' }, [['button', …, [label]]]] until then
/** Every element of a tree of React elements of the type asked, with the props it was handed — each element's children walked. */
function handedTo(node: React.ReactNode, type: unknown): Record<string, unknown>[] {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => handedTo(kid, type));
  if (!React.isValidElement(node)) return [];
  const props = node.props as Record<string, unknown>;
  return [...(node.type === type ? [props] : []), ...handedTo(props.children as React.ReactNode, type)];
}

// ── THE STYLESHEET, READ (blogLive01.test.ts) ────────────────────────────────────────────────────────────────────

const LIVE_OPEN = '.ts-live .ts-live-split__spent {';
/** The live stop's own block, from its first rule to body's — comments set aside. */
function liveBlock(): string {
  const css = code(GLOBALS);
  const at = css.indexOf(LIVE_OPEN);
  const end = css.indexOf('\nbody {', at);
  assert.ok(at > -1 && end > at && count(css, LIVE_OPEN) === 1, 'one block, from its first rule to body’s');
  return css.slice(at, end);
}
function rulesOf(block: string): { media: string; selector: string; decls: string[] }[] {
  const rules: { media: string; selector: string; decls: string[] }[] = [];
  const token = /\s*(?:(@media[^{]+)\{|([^{}@]+)\{([^{}]*)\}|(\}))/gy;
  let media = '';
  let at = 0;
  for (let m = token.exec(block); m !== null; m = token.exec(block)) {
    at = token.lastIndex;
    if (m[1] !== undefined) { assert.equal(media, '', 'no @media inside another'); media = m[1].trim(); continue; }
    if (m[4] !== undefined) { assert.notEqual(media, '', 'a brace closes an @media'); media = ''; continue; }
    rules.push({ media, selector: m[2].trim(), decls: m[3].split(';').map((decl) => decl.trim()).filter((decl) => decl !== '') });
  }
  assert.equal(block.slice(at).trim(), '', `the block was read to its end — left: ${JSON.stringify(block.slice(at, at + 80))}`);
  assert.equal(media, '', 'every @media is closed');
  return rules;
}

// ── THE BUTTON'S CODE, READ ──────────────────────────────────────────────────────────────────────────────────────

/** A file's code as TypeScript's own parser reads it, and every node of it in order. */
const sourceOf = (file: string): ts.SourceFile => ts.createSourceFile(file, code(file), ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
function nodesOf(node: ts.Node): ts.Node[] {
  const out: ts.Node[] = [];
  const visit = (n: ts.Node): void => { out.push(n); ts.forEachChild(n, visit); };
  visit(node);
  return out;
}
/** Every piece of text a file's code holds: each string literal, each template's own parts — whatever its place. */
const stringsOf = (nodes: readonly ts.Node[]): string[] => nodes.flatMap((n) => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) ? [n.text] : []));
/** A className's values: a string, or a choice between two strings — any other shape fails by name, so no class is built where this test cannot read it. */
function classValuesOf(attribute: ts.JsxAttribute): string[] {
  const value = attribute.initializer;
  if (value !== undefined && ts.isStringLiteral(value)) return [value.text];
  const chosen = value !== undefined && ts.isJsxExpression(value) ? value.expression : undefined;
  if (chosen !== undefined && ts.isConditionalExpression(chosen) && ts.isStringLiteral(chosen.whenTrue) && ts.isStringLiteral(chosen.whenFalse)) return [chosen.whenTrue.text, chosen.whenFalse.text];
  return assert.fail(`a className this test cannot read: ${attribute.getText()}`);
}

// ── A STAND-IN FETCH ─────────────────────────────────────────────────────────────────────────────────────────────

/** An answer of the guests' route as the browser's fetch hands it: its type, its status, and its body read as JSON — or no JSON at all. */
const answerOf = (status: number, body?: unknown, type = 'basic'): Response => ({
  type, status, ok: status >= 200 && status <= 299,
  json: async () => { if (body === undefined) throw new SyntaxError('made up: the body is no JSON'); return body; },
}) as unknown as Response;
/** The middleware's redirect of a visitor with no cookie, as a fetch that follows none hands it: an opaque redirect — status 0, nothing to read. */
const REDIRECTED = answerOf(0, undefined, 'opaqueredirect');
const UNREACHED = 'unreached';
/** One request through a stand-in fetch: what it asked, with what, and every line it put on the console. */
async function through<T>(answer: Response | typeof UNREACHED, run: () => Promise<T>): Promise<{ out: T; asked: { url: string; init: RequestInit | undefined }[]; logged: string[] }> {
  const asked: { url: string; init: RequestInit | undefined }[] = [];
  const logged: string[] = [];
  const fetchWas = globalThis.fetch;
  const errorWas = console.error;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    asked.push({ url, init });
    if (answer === UNREACHED) throw new TypeError('made up: the request never left');
    return answer;
  }) as typeof fetch;
  console.error = (...said: unknown[]) => { logged.push(said.map(String).join(' ')); };
  try {
    return { out: await run(), asked, logged };
  } finally {
    globalThis.fetch = fetchWas;
    console.error = errorWas;
  }
}

// ── T1 · THE GOING LINE ──────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE GOING LINE (RUN liveJoinGoingWords and liveJoinItemOf): spots none, 1 and 6 × going 0, 1, 3 and 6, each typed with whether it is full — those going and the spots left, or Full; never those who asked, whatever their count; every entry of the made-up stop has it, once, right after its Spots line (after Who can come with no spots), labelled Going (CARDS-01, 2026-12-21: after its invite and its RSVP by line, where it has them, labelled Spots / Going — no Spots line and no Who can come line)', async () => {
  assert.deepEqual([...LIVE_JOIN_LINE_KEYS], ['invite', 'rsvpBy', 'going', 'cost'], 'going, after rsvpBy'); // CARDS-01 (2026-12-21): the four, going after rsvpBy — ['invite', 'mode', 'spots', 'going', 'rsvpBy', 'cost'], 'going, after spots', until then
  assert.deepEqual(LIVE_JOIN_LABELS, { invite: 'Invitation text', rsvpBy: 'RSVP by', going: 'Spots / Going', cost: 'Expected Cost' }); // CARDS-01 (2026-12-21): the four's labels — { invite: 'The invite', mode: 'Who can come', spots: 'Spots', going: 'Going', rsvpBy: 'Answer by', cost: 'Cost' } until then
  // THE GRID — [spots, going, full, the words], each typed.
  const GRID: readonly (readonly [number | null, number, boolean, string])[] = [
    [null, 0, false, 'No one yet'], [null, 1, false, '1'], [null, 3, false, '3'], [null, 6, false, '6'],
    [1, 0, false, 'No one yet · 1 left'], [1, 1, true, 'Full · 1 of 1'], [1, 3, true, 'Full · 3 of 1'], [1, 6, true, 'Full · 6 of 1'],
    [6, 0, false, 'No one yet · 6 left'], [6, 1, false, '1 of 6 · 5 left'], [6, 3, false, '3 of 6 · 3 left'], [6, 6, true, 'Full · 6 of 6'],
  ];
  const stop = stopOf(await readAt(READ_AT));
  const canoe = joinOf(stop, 'Canoe Trip');
  for (const [spots, going, full, words] of GRID) {
    const what = `${spots === null ? 'no' : spots} spots, ${going} going`;
    const host = { spots, going, spotsLeft: spotsLeftOf(spots, going), full: fullOf(spots, going) };
    assert.equal(host.full, full, `${what}: full is ${full}`);
    assert.equal(liveJoinGoingWords(host), words, what);
    // THROUGH THE ENTRY: the line, labelled Spots / Going, right after the invite (CARDS-01, 2026-12-21: labelled Going, right after Spots — or after
    // Who can come with no spots — until then); and whatever the count of those who asked, every line the same.
    const linesAt = (applied: number) => liveJoinItemOf(canoe.day, withHost(canoe.item, { ...host, applied })).lines;
    const lines = linesAt(0);
    assert.deepEqual(lines.map((line) => line.key), ['invite', 'going', 'cost'], `${what}: its lines`); // CARDS-01 (2026-12-21): the same, whatever its spots — spots === null ? ['invite', 'mode', 'going', 'cost'] : ['invite', 'mode', 'spots', 'going', 'cost'] until then
    assert.deepEqual(lines.find((line) => line.key === 'going'), { key: 'going', label: 'Spots / Going', text: words }, `${what}: its going line`); // CARDS-01 (2026-12-21): label: 'Going' until then
    for (const applied of [2, 9]) assert.deepEqual(linesAt(applied), lines, `${what}, ${applied} asking: the same lines — those who asked are never drawn`);
  }
  // EVERY ENTRY of the made-up stop: its lines in order, its going line once, after the invite and the RSVP by line where it has them, labelled Spots / Going — typed (CARDS-01, 2026-12-21: right after spots, labelled Going, until then).
  const entries = liveJoinsOf(stop).map(({ day, item }) => liveJoinItemOf(day, item));
  assert.deepEqual(entries.map((entry) => [entry.name, entry.lines.map((line) => line.key)]), [
    ['Harbor Hostel', ['invite', 'going', 'cost']],
    ['Dawn Paddle', ['rsvpBy', 'going', 'cost']],
    ['three days of the reef', ['going', 'cost']],
    ['Canoe Trip', ['invite', 'going', 'cost']],
    ['Drum Circle', ['going']],
    ['Kite Flying', ['going']],
    ['Quay Sketching', ['going', 'cost']],
    ['Shanty Choir', ['going']],
  ]); // CARDS-01 (2026-12-21): no mode line and no spots line, rsvpBy before going — each with 'mode' and, where it has spots, 'spots' before 'going', and 'rsvpBy' after it, until then
  assert.deepEqual(entries.map((entry) => [entry.name, one(entry.lines.filter((line) => line.key === 'going'), `${entry.name}: going line`)]), ENTRIES.map(([name, going]) => [name, { key: 'going', label: 'Spots / Going', text: going }])); // CARDS-01 (2026-12-21): label: 'Going' until then
  for (const { day, item } of liveJoinsOf(stop)) {
    const host = item.row.host ?? assert.fail('a join hands an event');
    assert.equal(one(liveJoinItemOf(day, item).lines.filter((line) => line.key === 'going'), 'going line').text, liveJoinGoingWords(host), `${item.row.kind}: the line is the words of the reader's own counts`);
  }
});

// ── T2 · WHAT THE BUTTON SAYS ────────────────────────────────────────────────────────────────────────────────────

/** A line said, and nothing to press. */
const said = (words: string): JoinAct => ({ said: words, button: null, signIn: false });
/** A button to press, its move and its label — and the line said beside it, or none. */
const pressed = (move: GuestMove, label: string, words: string | null = null): JoinAct => ({ said: words, button: { move, label }, signIn: false });
const SIGN_IN: JoinAct = { said: null, button: null, signIn: true };

test('T2 WHAT THE BUTTON SAYS (RUN joinPendingOf, joinActOf and joinFactsOf): every answer × every mode × closed and full, typed — the order held: signed out, gone, failed, hosting, in or accepted, applied, declined, closed, full and not Apply, else the mode’s own button; a guest who is in sees Leave on a closed or full event; before the answer, the mode’s own button; joinFactsOf hands four facts and throws by name for an item with no event; the leaf imports types alone', async () => {
  // EVERY WORD, typed — typographic apostrophes, as the page's words use; each typed in the leaf once.
  assert.deepEqual(JOIN_BUTTON_WORDS, { idea: 'I’d come', open: 'I’m in', rsvp: 'I’m in', apply: 'Ask to come' });
  assert.deepEqual(JOIN_WORDS, { signIn: 'Sign in to join', hosting: 'You’re hosting this.', in: 'You’re in.', applied: 'You asked. Waiting on an answer.', declined: 'Not this time.', closed: 'Answers are closed.', full: 'Full.', gone: 'This one isn’t open any more.', failed: 'Couldn’t check — refresh to try again.', leave: 'Leave', takeBack: 'Take it back' });
  const leaf = code(ACT);
  for (const words of new Set([...Object.values(JOIN_WORDS), ...Object.values(JOIN_BUTTON_WORDS)])) {
    assert.doesNotMatch(words, /'/, `${words}: no straight apostrophe`);
    assert.equal(count(leaf, `'${words}'`), 1, `${words}: typed in the leaf once`);
  }
  // EVERY ANSWER × EVERY MODE × CLOSED AND FULL — 11 × 4 × 4. The first nine answers say the same whatever the event; a visitor with no answer
  // of their own, or one who left, is answered by the event: its closed, then its full (an Apply event takes asks when full), else its mode.
  const CASES: readonly (readonly [string, boolean, boolean])[] = [['open, not full', false, false], ['closed, not full', true, false], ['open, full', false, true], ['closed, full', true, true]];
  const UNANSWERED: Readonly<Record<string, Readonly<Record<HostMode, JoinAct>>>> = {
    'open, not full': { idea: pressed('join', 'I’d come'), open: pressed('join', 'I’m in'), rsvp: pressed('join', 'I’m in'), apply: pressed('apply', 'Ask to come') },
    'closed, not full': { idea: said('Answers are closed.'), open: said('Answers are closed.'), rsvp: said('Answers are closed.'), apply: said('Answers are closed.') },
    'open, full': { idea: said('Full.'), open: said('Full.'), rsvp: said('Full.'), apply: pressed('apply', 'Ask to come') },
    'closed, full': { idea: said('Answers are closed.'), open: said('Answers are closed.'), rsvp: said('Answers are closed.'), apply: said('Answers are closed.') },
  };
  const ANSWERS: readonly (readonly [string, JoinAnswer, JoinAct | 'by the event'])[] = [
    ['signed out', { kind: 'signed-out' }, SIGN_IN],
    ['gone', { kind: 'gone' }, said('This one isn’t open any more.')],
    ['failed', { kind: 'failed' }, said('Couldn’t check — refresh to try again.')],
    ['hosting', { kind: 'mine', hosting: true, status: null }, said('You’re hosting this.')],
    ['hosting, and in', { kind: 'mine', hosting: true, status: 'in' }, said('You’re hosting this.')],
    ['in', { kind: 'mine', hosting: false, status: 'in' }, pressed('leave', 'Leave', 'You’re in.')],
    ['accepted', { kind: 'mine', hosting: false, status: 'accepted' }, pressed('leave', 'Leave', 'You’re in.')],
    ['applied', { kind: 'mine', hosting: false, status: 'applied' }, pressed('leave', 'Take it back', 'You asked. Waiting on an answer.')],
    ['declined', { kind: 'mine', hosting: false, status: 'declined' }, said('Not this time.')],
    ['no answer of their own', { kind: 'mine', hosting: false, status: null }, 'by the event'],
    ['out', { kind: 'mine', hosting: false, status: 'out' }, 'by the event'],
  ];
  assert.deepEqual(ANSWERS.flatMap(([, answer]) => (answer.kind === 'mine' && answer.status !== null && !answer.hosting ? [answer.status] : [])).sort(), [...GUEST_STATUSES].sort(), 'every status a guest can hold');
  let held = 0;
  for (const [name, answer, act] of ANSWERS) {
    for (const mode of HOST_MODES) {
      for (const [state, closed, full] of CASES) {
        const facts: JoinFacts = { eventId: 'ev-made-up', mode, closed, full };
        assert.deepEqual(joinActOf(facts, answer), act === 'by the event' ? UNANSWERED[state][mode] : act, `${name} · ${mode} · ${state}`);
        held += 1;
      }
    }
  }
  assert.equal(held, 176);
  // THE ORDER, spelled out: a guest who is in, or accepted, sees Leave on a closed or full event — never Answers are closed., never Full.
  for (const status of ['in', 'accepted'] as const) for (const [closed, full] of [[true, false], [false, true], [true, true]] as const) assert.deepEqual(joinActOf({ eventId: 'ev-made-up', mode: 'rsvp', closed, full }, { kind: 'mine', hosting: false, status }), pressed('leave', 'Leave', 'You’re in.'));
  // BEFORE THE ANSWER: the mode's own button — join, or apply for an Apply event — whatever the event's state; the entry draws it disabled.
  for (const [, closed, full] of CASES) {
    assert.deepEqual(HOST_MODES.map((mode) => joinPendingOf({ eventId: 'ev-made-up', mode, closed, full })), [pressed('join', 'I’d come'), pressed('join', 'I’m in'), pressed('join', 'I’m in'), pressed('apply', 'Ask to come')]);
  }
  assert.deepEqual([...GUEST_MOVES], ['join', 'apply', 'leave'], 'the moves a button can make are the route’s three');
  // JOINFACTSOF over the made-up stop: four facts an entry, typed — its event's id, its mode, closed and full, as the read handed them.
  const stop = stopOf(await readAt(READ_AT));
  const facts = liveJoinsOf(stop).map(({ item }) => joinFactsOf(item));
  assert.deepEqual(facts, ENTRIES.map(([, , , handed]) => handed));
  for (const handed of facts) assert.deepEqual(Object.keys(handed), ['eventId', 'mode', 'closed', 'full'], 'four facts, and nothing else of the event');
  // An item whose row hands no event has no button: thrown by name — as liveJoinItemOf throws.
  const marketDay = one(stop.days.filter((day) => day.date === '2027-03-07'), 'day');
  const market = one(liveDayItemsOf(stop, marketDay).filter((item) => item.row.kind === 'Night Market'), 'market');
  assert.equal(market.row.host, null);
  assert.throws(() => joinFactsOf(market), { name: 'JoinActError', message: 'joinFactsOf: the Night Market on 2027-03-07 hands no hosted event — only an item whose row hands one has a button' });
  assert.throws(() => liveJoinItemOf(marketDay, market), { name: 'LiveJoinWordsError', message: 'liveJoinItemOf: the Night Market on 2027-03-07 hands no hosted event — only an item whose row hands one is an entry' });
  // THE LEAF IS PURE: it imports types alone, from the hosting rules and the reader — so the button's browser code carries no other module.
  const imports = sourceOf(ACT).statements.filter(ts.isImportDeclaration);
  assert.deepEqual(imports.map((declaration) => [(declaration.moduleSpecifier as ts.StringLiteral).text, declaration.importClause?.isTypeOnly === true]), [['./operations/hostedEvents', true], ['./liveStops', true]]);
  assert.deepEqual(specsOf(leaf, ACT), ['./operations/hostedEvents', './liveStops'], 'nothing else named');
  assert.doesNotMatch(leaf, /Date\.now|new Date|fetch\(|console\./, 'no clock, no request, no console');
});

// ── T3 · THE BUTTON, BY CONTENT ──────────────────────────────────────────────────────────────────────────────────

test('T3 THE BUTTON, BY CONTENT: a client piece that imports liveJoinAct.ts alone (and react); one GET of the guests’ route a mount, for its own event, with redirect manual and same-origin credentials — RUN: a redirect or a 401 read as signed out, a 404 as gone, anything else not OK as failed with its line on the console, never the address; a click POSTs { event, move } alone — RUN: a 200 its status, a redirect or a 401 signed out, a 400, 409 or 429 the route’s own message, anything else failed; its markup in order (CARDS-01, 2026-12-21: drawn by LiveJoinDrawn, the crest first in each, in the card’s own row; and it imports the crest’s path), the four classes alone, no data- or style attribute, no word typed in it; the file’s one lint disable, its own line right above the sign-in link; drawn before the answer, the mode’s own button, disabled; named by the events’ body alone, and its leaf by the events’ leaf (BLOG-01, 2026-12-20: both by the view alone until then)', async () => {
  const src = code(BUTTON);
  const nodes = nodesOf(sourceOf(BUTTON));
  // ITS IMPORTS: react, the leaf and the crest's path, and nothing else — and it is a client piece (CARDS-01, 2026-12-21: react and the leaf alone until then).
  assert.ok(src.startsWith('\'use client\';'), 'a client piece');
  assert.deepEqual(specsOf(src, BUTTON), ['react', '@/lib/liveJoinAct', '@/lib/brandLockup']); // CARDS-01 (2026-12-21): and the site's gold crest's path — ['react', '@/lib/liveJoinAct'] until then
  // ITS TWO REQUESTS, by content: one read, in the one effect, keyed on the event's id alone; one move, on a click.
  assert.ok(src.includes('const GUESTS = \'/api/operations/hosted-events/guests\';'), 'the guests’ route');
  assert.ok(src.includes('const SAME = { redirect: \'manual\', credentials: \'same-origin\' } as const;'), 'no redirect followed, and the page’s own cookies');
  assert.equal(count(src, 'fetch('), 2, 'two requests');
  assert.equal(count(src, 'res = await fetch(`${GUESTS}?event=${encodeURIComponent(eventId)}`, SAME);'), 1, 'the read: its own event’s, with SAME alone');
  assert.equal(count(src, 'res = await fetch(GUESTS, { ...SAME, method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify({ event: eventId, move }) });'), 1, 'the move: { event, move }, nothing else');
  assert.equal(count(src, 'useEffect('), 1);
  assert.equal(count(src, '  useEffect(() => {\n    let mounted = true;\n    void joinReadOf(eventId).then((read) => {\n      if (mounted) setAnswer(read);\n    });\n    return () => {\n      mounted = false;\n    };\n  }, [eventId]);'), 1, 'one read a mount, again only for another event');
  assert.deepEqual([count(src, 'joinReadOf('), count(src, 'joinMoveOf(')], [2, 2], 'each written once and asked once');
  assert.doesNotMatch(src, /note/i, 'no note');
  // ITS MARKUP, in order — CARDS-01 (2026-12-21): drawn by LiveJoinDrawn, pure, handed the act: the line said; the row, ts-live-events__buttons, drawn only
  // when it holds one — the lint disable (blank in the code), the sign-in link, the button, each its crest first; the route's message. LiveJoinButton
  // draws LiveJoinDrawn, and the crest is an <img> of its own. Until then, inside one ts-live-summary__buttons row: the lint disable, the sign-in link,
  // the line said, the button, the route's message, drawn by LiveJoinButton itself.
  const DISABLE = '/* eslint-disable-next-line @next/next/no-html-link-for-pages */';
  assert.equal(count(src, [
    '    <>',
    '      {act.said !== null && <span className="ts-live-words__text">{act.said}</span>}',
    '      {(act.signIn || button !== null) && (',
    '        <div className="ts-live-events__buttons">',
    `          {${' '.repeat(DISABLE.length)}}`,
    '          {act.signIn && <a className="ts-live-summary__button ts-live-summary__button--primary" href="/"><Crest />{JOIN_WORDS.signIn}</a>}',
    '          {button !== null && <button type="button" className={button.move === \'leave\' ? \'ts-live-summary__button\' : \'ts-live-summary__button ts-live-summary__button--primary\'} disabled={disabled} onClick={() => onPress(button.move)}><Crest />{button.label}</button>}',
    '        </div>',
    '      )}',
    '      {message !== null && <span className="ts-live-words__text" role="status">{message}</span>}',
    '    </>',
  ].join('\n')), 1, 'the markup, as written');
  assert.equal(count(src, '  return <img className="ts-live-events__crest" src={BAR_MARK_SRC} alt="" />;'), 1, 'the crest: the site\'s gold mark, alt "" — it adds no words');
  assert.equal(count(src, '  return <LiveJoinDrawn act={act} disabled={answer === null || busy} message={message} onPress={press} />;'), 1, 'the button draws what LiveJoinDrawn draws for its act, disabled until the route answers and while it is busy');
  // THE ONE LINT DISABLE, the way the trip page's two <img> carry theirs (tripPost02.test.ts): Next's rule against an <a> to a page, off for the
  // sign-in link alone — exactly one such line, right above it, and no other disable in the file but the crest's (CARDS-01, 2026-12-21: Next's rule
  // against a plain <img>, off on the crest's own line, the way the footer's mark carries its own — no other until then).
  assert.equal(count(comments(BUTTON), 'eslint-disable-next-line @next/next/no-html-link-for-pages'), 1, 'the sign-in <a>, with the one-line disable');
  assert.equal(count(comments(BUTTON), 'eslint-disable'), 2, 'and no other disable but the crest’s'); assert.equal(count(comments(BUTTON), 'eslint-disable-line @next/next/no-img-element'), 1, 'the crest’s <img>, with the one-line disable on its own line'); // CARDS-01 (2026-12-21): 2 — 1, 'and no other disable', until then
  const buttonLines = linesOf(BUTTON);
  const link = one(buttonLines.flatMap((line, at) => (line.includes('<a ') ? [at] : [])), 'line holding an <a>');
  assert.equal(buttonLines[link - 1], `          {${DISABLE}}`, 'the disable, right above the <a>'); // CARDS-01 (2026-12-21): inside the row's <div> — six spaces in until then
  assert.equal(count(src, 'const act = answer === null ? joinPendingOf(facts) : joinActOf(facts, answer);'), 1, 'until the route answers, the mode’s own button');
  // BY THE PARSER: its tags; its attributes, none data- and no style, nothing spread; the five classes alone; no text in the markup (CARDS-01, 2026-12-21:
  // the crest's <img>, LiveJoinDrawn and its props, and the row's and the crest's classes — four tags, six attributes and four classes until then).
  const opened = nodes.filter((n): n is ts.JsxOpeningElement | ts.JsxSelfClosingElement => ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n));
  assert.deepEqual(opened.map((n) => n.tagName.getText()), ['img', 'span', 'div', 'a', 'Crest', 'button', 'Crest', 'span', 'LiveJoinDrawn']); // CARDS-01 (2026-12-21): ['div', 'a', 'span', 'button', 'span'] until then
  const attributes = nodes.filter(ts.isJsxAttribute);
  assert.deepEqual([...new Set(attributes.map((a) => a.name.getText()))].sort(), ['act', 'alt', 'className', 'disabled', 'href', 'message', 'onClick', 'onPress', 'role', 'src', 'type']); // CARDS-01 (2026-12-21): and the crest's src and alt, and LiveJoinDrawn's act, message and onPress — ['className', 'disabled', 'href', 'onClick', 'role', 'type'] until then
  assert.equal(nodes.filter(ts.isJsxSpreadAttribute).length, 0, 'nothing spread onto the markup');
  const classes = attributes.filter((a) => a.name.getText() === 'className').flatMap(classValuesOf).flatMap((value) => value.split(' '));
  assert.deepEqual([...new Set(classes)].sort(), ['ts-live-events__buttons', 'ts-live-events__crest', 'ts-live-summary__button', 'ts-live-summary__button--primary', 'ts-live-words__text'], 'the five classes alone'); // CARDS-01 (2026-12-21): the row's own and the crest's — ts-live-summary__buttons, the owner's panel's row, 'the four classes alone', until then
  assert.deepEqual(nodes.filter(ts.isJsxText).map((n) => n.getText()).filter((text) => text.trim() !== ''), [], 'no word typed in the markup');
  // NO WORD TYPED IN IT: every piece of text its code holds, a closed list — a directive, three modules, the route, fetch's options, kinds, types,
  // statuses, classes, an attribute's value and an href; none of them a word the visitor reads (CARDS-01, 2026-12-21: and the crest's module and class, the row's class — two modules until then).
  assert.deepEqual([...new Set(stringsOf(nodes))].sort(), [
    '', '/', '/api/operations/hosted-events/guests', '?event=', '@/lib/brandLockup', '@/lib/liveJoinAct', 'Content-Type', 'POST', 'application/json', 'boolean', 'button', 'failed', 'gone', 'leave', 'manual', 'message',
    'mine', 'move', 'object', 'opaqueredirect', 'react', 'read', 'same-origin', 'signed-out', 'status', 'string', 'ts-live-events__buttons', 'ts-live-events__crest', 'ts-live-summary__button', 'ts-live-summary__button ts-live-summary__button--primary',
    'ts-live-words__text', 'use client',
  ]); // CARDS-01 (2026-12-21): '@/lib/brandLockup', 'ts-live-events__buttons' and 'ts-live-events__crest' — and 'ts-live-summary__buttons', the owner's panel's row, until then
  // NAMED BY THE EVENTS ALONE: of every file under src but the tests, the button is named by the events' body and the button, the leaf by the events' leaf and the button, and
  // each importer imports it once. BLOG-01 (2026-12-20): the view named both and imported each once, the join section its own, until then.
  const sources = everyFileUnder('src').filter((file) => !file.startsWith(`${TESTS}/`) && /\.(?:[cm]?[jt]sx?)$/.test(file));
  assert.deepEqual(sources.filter((file) => code(file).includes('LiveJoinButton')), [BUTTON, PLACES_BODY], 'the button: its own file and the events’ body'); // BLOG-01 (2026-12-20): [BUTTON, VIEW], 'the button: its own file and the view', until then
  assert.deepEqual(sources.filter((file) => code(file).includes('liveJoinAct')), [BUTTON, PLACES_LEAF], 'the leaf: the button and the events’ leaf'); // BLOG-01 (2026-12-20): [BUTTON, VIEW], 'the leaf: the button and the view', until then
  const bodySpecs = specsOf(code(PLACES_BODY), PLACES_BODY); const leafSpecs = specsOf(code(PLACES_LEAF), PLACES_LEAF); // BLOG-01 (2026-12-20): `const viewSpecs = specsOf(code(VIEW), VIEW);` until then
  assert.deepEqual([count(bodySpecs.join('\n'), './LiveJoinButton'), count(leafSpecs.join('\n'), './liveJoinAct')], [1, 1]); // BLOG-01 (2026-12-20): the view's specs, './LiveJoinButton' and '@/lib/liveJoinAct' once each, until then

  // DRAWN BEFORE THE ROUTE ANSWERS (RUN — renderToStaticMarkup runs no effect, so no request): the mode's own button, disabled, its crest first (CARDS-01, 2026-12-21: in the card's own row, ts-live-events__buttons — no crest, in ts-live-summary__buttons, until then).
  const pending = await through(UNREACHED, async () => HOST_MODES.map((mode) => renderToStaticMarkup(React.createElement(LiveJoinButton, { eventId: 'ev-made-up', mode, closed: false, full: true }))));
  assert.deepEqual(pending.out, ['I’d come', 'I’m in', 'I’m in', 'Ask to come'].map((label) => `<div class="ts-live-events__buttons"><button type="button" class="ts-live-summary__button ts-live-summary__button--primary" disabled=""><img class="ts-live-events__crest" src="/brand/temple-stuart-crest-gold.png" alt=""/>${label}</button></div>`));
  assert.deepEqual([pending.asked, pending.logged], [[], []], 'nothing asked while drawn on the server');

  // THE CONSOLE'S LINE (RUN joinFailedWords): which request failed, and the status the route answered or that it never reached it — never the address.
  assert.deepEqual([joinFailedWords('read', 500), joinFailedWords('move', 409), joinFailedWords('read', null)], ['join button: the read failed — the guests’ route answered 500', 'join button: the move failed — the guests’ route answered 409', 'join button: the read failed — it never reached the guests’ route']);
  // THE READ (RUN): one GET of its own event's answer — the id in the address, encoded — with SAME alone.
  const EVENT_ID = 'ev-made-up/1 & 2';
  const READ_URL = `${GUESTS}?event=ev-made-up%2F1%20%26%202`;
  const READS: readonly (readonly [string, Response | typeof UNREACHED, JoinAnswer, readonly string[]])[] = [
    ['the middleware’s redirect', REDIRECTED, { kind: 'signed-out' }, []],
    ['401', answerOf(401, { error: 'Unauthorized' }), { kind: 'signed-out' }, []],
    ['404', answerOf(404, { error: 'Not found' }), { kind: 'gone' }, []],
    ['500', answerOf(500, { error: 'made up' }), { kind: 'failed' }, ['join button: the read failed — the guests’ route answered 500']],
    ['a 200 that is no JSON', answerOf(200), { kind: 'failed' }, ['join button: the read failed — the guests’ route answered 200']],
    ['a 200 that is not { hosting, status }', answerOf(200, { hosting: 'yes', status: 'in' }), { kind: 'failed' }, ['join button: the read failed — the guests’ route answered 200']],
    ['a request that never reached the route', UNREACHED, { kind: 'failed' }, ['join button: the read failed — it never reached the guests’ route']],
    ['a 200: hosting', answerOf(200, { hosting: true, status: null }), { kind: 'mine', hosting: true, status: null }, []],
    ['a 200: in', answerOf(200, { hosting: false, status: 'in' }), { kind: 'mine', hosting: false, status: 'in' }, []],
    ['a 200: no answer of their own', answerOf(200, { hosting: false, status: null }), { kind: 'mine', hosting: false, status: null }, []],
  ];
  for (const [name, answer, read, lines] of READS) {
    const ran = await through(answer, () => joinReadOf(EVENT_ID));
    assert.deepEqual(ran.out, read, `${name}: read as ${read.kind}`);
    assert.deepEqual(ran.asked, [{ url: READ_URL, init: { redirect: 'manual', credentials: 'same-origin' } }], `${name}: one GET, of its own event, with redirect manual and same-origin credentials`);
    assert.deepEqual(ran.logged, lines, `${name}: its line on the console`);
    for (const line of ran.logged) assert.doesNotMatch(line, /\/api\/|event=|ev-made-up/, `${name}: never the address`);
  }

  // THE MOVE (RUN): one POST of { event, move } — nothing else, no note — with SAME.
  const MESSAGE = 'Made-up message: that one is full';
  const MOVES: readonly (readonly [string, Response | typeof UNREACHED, Awaited<ReturnType<typeof joinMoveOf>>, readonly string[]])[] = [
    ['a 200: in', answerOf(200, { status: 'in', event: EVENT_ID }), { answer: { kind: 'mine', hosting: false, status: 'in' } }, []],
    ['a 200: applied', answerOf(200, { status: 'applied', event: EVENT_ID }), { answer: { kind: 'mine', hosting: false, status: 'applied' } }, []],
    ['the middleware’s redirect', REDIRECTED, { answer: { kind: 'signed-out' } }, []],
    ['401', answerOf(401, { error: 'Unauthorized' }), { answer: { kind: 'signed-out' } }, []],
    ['400', answerOf(400, { error: 'Validation', field: 'move', message: MESSAGE }), { message: MESSAGE }, []],
    ['409', answerOf(409, { error: 'Conflict', field: 'move', message: MESSAGE }), { message: MESSAGE }, []],
    ['429', answerOf(429, { error: 'Too many requests', message: MESSAGE }), { message: MESSAGE }, []],
    ['404', answerOf(404, { error: 'Not found' }), { answer: { kind: 'failed' } }, ['join button: the move failed — the guests’ route answered 404']],
    ['500', answerOf(500, { error: 'made up' }), { answer: { kind: 'failed' } }, ['join button: the move failed — the guests’ route answered 500']],
    ['a 409 with no message', answerOf(409, { error: 'Conflict' }), { answer: { kind: 'failed' } }, ['join button: the move failed — the guests’ route answered 409']],
    ['a 200 with no status', answerOf(200, { event: EVENT_ID }), { answer: { kind: 'failed' } }, ['join button: the move failed — the guests’ route answered 200']],
    ['a request that never reached the route', UNREACHED, { answer: { kind: 'failed' } }, ['join button: the move failed — it never reached the guests’ route']],
  ];
  for (const [name, answer, moved, lines] of MOVES) {
    const ran = await through(answer, () => joinMoveOf(EVENT_ID, 'join'));
    assert.deepEqual(ran.out, moved, name);
    assert.deepEqual(ran.logged, lines, `${name}: its line on the console`);
    for (const line of ran.logged) assert.doesNotMatch(line, /\/api\/|event=|ev-made-up/, `${name}: never the address`);
  }
  for (const move of GUEST_MOVES) {
    const ran = await through(answerOf(200, { status: 'in', event: EVENT_ID }), () => joinMoveOf(EVENT_ID, move));
    const asked = one(ran.asked, `${move}: one request`);
    assert.equal(asked.url, GUESTS, `${move}: the route, nothing in the address`);
    const { body, ...init } = asked.init ?? assert.fail(`${move}: asked with options`);
    assert.deepEqual(init, { redirect: 'manual', credentials: 'same-origin', method: 'POST', headers: { 'Content-Type': 'application/json' } }, `${move}: a POST of JSON, with SAME`);
    assert.equal(typeof body, 'string');
    const sent = JSON.parse(body as string) as Record<string, unknown>;
    assert.deepEqual(Object.keys(sent), ['event', 'move'], `${move}: { event, move } alone — no note`);
    assert.deepEqual(sent, { event: EVENT_ID, move });
  }
});

// ── T4 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

test('T4 THE PAGE (the view RENDERED, as host04.test.ts T5 renders it): each Join me entry — a card of the events’ Join me row, its band first (BLOG-01, 2026-12-20: an entry of the join section until then) — draws its Going line among its lines, then — after every line — the button row as the page draws it before the guests’ route answers (CARDS-01, 2026-12-21: its Spots / Going line, and the row first in its foot, the crest before the words; the page less its going lines and rows no longer held to main’s — PINS-01): the mode’s own button, disabled; each button handed its event’s four facts and nothing else; no count of those who asked, no id and nothing of a guest on the page; the Going lines and the rows taken away, main’s page with joins, byte for byte; a page with no hosted row main’s, byte for byte (BLOG-01, 2026-12-20: the pages as BLOG-01 draws them — main’s until then) (BLOG-02, 2026-12-20: as BLOG-02 draws them — the events hold every place on the plan, been or not, on a page with no hosted row too, and each chip wears data-live-join-mark — BLOG-01’s until then) (ITIN-01, 2026-12-20: as ITIN-01 draws them — the days section in the itinerary’s own words — BLOG-02’s until then); the hooks and the class census as blogLive01 P2-V7 and days03 S2 hold them (BLOG-02, 2026-12-20: and the JOIN mark’s hook)', async () => {
  const live = await readAt(READ_AT);
  const stop = stopOf(live);
  const html = markupOf(live);
  const page = readPage(html);
  const join = one(sectionsOf(page).filter((s) => s.attrs.id === 'live-picks'), 'events section'); // BLOG-01 (2026-12-20): the events, whose Join me row holds the joins — `s.attrs.id === 'live-join'`, 'join section', until then
  const items = elements(one(under(join, (e) => e.attrs['data-live-joins'] !== undefined), 'list of joins'));
  const entries = liveJoinsOf(stop).map(({ day, item }) => liveJoinItemOf(day, item));
  assert.equal(items.length, ENTRIES.length);
  // EACH ENTRY: its TYPE, its name and when, each its own line; its lines in the leaf's order, the going line once, after the invite and the RSVP by line where it has them; then its foot, last, its row first (CARDS-01, 2026-12-21: its head; the Going line right after Spots — after Who can come with no spots —; the row, last, until then).
  items.forEach((li, at) => {
    const [name, going, label] = ENTRIES[at];
    const kids = elements(li);
    assert.deepEqual([kids[0].tag, kids[0].attrs.class, ...kids.slice(1, 4).map((kid) => kid.attrs.class), textOf(one(under(kids[2], (e) => e.attrs.class === 'ts-live-words__name'), 'name'))], ['span', kids[0].attrs.class, 'ts-post-chip__kind', 'ts-live-events__title', 'ts-live-words__when', name], `${name}: its band, then its TYPE, its name and when, each its own line`); /* CARDS-01 (2026-12-21): kids[1] its head, 'ts-live-words__head', and its one <a> its name, until then */ assert.match(kids[0].attrs.class ?? '', /^ts-live-events__band( ts-post-ink--[\w-]+| ts-live-events__band--plain)$/, `${name}: its band`); // BLOG-01 (2026-12-20): its TYPE's band first, then its head — `[kids[0].tag, kids[0].attrs.class, textOf(one(under(kids[0], …)))]`, its head first, until then
    const lines = kids.slice(4, -1); // CARDS-01 (2026-12-21): after the band, the TYPE, the name and when — kids.slice(2, -1), after the band and the head, until then // BLOG-01 (2026-12-20): after the band and the head — kids.slice(1, -1) until then
    const keys = lines.map((line) => line.attrs['data-live-join-line']);
    assert.deepEqual(keys, entries[at].lines.map((line) => line.key), `${name}: its lines`);
    assert.equal(keys.indexOf('going'), keys.includes('rsvpBy') ? keys.indexOf('rsvpBy') + 1 : keys.includes('invite') ? keys.indexOf('invite') + 1 : 0, `${name}: Spots / Going right after RSVP by, else after the invite, else first`); // CARDS-01 (2026-12-21): keys.indexOf(keys.includes('spots') ? 'spots' : 'mode') + 1 — Going right after Spots, else after Who can come — until then
    assert.deepEqual(drawnOf(one(lines.filter((line) => line.attrs['data-live-join-line'] === 'going'), 'going line')), ['div', { 'data-live-join-line': 'going' }, [['p', { class: 'ts-live-words__label' }, ['Spots / Going']], ['p', { class: 'ts-live-words__text' }, [going]]]], `${name}: its Spots / Going line`); // CARDS-01 (2026-12-21): ['Going'] until then
    assert.deepEqual([kids[kids.length - 1].tag, kids[kids.length - 1].attrs.class, drawnOf(elements(kids[kids.length - 1])[0])], ['div', 'ts-live-events__foot', pendingRow(label)], `${name}: then its foot, its button row first — the mode’s own button, disabled`); // CARDS-01 (2026-12-21): its foot, last — the row itself, drawnOf(kids[kids.length - 1]), until then
  });
  // EACH BUTTON IS HANDED its event's four facts — its id, its mode, closed and full, as the read handed them — and nothing else of it: what
  // reaches the browser in the page's own data. None of it is in the markup.
  const handed = (one(handedTo(LiveStopView(propsOf(live)), LivePlaces), 'the events’ body').joins as readonly { facts: JoinFacts }[]).map((join) => join.facts); assert.equal(count(code(PLACES_BODY), '<LiveJoinButton {...join.facts} />'), 1, 'the body hands each Join me card’s button its facts alone'); // BLOG-01 (2026-12-20): the view hands the events' body each join with its facts, and the body each button the join's facts — `handedTo(LiveStopView(propsOf(live)), LiveJoinButton)`, the view's own buttons, until then
  assert.deepEqual(handed, ENTRIES.map(([, , , facts]) => facts));
  for (const props of handed) assert.deepEqual(Object.keys(props), ['eventId', 'mode', 'closed', 'full']);
  // NOTHING OF A GUEST, no id, no address, no instant of an event on the page.
  for (const event of EVENTS) {
    for (const hidden of [event.id, event.step_id, event.occurrence_at.toISOString(), ...(event.rsvp_by === null ? [] : [event.rsvp_by.toISOString()]), ...event.guests.flatMap((guest) => [guest.id, guest.user_id])]) assert.ok(!html.includes(hidden), `${hidden} is not on the page`);
  }
  for (const hidden of [GUEST_NOTE, DECIDED, JOINED, CHANGED]) assert.ok(!html.includes(hidden), `${hidden} is not on the page`);
  assert.doesNotMatch(html, /guest|asked/i);
  // THOSE WHO ASKED ARE NEVER DRAWN: the page with them is the page without them, byte for byte; with no guest at all, only the Going lines differ.
  assert.equal(markupOf(await readAt(READ_AT, NO_APPLIED)), html, 'those who asked change nothing on the page');
  const GOING_TEXT = /(<div data-live-join-line="going"><p class="ts-live-words__label">Spots \/ Going<\/p><p class="ts-live-words__text">)([^<]*)(<\/p><\/div>)/g; // CARDS-01 (2026-12-21): labelled Spots / Going — Going until then
  const bare = markupOf(await readAt(READ_AT, NO_GUEST));
  assert.deepEqual([...bare.matchAll(GOING_TEXT)].map((m) => m[2]), ['No one yet', 'No one yet · 4 left', 'No one yet', 'No one yet · 6 left', 'No one yet · 1 left', 'No one yet', 'No one yet · 3 left', 'No one yet · 2 left']);
  assert.equal(bare.replace(GOING_TEXT, '$1$3'), html.replace(GOING_TEXT, '$1$3'), 'with no guest, the page says otherwise in its Going lines alone');
  // THE GOING LINES AND THE ROWS, one an entry. CARDS-01 (2026-12-21): taken away, the page was main's page with joins, byte for byte, by MAIN_PAGE_JOINS —
  // that pin removed (PINS-01: CARDS-01 redrew the rest of each card, its head, its other lines and its foot, in lines HOST-05c never wrote).
  const GOING_LINE = /<div data-live-join-line="going"><p class="ts-live-words__label">Spots \/ Going<\/p><p class="ts-live-words__text">[^<]*<\/p><\/div>/g; // CARDS-01 (2026-12-21): labelled Spots / Going — Going until then
  const ROW = /<div class="ts-live-events__buttons"><button type="button" class="ts-live-summary__button ts-live-summary__button--primary" disabled=""><img class="ts-live-events__crest" src="\/brand\/temple-stuart-crest-gold.png" alt=""\/>[^<]*<\/button><\/div>/g; // CARDS-01 (2026-12-21): the card's own row, the crest before the words — in ts-live-summary__buttons, no crest, until then
  assert.deepEqual([[...html.matchAll(GOING_LINE)].length, [...html.matchAll(ROW)].length], [ENTRIES.length, ENTRIES.length]);
  // CARDS-01 (2026-12-21): `asMain`, the page less its going lines and rows, held to MAIN_PAGE_JOINS — removed (PINS-01: a page of lines HOST-05c never wrote)
  // A PAGE WITH NO HOSTED ROW is main's, byte for byte: this file's stop with no event, and the live tests' made-up trip, ahead and lived.
  for (const [what, markup, drawn] of [['this stop, no event', markupOf(await readAt(READ_AT, [])), MAIN_PAGE_NO_EVENT], ['the trip, three days before', markupOf(await liveOf(TRIP)), MAIN_PAGE_TRIP], ['the trip, lived', markupOf(await liveOf(LIVED, DURING)), MAIN_PAGE_LIVED]] as const) {
    assert.ok(!markup.includes('live-join') && !markup.includes('ts-live-events__buttons'), `${what}: no join, no button`); // CARDS-01 (2026-12-21): a button's row is ts-live-events__buttons — ts-live-summary__buttons until then
    assert.deepEqual([sha256(markup), markup.length], drawn, `${what}: main’s, byte for byte`);
  }
  // THE HOOKS: blogLive01 P2-V7's closed list and the join section's three (HOST-04) — the button adds none; no row holds a data- or a style attribute.
  const P2_V7_HOOKS = ['data-live-day', 'data-live-pick', 'data-live-stop', 'data-live-stop-state', 'data-live-summary', 'data-live-word', 'data-live-word-line', 'data-trip-post-section'];
  const all = under(page, () => true);
  const hooks = [...new Set(all.flatMap((e) => Object.keys(e.attrs).filter((name) => name.startsWith('data-'))))].sort();
  assert.deepEqual(hooks.filter((hook) => !P2_V7_HOOKS.includes(hook)), ['data-live-join', 'data-live-join-line', 'data-live-join-mark', 'data-live-joins'], 'no hook but P2-V7’s, the section’s and the JOIN mark’s'); // BLOG-02 (2026-12-20): and the JOIN mark's, on a day's chip, which opens Join me — the section's three, 'no hook but P2-V7’s and the section’s', until then
  const rows = under(page, (e) => classesOf(e).includes('ts-live-events__buttons')); // CARDS-01 (2026-12-21): the card's own row — ts-live-summary__buttons until then
  assert.equal(rows.length, ENTRIES.length, 'a row an entry, and no other');
  for (const row of rows) for (const el of [row, ...under(row, () => true)]) assert.deepEqual(Object.keys(el.attrs).filter((name) => name.startsWith('data-') || name === 'style'), [], 'no data- or style attribute in a row');
  // THE CENSUS (days03 S2): every class the page wears is ruled — by the trip post's port or the live block; a row wears the page's own button classes.
  const css = code(GLOBALS);
  const port = css.slice(css.indexOf('.ts-post {'), css.indexOf('.ts-about {'));
  const portRuled = new Set([...port.matchAll(/\.(ts-post[\w-]*)/g)].map((m) => m[1]));
  const liveRuled = new Set([...liveBlock().matchAll(/\.(ts-live[\w-]*)/g)].map((m) => m[1]));
  assert.ok(portRuled.size > 100 && liveRuled.size > 15, `the two lists were read (${portRuled.size}, ${liveRuled.size})`);
  assert.deepEqual([...new Set(all.flatMap(classesOf))].filter((cls) => !portRuled.has(cls) && !liveRuled.has(cls)).sort(), ['lucide', 'lucide-map-pin'], 'every class worn is ruled — but the two lucide-react’s pin wears, its own, which no rule names'); // CARDS-01 (2026-12-21): a Join me card's map pin is lucide-react's MapPin — [] until then
  assert.deepEqual([...new Set(rows.flatMap((row) => [row, ...under(row, () => true)]).flatMap(classesOf))].sort(), ['ts-live-events__buttons', 'ts-live-events__crest', 'ts-live-summary__button', 'ts-live-summary__button--primary']); // CARDS-01 (2026-12-21): the row's own class and the crest's — ['ts-live-summary__button', 'ts-live-summary__button--primary', 'ts-live-summary__buttons'] until then
  for (const cls of ['ts-live-events__buttons', 'ts-live-events__crest', 'ts-live-summary__button', 'ts-live-summary__button--primary', 'ts-live-words__text']) assert.ok(liveRuled.has(cls), `${cls}: ruled by the live block`); // CARDS-01 (2026-12-21): the row's own and the crest's — 'ts-live-summary__buttons' until then
});

// ── T5 · THE BARS' STYLE ─────────────────────────────────────────────────────────────────────────────────────────

test('T5 THE BARS’ STYLE: on :259, the bar rule gains `min-width: 0; overflow-wrap: anywhere;` and the hour’s label `padding-right: 6px; box-sizing: border-box;`, each with its dated note inside its braces — both rules as written; the live block holds its 83 rules, none added (BLOG-01, 2026-12-20: 80 — the events’ twenty-nine for the picks’ five; 56 until then) (BLOG-02, 2026-12-20: 83 — the events’ head, total and tag; 80 until then) (CARDS-01, 2026-12-21: that count, and the sheet main’s but for :259, removed — PINS-01); every other byte of the stylesheet main’s (BLOG-01, 2026-12-20: as BLOG-01 leaves it) (BLOG-02, 2026-12-20: as BLOG-02 leaves it)', () => {
  const rules = rulesOf(liveBlock());
  // CARDS-01 (2026-12-21): the live block's rule count, 83, 'no rule added' — removed (PINS-01: CARDS-01 added a Join me card's rules on :248, a line HOST-05c never wrote) // BLOG-02 (2026-12-20): 83 — the events' head, its total and a card's Coming up tag; 80 until then // BLOG-01 (2026-12-20): 80 — the events' twenty-nine on the lines of the picks' five, which went; 56 until then
  const ruleOf = (selector: string) => one(rules.filter((rule) => rule.media === '' && rule.selector === selector), selector);
  assert.deepEqual(ruleOf('.ts-live .ts-live-bars__hour span').decls, ['display: block', 'width: var(--ts-live-hours)', 'text-align: right', 'transform: translateY(-50%)', 'padding-right: 6px', 'box-sizing: border-box']);
  assert.deepEqual(ruleOf('.ts-live .ts-live-bars .ts-live-bars__bar').decls, ['position: relative', 'z-index: 1', 'margin: 2px 0 3px', 'padding: 9px 14px 11px 19px', 'border-top: 0', 'border-radius: 12px', 'background-image: linear-gradient(rgb(var(--ts-fs-white) / 0.85), rgb(var(--ts-fs-white) / 0.85))', 'background-position: 5px 0', 'background-repeat: no-repeat', 'min-width: 0', 'overflow-wrap: anywhere']);
  // EACH ADDITION ONCE, on :259; and the stylesheet keeps its 2,196 lines. CARDS-01 (2026-12-21): taken away, the stylesheet was main's, byte for byte, by
  // MAIN_GLOBALS — that pin removed (PINS-01: CARDS-01 changed :248, a line HOST-05c never wrote).
  const css = whole(GLOBALS);
  assert.deepEqual(ADDED_CSS.map((added) => [count(css, added), linesOf(GLOBALS).findIndex((line) => line.includes(added)) + 1]), [[1, 259], [1, 259]]);
  assert.equal(linesOf(GLOBALS).length, 2196);
});

// ── T6 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

test('T6 NOTHING ELSE MOVED: the guests’ route, the middleware, the schema and the law byte for byte main’s; every file under src but the tests folder, the two added and the three changed, byte for byte main’s — the three keep their lengths in lines; the tests folder main’s names and this file, main’s files byte for byte but the nine whose pins HOST-05c re-points; no migration', () => {
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file}: main’s, byte for byte`);
  // PINS-01 (2026-12-20): every other file under src by its count and one hash, with the two added and the three changed set apart from it on file — a snapshot of main; removed
  assert.deepEqual(CHANGED_FILES.filter((file) => file !== LEAF).map((file) => [file, linesOf(file).length]), [[GLOBALS, 2196], [VIEW, 322]], 'every addition joins a line that stands'); // CARDS-01 (2026-12-21): [LEAF, 79] removed — the leaf's length moved with lines HOST-05c never wrote, who can come in a sentence a mode (HOST-04's), gone (PINS-01)
  // PINS-01 (2026-12-20): every other name in the tests folder by its count and one hash, with this file set apart from it on file — a snapshot of main; removed
  // PINS-01 (2026-12-20): the nine test files HOST-05c re-pointed, set apart on file, and every other file of the tests folder by its count and one hash — another test file's bytes and a snapshot of main; removed
  // PINS-01 (2026-12-20): the migrations list's count, its hash and its newest (no migration) — a snapshot of main; removed
});
