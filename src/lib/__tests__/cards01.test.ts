/**
 * CARDS-01 (Alex, 2026-12-21): A JOIN ME CARD, ROW BY ROW, ITS BUTTON AT ITS FOOT. A card on a stop's page holds its band; its TYPE, its
 * name — which opens the journal on its day, a map pin ahead of it when its row holds a vendor — and when, each its own element; then its
 * lines, Invitation text, RSVP by, Spots / Going and Expected Cost, in that order; then its foot, last: the line said, the row — one cell, the
 * join button or the sign-in link, each with the site's crest before its words, or, for an event gone by, its state's words and no
 * button — the route's message, and an Instagram bubble when its row holds a tag.
 *   C1 THE ORDER · C2 THE FOOT · C3 THE CREST · C4 THE BUBBLE · C5 NOTHING ELSE MOVES · C6 THE MARK'S FILE · C7 THE PIN.
 * Each RUNS the one read over a made-up stop — the Time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the live tests'
 * stand-in client (liveStopFixture.ts), its hosted events and their guests handed in, then the pure reader (liveStops.ts liveStopsOf) —
 * and RENDERS the stop's page (renderToStaticMarkup, as blog04.test.ts does), read whole, tag by tag. The join button's markup is its
 * pure view's (LiveJoinButton.tsx LiveJoinDrawn), drawn for every act the join leaf (liveJoinAct.ts) can say. Every file is read through
 * the one reader (src/lib/sourceText.ts). It pins this step's own files and lines (PINS-01); C5 alone holds what this step left alone —
 * the owner's panel of summaries (StopSummaryPanel.tsx) and the day bars — to the bytes main's own code (236e3d44) draws for this file's made-up rows, as the step's
 * prompt asks, their sha256 typed.
 * No database, no browser, no network, no clock. Every place, vendor, tag, plan, event, invite, guest, id, day, clock and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapPin } from 'lucide-react';
import { code, comments, rejoin } from '../sourceText';
import { FLIGHT, OWNER, PASS, PLACE, STAY, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { GUEST_STATUSES, HOST_MODES, HOST_WORDS, STATE_WORDS, type HostMode } from '../operations/hostedEvents';
import { instagramTagHref, instagramTagWords } from '../operations/planVendor';
import { liveJoinsOf, liveStopsOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import { LIVE_EVENTS_MAP, liveRowLabel, liveStopsAround } from '../liveStopWords';
import * as joinWords from '../liveJoinWords';
import { JOIN_BUTTON_WORDS, JOIN_WORDS, joinActOf, joinPendingOf, type JoinAct, type JoinAnswer, type JoinFacts } from '../liveJoinAct';
import { LIVE_PLACES_MAP_SEARCH, livePlaceMapHref, livePlacesOf } from '../livePlaces';
import { PLACE_JOIN } from '../wasHereWords';
import { BAR_MARK_SRC } from '../brandLockup';
import LiveStopView from '@/components/trip/LiveStopView';
import LiveJoinButton, { LiveJoinDrawn } from '@/components/trip/LiveJoinButton';
import { SummaryPanelView, boxesOf, type PanelRows } from '@/components/trip/StopSummaryPanel';

Object.assign(globalThis, { React });

const PLACES_LEAF = 'src/lib/livePlaces.ts';
const PLACES_BODY = 'src/components/trip/LivePlaces.tsx';
const GLOBALS = 'src/app/globals.css';
const MARK = 'public/logos/instagram.svg';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole, through the one reader — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const one = <T>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
const nothing = (): void => undefined;

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the stay at Port Lark from 2027-03-04, its flight in the day before and its
// pass — and five made-up plans of this file's, each hosted, every clock UTC. The stop is read at 16:00 on its first day: the tide walk
// (07:00) and the beach fire (12:00) have gone by; the oyster boat, the kelp swim and the salt supper are ahead. Three rows name a
// vendor — the tide walk's and the oyster boat's with a tag, the salt supper's with none; the beach fire's and the kelp swim's name none.

const DAY_1 = '2027-03-04';
const DAY_2 = '2027-03-05';
const DAY_3 = '2027-03-06';
/** Gone by at the read, its row recorded: it went — a vendor's row with a tag; hosted, Open, no spots. */
const TIDE: Plan = { id: 'tidewalk', kind: 'Tide Walk', account: '9960', day: DAY_1, start: '07:00', minutes: 60, dollars: 5, vendor: { name: 'Shell Steps', tag: 'made.up_shellsteps' }, record: { outcome: 'done', cents: 500 } };
/** Gone by at the read, with no record — no vendor, its label its own ITEMS; hosted, an idea; no budget. */
const FIRE: Plan = { id: 'beachfire', kind: 'Beach Fire', account: '9960', day: DAY_1, start: '12:00', minutes: 60, dollars: null, items: 'Driftwood on the spit (made up)' };
/** Ahead — a vendor's row with a tag; hosted, RSVP, seven spots and a time to answer by; an invite and a budget: every line it may draw. */
const BOAT: Plan = { id: 'oysterboat', kind: 'Oyster Boat', account: '9500', day: DAY_2, start: '11:00', minutes: 90, dollars: 25, vendor: { name: 'Brine Hall', tag: 'made.up_brinehall' } };
/** Ahead — no vendor and no ITEMS: its label its TYPE; hosted, an idea; a budget of nothing. */
const KELP: Plan = { id: 'kelpswim', kind: 'Kelp Swim', account: '9960', day: DAY_3, start: '09:00', minutes: 60, dollars: 0 };
/** Ahead — a vendor's row with no tag; hosted, Apply, no spots. */
const SALT: Plan = { id: 'saltsupper', kind: 'Salt Supper', account: '9500', day: DAY_3, start: '19:00', minutes: 120, dollars: 18, vendor: { name: 'Salt Lamp Kitchen' } };
const PLANS: readonly Plan[] = [FLIGHT, STAY, PASS, TIDE, FIRE, BOAT, KELP, SALT];

