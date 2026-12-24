/**
 * STOPPAGE-01 (Alex, 2026-12-21): THE STOP PAGE — ITS FILLER LINES GO, ITS FOUR FIGURES SHOW BUDGET AND ACTUAL WITH AN UNDER/OVER BUBBLE,
 * AND JOIN ME GETS THE WHATSAPP BUTTON. A stop's page loses the line above its title, each section's numbered small heading and its intro,
 * each figure's note and the line that said when the sheet was read; each of its four figures is its label and its bubble — under, over or
 * on plan, over the rows that paid with a budget — then its Budget and its Actual. A TYPE may hold one WhatsApp group's invite link — one
 * nullable column with a CHECK (the migration), written by one PATCH on the sub-accounts route behind its own gate, one audit row a write,
 * set from a box on the TYPE's row of the Chart of accounts — and every Join me card of that TYPE draws a WhatsApp button beside its join
 * cell.
 *   K1 THE READER'S THREE FACTS · K2 THE FIGURES' WORDS · K3 THE PAGE · K4 NOTHING ELSE MOVES
 *   W1 THE RULE · W2 THE MIGRATION · W3 THE SCHEMA · W4 THE ROUTE · W5 THE BOX · W6 THE CARD
 * The stop RUNS the one read over a made-up stop — the Time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the live tests'
 * stand-in client (liveStopFixture.ts), its TYPES and hosted events handed in, then the pure reader (liveStops.ts liveStopsOf) — and the
 * page is RENDERED (renderToStaticMarkup, as cards01.test.ts renders it). The route RUNS on a stand-in prisma (host02.test.ts's way: its
 * code transpiled, every import handed in). The box and the WhatsApp button are RENDERED, and the box's handlers are CALLED. K4 and W6 hold
 * what this step left alone to the bytes main's own code (24481dd0) draws for this file's made-up stop, their sha256 typed. Every file is
 * read through the one reader (src/lib/sourceText.ts). It pins this step's own files and lines alone (PINS-01).
 * No database, no browser, no network, no clock. Every place, vendor, tag, TYPE, plan, event, invite, guest, link, id, day and amount here
 * is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { code, comments, rejoin } from '../sourceText';
import { BEFORE, DURING, FLIGHT, OWNER, PASS, SHUTTLE, STAY, TYPED, liveOf, onlyStop, standIn, tablesOf, type Plan } from './liveStopFixture';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { GUEST_STATUSES, HOST_MODES, type HostMode } from '../operations/hostedEvents';
import { liveStopsOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import { LIVE_EVENTS_ON_PLAN, LIVE_EVENTS_WHATSAPP, LIVE_NO_AMOUNT_MARK, LIVE_TILE_LABELS, liveStopsAround, liveTileWords } from '../liveStopWords';
import { LIVE_COST_HEADS } from '../wasHereWords';
import { NOT_IN_LOG } from '../tripPostWords';
import { OVER_WORDS, UNDER_WORDS } from '../operations/ledger';
import { joinActOf, joinPendingOf, type JoinAct, type JoinAnswer, type JoinFacts } from '../liveJoinAct';
import { WHATSAPP_BOX_WORDS, WHATSAPP_LINK_MAX, WHATSAPP_LINK_REFUSED, WHATSAPP_LINK_SOURCE, whatsappAuditWords, whatsappLinkOf, whatsappMoveOf } from '../coa/whatsappLink';
import * as whatsappRule from '../coa/whatsappLink';
import * as stopRecord from '../operations/stopRecord';
import { isValidUuid } from '../operations/parseUuid';
import { exportedMethods, handlerIdentity, judgeWrites } from '../security/ownershipLaw';
import { renderCode } from '../coa/scheme';
import LiveStopView from '@/components/trip/LiveStopView';
import { LiveJoinDrawn } from '@/components/trip/LiveJoinButton';
import { WhatsAppCell } from '@/components/trip/LivePlaces';
import { TypeWhatsAppCell } from '@/components/bookkeeping/COAManagementTable';

Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const RULE = 'src/lib/coa/whatsappLink.ts';
const MIGRATION_DIR = 'prisma/migrations/20261221170000_stoppage_01_type_whatsapp_link';
const MIGRATION = `${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const ROUTE = 'src/app/api/chart-of-accounts/sub-accounts/route.ts';
const TABLE = 'src/components/bookkeeping/COAManagementTable.tsx';
const PLACES_BODY = 'src/components/trip/LivePlaces.tsx';
const GLOBALS = 'src/app/globals.css';
const MARK = 'public/logos/whatsapp.svg';

/** A file whole, through the one reader — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const one = <T>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
const nothing = (): void => undefined;
/** Whitespace folded to one space — a stretch of code compared as one line. */
const flat = (text: string): string => text.replace(/\s+/g, ' ').trim();

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The live tests' own made-up trip (liveStopFixture.ts): the flight in the day before, the stay at Port Lark from 2027-03-04, the shuttle
// and the pass — and this file's own: a ferry hop that went, and four hosted plans. The stop is read at 16:00 on its first day: the flight,
// the stay's check-in, the ferry hop and the reef dive have gone by, each recorded; the oyster boat, the kelp swim and the salt supper are
// ahead. Three TYPES stand in the chart (TYPES): the reef dive's and the oyster boat's, each holding a made-up group's link, and the salt
// supper's — the oyster boat's account's other TYPE — holding none. The kelp swim's TYPE stands in no chart.

const DAY_1 = '2027-03-04';
const DAY_2 = '2027-03-05';
const DAY_3 = '2027-03-06';
/** Ground transport that went, under its budget. */
const FERRY: Plan = { id: 'ferryhop', kind: 'Ferry Hop', account: '9600', day: DAY_1, start: '11:00', minutes: 30, dollars: 20, record: { outcome: 'done', cents: 1750 } };
/** Gone by at the read, recorded — hosted, Open; its TYPE holds a group's link. */
const REEF: Plan = { id: 'reefdive', kind: 'Reef Dive', account: '9960', day: DAY_1, start: '08:00', minutes: 90, dollars: 40, record: { outcome: 'done', cents: 3600 } };
/** Ahead — a vendor with a tag; hosted, RSVP; its TYPE holds a group's link. */
const BOAT: Plan = { id: 'oysterboat', kind: 'Oyster Boat', account: '9500', day: DAY_2, start: '11:00', minutes: 90, dollars: 25, vendor: { name: 'Brine Hall', tag: 'made.up_brinehall' } };
/** Ahead — the boat's account's other TYPE, which holds no link; hosted, Apply. */
const SALT: Plan = { id: 'saltsupper', kind: 'Salt Supper', account: '9500', day: DAY_3, start: '19:00', minutes: 120, dollars: 18, vendor: { name: 'Salt Lamp Kitchen' } };
/** Ahead — a TYPE the chart holds none of; hosted, an idea. */
const KELP: Plan = { id: 'kelpswim', kind: 'Kelp Swim', account: '9960', day: DAY_3, start: '09:00', minutes: 60, dollars: 0 };
const PLANS: readonly Plan[] = [{ ...FLIGHT, record: { outcome: 'done', cents: 43150 } }, { ...STAY, record: { outcome: 'done', cents: 36000 } }, FERRY, SHUTTLE, PASS, REEF, BOAT, SALT, KELP];

/** Two made-up groups' links. */
const LINK_REEF = 'https://chat.whatsapp.com/MadeUpCode01';
const LINK_BOAT = 'https://chat.whatsapp.com/MadeUpCode02';
/** The chart's TYPES as the table holds them — every column the sheet's read selects, and the rest of the row. */
const TYPES = [
  { id: 'type-made-up-reef', userId: OWNER, account_id: 'acct-P-9960', code: '41', name: 'Reef Dive', is_archived: false, whatsapp_group_link: LINK_REEF },
  { id: 'type-made-up-boat', userId: OWNER, account_id: 'acct-P-9500', code: '42', name: 'Oyster Boat', is_archived: false, whatsapp_group_link: LINK_BOAT },
  { id: 'type-made-up-salt', userId: OWNER, account_id: 'acct-P-9500', code: '43', name: 'Salt Supper', is_archived: false, whatsapp_group_link: null },
] as const;

/** A guest's row and a hosted event's, as their tables hold them — every column, made up. */
interface DbGuest { readonly id: string; readonly event_id: string; readonly user_id: string; readonly status: string; readonly note: string | null; readonly decided_at: Date | null; readonly created_at: Date; readonly updated_at: Date }
interface DbEvent { readonly id: string; readonly routine_id: null; readonly step_id: string; readonly occurrence_at: Date; readonly mode: HostMode; readonly spots: number | null; readonly rsvp_by: Date | null; readonly invite: string | null; readonly guests: readonly DbGuest[] }
const guestsOf = (eventId: string, statuses: readonly string[]): DbGuest[] => statuses.map((status, i) => ({
  id: `guest-row-${eventId}-${i + 1}`, event_id: eventId, user_id: `guest-user-made-up-${eventId}-${i + 1}`, status, note: status === 'applied' ? 'Made-up note: I can swim' : null,
  decided_at: status === 'accepted' || status === 'declined' ? new Date('2027-02-15T10:00:00.000Z') : null, created_at: new Date('2027-02-14T09:00:00.000Z'), updated_at: new Date('2027-02-16T11:00:00.000Z'),
}));
const eventOf = (plan: Plan, mode: HostMode, spots: number | null, rsvpBy: string | null, invite: string | null, statuses: readonly string[]): DbEvent => {
  if (plan.start === undefined || plan.start === null) throw new Error(`${plan.id}: an event stands at its line's own clock`);
  const id = `ev-${plan.id}`;
  return { id, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${plan.start}:00.000Z`), mode, spots, rsvp_by: rsvpBy === null ? null : new Date(rsvpBy), invite, guests: guestsOf(id, statuses) };
};
const EVENTS: readonly DbEvent[] = [
  eventOf(REEF, 'open', null, null, 'Fins wait on the boat (made up)', ['in']),
  eventOf(BOAT, 'rsvp', 7, '2027-03-05T08:00:00.000Z', 'Bring a warm layer (made up)', ['in', 'accepted', 'applied']),
  eventOf(SALT, 'apply', null, null, null, ['accepted', 'applied']),
  eventOf(KELP, 'idea', null, null, null, ['in', 'in']),
];

/** 16:00 on the stop's first day. */
const READ_AT = '2027-03-04T16:00:00.000Z';

/** THE ONE READ, as liveStopsRead.ts makes it — the sheet's span, the sheet's answer, the pure reader — at one instant, over the chart's TYPES. */
async function readAt(now: string, types: readonly unknown[] = TYPES): Promise<LiveStopsAnswer> {
  const db = standIn({ ...tablesOf(PLANS), chart_of_sub_accounts: types, operations_hosted_events: EVENTS });
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) throw new Error(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
const stopOf = (answer: LiveStopsAnswer): LiveStop => { if (answer.stops.length !== 1) throw new Error('one stop'); return answer.stops[0]; };
/** The stop page's props, as the route hands them. */
const propsOf = (answer: LiveStopsAnswer) => ({ stop: stopOf(answer), readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] }); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, propsOf(answer)));

// ── A PAGE'S PARTS, AS DRAWN ─────────────────────────────────────────────────────────────────────────────────────

/** The element that opens at `at`, whole — to the tag that closes it, its own kind's nesting counted. */
function outerAt(html: string, at: number): string {
  const open = /^<([a-z0-9]+)/.exec(html.slice(at));
  if (open === null) throw new Error(`no tag opens at ${at}`);
  const tags = /<(\/?)([a-z0-9]+)(?:\s[^>]*?)?(\/?)>/g;
  tags.lastIndex = at;
  let depth = 0;
  for (let m = tags.exec(html); m !== null; m = tags.exec(html)) {
    if (m[2] !== open[1] || m[3] === '/') continue;
    depth += m[1] === '/' ? -1 : 1;
    if (depth === 0) return html.slice(at, tags.lastIndex);
  }
  throw new Error(`<${open[1]}> at ${at} is never closed`);
}
/** Every element whose opening tag starts with `head`, whole, in the page's order. */
const allOpening = (html: string, head: string): string[] => { const out: string[] = []; for (let at = html.indexOf(head); at !== -1; at = html.indexOf(head, at + 1)) out.push(outerAt(html, at)); return out; };
/** The one element whose opening tag starts with `head`, whole. */
const oneOpening = (html: string, head: string): string => { const all = allOpening(html, head); if (all.length !== 1) throw new Error(`${all.length} of ${head}`); return all[0]; };
/** The element that wears `cls` among its classes, whole — the tag that opens it found from the class. */
const wearing = (html: string, tag: string, cls: string): string[] => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*\\bclass="(?:[^"]* )?${cls}(?: [^"]*)?"[^>]*>`, 'g'))].map((m) => outerAt(html, m.index as number));
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

