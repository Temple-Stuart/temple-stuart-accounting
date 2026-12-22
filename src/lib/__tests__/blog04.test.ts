/**
 * BLOG-04 (Alex, 2026-12-21): PAST & UPCOMING EVENTS HOLDS THE HOSTED EVENTS ALONE. The stop's events section draws Join me's cards and
 * nothing else — the hosted events gone by as well as those ahead, one gone by headed by STATE_WORDS.past and with no button row; a row
 * recorded Skipped hands no card. The TYPE rows, their place cards and the total beside the title go. No join on the stop: no section.
 *   E1 THE JOINS ALONE · E2 NO JOIN, NO SECTION · E3 NOTHING OF A PLACE · (E4 lifted) · E5 PAST AND UPCOMING · E6 SKIPPED, WENT, NO RECORD ·
 *   E7 NOTHING OF A GUEST, NO INSTANT.
 * Each RUNS the one read over a made-up stop — the Time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the live tests'
 * stand-in client (liveStopFixture.ts), its hosted events and their guests handed in, then the pure reader (liveStops.ts liveStopsOf) —
 * and RENDERS the stop's page (renderToStaticMarkup, as blogLive01.test.ts does), read whole, tag by tag. The two cards of events still
 * ahead are held to the markup main's own code (3e7ec2b8) draws for the same rows, typed below — CARDS-01 (2026-12-21): until then; that
 * check removed (PINS-01: CARDS-01 redrew the card), their lines and their buttons held.
 * No database, no browser, no network, no clock. Every place, vendor, plan, event, invite, guest, id, day, clock and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FLIGHT, OWNER, PASS, STAY, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { WENT_WORD } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { STATE_WORDS, type HostMode } from '../operations/hostedEvents';
import { liveJoinsOf, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_EVENTS_JOIN, LIVE_EVENTS_JOIN_INTRO, LIVE_EVENTS_TITLE, liveSectionWords, liveStopsAround } from '../liveStopWords';
import { liveJoinItemOf } from '../liveJoinWords';
import { joinFactsOf } from '../liveJoinAct';
import { LIVE_PLACES_JOIN_KEY, livePlacesOf, type LivePlacesJoin } from '../livePlaces';
import LiveStopView from '@/components/trip/LiveStopView';
import LivePlaces from '@/components/trip/LivePlaces';

Object.assign(globalThis, { React });

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the stay at Port Lark from 2027-03-04, its flight in the day before and its
// pass — and seven made-up plans of this file's, every clock UTC. The stop is read at 16:00 on its first day: the paddle (06:00), the
// bakery (09:00) and the kite (14:00) have gone by; the kayak, the supper, the sail and the market are ahead. Three rows are a vendor's —
// the stay's, the supper's and the market's — so the stop holds places as well as joins.

const DAY_1 = '2027-03-04';
const DAY_2 = '2027-03-05';
const DAY_3 = '2027-03-06';
/** Gone by at the read, its row recorded: it went — hosted, Open, no spots. */
const PADDLE: Plan = { id: 'paddle', kind: 'Dawn Paddle', account: '9960', day: DAY_1, start: '06:00', minutes: 60, dollars: 8, record: { outcome: 'done', cents: 800 } };
/** Gone by at the read, its row recorded: skipped — hosted, an idea; a vendor's row. */
const BAKERY: Plan = { id: 'bakery', kind: 'Bakery Run', account: '9500', day: DAY_1, start: '09:00', minutes: 30, dollars: 6, vendor: { name: 'Crumb Shed' }, record: { outcome: 'skipped' } };
/** Gone by at the read, with no record — hosted, RSVP, three spots and a time to answer by. */
const KITE: Plan = { id: 'kite', kind: 'Kite Hour', account: '9960', day: DAY_1, start: '14:00', minutes: 60, dollars: 12 };
/** Ahead — hosted, RSVP, four spots, all taken, and a time to answer by. */
const REEF: Plan = { id: 'reef', kind: 'Reef Kayak', account: '9960', day: DAY_2, start: '09:00', minutes: 120, dollars: 30 };
/** Ahead, a vendor's row with no budget — hosted, Apply, six spots. */
const SUPPER: Plan = { id: 'lampsupper', kind: 'Lamp Supper', account: '9500', day: DAY_2, start: '19:00', minutes: 120, dollars: null, vendor: { name: 'Lamp Room Grill', why: 'a made-up grill by the quay' } };
/** Ahead, its row recorded: skipped — hosted, Open. */
const SAIL: Plan = { id: 'sail', kind: 'Sail Out', account: '9960', day: DAY_3, start: '10:00', minutes: 120, dollars: 20, record: { outcome: 'skipped' } };
/** Ahead, a vendor's row — it hosts nothing. */
const MARKET: Plan = { id: 'quaymarket', kind: 'Quay Market', account: '9500', day: DAY_3, start: '17:00', minutes: 90, dollars: 9, vendor: { name: 'Quay Stalls' } };
const PLANS: readonly Plan[] = [FLIGHT, STAY, PASS, PADDLE, BAKERY, KITE, REEF, SUPPER, SAIL, MARKET];