/** A guest's row as its table holds it — every column, made up. */
interface DbGuest { readonly id: string; readonly event_id: string; readonly user_id: string; readonly status: string; readonly note: string | null; readonly decided_at: Date | null; readonly created_at: Date; readonly updated_at: Date }
/** A hosted event as its table holds it, on its plan's one line at that line's own instant — and its guests, as the relation hands them. */
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly DbGuest[] }

/** An event's made-up guests, a row a status. */
const guestsOf = (eventId: string, statuses: readonly string[]): DbGuest[] => statuses.map((status, i) => ({
  id: `guest-row-${eventId}-${i + 1}`, event_id: eventId, user_id: `guest-user-made-up-${eventId}-${i + 1}`, status, note: status === 'applied' ? 'Made-up note: I can row' : null,
  decided_at: status === 'accepted' || status === 'declined' ? new Date('2027-02-15T10:00:00.000Z') : null, created_at: new Date('2027-02-14T09:00:00.000Z'), updated_at: new Date('2027-02-16T11:00:00.000Z'),
}));
const eventOf = (plan: Plan, mode: HostMode, spots: number | null, rsvpBy: string | null, invite: string | null, statuses: readonly string[]): DbEvent => {
  if (plan.start === undefined || plan.start === null) return assert.fail(`${plan.id}: an event stands at its line's own clock`);
  const id = `ev-${plan.id}`;
  return { id, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite, guests: guestsOf(id, statuses) };
};
const TIDE_INVITE = 'Boots that can get wet (made up)';
const BOAT_INVITE = 'Bring a warm layer (made up)';
const EVENTS: readonly DbEvent[] = [
  eventOf(TIDE, 'open', null, null, TIDE_INVITE, ['in']),
  eventOf(FIRE, 'idea', null, null, null, []),
  eventOf(BOAT, 'rsvp', 7, '2027-03-05T08:00:00.000Z', BOAT_INVITE, ['in', 'accepted', 'applied']),
  eventOf(KELP, 'idea', null, null, ' \n ', ['in', 'in']),
  eventOf(SALT, 'apply', null, null, null, ['accepted', 'applied']),
];

/** 16:00 on the stop's first day. */
const READ_AT = '2027-03-04T16:00:00.000Z';

/** THE ONE READ, as liveStopsRead.ts makes it (blog04.test.ts readAt) — the sheet's span, the sheet's answer, the pure reader — at one instant. */
async function readAt(now: string): Promise<LiveStopsAnswer> {
  const db = standIn({ ...tablesOf(PLANS), operations_hosted_events: EVENTS });
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
const stopOf = (answer: LiveStopsAnswer): LiveStop => one(answer.stops, 'stop');
/** The stop page's props, as the route hands them (blog04.test.ts propsOf). */
const propsOf = (answer: LiveStopsAnswer) => ({ stop: stopOf(answer), readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] }); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, propsOf(answer)));

// ── A RENDERED PAGE, READ (blog04.test.ts) ───────────────────────────────────────────────────────────────────────