/** The element tree of a rendered stretch of markup, read whole: every tag closed by its own (an <img/> alone closes itself), every character accounted for. */
interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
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
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}`);
  assert.equal(opened.length, 1, 'every tag is closed');
  return page;
}
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
const classOf = (e: El): string[] => (e.attrs.class === undefined ? [] : e.attrs.class.split(' '));
/** Every element under one that passes, in the page's order. */
function under(el: El, pass: (e: El) => boolean): El[] {
  return elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
}
/** An element as its tag, its attributes and what it holds — nothing set aside, so a stray node or attribute fails. */
type Drawn = [string, Readonly<Record<string, string>>, (Drawn | string)[]];
const drawnOf = (el: El): Drawn => [el.tag, el.attrs, el.kids.map((kid) => (typeof kid === 'string' ? kid : drawnOf(kid)))];

/** The four figures' three facts, as the reader holds them: budget, paid, and paid less budget over the rows that hold both. */
const factsOf = (figure: { budgetCents: number | null; paidCents: number | null; varianceCents: number | null }) => [figure.budgetCents, figure.paidCents, figure.varianceCents];
const fourOf = (stop: LiveStop) => ({ flight: factsOf(stop.four.flight), stay: factsOf(stop.four.stay), ground: factsOf(stop.four.ground), fixed: factsOf(stop.four.fixed) });

/** Ground transport that went with no budget — a ride paid on the spot. */
const TUK: Plan = { id: 'tukride', kind: 'Tuk Ride', account: '9600', day: '2027-03-05', start: '12:00', minutes: 20, dollars: null, record: { outcome: 'done', cents: 800 } };
/** NOTHING PAID: every row planned, none recorded — read before the stop. */
const NONE_PAID: readonly Plan[] = [FLIGHT, STAY, SHUTTLE, PASS];
/** PAID WITH NO BUDGET: the flight paid and planned with none, a ride paid with none, the stay planned and unpaid, the pass with neither. */
const NO_BUDGET: readonly Plan[] = [{ ...FLIGHT, dollars: null, record: { outcome: 'done', cents: 39900 } }, STAY, TUK, { ...PASS, dollars: null }];
/** NEITHER: no flight row at all, and a shuttle with no budget and no payment — two figures not in the log. */
const NEITHER: readonly Plan[] = [STAY, { ...SHUTTLE, dollars: null }];

// ── K1 · THE READER'S THREE FACTS ────────────────────────────────────────────────────────────────────────────────

test('K1 THE READER’S THREE FACTS (RUN, the one read over made-up stops): each figure, from its own rows, its budget, what they paid and — over the rows that paid AND hold a budget alone — paid less budget; all paid, part paid, none paid, paid with no budget and exactly on budget; the fixed bookings’ bubble counts only the rows paid with a budget, so Budget − Actual and it differ; the key is live-stops-16 (REELS-01, 2026-12-22: live-stops-17 now — the owner’s reel series, by stop id)', async () => {
  const stop = stopOf(await readAt(READ_AT));
  // ALL PAID (the flight, over), EXACTLY ON BUDGET (the stay), PART PAID (ground transport: the shuttle's budget in Budget, the ferry hop alone in the bubble).
  assert.deepEqual(fourOf(stop), { flight: [42000, 43150, 1150], stay: [36000, 36000, 0], ground: [3500, 1750, -250], fixed: [87500, 80900, 900] });
  // THE FIXED BOOKINGS: every cost row's budget, every cost row's payment — and the bubble over the three rows that paid with a budget alone.
  assert.equal(stop.four.fixed.budgetCents, stop.costs.reduce((sum, cost) => sum + (cost.row.budgetCents ?? 0), 0), 'Budget: every cost row’s budget');
  assert.equal(stop.four.fixed.paidCents, stop.costs.reduce((sum, cost) => sum + (cost.paidCents ?? 0), 0), 'Actual: what every cost row paid (liveRowPaidCents)');
  assert.equal(stop.four.fixed.varianceCents, stop.costs.reduce((sum, cost) => sum + (cost.paidCents === null || cost.row.budgetCents === null ? 0 : cost.paidCents - cost.row.budgetCents), 0), 'the bubble: the rows that paid with a budget alone');
  assert.equal((stop.four.fixed.budgetCents as number) - (stop.four.fixed.paidCents as number), 6600, 'Budget − Actual: $66.00 to spare');
  assert.equal(stop.four.fixed.varianceCents, 900, '… and the bubble $9.00 over: the shuttle’s and the pass’s budgets, not paid yet, are no saving');
  // NONE PAID: the budgets, and no payment and no bubble.
  assert.deepEqual(fourOf(onlyStop(await liveOf(NONE_PAID, BEFORE))), { flight: [42000, null, null], stay: [36000, null, null], ground: [1500, null, null], fixed: [85500, null, null] });
  // PAID WITH NO BUDGET: what was paid, no budget, and no bubble — a payment with no budget is measured against nothing.
  assert.deepEqual(fourOf(onlyStop(await liveOf(NO_BUDGET, DURING))), { flight: [null, 39900, null], stay: [36000, null, null], ground: [null, 800, null], fixed: [36000, 40700, null] });
  // NEITHER: no row, or rows holding neither a budget nor a payment — all three none.
  const neither = onlyStop(await liveOf(NEITHER, BEFORE));
  assert.deepEqual([factsOf(neither.four.flight), factsOf(neither.four.ground)], [[null, null, null], [null, null, null]]);
  // THE KEY: a kept answer of 15 holds none of the three — 16, dated.
  assert.match(code(LOAD), /\nconst LIVE_STOPS_KEY = 'live-stops-17';\n/); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then
  assert.equal(code(LOAD).split('live-stops-15').length - 1, 0, 'no code reads the old key');
  assert.match(comments(LOAD), /'live-stops-15' until each of a stop's four figures held[^\n]*\(STOPPAGE-01, 2026-12-21\)/);
  // THE PRIVACY LIST lets one fact of the row's TYPE through, its words saying why.
  assert.match(comments(READER), /STOPPAGE-01[^\n]*ONE fact of its row's TYPE goes with it — `whatsapp`/);
  assert.match(flat(comments(READER)), /nothing else of the TYPE goes — not its code, its name, its account or its id/);
});

// ── K2 · THE FIGURES' WORDS ──────────────────────────────────────────────────────────────────────────────────────

const budgetLine = (text: string) => ({ word: LIVE_COST_HEADS.budget, text, none: text === LIVE_NO_AMOUNT_MARK });
const actualLine = (text: string) => ({ word: LIVE_COST_HEADS.actual, text, none: text === LIVE_NO_AMOUNT_MARK });

test('K2 THE FIGURES’ WORDS (RUN liveTileWords over the K1 stops): the label; Budget and Actual, each its amount or the dash; the bubble — under: the amount and a down arrow, over: an up arrow, even: “on plan” and no arrow, none: no bubble — named for a screen reader “$2.50 under”, “$11.50 over”, “on plan”; rows with neither a budget nor a payment NOT_IN_LOG; no note', async () => {
  assert.deepEqual([LIVE_COST_HEADS, LIVE_NO_AMOUNT_MARK, LIVE_EVENTS_ON_PLAN, NOT_IN_LOG], [{ budget: 'Budget', actual: 'Actual' }, '–', 'on plan', 'not in my log yet']);
  assert.deepEqual(LIVE_TILE_LABELS, { flight: 'Flight', stay: 'Stay', ground: 'Ground transport', fixed: 'Fixed bookings' }, 'today’s labels, in today’s order');
  const [flight, stay, ground, fixed] = [LIVE_TILE_LABELS.flight, LIVE_TILE_LABELS.stay, LIVE_TILE_LABELS.ground, LIVE_TILE_LABELS.fixed];
  assert.deepEqual(liveTileWords(stopOf(await readAt(READ_AT))), [
    { kind: 'figures', label: flight, budget: budgetLine('$420.00'), actual: actualLine('$431.50'), bubble: { sign: OVER_WORDS, arrow: 'up', text: '$11.50', name: '$11.50 over' } },
    { kind: 'figures', label: stay, budget: budgetLine('$360.00'), actual: actualLine('$360.00'), bubble: { sign: 'even', arrow: null, text: LIVE_EVENTS_ON_PLAN, name: 'on plan' } },
    { kind: 'figures', label: ground, budget: budgetLine('$35.00'), actual: actualLine('$17.50'), bubble: { sign: UNDER_WORDS, arrow: 'down', text: '$2.50', name: '$2.50 under' } },
    { kind: 'figures', label: fixed, budget: budgetLine('$875.00'), actual: actualLine('$809.00'), bubble: { sign: OVER_WORDS, arrow: 'up', text: '$9.00', name: '$9.00 over' } },
  ]);
  assert.deepEqual(liveTileWords(onlyStop(await liveOf(NONE_PAID, BEFORE))), [
    { kind: 'figures', label: flight, budget: budgetLine('$420.00'), actual: actualLine('–'), bubble: null },
    { kind: 'figures', label: stay, budget: budgetLine('$360.00'), actual: actualLine('–'), bubble: null },
    { kind: 'figures', label: ground, budget: budgetLine('$15.00'), actual: actualLine('–'), bubble: null },
    { kind: 'figures', label: fixed, budget: budgetLine('$855.00'), actual: actualLine('–'), bubble: null },
  ]);
  assert.deepEqual(liveTileWords(onlyStop(await liveOf(NO_BUDGET, DURING))), [
    { kind: 'figures', label: flight, budget: budgetLine('–'), actual: actualLine('$399.00'), bubble: null },
    { kind: 'figures', label: stay, budget: budgetLine('$360.00'), actual: actualLine('–'), bubble: null },
    { kind: 'figures', label: ground, budget: budgetLine('–'), actual: actualLine('$8.00'), bubble: null },
    { kind: 'figures', label: fixed, budget: budgetLine('$360.00'), actual: actualLine('$407.00'), bubble: null },
  ]);
  assert.deepEqual(liveTileWords(onlyStop(await liveOf(NEITHER, BEFORE))), [
    { kind: 'none', label: flight, text: NOT_IN_LOG },
    { kind: 'figures', label: stay, budget: budgetLine('$360.00'), actual: actualLine('–'), bubble: null },
    { kind: 'none', label: ground, text: NOT_IN_LOG },
    { kind: 'figures', label: fixed, budget: budgetLine('$360.00'), actual: actualLine('–'), bubble: null },
  ]);
  // THE NOTES WENT, and the words only they read, each with its dated line; a word something else reads stays.
  const words = code(WORDS);
  for (const gone of ['const SAID_WORDS', 'NAMES_JOIN', 'noAmountWords', 'saidNote', 'notInLogTile', 'amountTile', 'partsNote', 'rateWords']) {
    assert.ok(!words.includes(gone), `${gone}: gone from the code`);
    assert.match(comments(WORDS), new RegExp(`STOPPAGE-01 \\((?:Alex, )?2026-12-21\\)[^\\n]*${gone.replace('const ', '')}`), `${gone}: its dated line`);
  }
  assert.match(code('src/lib/wasHereWords.ts'), /export const LIVE_FIGURE_SAID_WORDS/, 'the said words stay: the front door’s card reads them');
});

// ── K3 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

/** A figure's arrow as the page draws it: lucide-react's, 12px, hidden from a screen reader (the bubble is named instead). */
const arrowOf = (arrow: 'down' | 'up'): string => renderToStaticMarkup(React.createElement(arrow === 'down' ? ArrowDown : ArrowUp, { className: 'ts-live-figure__arrow', size: 12, 'aria-hidden': 'true' }));
/** A figure as the page draws it: its label and its bubble on one row, then Budget and Actual, each its word and its amount. */
const figureHtml = (label: string, bubble: { sign: string; arrow: 'down' | 'up' | null; text: string; name: string } | null, budget: string, actual: string): string => {
  const amount = (text: string): string => `<dd class="${text === LIVE_NO_AMOUNT_MARK ? 'ts-live-figure__amount ts-live-figure__amount--none' : 'ts-live-figure__amount'}">${text}</dd>`;
  const drawnBubble = bubble === null ? '' : `<p class="ts-live-figure__bubble ts-live-figure__bubble--${bubble.sign}" aria-label="${bubble.name}">${bubble.arrow === null ? '' : arrowOf(bubble.arrow)}${bubble.text}</p>`;
  return `<div class="ts-post-tile"><div class="ts-live-figure__head"><p class="ts-post-tile__label">${label}</p>${drawnBubble}</div><dl class="ts-live-figure__lines"><dt class="ts-live-figure__word">Budget</dt>${amount(budget)}<dt class="ts-live-figure__word">Actual</dt>${amount(actual)}</dl></div>`;
};
const notInLogHtml = (label: string): string => `<div class="ts-post-tile"><div class="ts-live-figure__head"><p class="ts-post-tile__label">${label}</p></div><p class="ts-post-tile__value ts-post-tile__value--words">${NOT_IN_LOG}</p></div>`;
/** Main's own markup for this file's made-up stop (24481dd0's LiveStopView, rendered over the same rows): what this step left as it was. */
const MAIN_TITLE = '<h1 class="ts-post__title">Nine days in Port Lark, Gull Coast.</h1>';
const MAIN_META = '<p class="ts-post__meta"><span>Port Lark, Gull Coast, Lowland</span><span>Mar 4–13, 2027</span></p>';
// STOPPAGE-02 (2026-12-21): MAIN_STATE, main's state line and its count for this stop, removed with K3's check that read it — the page draws the line no more, a line STOPPAGE-01 never changed (LiveStopView.tsx :155, PINS-01).
const MAIN_TABS = '<nav class="ts-post-tabs" aria-label="On this page" data-trip-post-section="tabs"><div class="ts-post-tabs__row"><a href="#live-routine" class="ts-post-tab ts-post-tab--on" aria-current="true">Daily routine</a><a href="#live-picks" class="ts-post-tab">Events</a><a href="#live-journal" class="ts-post-tab">Trip itinerary</a><a href="#live-costs" class="ts-post-tab">Costs</a></div></nav>';
const MAIN_TITLES = ['How I spend my time.', 'Past &amp; Upcoming Events.', 'Trip itinerary.', 'What it costs.'].map((title) => `<h2 class="ts-post-section__title">${title}</h2>`);
/** What went, as main drew it for this stop: the line above the title, each section's numbered small heading and its intro, the read line. */
const FILLER = ['ts-post__eyebrow', 'ts-post-section__eyebrow', 'ts-post-section__intro', 'ts-live-read', 'ts-post-tile__note'];

/** The stylesheet's rules on one line of its code, as [selector, declarations] — comments set aside. */
function rulesOnLine(line: number): [string, string[]][] {
  const text = code(GLOBALS).split('\n')[line - 1];
  return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2].split(';').map((d) => d.trim()).filter((d) => d !== '')]);
}
const ruleOn = (line: number, selector: string): string[] => one(rulesOnLine(line).filter(([s]) => s === selector), `rule ${selector} on :${line}`)[1];

test('K3 THE PAGE (RENDERED): each figure its label and its bubble — or none — on one row, then Budget and Actual, word and amount; no note, no line above the title, no section’s small heading or intro, no read line; the title, the dates, the tabs and the section titles as main draws them (STOPPAGE-02, 2026-12-21: the state’s line no longer — the page draws none, PINS-01); the figures’ look, in the live block, its laws kept', async () => {
  const html = markupOf(await readAt(READ_AT));
  // THE FIGURES — over: an up arrow; on plan: no arrow; under: a down arrow.
  assert.equal(oneOpening(html, '<div class="ts-post-tiles">'), `<div class="ts-post-tiles">${[
    figureHtml('Flight', { sign: 'over', arrow: 'up', text: '$11.50', name: '$11.50 over' }, '$420.00', '$431.50'),
    figureHtml('Stay', { sign: 'even', arrow: null, text: 'on plan', name: 'on plan' }, '$360.00', '$360.00'),
    figureHtml('Ground transport', { sign: 'under', arrow: 'down', text: '$2.50', name: '$2.50 under' }, '$35.00', '$17.50'),
    figureHtml('Fixed bookings', { sign: 'over', arrow: 'up', text: '$9.00', name: '$9.00 over' }, '$875.00', '$809.00'),
  ].join('')}</div>`);
  assert.ok(arrowOf('down').includes('aria-hidden="true"') && arrowOf('down').includes('lucide-arrow-down') && arrowOf('up').includes('lucide-arrow-up'), 'lucide-react’s ArrowDown and ArrowUp, hidden from a screen reader');
  // NO BUBBLE where nothing paid with a budget; NOT_IN_LOG where the rows hold neither.
  assert.equal(oneOpening(markupOf(await liveOf(NO_BUDGET, DURING)), '<div class="ts-post-tiles">'), `<div class="ts-post-tiles">${[figureHtml('Flight', null, '–', '$399.00'), figureHtml('Stay', null, '$360.00', '–'), figureHtml('Ground transport', null, '–', '$8.00'), figureHtml('Fixed bookings', null, '$360.00', '$407.00')].join('')}</div>`);
  assert.equal(oneOpening(markupOf(await liveOf(NEITHER, BEFORE)), '<div class="ts-post-tiles">'), `<div class="ts-post-tiles">${[notInLogHtml('Flight'), figureHtml('Stay', null, '$360.00', '–'), notInLogHtml('Ground transport'), figureHtml('Fixed bookings', null, '$360.00', '–')].join('')}</div>`);
  // THE FILLER WENT — on every page drawn here.
  for (const page of [html, markupOf(await liveOf(NONE_PAID, BEFORE)), markupOf(await liveOf(NO_BUDGET, DURING)), markupOf(await liveOf(NEITHER, BEFORE))]) {
    for (const cls of FILLER) assert.ok(!page.includes(cls), `${cls}: not drawn`);
    assert.ok(!page.includes('Read from my trip sheet'), 'no read line');
  }
  assert.ok(!oneOpening(html, '<div class="ts-post-tiles">').includes(' style="'), 'no style attribute on the figures');
  // AS BEFORE: the title, the dates, the tabs and each section's title — main's markup, byte for byte.
  assert.deepEqual([oneOpening(html, '<h1 class="ts-post__title">'), oneOpening(html, '<p class="ts-post__meta">')], [MAIN_TITLE, MAIN_META]); // STOPPAGE-02 (2026-12-21): the state's line third (oneOpening(html, '<p class="ts-post__unwritten">'), MAIN_STATE) removed — the page draws it no more, a line STOPPAGE-01 never changed (LiveStopView.tsx :155, PINS-01)
  assert.deepEqual(wearing(html, 'nav', 'ts-post-tabs'), [MAIN_TABS]);
  assert.deepEqual(allOpening(html, '<h2 class="ts-post-section__title">'), MAIN_TITLES);
  // EVERY SECTION its tab and its title: the title first in it.
  for (const section of allOpening(html, '<section id="live-')) assert.match(section, /^<section id="live-[a-z]+" aria-label="[^"]+" class="ts-post-section(?: ts-post-section--first)?" data-trip-post-section="[a-z]+">(?:<div class="ts-live-events__headline">)?<h2 class="ts-post-section__title">/);
  // THE SECTION COMPONENT draws its small heading only when handed one: the typed pages hand theirs, as they did.
  const post = code('src/components/trip/TripPostView.tsx');
  assert.match(post, /eyebrow: string \| null;/);
  assert.match(post, /\{eyebrow !== null && <p className="ts-post-section__eyebrow">\{eyebrow\}<\/p>\}/);
  assert.match(flat(code(VIEW)), /eyebrow: null, title: words\.title, intro: null \};/, 'the live page hands none, and no intro');
  assert.ok(!code(VIEW).includes('liveReadWords') && !code(VIEW).includes('postEyebrow') && !code(VIEW).includes('numberedEyebrow') && !code(VIEW).includes('ts-post-tile__note'), 'the view reads none of the filler’s words');
  // THE LOOK — the live block's own rules, on the read line's line (:250).
  assert.deepEqual(rulesOnLine(250).map(([selector]) => selector), ['.ts-live .ts-live-figure__head', '.ts-live .ts-live-figure__bubble', '.ts-live .ts-live-figure__bubble--under', '.ts-live .ts-live-figure__bubble--over', '.ts-live .ts-live-figure__bubble--even', '.ts-live .ts-live-figure__arrow', '.ts-live .ts-live-figure__lines', '.ts-live .ts-live-figure__word', '.ts-live .ts-live-figure__amount', '.ts-live .ts-live-figure__amount--none']);
  assert.ok(!code(GLOBALS).includes('ts-live-read'), 'the read line’s rule went with it');
  const head = ruleOn(250, '.ts-live .ts-live-figure__head');
  const bubble = ruleOn(250, '.ts-live .ts-live-figure__bubble');
  assert.deepEqual(head, ['display: flex', 'align-items: center', 'justify-content: space-between', 'gap: 8px', 'min-height: 22px'], 'the label left, the bubble right, one row');
  assert.deepEqual(bubble, ['display: inline-flex', 'align-items: center', 'gap: 4px', 'box-sizing: border-box', 'margin: 0', 'padding: 2px 8px', 'border: 1px solid var(--ts-fs-chip-line)', 'border-radius: 999px', 'font-family: var(--font-mono)', 'font-size: 11px', 'line-height: 16px', 'font-weight: 600', 'white-space: nowrap']);
  assert.equal(16 + 2 * 2 + 2 * 1, 22, 'the bubble’s height — its line, its padding, its border — is the label row’s, so a figure with none lines its Budget up with one that has one');
  // THE CHIP'S FORM (a card's money line's, :261): its wash, its border and its ink — green under, red over, muted on plan.
  const chip = (sign: string): string[] => ruleOn(261, `.ts-live .ts-live-events__chip--${sign}`);
  for (const sign of ['under', 'over', 'even']) assert.deepEqual(ruleOn(250, `.ts-live .ts-live-figure__bubble--${sign}`), chip(sign), `${sign}: the chip’s own`);
  assert.ok(ruleOn(250, '.ts-live .ts-live-figure__bubble--under').every((decl) => decl.includes('--ts-green')) && ruleOn(250, '.ts-live .ts-live-figure__bubble--over').every((decl) => decl.includes('--ts-red')), 'green under, red over');
  assert.deepEqual(ruleOn(250, '.ts-live .ts-live-figure__arrow'), ['flex: none', 'width: 12px', 'height: 12px']);
  assert.deepEqual(ruleOn(250, '.ts-live .ts-live-figure__lines'), ['display: grid', 'grid-template-columns: auto 1fr', 'align-items: baseline', 'column-gap: 12px', 'row-gap: 2px', 'margin: 10px 0 0']);
  const label = one(code(GLOBALS).split('\n').filter((line) => line.startsWith('.ts-post-tile__label {')), 'the port’s label rule');
  assert.deepEqual(ruleOn(250, '.ts-live .ts-live-figure__word'), label.slice(label.indexOf('{') + 1, label.indexOf('}')).split(';').map((d) => d.trim()).filter((d) => d !== ''), 'the word in the label’s style');
  assert.deepEqual(ruleOn(250, '.ts-live .ts-live-figure__amount'), ['margin: 0', 'font-size: 24px', 'line-height: 1.15', 'font-weight: 600', 'letter-spacing: -0.02em', 'color: var(--ts-hero-violet-4)']);
  assert.deepEqual(ruleOn(250, '.ts-live .ts-live-figure__amount--none'), ['color: var(--ts-fs-ink-muted)']);
});

// ── K4 · NOTHING ELSE MOVES ──────────────────────────────────────────────────────────────────────────────────────

/** sha256 of what main's own code (24481dd0) draws for this file's made-up stop — each section with its small heading and its intro set aside, which this step took out. */
const MAIN_SHA256 = {
  /** The Join me cards whose TYPE holds no link — the kelp swim's, then the salt supper's (the boat's account's other TYPE). */
  kelpCard: '44805078259a1e64d2e5b369b233d93ef02d860e1e0c5e2e125049f5802a3e20',
  saltCard: 'b0f2191982bff8f2c175d054c5ed087423bdb2f007d8d71f9d2b990c13b3ff13',
  /** The cards whose TYPE holds one — the reef dive's, gone by, and the oyster boat's — as main drew them: before their WhatsApp cell. */
  reefCard: '017efba4a3c0d154b2091fc1e07c88ce961ee9376a6aa768320d7466054adf65',
  boatCard: 'e2b69684f8d31abb88bb5369a361c048100b0e09eeddb5b170d32e5497e560c5',
  // STOPPAGE-02 (2026-12-21): itinerary and costs, the two sections' hashes, removed with K4's check that read them — STOPPAGE-02 put a day's stay on top and opened the budget by category on Total, lines STOPPAGE-01 never changed (PINS-01).
  pager: '26a270db00fb5c78176fffcb98bc5d52b629c24442bbc762625cce12545a8274',
  band: '07b91221fbc97a3a19344f4dba3fc523cd07cfefe47478230429f2c596031f09',
  /** LiveJoinDrawn over every act (ACTS, in their order, each drawn alone, joined by a newline) — handed no WhatsApp cell here. */
  acts: '0f97b7b202776ff4aa41e0d2a77899d90f2015145211fddb94d5eca8474bbc97',
} as const;
const cardsOfPage = (html: string): string[] => wearing(html, 'li', 'ts-live-events__card');
/** A card's WhatsApp cell as the card draws it. */
const whatsappHtml = (href: string): string => renderToStaticMarkup(React.createElement(WhatsAppCell, { href, words: LIVE_EVENTS_WHATSAPP }));

/** Every act the join leaf can say: each mode, closed or not, full or not, before the route answers and against every answer it can give. */
const FACTS: readonly JoinFacts[] = HOST_MODES.flatMap((mode) => [false, true].flatMap((closed) => [false, true].map((full) => ({ eventId: 'ev-made-up', mode, closed, full }))));
const ANSWERS: readonly JoinAnswer[] = [{ kind: 'signed-out' }, { kind: 'gone' }, { kind: 'failed' }, ...[true, false].flatMap((hosting) => [null, ...GUEST_STATUSES].map((status): JoinAnswer => ({ kind: 'mine', hosting, status })))];
const ACTS: readonly JoinAct[] = [...FACTS.map(joinPendingOf), ...FACTS.flatMap((facts) => ANSWERS.map((answer) => joinActOf(facts, answer)))];
const drawnAct = (act: JoinAct, beside: React.ReactElement | null): string => renderToStaticMarkup(React.createElement(LiveJoinDrawn, { act, disabled: false, message: null, onPress: nothing, beside }));

test('K4 NOTHING ELSE MOVES (RENDERED, against main’s bytes for the same made-up stop): a card whose TYPE holds no link, the pager and the band render as main renders them; the itinerary and the costs section without the small heading and the intro this step took out (STOPPAGE-02, 2026-12-21: no longer byte for byte main’s — their hashes went, PINS-01); the join cell, handed no WhatsApp cell, is main’s for every act', async () => {
  const html = markupOf(await readAt(READ_AT));
  const cards = cardsOfPage(html);
  assert.equal(cards.length, 4, 'four Join me cards: the reef dive, the oyster boat, the kelp swim and the salt supper');
  assert.deepEqual([sha256(cards[2]), sha256(cards[3])], [MAIN_SHA256.kelpCard, MAIN_SHA256.saltCard], 'a card with no link: main’s, byte for byte');
  const itinerary = oneOpening(html, '<section id="live-journal"');
  const costs = oneOpening(html, '<section id="live-costs"');
  for (const section of [itinerary, costs]) assert.ok(!section.includes('ts-post-section__eyebrow') && !section.includes('ts-post-section__intro'), 'no small heading, no intro');
  // STOPPAGE-02 (2026-12-21): the itinerary and the costs section, byte for byte main's but for the two lines that went ([sha256(itinerary), sha256(costs)]), removed — STOPPAGE-02 put a day's stay on top and opened the budget by category on Total, lines STOPPAGE-01 never changed (liveDayBars.ts, LiveShareCard.tsx, PINS-01); the line above holds what STOPPAGE-01 took out of them.
  assert.deepEqual([sha256(oneOpening(html, '<nav class="ts-post-pager"')), sha256(one(wearing(html, 'section', 'ts-post-band'), 'band'))], [MAIN_SHA256.pager, MAIN_SHA256.band], 'the pager and the band: main’s');
  assert.equal(ACTS.length, 256);
  assert.equal(sha256(ACTS.map((act) => drawnAct(act, null)).join('\n')), MAIN_SHA256.acts, 'every act, no WhatsApp cell: main’s join cell, byte for byte');
});

// ── W1 · THE RULE ────────────────────────────────────────────────────────────────────────────────────────────────

/** A made-up group's link with a code of `n` letters and digits. */
const linkOfLength = (n: number): string => `https://chat.whatsapp.com/${'MadeUp0123456789'.repeat(4).slice(0, n)}`;