/** A guest's row as its table holds it — every column, made up. */
interface DbGuest { readonly id: string; readonly event_id: string; readonly user_id: string; readonly status: string; readonly note: string | null; readonly decided_at: Date | null; readonly created_at: Date; readonly updated_at: Date }
/** A hosted event as its table holds it, on its plan's one line at that line's own instant — and its guests, as the relation hands them. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly DbGuest[] }

const GUEST_NOTE = 'Made-up note: I can bring a spare kite';
const DECIDED = '2027-02-11T10:00:00.000Z';
const JOINED = '2027-02-10T09:00:00.000Z';
const CHANGED = '2027-02-12T11:00:00.000Z';
/** An event's made-up guests, a row a status: an applicant's note, a time decided where the host answered, and the rest. */
const guestsOf = (eventId: string, statuses: readonly string[]): DbGuest[] => statuses.map((status, i) => ({
  id: `guest-row-${eventId}-${i + 1}`, event_id: eventId, user_id: `guest-user-made-up-${eventId}-${i + 1}`, status, note: status === 'applied' ? GUEST_NOTE : null,
  decided_at: status === 'accepted' || status === 'declined' ? new Date(DECIDED) : null, created_at: new Date(JOINED), updated_at: new Date(CHANGED),
}));
const eventOf = (plan: Plan, mode: HostMode, spots: number | null, rsvpBy: string | null, invite: string | null, statuses: readonly string[]): DbEvent => {
  if (plan.start === undefined || plan.start === null) return assert.fail(`${plan.id}: an event stands at its line's own clock`);
  const id = `ev-${plan.id}`;
  return { id, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite, guests: guestsOf(id, statuses) };
};
const PADDLE_INVITE = 'Paddle out at first light (made up)';
const REEF_INVITE = 'Two to a boat (made up)';
const SUPPER_INVITE = 'Tell me why you would come (made up)';
const EVENTS: readonly DbEvent[] = [
  eventOf(PADDLE, 'open', null, null, PADDLE_INVITE, ['in', 'in', 'applied']),
  eventOf(BAKERY, 'idea', null, null, 'Warm rolls first (made up)', ['in']),
  eventOf(KITE, 'rsvp', 3, '2027-03-04T12:00:00.000Z', null, ['in', 'applied', 'declined']),
  eventOf(REEF, 'rsvp', 4, '2027-03-05T06:00:00.000Z', REEF_INVITE, ['in', 'in', 'accepted', 'accepted', 'applied']),
  eventOf(SUPPER, 'apply', 6, null, SUPPER_INVITE, ['accepted', 'applied', 'applied', 'out']),
  eventOf(SAIL, 'open', null, null, 'Out past the point (made up)', ['in']),
];
/** The only hosted rows recorded Skipped: the bakery's, gone by, and the sail's, ahead. */
const SKIPPED_ONLY: readonly DbEvent[] = EVENTS.filter((event) => event.id === 'ev-bakery' || event.id === 'ev-sail');

/** 16:00 on the stop's first day. */
const READ_AT = '2027-03-04T16:00:00.000Z';

/** THE ONE READ, as liveStopsRead.ts makes it (host04.test.ts readAt) — the sheet's span, the sheet's answer, the pure reader — at one instant. */
async function readAt(now: string, events: readonly DbEvent[] = EVENTS): Promise<LiveStopsAnswer> {
  const db = standIn({ ...tablesOf(PLANS), operations_hosted_events: events });
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
const stopOf = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one stop'); return answer.stops[0]; };
/** The stop page's props, as the route hands them (blogLive01.test.ts markupOf). */
const propsOf = (answer: LiveStopsAnswer) => ({ stop: stopOf(answer), readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] }); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, propsOf(answer)));
/** Every row a stop hands: its days' rows, then its cost rows. */
const rowOf = (stop: LiveStop, kind: string): LiveStopRow => {
  const found = [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)].filter((row) => row.kind === kind);
  assert.equal(found.length, 1, `one ${kind} on the stop`);
  return found[0];
};
/** The props a component is handed, wherever it stands in an element tree (host05c.test.ts handedTo). */
function handedTo(node: React.ReactNode, type: unknown): Record<string, unknown>[] {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => handedTo(kid, type));
  if (!React.isValidElement(node)) return [];
  const props = node.props as Record<string, unknown>;
  return [...(node.type === type ? [props] : []), ...handedTo(props.children as React.ReactNode, type)];
}