/** An element of a rendered page: its tag, its attributes, and what it holds — elements and runs of text, in order. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** A rendered page, read whole: every tag closed by its own — an <img/>, the crest, closes itself, and no other tag — and every character accounted for. */
function readPage(html: string): El {
  const page: El = { tag: '#page', attrs: {}, kids: [] };
  const opened: El[] = [page];
  const token = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s[A-Za-z-]+="[^"]*")*)(\/?)>|([^<]+)/gy;
  let at = 0;
  for (let m = token.exec(html); m !== null; m = token.exec(html)) {
    at = token.lastIndex;
    const top = opened[opened.length - 1];
    if (m[1] !== undefined) { assert.equal(top.tag, m[1], `</${m[1]}> closes <${top.tag}>`); opened.pop(); continue; }
    if (m[2] !== undefined) {
      const el: El = { tag: m[2], attrs: Object.fromEntries([...m[3].matchAll(/\s([A-Za-z-]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])])), kids: [] };
      top.kids.push(el);
      if (m[4] === '/') assert.equal(m[2], 'img', `<${m[2]}/> closes itself: an <img> alone`);
      else opened.push(el);
      continue;
    }
    top.kids.push(plain(m[5]));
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
const classOf = (e: El): string[] => (e.attrs.class === undefined ? [] : e.attrs.class.split(' '));
/** An element as its tag, its attributes and what it holds — nothing set aside, so a stray node or attribute fails. */
type Drawn = [string, Readonly<Record<string, string>>, (Drawn | string)[]];
const drawnOf = (el: El): Drawn => [el.tag, el.attrs, el.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid)))];
/** The Join me cards of a page, in its order. */
const cardsOf = (page: El): El[] => {
  const section = one(under(page, (e) => e.tag === 'section' && e.attrs.id === 'live-picks'), 'events section');
  return under(section, (e) => e.tag === 'li' && classOf(e).includes('ts-live-events__card'));
};
/** The join button's pure view, drawn for an act, and read. */
const drawnAct = (act: JoinAct, disabled: boolean, message: string | null): El => readPage(renderToStaticMarkup(React.createElement(LiveJoinDrawn, { act, disabled, message, onPress: nothing, beside: null }))); // STOPPAGE-01 (2026-12-21): and `beside: null` — the row's second cell, none: the row as CARDS-01 drew it; the four alone until then
/** Every class an element of a markup wears. */
const classesWorn = (html: string): string[] => [...new Set([...html.matchAll(/ class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')))];

// ── THE CARD, AS DRAWN ──────────────────────────────────────────────────────────────────────────────────────────

/** The site's gold crest, before the words of the join button and of the sign-in link: alt "", it adds no words. */
const CREST: Drawn = ['img', { class: 'ts-live-events__crest', src: '/brand/temple-stuart-crest-gold.png', alt: '' }, []];
/** lucide-react's MapPin as the card draws it: 16px, hidden from a screen reader (the pin's link is named instead). */
const MAP_PIN: Drawn = drawnOf(one(elements(readPage(renderToStaticMarkup(React.createElement(MapPin, { size: 16, 'aria-hidden': 'true' })))), 'MapPin'));
/** A card's name: a link that opens the journal on its date — as main draws it. */
const nameOf = (date: string, name: string): Drawn => ['a', { href: '#live-journal', class: 'ts-live-words__name', 'data-live-pick': date }, [name]];
/** A card's map pin: a Google Maps search — the search's URL, then the vendor and its stop's city, encoded. */
const pinOf = (vendor: string): Drawn => ['a', { href: `${LIVE_PLACES_MAP_SEARCH}${encodeURIComponent(`${vendor}, ${PLACE.city}`)}`, class: 'ts-live-events__pin', target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open in Google Maps' }, [MAP_PIN]];
/** A card's Instagram bubble: the mark, then the tag's @ — the tag's page, in a tab of its own, rel noopener noreferrer. */
const bubbleOf = (tag: string): Drawn => ['a', { href: `https://www.instagram.com/${tag}/`, class: 'ts-live-events__instagram', target: '_blank', rel: 'noopener noreferrer' }, [['span', { class: 'ts-live-events__instagram-mark', 'aria-hidden': 'true' }, []], ['span', { class: 'ts-live-events__instagram-tag' }, [`@${tag}`]]]];
/** The row as the page is first drawn, before the route answers: one cell, the mode's own button, disabled, the crest before its words. */
const pendingRowOf = (label: string): Drawn => ['div', { class: 'ts-live-events__buttons' }, [['button', { type: 'button', class: 'ts-live-summary__button ts-live-summary__button--primary', disabled: '' }, [CREST, label]]]];
/** The row of a card for an event gone by: its one cell its state's words, and no button. */
const GONE_ROW: Drawn = ['div', { class: 'ts-live-events__buttons' }, [['p', { class: 'ts-live-events__gone' }, ['It already happened']]]];

/** Each card of the made-up stop, in the page's order: its date, its TYPE, its name, when, its lines (key, label, text), its vendor (its pin) and its tag (its bubble). */
const CARDS = [
  { date: DAY_1, kind: 'Tide Walk', name: 'Shell Steps', when: 'Thu Mar 4 · 7am', lines: [['invite', 'Invitation text', TIDE_INVITE], ['going', 'Spots / Going', '1'], ['cost', 'Expected Cost', 'About $5.00 each']], vendor: 'Shell Steps', tag: 'made.up_shellsteps', row: GONE_ROW },
  { date: DAY_1, kind: 'Beach Fire', name: 'Driftwood on the spit (made up)', when: 'Thu Mar 4 · 12pm', lines: [['going', 'Spots / Going', '0']], vendor: null, tag: null, row: GONE_ROW },
  { date: DAY_2, kind: 'Oyster Boat', name: 'Brine Hall', when: 'Fri Mar 5 · 11am', lines: [['invite', 'Invitation text', BOAT_INVITE], ['rsvpBy', 'RSVP by', 'Fri Mar 5 · 8am'], ['going', 'Spots / Going', '2 of 7 · 5 left'], ['cost', 'Expected Cost', 'About $25.00 each']], vendor: 'Brine Hall', tag: 'made.up_brinehall', row: pendingRowOf('I’m in') },
  { date: DAY_3, kind: 'Kelp Swim', name: 'Kelp Swim', when: 'Sat Mar 6 · 9am', lines: [['going', 'Spots / Going', '2']], vendor: null, tag: null, row: pendingRowOf('I’d come') },
  { date: DAY_3, kind: 'Salt Supper', name: 'Salt Lamp Kitchen', when: 'Sat Mar 6 · 7pm', lines: [['going', 'Spots / Going', '1'], ['cost', 'Expected Cost', 'About $18.00 each']], vendor: 'Salt Lamp Kitchen', tag: null, row: pendingRowOf('Ask to come') },
] as const;

// ── THE LOOK: THE STYLESHEET'S CODE ──────────────────────────────────────────────────────────────────────────────

/** A stretch of the stylesheet's code as its rules, in order: each selector — one inside an @media prefixed with its condition — and its declarations. */
function rulesOf(css: string, within = ''): [string, string[]][] {
  const rules: [string, string[]][] = [];
  let at = 0;
  while (css.slice(at).trim() !== '') {
    const open = css.indexOf('{', at);
    assert.ok(open >= 0, `a rule opens: ${JSON.stringify(css.slice(at, at + 60))}`);
    let depth = 0;
    let close = open;
    for (; close < css.length; close += 1) {
      if (css[close] === '{') depth += 1;
      if (css[close] === '}') depth -= 1;
      if (depth === 0) break;
    }
    assert.ok(close < css.length, 'every rule is closed');
    const head = css.slice(at, open).trim();
    const body = css.slice(open + 1, close);
    if (head.startsWith('@')) rules.push(...rulesOf(body, `${within}${head} `));
    else rules.push([`${within}${head}`, body.split(';').map((d) => d.trim()).filter((d) => d !== '')]);
    at = close + 1;
  }
  return rules;
}
/** The one line of the stylesheet that rules a Join me card — BLOG-01's, where this step wrote its own rules — as its rules, comments set aside. */
const cardRules = (): [string, string[]][] => rulesOf(one(code(GLOBALS).split('\n').filter((line) => line.includes('.ts-live .ts-live-events__card {')), 'line that rules a Join me card'));
const ruleOf = (selector: string): string[] => one(cardRules().filter(([s]) => s === selector), `rule ${selector}`)[1];
/** The classes a selector names — the page's own scope, .ts-live, set aside. */
const classesNamed = (selector: string): string[] => [...selector.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]).filter((name) => name !== 'ts-live');
/** The rules this step wrote, in their order, at the end of the card's line. */
const CARDS_SELECTORS = [
  '.ts-live .ts-live-events__title', '.ts-live .ts-live-events__title .ts-live-words__name', '.ts-live .ts-live-events__pin', '.ts-live .ts-live-events__foot',
  '.ts-live .ts-live-events__buttons', '.ts-live .ts-live-events__buttons > *', '.ts-live .ts-live-events__crest', '.ts-live .ts-live-events__gone',
  '.ts-live .ts-live-events__instagram', '.ts-live .ts-live-events__instagram-mark', '.ts-live .ts-live-events__instagram-tag',
];

// ── C1 · THE ORDER ───────────────────────────────────────────────────────────────────────────────────────────────

test('C1 THE ORDER (RUN livePlacesOf, and the view RENDERED): a Join me card holds its band, its TYPE, its name and when, each its own element; then Invitation text, RSVP by, Spots / Going and Expected Cost, in that order, each only when it has words; then its foot — no “Who can come”, no Spots line of its own, no mode word in its head', async () => {
  // THE WORDS: four lines, in this order, under these labels; the mode's words, which only its line read, gone.
  assert.deepEqual(joinWords.LIVE_JOIN_LINE_KEYS, ['invite', 'rsvpBy', 'going', 'cost']);
  assert.deepEqual(joinWords.LIVE_JOIN_LABELS, { invite: 'Invitation text', rsvpBy: 'RSVP by', going: 'Spots / Going', cost: 'Expected Cost' });
  assert.ok(!('LIVE_JOIN_MODE_WORDS' in joinWords), 'no LIVE_JOIN_MODE_WORDS: nothing reads it');
  // THE LEAF: each card's item, the Join me section's words — its mode kept on the item, drawn on a card gone by alone.
  const live = await readAt(READ_AT);
  const stop = stopOf(live);
  const events = livePlacesOf(stop) ?? assert.fail('the stop holds joins: its events are drawn');
  assert.deepEqual(events.joins.map((join) => [join.item.kind, join.item.name, join.item.when, join.item.lines.map((line) => [line.key, line.label, line.text])]), CARDS.map((card) => [card.kind, card.name, card.when, card.lines]));
  assert.deepEqual(events.joins.map((join) => join.item.mode), [STATE_WORDS.past, STATE_WORDS.past, HOST_WORDS.rsvp, HOST_WORDS.idea, HOST_WORDS.apply]);
  // THE PAGE: each card, element by element.
  const html = markupOf(live);
  const cards = cardsOf(readPage(html));
  assert.equal(cards.length, CARDS.length, 'a card a join');
  for (const [at, card] of cards.entries()) {
    const want = CARDS[at];
    const kids = elements(card);
    assert.deepEqual(kids.map((e) => [e.tag, e.attrs.class ?? null, e.attrs['data-live-join-line'] ?? null]), [
      ['span', kids[0].attrs.class, null], ['p', 'ts-post-chip__kind', null], ['p', 'ts-live-events__title', null], ['p', 'ts-live-words__when', null],
      ...want.lines.map(([key]) => ['div', null, key]),
      ['div', 'ts-live-events__foot', null],
    ], `${want.kind}: band, TYPE, name, when — each its own element — then its lines, then its foot`);
    assert.match(kids[0].attrs.class, /^ts-live-events__band /, `${want.kind}: its band first`);
    assert.equal(kids[0].attrs['aria-hidden'], 'true');
    const [, type, title, when] = kids;
    assert.deepEqual([elements(type), textOf(type)], [[], want.kind], `${want.kind}: its TYPE, its own line`);
    assert.deepEqual(drawnOf(elements(title)[elements(title).length - 1]), nameOf(want.date, want.name), `${want.kind}: its name, the link opening its day, ends its own line`);
    assert.deepEqual([elements(when), textOf(when)], [[], want.when], `${want.kind}: when, its own line — and nothing after it`);
    assert.deepEqual(kids.slice(4, -1).map(drawnOf), want.lines.map(([key, label, text]): Drawn => ['div', { 'data-live-join-line': key }, [['p', { class: 'ts-live-words__label' }, [label]], ['p', { class: 'ts-live-words__text' }, [text]]]]), `${want.kind}: its lines, in the leaf's order, under its labels`);
    // NO MODE WORD IN THE HEAD: its three lines say no mode and no state — none of the four modes' words, nor STATE_WORDS.past.
    for (const head of [type, title, when]) {
      assert.deepEqual(under(head, (e) => classOf(e).includes('ts-live-words__state')), [], `${want.kind}: no state in its head`);
      for (const words of [...Object.values(HOST_WORDS), STATE_WORDS.past]) assert.ok(!textOf(head).includes(words), `${want.kind}: its head says no “${words}”`);
    }
  }
  // NO “WHO CAN COME”, NO SPOTS LINE, NO HEAD OF ONE LINE: anywhere on the page.
  assert.ok(!html.includes('Who can come'), 'no “Who can come” on the page');
  assert.deepEqual(under(readPage(html), (e) => e.attrs['data-live-join-line'] === 'mode' || e.attrs['data-live-join-line'] === 'spots'), [], 'no mode line, no spots line');
  assert.deepEqual(under(readPage(html), (e) => classOf(e).includes('ts-live-words__label') && textOf(e) === 'Spots'), [], 'no line labelled Spots alone');
  assert.deepEqual(cards.flatMap((card) => under(card, (e) => classOf(e).includes('ts-live-words__head') || classOf(e).includes('ts-live-words__state'))), [], 'no card draws a one-line head or a state in it');
});

// ── C2 · THE FOOT ────────────────────────────────────────────────────────────────────────────────────────────────

/** Every act the join leaf can say: each of the four modes, closed or not, full or not, against every answer the route can give. */
const FACTS: readonly JoinFacts[] = HOST_MODES.flatMap((mode) => [false, true].flatMap((closed) => [false, true].map((full) => ({ eventId: 'ev-made-up', mode, closed, full }))));
const ANSWERS: readonly JoinAnswer[] = [{ kind: 'signed-out' }, { kind: 'gone' }, { kind: 'failed' }, ...[true, false].flatMap((hosting) => [null, ...GUEST_STATUSES].map((status): JoinAnswer => ({ kind: 'mine', hosting, status })))];
const ACTS: readonly JoinAct[] = [...FACTS.map(joinPendingOf), ...FACTS.flatMap((facts) => ANSWERS.map((answer) => joinActOf(facts, answer)))];

test('C2 THE FOOT (the view RENDERED, and the button’s view for every act): the line said, the row with its one cell, the route’s message, in that order, last on the card after every line; an event gone by: “It already happened” in the cell and no button; the card a column, its foot pinned to its bottom, its row a grid of equal cells', async () => {
  // THE ORDER: the line said, the row — one cell — and the route's message.
  const said = joinActOf({ eventId: 'ev-made-up', mode: 'open', closed: false, full: false }, { kind: 'mine', hosting: false, status: 'in' });
  assert.deepEqual(elements(drawnAct(said, false, 'Made-up words from the route')).map(drawnOf), [
    ['span', { class: 'ts-live-words__text' }, [JOIN_WORDS.in]],
    ['div', { class: 'ts-live-events__buttons' }, [['button', { type: 'button', class: 'ts-live-summary__button' }, [CREST, JOIN_WORDS.leave]]]],
    ['span', { class: 'ts-live-words__text', role: 'status' }, ['Made-up words from the route']],
  ]);
  // EVERY ACT: the row drawn when it holds the sign-in link or a button, and then with one cell; the line said before it, nothing after it.
  for (const act of ACTS) {
    const drawn = elements(drawnAct(act, false, null));
    const rows = drawn.filter((e) => e.attrs.class === 'ts-live-events__buttons');
    assert.equal(rows.length, act.signIn || act.button !== null ? 1 : 0, `${JSON.stringify(act)}: a row when it holds one`);
    for (const row of rows) assert.equal(elements(row).length, 1, `${JSON.stringify(act)}: one cell`);
    assert.deepEqual(drawn.map((e) => e.attrs.class), [...(act.said === null ? [] : ['ts-live-words__text']), ...rows.map(() => 'ts-live-events__buttons')], `${JSON.stringify(act)}: the line said, then the row`);
  }
  // THE PAGE: each card's foot last, after every line; ahead — the row as the page is first drawn; gone by — the state's words, no button.
  const cards = cardsOf(readPage(markupOf(await readAt(READ_AT))));
  for (const [at, card] of cards.entries()) {
    const want = CARDS[at];
    const kids = elements(card);
    const footAt = kids.findIndex((kid) => kid.attrs.class === 'ts-live-events__foot');
    const linesAt = kids.flatMap((kid, i) => (kid.attrs['data-live-join-line'] === undefined ? [] : [i]));
    assert.deepEqual([footAt, linesAt.length, linesAt.every((i) => i < footAt)], [kids.length - 1, want.lines.length, true], `${want.kind}: its foot last, after every line`);
    const foot = kids[footAt];
    assert.deepEqual(drawnOf(elements(foot)[0]), want.row, `${want.kind}: its row first in its foot`);
    assert.equal(elements(foot).length, want.tag === null ? 1 : 2, `${want.kind}: its row, then its bubble when it has a tag`);
  }
  assert.deepEqual(cards.map((card) => under(card, (e) => e.tag === 'button').length), [0, 0, 1, 1, 1], 'gone by: no button; ahead: one');
  assert.deepEqual(cards.map((card) => under(card, (e) => classOf(e).includes('ts-live-events__gone')).map(textOf)), [[STATE_WORDS.past], [STATE_WORDS.past], [], [], []]);
  assert.equal(STATE_WORDS.past, 'It already happened');
  // THE LOOK: the card a column; its foot pinned to its bottom, a column of its own; its row a grid whose cells share its width.
  for (const declaration of ['display: flex', 'flex-direction: column']) assert.ok(ruleOf('.ts-live .ts-live-events__card').includes(declaration), `the card: ${declaration}`);
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__foot'), ['display: flex', 'flex-direction: column', 'gap: 8px', 'margin-top: auto', 'padding-top: 14px']);
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__buttons'), ['display: grid', 'grid-auto-flow: column', 'grid-auto-columns: minmax(min-content, 1fr)', 'gap: 8px']); // STOPPAGE-02 (2026-12-22): re-pointed in place — each cell at least as wide as what it holds, equal when there is room, so the WhatsApp word is not cut on a narrow phone; 'grid-auto-columns: 1fr' until then
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__buttons > *'), ['display: flex', 'align-items: center', 'justify-content: center', 'gap: 7px']);
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__gone'), ['min-height: 36px', 'margin: 0', 'font-family: var(--font-mono)', 'font-size: 12px', 'color: var(--ts-fs-ink-muted)']);
  assert.deepEqual(cardRules().slice(-CARDS_SELECTORS.length - 3, -3).map(([selector]) => selector), CARDS_SELECTORS, 'the rules this step wrote, at the end of the card’s line but for the WhatsApp button’s three'); // STOPPAGE-01 (2026-12-21): the WhatsApp button's three rules after them (.ts-live-events__whatsapp and its mark and words) — the line's last eleven, `slice(-CARDS_SELECTORS.length)`, 'the rules this step wrote, at the end of the card’s line', until then
});

// ── C3 · THE CREST ───────────────────────────────────────────────────────────────────────────────────────────────

test('C3 THE CREST (the button’s view RENDERED for every act, and the button as the page first draws it): the join button and the sign-in link wear the site’s gold crest before their words in every state that draws one — alt "", no words of its own', () => {
  assert.equal(BAR_MARK_SRC, '/brand/temple-stuart-crest-gold.png');
  assert.ok(existsSync(`public${BAR_MARK_SRC}`), 'the crest is the site’s own file');
  const labels = new Set<string>();
  for (const act of ACTS) {
    for (const disabled of [false, true]) {
      const pressed = under(drawnAct(act, disabled, null), (e) => e.tag === 'a' || e.tag === 'button');
      assert.equal(pressed.length, (act.signIn ? 1 : 0) + (act.button === null ? 0 : 1), `${JSON.stringify(act)}: what it draws`);
      for (const link of pressed) {
        const words = link.tag === 'a' ? JOIN_WORDS.signIn : act.button?.label ?? assert.fail('a button has its label');
        assert.deepEqual(link.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid))), [CREST, words], `${words}: the crest, then its words`);
        labels.add(words);
      }
    }
  }
  assert.deepEqual([...labels].sort(), [...new Set([JOIN_WORDS.signIn, ...Object.values(JOIN_BUTTON_WORDS), JOIN_WORDS.leave, JOIN_WORDS.takeBack])].sort(), 'every label the leaf can draw: each carried the crest');
  // AS THE PAGE FIRST DRAWS IT: before the route answers, the mode's own button, disabled, the crest before its words.
  for (const facts of FACTS) {
    const drawn = readPage(renderToStaticMarkup(React.createElement(LiveJoinButton, { ...facts, beside: null, onMine: () => undefined }))); // STOPPAGE-01 (2026-12-21): and `beside: null` — no second cell; `facts` alone until then // EVENTGUESTS-01 (2026-12-24): and onMine, which a drawing on the server never calls — `beside: null` the last it was handed until then
    assert.deepEqual(elements(drawn).map(drawnOf), [pendingRowOf(JOIN_BUTTON_WORDS[facts.mode])], `${facts.mode}: the row as first drawn`);
  }
  // THE LOOK: about 16px tall, its width its own; 7px from its words (the cell's gap).
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__crest'), ['flex: none', 'width: auto', 'height: 16px']);
});

// ── C4 · THE BUBBLE ──────────────────────────────────────────────────────────────────────────────────────────────

test('C4 THE BUBBLE (RUN livePlacesOf, and the view RENDERED): a row with a made-up tag — its bubble last on the card: Instagram’s mark, then the tag’s @, a link to the tag’s page, target _blank, rel noopener noreferrer; a row with none — no bubble; the href rule’s own cases; its look', async () => {
  // THE RULE: the tag's page, the tag as the directory keeps it — no @ — one part of the path; the @ the one rule's.
  assert.equal(instagramTagHref('made.up_shellsteps'), 'https://www.instagram.com/made.up_shellsteps/');
  assert.equal(instagramTagHref('made_up.9'), 'https://www.instagram.com/made_up.9/');
  assert.equal(instagramTagHref('made/up?x=1#y'), 'https://www.instagram.com/made%2Fup%3Fx%3D1%23y/', 'a character the directory refuses stays inside the one part');
  assert.equal(instagramTagHref('@made.up'), 'https://www.instagram.com/%40made.up/', 'the tag is handed without its @: one handed it is no part of the address');
  assert.equal(instagramTagWords('made.up_shellsteps'), '@made.up_shellsteps');
  // THE LEAF: each card's tag, its row's, as the directory keeps it — nothing else of the row.
  const live = await readAt(READ_AT);
  const events = livePlacesOf(stopOf(live)) ?? assert.fail('the events are drawn');
  assert.deepEqual(events.joins.map((join) => join.tag), CARDS.map((card) => card.tag));
  assert.deepEqual(events.joins.map((join) => Object.keys(join)), CARDS.map(() => ['item', 'facts', 'category', 'kind', 'tag', 'map', 'whatsapp'])); // STOPPAGE-01 (2026-12-21): and 'whatsapp', last — its TYPE's link and the button's words, or null; the six until then
  // THE PAGE: the bubble, whole, last in its foot — gone by or ahead; none where the row holds no tag.
  const html = markupOf(live);
  const cards = cardsOf(readPage(html));
  for (const [at, card] of cards.entries()) {
    const want = CARDS[at];
    const bubbles = under(card, (e) => classOf(e).includes('ts-live-events__instagram'));
    if (want.tag === null) { assert.deepEqual(bubbles, [], `${want.kind}: no tag, no bubble`); continue; }
    const foot = elements(card)[elements(card).length - 1];
    assert.deepEqual(drawnOf(elements(foot)[elements(foot).length - 1]), bubbleOf(want.tag), `${want.kind}: its bubble, last`);
    assert.equal(one(bubbles, 'bubble').attrs.href, instagramTagHref(want.tag), `${want.kind}: its href the one rule’s`);
    assert.equal(textOf(one(bubbles, 'bubble')), instagramTagWords(want.tag), `${want.kind}: its words the one rule’s`);
  }
  assert.equal(html.split('instagram.com').length - 1, 2, 'two bubbles on the page, the two tags’');
  // THE LOOK: Instagram's gradient, white words and a white mark — the file, through a mask — each mark 16px, 7px from its words; a long tag cut short inside it.
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__instagram'), ['display: flex', 'align-items: center', 'justify-content: center', 'gap: 7px', 'min-width: 0', 'min-height: 36px', 'padding: 6px 16px', 'box-sizing: border-box', 'border-radius: 999px', 'background-image: linear-gradient(45deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5)', 'font-family: var(--font-mono)', 'font-size: 12px', 'font-weight: 600', 'letter-spacing: 0.06em', 'color: rgb(var(--ts-fs-white))', 'text-decoration: none']);
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__instagram-mark'), ['flex: none', 'width: 16px', 'height: 16px', 'background-color: currentColor', 'mask: url(/logos/instagram.svg) center / contain no-repeat']);
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__instagram-tag'), ['min-width: 0', 'overflow: hidden', 'text-overflow: ellipsis', 'white-space: nowrap']);
});

// ── C5 · NOTHING ELSE MOVES ──────────────────────────────────────────────────────────────────────────────────────

/** The owner's panel's rows, made up: one with nothing written, one with a draft, one published and with nothing typed. */
const PANEL_ROWS: PanelRows = {
  why: { entries: 3, draft: null, published: null },
  focus: { entries: 2, draft: { title: 'A made-up focus', text: 'Made-up focus words', at: '2027-03-02T10:00:00.000Z' }, published: null },
  life: { entries: 0, draft: null, published: { title: 'A made-up life', text: 'Made-up life words', at: '2027-03-01T09:00:00.000Z' } },
};
/** The owner's panel of summaries (StopSummaryPanel.tsx), drawn by its pure view — its rows, idle and with a request out, and its words alone. */
const panelMarkup = (): string => [
  React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows: PANEL_ROWS }, boxes: boxesOf(PANEL_ROWS), busy: null, said: { why: null, focus: 'Made-up words the route said', life: null }, onWrite: nothing, onPublish: nothing, onEdit: nothing }),
  React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows: PANEL_ROWS }, boxes: boxesOf(PANEL_ROWS), busy: 'focus', said: { why: null, focus: null, life: null }, onWrite: nothing, onPublish: nothing, onEdit: nothing }),
  React.createElement(SummaryPanelView, { draw: { draw: 'words', words: 'Made-up words of a read that failed' }, boxes: { why: null, focus: null, life: null }, busy: null, said: { why: null, focus: null, life: null }, onWrite: nothing, onPublish: nothing, onEdit: nothing }),
].map((element) => renderToStaticMarkup(element)).join('');
/** The day bars of a page — every day's — as drawn. */
const barsMarkupOf = (html: string): string => (html.match(/<ol class="ts-live-words ts-live-bars"[\s\S]*?<\/ol>/g) ?? []).join('');
/** The bytes main's own code (236e3d44) draws for this file's made-up rows — the panel above, and the day bars of the made-up stop read at READ_AT —
 *  their sha256, from this file's own C5 run in a tree of main's files (CARDS-01, 2026-12-21). */
