/**
 * HOST-04 (2026-12-18): A HOSTED ROW'S INVITATION IS PUBLIC ON ITS TRIP PAGE. The one read hands, for a row its stop's page holds
 * already and which holds a hosted event still ahead, that event's own five — its mode, its spots, its time to answer by as a date and a clock
 * of the row's own zone, whether that time has gone by, and its invite as held — and nothing else of it; the stop page draws them in a
 * first section, only where the stop holds one.
 *   T1 THE CLOCK · T2 WHAT IS HANDED · T3 THE JOINS · T4 THE WORDS · T5 THE PAGE · T6 BY CONTENT · T7 NOTHING ELSE MOVED.
 * T1 RUNS the hosting rules' clock (hostedEvents.ts hostedTimeOf) and the state over a made-up grid. T2 and T3 RUN the pure reader
 * (liveStops.ts liveStopsOf, liveJoinsOf) over sheets the Time sheet's own answer builds (ledgerAnswer.ts taskLedgerAnswerOf, driven over
 * the live tests' stand-in client — liveStopFixture.ts), so every row read is a row the sheet really builds, its hosted event joined to it
 * by the sheet's own rule. T4 RUNS the section's words (liveJoinWords.ts liveJoinItemOf). T5 RENDERS the view (renderToStaticMarkup, as
 * blogLive01.test.ts does) and reads the markup whole, tag by tag — and, where the stop holds no join, holds the page to main's own, by
 * hashes typed from main. T6 and T7 are held by content.
 * No database, no browser, no network, no clock. Every place, vendor, plan, invite, id, day, zone, clock and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { FLIGHT, OWNER, PASS, STAY, TRIP, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { PLANNED_WORD, WENT_WORD, type LedgerSheetRow } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD, instantOf } from '../operations/stopRecord';
import { HOSTED_STATES, HOSTED_TIMES, HOST_MODES, HOST_WORDS, STATE_WORDS, hostedStateOf, hostedTimeOf, type HostMode, type HostedEvent, type HostedGuest, type HostedState, type HostedTime } from '../operations/hostedEvents';
import { LIVE_STOP_FACTS, LIVE_STOP_SAID, LiveStopsError, liveDayItemsOf, liveJoinsOf, livePasses, liveStopsOf, type LiveDayItem, type LiveStop, type LiveStopHost, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_EVENTS_JOIN, LIVE_SECTION_KEYS, LiveStopWordsError, liveSectionWords, liveStopsAround, liveWordItemOf } from '../liveStopWords'; // BLOG-01 (2026-12-20): and the events' Join me word
import { LIVE_JOIN_LABELS, LIVE_JOIN_LINE_KEYS, LiveJoinWordsError, liveJoinCostWords, liveJoinItemOf, type LiveJoinItem } from '../liveJoinWords'; // CARDS-01 (2026-12-21): and LIVE_JOIN_MODE_WORDS, who can come in a sentence a mode — gone — until then
import { MapPin } from 'lucide-react'; // CARDS-01 (2026-12-21): the pin a card draws before a vendor's name, rendered as the card renders it
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React });

const HOSTED = 'src/lib/operations/hostedEvents.ts';
const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const LEAF = 'src/lib/liveJoinWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const LOAD = 'src/lib/liveStopsLoad.ts';
const READ = 'src/lib/liveStopsRead.ts';
const GLOBALS = 'src/app/globals.css'; const PLACES_LEAF = 'src/lib/livePlaces.ts'; // BLOG-01 (2026-12-20): the events' leaf, which asks the joins now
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

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the stay at Port Lark, 2027-03-04 → 2027-03-13, its flight in the day before and
// its pass — and ten made-up plans of this file's. Every clock is UTC but the swim's: its plan runs on FAR, UTC+5:45 the year round, so
// 06:30 there is 00:45Z, and its time to answer by — Thursday 19:00Z — is Friday 00:45 on its own clock: another date and another clock
// than UTC's. Each instant below is worked out by hand.

const FAR = 'Asia/Kathmandu';
/** A day row on FAR's clock — hosted: RSVP, six spots, a time to answer by, an invite with spaces at both ends and a line break. */
const SWIM: Plan = { id: 'swim', kind: 'Sunrise Swim', account: '9960', day: '2027-03-06', start: '06:30', minutes: 60, dollars: 18 };
/** A day row with a vendor and no budget — hosted: Apply, four spots, a time to answer by, no invite. */
const SUPPER: Plan = { id: 'supper', kind: 'Supper Club', account: '9500', day: '2027-03-06', start: '19:00', minutes: 120, dollars: null, vendor: { name: 'Tin Roof Bar', why: 'the only kitchen open late' } };
/** A COST row — ground transport — at 08:15: hosted, Open. */
const FERRY: Plan = { id: 'ferry', kind: 'Harbor Ferry', account: '9600', day: '2027-03-05', start: '08:15', minutes: 45, dollars: 12 };
/** A day row at the ferry's own clock, its budget 0 — hosted: an idea, its invite white space alone. */
const WALK: Plan = { id: 'walk', kind: 'Tide Walk', account: '9960', day: '2027-03-05', start: '08:15', minutes: 60, dollars: 0 };
/** A day row that WENT, and one that was SKIPPED — each holds an event still. */
const BRUNCH: Plan = { id: 'brunch', kind: 'Brunch', account: '9500', day: '2027-03-04', start: '10:00', minutes: 90, dollars: 10, record: { outcome: 'done', cents: 1250 } };
const OUTING: Plan = { id: 'outing', kind: 'Outing', account: '9960', day: '2027-03-04', start: '13:00', minutes: 120, dollars: 25, record: { outcome: 'skipped' } };
/** A day row that hosts nothing. */
const MARKET: Plan = { id: 'market', kind: 'Night Market', account: '9500', day: '2027-03-07', start: '20:00', minutes: 90, dollars: 9 };
/** Three rows that are on no page, each holding an event: a Homebase row, a row of the shop's book, and a row with no place. */
const YOGA: Plan = { id: 'yoga', kind: 'Roof Yoga', account: '6150', day: '2027-03-07', start: '07:00', minutes: 60, dollars: 5, location: 'homebase' };
const TALK: Plan = { id: 'talk', kind: 'Shop Talk', account: '9500', day: '2027-03-07', start: '11:00', minutes: 60, dollars: 30, entity: 'B' };
const DIVE: Plan = { id: 'dive', kind: 'Drift Dive', account: '9960', day: '2027-03-07', start: '14:00', minutes: 60, dollars: 40, place: null };
const PLANS: readonly Plan[] = [FLIGHT, STAY, PASS, SWIM, SUPPER, FERRY, WALK, BRUNCH, OUTING, MARKET, YOGA, TALK, DIVE];

/** A hosted event as its table holds it: on its plan's one line, at that line's own instant. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly { readonly status: string }[] } // HOST-05a (2026-12-19): and its guests, each its status alone, as the one read selects them and Prisma hands the relation — the eight columns alone until then
const eventOf = (plan: Plan, at: string, mode: HostMode, spots: number | null, rsvpBy: string | null, invite: string | null): DbEvent => ({ id: `ev-${plan.id}`, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(at), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite, guests: [] }); // HOST-05a (2026-12-19): no guest — these tests are not about guests (host05a.test.ts is); `invite })` until then

/** 06:30 on the swim's own clock (UTC+5:45), and its time to answer by: Thursday 19:00Z, which is Friday 00:45 there. */
const SWIM_AT = '2027-03-06T00:45:00.000Z';
const SWIM_BY = '2027-03-04T19:00:00.000Z';
const SUPPER_AT = '2027-03-06T19:00:00.000Z';
const SUPPER_BY = '2027-03-06T12:00:00.000Z';
/** As typed: two spaces before, a line break inside, two spaces after — none of it the page's to trim. */
const SWIM_INVITE = '  Bring a towel.\n  We meet at the old slip.  ';
/** Characters a page must escape, never read as markup. */
const FERRY_INVITE = 'Ride over with me <made up> & "quoted"';
const BLANK_INVITE = '   ';
const STAY_INVITE = 'Share the bunk room (made up)';
const PASS_INVITE = 'Three days on the reef (made up)';
const FLIGHT_INVITE = 'Fly in with me (made up)';
/** BLOG-04 (2026-12-21): the brunch's invite, as EVENTS types it — its row went, and it hands its event now. */ const BRUNCH_INVITE = 'Noodles first (made up)';
const EVENTS: readonly DbEvent[] = [
  eventOf(FLIGHT, '2027-03-03T09:00:00.000Z', 'open', null, null, FLIGHT_INVITE),
  eventOf(STAY, '2027-03-04T15:00:00.000Z', 'open', null, null, STAY_INVITE),
  eventOf(PASS, '2027-03-05T08:00:00.000Z', 'idea', null, null, PASS_INVITE),
  eventOf(SWIM, SWIM_AT, 'rsvp', 6, SWIM_BY, SWIM_INVITE),
  eventOf(SUPPER, SUPPER_AT, 'apply', 4, SUPPER_BY, null),
  eventOf(FERRY, '2027-03-05T08:15:00.000Z', 'open', null, null, FERRY_INVITE),
  eventOf(WALK, '2027-03-05T08:15:00.000Z', 'idea', null, null, BLANK_INVITE),
  eventOf(BRUNCH, '2027-03-04T10:00:00.000Z', 'open', null, null, 'Noodles first (made up)'),
  eventOf(OUTING, '2027-03-04T13:00:00.000Z', 'rsvp', 3, '2027-03-04T09:00:00.000Z', 'An outing (made up)'),
  eventOf(YOGA, '2027-03-07T07:00:00.000Z', 'open', null, null, 'Yoga on the roof (made up)'),
  eventOf(TALK, '2027-03-07T11:00:00.000Z', 'open', null, null, 'Talk shop (made up)'),
  eventOf(DIVE, '2027-03-07T14:00:00.000Z', 'open', null, null, 'A dive with no place (made up)'),
];

/** Three days before the stay: every event is ahead. */
const BEFORE_ALL = '2027-03-01T08:00:00.000Z';
/** The swim's last open instant is its time to answer by; one millisecond on, its RSVPs are closed. */
const SWIM_CLOSED = '2027-03-04T19:00:00.001Z';
/** The supper's own instant — the last hosted instant of the stop: nothing is ahead from here on. */
const NONE_AHEAD = SUPPER_AT;
const plusMs = (instant: string, ms: number): string => new Date(new Date(instant).getTime() + ms).toISOString();

/** The tables the stand-in client answers from: the fixture's own for these plans, the swim's plan on FAR, and the hosted events handed in. */
const tablesWith = (plans: readonly Plan[], events: readonly DbEvent[]) => {
  const base = tablesOf(plans);
  return { ...base, operations_routines: (base.operations_routines as readonly { readonly id: string }[]).map((routine) => (routine.id === SWIM.id ? { ...routine, timezone: FAR } : routine)), operations_hosted_events: events };
};
/** THE ONE READ, as liveStopsRead.ts makes it — the sheet's span, the sheet's answer, the pure reader — at one instant: the sheet's now, today (its UTC day) and readAt are one clock. The typed log is the fixture's made-up one. */
async function readAt(now: string, events: readonly DbEvent[] = EVENTS, plans: readonly Plan[] = PLANS): Promise<{ sheet: readonly LedgerSheetRow[]; live: LiveStopsAnswer }> {
  const db = standIn(tablesWith(plans, events));
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return { sheet: answer.sheet, live: liveStopsOf(answer.sheet, TYPED, { today, readAt: now }) };
}
/** A stop's page as the route draws its body (blogLive01.test.ts markupOf): the answer's one stop, read when the answer was. */
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null }));

// ── WHAT A STOP HANDS, READ ──────────────────────────────────────────────────────────────────────────────────────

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
const ELEVEN = ['id', 'mode', 'spots', 'going', 'applied', 'spotsLeft', 'full', 'rsvpBy', 'closed', 'invite', 'past']; // BLOG-04 (2026-12-21): and `past`, whether it already happened, the last — TEN, the ten, until then // HOST-05a (2026-12-19): a handed event's ten, in order — its id, going, applied, spots left and full joined the five; `const FIVE = ['mode', 'spots', 'rsvpBy', 'closed', 'invite'];` until then
const TWENTY_ONE = ['day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars', 'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what'];
const FOUR_SAID = ['booking', 'stay', 'inDay', 'host'];
const open = (id: string, invite: string | null): LiveStopHost => ({ id, mode: 'open', spots: null, going: 0, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite, past: false }); // BLOG-04 (2026-12-21): and `past` — false, an event still ahead (one gone by is `{ ...open(…), past: true }`) // HOST-05a (2026-12-19): and the event's id (first), its guests counted (none here), spots left (none: no spots) and full (never, with no spots) — `(invite) => ({ mode: 'open', spots: null, rsvpBy: null, closed: false, invite })` until then
const idea = (id: string, invite: string | null): LiveStopHost => ({ id, mode: 'idea', spots: null, going: 0, applied: 0, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite, past: false }); // BLOG-04 (2026-12-21): and `past` — false, an event still ahead (one gone by is `{ ...idea(…), past: true }`) // HOST-05a (2026-12-19): as `open` — the five and `(invite) =>` until then
/** The swim's ten while it is open, and the supper's (HOST-05a, 2026-12-19: their five until then) — no guest of either, so every spot is left. */
const SWIM_HOST: LiveStopHost = { id: 'ev-swim', mode: 'rsvp', spots: 6, going: 0, applied: 0, spotsLeft: 6, full: false, rsvpBy: { date: '2027-03-05', time: '00:45' }, closed: false, invite: SWIM_INVITE, past: false }; // BLOG-04 (2026-12-21): and `past`, false — ahead
const SUPPER_HOST: LiveStopHost = { id: 'ev-supper', mode: 'apply', spots: 4, going: 0, applied: 0, spotsLeft: 4, full: false, rsvpBy: { date: '2027-03-06', time: '12:00' }, closed: false, invite: null, past: false }; // BLOG-04 (2026-12-21): and `past`, false — ahead // HOST-05a (2026-12-19): each with its event's id, its guests counted, spots left and full — the five until then