test('W1 THE RULE (RUN whatsappLinkOf): absent, null or empty once trimmed — removed; https://chat.whatsapp.com/ and a code of 8 to 40 letters and digits — kept as typed, trimmed; anything else refused in its words — http://, another host, a path, ? or #, a code under 8 or over 40, a space, over 100, no scheme, a case changed, not text — nothing rewritten, cut or filled in; its pattern the migration’s CHECK’s, read from both', () => {
  assert.equal(WHATSAPP_LINK_MAX, 100);
  assert.equal(WHATSAPP_LINK_REFUSED, 'paste the group\'s invite link: https://chat.whatsapp.com/ and its code, nothing after it');
  for (const raw of [undefined, null, '', '   ', ' \n\t ']) assert.deepEqual(whatsappLinkOf(raw), { ok: true, link: null }, `${JSON.stringify(raw)}: removed`);
  for (const [raw, link] of [['https://chat.whatsapp.com/MadeUpCode01', 'https://chat.whatsapp.com/MadeUpCode01'], ['  https://chat.whatsapp.com/MadeUpCode01\n', 'https://chat.whatsapp.com/MadeUpCode01'], [linkOfLength(8), linkOfLength(8)], [linkOfLength(40), linkOfLength(40)]]) {
    assert.deepEqual(whatsappLinkOf(raw), { ok: true, link }, `${raw}: kept`);
  }
  const refused = { ok: false, message: WHATSAPP_LINK_REFUSED };
  for (const raw of [
    'http://chat.whatsapp.com/MadeUpCode01', 'https://web.whatsapp.com/MadeUpCode01', 'https://chat.whatsapp.org/MadeUpCode01', 'https://chatxwhatsapp.com/MadeUpCode01',
    'https://chat.whatsapp.com/invite/MadeUpCode01', 'https://chat.whatsapp.com/MadeUpCode01/', 'https://chat.whatsapp.com/MadeUpCode01?mode=made-up', 'https://chat.whatsapp.com/MadeUpCode01#made-up',
    linkOfLength(7), linkOfLength(41), 'https://chat.whatsapp.com/MadeUp Code01', `https://chat.whatsapp.com/${'M'.repeat(80)}`, 'chat.whatsapp.com/MadeUpCode01', 'HTTPS://chat.whatsapp.com/MadeUpCode01',
    'https://chat.whatsapp.com/MadeUp-Code01', 'https://user@chat.whatsapp.com/MadeUpCode01', 12345678, ['https://chat.whatsapp.com/MadeUpCode01'], { link: 'https://chat.whatsapp.com/MadeUpCode01' },
  ]) assert.deepEqual(whatsappLinkOf(raw), refused, `${JSON.stringify(raw)}: refused`);
  assert.ok(`https://chat.whatsapp.com/${'M'.repeat(80)}`.length > WHATSAPP_LINK_MAX, 'over 100: refused');
  // WHAT A WRITE DID, and the audit's words.
  assert.deepEqual([whatsappMoveOf(null, 'a'), whatsappMoveOf('a', 'b'), whatsappMoveOf('a', null), whatsappMoveOf('a', 'a'), whatsappMoveOf(null, null)], ['set', 'changed', 'removed', null, null]);
  assert.equal(whatsappAuditWords('P-9500-42', 'set'), 'P-9500-42 WhatsApp group link set');
  // ONE PATTERN, read from both: the rule's source and the migration's CHECK.
  const ruled = one([...code(RULE).matchAll(/export const WHATSAPP_LINK_SOURCE = '([^']*)';/g)], 'the rule’s pattern')[1].replace(/\\\\/g, '\\');
  const checked = one([...code(MIGRATION).matchAll(/"whatsapp_group_link" ~ '([^']*)'\)/g)], 'the CHECK’s pattern')[1];
  assert.equal(ruled, checked, 'the rule’s pattern is the CHECK’s, letter for letter');
  assert.equal(WHATSAPP_LINK_SOURCE, checked, '… and the rule runs it');
  assert.equal(checked, '^https://chat\\.whatsapp\\.com/[A-Za-z0-9]{8,40}$');
  assert.match(code(RULE), /const WHATSAPP_LINK = new RegExp\(WHATSAPP_LINK_SOURCE\);/, 'the one pattern, compiled once');
  assert.ok(!/\b(?:prisma|fetch|Date\.now|new Date)\b/.test(code(RULE)) && !/from '(?:react|next)/.test(code(RULE)), 'pure: no prisma, no request, no clock, no react, nothing of next');
});

// ── W2 · THE MIGRATION ───────────────────────────────────────────────────────────────────────────────────────────

test('W2 THE MIGRATION (read through the one reader): one new folder, its one file, the house header — AUTHORED, NOT APPLIED, NO BACKFILL — and exactly the two statements: one nullable column, VARCHAR(100), and its CHECK by name; no UPDATE, DELETE, DROP or INSERT', () => {
  assert.ok(existsSync(MIGRATION_DIR), 'the folder');
  assert.deepEqual(readdirSync(MIGRATION_DIR), ['migration.sql'], 'its one file');
  const statements = code(MIGRATION).split(';').map(flat).filter((s) => s !== '');
  assert.deepEqual(statements, [
    'ALTER TABLE "chart_of_sub_accounts" ADD COLUMN "whatsapp_group_link" VARCHAR(100)',
    'ALTER TABLE "chart_of_sub_accounts" ADD CONSTRAINT "chart_of_sub_accounts_whatsapp_group_link_shape" CHECK ("whatsapp_group_link" IS NULL OR "whatsapp_group_link" ~ \'^https://chat\\.whatsapp\\.com/[A-Za-z0-9]{8,40}$\')',
  ]);
  assert.doesNotMatch(code(MIGRATION), /\b(?:UPDATE|DELETE|DROP|INSERT|DEFAULT|NOT NULL|INDEX|TRIGGER|ENUM)\b/i, 'no row touched, nothing else added');
  const said = comments(MIGRATION);
  assert.match(said, /^-- STOPPAGE-01 \(Alex, 2026-12-21\) — A TYPE'S WHATSAPP GROUP LINK: ONE COLUMN\./);
  for (const words of ['HELD HERE, NOT BY CONVENTION — the CHECK, by name:', 'chart_of_sub_accounts_whatsapp_group_link_shape', 'NO BACKFILL.', 'AUTHORED, NOT APPLIED', 'never edited or renamed']) assert.ok(said.includes(words), words);
});

// ── W3 · THE SCHEMA ──────────────────────────────────────────────────────────────────────────────────────────────

test('W3 THE SCHEMA (read through the one reader, and the generated client): the field on :203, the blank line that stood there, its note naming the migration’s CHECK; no line of the file moved; the client holds the field', () => {
  const lines = whole(SCHEMA).split('\n');
  assert.equal(lines[202].split(' //')[0], '  whatsapp_group_link String? @db.VarChar(100)', ':203 — the field');
  assert.match(lines[202], / \/\/ STOPPAGE-01 \(Alex, 2026-12-21\): [^\n]*chart_of_sub_accounts_whatsapp_group_link_shape \(20261221170000_stoppage_01_type_whatsapp_link\)/, 'its note names the CHECK and its migration');
  assert.match(lines[202], /on the blank line that stood here, so no line moves/);
  assert.deepEqual([lines[201].trim().split(/\s+/).slice(0, 2), lines[203].trim()], [['account', 'chart_of_accounts'], '@@unique([account_id, code])'], 'between the account relation and the first unique, where the blank line stood');
  // ONELIST-01 (2026-12-22): the file's whole length is no longer pinned here — a count of every line pins lines other steps wrote (PINS-01); this step's own lines stand checked above, each where it stood.
  assert.equal(Prisma.Chart_of_sub_accountsScalarFieldEnum.whatsapp_group_link, 'whatsapp_group_link', 'the client holds the field');
  assert.match(code(SCHEMA), /\n {2}system_other\n/, 'system_other, the audit type the write uses, already stands in the enum');
});

// ── W4 · THE ROUTE ───────────────────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>;
type Answer = { status: number; body: Row; thrown?: unknown };
interface StandInType { id: string; userId: string; account_id: string; code: string; name: string; is_archived: boolean; whatsapp_group_link: string | null; account: { code: string; entity_id: string; userId: string; entity: { userId: string; entity_type: string } } }
interface World {
  email: string | null; users: { id: string; email: string }[]; types: StandInType[]; tab: Answer | null; setup: Answer | null; failWrite: boolean;
  calls: string[]; asked: Row[]; written: Row[]; audits: Row[];
}
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const TYPE_ID = '00000000-0000-4000-8000-000000000042';
const typeOf = (id: string, owner: string, entityOwner: string, link: string | null, extra: Partial<StandInType> = {}): StandInType => ({
  id, userId: owner, account_id: 'acct-made-up-9500', code: '42', name: 'Oyster Boat', is_archived: false, whatsapp_group_link: link,
  account: { code: '9500', entity_id: 'entity-made-up-p', userId: owner, entity: { userId: entityOwner, entity_type: 'personal' } }, ...extra,
});
const worldOf = (types: StandInType[]): World => ({ email: CALLER.email, users: [CALLER, OTHER], types, tab: null, setup: null, failWrite: false, calls: [], asked: [], written: [], audits: [] });
/** A row as the route's select reads it. */
const rowOf = (t: StandInType) => ({ id: t.id, account_id: t.account_id, code: t.code, name: t.name, is_archived: t.is_archived, whatsapp_group_link: t.whatsapp_group_link, account: { code: t.account.code, entity_id: t.account.entity_id, entity: { entity_type: t.account.entity.entity_type } } });

/** The route, its code transpiled and run with every import handed in: a stand-in prisma that honours the where it is asked, and records every call in order. */
function routeOf(world: World) {
  const prisma = {
    users: {
      findUnique: async ({ where }: { where: { email: string } }) => { world.calls.push('users.findUnique'); return world.users.find((u) => u.email === where.email) ?? null; },
      findFirst: async ({ where }: { where: { email: string } }) => { world.calls.push('users.findFirst'); return world.users.find((u) => u.email === where.email) ?? null; }, // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
    },
    chart_of_sub_accounts: {
      findMany: async ({ where }: { where: { userId: string; account: { userId: string; entity_id?: string } } }) => {
        world.calls.push('types.findMany'); world.asked.push(where as unknown as Row);
        return world.types.filter((t) => t.userId === where.userId && t.account.userId === where.account.userId && (where.account.entity_id === undefined || t.account.entity_id === where.account.entity_id)).map(rowOf);
      },
      findFirst: async ({ where }: { where: { id: string; userId: string; account: { entity: { userId: string } } } }) => {
        world.calls.push('types.findFirst'); world.asked.push(where as unknown as Row);
        const found = world.types.find((t) => t.id === where.id && t.userId === where.userId && t.account.entity.userId === where.account.entity.userId);
        return found === undefined ? null : rowOf(found);
      },
      update: async ({ where, data }: { where: { id: string; userId: string }; data: { whatsapp_group_link: string | null } }) => {
        world.calls.push('types.update'); world.written.push({ where, data } as unknown as Row);
        if (world.failWrite) throw new Error('made-up fault: the write failed');
        const found = world.types.find((t) => t.id === where.id && t.userId === where.userId);
        if (found === undefined) throw new Error('made-up fault: no row to update');
        found.whatsapp_group_link = data.whatsapp_group_link;
        return rowOf(found);
      },
    },
  };
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/ensure-bookkeeping': return { requireEntitySetup: async (): Promise<Answer | null> => { world.calls.push('entity setup'); return world.setup; } };
      case '@/lib/auth-helpers': return { requireTabAccess: async (userId: string, tab: string): Promise<Answer | null> => { world.calls.push(`tab ${tab} for ${userId}`); return world.tab; } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (label: string, message: string, error: unknown): Answer => ({ status: 500, body: { error: message, label }, thrown: error }) };
      case '@/lib/coa/scheme': return { renderCode };
      case '@/lib/coa/subAccounts': return { addSubAccount: async (): Promise<never> => { throw new Error('stopPage01: the PATCH adds no TYPE'); } };
      case '@/lib/coa/prismaSubAccountDb': return { prismaSubAccountDb: (): never => { throw new Error('stopPage01: the PATCH writes through no port'); } };
      case '@/lib/operations/parseUuid': return { isValidUuid };
      case '@/lib/operations/stopRecord': return stopRecord;
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/coa/whatsappLink': return whatsappRule; case '@/lib/coa/chartItems': case '@/lib/coa/prismaChartItemDb': return new Proxy({}, { get: (_, key) => (typeof key === 'string' ? () => { throw new Error(`stopPage01: the link's PATCH calls ${name} ${key}`); } : undefined) }); // ONELIST-01 (2026-12-22): and the retire's two (onelist01.test.ts O5 runs that path), never called on the link's — thirteen until then
      default: throw new Error(`stopPage01: the route imports ${name} — not one of the fifteen it is handed`);
    }
  };
  const js = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((k) => k !== '__esModule').sort(), ['GET', 'PATCH', 'POST'], 'the route exports its three handlers and nothing else');
  return exported as { GET: (request: unknown) => Promise<Answer>; PATCH: (request: unknown) => Promise<Answer> };
}
const patchOf = (body: unknown) => ({ json: async (): Promise<unknown> => body });
const notJson = { json: async (): Promise<unknown> => { throw new SyntaxError('made-up: Unexpected token'); } };
const GATE = ['getVerifiedEmail', 'users.findFirst', `tab tab:books for ${CALLER.id}`, 'entity setup'];
const LINK_A = 'https://chat.whatsapp.com/MadeUpCode01';
const LINK_B = 'https://chat.whatsapp.com/MadeUpCode02';
/** A TYPE as GET answers it. */
const answered = (t: StandInType) => ({ id: t.id, accountId: t.account_id, accountCode: t.account.code, entityId: t.account.entity_id, code: t.code, name: t.name, is_archived: t.is_archived, whatsappGroupLink: t.whatsapp_group_link });

test('W4 THE ROUTE (RUN on a stand-in prisma): PATCH behind the route’s own gate, in its order; the body JSON with a uuid id, else 400; another user’s TYPE — or one whose account’s book is another’s — the defensive 404, never 403 or 200; a refused link 400 in the rule’s words; set, change and removal each write the one column and ONE system_other audit row, the link before and after; the answer the TYPE as GET answers it; GET answers each TYPE’s link', async () => {
  // THE GATE, IN ORDER — each refusal stops it, nothing of the TYPE read.
  const closed = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, null)]);
  closed.email = null;
  assert.deepEqual([(await routeOf(closed).PATCH(patchOf({ id: TYPE_ID, whatsappGroupLink: LINK_A }))).status, closed.calls], [401, ['getVerifiedEmail']]);
  const stranger = worldOf([]);
  stranger.email = 'nobody@made-up.example';
  assert.deepEqual([(await routeOf(stranger).PATCH(patchOf({ id: TYPE_ID }))).status, stranger.calls], [404, ['getVerifiedEmail', 'users.findFirst']]);
  for (const step of ['tab', 'setup'] as const) {
    const gated = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, null)]);
    const refusal: Answer = { status: step === 'tab' ? 403 : 412, body: { error: `made-up ${step} refusal` } };
    gated[step] = refusal;
    assert.deepEqual(await routeOf(gated).PATCH(patchOf({ id: TYPE_ID, whatsappGroupLink: LINK_A })), refusal, `${step}: its own answer`);
    assert.deepEqual(gated.calls, step === 'tab' ? GATE.slice(0, 3) : GATE, `${step}: nothing after it`);
  }
  // A BAD BODY — 400, nothing read.
  for (const [request, body] of [[notJson, { error: stopRecord.BODY_NOT_JSON_WORDS }], [patchOf(null), { error: 'id is required', field: 'id' }], [patchOf([TYPE_ID]), { error: 'id is required', field: 'id' }], [patchOf({ whatsappGroupLink: LINK_A }), { error: 'id is required', field: 'id' }], [patchOf({ id: 'type-made-up-not-a-uuid', whatsappGroupLink: LINK_A }), { error: 'id is required', field: 'id' }], [patchOf({ id: 42 }), { error: 'id is required', field: 'id' }]] as const) {
    const world = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, null)]);
    assert.deepEqual(await routeOf(world).PATCH(request), { status: 400, body }, JSON.stringify(body));
    assert.deepEqual(world.calls, GATE, 'nothing read after the gate');
  }
  // ANOTHER USER'S TYPE, A TYPE IN ANOTHER USER'S BOOK, AND NONE — one answer, the defensive 404; nothing written.
  const notFound: Answer = { status: 404, body: { error: 'Sub-account not found' } };
  for (const t of [typeOf(TYPE_ID, OTHER.id, OTHER.id, null), typeOf(TYPE_ID, CALLER.id, OTHER.id, null), typeOf('00000000-0000-4000-8000-000000000099', CALLER.id, CALLER.id, null)]) {
    const world = worldOf([t]);
    assert.deepEqual(await routeOf(world).PATCH(patchOf({ id: TYPE_ID, whatsappGroupLink: LINK_A })), notFound);
    assert.deepEqual([world.calls, world.asked], [[...GATE, 'types.findFirst'], [{ id: TYPE_ID, userId: CALLER.id, account: { entity: { userId: CALLER.id } } }]], 'the TYPE asked as the caller’s, by its own row and its account’s book');
    assert.deepEqual([world.written, world.audits, t.whatsapp_group_link], [[], [], null], 'nothing written, nothing audited');
  }
  // A REFUSED LINK — 400 in the rule's words; nothing written.
  for (const link of ['http://chat.whatsapp.com/MadeUpCode01', 'https://chat.whatsapp.com/MadeUpCode01?made=up', 7]) {
    const world = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, LINK_A)]);
    assert.deepEqual(await routeOf(world).PATCH(patchOf({ id: TYPE_ID, whatsappGroupLink: link })), { status: 400, body: { error: WHATSAPP_LINK_REFUSED } });
    assert.deepEqual([world.calls, world.written, world.audits, world.types[0].whatsapp_group_link], [[...GATE, 'types.findFirst'], [], [], LINK_A]);
  }
  // SET, CHANGE AND REMOVAL — the one column, then ONE audit row; the answer the TYPE as GET answers it.
  for (const [before, sent, after, move] of [[null, `  ${LINK_A} `, LINK_A, 'set'], [LINK_A, LINK_B, LINK_B, 'changed'], [LINK_B, '', null, 'removed'], [LINK_B, null, null, 'removed'], [LINK_B, undefined, null, 'removed']] as const) {
    const world = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, before), typeOf('00000000-0000-4000-8000-000000000043', CALLER.id, CALLER.id, null, { code: '43', name: 'Salt Supper' })]);
    const route = routeOf(world);
    const out = await route.PATCH(patchOf(sent === undefined ? { id: TYPE_ID } : { id: TYPE_ID, whatsappGroupLink: sent }));
    assert.deepEqual(world.calls, [...GATE, 'types.findFirst', 'types.update', 'audit'], `${move}: the gate, the read, the write, the audit — in that order`);
    assert.deepEqual(world.written, [{ where: { id: TYPE_ID, userId: CALLER.id }, data: { whatsapp_group_link: after } }], `${move}: the one column, by its id and the caller`);
    assert.deepEqual(world.audits, [{
      actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
      action: { type: 'system_other', description: `${renderCode('9500', 'personal', '42')} WhatsApp group link ${move}` },
      target: { table: 'chart_of_sub_accounts', id: TYPE_ID },
      payload: { before: { whatsapp_group_link: before }, after: { whatsapp_group_link: after } },
    }], `${move}: one audit row`);
    assert.equal(renderCode('9500', 'personal', '42'), 'P-9500-42');
    assert.deepEqual(out, { status: 200, body: { subAccount: answered(world.types[0]) } });
    assert.equal(world.types[1].whatsapp_group_link, null, 'no other TYPE touched');
    // GET answers each TYPE's link — the answer PATCH gave, for the same TYPE.
    const read = await route.GET({ url: 'http://localhost/api/chart-of-accounts/sub-accounts?entity_id=entity-made-up-p&include_archived=true' });
    assert.deepEqual(read, { status: 200, body: { subAccounts: world.types.map(answered) } });
    assert.deepEqual((read.body.subAccounts as Row[])[0], out.body.subAccount, 'PATCH answers the TYPE as GET answers it');
  }
  // THE SAME LINK AGAIN — nothing written, nothing audited; the TYPE answered.
  const again = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, LINK_A)]);
  assert.deepEqual(await routeOf(again).PATCH(patchOf({ id: TYPE_ID, whatsappGroupLink: LINK_A })), { status: 200, body: { subAccount: answered(again.types[0]) } });
  assert.deepEqual([again.calls, again.written, again.audits], [[...GATE, 'types.findFirst'], [], []]);
  // A FAULT — the fixed failClosed line, nothing audited.
  const faulty = worldOf([typeOf(TYPE_ID, CALLER.id, CALLER.id, null)]);
  faulty.failWrite = true;
  const fault = await routeOf(faulty).PATCH(patchOf({ id: TYPE_ID, whatsappGroupLink: LINK_A }));
  assert.deepEqual([fault.status, fault.body, faulty.audits], [500, { error: 'Failed to save the WhatsApp group link', label: 'COA sub-account WhatsApp link' }, []]);
  // THE CODE: never a 403, no paid call, the one column written.
  const patch = code(ROUTE).slice(code(ROUTE).indexOf('export async function PATCH('));
  assert.doesNotMatch(patch, /status: 403/);
  assert.doesNotMatch(code(ROUTE), /\bfetch\s*\(|anthropic|openai|stripe/i, 'no paid call');
  assert.equal(code(ROUTE).split('.update(').length - 1, 2, 'two writes, the PATCH’s link and its retire’s'); // ONELIST-01 (2026-12-22): and the retire's or restore's is_archived (archiveType) — 1 until then
  assert.match(flat(patch), /data: \{ whatsapp_group_link: read\.link \},/, 'that one column');
  // THE HOUSE'S OWNERSHIP LAW (src/lib/security/ownershipLaw.ts — the build reads every route with it): each handler a function, the PATCH proving who is asking before its write, and that write judged owned.
  assert.deepEqual(exportedMethods(code(ROUTE)).map((m) => `${m.method}:${m.form}`), ['GET:function', 'POST:function', 'PATCH:function'], 'three handlers, each a function the law reads');
  const patchIdentity = handlerIdentity(code(ROUTE)).find((h) => h.method === 'PATCH') ?? assert.fail('the law reads the PATCH');
  assert.ok(patchIdentity.identityAt !== null && patchIdentity.firstWriteAt !== null && patchIdentity.identityAt < patchIdentity.firstWriteAt, 'the PATCH proves who is asking before it writes');
  assert.deepEqual(judgeWrites(code(ROUTE)).map((v) => [v.fn, `${v.site.model}.${v.site.op}`, v.ok]), [['PATCH', 'chart_of_sub_accounts.update', true], ['archiveType', 'chart_of_sub_accounts.update', true]], 'its writes, judged owned'); // ONELIST-01 (2026-12-22): and the retire's (archiveType) — the PATCH's one until then
});

// ── W5 · THE BOX ─────────────────────────────────────────────────────────────────────────────────────────────────

type BoxType = Parameters<typeof TypeWhatsAppCell>[0]['type'];
type Box = Parameters<typeof TypeWhatsAppCell>[0]['box'];
const boxType = (link: string | null, retired = false): BoxType => ({ id: 'type-made-up-1', accountId: 'acct-made-up-9500', code: '42', name: 'Oyster Boat', is_archived: retired, whatsappGroupLink: link });
const boxOf = (over: Partial<Box> = {}): Box => ({ openId: null, draft: '', saving: false, error: null, done: null, onOpen: nothing, onDraftChange: nothing, onSave: nothing, onCancel: nothing, ...over });
const cellHtml = (type: BoxType, box: Box): string => renderToStaticMarkup(React.createElement(TypeWhatsAppCell, { type, box }));
const ADD_CLASSES = 'text-[10px] text-text-muted hover:text-brand-purple-deep';
/** Every element of a React tree, in its order — the box's handlers are read off it and called. */
function reactElements(node: React.ReactNode): React.ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(reactElements);
  if (!React.isValidElement(node)) return [];
  const props = node.props as { children?: React.ReactNode };
  return [node, ...reactElements(props.children)];
}

test('W5 THE BOX (RENDERED, its handlers CALLED): none — “+ WhatsApp group link” in “+ add a type”’s classes; one — “WhatsApp group” and the link in a new tab, rel noopener noreferrer, then “change”; either opens the one box — the link or empty, Save and Cancel; Enter saves, Escape cancels; a refusal in red beside it, what was typed kept; after a save the types read again and the row says so; a retired TYPE shows its link and no box; every word a constant', () => {
  assert.deepEqual(WHATSAPP_BOX_WORDS, { add: '+ WhatsApp group link', held: 'WhatsApp group', shown: 'chat.whatsapp.com/…', out: '↗', change: 'change', box: 'WhatsApp group link', hint: 'https://chat.whatsapp.com/…', save: 'Save', saving: 'Saving…', cancel: 'Cancel', saved: 'WhatsApp link saved', removed: 'WhatsApp link removed', failed: 'Failed to save the WhatsApp link', unread: 'the type came back without its WhatsApp link' });
  assert.ok(code(TABLE).includes(`className="${ADD_CLASSES}" data-add-type>`), '“+ add a type”’s classes, as they stand');
  // NONE.
  assert.equal(cellHtml(boxType(null), boxOf()), `<span class="flex items-center gap-2" data-type-whatsapp="42"><button type="button" class="${ADD_CLASSES}" data-type-whatsapp-add="true">+ WhatsApp group link</button></span>`);
  // ONE.
  const held = `<span class="text-[10px] text-text-muted">WhatsApp group</span><a href="${LINK_A}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] text-brand-purple-deep hover:underline" data-type-whatsapp-link="true">chat.whatsapp.com/… <span aria-hidden="true">↗</span></a>`;
  assert.equal(cellHtml(boxType(LINK_A), boxOf()), `<span class="flex items-center gap-2" data-type-whatsapp="42">${held}<button type="button" class="${ADD_CLASSES}" data-type-whatsapp-change="true">change</button></span>`);
  // OPEN — the link it holds, or empty; Save and Cancel.
  const openHtml = (draft: string, saving: boolean, refusal: string | null): string => `<span class="flex flex-wrap items-center gap-2" data-type-whatsapp-form="42"><form class="flex items-center gap-2"><input type="text" aria-label="WhatsApp group link" placeholder="https://chat.whatsapp.com/…" class="w-64 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"${saving ? ' disabled=""' : ''} autofocus="" data-type-whatsapp-box="true" value="${draft}"/><button type="submit"${saving ? ' disabled=""' : ''} class="px-2 py-1 text-[10px] font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50">${saving ? 'Saving…' : 'Save'}</button><button type="button" class="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row">Cancel</button></form>${refusal === null ? '' : `<span class="text-xs text-red-500" role="alert" data-type-whatsapp-error="true">${refusal}</span>`}</span>`;
  assert.equal(cellHtml(boxType(LINK_A), boxOf({ openId: 'type-made-up-1', draft: LINK_A })), openHtml(LINK_A, false, null));
  assert.equal(cellHtml(boxType(null), boxOf({ openId: 'type-made-up-1', draft: '' })), openHtml('', false, null));
  assert.equal(cellHtml(boxType(null), boxOf({ openId: 'type-made-up-1', draft: LINK_A, saving: true })), openHtml(LINK_A, true, null));
  // A REFUSAL KEPT — in red beside the box, what was typed still in it.
  const typed = 'http://chat.whatsapp.com/MadeUpCode01';
  assert.equal(cellHtml(boxType(null), boxOf({ openId: 'type-made-up-1', draft: typed, error: WHATSAPP_LINK_REFUSED })), openHtml(typed, false, WHATSAPP_LINK_REFUSED.replace(/'/g, '&#x27;')));
  // ONE BOX AT A TIME: open on another TYPE, this one draws its link.
  assert.ok(!cellHtml(boxType(LINK_A), boxOf({ openId: 'type-made-up-2', draft: 'made-up' })).includes('<form'), 'the box is another TYPE’s');
  // SAVED — the row says what was done.
  for (const words of [WHATSAPP_BOX_WORDS.saved, WHATSAPP_BOX_WORDS.removed]) assert.ok(cellHtml(boxType(LINK_A), boxOf({ done: { id: 'type-made-up-1', words } })).endsWith(`<span class="ml-2 text-[11px] text-emerald-700" data-type-whatsapp-done="true">${words}</span></span>`), words);
  assert.ok(!cellHtml(boxType(LINK_A), boxOf({ done: { id: 'type-made-up-2', words: WHATSAPP_BOX_WORDS.saved } })).includes('emerald'), 'another TYPE’s words stay on its row');
  // A RETIRED TYPE — its link, no box, nothing that opens one.
  assert.equal(cellHtml(boxType(LINK_A, true), boxOf({ openId: 'type-made-up-1', draft: LINK_A })), `<span class="flex items-center gap-2" data-type-whatsapp="42">${held}</span>`);
  assert.equal(cellHtml(boxType(null, true), boxOf({ openId: 'type-made-up-1' })), '', 'none held: nothing drawn');
  // THE HANDLERS, CALLED: either opens the box; Enter (the form's submit) saves; Escape cancels; what is typed is handed up.
  const seen: string[] = [];
  const box = boxOf({ openId: 'type-made-up-1', draft: LINK_A, onOpen: (t) => seen.push(`open ${t.id}`), onDraftChange: (d) => seen.push(`draft ${d}`), onSave: (t) => seen.push(`save ${t.id}`), onCancel: () => seen.push('cancel') });
  const opened = reactElements(TypeWhatsAppCell({ type: boxType(LINK_A), box }));
  const form = one(opened.filter((e) => e.type === 'form'), 'form').props as { onSubmit: (e: { preventDefault: () => void }) => void };
  const input = one(opened.filter((e) => e.type === 'input'), 'input').props as { onKeyDown: (e: { key: string; preventDefault: () => void }) => void; onChange: (e: { target: { value: string } }) => void };
  let prevented = 0;
  form.onSubmit({ preventDefault: () => { prevented += 1; } });
  input.onKeyDown({ key: 'Escape', preventDefault: () => { prevented += 1; } });
  input.onKeyDown({ key: 'a', preventDefault: () => { prevented += 1; } });
  input.onChange({ target: { value: LINK_B } });
  for (const closedBox of [boxOf({ onOpen: (t) => seen.push(`open ${t.id}`) })]) {
    for (const link of [null, LINK_A]) {
      const opener = one(reactElements(TypeWhatsAppCell({ type: boxType(link), box: closedBox })).filter((e) => e.type === 'button'), 'what opens the box').props as { onClick: () => void };
      opener.onClick();
    }
  }
  assert.deepEqual([seen, prevented], [['save type-made-up-1', 'cancel', `draft ${LINK_B}`, 'open type-made-up-1', 'open type-made-up-1'], 2], 'Enter saves, Escape cancels, a letter is typed; either opens the box');
  // THE TABLE'S ONE BOX: the PATCH, as typed; then the types read again and the words; a refusal kept, in the route's words.
  const page = flat(code(TABLE));
  assert.match(page, /const res = await fetch\('\/api\/chart-of-accounts\/sub-accounts', \{ method: 'PATCH', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ id: type\.id, whatsappGroupLink: linkDraft \}\), \}\);/);
  assert.match(page, /if \(!res\.ok\) throw new Error\(await failureText\(res, WHATSAPP_BOX_WORDS\.failed\)\);/);
  assert.match(page, /setLinkDone\(\{ id: type\.id, words: link === null \? WHATSAPP_BOX_WORDS\.removed : WHATSAPP_BOX_WORDS\.saved \}\); setLinkOpenId\(null\); setLinkDraft\(''\); await fetchTypes\(\); \} catch \(err\) \{ setLinkError\(messageOf\(err\)\); \} finally \{ setLinkSaving\(false\); \}/, 'saved: the words, the box shut, the types read again; refused: the words, the draft kept');
  assert.match(page, /const openLinkBox = \(type: COAType\) => \{ setLinkOpenId\(type\.id\); setLinkDraft\(type\.whatsappGroupLink \?\? ''\);/, 'opened with the link it holds, or empty');
  assert.match(page, /<TypeWhatsAppCell type=\{t\} box=\{linkBox\} \/>/, 'at the right of each TYPE’s row');
  assert.match(page, /\{t\.name\} \{t\.is_archived && <span className="[^"]*">retired<\/span>\} <\/span> <span className="flex items-center gap-2"> <TypeWhatsAppCell/, 'the name and its retired mark on the left, as before'); // ONELIST-01 (2026-12-22): the cell and the TYPE's Retire / Restore after it, at the right, one span — the cell alone there until then
  for (const word of ['+ WhatsApp group link', 'WhatsApp group', 'WhatsApp link saved', 'WhatsApp link removed', 'Saving…']) assert.ok(!code(TABLE).includes(`'${word}'`) && !code(TABLE).includes(`>${word}<`), `${word}: never typed in the table`);
});

// ── W6 · THE CARD ────────────────────────────────────────────────────────────────────────────────────────────────

/** The WhatsApp mark's file — this step's: simple-icons 16.41.0's icons/whatsapp.svg (npm pack simple-icons@16.41.0, the package's integrity sha512-29nOUWjDlGmcPn2IOPbYRsvDDPnQgtI3WHv2Fm/BD4eVe8rtdf+h07v4rAEco0B/jx9H3vsFjPbKZzrbzs/xbQ==; CC0-1.0), 1216 bytes, in the folder's own form. */
const MARK_SHA256 = '20258e9591a12234ce97ed5d27f5364e88d2bdba98d13998e24550a00115d4ea';
const PACKAGE_SHA256 = '8fb209a53a61618c3483594b3e070481a35575d6aaecbe00a6fe386670c8fb1c';

test('W6 THE CARD (RUN and RENDERED): a card whose TYPE holds a link draws the WhatsApp cell second in its foot’s row — beside the join cell in every state and beside “It already happened”, alone when the row holds no join cell — WhatsApp’s mark, its word, the link, a new tab, rel noopener noreferrer; a card of another TYPE draws none; with none the row is main’s; nothing else of the TYPE reaches the page or the answer; the mark’s file, and its look beside the Instagram bubble’s', async () => {
  assert.equal(LIVE_EVENTS_WHATSAPP, 'WhatsApp');
  const cell = (href: string): Drawn => ['a', { href, class: 'ts-live-events__whatsapp', target: '_blank', rel: 'noopener noreferrer' }, [['span', { class: 'ts-live-events__whatsapp-mark', 'aria-hidden': 'true' }, []], ['span', { class: 'ts-live-events__whatsapp-words' }, ['WhatsApp']]]];
  assert.deepEqual(drawnOf(one(elements(readPage(whatsappHtml(LINK_REEF))), 'cell')), cell(LINK_REEF));
  // THE PAGE: the reef dive (gone by) and the oyster boat (ahead) draw theirs; the kelp swim and the salt supper — the boat's account's other TYPE — none.
  const answer = await readAt(READ_AT);
  const html = markupOf(answer);
  const cards = cardsOfPage(html);
  const rowOf = (card: string): Drawn => drawnOf(one(under(readPage(card), (e) => classOf(e).includes('ts-live-events__buttons')), 'the foot’s row'));
  assert.deepEqual(rowOf(cards[0]), ['div', { class: 'ts-live-events__buttons' }, [['p', { class: 'ts-live-events__gone' }, ['It already happened']], cell(LINK_REEF)]], 'beside “It already happened”');
  const boatRow = rowOf(cards[1]);
  assert.deepEqual([boatRow[2].length, (boatRow[2][0] as Drawn)[0], (boatRow[2][0] as Drawn)[1].disabled, boatRow[2][1]], [2, 'button', '', cell(LINK_BOAT)], 'beside the join button, as first drawn');
  for (const card of [cards[2], cards[3]]) assert.ok(!card.includes('whatsapp') && !card.includes('chat.whatsapp.com'), 'no link: no cell');
  // THE ROW AS IT WAS, but the cell: each linked card less its cell is main's, byte for byte.
  assert.deepEqual([sha256(cards[0].replace(whatsappHtml(LINK_REEF), '')), sha256(cards[1].replace(whatsappHtml(LINK_BOAT), ''))], [MAIN_SHA256.reefCard, MAIN_SHA256.boatCard]);
  // EVERY ACT: the cell second, after the sign-in link or the button — or alone, full width, when the act draws neither.
  for (const act of ACTS) {
    const rows = under(readPage(drawnAct(act, React.createElement(WhatsAppCell, { href: LINK_BOAT, words: LIVE_EVENTS_WHATSAPP }))), (e) => classOf(e).includes('ts-live-events__buttons'));
    const kids = elements(one(rows, `${JSON.stringify(act)}: the row`));
    assert.deepEqual(drawnOf(kids[kids.length - 1]), cell(LINK_BOAT), `${JSON.stringify(act)}: the cell last`);
    assert.equal(kids.length, (act.signIn ? 1 : 0) + (act.button !== null ? 1 : 0) + 1, `${JSON.stringify(act)}: the join cell, if any, then the cell`);
  }
  assert.ok(ACTS.some((act) => !act.signIn && act.button === null) && ACTS.some((act) => act.signIn) && ACTS.some((act) => act.button !== null), 'every kind of row met: alone, beside the sign-in link, beside a button');
  // NOTHING ELSE OF THE TYPE: its link once a card, and no id, code, account or book of it — on the page or in the answer the page is drawn from.
  const json = JSON.stringify(answer);
  for (const [link, times] of [[LINK_REEF, 1], [LINK_BOAT, 1]] as const) {
    assert.equal(html.split(link).length - 1, times, `${link}: once on the page`);
    assert.ok(json.split(link).length - 1 >= 1, `${link}: in the answer, on its row's event`);
  }
  for (const secret of ['type-made-up-', 'P-9960-41', 'P-9500-42', 'P-9500-43', 'acct-P-9960', 'acct-P-9500', '"is_archived"', '"whatsapp_group_link"', OWNER]) {
    assert.ok(!html.includes(secret) && !json.includes(secret), `${secret}: not on the page, not in the answer`);
  }
  const hosts = answer.stops.flatMap((stop) => stop.days.flatMap((day) => day.rows.flatMap((row) => (row.host === null ? [] : [row.host]))));
  assert.ok(hosts.length >= 4, 'the four hosted rows');
  for (const host of hosts) assert.deepEqual(Object.keys(host).sort(), ['applied', 'closed', 'full', 'going', 'id', 'invite', 'mode', 'past', 'rsvpBy', 'spots', 'spotsLeft', 'whatsapp'], 'its twelve — whatsapp the one of the TYPE');
  assert.deepEqual(hosts.map((host) => host.whatsapp).sort(), [LINK_BOAT, LINK_REEF, null, null].sort(), 'each its own TYPE’s — the reef dive’s, the boat’s; the salt supper’s and the kelp swim’s none');
  // THE MARK'S FILE: simple-icons 16.41.0's, in the folder's own form — its root filled white, a closing newline — and the stylesheet's one mask.
  const svg = whole(MARK);
  assert.equal(sha256(svg), MARK_SHA256);
  assert.ok(svg.startsWith('<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="#ffffff"><title>WhatsApp</title><path d="') && svg.endsWith('"/></svg>\n'), 'the folder’s form');
  assert.equal(sha256(svg.replace(' fill="#ffffff"', '').replace(/\n$/, '')), PACKAGE_SHA256, 'the package’s file, byte for byte, once the folder’s two marks are taken off');
  assert.equal(code(GLOBALS).split('/logos/whatsapp.svg').length - 1, 1, 'the stylesheet names it once');
  assert.equal(code(PLACES_BODY).split('whatsapp.svg').length - 1, 0, 'drawn through the mask, never an <img>');
  // ITS LOOK: beside the Instagram bubble's rules, in their form — the words and the mark as the bubble's; WhatsApp's own green.
  const cardLine = code(GLOBALS).split('\n')[247];
  const tail = [...cardLine.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => m[1].trim()).slice(-6);
  assert.deepEqual(tail, ['.ts-live .ts-live-events__instagram', '.ts-live .ts-live-events__instagram-mark', '.ts-live .ts-live-events__instagram-tag', '.ts-live .ts-live-events__whatsapp', '.ts-live .ts-live-events__whatsapp-mark', '.ts-live .ts-live-events__whatsapp-words'], 'beside the bubble’s, on the card’s line (:248)');
  const instagram = ruleOn(248, '.ts-live .ts-live-events__instagram');
  assert.deepEqual(ruleOn(248, '.ts-live .ts-live-events__whatsapp'), instagram.map((decl) => (decl.startsWith('background-image:') ? 'background-color: #25D366' : decl === 'gap: 7px' ? 'gap: 6px' : decl === 'padding: 6px 16px' ? 'padding: 6px 10px' : decl === 'letter-spacing: 0.06em' ? 'letter-spacing: 0' : decl)), 'the bubble’s form, its gap, side padding and letter-spacing narrowed; its colour WhatsApp’s green (Alex’s to change)'); // STOPPAGE-02 (Alex, 2026-12-21): re-pointed in place — the Instagram rule with its background swapped and, since this step, its gap 7px → 6px, padding 6px 16px → 6px 10px and letter-spacing 0.06em → 0, so the word stands whole in a half-width cell
  assert.deepEqual(ruleOn(248, '.ts-live .ts-live-events__whatsapp-mark'), ruleOn(248, '.ts-live .ts-live-events__instagram-mark').map((decl) => decl.replace('/logos/instagram.svg', '/logos/whatsapp.svg')), 'the mark as the bubble’s');
  assert.deepEqual(ruleOn(248, '.ts-live .ts-live-events__whatsapp-words'), ruleOn(248, '.ts-live .ts-live-events__instagram-tag'), 'the words as the bubble’s tag');
  // STOPPAGE-02 (2026-12-22): the buttons' row's rule, ['display: grid', 'grid-auto-flow: column', 'grid-auto-columns: 1fr', 'gap: 8px'] — removed (PINS-01: CARDS-01 wrote the rule and STOPPAGE-01 never changed it; STOPPAGE-02 widens its cells)
});