const PANEL_ON_MAIN = 'c5a13499dd643b9a4616ecc0de534d3c00ef327a33d2cc2c2578aa75e6976421';
// STOPPAGE-02 (2026-12-21): BARS_ON_MAIN, the day bars' sha256 as main drew them ('cbd03711…'), removed with C5's check that read it — STOPPAGE-02 put a day's stay on top, lines CARDS-01 never changed (src/lib/liveDayBars.ts, PINS-01).

test('C5 NOTHING ELSE MOVES (the panel and the page RENDERED): the owner’s panel of summaries and the day bars, byte for byte as main draws them (STOPPAGE-02, 2026-12-21: the day bars no longer — a day’s stay on top now, lines CARDS-01 never changed, PINS-01); no rule of the card’s line names a class either wears — but the card’s own name, under its title; the kept read’s key live-stops-15 (STOPPAGE-01, 2026-12-21: no longer — a line CARDS-01 never changed, PINS-01)', async () => {
  const panel = panelMarkup();
  const html = markupOf(await readAt(READ_AT));
  const bars = barsMarkupOf(html);
  assert.deepEqual([sha256(panel)], [PANEL_ON_MAIN], 'the owner’s panel of summaries, byte for byte main’s'); // STOPPAGE-02 (2026-12-21): the day bars' sha256 second (sha256(bars), BARS_ON_MAIN) removed — STOPPAGE-02 put a day's stay on top, lines CARDS-01 never changed (PINS-01)
  assert.ok(['Oyster Boat', 'Kelp Swim', 'Salt Supper'].every((kind) => bars.includes(kind)), 'the day bars are this stop’s');
  assert.ok(['ts-live-summary__buttons', 'ts-live-summary__button ts-live-summary__button--primary', 'disabled=""'].every((part) => panel.includes(part)), 'the panel draws its buttons, primary and not, enabled and not');
  // THE LOOK: no rule on the card's line names a class the owner's panel wears; none names one the day bars wear, but a card's own name, under its title.
  const panelClasses = classesWorn(panel);
  const barClasses = classesWorn(bars);
  for (const [selector] of cardRules()) {
    assert.deepEqual(classesNamed(selector).filter((name) => panelClasses.includes(name)), [], `${selector}: names no class of the owner’s panel`);
    assert.deepEqual(classesNamed(selector).filter((name) => barClasses.includes(name)), selector === '.ts-live .ts-live-events__title .ts-live-words__name' ? ['ts-live-words__name'] : [], `${selector}: names no class of the day bars but under a card’s title`);
  }
  assert.deepEqual(classesWorn(bars).filter((name) => name.startsWith('ts-live-events__')), [], 'the day bars wear none of the card’s classes');
  // STOPPAGE-01 (2026-12-21): the kept read's key, live-stops-15, and "no other", pinned here until then, go, with LOAD, read there alone — the loader's :26 is a line CARDS-01 never changed (PINS-01).
});