// ── A RENDERED PAGE, READ ────────────────────────────────────────────────────────────────────────────────────────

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
const only = (els: El[], what: string): El => { assert.equal(els.length, 1, `one ${what}`); return els[0]; };
const sectionsOf = (page: El): El[] => under(page, (e) => e.tag === 'section' && e.attrs.class !== undefined && e.attrs.class.split(' ').includes('ts-post-section'));
const tabsOf = (page: El): [string, string][] => under(page, (e) => e.tag === 'a' && e.attrs.class !== undefined && e.attrs.class.split(' ').includes('ts-post-tab')).map((a) => [a.attrs.href, textOf(a)]);
/** An element as its tag, its attributes and what it holds — nothing set aside, so a stray node or attribute fails. */
type Drawn = [string, Readonly<Record<string, string>>, (Drawn | string)[]];
const drawnOf = (el: El): Drawn => [el.tag, el.attrs, el.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid)))];
/** A join's entry as the section must draw it: the journal's own item markup, the name a link that opens the journal on the entry's day. CARDS-01 (2026-12-21): its TYPE, its name — the pin before it where its row holds a vendor (`map`, the pin's href) — and when, each its own line; its lines; then its foot: its row, the crest before the button's words, and its Instagram bubble where its row holds a tag (`tag`) — its head on one line (its TYPE, its name, when and its mode) and its button row after its lines, until then. */
const entryOf = (join: LiveJoinItem, band: string, map: string | null, tag: string | null): Drawn => ['li', { class: 'ts-live-events__card', 'data-live-join': join.date }, [['span', { class: band, 'aria-hidden': 'true' }, []], // BLOG-01 (2026-12-20): a card of the events' Join me row, its TYPE's band first — `(join: LiveJoinItem): Drawn => ['li', { class: 'ts-live-words__item', 'data-live-join': join.date }, [` until then
  ['p', { class: 'ts-post-chip__kind' }, [join.kind]], // CARDS-01 (2026-12-21): each its own line — ['p', { class: 'ts-live-words__head' }, [ the TYPE, the name's link, when and ['span', { class: 'ts-live-words__state' }, [join.mode]] ]] until then
  ['p', { class: 'ts-live-events__title' }, [...(map === null ? [] : [['a', { href: map, class: 'ts-live-events__pin', target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open in Google Maps' }, [PIN]]] as Drawn[]), ['a', { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': join.date }, [join.name]]]],
  ['p', { class: 'ts-live-words__when' }, [join.when]],
  ...join.lines.map((line): Drawn => ['div', { 'data-live-join-line': line.key }, [['p', { class: 'ts-live-words__label' }, [line.label]], ['p', { class: 'ts-live-words__text' }, [line.text]]]]), ['div', { class: 'ts-live-events__foot' }, [['div', { class: 'ts-live-events__buttons' }, [['button', { type: 'button', class: 'ts-live-summary__button ts-live-summary__button--primary', disabled: '' }, [['img', { class: 'ts-live-events__crest', src: '/brand/temple-stuart-crest-gold.png', alt: '' }, []], PENDING_BUTTON[join.mode] ?? assert.fail(`${join.mode}: a mode with a button`)]]]], ...(tag === null ? [] : [['a', { href: `https://www.instagram.com/${tag}/`, class: 'ts-live-events__instagram', target: '_blank', rel: 'noopener noreferrer' }, [['span', { class: 'ts-live-events__instagram-mark', 'aria-hidden': 'true' }, []], ['span', { class: 'ts-live-events__instagram-tag' }, [`@${tag}`]]]]] as Drawn[])]], // CARDS-01 (2026-12-21): its foot — its row, the crest left of the button's words, then its bubble where its row holds a tag — ['div', { class: 'ts-live-summary__buttons' }, [['button', …, [the mode's own words]]]], no crest, until then // HOST-05c (2026-12-20): and, after its lines, its button row as the page draws it before the guests' route answers — the mode's own button, disabled; its lines alone until then
]];
/** HOST-05c (2026-12-20): an entry's button before the guests' route answers — the mode's own, by the mode's chip; set on the blank line that stood here. */ const PENDING_BUTTON: Readonly<Record<string, string>> = { Idea: 'I’d come', Open: 'I’m in', RSVP: 'I’m in', Apply: 'Ask to come' };
/** CARDS-01 (2026-12-21): the pin's mark — lucide-react's MapPin, as the card renders it (16px, aria-hidden). */ const PIN: Drawn = drawnOf(elements(readPage(renderToStaticMarkup(React.createElement(MapPin, { size: 16, 'aria-hidden': 'true' }))))[0]);
// ── WHAT MAIN HOLDS (34a21f6e) ───────────────────────────────────────────────────────────────────────────────────

/** The stop's page as MAIN draws it, as [sha256, length] — worked out on main's own tree over the same made-up sheet: with no hosted event at all, read three days before the stay; and with every event above, read at the last hosted instant, when none is ahead. Main hands nothing of an event, so its page with the events is its page with none. */
const MAIN_PAGE_NO_EVENT: readonly [string, number] = ['aa40ab3fe9268d807cd377d3eab129e475dcb1df5aad6f5a269be53a580b665f', 19516]; // ITIN-01 (2026-12-20): the page as ITIN-01 draws it — the days section in the itinerary's own words, its tab, its label, its small heading, its title and its line, every other byte BLOG-01's; ['792502807bc604cda18a943241a9285dfc3a74fa6e5dfcf3813e481753b39194', 19538] until then // BLOG-02 (2026-12-20): a page less its events (T5's lessEvents) — the events hold the stop's places now, been or not, with no hosted event too — the page whole until then // BLOG-01 (2026-12-20): the page as BLOG-01 draws it, its day lists put back as main drew them — no place been and no join, so no events where the picks stood, and the days before the costs; ['bf29dc67e40c1c984dc19f9ea8a8bda2a7230c2ab378c6d4832da6cbf34585ba', 20258], main's, until then
const MAIN_PAGE_NONE_AHEAD: readonly [string, number] = ['64b491c5a155647109dd140a20049151b48edd46d711b05888566c7b8c8cdeee', 19292]; /** ITIN-01 (2026-12-20): as ITIN-01 draws it, as MAIN_PAGE_NO_EVENT is — ['12bd55e20c005ec9380faa0f2ef5760478c2d921ec94b687abcf143394d74fd9', 19314] until then. */ /** BLOG-02 (2026-12-20): a page less its events, as MAIN_PAGE_NO_EVENT is — the page whole until then. */ /** BLOG-01 (2026-12-20): as BLOG-01 draws it, as MAIN_PAGE_NO_EVENT is — ['c78dee966a0aa3b1f355db6797fdc0eacd9f2e86805552d3a78e297cadf50887', 20034], main's, until then. */ /** DAYCAL-01 (2026-12-19): A DAY'S LIST AS MAIN DREW IT (LiveStopJournal.tsx :125–:131 on main): its items one under another, each its head and its lines in the journal's own words (liveWordItemOf), every word escaped as a text child is — and a page with each of its day lists put back so. The open day's items are bars on its hours now, so a page differs from main's in those lists alone: put back, it is main's, byte for byte, and the two hashes above stand as typed from main. */ const asText = (said: string): string => said.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;'); const mainDayList = (stop: LiveStop, day: LiveStop['days'][number]): string => `<ol class="ts-live-words">${liveDayItemsOf(stop, day).map(liveWordItemOf).map((item) => `<li class="ts-live-words__item" data-live-word="true"><p class="ts-live-words__head"><span class="ts-post-chip__kind">${asText(item.kind)}</span><span class="ts-live-words__name">${asText(item.name)}</span>${item.when === null ? '' : `<span class="ts-live-words__when">${asText(item.when)}</span>`}${item.state === null ? '' : `<span class="ts-live-words__state">${asText(item.state)}</span>`}</p>${item.lines.map((line) => `<div data-live-word-line="${line.key}"><p class="ts-live-words__label">${asText(line.label)}</p><p class="ts-live-words__text">${asText(line.text)}</p></div>`).join('')}</li>`).join('')}</ol>`; const DAY_LIST = /<ol class="ts-live-words ts-live-bars" style="[^"]*">[\s\S]*?<\/ol>/g; const asMainDrew = (markup: string, stop: LiveStop): string => { const days = stop.days.filter((day) => liveDayItemsOf(stop, day).length > 0); assert.equal((markup.match(DAY_LIST) ?? []).length, days.length, 'a list a day that holds an item, and none a day that holds none'); let at = 0; return markup.replace(DAY_LIST, () => { const list = mainDayList(stop, days[at]); at += 1; return list; }); };
/** The files this step does not change at all, each whole. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  // STATEMENTS-01 (2026-12-20): 'scripts/assert-tool-registry.ts', whole — a file HOST-04 never changed; removed
  // STATEMENTS-01 (2026-12-20): 'src/lib/toolRegistry.ts', whole — a file HOST-04 never changed; removed
  // BLOG-01 (2026-12-20): the styles, by their hash as HOST-05c left them — a file HOST-04 never changed, so removed, not re-pointed (PINS-01)
  'src/middleware.ts': 'ff9605472791a196de79de6bf59f6f0ef60d9791db71cfd1080c380dc6a24a43',
  // BLOG-02 (2026-12-20): the journal, by its hash as DAYCAL-01 left it — a file HOST-04 never changed, so removed, not re-pointed (PINS-01)
  'src/lib/liveStopCards.ts': '88b6bf9ede8be87994130526151586fd683ba6a7223acbb5812ea99efbdc9037',
  'src/lib/liveStopsFrontDoor.ts': '8989c03e40ae6b18cac7529657e649a6e311528e2efbdf3fdd19fc0e279da68d',
  [READ]: 'c54c2c4ec0cc147a1359d015e5f82c6cdad3900f028f4d3c2946ce043e7a744e',
  'src/lib/stopDays.ts': '4f83042c58cfd4a1dbf6f9801623fa1cfee99b96c25b32a7c36d9acc9c41990d',
  'src/lib/stopSummary.ts': '733b2b0695fa40283f15dd0c6874962fc6dcc63802a840186cd8fc7d541d7e64',
  'src/app/my-trip/[id]/page.tsx': 'bb84e4564cd36c575f3a59a524db19a3a090ca73d05b0feecf73f3ff5ba62af0',
  // SHEETWORDS-01 (2026-12-21): ledger.ts by its hash — a file HOST-04 never changed, so removed, not re-pointed (PINS-01)
  'src/lib/operations/ledgerAnswer.ts': '53658ffbf1c3d8ddc82205e372f5d4dc5c161179ff182c9f579ba4385eb7c754', // HOST-05a (2026-12-19): the one events read also reads each guest's status, and each event is handed on with its guests counted (:8, :110, :154, each joined in place) — '60f018ffad2f8ebd0b46dc068eb075a40558aafe614daaf87775fb45f2bcabf9', main's, until then
  'src/lib/operations/hostKeep.ts': '25a99f69260580db08d6650ab80b92cf96c07ca27c1ef702f9b44ae74a36be67',
  'src/app/api/operations/hosted-events/route.ts': '5fa703048cd156cf954ae4b82c2038096917d03887a8a4fcc0b3b4307f00ec51',
};
/** The reader's facts (:58–:61) and its privacy rule (:299–:302), each as main holds its lines. */
const MAIN_FACTS_LINES = '7164f6e4767ac7e8bd861fe8ed490be475693a40be9819e77b2ae2b4693d441e';
const MAIN_PASSES_LINES = '5ada4872cb1228c11d10d7db52adacb55a2194fb9b723849d8be183ec41130a6';

// ── T1 · THE CLOCK ───────────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE CLOCK (RUN hostedTimeOf): before the instant → open; at it and after it → past; a time to answer by — at it → open, after it → closed; past before closed; and hostedStateOf, over a made-up grid of events, guests and instants, answers what main’s answered, each typed — past, closed, full, open — asking the clock first, in its four lines — full asked of its one rule, fullOf (HOST-05a, 2026-12-19; written out on :435 until then)', () => {
  assert.deepEqual([...HOSTED_TIMES], ['past', 'closed', 'open'], 'the three, in the order the rule tries them');
  assert.deepEqual([...HOSTED_STATES], ['past', 'closed', 'full', 'open'], 'the four states stand');
  const AT = new Date(SWIM_AT);
  const BY = new Date(SWIM_BY);
  const ms = (from: Date, plus: number): Date => new Date(from.getTime() + plus);
  const bare = { instant: AT, rsvpBy: null };
  const dated = { instant: AT, rsvpBy: BY };
  // Before the instant → open; at it and after it → past.
  assert.deepEqual([ms(AT, -1), AT, ms(AT, 1), ms(AT, 86_400_000)].map((now) => hostedTimeOf(bare, now)), ['open', 'past', 'past', 'past']);
  // A time to answer by: before it and AT it → open; after it → closed, until the instant.
  assert.deepEqual([ms(BY, -1), BY, ms(BY, 1), ms(AT, -1)].map((now) => hostedTimeOf(dated, now)), ['open', 'open', 'closed', 'closed']);
  // Past before closed: from the instant on, an event whose time to answer by has gone by is past — never closed.
  assert.deepEqual([AT, ms(AT, 1)].map((now) => hostedTimeOf(dated, now)), ['past', 'past']);
  // A time to answer by that falls after the instant never closes it: open, then past.
  const late = { instant: AT, rsvpBy: ms(AT, 3_600_000) };
  assert.deepEqual([ms(AT, -1), AT, ms(AT, 3_600_001)].map((now) => hostedTimeOf(late, now)), ['open', 'past', 'past']);
  // It reads the instant and the time to answer by ALONE: a whole event of any mode, spots and invite answers as its two do.
  for (const mode of HOST_MODES) for (const spots of [null, 1, 40]) {
    const whole: HostedEvent = { mode, instant: AT, spots, rsvpBy: BY, invite: 'made up' };
    assert.deepEqual([BY, ms(BY, 1), AT].map((now) => hostedTimeOf(whole, now)), ['open', 'closed', 'past'], `${mode}, ${spots} spots`);
  }

  // THE STATE, over a grid — four events, five sets of guests, six instants: each answer typed, and each what main's four lines answer.
  const event = (spots: number | null, rsvpBy: Date | null): HostedEvent => ({ mode: 'rsvp', instant: AT, spots, rsvpBy, invite: null });
  const guest = (userId: string, status: HostedGuest['status']): HostedGuest => ({ userId, status, note: null });
  const EVENTS_GRID: readonly [string, HostedEvent][] = [['no spots, no time to answer by', event(null, null)], ['a time to answer by', event(null, BY)], ['two spots', event(2, null)], ['two spots and a time to answer by', event(2, BY)]];
  const GUESTS_GRID: readonly [string, HostedGuest[]][] = [
    ['no guest', []],
    ['one going', [guest('g1', 'in')]],
    ['two going — one in, one accepted', [guest('g1', 'in'), guest('g2', 'accepted')]],
    ['one going among four', [guest('g1', 'applied'), guest('g2', 'declined'), guest('g3', 'out'), guest('g4', 'in')]],
    ['three going', [guest('g1', 'in'), guest('g2', 'in'), guest('g3', 'accepted')]],
  ];
  const NOWS = [ms(BY, -1), BY, ms(BY, 1), ms(AT, -1), AT, ms(AT, 1)];
  const OPEN: HostedState[] = ['open', 'open', 'open', 'open', 'past', 'past'];
  const CLOSES: HostedState[] = ['open', 'open', 'closed', 'closed', 'past', 'past'];
  const FULL: HostedState[] = ['full', 'full', 'full', 'full', 'past', 'past'];
  const FULL_THEN_CLOSED: HostedState[] = ['full', 'full', 'closed', 'closed', 'past', 'past'];
  const TYPED_GRID: readonly (readonly HostedState[][])[] = [
    [OPEN, OPEN, OPEN, OPEN, OPEN],
    [CLOSES, CLOSES, CLOSES, CLOSES, CLOSES],
    [OPEN, OPEN, FULL, OPEN, FULL],
    [CLOSES, CLOSES, FULL_THEN_CLOSED, CLOSES, FULL_THEN_CLOSED],
  ];
  /** Main's rule (34a21f6e, hostedEvents.ts :433–:436), typed here as main held it. */
  const stateOnMain = (e: HostedEvent, going: number, now: Date): HostedState => {
    if (now.getTime() >= e.instant.getTime()) return 'past';
    if (e.rsvpBy !== null && now.getTime() > e.rsvpBy.getTime()) return 'closed';
    if (e.spots !== null && going >= e.spots) return 'full';
    return 'open';
  };
  const GOING = [0, 1, 2, 1, 3];
  const seen = new Set<HostedState>();
  EVENTS_GRID.forEach(([what, e], i) => GUESTS_GRID.forEach(([who, guests], j) => {
    const answers = NOWS.map((now) => hostedStateOf(e, guests, now));
    assert.deepEqual(answers, TYPED_GRID[i][j], `${what}, ${who}`);
    assert.deepEqual(answers, NOWS.map((now) => stateOnMain(e, GOING[j], now)), `${what}, ${who}: what main’s rule answers`);
    // The clock first: wherever the clock is not open the state is the clock's; where it is open the state is full or open.
    NOWS.forEach((now, k) => { const time: HostedTime = hostedTimeOf(e, now); assert.ok(time === 'open' ? answers[k] === 'full' || answers[k] === 'open' : answers[k] === time, `${what}, ${who}, instant ${k}`); });
    for (const answer of answers) seen.add(answer);
  }));
  assert.deepEqual([...seen].sort(), ['closed', 'full', 'open', 'past'], 'the grid reaches each of the four');
  assert.equal(EVENTS_GRID.length * GUESTS_GRID.length * NOWS.length, 120);

  // BY CONTENT: the state asks the clock first and answers it unless it is open — its body's four lines, :432–:437; the clock is typed once, beside it, and reads its two alone.
  const lines = linesOf(HOSTED);
  assert.deepEqual(lines.slice(431, 437), [
    'export function hostedStateOf(event: HostedEvent, guests: readonly HostedGuest[], now: Date): HostedState {',
    '  const time = hostedTimeOf(event, now);',
    "  if (time !== 'open') return time;",
    "  if (fullOf(event.spots, goingOf(guests))) return 'full'; // HOST-05a (2026-12-19): full by its one rule (fullOf), asked here as a row's event on its trip page asks it — the spots and those going compared here, written out, until then; every answer is what it was", // HOST-05a (2026-12-19): full by its one rule — "  if (event.spots !== null && goingOf(guests) >= event.spots) return 'full';" until then
    "  return 'open';",
    '}',
  ]);
  const hosted = code(HOSTED);
  assert.equal(count(hosted, "export function hostedTimeOf(event: Pick<HostedEvent, 'instant' | 'rsvpBy'>, now: Date): HostedTime { if (now.getTime() >= event.instant.getTime()) return 'past'; if (event.rsvpBy !== null && now.getTime() > event.rsvpBy.getTime()) return 'closed'; return 'open'; }"), 1, 'the state’s first two tests, moved word for word');
  assert.equal(count(hosted, 'now.getTime() >= event.instant.getTime()'), 1, 'the past test is typed once — the clock’s');
  assert.equal(count(hosted, 'now.getTime() > event.rsvpBy.getTime()'), 1, 'and the closed test');
  assert.equal(count(hosted, "export const HOSTED_TIMES = ['past', 'closed', 'open'] as const; export type HostedTime = (typeof HOSTED_TIMES)[number];"), 1);
  assert.ok(lines[422].startsWith('export type HostedState = (typeof HOSTED_STATES)[number]; export const HOSTED_TIMES = '), ':423 — joined on the states’ own line');
  assert.ok(lines[425].includes('export function hostedTimeOf('), ':426 — beside the state');
  // It stays pure: stopRecord.ts alone, and no clock of its own.
  assert.deepEqual(specsOf(hosted, HOSTED), ['./stopRecord', './ledgerColumns']); // SHEETWORDS-01 (2026-12-21): re-pointed — and ledgerColumns.ts, the leaf that imports nothing (HOST_HEADS); stopRecord.ts alone until then
  assert.doesNotMatch(hosted, /Date\.now|new Date\(\s*\)/);
  assert.equal(lines.length, 602);
});