// ── A RENDERED PAGE, READ (host04.test.ts) ───────────────────────────────────────────────────────────────────────

/** An element of a rendered page: its tag, its attributes, and what it holds — elements and runs of text, in order. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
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
const classOf = (e: El): string[] => (e.attrs.class === undefined ? [] : e.attrs.class.split(' '));
const sectionsOf = (page: El): El[] => under(page, (e) => e.tag === 'section' && classOf(e).includes('ts-post-section'));
const tabsOf = (page: El): [string, string][] => under(page, (e) => e.tag === 'a' && classOf(e).includes('ts-post-tab')).map((a) => [a.attrs.href, textOf(a)]);
/** The events section of a page, or null where it draws none. */
const eventsOf = (page: El): El | null => { const found = sectionsOf(page).filter((s) => s.attrs.id === 'live-picks'); assert.ok(found.length <= 1, 'at most one events section'); return found.length === 0 ? null : found[0]; };
/** An element as its tag, its attributes and what it holds — nothing set aside, so a stray node or attribute fails. */
type Drawn = [string, Readonly<Record<string, string>>, (Drawn | string)[]];
const drawnOf = (el: El): Drawn => [el.tag, el.attrs, el.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid)))];
/** The markup of the events section, cut whole from the page. */
const sectionMarkupOf = (html: string): string => {
  const from = html.indexOf('<section id="live-picks"');
  assert.ok(from > 0, 'the events section is drawn');
  return html.slice(from, html.indexOf('</section>', from) + '</section>'.length);
};
/** The markup of each card of the events section, in its order. */
const cardsMarkupOf = (html: string): string[] => sectionMarkupOf(html).match(/<li class="ts-live-events__card"[\s\S]*?<\/li>/g) ?? [];

// ── THE CARDS, EACH AS DRAWN ─────────────────────────────────────────────────────────────────────────────────────