// ── C6 · THE MARK'S FILE ─────────────────────────────────────────────────────────────────────────────────────────

/** public/logos/instagram.svg — this step's file. */
const MARK_SHA256 = '21abbc05d548d5757176394ecff6e7e4b0734733d921afd17499142a32c930ce';
/** simple-icons 16.41.0's icons/instagram.svg (npm pack simple-icons@16.41.0, the package's integrity sha512-29nOUWjDlGmcPn2IOPbYRsvDDPnQgtI3WHv2Fm/BD4eVe8rtdf+h07v4rAEco0B/jx9H3vsFjPbKZzrbzs/xbQ==; CC0-1.0): 2101 bytes. */
const PACKAGE_SHA256 = 'f53af2d1fc5292ba1433b5c1faf50005ce6a997fa302d1816989929f379a59dc';

test('C6 THE MARK’S FILE (read through the one reader): public/logos/instagram.svg is simple-icons 16.41.0’s icons/instagram.svg in the folder’s own form — its root filled white, a closing newline — and no other byte; the card names it once, through a mask', () => {
  const svg = whole(MARK);
  assert.equal(sha256(svg), MARK_SHA256, 'the file’s sha256');
  assert.equal(svg.length, 2117);
  assert.ok(svg.startsWith('<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="#ffffff"><title>Instagram</title><path d="'), 'the folder’s form: its root filled white');
  assert.ok(svg.endsWith('"/></svg>\n'), 'one path, and a closing newline');
  const asPacked = svg.replace(' fill="#ffffff"', '').replace(/\n$/, '');
  assert.equal(asPacked.length, 2101);
  assert.equal(sha256(asPacked), PACKAGE_SHA256, 'the package’s file, byte for byte, once the folder’s two marks are taken off');
  assert.equal(code(GLOBALS).split('/logos/instagram.svg').length - 1, 1, 'the stylesheet names it once');
  assert.equal(code(PLACES_BODY).split('instagram.svg').length - 1, 0, 'the card draws it through the stylesheet’s mask, never an <img>');
});