// ── T2 · WHAT IS HANDED ──────────────────────────────────────────────────────────────────────────────────────────

test('T2 WHAT IS HANDED (RUN liveStopsOf): a planned row with an event ahead hands its ten, each as set (HOST-05a, 2026-12-19: the event’s id, going, applied, spots left and full joined its five) — the time to answer by a date and a clock of the row’s own zone, which is not UTC; after its time to answer by → closed; at and after its instant → null; a row that went → null; a skipped row → null; a row with no event → null; every handed row’s keys exactly the twenty-one and the four, in order; a handed event’s keys exactly the ten; a Homebase row, a Business row and a row with no place that hold an event are on no page; the whole answer, as JSON, holds each handed event’s id and counts, and no address, no instant of an event and nothing of a guest’s own (HOST-05a: and no id, until then); a text that is no instant is thrown by name (BLOG-04 (2026-12-21): at and after its instant → handed, `past`; a row that went → handed; a skipped row → null still; a handed event’s keys the eleven, `past` the last)', async () => {
  const { sheet, live } = await readAt(BEFORE_ALL);
  const stop = stopOf(live);
  // THE SHEET holds each event on its row — at the row's own instant, its time to answer by a date and a clock of the row's own zone: the made-up events are the sheet's, joined by its own rule.
  assert.deepEqual(sheet.map((row) => [row.description, row.address.instant, row.host === null ? null : row.host.mode]), [
    ['Flight', '2027-03-03T09:00:00.000Z', 'open'], ['Brunch', '2027-03-04T10:00:00.000Z', 'open'], ['Outing', '2027-03-04T13:00:00.000Z', 'rsvp'], ['Harbor Hostel', '2027-03-04T15:00:00.000Z', 'open'],
    ['Reef Pass', '2027-03-05T08:00:00.000Z', 'idea'], ['Harbor Ferry', '2027-03-05T08:15:00.000Z', 'open'], ['Tide Walk', '2027-03-05T08:15:00.000Z', 'idea'], ['Sunrise Swim', SWIM_AT, 'rsvp'], ['Supper Club', SUPPER_AT, 'apply'],
    ['Roof Yoga', '2027-03-07T07:00:00.000Z', 'open'], ['Shop Talk', '2027-03-07T11:00:00.000Z', 'open'], ['Drift Dive', '2027-03-07T14:00:00.000Z', 'open'], ['Night Market', '2027-03-07T20:00:00.000Z', null],
  ]);
  for (const event of EVENTS) assert.equal(sheet.filter((row) => row.host !== null && row.address.instant === event.occurrence_at.toISOString() && row.address.id === event.step_id).length, 1, `${event.id} rides one row, at its own instant`);
  const swimRow = sheet.find((row) => row.description === 'Sunrise Swim') ?? assert.fail('the swim is on the sheet');
  assert.deepEqual([swimRow.day, swimRow.time], ['2027-03-06', '06:30'], 'the swim’s own clock: 06:30 on FAR, which is 00:45Z');
  assert.deepEqual(swimRow.host, { id: 'ev-swim', mode: 'rsvp', spots: 6, going: 0, applied: 0, rsvpBy: SWIM_BY, rsvpByAt: { date: '2027-03-05', time: '00:45' }, invite: SWIM_INVITE }, 'the sheet says its time to answer by twice: the instant, and the date and clock of the row’s own zone'); // HOST-05a (2026-12-19): and the event's id, and its guests counted — none — the five alone until then

  // THE TEN (HOST-05a, 2026-12-19; THE FIVE until then), each as set — every row the stop hands, by its TYPE, in the stop's order: its days' rows, then its cost rows.
  assert.deepEqual(hostsOf(stop), [
    ['Brunch', open('ev-brunch', BRUNCH_INVITE)], /* BLOG-04 (2026-12-21): the brunch's row went, and hands its event — null until then */ ['Outing', null], ['Tide Walk', idea('ev-walk', BLANK_INVITE)], ['Sunrise Swim', SWIM_HOST], ['Supper Club', SUPPER_HOST], ['Night Market', null], // HOST-05a (2026-12-19): each builder takes its event's id first
    ['Flight', open('ev-flight', FLIGHT_INVITE)], ['Harbor Hostel', open('ev-stay', STAY_INVITE)], ['Reef Pass', idea('ev-pass', PASS_INVITE)], ['Harbor Ferry', open('ev-ferry', FERRY_INVITE)], // HOST-05a (2026-12-19): each builder takes its event's id first
  ]);
  // The time to answer by is the ROW'S OWN CLOCK — Friday 00:45 on FAR — never UTC's Thursday 19:00, and never an instant.
  assert.deepEqual(rowOf(stop, 'Sunrise Swim').host?.rsvpBy, { date: '2027-03-05', time: '00:45' });
  assert.notDeepEqual(rowOf(stop, 'Sunrise Swim').host?.rsvpBy, { date: SWIM_BY.slice(0, 10), time: SWIM_BY.slice(11, 16) }, 'not UTC’s date and clock');
  assert.equal(rowOf(stop, 'Sunrise Swim').host?.invite, SWIM_INVITE, 'the invite as held — its spaces and its line break');
  // A row that WENT and a row that was SKIPPED hand none — though each holds an event, and the clock alone would still hand it: both instants are ahead. BLOG-04 (2026-12-21): the row that went hands its event now; the skipped one none still.
  for (const [kind, went, handed] of [['Brunch', WENT_WORD, open('ev-brunch', BRUNCH_INVITE)], ['Outing', SKIPPED_WORD, null]] as const) { // BLOG-04 (2026-12-21): each with what it hands — [kind, went] alone, each handing none, until then
    const onSheet = sheet.find((row) => row.description === kind) ?? assert.fail(`${kind} is on the sheet`);
    assert.ok(onSheet.host !== null, `${kind} holds an event on the sheet`);
    const at = instantOf(onSheet.address.instant) ?? assert.fail('an instant');
    assert.equal(hostedTimeOf({ instant: at, rsvpBy: null }, new Date(BEFORE_ALL)), 'open', `${kind}’s instant is ahead`);
    assert.deepEqual([rowOf(stop, kind).went, rowOf(stop, kind).host], [went, handed], `${kind} holds a record: ${handed === null ? 'skipped, its event is not handed' : 'it went, and its event is handed'}`); // BLOG-04 (2026-12-21): [went, null], `${kind} holds a record: its event is not handed`, until then
  }
  // A row with no event hands none; a planned one hands its own.
  assert.deepEqual([rowOf(stop, 'Night Market').went, rowOf(stop, 'Night Market').host], [PLANNED_WORD, null]);
  assert.equal(rowOf(stop, 'Sunrise Swim').went, PLANNED_WORD);

  // AFTER ITS TIME TO ANSWER BY → closed: at that instant it is open still; one millisecond on, closed — and nothing else of it changes.
  const atBy = stopOf((await readAt(SWIM_BY)).live);
  assert.deepEqual(rowOf(atBy, 'Sunrise Swim').host, SWIM_HOST, 'at its time to answer by: not closed yet');
  const closed = stopOf((await readAt(SWIM_CLOSED)).live);
  assert.deepEqual(rowOf(closed, 'Sunrise Swim').host, { ...SWIM_HOST, closed: true }, 'after it: closed — its date and its clock still said');
  assert.deepEqual(rowOf(closed, 'Supper Club').host, SUPPER_HOST, 'another row’s time to answer by is its own: open still');
  // …and the stay, whose instant has gone by, hands none; the rows of the next day hand theirs. BLOG-04 (2026-12-21): the stay, the flight in and the brunch, whose instants have gone by, hand theirs, each `past`.
  assert.deepEqual(hostsOf(closed), [
    ['Brunch', { ...open('ev-brunch', BRUNCH_INVITE), past: true }], /* BLOG-04 (2026-12-21): past, handed — null until then */ ['Outing', null], ['Tide Walk', idea('ev-walk', BLANK_INVITE)], ['Sunrise Swim', { ...SWIM_HOST, closed: true }], ['Supper Club', SUPPER_HOST], ['Night Market', null], // HOST-05a (2026-12-19): each builder takes its event's id first
    ['Flight', { ...open('ev-flight', FLIGHT_INVITE), past: true }], ['Harbor Hostel', { ...open('ev-stay', STAY_INVITE), past: true }], /* BLOG-04 (2026-12-21): each past, handed — null until then */ ['Reef Pass', idea('ev-pass', PASS_INVITE)], ['Harbor Ferry', open('ev-ferry', FERRY_INVITE)], // HOST-05a (2026-12-19): each builder takes its event's id first
  ]);

  // AT AND AFTER ITS INSTANT → null: one millisecond before it the event is handed; at it, and after it, it is not — the row stays on its page. BLOG-04 (2026-12-21): → past — at it, and after it, it is handed still, saying `past`; null until then.
  const justBefore = stopOf((await readAt(plusMs(SWIM_AT, -1))).live);
  assert.deepEqual(rowOf(justBefore, 'Sunrise Swim').host, { ...SWIM_HOST, closed: true });
  const atIt = stopOf((await readAt(SWIM_AT)).live);
  assert.deepEqual([rowOf(atIt, 'Sunrise Swim').went, rowOf(atIt, 'Sunrise Swim').host], [PLANNED_WORD, { ...SWIM_HOST, past: true }], 'at its instant: past, by the clock, and handed saying so — the sheet still calls the row planned'); // BLOG-04 (2026-12-21): [PLANNED_WORD, null], 'at its instant: past, by the clock — …', until then
  const afterIt = stopOf((await readAt(plusMs(SWIM_AT, 1))).live);
  assert.deepEqual([rowOf(afterIt, 'Sunrise Swim').went, rowOf(afterIt, 'Sunrise Swim').host], [NOT_RECORDED_WORDS, { ...SWIM_HOST, past: true }], 'after it: handed, past — a row with no record whose instant has gone by'); // BLOG-04 (2026-12-21): [NOT_RECORDED_WORDS, null], 'after it: null — …', until then
  assert.deepEqual(rowOf(afterIt, 'Supper Club').host, SUPPER_HOST, 'the supper is still ahead');
  // The supper's own boundaries, on UTC: closed after noon, gone at 19:00 — and from there nothing of the stop is ahead.
  assert.deepEqual(rowOf(stopOf((await readAt(SUPPER_BY)).live), 'Supper Club').host, SUPPER_HOST);
  assert.deepEqual(rowOf(stopOf((await readAt(plusMs(SUPPER_BY, 1))).live), 'Supper Club').host, { ...SUPPER_HOST, closed: true });
  const none = await readAt(NONE_AHEAD);
  assert.deepEqual(hostsOf(stopOf(none.live)).filter(([, host]) => host !== null), [ // BLOG-04 (2026-12-21): every row that holds an event hands it, past — but the skipped one; [], 'at the last hosted instant no row hands an event', until then
    ['Brunch', { ...open('ev-brunch', BRUNCH_INVITE), past: true }], ['Tide Walk', { ...idea('ev-walk', BLANK_INVITE), past: true }], ['Sunrise Swim', { ...SWIM_HOST, past: true }], ['Supper Club', { ...SUPPER_HOST, past: true }],
    ['Flight', { ...open('ev-flight', FLIGHT_INVITE), past: true }], ['Harbor Hostel', { ...open('ev-stay', STAY_INVITE), past: true }], ['Reef Pass', { ...idea('ev-pass', PASS_INVITE), past: true }], ['Harbor Ferry', { ...open('ev-ferry', FERRY_INVITE), past: true }],
  ], 'at the last hosted instant every row that holds an event hands it, past — but the skipped one');
  assert.equal(none.sheet.filter((row) => row.host !== null).length, 12, 'though the sheet still holds all twelve');

  // EVERY HANDED ROW'S KEYS: exactly the twenty-one and the four, in order — found by walking the whole answer as JSON, wherever a row sits.
  for (const answer of [live, (await readAt(SWIM_CLOSED)).live, none.live]) {
    const wire: unknown = JSON.parse(JSON.stringify(answer));
    assert.deepEqual(wire, answer, 'the answer is wire-shaped: it comes back from JSON as it went');
    const handed = handedIn(wire);
    assert.equal(handed.length, 10, 'ten rows — six on their days, four cost rows — and each handed once');
    for (const row of handed) {
      assert.deepEqual(Object.keys(row), [...TWENTY_ONE, ...FOUR_SAID], `${String(row.kind)}: the twenty-one and the four, in order`);
      const host = row.host;
      if (host !== null) {
        assert.ok(typeof host === 'object', 'an event is a plain object');
        assert.deepEqual(Object.keys(host as object), ELEVEN, `${String(row.kind)}: an event’s keys are exactly the eleven`); // BLOG-04 (2026-12-21): and `past` — TEN, 'exactly the ten', until then // HOST-05a (2026-12-19): the ten — FIVE, 'exactly the five', until then
        const by = (host as { rsvpBy: unknown }).rsvpBy;
        if (by !== null) assert.deepEqual(Object.keys(by as object), ['date', 'time'], 'a time to answer by is a date and a clock');
      }
    }
  }
  assert.deepEqual([...LIVE_STOP_FACTS], TWENTY_ONE);
  assert.deepEqual([...LIVE_STOP_SAID], FOUR_SAID);

  // ON NO PAGE: a Homebase row, a row of the shop's book and a row with no place each hold an event on the sheet — and nothing of them leaves the reader.
  const json = JSON.stringify(live);
  for (const [kind, invite] of [['Roof Yoga', 'Yoga on the roof (made up)'], ['Shop Talk', 'Talk shop (made up)'], ['Drift Dive', 'A dive with no place (made up)']] as const) {
    const onSheet = sheet.find((row) => row.description === kind) ?? assert.fail(`${kind} is on the sheet`);
    assert.equal(onSheet.host?.invite, invite, `${kind} holds its event on the sheet`);
    assert.equal(livePasses(onSheet), false, `${kind} fails the list`);
    assert.equal(rowsOf(stop).filter((row) => row.kind === kind).length, 0, `${kind} is no row of the stop`);
    assert.ok(!json.includes(kind) && !json.includes(invite), `${kind}: neither its name nor its invite is in the answer`);
  }
  assert.deepEqual([live.stops.length, live.unplaced, live.refused.length], [1, 0, 0], 'one stop; a row that fails is not counted either');

  // THE WHOLE ANSWER, AS JSON: each handed event's id and counts (HOST-05a, 2026-12-19: no id until then); no address, no instant of an event, nothing of a guest's own.
  for (const [answer, handedIds] of [[live, ['ev-brunch', 'ev-walk', 'ev-swim', 'ev-supper', 'ev-flight', 'ev-stay', 'ev-pass', 'ev-ferry']], [(await readAt(SWIM_CLOSED)).live, ['ev-brunch', 'ev-walk', 'ev-swim', 'ev-supper', 'ev-flight', 'ev-stay', 'ev-pass', 'ev-ferry']]] as readonly (readonly [LiveStopsAnswer, readonly string[]])[]) { // HOST-05a (2026-12-19): each answer with the events it hands, by id — seven ahead of all, five once the swim has closed; `for (const answer of [live, (await readAt(SWIM_CLOSED)).live]) {` until then // BLOG-04 (2026-12-21): eight in each — and the brunch's, its row gone; and, once the swim has closed, the flight in's and the stay's, past — seven ahead of all and five once the swim has closed until then
    const text = JSON.stringify(answer);
    assert.ok(text.includes(JSON.stringify(SWIM_INVITE).slice(1, -1)), 'the answer holds the swim’s event');
    for (const event of EVENTS) {
      assert.equal(text.includes(event.id), handedIds.includes(event.id), `${event.id}: in the answer exactly where its event is handed`); // HOST-05a (2026-12-19): a handed event carries its id — `assert.ok(!text.includes(event.id), …)` until then
      assert.ok(!text.includes(event.step_id), `no address: ${event.step_id}`);
      assert.ok(!text.includes(event.occurrence_at.toISOString()), `no instant: ${event.id}’s own`);
      if (event.rsvp_by !== null) assert.ok(!text.includes(event.rsvp_by.toISOString()), `no instant: ${event.id}’s time to answer by`);
    }
    assert.deepEqual(text.match(/\d{4}-\d{2}-\d{2}T[0-9:.]+Z/g), [answer.readAt], 'the one instant the answer holds is the read’s own');
    const everyKey = keysIn(JSON.parse(text));
    assert.deepEqual([everyKey.filter((key) => key === 'host').length, everyKey.filter((key) => key === 'invite').length, everyKey.filter((key) => key === 'closed').length], [10, 8, 8], 'an event is said once, on its own row, and nowhere else in the answer'); // BLOG-04 (2026-12-21): [10, 8, 8] in each — answer === live ? [10, 7, 7] : [10, 5, 5] until then
    const keys = new Set(everyKey);
    for (const key of ['address', 'instant', 'occurrence_at', 'rsvpByAt', 'rsvp_by', 'guests', 'guest', 'count', 'userId', 'user_id', 'status', 'note', 'decided_at', 'decidedAt']) assert.ok(!keys.has(key), `no key ${key}`); // HOST-05a (2026-12-19): going and applied are a handed event's keys now (the ten, above); still no key of a guest's own — 'going' and 'applied' in this list, and no 'user_id', 'decided_at' or 'decidedAt', until then
    assert.doesNotMatch(text, /guest|routine_line/i, 'nothing of a guest'); assert.deepEqual([...new Set([...text.matchAll(/"id":"([^"]*)"/g)].map((m) => m[1]))].sort(), ['port-lark-2027-03', ...handedIds].sort(), 'the ids it holds: the stop’s, and each handed event’s own'); // HOST-05a (2026-12-19): a handed event carries its id — `/guest|routine_line|"id":"(?!port-lark-2027-03")/i`, 'the one id is the stop’s', until then
  }

  // A TEXT THAT IS NO INSTANT IS THROWN BY NAME — never read as open. Hand-made sheets: the swim's row with its event's time to answer by, then its own instant, broken.
  const broken = (change: (row: LedgerSheetRow) => LedgerSheetRow): LedgerSheetRow[] => sheet.map((row) => (row.description === 'Sunrise Swim' ? change(row) : row));
  const at = { today: utcDay(new Date(BEFORE_ALL)), readAt: BEFORE_ALL };
  assert.throws(() => liveStopsOf(broken((row) => (row.host === null ? row : { ...row, host: { ...row.host, rsvpBy: 'soon' } })), TYPED, at), (thrown: unknown) => thrown instanceof LiveStopsError && thrown.message === 'liveStopsOf: a hosted row\'s time to answer by "soon" is no instant — an event is not read against it');
  assert.throws(() => liveStopsOf(broken((row) => ({ ...row, address: { ...row.address, instant: '2027-03-06' } })), TYPED, at), (thrown: unknown) => thrown instanceof LiveStopsError && thrown.message === 'liveStopsOf: a hosted row\'s own instant "2027-03-06" is no instant — an event is not read against it');
  // …and a row that hosts nothing is never read against the clock: the same broken instant on the market's row throws nothing.
  assert.equal(liveStopsOf(sheet.map((row) => (row.description === 'Night Market' ? { ...row, address: { ...row.address, instant: '2027-03-07' } } : row)), TYPED, at).stops.length, 1);
});

// ── T3 · THE JOINS ───────────────────────────────────────────────────────────────────────────────────────────────

test('T3 THE JOINS (RUN liveJoinsOf): each day of the stop in order, then the journal’s own order within a day — by the clock, a cost row before a day row on one clock; a cost row on its one day — the stay on the day it starts, the pass on the day it starts, the flight in, which lands before the first day, on none; none → an empty list; pure, and asked by the page alone (BLOG-04 (2026-12-21): the brunch’s among them — its row went; and an event gone by joined still, saying `past`)', async () => {
  const stop = stopOf((await readAt(BEFORE_ALL)).live);
  const joins = liveJoinsOf(stop);
  assert.deepEqual(joins.map(({ day, item }) => [day.date, item.clock, item.row.kind, item.cost === null ? null : item.cost.role]), [
    ['2027-03-04', '10:00', 'Brunch', null], // BLOG-04 (2026-12-21): the brunch's — its row went, and it hands its event now; no entry until then
    ['2027-03-04', '15:00', 'Harbor Hostel', 'stay'],
    ['2027-03-05', '08:00', 'Reef Pass', 'other'],
    ['2027-03-05', '08:15', 'Harbor Ferry', 'ground'],
    ['2027-03-05', '08:15', 'Tide Walk', null],
    ['2027-03-06', '06:30', 'Sunrise Swim', null],
    ['2027-03-06', '19:00', 'Supper Club', null],
  ]);
  // THE JOURNAL'S OWN ORDER: every item of every day as liveDayItemsOf gives it, those whose row hands an event kept — and nothing worked out again.
  const journal = stop.days.flatMap((day) => liveDayItemsOf(stop, day).map((item) => ({ day, item })));
  assert.deepEqual(journal.map(({ day, item }) => [day.date, item.row.kind]), [
    ['2027-03-04', 'Brunch'], ['2027-03-04', 'Outing'], ['2027-03-04', 'Harbor Hostel'], ['2027-03-05', 'Reef Pass'], ['2027-03-05', 'Harbor Ferry'], ['2027-03-05', 'Tide Walk'],
    ['2027-03-06', 'Sunrise Swim'], ['2027-03-06', 'Supper Club'], ['2027-03-07', 'Night Market'],
  ], 'the days’ items, as the journal draws them');
  assert.deepEqual(joins, journal.filter(({ item }) => item.row.host !== null));
  for (const join of joins) {
    assert.ok(stop.days.includes(join.day), 'a join’s day is the stop’s own day');
    assert.ok(join.item.row.host !== null);
    assert.deepEqual(Object.keys(join), ['day', 'item']);
  }
  // A COST ROW ON ITS ONE DAY: the stay holds nine nights and the pass three days — each is one entry, on the day it starts. The flight in lands the day before the first night: it is an item of no day, so it is no join, though the reader hands its event.
  assert.deepEqual([stop.nights, stop.days.length, stop.days[0].date], [9, 9, '2027-03-04']);
  assert.deepEqual(stop.costs.map((cost) => [cost.role, cost.row.kind, cost.row.day, cost.row.endDay, cost.row.covers === null ? null : cost.row.covers.days, cost.row.host !== null]), [
    ['flight', 'Flight', '2027-03-03', '2027-03-03', 9, true], ['stay', 'Harbor Hostel', '2027-03-04', '2027-03-04', 9, true], ['other', 'Reef Pass', '2027-03-05', '2027-03-05', 3, true], ['ground', 'Harbor Ferry', '2027-03-05', '2027-03-05', null, true],
  ]);
  for (const kind of ['Harbor Hostel', 'Reef Pass', 'Harbor Ferry']) assert.equal(joins.filter((join) => join.item.row.kind === kind).length, 1, `${kind}: one entry`);
  assert.equal(joins.filter((join) => join.item.row.kind === 'Flight').length, 0, 'the flight in is on no day of the stop');

  // NONE → an empty list: a stop with no hosted event at all; the fixture's own trip; and this stop once nothing is ahead. BLOG-04 (2026-12-21): the first two alone — this stop once nothing is ahead joins every hosted row but the skipped one, each past.
  assert.deepEqual(liveJoinsOf(stopOf((await readAt(BEFORE_ALL, [])).live)), []);
  assert.deepEqual(liveJoinsOf(stopOf((await readAt(BEFORE_ALL, [], TRIP)).live)), []);
  assert.deepEqual(liveJoinsOf(stopOf((await readAt(NONE_AHEAD)).live)).map(({ item }) => [item.row.kind, item.row.host?.past]), [['Brunch', true], ['Harbor Hostel', true], ['Reef Pass', true], ['Harbor Ferry', true], ['Tide Walk', true], ['Sunrise Swim', true], ['Supper Club', true]]); // BLOG-04 (2026-12-21): every hosted row's but the skipped one's, each past — [] until then
  // …and as the clock goes by, the joins go with it — never the rows: at the swim's closing instant, the stay's entry is gone. BLOG-04 (2026-12-21): the joins stay as the clock goes by, those gone by saying `past` — the brunch's and the stay's, first.
  assert.deepEqual(liveJoinsOf(stopOf((await readAt(SWIM_CLOSED)).live)).map(({ day, item }) => [day.date, item.row.kind, item.row.host?.closed, item.row.host?.past]), [ // BLOG-04 (2026-12-21): and each one's `past` — [day.date, item.row.kind, item.row.host?.closed] until then
    ['2027-03-04', 'Brunch', false, true], ['2027-03-04', 'Harbor Hostel', false, true], ['2027-03-05', 'Reef Pass', false, false], ['2027-03-05', 'Harbor Ferry', false, false], ['2027-03-05', 'Tide Walk', false, false], ['2027-03-06', 'Sunrise Swim', true, false], ['2027-03-06', 'Supper Club', false, false], // BLOG-04 (2026-12-21): the brunch's and the stay's, gone by, first — the five ahead alone, each [date, kind, closed], until then
  ]);
  assert.deepEqual(liveJoinsOf(stopOf((await readAt(SWIM_AT)).live)).map(({ item }) => [item.row.kind, item.row.host?.past]), [['Brunch', true], ['Harbor Hostel', true], ['Reef Pass', true], ['Harbor Ferry', true], ['Tide Walk', true], ['Sunrise Swim', true], ['Supper Club', false]]); // BLOG-04 (2026-12-21): every join stays, those gone by past — `.map(({ item }) => item.row.kind)`, ['Supper Club'], until then

  // PURE: asked twice it answers the same, and the stop is as it was; it reads the stop's days and its costs alone.
  const before = JSON.stringify(stop);
  assert.deepEqual(liveJoinsOf(stop), joins);
  assert.equal(JSON.stringify(stop), before);
  assert.deepEqual(liveJoinsOf({ days: stop.days, costs: stop.costs }), joins);
  assert.deepEqual(liveJoinsOf({ days: [], costs: stop.costs }), [], 'no day, no join');
});

// ── T4 · THE WORDS ───────────────────────────────────────────────────────────────────────────────────────────────

test('T4 THE WORDS (RUN liveJoinItemOf): each mode’s chip and line; the invite as typed, its spaces kept, and no line for an empty or a white-space one; spots; answer by in words; closed; cost only above 0; the name a vendor’s, else the label; when with a clock and with none; kind, name and clock the journal’s own words; an item with no event thrown (HOST-05c, 2026-12-20: and every entry’s Going line, after its spots — those going and the spots left, or Full); the leaf imports no prisma, nothing of next and no react (BLOG-04 (2026-12-21): seven entries — the brunch’s, its row gone, first) (CARDS-01, 2026-12-21: each mode’s chip and no line; no spots line; the four lines Invitation text, RSVP by, Spots / Going and Expected Cost, in that order)', async () => {
  const stop = stopOf((await readAt(BEFORE_ALL)).live);
  const joins = liveJoinsOf(stop);
  // THE SEVEN ENTRIES (BLOG-04 (2026-12-21): the brunch's first — THE SIX until then) of the made-up stop, each typed whole.
  assert.deepEqual(joins.map(({ day, item }) => liveJoinItemOf(day, item)), [ // CARDS-01 (2026-12-21): the four lines, Invitation text, RSVP by, Spots / Going and Expected Cost, in that order — no line for who can come and none for the spots, each said before the going line, The invite, Answer by, Going and Cost until then // HOST-05c (2026-12-20): every entry's Going line, after its spots — no guest here, so no one yet, and every spot left; the lines without it until then
    { date: '2027-03-04', kind: 'Brunch', name: 'Brunch', when: 'Thu Mar 4 · 10am', mode: 'Open', lines: [{ key: 'invite', label: 'Invitation text', text: BRUNCH_INVITE }, { key: 'going', label: 'Spots / Going', text: 'No one yet' }, { key: 'cost', label: 'Expected Cost', text: 'About $10.00 each' }] }, // BLOG-04 (2026-12-21): the brunch's — its row went, its event still ahead; no entry until then
    { date: '2027-03-04', kind: 'Harbor Hostel', name: 'Harbor Hostel', when: 'Thu Mar 4 · 3pm', mode: 'Open', lines: [{ key: 'invite', label: 'Invitation text', text: STAY_INVITE }, { key: 'going', label: 'Spots / Going', text: 'No one yet' }, { key: 'cost', label: 'Expected Cost', text: 'About $360.00 each' }] },
    { date: '2027-03-05', kind: 'Reef Pass', name: 'three days of the reef', when: 'Fri Mar 5 · 8am', mode: 'Idea', lines: [{ key: 'invite', label: 'Invitation text', text: PASS_INVITE }, { key: 'going', label: 'Spots / Going', text: 'No one yet' }, { key: 'cost', label: 'Expected Cost', text: 'About $60.00 each' }] },
    { date: '2027-03-05', kind: 'Harbor Ferry', name: 'Harbor Ferry', when: 'Fri Mar 5 · 8:15am', mode: 'Open', lines: [{ key: 'invite', label: 'Invitation text', text: FERRY_INVITE }, { key: 'going', label: 'Spots / Going', text: 'No one yet' }, { key: 'cost', label: 'Expected Cost', text: 'About $12.00 each' }] },
    { date: '2027-03-05', kind: 'Tide Walk', name: 'Tide Walk', when: 'Fri Mar 5 · 8:15am', mode: 'Idea', lines: [{ key: 'going', label: 'Spots / Going', text: 'No one yet' }] },
    { date: '2027-03-06', kind: 'Sunrise Swim', name: 'Sunrise Swim', when: 'Sat Mar 6 · 6:30am', mode: 'RSVP', lines: [{ key: 'invite', label: 'Invitation text', text: SWIM_INVITE }, { key: 'rsvpBy', label: 'RSVP by', text: 'Fri Mar 5 · 12:45am' }, { key: 'going', label: 'Spots / Going', text: 'No one yet · 6 left' }, { key: 'cost', label: 'Expected Cost', text: 'About $18.00 each' }] },
    { date: '2027-03-06', kind: 'Supper Club', name: 'Tin Roof Bar', when: 'Sat Mar 6 · 7pm', mode: 'Apply', lines: [{ key: 'rsvpBy', label: 'RSVP by', text: 'Sat Mar 6 · 12pm' }, { key: 'going', label: 'Spots / Going', text: 'No one yet · 4 left' }] },
  ]);

  // A hand-made item: the swim's own, with its event and its row changed one thing at a time.
  const swim = joins.find((join) => join.item.row.kind === 'Sunrise Swim') ?? assert.fail('the swim is a join');
  const day = swim.day;
  const made = (host: Partial<LiveStopHost>, row: Partial<LiveStopRow> = {}, over: Partial<LiveDayItem> = {}): LiveDayItem => ({ ...swim.item, ...over, row: { ...swim.item.row, ...row, host: { ...SWIM_HOST, ...host } } });
  const said = (host: Partial<LiveStopHost>, row: Partial<LiveStopRow> = {}, over: Partial<LiveDayItem> = {}): LiveJoinItem => liveJoinItemOf(day, made(host, row, over));
  const lineOf = (entry: LiveJoinItem, key: string): string | null => { const found = entry.lines.filter((line) => line.key === key); assert.ok(found.length <= 1, `at most one ${key} line`); return found.length === 0 ? null : found[0].text; };

  // EACH MODE'S CHIP, AND NO LINE (CARDS-01, 2026-12-21: and its line, who can come in a sentence a mode — 'Just an idea so far. Would you come?', 'Anyone can come', 'Anyone, but I need a count', 'Ask to come. I answer each one.' — until then).
  assert.deepEqual(HOST_MODES.map((mode) => { const entry = said({ mode }); return [mode, entry.mode, lineOf(entry, 'mode')]; }), [
    ['idea', 'Idea', null],
    ['open', 'Open', null],
    ['rsvp', 'RSVP', null],
    ['apply', 'Apply', null],
  ]);
  for (const mode of HOST_MODES) assert.deepEqual([said({ mode }).mode, lineOf(said({ mode }), 'mode')], [HOST_WORDS[mode], null], 'the chip is the hosting rules’ own word; no line says who can come'); // CARDS-01 (2026-12-21): [HOST_WORDS[mode], LIVE_JOIN_MODE_WORDS[mode]], 'the line is the leaf’s', until then
  // THE INVITE as typed — nothing trimmed, cut or joined; no line for none, an empty one, or white space alone.
  assert.equal(lineOf(said({ invite: SWIM_INVITE }), 'invite'), '  Bring a towel.\n  We meet at the old slip.  ');
  assert.equal(lineOf(said({ invite: ' x ' }), 'invite'), ' x ', 'one letter between two spaces: all three kept');
  for (const invite of [null, '', ' ', BLANK_INVITE, '\n\t \n']) assert.equal(lineOf(said({ invite }), 'invite'), null, `no line for ${JSON.stringify(invite)}`);
  // SPOTS: no line of its own, whatever its number — the going line says the spots left (CARDS-01, 2026-12-21: the number, and no line with none — ['6', '1', '120', null] — until then).
  assert.deepEqual([lineOf(said({ spots: 6 }), 'spots'), lineOf(said({ spots: 1 }), 'spots'), lineOf(said({ spots: 120 }), 'spots'), lineOf(said({ spots: null }), 'spots')], [null, null, null, null]);
  // ANSWER BY, in words: its date's label, the page's JOIN, its clock; no line with none. A clock that is no clock is refused by name — never drawn as it is.
  assert.deepEqual([{ date: '2027-03-05', time: '00:45' }, { date: '2027-03-06', time: '12:00' }, { date: '2027-03-10', time: '18:30' }, { date: '2027-03-12', time: '00:00' }].map((rsvpBy) => lineOf(said({ rsvpBy }), 'rsvpBy')), ['Fri Mar 5 · 12:45am', 'Sat Mar 6 · 12pm', 'Wed Mar 10 · 6:30pm', 'Fri Mar 12 · 12am']);
  assert.equal(lineOf(said({ rsvpBy: null }), 'rsvpBy'), null);
  assert.throws(() => said({ rsvpBy: { date: '2027-03-05', time: '6pm' } }), (thrown: unknown) => thrown instanceof LiveStopWordsError && thrown.message === 'liveClockWords: "6pm" is not a clock (HH:MM)');
  // CLOSED: the state's own words, in the answer-by line's place — its date no longer said.
  assert.equal(lineOf(said({ closed: true }), 'rsvpBy'), 'RSVPs are closed');
  assert.equal(lineOf(said({ closed: true }), 'rsvpBy'), STATE_WORDS.closed);
  assert.deepEqual(said({ closed: true }).lines.map((line) => [line.key, line.label]), [['invite', 'Invitation text'], ['rsvpBy', 'RSVP by'], ['going', 'Spots / Going'], ['cost', 'Expected Cost']], 'closed keeps its label and its place'); // CARDS-01 (2026-12-21): the four, RSVP by before Spots / Going — [['invite', 'The invite'], ['mode', 'Who can come'], ['spots', 'Spots'], ['going', 'Going'], ['rsvpBy', 'Answer by'], ['cost', 'Cost']] until then // HOST-05c (2026-12-20): and the going line, after the spots — the five until then
  // COST only above 0: the row's budget through the one money formatter; no line when it is null, 0 or below.
  assert.deepEqual([1800, 123456, 1, 0, -500, null].map((budgetCents) => lineOf(said({}, { budgetCents }), 'cost')), ['About $18.00 each', 'About $1,234.56 each', 'About $0.01 each', null, null, null]);
  assert.equal(liveJoinCostWords(2500), 'About $25.00 each');
  // THE NAME: a vendor's, else the row's label — its ITEMS, else its TYPE.
  assert.deepEqual([said({}, { vendor: 'Tin Roof Bar', items: 'a long table' }).name, said({}, { vendor: null, items: 'a long table' }).name, said({}, { vendor: null, items: null }).name], ['Tin Roof Bar', 'a long table', 'Sunrise Swim']);
  assert.equal(said({}, { vendor: 'Tin Roof Bar' }).kind, 'Sunrise Swim', 'the TYPE is the row’s, whatever its name');
  // WHEN: the day's label, JOIN and the item's clock; the label alone when the item has no clock.
  assert.deepEqual([said({}).when, said({}, { start: '19:00' }).when, said({}, { start: null }).when, liveJoinItemOf({ date: '2027-03-12' }, made({})).when], ['Sat Mar 6 · 6:30am', 'Sat Mar 6 · 7pm', 'Sat Mar 6', 'Fri Mar 12 · 6:30am']);
  assert.equal(said({}).date, '2027-03-06');
  // …THE JOURNAL'S OWN WORDS for the same item, never worked out again: a flight's cost item says its landing clock there, so it says it here; a start that is a word prints as it is.
  const flight = stop.costs.find((cost) => cost.role === 'flight') ?? assert.fail('the flight in');
  const items: LiveDayItem[] = [...joins.map((join) => join.item), { row: flight.row, cost: flight, clock: flight.row.end }, made({}, { start: 'all day' }), made({}, { start: null })];
  for (const item of items) {
    const words = liveWordItemOf(item);
    const entry = liveJoinItemOf(day, item);
    assert.deepEqual([entry.kind, entry.name, entry.when], [words.kind, words.name, words.when === null ? 'Sat Mar 6' : `Sat Mar 6 · ${words.when}`], `${item.row.kind}: the journal’s own words`);
  }
  assert.deepEqual([liveJoinItemOf(day, items[7]).when, liveJoinItemOf(day, items[8]).when], ['Sat Mar 6 · 1pm', 'Sat Mar 6 · all day']); // BLOG-04 (2026-12-21): items[7] and items[8] — seven joins before them now; items[6] and items[7] until then
  // THE LINES, in the leaf's one order, each under its own label — whatever an entry holds.
  assert.deepEqual([...LIVE_JOIN_LINE_KEYS], ['invite', 'rsvpBy', 'going', 'cost']); // CARDS-01 (2026-12-21): the four, rsvpBy before going — ['invite', 'mode', 'spots', 'going', 'rsvpBy', 'cost'] until then // HOST-05c (2026-12-20): 'going', after 'spots' — the five until then
  assert.deepEqual(LIVE_JOIN_LABELS, { invite: 'Invitation text', rsvpBy: 'RSVP by', going: 'Spots / Going', cost: 'Expected Cost' }); // CARDS-01 (2026-12-21): the four's labels — { invite: 'The invite', mode: 'Who can come', spots: 'Spots', going: 'Going', rsvpBy: 'Answer by', cost: 'Cost' } until then // HOST-05c (2026-12-20): going: 'Going' — the five until then
  for (const entry of [said({}), said({ invite: null, spots: null, rsvpBy: null }, { budgetCents: null }), said({ closed: true }, { budgetCents: 0 })]) {
    const keys = entry.lines.map((line) => line.key);
    assert.deepEqual(keys, LIVE_JOIN_LINE_KEYS.filter((key) => keys.includes(key)), 'in order');
    for (const line of entry.lines) assert.equal(line.label, LIVE_JOIN_LABELS[line.key]);
    assert.deepEqual(Object.keys(entry), ['date', 'kind', 'name', 'when', 'mode', 'lines']);
  }
  assert.deepEqual(said({ invite: null, spots: null, spotsLeft: null, rsvpBy: null }, { budgetCents: null }).lines, [{ key: 'going', label: 'Spots / Going', text: 'No one yet' }], 'who is going is always said'); // CARDS-01 (2026-12-21): the going line alone — and who can come before it, [{ key: 'mode', label: 'Who can come', text: 'Anyone, but I need a count' }, { key: 'going', label: 'Going', text: 'No one yet' }], 'who can come is always said — and who is going', until then // HOST-05c (2026-12-20): and the going line, always said — an event with no spots has none left, so spotsLeft: null joins the made-up event; `{ invite: null, spots: null, rsvpBy: null }` and who can come alone until then

  // AN ITEM WITH NO EVENT is no entry: thrown by name.
  const market = stop.days.flatMap((d) => liveDayItemsOf(stop, d).map((item) => ({ d, item }))).find(({ item }) => item.row.kind === 'Night Market') ?? assert.fail('the market is an item');
  assert.equal(market.item.row.host, null);
  assert.throws(() => liveJoinItemOf(market.d, market.item), (thrown: unknown) => thrown instanceof LiveJoinWordsError && thrown.name === 'LiveJoinWordsError' && thrown.message === 'liveJoinItemOf: the Night Market on 2027-03-07 hands no hosted event — only an item whose row hands one is an entry');

  // THE LEAF: its six imports — no prisma, nothing of next, no react — and no clock; its words typed once, and none of them holds a long dash.
  const leaf = code(LEAF);
  assert.deepEqual(specsOf(leaf, LEAF), ['./liveStops', './liveStopWords', './tripPostWords', './tripPostPageWords', './books/functionalCurrency', './operations/hostedEvents']);
  for (const spec of specsOf(leaf, LEAF)) assert.doesNotMatch(spec, /prisma|^next\b|^react\b|^@prisma/, spec);
  assert.ok(leaf.includes("import type { LiveDayItem, LiveStopDay } from './liveStops';"), 'of the reader it takes two types and no code');
  assert.doesNotMatch(leaf, /new Date|Date\.now|process\.env|\bfetch\s*\(|\bcatch\b/);
  for (const words of ["'Invitation text'", "'RSVP by'", "'Spots / Going'", "'Expected Cost'", '`About ${functionalMoneyWords(cents)} each`']) assert.equal(count(leaf, words), 1, `${words} is typed once`); // CARDS-01 (2026-12-21): the four labels — the labels 'The invite', 'Who can come', 'Spots', 'Answer by', 'Cost' and the four modes' sentences until then; none of them in the leaf now
  for (const words of [...Object.values(LIVE_JOIN_LABELS), /* CARDS-01 (2026-12-21): and ...Object.values(LIVE_JOIN_MODE_WORDS), gone, until then */ liveJoinCostWords(1800), LIVE_EVENTS_JOIN, ...Object.values(liveSectionWords('picks', stop, { places: false, joins: true }))]) assert.ok(!words.includes('—'), `${words}: no long dash`); // BLOG-01 (2026-12-20): the events' words when they hold joins alone, and its Join me word — `...Object.values(liveSectionWords('join', stop))`, the join section's, until then
});

// ── T5 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

test('T5 THE PAGE (the view RENDERED — renderToStaticMarkup, as blogLive01.test.ts runs it): with hosted rows ahead — four tabs, `Events` second; the events section second, numbered 02, its Join me row open first (BLOG-01, 2026-12-20: five tabs, `Join me` first, the join section first, numbered 01, until then); one entry per hosted item, in order, each a card of that row, its band first; each name a link that carries data-live-pick and its date; each line under its label; the journal’s own markup and classes. (HOST-05c, 2026-12-20: each entry’s Going line among its lines, and after them its button row as the page draws it before the guests’ route answers — the mode’s own button, disabled). With none — the markup is the page as BLOG-01 draws it for the same stop (main’s until then), by a hash (DAYCAL-01, 2026-12-19: with each day’s list put back as main drew it — a day’s items are bars on its hours now — and the bar of a row that hands an event carries a chip that opens the section, the fourth thing a page with joins holds more) (BLOG-02, 2026-12-20: the events hold the stop’s two places too — the stay’s and the supper’s, each a vendor’s row, been or not — so the section’s title reads “Past & Upcoming Events.”, its total at its right, its intro the place line and Join me’s, and each TYPE’s bubble and hidden row follow Join me’s; with none, the events are drawn holding those places alone, and a page less its events is the page BLOG-01 draws, by the same hash; each chip wears data-live-join-mark) (ITIN-01, 2026-12-20: the days’ tab the itinerary’s own, and a page less its events the page ITIN-01 draws — the days section in the itinerary’s own words — by its hash; BLOG-01’s until then) (BLOG-04 (2026-12-21): the hosted events alone — no total, no TYPE’s bubble or row, no place’s card, the intro Join me’s alone; seven entries, the brunch’s first; once the swim has closed, the stay’s and the brunch’s drawn, gone by; a stop with no hosted event draws no events, and once none is ahead its events hold them all, each gone by)', async () => {
  const live = (await readAt(BEFORE_ALL)).live;
  const stop = stopOf(live);
  const html = markupOf(live);
  const page = readPage(html);
  // FOUR TABS, `Events` second — each opens its own section, in the page's order (BLOG-01, 2026-12-20: five, `Join me` first, until then).
  assert.deepEqual(tabsOf(page), [['#live-routine', 'Daily routine'], ['#live-picks', 'Events'], ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']]); // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-01 (2026-12-20): [['#live-join', 'Join me'], ['#live-routine', 'Daily routine'], ['#live-picks', 'My picks'], ['#live-costs', 'Costs'], ['#live-journal', 'Daily journal']] until then
  const sections = sectionsOf(page);
  assert.deepEqual(sections.map((s) => s.attrs.id), ['live-routine', 'live-picks', 'live-journal', 'live-costs'], 'a section a tab, in the tabs’ order'); // BLOG-01 (2026-12-20): ['live-join', 'live-routine', 'live-picks', 'live-costs', 'live-journal'] until then
  assert.deepEqual(sections.map((s) => textOf(only(under(s, (e) => e.attrs.class === 'ts-post-section__eyebrow'), 'eyebrow')).slice(0, 2)), ['01', '02', '03', '04'], 'numbered by its place'); // BLOG-01 (2026-12-20): ['01', '02', '03', '04', '05'] until then
  assert.deepEqual([...LIVE_SECTION_KEYS], ['routine', 'picks', 'journal', 'costs']); // BLOG-01 (2026-12-20): ['join', 'routine', 'picks', 'costs', 'journal'] until then
  assert.deepEqual(LIVE_SECTION_IDS, { routine: 'live-routine', picks: 'live-picks', costs: 'live-costs', journal: 'live-journal' }); // BLOG-01 (2026-12-20): and join: 'live-join', first, until then
  // THE SECTION, SECOND, numbered 02 — the events, whose Join me row, open first, holds the joins (BLOG-01, 2026-12-20: the join section, first, numbered 01, until then): its head by the one section component, its four words the words leaf's.
  const join = sections[1]; // BLOG-01 (2026-12-20): sections[0] until then
  assert.deepEqual(join.attrs, { id: 'live-picks', 'aria-label': 'Events', class: 'ts-post-section', 'data-trip-post-section': 'picks' }); // BLOG-01 (2026-12-20): { id: 'live-join', 'aria-label': 'Join me', class: 'ts-post-section ts-post-section--first', 'data-trip-post-section': 'join' } until then
  assert.deepEqual(sections.map((s) => s.attrs.class), ['ts-post-section ts-post-section--first', 'ts-post-section', 'ts-post-section', 'ts-post-section'], 'the first section alone is the first — the routine’s'); // BLOG-01 (2026-12-20): sections.slice(1), the four after the join section, each 'ts-post-section', until then
  assert.deepEqual(liveSectionWords('picks', stop, { places: true, joins: true }), { tab: 'Events', eyebrow: 'The events', title: 'Past & Upcoming Events.', intro: 'Every place on this stop, one kind at a time, with what it cost against my plan. Join me holds what’s coming up that you can join.' }); // BLOG-02 (2026-12-20): the section's one title, and its two lines — it holds the stop's two places too, the stay's and the supper's, each a vendor's row, been or not — { places: false, joins: true }, title 'Upcoming Events.' and intro 'Every place I’ve been on this stop, one kind at a time, with what it cost against my plan. Tap one to see its day. Join me holds what’s coming up that you can join.' until then // BLOG-01 (2026-12-20): the events' words when they hold joins alone — liveSectionWords('join', stop), { tab: 'Join me', eyebrow: 'Come along', title: 'Join me.', intro: 'Things on my plan here that you can come to.' }, until then
  // ONE ENTRY PER HOSTED ITEM, in order — the whole section, tag by tag: nothing in it but its head and the events' body, which holds one bubble, Join me's, pressed, and its row, open, the list between the row's two steps (BLOG-01, 2026-12-20: its head and its list until then).
  const entries = liveJoinsOf(stop).map(({ day, item }) => liveJoinItemOf(day, item));
  assert.equal(entries.length, 7); // BLOG-04 (2026-12-21): 7 — the brunch's among them; 6 until then
  const BANDS = ['ts-live-events__band ts-post-ink--activity', /* BLOG-04 (2026-12-21): the brunch's first — a day row, its TYPE's ink */ 'ts-live-events__band ts-live-events__band--plain', 'ts-live-events__band ts-live-events__band--plain', 'ts-live-events__band ts-live-events__band--plain', 'ts-live-events__band ts-post-ink--entertainment', 'ts-live-events__band ts-post-ink--moto', 'ts-live-events__band ts-post-ink--meals']; // BLOG-01 (2026-12-20): each card's band: its TYPE's ink, as the hours bar inks it, else plain — the stay, the pass and the ferry are cost rows, which hold no TYPE of the day
  assert.deepEqual(drawnOf(join).slice(0, 2), ['section', join.attrs]); assert.equal(join.kids.length, 4, 'its head’s three and the events’ body'); // BLOG-01 (2026-12-20): the whole section, drawnOf(join), until then — the three below, then the list
  assert.deepEqual(join.kids.slice(0, 3).map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid))), [
    ['p', { class: 'ts-post-section__eyebrow' }, ['02 / The events']], // BLOG-01 (2026-12-20): ['01 / Come along'] until then
    ['h2', { class: 'ts-post-section__title' }, ['Past & Upcoming Events.']], // BLOG-04 (2026-12-21): the title alone — the places' total beside it (['div', { class: 'ts-live-events__headline' }, [the title, ['p', { class: 'ts-live-events__total' }, ['2 places']]]]) removed // BLOG-02 (2026-12-20): the section's one title, its total beside it, never inside the h2 — ['h2', { class: 'ts-post-section__title' }, ['Upcoming Events.']] until then // BLOG-01 (2026-12-20): ['Join me.'] until then
    ['p', { class: 'ts-post-section__intro' }, ['Join me holds what’s coming up that you can join.']], // BLOG-04 (2026-12-21): Join me's intro alone — the places' line before it, 'Every place on this stop, one kind at a time, with what it cost against my plan. ', removed // BLOG-02 (2026-12-20): the place line, then Join me's — ['Every place I’ve been on this stop, one kind at a time, with what it cost against my plan. Tap one to see its day. Join me holds what’s coming up that you can join.'] until then // BLOG-01 (2026-12-20): ['Things on my plan here that you can come to.'] until then
  ]);
  const body = join.kids[3]; if (typeof body === 'string') return assert.fail('the events’ body is an element');
  assert.deepEqual([body.tag, body.attrs, body.kids.length], ['div', { class: 'ts-live-events' }, 2], 'the events’ body: its bubbles and Join me’s row'); // BLOG-04 (2026-12-21): a row a TYPE removed — 4, '… and a row a TYPE', until then // BLOG-02 (2026-12-20): Join me's row and the two places' — the stay's TYPE and the supper's; 2, its bubbles and one row, until then
  assert.deepEqual(drawnOf(only(under(body, (e) => e.attrs.class === 'ts-live-events__bubbles'), 'bubbles')), ['div', { class: 'ts-live-events__bubbles' }, [['button', { type: 'button', class: 'ts-live-events__bubble ts-live-events__bubble--on', 'aria-pressed': 'true' }, ['Join me', ['span', { class: 'ts-live-events__count' }, ['7']]]]]], 'Join me’s bubble alone, pressed, with its count'); // BLOG-04 (2026-12-21): Join me's alone, its count 7 — the brunch's among them; ['6'], then a TYPE's each, the stay's and the supper's, removed, until then // BLOG-02 (2026-12-20): and the two places' TYPES after it, not pressed — Join me's alone, 'one bubble, Join me’s, pressed, with its count', until then
  assert.deepEqual(under(body, (e) => e.attrs.class === 'ts-live-events__row').map((row) => [row.attrs, elements(row).map((kid) => kid.attrs.class)]), [[{ class: 'ts-live-events__row' }, ['ts-live-events__rail']]], 'Join me’s row alone, open — no hidden — its rail alone'); // BLOG-04 (2026-12-21): each TYPE's row after it removed — '…; each TYPE’s hidden, its head and its rail' until then // BLOG-02 (2026-12-20): and the two TYPES' rows after it — Join me's alone, 'its row, open — no hidden — its rail alone', until then
  assert.deepEqual(elements(under(body, (e) => e.attrs.class === 'ts-live-events__rail')[0]).map((kid) => [kid.tag, kid.attrs.class, kid.attrs['aria-label']]), [['button', 'ts-post-step ts-live-events__step', 'Previous'], ['ul', 'ts-live-events__cards', 'Join me'], ['button', 'ts-post-step ts-live-events__step', 'Next']], 'the list between the row’s two steps'); // BLOG-02 (2026-12-20): Join me's rail, the first of three — only(…, 'rail'), the one, until then
  const PINS = [null, 'Harbor Hostel', null, null, null, null, 'Tin Roof Bar'].map((vendor) => (vendor === null ? null : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${vendor}, Port Lark`)}`)); const TAGS = [null, 'made.up_harborhostel', null, null, null, null, null]; // CARDS-01 (2026-12-21): a pin where a row holds a vendor — the stay's and the supper's, Google Maps' search of the vendor and its stop's city — and a bubble where a row holds a tag: the stay's, the fixture's own
  assert.deepEqual(drawnOf(only(under(body, (e) => e.tag === 'ul' && e.attrs['data-live-joins'] !== undefined), 'list')), ['ul', { class: 'ts-live-events__cards', tabindex: '0', 'aria-label': 'Join me', 'data-live-joins': 'true' }, entries.map((entry, at) => entryOf(entry, BANDS[at], PINS[at], TAGS[at]))]); // CARDS-01 (2026-12-21): and each its pin and its tag — entryOf(entry, BANDS[at]) until then // BLOG-02 (2026-12-20): Join me's list, the one that carries data-live-joins — `only(under(body, (e) => e.tag === 'ul'), 'list')`, the one list, until then // BLOG-01 (2026-12-20): ['ol', { class: 'ts-live-words', 'data-live-joins': 'true' }, entries.map(entryOf)] until then // BLOG-02 (2026-12-20): Join me's list, the one that carries data-live-joins — `only(under(body, (e) => e.tag === 'ul'), 'list')`, the one list, until then // BLOG-01 (2026-12-20): ['ol', { class: 'ts-live-words', 'data-live-joins': 'true' }, entries.map(entryOf)] until then
  // …and typed, as the page reads: each entry's day, its TYPE, its name's link, when it is, its mode, and each line under its label.
  const list = only(under(join, (e) => e.attrs['data-live-joins'] !== undefined), 'list of joins');
  assert.deepEqual(elements(list).map((li) => { // CARDS-01 (2026-12-21): its TYPE, its name and when, each its own line, its mode in none of them; the four lines, RSVP by before Spots / Going — its head of four, the mode last, and the six lines' labels, until then // HOST-05c (2026-12-20): each entry's going line, after its spots — the lines without it until then
    const head = elements(li).slice(1, 4); // CARDS-01 (2026-12-21): its TYPE, its name and when, each its own line after its band — one head, only(under(li, (e) => e.attrs.class === 'ts-live-words__head'), 'head'), until then
    const name = only(under(li, (e) => e.attrs.class === 'ts-live-words__name'), 'name link'); // CARDS-01 (2026-12-21): by its class — the head's one link until then; a pin may stand before it
    return [li.attrs['data-live-join'], head.map((e) => `${e.tag}.${e.attrs.class}`).join(' '), head.map(textOf), name.attrs, under(li, (e) => e.attrs['data-live-join-line'] !== undefined).map((line) => [line.attrs['data-live-join-line'], ...elements(line).map((p) => `${p.attrs.class}=${textOf(p)}`)])];
  }), [
    ['2027-03-04', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Brunch', 'Brunch', 'Thu Mar 4 · 10am'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-04' }, [['invite', 'ts-live-words__label=Invitation text', `ts-live-words__text=${BRUNCH_INVITE}`], ['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet'], ['cost', 'ts-live-words__label=Expected Cost', 'ts-live-words__text=About $10.00 each']]], // BLOG-04 (2026-12-21): the brunch's — its row went, its event still ahead; no entry until then
    ['2027-03-04', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Harbor Hostel', 'Harbor Hostel', 'Thu Mar 4 · 3pm'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-04' }, [['invite', 'ts-live-words__label=Invitation text', `ts-live-words__text=${STAY_INVITE}`], ['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet'], ['cost', 'ts-live-words__label=Expected Cost', 'ts-live-words__text=About $360.00 each']]],
    ['2027-03-05', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Reef Pass', 'three days of the reef', 'Fri Mar 5 · 8am'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-05' }, [['invite', 'ts-live-words__label=Invitation text', `ts-live-words__text=${PASS_INVITE}`], ['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet'], ['cost', 'ts-live-words__label=Expected Cost', 'ts-live-words__text=About $60.00 each']]],
    ['2027-03-05', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Harbor Ferry', 'Harbor Ferry', 'Fri Mar 5 · 8:15am'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-05' }, [['invite', 'ts-live-words__label=Invitation text', `ts-live-words__text=${FERRY_INVITE}`], ['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet'], ['cost', 'ts-live-words__label=Expected Cost', 'ts-live-words__text=About $12.00 each']]],
    ['2027-03-05', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Tide Walk', 'Tide Walk', 'Fri Mar 5 · 8:15am'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-05' }, [['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet']]],
    ['2027-03-06', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Sunrise Swim', 'Sunrise Swim', 'Sat Mar 6 · 6:30am'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-06' }, [['invite', 'ts-live-words__label=Invitation text', `ts-live-words__text=${SWIM_INVITE}`], ['rsvpBy', 'ts-live-words__label=RSVP by', 'ts-live-words__text=Fri Mar 5 · 12:45am'], ['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet · 6 left'], ['cost', 'ts-live-words__label=Expected Cost', 'ts-live-words__text=About $18.00 each']]],
    ['2027-03-06', 'p.ts-post-chip__kind p.ts-live-events__title p.ts-live-words__when', ['Supper Club', 'Tin Roof Bar', 'Sat Mar 6 · 7pm'], { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': '2027-03-06' }, [['rsvpBy', 'ts-live-words__label=RSVP by', 'ts-live-words__text=Sat Mar 6 · 12pm'], ['going', 'ts-live-words__label=Spots / Going', 'ts-live-words__text=No one yet · 4 left']]],
  ]);
  // The invite is TEXT, as typed: its spaces and its line break are in the markup, and what a page must escape is escaped — never markup.
  assert.equal(count(html, '<p class="ts-live-words__text">  Bring a towel.\n  We meet at the old slip.  </p>'), 1);
  assert.equal(count(html, '<p class="ts-live-words__text">Ride over with me &lt;made up&gt; &amp; &quot;quoted&quot;</p>'), 1);
  // Each name's link opens the journal's section and carries its day — a day the journal holds — as a pick's link does.
  const journalDays = under(sections[2], (e) => e.attrs['data-live-day'] !== undefined).map((e) => e.attrs['data-live-day']); // BLOG-01 (2026-12-20): sections[2], the days before the costs — sections[4] until then
  for (const link of under(join, (e) => e.tag === 'a' && !['ts-live-events__map', 'ts-live-events__pin', 'ts-live-events__instagram'].includes(e.attrs.class))) { // CARDS-01 (2026-12-21): a card's pin and its bubble links out too — e.attrs.class !== 'ts-live-events__map' until then // BLOG-02 (2026-12-20): each name's — a place's card's too — its Map ↗ a link out; every link in the section until then
    assert.equal(link.attrs.href, `#${sections[2].attrs.id}`); // BLOG-01 (2026-12-20): sections[4] until then
    assert.ok(journalDays.includes(link.attrs['data-live-pick']), `${link.attrs['data-live-pick']} is a day of the journal`);
  }
  assert.deepEqual([under(join, (e) => e.tag === 'a' && !['ts-live-events__map', 'ts-live-events__pin', 'ts-live-events__instagram'].includes(e.attrs.class)).length, under(join, (e) => e.tag === 'a' && e.attrs.class === 'ts-live-events__map').length], [7, 0]); // CARDS-01 (2026-12-21): the pins and the bubble set aside with Map ↗ — e.attrs.class !== 'ts-live-events__map' until then // BLOG-04 (2026-12-21): the seven joins' names alone — the two places' names and their Map ↗ removed; [8, 2] until then // BLOG-02 (2026-12-20): the six joins' names and the two places', and the two places' Map ↗ — `under(join, (e) => e.tag === 'a').length`, 6, until then
  assert.deepEqual(under(page, (e) => e.attrs['data-live-joins'] !== undefined || e.attrs['data-live-join'] !== undefined || e.attrs['data-live-join-line'] !== undefined).filter((e) => !under(join, () => true).includes(e)), [], 'no join is drawn outside its section');
  // Nothing of a guest, no id, no address and no instant of an event is on the page.
  for (const event of EVENTS) for (const hidden of [event.id, event.step_id, event.occurrence_at.toISOString(), ...(event.rsvp_by === null ? [] : [event.rsvp_by.toISOString()])]) assert.ok(!html.includes(hidden), `${hidden} is not on the page`);
  assert.doesNotMatch(html, /guest/i);
  for (const kind of ['Roof Yoga', 'Shop Talk', 'Drift Dive']) assert.ok(!html.includes(kind), `${kind} is on no page`);

  // AS THE CLOCK GOES BY: once the swim's time to answer by has gone, its entry says the state's own words; the stay's entry, whose instant has gone, is not drawn. BLOG-04 (2026-12-21): the stay's entry and the brunch's, whose instants have gone, are drawn first, gone by — with no rsvpBy line.
  const later = (await readAt(SWIM_CLOSED)).live;
  const laterPage = readPage(markupOf(later));
  const laterJoin = sectionsOf(laterPage)[1]; // BLOG-01 (2026-12-20): the events, after the routine — sectionsOf(laterPage)[0], the join section, until then
  assert.equal(laterJoin.attrs.id, 'live-picks'); // BLOG-01 (2026-12-20): 'live-join' until then
  assert.deepEqual(elements(only(under(laterJoin, (e) => e.attrs['data-live-joins'] !== undefined), 'list')).map((li) => [li.attrs['data-live-join'], textOf(only(under(li, (e) => e.attrs.class === 'ts-live-words__name'), 'name')), under(li, (e) => e.attrs['data-live-join-line'] === 'rsvpBy').map(textOf)]), [ // CARDS-01 (2026-12-21): the name's link by its class — the card's one link until then; RSVP by — Answer by until then
    ['2027-03-04', 'Brunch', []], ['2027-03-04', 'Harbor Hostel', []], ['2027-03-05', 'three days of the reef', []], ['2027-03-05', 'Harbor Ferry', []], ['2027-03-05', 'Tide Walk', []], ['2027-03-06', 'Sunrise Swim', ['RSVP byRSVPs are closed']], ['2027-03-06', 'Tin Roof Bar', ['RSVP bySat Mar 6 · 12pm']], // BLOG-04 (2026-12-21): the brunch's and the stay's first, gone by — the five ahead alone until then
  ]);

  // WITH NONE — no tab, no section, and the page is MAIN'S, byte for byte: the same stop with no hosted event; and with every event, once none is ahead. BLOG-01 (2026-12-20): and, no place been either, no events — the page as BLOG-01 draws it (main's until then). BLOG-02 (2026-12-20): the events drawn, holding the stop's two places alone — the stay's and the supper's, each a vendor's row, been or not — and nothing of a join; less its events (lessEvents, below), the page as BLOG-01 draws it, byte for byte. BLOG-04 (2026-12-21): with no hosted event the events are not drawn at all — no tab, no section — and the page whole is that page less its events, byte for byte; once none is ahead the events hold every hosted row's but the skipped one's, each gone by, saying so, with no button and no JOIN mark on a bar — and less its events, the page is as before.
  // BLOG-02 (2026-12-20): A PAGE LESS ITS EVENTS — its events section cut whole, the events' tab taken away, and the days and the costs numbered one back: the page BLOG-01 drew where the events held no join and no place been. The cut, the tab and the numbering were the page with joins' alone, below, until then.
  const swaps: readonly (readonly [string, string])[] = [ // BLOG-01 (2026-12-20): the events' tab taken away, and the days and the costs numbered one back — the join's tab first and on, the routine's section made the first, and four sections numbered one back, until then
    ['<a href="#live-picks" class="ts-post-tab">Events</a>', ''],
    ...[3, 4].map((n): readonly [string, string] => [`<p class="ts-post-section__eyebrow">0${n} / `, `<p class="ts-post-section__eyebrow">0${n - 1} / `]),
  ];
  const lessEvents = (markup: string): string => {
    const from = markup.indexOf('<section id="live-picks"'); // BLOG-01 (2026-12-20): '<section id="live-join"' until then
    const to = markup.indexOf('</section>', from) + '</section>'.length;
    assert.ok(from > 0 && count(markup.slice(from, to), '<section') === 1, 'the events section, whole'); // BLOG-01 (2026-12-20): 'the join section, whole' until then
    let less = `${markup.slice(0, from)}${markup.slice(to)}`;
    for (const [drawn, bare] of swaps) { assert.equal(count(less, drawn), 1, `${drawn} is drawn once`); less = less.replace(drawn, bare); }
    return less;
  };
  for (const [what, answer, [sha, length], drawn] of [['no hosted event', (await readAt(BEFORE_ALL, [])).live, MAIN_PAGE_NO_EVENT, 0], ['none ahead', (await readAt(NONE_AHEAD)).live, MAIN_PAGE_NONE_AHEAD, 7]] as const) { // BLOG-04 (2026-12-21): and the entries each draws — none, and no events, with no hosted event; seven, each gone by, once none is ahead — the three alone until then
    const markup = markupOf(answer);
    const bare = readPage(markup);
    assert.deepEqual(tabsOf(bare), [['#live-routine', 'Daily routine'], ...(drawn === 0 ? [] : [['#live-picks', 'Events']]), ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']], `${what}: ${drawn === 0 ? 'three tabs — no events’' : 'four tabs, the events’ second'}`); // BLOG-04 (2026-12-21): the events' tab only where they are drawn — four tabs, `${what}: four tabs, the events’ second`, in each until then // ITIN-01 (2026-12-20): the days' tab the itinerary's own, 'Trip itinerary' — 'Daily journal', the typed post's, until then // BLOG-02 (2026-12-20): the events drawn, holding the stop's two places — [['#live-routine', 'Daily routine'], ['#live-journal', 'Daily journal'], ['#live-costs', 'Costs']], `${what}: three tabs`, until then // BLOG-01 (2026-12-20): no place been and no join, so no events — [['#live-routine', 'Daily routine'], ['#live-picks', 'My picks'], ['#live-costs', 'Costs'], ['#live-journal', 'Daily journal']], `${what}: four tabs`, until then
    assert.deepEqual(sectionsOf(bare).map((s) => [s.attrs.id, s.attrs.class]), [['live-routine', 'ts-post-section ts-post-section--first'], ...(drawn === 0 ? [] : [['live-picks', 'ts-post-section']]), ['live-journal', 'ts-post-section'], ['live-costs', 'ts-post-section']], `${what}: ${drawn === 0 ? 'three sections' : 'four sections'}, the routine’s first`); // BLOG-04 (2026-12-21): the events' section only where they are drawn — four, `${what}: four sections, …`, in each until then // BLOG-02 (2026-12-20): the events' among them, second — three, `${what}: three sections, the routine’s first`, until then // BLOG-01 (2026-12-20): the picks' among them, four, until then
    if (drawn === 0) assert.ok(!markup.includes('live-join') && !markup.includes('Join me') && !markup.includes('data-live-join'), `${what}: nothing of a join`); else assert.deepEqual([count(markup, 'data-live-join="'), count(markup, '<p class="ts-live-events__gone">It already happened</p>'), count(markup, 'class="ts-live-summary__button'), count(markup, 'data-live-join-mark')], [drawn, drawn, 0, 0], `${what}: every entry gone by — it says so, with no button — and no bar a JOIN mark`); /* CARDS-01 (2026-12-21): its state's words at its foot, and no join button — '<span class="ts-live-words__state">It already happened</span>' in its head, and no button row, 'ts-live-summary__buttons', until then */ // BLOG-04 (2026-12-21): nothing of a join, in each, until then // BLOG-02 (2026-12-20): of a join — `${what}: nothing of the section` until then
    const asMain = asMainDrew(drawn === 0 ? markup : lessEvents(markup), stopOf(answer)); /* BLOG-04 (2026-12-21): the page whole where no events are drawn — less its events in each until then */ assert.deepEqual([sha256(asMain), asMain.length], [sha, length], `${what}: less its events, and with each day’s list put back as main drew it, the page is as ITIN-01 draws it, byte for byte`); /* ITIN-01 (2026-12-20): as ITIN-01 draws it — the days section in the itinerary’s own words — `…, the page is as BLOG-01 draws it, byte for byte` until then */ /* BLOG-02 (2026-12-20): less its events — asMainDrew(markup, stopOf(answer)), the page whole, `${what}: with each day’s list …`, until then */ // BLOG-01 (2026-12-20): `${what}: …, the page is main’s, byte for byte` until then — assert.notEqual(asMain, markup, `${what}: and the lists are what changed`); // DAYCAL-01 (2026-12-19): the open day's items stand as bars on its hours, so the page is main's in everything but its day lists — [sha256(markup), markup.length], `${what}: the page is main’s, byte for byte`, until then
  }
  // …and THE PAGE WITH JOINS IS THE PAGE WITH NONE AND FOUR THINGS MORE: the tab, the section, each later section numbered one on (the routine's no longer the first) and — DAYCAL-01 (2026-12-19) — a chip on each hosted row's bar, which opens the section. Taken away, it is the page with none, character for character — and, its day lists put back as main drew them, main's, byte for byte. THREE THINGS MORE, the chips not among them, until then. BLOG-01 (2026-12-20): the events' tab and section, the days and the costs numbered one on, and the chips, which open the events — the routine's the first either way; the join's tab and section, first, until then.
  // BLOG-02 (2026-12-20): the page with none holds the events too, its places alone — so each page is taken less its events (lessEvents, above), and the page with joins is the page with none, less the same, and the chips; its section cut, its tab taken away and its numbering put back here, on it alone, until then.
  let without = lessEvents(html);
  const CHIP = /<a href="#live-picks" class="ts-post-chip" data-live-join-mark="true">([^<]*)<\/a>/g; /* BLOG-02 (2026-12-20): and data-live-join-mark — the events' body opens Join me on its press; class="ts-post-chip">, the mark alone, until then */ /* BLOG-01 (2026-12-20): a chip opens the events — href="#live-join" until then */ assert.deepEqual([...without.matchAll(CHIP)].map((m) => m[1]), ['Open · Join me', 'Open · Join me', 'Idea · Join me', 'Open · Join me', 'Idea · Join me', 'RSVP · Join me', 'Apply · Join me'], 'a chip a hosted row, in the journal’s order — the brunch, the stay, the pass, the ferry, the walk, the swim, the supper — each its mode, then the section’s tab words'); /* BLOG-04 (2026-12-21): the brunch's first, its row gone, its event ahead — the six from the stay's on until then */ without = without.replace(CHIP, ''); assert.equal(without, markupOf((await readAt(BEFORE_ALL, [])).live), 'less its events and its chips, the page with joins is the page with none, which draws no events'); /* BLOG-04 (2026-12-21): the page with none whole — it draws no events; lessEvents(markupOf(…)), 'less its events and its chips, the page with joins is the page with none, less its events', until then */ /* BLOG-02 (2026-12-20): the page with none less its events too — markupOf(…), whole, 'less its tab, its section, its numbering and its chips, the page with joins is the page with none', until then */ const withoutAsMain = asMainDrew(without, stop); assert.deepEqual([sha256(withoutAsMain), withoutAsMain.length], [...MAIN_PAGE_NO_EVENT], 'and, its day lists put back as main drew them, main’s page'); // DAYCAL-01 (2026-12-19): the chips taken away too, the page held against the page with none as it is drawn now, and against main's with the day lists put back — [sha256(without), without.length] against MAIN_PAGE_NO_EVENT, 'less its tab, its section and its numbering, the page with joins is main’s page', until then
});

// ── T6 · BY CONTENT ──────────────────────────────────────────────────────────────────────────────────────────────

test('T6 BY CONTENT: handOver’s third argument and its one caller; the event handed by its own function, by name, nothing spread (HOST-05a, 2026-12-19: its ten — its five until then); no `Date.now` and no `new Date()` with no argument in liveStops.ts or liveJoinWords.ts; LIVE_STOP_FACTS the twenty-one and livePasses’ four as main has them; the joins asked by the page alone — by the events’ leaf (BLOG-01, 2026-12-20: by the view until then) — never by the reader, the read or the loader (HOST-05c, 2026-12-20: each join carries its button’s facts beside its words — joinFactsOf, by name — and its entry ends with the button); the loader’s key; the view types no word of the section, which follows the routine’s, a comment where the join section stood (BLOG-01, 2026-12-20: the join section, first, joined to the routine’s with no space, until then) (BLOG-02, 2026-12-20: the events’ leaf handed the instant the sheet was read, the section’s one title typed once, and its total beside its title — the head’s two classes and its p) (BLOG-04 (2026-12-21): the hand-over’s rule — none with no event or a skipped row, an event gone by handed, `past` the eleventh; each join’s facts none on a past one; the section with no `beside`, its total, its TYPES and its map words gone)', () => {
  const reader = code(READER);
  // handOver takes the read's instant, third — and its one caller hands it `at.readAt`.
  assert.equal(count(reader, 'function handOver(row: LedgerSheetRow, stay: boolean, readAt: string): LiveStopRow {'), 1);
  assert.deepEqual(reader.match(/\bhandOver\([^)]*\)/g), ['handOver(row: LedgerSheetRow, stay: boolean, readAt: string)', 'handOver(row, order === stop.order, at.readAt)'], 'typed once, called once');
  assert.deepEqual(reader.match(/\bhandOverHost\(/g), ['handOverHost(', 'handOverHost('], 'the event’s hand-over: typed once, asked once — by handOver');
  assert.equal(count(reader, ', host: handOverHost(row, readAt),'), 1);
  // THE EVENT'S HAND-OVER, whole — the rule's four, in order; the ten by name (HOST-05a, 2026-12-19; the five until then); nothing spread; a text that is no instant thrown by name. BLOG-04 (2026-12-21): the rule's three — no event, or a skipped row, hands none; else its eleven, `past` the last, whatever the clock says.
  const handFrom = reader.indexOf('function handOverHost(');
  const hand = reader.slice(handFrom, reader.indexOf('\n', handFrom));
  assert.equal(hand.trim(), 'function handOverHost(row: LedgerSheetRow, readAt: string): LiveStopHost | null { const went = wentOf(row); if (row.host === null || went === SKIPPED_WORD) return null; const time = hostedTimeOf({ instant: instantNamed(row.address.instant, `a hosted row\'s own instant`), rsvpBy: row.host.rsvpBy === null ? null : instantNamed(row.host.rsvpBy, `a hosted row\'s time to answer by`) }, instantNamed(readAt, `readAt`)); return { id: row.host.id, mode: row.host.mode, spots: row.host.spots, going: row.host.going, applied: row.host.applied, spotsLeft: spotsLeftOf(row.host.spots, row.host.going), full: fullOf(row.host.spots, row.host.going), rsvpBy: row.host.rsvpByAt === null ? null : { date: row.host.rsvpByAt.date, time: row.host.rsvpByAt.time }, closed: time === \'closed\', invite: row.host.invite, past: time === \'past\' }; }'); // BLOG-04 (2026-12-21): a row that went hands its event, and one gone by too, saying `past` — `… || went === WENT_WORD || went === SKIPPED_WORD) return null; …; if (time === 'past') return null; return { …, invite: row.host.invite }; }` until then // HOST-05a (2026-12-19): the ten by name — the id, going and applied as the row holds them, spots left and full by the one rule each — `return { mode: row.host.mode, spots: row.host.spots, rsvpBy: …, closed: …, invite: row.host.invite }` until then
  assert.equal(count(hand, '...'), 0, 'nothing is spread from the row or its event');
  assert.equal(count(reader, 'const instantNamed = (text: string, what: string): Date => { const at = instantOf(text); if (at === null) throw new LiveStopsError(`liveStopsOf: ${what} ${JSON.stringify(text)} is no instant — an event is not read against it`); return at; };'), 1, 'the one reader of an instant, and a throw by name');
  assert.equal(count(reader, 'hostedTimeOf('), 1, 'past and closed are asked of the one rule, once');
  assert.equal(count(reader, 'export interface LiveStopHost { id: string; mode: HostMode; spots: number | null; going: number; applied: number; spotsLeft: number | null; full: boolean; rsvpBy: { date: string; time: string } | null; closed: boolean; invite: string | null; past: boolean }'), 1); // BLOG-04 (2026-12-21): and `past`, the eleventh — `…; invite: string | null }` until then // HOST-05a (2026-12-19): the ten, in order — `{ mode: HostMode; spots: number | null; rsvpBy: …; closed: boolean; invite: string | null }` until then
  assert.equal(count(reader, 'inDay: boolean; host: LiveStopHost | null;'), 1, 'after inDay, on its line');
  assert.equal(count(reader, "export const LIVE_STOP_SAID = ['booking', 'stay', 'inDay', 'host'] as const;"), 1);
  // NO CLOCK: neither pure file reads one — and the reader names no Date of its own at all.
  for (const file of [READER, LEAF, WORDS, HOSTED]) assert.doesNotMatch(code(file), /Date\.now|new Date\(\s*\)|performance\.now|process\.hrtime/, `${file} reads no clock`);
  for (const file of [READER, LEAF, WORDS]) assert.doesNotMatch(code(file), /new Date|process\.env|\bfetch\s*\(/, `${file} makes no Date`);
  assert.deepEqual(specsOf(reader, READER), ['./wasHere', './wasHereWords', './experienceWords', './tripFigures', './tripPostPageWords', './liveStopWords', './operations/stopRecord', './operations/hostedEvents', './operations/locationClass', './operations/ledger'], 'the reader’s imports: no prisma, nothing of next, no react');
  for (const file of [READER, WORDS, LEAF]) for (const spec of specsOf(code(file), file)) assert.doesNotMatch(spec, /prisma|^next\b|^react\b/, `${file}: ${spec}`);
  // THE FACTS AND THE PRIVACY RULE, as main has them — typed, and by their lines' hash.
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
  assert.equal(count(reader, 'const passing = sheet.map((row, order) => ({ row, order })).filter(({ row }) => livePasses(row));'), 1, 'a row that fails goes no further than this line');
  // THE JOINS are asked at render, by the page alone: the reader types them once and never calls them; the read and the loader never do. BLOG-01 (2026-12-20): asked by the events' leaf (livePlaces.ts), which the view asks — by the view itself until then.
  assert.equal(count(reader, "export interface LiveJoin { day: LiveStopDay; item: LiveDayItem } export function liveJoinsOf(stop: Pick<LiveStop, 'days' | 'costs'>): LiveJoin[] { return stop.days.flatMap((day) => liveDayItemsOf(stop, day).filter((item) => item.row.host !== null).map((item) => ({ day, item }))); }"), 1);
  assert.equal(count(reader, 'liveJoinsOf('), 1, 'typed once in the reader, called nowhere in it');
  for (const file of [READ, LOAD]) for (const name of ['liveJoinsOf', 'liveJoinItemOf', 'liveJoinWords']) assert.equal(count(code(file), name), 0, `${file} names no ${name}`);
  const view = code(VIEW);
  assert.equal(count(view, "const events = livePlacesOf(stop); const drawn = LIVE_SECTION_KEYS.filter((key) => (key !== 'routine' || hasHours || summaryCards.length > 0) && (key !== 'picks' || events !== null));"), 1, 'worked out once, beside `drawn` — which keeps the events only where there is a join'); /* BLOG-04 (2026-12-21): the stop alone — the joins alone; `livePlacesOf(stop, readAt)`, '… only where there is a place or a join', until then */ /* BLOG-02 (2026-12-20): the leaf handed the instant the sheet was read — the page's day — and a place any on the plan: `livePlacesOf(stop)`, 'a place been or a join', until then */ assert.equal(count(code(PLACES_LEAF), 'liveJoinsOf(stop).map(({ day, item }) => ({ item: liveJoinItemOf(day, item), facts: factsOf(item), '), 1, 'each join’s words and its button’s facts — none on one gone by (factsOf) — in the leaf'); /* BLOG-04 (2026-12-21): factsOf — `facts: joinFactsOf(item), `, 'each join’s words and its button’s facts, in the leaf', until then */ // BLOG-01 (2026-12-20): the joins worked out in the view, `const joins = liveJoinsOf(stop).map(({ day, item }) => ({ ...liveJoinItemOf(day, item), facts: joinFactsOf(item) })); const drawn = …`, keeping the join section only where there was a join, until then
  assert.deepEqual([count(view, 'liveJoinsOf('), count(view, 'liveJoinItemOf('), count(code(PLACES_LEAF), 'liveJoinsOf('), count(code(PLACES_LEAF), 'liveJoinItemOf(')], [0, 0, 1, 1]); // BLOG-01 (2026-12-20): [count(view, 'liveJoinsOf('), count(view, 'liveJoinItemOf(')], [1, 1] until then
  assert.ok(view.includes("import type { PublishedSummary } from '@/lib/stopSummaryRead'; import { LIVE_PLACES_JOIN_KEY, livePlacesOf } from '@/lib/livePlaces'; import LivePlaces from './LivePlaces';"), 'the events’ leaf and body are imported on the line that stood'); // BLOG-01 (2026-12-20): "…; import { liveJoinsOf } from '@/lib/liveStops'; import { liveJoinItemOf } from '@/lib/liveJoinWords';", 'the two new names are imported on a line that stood', until then
  assert.ok(view.includes("import { liveDayItemsOf, liveJournalOpenDay, liveRowFilled, type LiveStop } from '@/lib/liveStops';"), 'the reader’s import above stands as it stood');
  // THE KEPT READ: the key is 11 (HOST-05a, 2026-12-19: an answer kept under 10 holds no event's id and no count; 10 until then) — an answer kept under 9 hands no event. BLOG-01 (2026-12-20): 12 — an answer kept under 11 holds no place he has been. BLOG-02 (2026-12-20): 13 — an answer kept under 12 holds the places been alone. ITIN-01 (2026-12-20): 14 — an answer kept under 13 holds a place all of whose rows were skipped, and a skipped row's budget in a plan. BLOG-04 (2026-12-21): 15 — an answer kept under 14 holds no past event and no `past`.
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-15';"), 1); // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — 'live-stops-10' until then
  assert.equal(count(load, '}, [LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS });'), 1);
  assert.deepEqual(load.match(/live-stops-\d+/g), ['live-stops-15'], 'no code of the loader names another key'); // BLOG-04 (2026-12-21): ['live-stops-15'] — ['live-stops-14'] until then // ITIN-01 (2026-12-20): ['live-stops-14'] — ['live-stops-13'] until then // BLOG-02 (2026-12-20): ['live-stops-13'] — ['live-stops-12'] until then // BLOG-01 (2026-12-20): ['live-stops-11'] until then // HOST-05a (2026-12-19): ['live-stops-10'] until then
  assert.ok(comments(LOAD).includes("'live-stops-9' until a row handed its hosted event while it is still ahead (HOST-04, 2026-12-18); an answer kept under that key hands no event."), 'the key’s dated note, in that line’s own way');

  // THE VIEW TYPES NO WORD OF THE SECTION — read as TypeScript's own parser reads it: under the section's element, no text is typed, and every string is a class, the section's key, or a link's '#'.
  const tree = ts.createSourceFile(VIEW, view, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const sectionsFound: ts.JsxElement[] = [];
  const find = (node: ts.Node): void => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(tree) === 'PostSection' && node.openingElement.attributes.getText(tree) === "{...head('picks')}") sectionsFound.push(node); /* BLOG-04 (2026-12-21): its attributes `{...head('picks')}` alone — the total beside its title gone; `.startsWith("{...head('picks')} beside={")` until then */ /* BLOG-02 (2026-12-20): and the total beside its title — its attributes `{...head('picks')}` alone until then */ // BLOG-01 (2026-12-20): the events — head('join') until then
    ts.forEachChild(node, find);
  };
  find(tree);
  assert.equal(sectionsFound.length, 1, 'the one section, drawn by the one section component with head(’picks’)'); // BLOG-01 (2026-12-20): head(’join’) until then
  const typed: string[] = [];
  const strings: string[] = [];
  const attributes: string[] = [];
  const tags: string[] = [];
  const read = (node: ts.Node): void => {
    if (ts.isJsxText(node)) { if (!node.containsOnlyTriviaWhiteSpaces) typed.push(node.getText(tree)); } // BLOG-01 (2026-12-20): a text node of white space that holds a line break is no node at all (JSX drops it) — the section spans lines now; every text node was pushed until then
    else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) strings.push(node.text);
    else if (ts.isTemplateExpression(node)) strings.push(node.head.text, ...node.templateSpans.map((span) => span.literal.text));
    if (ts.isJsxAttribute(node)) attributes.push(node.name.getText(tree));
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) tags.push(node.tagName.getText(tree));
    ts.forEachChild(node, read);
  };
  read(sectionsFound[0]);
  assert.deepEqual(typed, [], 'no text node under the section: not a word, not a space');
  assert.deepEqual(strings, ['picks', '#', ''], 'every string: the key and the journal’s #'); // BLOG-04 (2026-12-21): the head's two classes, the total's line's and its own, gone with it — ['picks', 'ts-live-events__headline', 'ts-live-events__total', '#', ''], '… the head’s two classes …', until then // BLOG-02 (2026-12-20): and the total's — its line's class, the title's and its own, beside the title — ['picks', '#', ''], 'every string: the key and the journal’s #', until then // BLOG-01 (2026-12-20): the section hands the events' body its words, rows and inks — the entries' markup is the body's: ['join', 'ts-live-words', 'ts-live-words__item', 'ts-live-words__head', 'ts-post-chip__kind', '#', '', 'ts-live-words__name', 'ts-live-words__when', 'ts-live-words__state', 'ts-live-words__label', 'ts-live-words__text'], 'every string: the key, the journal’s own classes, and the link’s #', until then
  assert.deepEqual(tags, ['PostSection', 'LivePlaces']); // BLOG-04 (2026-12-21): the total's p gone — ['PostSection', 'p', 'LivePlaces'] until then // BLOG-02 (2026-12-20): and the total's p, beside the title — ['PostSection', 'LivePlaces'] until then // BLOG-01 (2026-12-20): ['PostSection', 'ol', 'li', 'p', 'span', 'a', 'span', 'span', 'div', 'p', 'p', 'LiveJoinButton'] until then — // HOST-05c (2026-12-20): the entry ends with its join button, its facts spread — no attribute typed, so the attributes below stand; it ended with its lines until then
  assert.deepEqual(attributes, ['bubbles', 'joinKey', 'opens', 'joins', 'journal', 'earlier', 'later']); // BLOG-04 (2026-12-21): the section's beside and its total's class, `types` and `map` gone — ['beside', 'className', 'bubbles', 'joinKey', 'opens', 'types', 'joins', 'journal', 'map', 'earlier', 'later'] until then // BLOG-02 (2026-12-20): and the section's beside, and its total's class — ['bubbles', …, 'later'] until then // BLOG-01 (2026-12-20): ['className', 'data-live-joins', 'key', 'className', 'data-live-join', 'className', 'className', 'href', 'className', 'data-live-pick', 'className', 'className', 'key', 'data-live-join-line', 'className', 'className'] until then
  for (const words of ['Join me', 'Come along', 'Things on my plan', 'The invite', 'Who can come', 'Answer by', 'About ', 'Just an idea', 'Anyone can come', 'Anyone, but', 'Ask to come', 'RSVPs are closed']) assert.equal(count(view, words), 0, `the view types no "${words}"`);
  assert.deepEqual([count(code(WORDS), "return { tab: LIVE_EVENTS_TAB, eyebrow: LIVE_EVENTS_EYEBROW, title: LIVE_EVENTS_TITLE, intro: liveEventsIntroWords(holds) };"), count(code(WORDS), "export const LIVE_EVENTS_JOIN = 'Join me';")], [1, 1], 'the section’s four words, and Join me’s, typed once in the words leaf'); /* BLOG-02 (2026-12-20): its one title — `title: liveEventsTitleWords(holds)` until then */ // BLOG-01 (2026-12-20): the events' — "case 'join': return { tab: 'Join me', eyebrow: 'Come along', title: 'Join me.', intro: 'Things on my plan here that you can come to.' };", once, until then
  assert.equal(count(code(WORDS), "export const LIVE_SECTION_KEYS = ['routine', 'picks', 'journal', 'costs'] as const;"), 1, '’join’ gone, the days before the costs'); // BLOG-01 (2026-12-20): "['join', 'routine', 'picks', 'costs', 'journal']", '’join’ first', until then
  // The section stands after the routine's, a dated comment first in the body where the join section stood; nothing between the comment and the routine's but a line break, which is drawn as nothing. BLOG-01 (2026-12-20): the join section FIRST in the body, joined to the routine's with NO SPACE — a space between two expressions on one line is drawn — until then.
  const expression = sectionsFound[0].parent.parent.parent; // the section, in its parentheses, after `&&`, in its braces
  assert.ok(ts.isJsxExpression(expression) && expression.getText(tree).startsWith("{events !== null && drawn.includes('picks') && ("), 'the section stands in one expression: drawn only where the leaf hands its words and `drawn` keeps it'); // BLOG-01 (2026-12-20): "{drawn.includes('join') && (<PostSection {...head('join')}>" until then
  const holder = expression.parent;
  if (!ts.isJsxElement(holder)) return assert.fail('the expression stands in an element');
  assert.equal(holder.openingElement.getText(tree), '<div className="ts-post__inner ts-post__body">', 'the body’s own element');
  // A text node of white space that holds a line break is no node at all (JSX drops it); any other is DRAWN — the body types none.
  assert.deepEqual(holder.children.filter((kid) => ts.isJsxText(kid) && !kid.containsOnlyTriviaWhiteSpaces).map((kid) => kid.getText(tree)), [], 'the body types no text node that is drawn — not a word, not a space');
  const kids = holder.children.filter((kid) => !ts.isJsxText(kid));
  assert.ok(ts.isJsxExpression(kids[0]) && kids[0].expression === undefined && kids[2] === expression, 'first in the body, a comment where the join section stood — nothing drawn; the events, the third'); // BLOG-01 (2026-12-20): assert.equal(kids[0], expression, 'the join section is the first thing in the body') until then
  assert.ok(ts.isJsxExpression(kids[1]) && kids[1].getText(tree).startsWith("{drawn.includes('routine') && ("), 'the routine’s is the second');
  assert.ok(holder.children.slice(holder.children.indexOf(kids[0]) + 1, holder.children.indexOf(kids[1])).every((kid) => ts.isJsxText(kid) && kid.containsOnlyTriviaWhiteSpaces), 'nothing stands between the comment and the routine’s but a line break — no space is drawn'); // BLOG-01 (2026-12-20): assert.equal(kids[0].getEnd(), kids[1].getStart(tree), 'nothing stands between the two — no space is drawn') until then
  assert.equal(holder.children.indexOf(kids[1]) - holder.children.indexOf(kids[0]), 2, 'one node between them: that line break'); // BLOG-01 (2026-12-20): 1, 'no node between them at all', until then
  assert.equal(count(view, "</PostSection>)}{drawn.includes('routine') && ("), 0); // BLOG-01 (2026-12-20): 0 — the join section, and the seam it shared with the routine's, gone; 1 until then
  assert.equal(count(view, "LIVE_SECTION_IDS: Readonly<Record<LiveSectionKey, string>> = { routine: 'live-routine', picks: 'live-picks', costs: 'live-costs', journal: 'live-journal' };"), 1); // BLOG-01 (2026-12-20): with join: 'live-join' first until then
  assert.equal(count(view, "const SECTION_HOOKS: Readonly<Record<LiveSectionKey, string>> = { routine: 'routine', picks: 'picks', costs: 'cost', journal: 'days' };"), 1); // BLOG-01 (2026-12-20): with join: 'join' first until then
  // The page file and the journal need no change: a link that carries data-live-pick opens the journal on its day, whichever section holds it.
  assert.ok(code('src/components/trip/LiveStopJournal.tsx').includes("closest('a[data-live-pick]')"), 'the journal listens for any such link');
});