/** A card of an event gone by, as the section draws it: its band; its TYPE, its name's link (it opens its day) and when, each its own line; its lines — Spots / Going its count alone, and no rsvpBy line; then its foot, its row's one cell "It already happened", and no button (CARDS-01, 2026-12-21: its head — its TYPE, its name's link to its day, when, and "It already happened" where the mode stands — and its lines, no button row, until then). Its band its TYPE's ink, as the hours bar inks it (the palette by the TYPES' order on the stop's hours). */
const pastCardOf = (date: string, band: string, kind: string, when: string, lines: readonly (readonly [string, string, string])[]): Drawn => ['li', { class: 'ts-live-events__card', 'data-live-join': date }, [
  ['span', { class: band, 'aria-hidden': 'true' }, []],
  // CARDS-01 (2026-12-21): its TYPE, its name's link and when, each its own line — one head until then, a <p class="ts-live-words__head"> holding them as spans
  ['p', { class: 'ts-post-chip__kind' }, [kind]],
  ['p', { class: 'ts-live-events__title' }, [['a', { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': date }, [kind]]]],
  ['p', { class: 'ts-live-words__when' }, [when]],
  ...lines.map(([key, label, text]): Drawn => ['div', { 'data-live-join-line': key }, [['p', { class: 'ts-live-words__label' }, [label]], ['p', { class: 'ts-live-words__text' }, [text]]]]),
  // CARDS-01 (2026-12-21): "It already happened" at its foot, its row's one cell, no button — in its head until then, a <span class="ts-live-words__state"> where the mode stood
  ['div', { class: 'ts-live-events__foot' }, [['div', { class: 'ts-live-events__buttons' }, [['p', { class: 'ts-live-events__gone' }, ['It already happened']]]]]],
]];
const PADDLE_CARD = pastCardOf(DAY_1, 'ts-live-events__band ts-post-ink--moto', 'Dawn Paddle', 'Thu Mar 4 · 6am', [['invite', 'Invitation text', PADDLE_INVITE], ['going', 'Spots / Going', '2'], ['cost', 'Expected Cost', 'About $8.00 each']]); // CARDS-01 (2026-12-21): the lines' labels, and no mode line — ['invite', 'The invite', …], ['mode', 'Who can come', 'Anyone can come'], ['going', 'Going', '2'], ['cost', 'Cost', …] until then
const KITE_CARD = pastCardOf(DAY_1, 'ts-live-events__band ts-post-ink--meals', 'Kite Hour', 'Thu Mar 4 · 2pm', [['going', 'Spots / Going', '1'], ['cost', 'Expected Cost', 'About $12.00 each']]); // CARDS-01 (2026-12-21): the lines' labels, and no mode line and no spots line — ['mode', 'Who can come', 'Anyone, but I need a count'], ['spots', 'Spots', '3'], ['going', 'Going', '1'], ['cost', 'Cost', …] until then
// CARDS-01 (2026-12-21): REEF_ON_MAIN and SUPPER_ON_MAIN — the two cards ahead as main's own code (3e7ec2b8) drew them, typed — removed with the two checks that read them, E3's and E5's (PINS-01: CARDS-01 redrew a card ahead, its head, its lines' labels and its button's row, lines BLOG-04 never wrote)

// ── E1 · THE JOINS ALONE ─────────────────────────────────────────────────────────────────────────────────────────

test('E1 THE JOINS ALONE (RUN livePlacesOf, and the view RENDERED): a stop that holds places and joins — the events hold Join me’s cards alone: no TYPE row, no total, Join me’s bubble alone, opened first; Join me’s intro line alone under the one title, “Past & Upcoming Events.” (STOPPAGE-01, 2026-12-21: the head no longer held here — the page draws no small heading and no intro, PINS-01); each card the Join me section’s own words for its item, and its button’s facts joinFactsOf’s, as before', async () => {
  const live = await readAt(READ_AT);
  const stop = stopOf(live);
  // THE STOP HOLDS PLACES — the reader reads them still — AND JOINS: two gone by, two ahead.
  assert.ok(stop.places.length > 0, 'the stop holds places');
  const joins = liveJoinsOf(stop);
  assert.deepEqual(joins.map(({ item }) => [item.row.kind, item.row.host?.past]), [['Dawn Paddle', true], ['Kite Hour', true], ['Reef Kayak', false], ['Lamp Supper', false]]);
  // THE LEAF, BUILT FROM THE JOINS ALONE.
  const events = livePlacesOf(stop) ?? assert.fail('the stop holds joins: its events are drawn');
  assert.deepEqual(Object.keys(events), ['holds', 'words', 'bubbles', 'opens', 'joins'], 'what it holds, its words, its bubble, the one opened first and Join me’s cards — no total, no TYPE row');
  assert.deepEqual(events.holds, { places: false, joins: true });
  assert.deepEqual(events.words, liveSectionWords('picks', stop, { places: false, joins: true }));
  assert.deepEqual([events.words.title, events.words.intro], [LIVE_EVENTS_TITLE, LIVE_EVENTS_JOIN_INTRO]);
  assert.deepEqual([events.words.title, events.words.intro], ['Past & Upcoming Events.', 'Join me holds what’s coming up that you can join.']);
  assert.deepEqual(events.bubbles, [{ key: LIVE_PLACES_JOIN_KEY, label: LIVE_EVENTS_JOIN, count: 4 }], 'Join me’s bubble alone');
  assert.equal(events.opens, LIVE_PLACES_JOIN_KEY, 'it opens Join me');
  assert.deepEqual(events.joins.map((join): LivePlacesJoin['item'] => join.item), joins.map(({ day, item }) => liveJoinItemOf(day, item)), 'each card the Join me section’s own words for its item');
  assert.deepEqual(events.joins.map((join) => [join.kind, join.category]), joins.map(({ item }) => [item.row.kind, item.row.category]), 'and its row’s TYPE and account, which its ink reads');
  assert.deepEqual(events.joins.map((join) => join.facts), joins.map(({ item }) => (item.row.host?.past === true ? null : joinFactsOf(item))), 'its button’s facts joinFactsOf’s — none on one gone by');
  // THE PAGE: the section's head — its eyebrow, the one title alone, Join me's intro alone — and its body: Join me's bubble, pressed, and its row. STOPPAGE-01 (2026-12-21): its body alone held here.
  const page = readPage(markupOf(live));
  const section = eventsOf(page) ?? assert.fail('the events are drawn');
  // STOPPAGE-01 (2026-12-21): the head's three — its small heading ('02 / The events'), its title, Join me's intro — and the section's four (the head's three and the events' body) go: the live page draws no small heading and no intro now, lines BLOG-04 never changed (LiveStopView.tsx :105, TripPostView.tsx PostSection; PINS-01); the body is the section's last element (section.kids[3] until then).
  const body = section.kids[section.kids.length - 1];
  if (typeof body === 'string') return assert.fail('the events’ body is an element');
  assert.deepEqual([body.tag, body.attrs, elements(body).map((kid) => kid.attrs.class)], ['div', { class: 'ts-live-events' }, ['ts-live-events__bubbles', 'ts-live-events__row']], 'its bubbles and Join me’s row');
  assert.deepEqual(drawnOf(only(under(body, (e) => e.attrs.class === 'ts-live-events__bubbles'), 'bubbles')), ['div', { class: 'ts-live-events__bubbles' }, [['button', { type: 'button', class: 'ts-live-events__bubble ts-live-events__bubble--on', 'aria-pressed': 'true' }, ['Join me', ['span', { class: 'ts-live-events__count' }, ['4']]]]]], 'Join me’s bubble alone, pressed, counting every card');
  assert.deepEqual(under(body, (e) => classOf(e).includes('ts-live-events__row')).map((row) => [row.attrs, elements(row).map((kid) => kid.attrs.class)]), [[{ class: 'ts-live-events__row' }, ['ts-live-events__rail']]], 'Join me’s row alone, open — no hidden — its rail alone');
  assert.deepEqual(elements(only(under(body, (e) => e.attrs.class === 'ts-live-events__rail'), 'rail')).map((kid) => [kid.tag, kid.attrs.class, kid.attrs['aria-label']]), [['button', 'ts-post-step ts-live-events__step', 'Previous'], ['ul', 'ts-live-events__cards', 'Join me'], ['button', 'ts-post-step ts-live-events__step', 'Next']]);
  assert.deepEqual(under(body, (e) => e.tag === 'li').map((li) => [li.attrs['data-live-join'], textOf(only(under(li, (e) => classOf(e).includes('ts-live-words__name')), 'name'))]), [[DAY_1, 'Dawn Paddle'], [DAY_1, 'Kite Hour'], [DAY_2, 'Reef Kayak'], [DAY_2, 'Lamp Room Grill']], 'a card a join, and nothing else'); // CARDS-01 (2026-12-21): the name's link by its class — a card's one link until then; a pin may stand before it now
});

// ── E2 · NO JOIN, NO SECTION ─────────────────────────────────────────────────────────────────────────────────────

test('E2 NO JOIN, NO SECTION (RUN livePlacesOf, and the view RENDERED): a stop that holds places and no join — no hosted event at all, or none but rows recorded Skipped — livePlacesOf null, and the page draws no events: no tab, no section; the sections after it keep their order, each numbered from what is drawn (STOPPAGE-01, 2026-12-21: no number held — the page draws no small heading, PINS-01)', async () => {
  const withJoins = readPage(markupOf(await readAt(READ_AT)));
  assert.deepEqual(sectionsOf(withJoins).map((s) => s.attrs.id), ['live-routine', 'live-picks', 'live-journal', 'live-costs'], 'with joins: the events second');
  for (const [what, events] of [['no hosted event', []], ['every hosted row recorded Skipped', SKIPPED_ONLY]] as const) {
    const live = await readAt(READ_AT, events);
    const stop = stopOf(live);
    assert.ok(stop.places.length > 0, `${what}: the stop holds places`);
    assert.deepEqual(liveJoinsOf(stop), [], `${what}: no join`);
    assert.equal(livePlacesOf(stop), null, `${what}: no events`);
    const html = markupOf(live);
    const page = readPage(html);
    assert.equal(eventsOf(page), null, `${what}: no events section`);
    assert.deepEqual(tabsOf(page), [['#live-routine', 'Daily routine'], ['#live-journal', 'Trip itinerary'], ['#live-costs', 'Costs']], `${what}: no events tab`);
    const sections = sectionsOf(page);
    assert.deepEqual(sections.map((s) => s.attrs.id), sectionsOf(withJoins).map((s) => s.attrs.id).filter((id) => id !== 'live-picks'), `${what}: the sections after it in their order`);
    // STOPPAGE-01 (2026-12-21): each section's small heading, numbered from what is drawn (['01 / ', '02 / ', '03 / ']), goes — the live page draws none now, a line BLOG-04 never changed (LiveStopView.tsx :105, PINS-01).
    assert.deepEqual(sections.map((s) => s.attrs.class), ['ts-post-section ts-post-section--first', 'ts-post-section', 'ts-post-section'], `${what}: the routine’s the first`);
    for (const hook of ['live-picks', 'ts-live-events', 'data-live-join', 'Join me', 'Past &amp; Upcoming Events.']) assert.ok(!html.includes(hook), `${what}: nothing of the events — no ${hook}`);
  }
});

// ── E3 · NOTHING OF A PLACE ──────────────────────────────────────────────────────────────────────────────────────

/** The classes the places drew in the events, on main (LivePlaces.tsx, and the total beside the title in LiveStopView.tsx). */
const PLACE_CLASSES = ['ts-live-events__account', 'ts-live-events__chip', 'ts-live-events__head', 'ts-live-events__kind', 'ts-live-events__line', 'ts-live-events__map', 'ts-live-events__money', 'ts-live-events__name', 'ts-live-events__said', 'ts-live-events__stars', 'ts-live-events__tag', 'ts-live-events__headline', 'ts-live-events__total'];

test('E3 NOTHING OF A PLACE (the view RENDERED): the events section draws no TYPE bubble and no place card — no class a place wore, no place that hosts nothing, no Map ↗ — and none of the words “places”, “under plan”, “over plan” or “on plan”; Join me’s cards and their buttons as before (CARDS-01, 2026-12-21: a card ahead byte for byte main’s, removed — PINS-01; its button last, in its foot; a Join me card’s pin the section’s one Google Maps link)', async () => {
  const live = await readAt(READ_AT);
  const html = markupOf(live);
  const markup = sectionMarkupOf(html);
  const section = eventsOf(readPage(html)) ?? assert.fail('the events are drawn');
  // NO TYPE BUBBLE: one bubble, Join me's.
  assert.deepEqual(under(section, (e) => e.tag === 'button' && classOf(e).includes('ts-live-events__bubble')).map(textOf), ['Join me4']);
  // NO PLACE CARD: every card a join's; no class a place wore; neither place that hosts nothing — the stay's, the market's; no map link.
  assert.deepEqual(under(section, (e) => e.tag === 'li').map((li) => [li.attrs.class, li.attrs['data-live-join'] !== undefined]), [['ts-live-events__card', true], ['ts-live-events__card', true], ['ts-live-events__card', true], ['ts-live-events__card', true]]);
  for (const name of PLACE_CLASSES) assert.ok(!markup.includes(name), `no ${name}`);
  for (const words of ['Harbor Hostel', 'Quay Stalls', 'Crumb Shed', 'Map ↗', 'Coming up']) assert.ok(!markup.includes(words), `no ${words}`); assert.deepEqual([markup.split('maps').length - 1, under(section, (e) => (e.attrs.href ?? '').includes('maps')).map((e) => [e.tag, e.attrs.class])], [1, [['a', 'ts-live-events__pin']]], 'one Google Maps link: the supper card’s pin'); // CARDS-01 (2026-12-21): a Join me card's pin is the section's one Google Maps link; still no place card's Map ↗ and no ts-live-events__map — no 'maps' at all until then
  // NONE OF THE PLACES' WORDS.
  const text = textOf(section).toLowerCase();
  for (const words of ['places', 'under plan', 'over plan', 'on plan']) assert.ok(!text.includes(words), `the section says no “${words}”`);
  // JOIN ME'S CARDS AND THEIR BUTTONS AS BEFORE: each card ahead byte for byte main's for the same row, its button last.
  const cards = cardsMarkupOf(html);
  assert.equal(cards.length, 4);
  // CARDS-01 (2026-12-21): the two cards ahead, byte for byte main's (3e7ec2b8) — removed (PINS-01: CARDS-01 redrew them in lines BLOG-04 never wrote)
  assert.deepEqual(under(section, (e) => e.tag === 'li').slice(2).map((li) => { const foot = elements(li)[elements(li).length - 1]; return [foot.attrs.class, under(foot, (e) => e.tag === 'button').map(textOf)]; }), [['ts-live-events__foot', ['I’m in']], ['ts-live-events__foot', ['Ask to come']]], 'each ends with its mode’s button, in its foot'); // CARDS-01 (2026-12-21): in its foot — read off the markup, the button's row, ts-live-summary__buttons, last, until then
});

// E4 (the reader untouched) — lifted by BLOG-04's addendum: the reader changes in handOverHost alone (E6 and E7 hold it).

// ── E5 · PAST AND UPCOMING ───────────────────────────────────────────────────────────────────────────────────────

test('E5 PAST AND UPCOMING (the view RENDERED): a card of an event gone by says “It already happened” where its mode stands, its lines The invite, Who can come, Spots and Cost as before and Going its count alone — no “left”, no Full — no rsvpBy line, no button row; a card ahead byte for byte as before; every card in the day’s order, gone by or ahead; Join me’s count counts them all; and no day bar marks an event gone by (Alex, 2026-12-21: no JOIN mark on a past event) — the marks are the events ahead’s alone (CARDS-01, 2026-12-21: “It already happened” at its foot, its row’s one cell, no button; its lines Invitation text, Spots / Going — its count alone — and Expected Cost; a card ahead’s lines and its button held — byte for byte main’s, removed: PINS-01)', async () => {
  const live = await readAt(READ_AT);
  const stop = stopOf(live);
  const html = markupOf(live);
  const page = readPage(html);
  const section = eventsOf(page) ?? assert.fail('the events are drawn');
  const cards = under(section, (e) => e.tag === 'li');
  // IN THE DAY'S ORDER — liveJoinsOf's: each day of the stop in turn, a day's by the journal's clock — gone by or ahead.
  assert.deepEqual(cards.map((li) => [li.attrs['data-live-join'], textOf(only(under(li, (e) => e.attrs.class === 'ts-live-words__when'), 'when'))]), liveJoinsOf(stop).map(({ day, item }) => [day.date, liveJoinItemOf(day, item).when]));
  assert.deepEqual(cards.map((li) => under(li, (e) => classOf(e).includes('ts-live-events__gone')).map(textOf)), [[STATE_WORDS.past], [STATE_WORDS.past], [], []], 'gone by, gone by — its state’s words at its foot — then none: a card ahead draws its mode nowhere'); // CARDS-01 (2026-12-21): [STATE_WORDS.past, STATE_WORDS.past, 'RSVP', 'Apply'], each in its head's ts-live-words__state, until then
  // GONE BY: each card whole — no rsvpBy line, Going its count alone, no button row.
  assert.deepEqual(cards.slice(0, 2).map(drawnOf), [PADDLE_CARD, KITE_CARD]);
  for (const card of cards.slice(0, 2)) {
    assert.deepEqual(under(card, (e) => e.attrs['data-live-join-line'] === 'rsvpBy'), [], 'no rsvpBy line');
    assert.deepEqual(under(card, (e) => e.tag === 'button'), [], 'no button'); // CARDS-01 (2026-12-21): no button — its row holds its state's words now; no button row (ts-live-summary__buttons) until then
    const going = textOf(only(under(card, (e) => e.attrs['data-live-join-line'] === 'going'), 'going line'));
    assert.match(going, /^Spots \/ Going\d+$/, 'Spots / Going its count alone'); // CARDS-01 (2026-12-21): its label Spots / Going — /^Going\d+$/ until then
  }
  // AHEAD: its lines — Going its words, left or Full, and its rsvpBy line where it has one (CARDS-01, 2026-12-21: byte for byte main's (3e7ec2b8) until then — that pin removed, PINS-01: CARDS-01 redrew them in lines BLOG-04 never wrote)
  assert.deepEqual(cards.slice(2).map((li) => under(li, (e) => e.attrs['data-live-join-line'] !== undefined).map((line) => [line.attrs['data-live-join-line'], textOf(elements(line)[1])])), [[['invite', REEF_INVITE], ['rsvpBy', 'Fri Mar 5 · 6am'], ['going', 'Full · 4 of 4'], ['cost', 'About $30.00 each']], [['invite', SUPPER_INVITE], ['going', '1 of 6 · 5 left']]]);
  // THE COUNT COUNTS THEM ALL.
  assert.equal(textOf(only(under(section, (e) => e.attrs.class === 'ts-live-events__count'), 'count')), String(cards.length));
  assert.equal(cards.length, 4);
  // NO JOIN MARK ON AN EVENT GONE BY: a day bar marks the events ahead alone, each its mode and the events' tab words.
  assert.deepEqual([...html.matchAll(/<a href="#live-picks" class="ts-post-chip" data-live-join-mark="true">([^<]*)<\/a>/g)].map((m) => m[1]), ['RSVP · Join me', 'Apply · Join me'], 'the kayak’s and the supper’s marks alone');
});

// ── E6 · SKIPPED, WENT, NO RECORD ────────────────────────────────────────────────────────────────────────────────

test('E6 SKIPPED, WENT, NO RECORD (RUN liveStopsOf, and the view RENDERED): an event recorded Skipped is handed none and drawn nowhere — gone by or ahead; one whose row went and one with no record, each gone by, are handed theirs, saying `past`, and each drawn as a card gone by', async () => {
  const live = await readAt(READ_AT);
  const stop = stopOf(live);
  // THE READER: a skipped row hands none, gone by or ahead; a row that went and a row with no record, gone by, hand theirs — past.
  assert.deepEqual(['Bakery Run', 'Sail Out', 'Dawn Paddle', 'Kite Hour'].map((kind) => [kind, rowOf(stop, kind).went, rowOf(stop, kind).host === null ? null : rowOf(stop, kind).host?.past]), [
    ['Bakery Run', SKIPPED_WORD, null], ['Sail Out', SKIPPED_WORD, null], ['Dawn Paddle', WENT_WORD, true], ['Kite Hour', NOT_RECORDED_WORDS, true],
  ]);
  assert.deepEqual(rowOf(stop, 'Dawn Paddle').host, { id: 'ev-paddle', mode: 'open', spots: null, going: 2, applied: 1, spotsLeft: null, full: false, rsvpBy: null, closed: false, invite: PADDLE_INVITE, past: true, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link
  assert.deepEqual(rowOf(stop, 'Kite Hour').host, { id: 'ev-kite', mode: 'rsvp', spots: 3, going: 1, applied: 1, spotsLeft: 2, full: false, rsvpBy: { date: DAY_1, time: '12:00' }, closed: false, invite: null, past: true, whatsapp: null }); // STOPPAGE-01 (2026-12-21): and `whatsapp`, last — null, no TYPE of this world holds a link
  // THE PAGE: the skipped two drawn nowhere in the events; the two gone by, each a card gone by.
  const html = markupOf(live);
  const section = eventsOf(readPage(html)) ?? assert.fail('the events are drawn');
  const cards = under(section, (e) => e.tag === 'li');
  assert.deepEqual(cards.map((li) => textOf(only(under(li, (e) => classOf(e).includes('ts-live-words__name')), 'name'))), ['Dawn Paddle', 'Kite Hour', 'Reef Kayak', 'Lamp Room Grill']); // CARDS-01 (2026-12-21): the name's link by its class — a card's one link until then; a pin may stand before it now
  for (const words of ['Bakery Run', 'Sail Out', 'Warm rolls first (made up)', 'Out past the point (made up)']) assert.ok(!sectionMarkupOf(html).includes(words), `${words}: not in the events`);
  for (const words of ['Warm rolls first (made up)', 'Out past the point (made up)']) assert.ok(!html.includes(words), `${words}: an invite of a skipped event is nowhere on the page`);
});

// ── E7 · NOTHING OF A GUEST, NO INSTANT ──────────────────────────────────────────────────────────────────────────

test('E7 NOTHING OF A GUEST, NO INSTANT (the view RENDERED, and what it hands its client body): no guest — its row, its id, its note, its times — and no instant of an event is on the page or in what Join me’s cards are handed; a button’s facts stay the four, joinFactsOf’s, on a card ahead — and none on one gone by', async () => {
  const live = await readAt(READ_AT);
  const html = markupOf(live);
  const handed = handedTo(LiveStopView(propsOf(live)), LivePlaces);
  assert.equal(handed.length, 1, 'one events body');
  const wire = JSON.stringify(handed[0]);
  for (const event of EVENTS) {
    const hidden = [event.occurrence_at.toISOString(), ...(event.rsvp_by === null ? [] : [event.rsvp_by.toISOString()]), event.step_id, ...event.guests.flatMap((guest) => [guest.id, guest.user_id, ...(guest.note === null ? [] : [guest.note]), ...[guest.decided_at, guest.created_at, guest.updated_at].flatMap((at) => (at === null ? [] : [at.toISOString()]))])];
    for (const text of hidden) {
      assert.ok(!html.includes(text), `${event.id}: ${text} is not on the page`);
      assert.ok(!wire.includes(text), `${event.id}: ${text} is not handed to the cards`);
    }
    assert.ok(!html.includes(event.id), `${event.id}: no event’s id on the page`);
  }
  assert.doesNotMatch(html, /guest/i, 'nothing of a guest on the page');
  assert.doesNotMatch(wire, /guest/i, 'nothing of a guest handed to the cards');
  // THE BUTTON'S FACTS: the four, joinFactsOf's, on each card ahead; none on a card gone by.
  const joins = handed[0].joins as readonly LivePlacesJoin[];
  const stop = stopOf(live);
  assert.deepEqual(joins.map((join) => (join.facts === null ? null : Object.keys(join.facts))), [null, null, ['eventId', 'mode', 'closed', 'full'], ['eventId', 'mode', 'closed', 'full']]);
  assert.deepEqual(joins.map((join) => join.facts), liveJoinsOf(stop).map(({ item }) => (item.row.host?.past === true ? null : joinFactsOf(item))));
  assert.deepEqual(joins.slice(2).map((join) => join.facts), [{ eventId: 'ev-reef', mode: 'rsvp', closed: false, full: true }, { eventId: 'ev-lampsupper', mode: 'apply', closed: false, full: false }]);
});