// ── C7 · THE PIN ─────────────────────────────────────────────────────────────────────────────────────────────────

test('C7 THE PIN (RUN livePlacesOf, and the view RENDERED): a row with a made-up vendor at a stop with a made-up city — its pin before its name, a Google Maps search for that vendor, target _blank, rel noopener noreferrer, named “Open in Google Maps”; its name’s link unchanged; an event gone by has its pin; a row with no vendor has none, its name the row’s label; no key in any href; the two files fetch nothing', async () => {
  // THE RULE: the search's URL, the vendor and the city joined as a place's parts are, encoded — no key.
  assert.equal(LIVE_PLACES_MAP_SEARCH, 'https://www.google.com/maps/search/?api=1&query=');
  assert.equal(PLACE_JOIN, ', ');
  assert.equal(LIVE_EVENTS_MAP, 'Open in Google Maps');
  assert.equal(livePlaceMapHref('Brine Hall', 'Port Lark'), 'https://www.google.com/maps/search/?api=1&query=Brine%20Hall%2C%20Port%20Lark');
  assert.equal(livePlaceMapHref('Made & Up #1', 'Port Lark'), `${LIVE_PLACES_MAP_SEARCH}${encodeURIComponent('Made & Up #1, Port Lark')}`, 'every part of the query encoded');
  // THE LEAF: a vendor's row — its Google Maps search and the pin's name; a row with no vendor — none.
  const live = await readAt(READ_AT);
  const stop = stopOf(live);
  assert.equal(stop.place.city, PLACE.city);
  const events = livePlacesOf(stop) ?? assert.fail('the events are drawn');
  assert.deepEqual(events.joins.map((join) => join.map), CARDS.map((card) => (card.vendor === null ? null : { href: `${LIVE_PLACES_MAP_SEARCH}${encodeURIComponent(`${card.vendor}, ${PLACE.city}`)}`, label: 'Open in Google Maps' })));
  const rows = liveJoinsOf(stop).map(({ item }) => item.row);
  assert.deepEqual(rows.map((row) => row.vendor), CARDS.map((card) => card.vendor));
  // THE PAGE: the pin, whole, before the name; the name as main draws it; no pin where the row holds no vendor, whose card is named by the row's label.
  const cards = cardsOf(readPage(markupOf(live)));
  for (const [at, card] of cards.entries()) {
    const want = CARDS[at];
    const title = elements(card)[2];
    assert.deepEqual(title.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid))), [...(want.vendor === null ? [] : [pinOf(want.vendor)]), nameOf(want.date, want.name)], `${want.kind}: ${want.vendor === null ? 'no pin' : 'its pin'}, then its name`);
    if (want.vendor === null) assert.equal(want.name, liveRowLabel(rows[at]), `${want.kind}: its name the row’s label`);
    for (const link of under(card, (e) => e.tag === 'a')) assert.doesNotMatch(link.attrs.href, /key=/i, `${want.kind}: no key in ${link.attrs.href}`);
  }
  assert.deepEqual(cards.map((card) => under(card, (e) => classOf(e).includes('ts-live-events__pin')).length), [1, 0, 1, 0, 1], 'gone by or ahead, a vendor’s row its pin; a row with no vendor none');
  assert.deepEqual(cards.flatMap((card) => under(card, (e) => e.tag === 'svg' && classOf(e).includes('lucide-map-pin')).map((svg) => svg.attrs['aria-hidden'])), ['true', 'true', 'true'], 'each pin hidden from a screen reader: its link is named');
  // THE LOOK: 16px, the site's violet, 6px from the name, aligned to the name's first line.
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__title'), ['display: flex', 'align-items: flex-start', 'gap: 6px', 'margin: 4px 0', 'font-size: 16px', 'line-height: 1.35', 'overflow-wrap: anywhere']);
  assert.deepEqual(ruleOf('.ts-live .ts-live-events__pin'), ['display: flex', 'flex: none', 'align-items: center', 'height: 1.35em', 'color: var(--ts-hero-violet-2)']);
  // NOTHING FETCHED: the leaf and the card build a plain link and ask for nothing.
  for (const file of [PLACES_LEAF, PLACES_BODY]) assert.doesNotMatch(code(file), /\bfetch\s*\(|XMLHttpRequest|sendBeacon|EventSource|WebSocket|axios/, `${file}: fetches nothing`);
});