// ── T7 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

test('T7 NOTHING ELSE MOVED: the law, the registry, everything under prisma, the middleware (BLOG-01, 2026-12-20: the styles before it until then — a file this step never changed), the journal (BLOG-02, 2026-12-20: no longer held — a file this step never changed), the cards, the front door, the one read, the two prompts’ files, the page file, the sheet’s rules and its answer (HOST-05a, 2026-12-19: as HOST-05a leaves them — an event’s id and its guests counted; main’s until then), hostKeep.ts, the hosting route and every file under the workbench byte for byte main’s (HOST-05b, 2026-12-19: but the front door law’s clause, re-said by ruling); the five lengths; no migration; no new rule in globals.css — every class the section wears has its rule there already (DAYCAL-01, 2026-12-19: the styles and the journal are held as DAYCAL-01 leaves them — the nine rules of the open day as bars, and the list that wears them; main’s until then) (HOST-05c, 2026-12-20: the styles as HOST-05c leaves them — two of those rules gain the bar fixes, no rule added)', () => {
  // The files this step does not change, each whole.
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file} is main’s, byte for byte`);
  assert.equal(Object.keys(MAIN_WHOLE).length, 10); // SHEETWORDS-01 (2026-12-21): 10 — ledger.ts removed; 11 until then. BLOG-02 (2026-12-20): 11 — the journal removed; 12 until then. STATEMENTS-01 (2026-12-20): 12 — the law's entry and the registry's removed; 14 until then. BLOG-01 (2026-12-20): 14, the styles gone from it; 15 until then
  // PINS-01 (2026-12-20): two folders (prisma and src/components/workbench), each by its files' count and one hash — a snapshot of main; removed
  // THE FIVE LENGTHS: every addition joined a line that stood.
  assert.deepEqual([READER, WORDS, VIEW, LOAD, HOSTED].map((file) => linesOf(file).length), [827, 597, 322, 40, 602]); // BLOG-01 (2026-12-20): the reader's 827 and the words' 597 — the places he has been and the events' words; [771, 536, …] until then
  // NO MIGRATION: the folder as main lists it, its latest dated one HOST-02's; none names this step.
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  // PINS-01 (2026-12-20): the migrations list's hash, its count, its dated count and its newest — a snapshot of main; removed
  assert.deepEqual(migrations.filter((name) => /host_?04/i.test(name)), []);
  // NO NEW RULE in globals.css: the file is main's (BLOG-01, 2026-12-20: its bytes held above until then — a file this step never changed), it names nothing of the section's own, and every class the section wears has its rule there already — scoped to the live page, which the section stands in.
  const css = whole(GLOBALS);
  assert.equal(count(css, 'live-join'), 0, 'no rule names the section');
  for (const rule of ['.ts-live .ts-live-words {', '.ts-live .ts-live-words__item {', '.ts-live .ts-live-words__item:first-child {', '.ts-live .ts-live-words__head {', '.ts-live .ts-live-words__name {', '.ts-live .ts-live-words__when, .ts-live .ts-live-words__state {', '.ts-live .ts-live-words__label {', '.ts-live .ts-live-words__text {', '.ts-post-chip__kind {']) assert.equal(count(css, rule), 1, `${rule} … stands`);
  assert.ok(/\.ts-live \.ts-live-words__text \{[^}]*white-space: pre-line;/.test(css), 'a line’s text keeps its line breaks, as the journal’s does');
  assert.equal(count(code(VIEW), '<div className="ts-post ts-live" data-live-stop={stop.id} data-live-stop-state={stop.state}>'), 1, 'the page is the live page’s own element: the section stands inside it');
});
