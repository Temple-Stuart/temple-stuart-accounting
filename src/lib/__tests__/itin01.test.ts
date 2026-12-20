/**
 * ITIN-01 (2026-12-20) — A LIVE STOP'S DAYS ARE ITS TRIP ITINERARY. The days section of a live stop's page speaks in words of its own,
 * kept in the live words leaf, while a typed post's days keep theirs; a plan on a day carries its why and no other line — the record's
 * notes and its what stay on the row and reach no day's item; and a row marked Skipped is no place on the stop's plan, nor part of one.
 *
 *   I1 THE WORDS    the live page's days: its tab, small heading, title and line, from LIVE_ITINERARY_WORDS, as liveSectionWords
 *                   answers them and the page draws them; the section's key, id and hook as they stood; a typed post's days words as
 *                   they stood (src/lib/tripPostPageWords.ts, unchanged), none of them on the live page's days
 *   I2 THE WHY      liveWordLines and liveWordItemOf hand the why alone; the rows keep their notes and their what, and the page draws
 *                   neither, anywhere; an item with no why is its head alone
 *   I3 SKIPPED      placesOf leaves a skipped row out: a vendor all of whose rows were skipped is no place (and its TYPE no row, when it
 *                   held no other), a skipped row's budget in no plan, its day in no place's dates; a row that went and a row still
 *                   planned are places
 *   I4 THE TYPE     LiveStopVendor and liveStopVendorOf at each use, LiveStopPlaceBeen and placeBeenOf in no code; LiveStopPlace still
 *                   the stop's own place
 *
 * Made-up everything: this file's own stay, rows, vendors, TYPES, words, amounts and days on the live tests' made-up stop
 * (liveStopFixture.ts — Port Lark), read through its stand-in sheet. Every figure below is worked out by hand. By source it reads
 * only this step's own lines.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import { FROM, PLACE, STAY, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { SKIPPED_WORD } from '../operations/stopRecord';
import { TIME_NOTES_LABEL, TIME_WHAT_LABEL } from '../hub/timeBox';
import { JOURNAL_INTRO, SECTION_WORDS } from '../tripPostPageWords';
import { LIVE_ITINERARY_WORDS, LIVE_SECTION_KEYS, LIVE_WHY_LABEL, livePlacePlanWords, livePlacesCountWords, liveSectionWords, liveStopsAround, liveWordItemOf, liveWordLines } from '../liveStopWords';
import { liveDayItemsOf, type LiveStop, type LiveStopPlace, type LiveStopRow, type LiveStopVendor, type LiveStopsAnswer } from '../liveStops';
import { livePlacesOf } from '../livePlaces';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React }); // the pieces' JSX reads React as a global under tsx (blogLive01.test.ts's way)

const WORDS = 'src/lib/liveStopWords.ts';
const READER = 'src/lib/liveStops.ts';
const PLACES = 'src/lib/livePlaces.ts';
const SELF = 'src/lib/__tests__/itin01.test.ts';

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────────────────────────────────────────
//
// The fixture's stay dates (2027-03-04 → 2027-03-13), a loft at Wren Loft, read on 2027-03-09 at 08:00 UTC. The 5th: a breakfast
// skipped, a lunch and a ridge walk that went (each with notes and a what), a dinner that went. The 6th: a breakfast that went with no
// amount. The 7th: that breakfast's vendor again, the dinner's again and a concert — all three skipped. The 10th: the breakfast's vendor
// once more, ahead. The 11th: a lunch somewhere new, ahead.

const READ_ON = '2027-03-09';
const D5 = '2027-03-05';
const D6 = '2027-03-06';
const D7 = '2027-03-07';
const D10 = '2027-03-10';
const D11 = '2027-03-11';

const LOFT_WHY = 'a loft above the boatyard';
const LOFT_NOTES = 'Creaky stairs, a kind host';
const LOFT_WHAT = 'Mapped the boatyard lanes';
const MOSS_WHY = 'the soup the ferry crew swears by';
const MOSS_NOTES = 'Salty, and worth it';
const MOSS_WHAT = 'Sketched the harbor cranes';
const FOX_NOTES = 'Mud to the ankles';
const FOX_WHAT = 'Counted forty gulls';
const DUNE_NOTES = 'Overslept past the bell';
const TIDE_WHY = 'grilled fish on the pier';
const COBBLE_WHY = 'warm rolls at seven';
const LAMP_WHY = 'a brass band on the quay';
/** Every note and every what the made-up rows hold — none of them drawn on any page. */
const NEVER_DRAWN = [LOFT_NOTES, LOFT_WHAT, MOSS_NOTES, MOSS_WHAT, FOX_NOTES, FOX_WHAT, DUNE_NOTES];

/** A made-up row: one line, a TYPE on its account, its day and clock, 60 minutes unless said, its budget in dollars. */
const row = (id: string, kind: string, account: string, day: string, start: string, dollars: number | null, more: Partial<Plan> = {}): Plan => ({ id, kind, account, day, start, minutes: 60, dollars, ...more });
const went = (cents: number | null, words: { notes?: string; what?: string } = {}) => ({ outcome: 'done' as const, cents, ...words });
const skipped = (words: { notes?: string } = {}) => ({ outcome: 'skipped' as const, ...words });

/** The stay — it went, on its plan, with its why, its notes and its what. */
const LOFT: Plan = { ...STAY, id: 'i1-loft', kind: 'Loft Room', vendor: { name: 'Wren Loft', why: LOFT_WHY }, record: went(36000, { notes: LOFT_NOTES, what: LOFT_WHAT }) };
const DUNE = row('i1-dune-05', 'Breakfast', '9500', D5, '08:00', 6, { vendor: { name: 'Dune Bakery' }, record: skipped({ notes: DUNE_NOTES }) });
const MOSS = row('i1-moss-05', 'Lunch', '9500', D5, '12:00', 12, { vendor: { name: 'Moss Bowl', why: MOSS_WHY }, record: went(1100, { notes: MOSS_NOTES, what: MOSS_WHAT }) });
const FOX = row('i1-fox-05', 'Ridge Walk', '9960', D5, '14:00', 5, { minutes: 120, vendor: { name: 'Fox Trail Co' }, record: went(500, { notes: FOX_NOTES, what: FOX_WHAT }) });
const TIDE_WENT = row('i1-tide-05', 'Dinner', '9500', D5, '19:00', 20, { vendor: { name: 'Tide Grill', why: TIDE_WHY }, record: went(2300) });
const COBBLE_WENT = row('i1-cobble-06', 'Breakfast', '9500', D6, '08:00', 8, { vendor: { name: 'Cobble Cafe', why: COBBLE_WHY }, record: went(null) });
const COBBLE_SKIPPED = row('i1-cobble-07', 'Breakfast', '9500', D7, '08:00', 9, { vendor: { name: 'Cobble Cafe', why: COBBLE_WHY }, record: skipped() });
const TIDE_SKIPPED = row('i1-tide-07', 'Dinner', '9500', D7, '19:00', 25, { vendor: { name: 'Tide Grill', why: TIDE_WHY }, record: skipped() });
const LAMP = row('i1-lamp-07', 'Concert', '9960', D7, '20:00', 30, { minutes: 120, vendor: { name: 'Lamp Theatre', why: LAMP_WHY }, record: skipped() });
const COBBLE_AHEAD = row('i1-cobble-10', 'Breakfast', '9500', D10, '08:00', 7, { vendor: { name: 'Cobble Cafe', why: COBBLE_WHY } });
const KELP = row('i1-kelp-11', 'Lunch', '9500', D11, '12:30', 14, { vendor: { name: 'Kelp Shack' } });
const PLANS: readonly Plan[] = [LOFT, DUNE, MOSS, FOX, TIDE_WENT, COBBLE_WENT, COBBLE_SKIPPED, TIDE_SKIPPED, LAMP, COBBLE_AHEAD, KELP];
const LIVE = liveOf(PLANS, READ_ON);

const rowsOf = (stop: LiveStop): LiveStopRow[] => [...stop.days.flatMap((day) => day.rows), ...stop.costs.map((cost) => cost.row)];
const rowAt = (stop: LiveStop, vendor: string, day: string): LiveStopRow => { const found = rowsOf(stop).filter((r) => r.vendor === vendor && r.day === day); assert.equal(found.length, 1, `one row at ${vendor} on ${day}`); return found[0]; };
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null }));

// ── A RENDERED PAGE, READ (blog02.test.ts's reader) ──────────────────────────────────────────────────────────────

interface El { readonly tag: string; readonly attrs: Readonly<Record<string, string>>; readonly kids: (El | string)[] }
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** Markup read whole: every tag closed by its own, every character accounted for. */
function readPage(html: string): El {
  const page: El = { tag: '#page', attrs: {}, kids: [] };
  const open: El[] = [page];
  const token = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s[A-Za-z-]+="[^"]*")*)>|([^<]+)/gy;
  let at = 0;
  for (let m = token.exec(html); m !== null; m = token.exec(html)) {
    at = token.lastIndex;
    const top = open[open.length - 1];
    if (m[1] !== undefined) { assert.equal(top.tag, m[1], `</${m[1]}> closes <${top.tag}>`); open.pop(); continue; }
    if (m[2] !== undefined) {
      const el: El = { tag: m[2], attrs: Object.fromEntries([...m[3].matchAll(/\s([A-Za-z-]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])])), kids: [] };
      top.kids.push(el);
      open.push(el);
      continue;
    }
    top.kids.push(plain(m[4]));
  }
  assert.equal(at, html.length, `the markup was read to its end — it stopped at ${at}`);
  assert.equal(open.length, 1, 'every tag is closed');
  return page;
}
const elements = (el: El): El[] => el.kids.filter((kid): kid is El => typeof kid !== 'string');
const under = (el: El, pass: (e: El) => boolean): El[] => elements(el).flatMap((kid) => [...(pass(kid) ? [kid] : []), ...under(kid, pass)]);
const classesOf = (el: El): string[] => (el.attrs.class === undefined ? [] : el.attrs.class.split(' '));
const wearing = (el: El, cls: string): El[] => under(el, (e) => classesOf(e).includes(cls));
const textOf = (node: El | string): string => (typeof node === 'string' ? node : node.kids.map(textOf).join(''));
const only = (els: El[], what: string): El => { assert.equal(els.length, 1, `one ${what}`); return els[0]; };
const sectionsOf = (page: El): El[] => under(page, (e) => e.tag === 'section' && classesOf(e).includes('ts-post-section'));
const sectionAt = (page: El, id: string): El => only(sectionsOf(page).filter((s) => s.attrs.id === id), `section #${id}`);
/** A day's items as drawn: each its name, and its children — the head by its class, each line by its key, with its label and text. */
const itemsDrawn = (days: El, date: string): [string, string[], string[][]][] => wearing(only(under(days, (e) => e.attrs['data-live-day'] === date), `the entry of ${date}`), 'ts-live-words__item').map((li) => [
  textOf(only(wearing(li, 'ts-live-words__name'), 'name')),
  elements(li).map((e) => (e.attrs['data-live-word-line'] === undefined ? classesOf(e).join(' ') : `line:${e.attrs['data-live-word-line']}`)),
  under(li, (e) => e.attrs['data-live-word-line'] !== undefined).map((line) => elements(line).map(textOf)),
]);

/** Every .ts and .tsx file under a folder, tests aside. */
const codeFiles = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? (name === '__tests__' ? [] : codeFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});

// ── I1 · THE WORDS ───────────────────────────────────────────────────────────────────────────────────────────────

test('I1 THE WORDS: the live page’s days — tab “Trip itinerary”, small heading “The itinerary”, title “Trip itinerary.”, its line — from LIVE_ITINERARY_WORDS, answered by liveSectionWords and drawn on the page; key, id and hook as they stood; a typed post’s days words as they stood, and none of them on the live days', async () => {
  const answer = await LIVE;
  const stop = onlyStop(answer);
  const ITINERARY = { tab: 'Trip itinerary', eyebrow: 'The itinerary', title: 'Trip itinerary.', intro: 'Tap a day. Each plan says why I picked it, nothing else.' };
  assert.deepEqual({ ...LIVE_ITINERARY_WORDS }, ITINERARY, 'the live words leaf holds the itinerary’s words');
  assert.deepEqual(liveSectionWords('journal', stop), ITINERARY, 'and the days section is answered with them');
  // the section's key, id and hook, as they stood
  assert.ok(LIVE_SECTION_KEYS.includes('journal'), 'the key: journal');
  assert.equal(LIVE_SECTION_IDS.journal, 'live-journal', 'the id: live-journal');
  const page = readPage(markupOf(answer));
  const sections = sectionsOf(page);
  const at = sections.findIndex((s) => s.attrs.id === 'live-journal');
  assert.ok(at > -1, 'the page draws the days');
  const days = sections[at];
  assert.deepEqual(
    [days.attrs['data-trip-post-section'], days.attrs['aria-label'], textOf(only(wearing(days, 'ts-post-section__eyebrow'), 'small heading')), textOf(only(under(days, (e) => e.tag === 'h2'), 'title')), textOf(only(wearing(days, 'ts-post-section__intro'), 'line'))],
    ['days', ITINERARY.tab, `${String(at + 1).padStart(2, '0')} / ${ITINERARY.eyebrow}`, ITINERARY.title, ITINERARY.intro],
    'the hook days; the section named by its tab; its small heading numbered by its place on the page; its title and its line',
  );
  const tabs = wearing(page, 'ts-post-tab').map((a): [string | undefined, string] => [a.attrs.href, textOf(a)]);
  assert.deepEqual(tabs.filter(([href]) => href === '#live-journal'), [['#live-journal', ITINERARY.tab]], 'the tab opens the days, in the itinerary’s word');
  // a typed post's days words, as they stood — the words its page reads (tripPostPageWords.ts, which this step leaves as it was)
  const TYPED_DAYS = { tab: 'Daily journal', eyebrow: 'Day by day', title: 'The daily journal.', intro: 'Pick a day to see what happened, where I ate, and how the day actually unfolded.' };
  assert.deepEqual({ ...SECTION_WORDS.journal, intro: JOURNAL_INTRO }, TYPED_DAYS, 'a typed post keeps its days words');
  for (const key of ['tab', 'eyebrow', 'title', 'intro'] as const) assert.notEqual(ITINERARY[key], TYPED_DAYS[key], `the ${key}: the live page’s own, not the typed post’s`);
  for (const typed of Object.values(TYPED_DAYS)) assert.equal(textOf(days).includes(typed), false, `${typed}: not on the live page’s days`);
  assert.equal(tabs.some(([, text]) => text === TYPED_DAYS.tab), false, 'no tab in the typed post’s word');
});

// ── I2 · THE WHY ─────────────────────────────────────────────────────────────────────────────────────────────────

test('I2 THE WHY: a day’s item carries its why alone — liveWordLines and liveWordItemOf hand nothing else; the rows keep their notes and their what, which no page draws; an item with no why is its head alone', async () => {
  const answer = await LIVE;
  const stop = onlyStop(answer);
  // the rows keep the record's words — the itinerary never draws them
  for (const [vendor, day, notes, what] of [['Wren Loft', FROM, LOFT_NOTES, LOFT_WHAT], ['Moss Bowl', D5, MOSS_NOTES, MOSS_WHAT], ['Fox Trail Co', D5, FOX_NOTES, FOX_WHAT], ['Dune Bakery', D5, DUNE_NOTES, null]] as const) {
    const r = rowAt(stop, vendor, day);
    assert.deepEqual([r.notes, r.what], [notes, what], `${vendor}: the row keeps its notes and its what`);
  }
  // liveWordLines: the why, under its label — and nothing else, whatever else the row holds
  const WHY = (text: string) => [{ key: 'why', label: LIVE_WHY_LABEL, text }];
  assert.deepEqual(liveWordLines(rowAt(stop, 'Wren Loft', FROM)), WHY(LOFT_WHY), 'the stay, a cost row: its why alone');
  assert.deepEqual(liveWordLines(rowAt(stop, 'Moss Bowl', D5)), WHY(MOSS_WHY), 'a day row: its why alone');
  assert.deepEqual(liveWordLines(rowAt(stop, 'Fox Trail Co', D5)), [], 'no why: no line, its notes and its what held all the same');
  assert.deepEqual(liveWordLines(rowAt(stop, 'Dune Bakery', D5)), [], 'skipped, no why: no line, its notes held all the same');
  // every item of every day, as the one place that makes an item's lines hands it
  const items = stop.days.flatMap((day) => liveDayItemsOf(stop, day));
  assert.equal(items.length, PLANS.length, 'every made-up row an item on its day');
  for (const item of items) assert.deepEqual(liveWordItemOf(item).lines, item.row.why === null ? [] : WHY(item.row.why), `${item.row.kind} on ${item.row.day}: its why alone`);
  // the page: the why alone on the days, and the notes and the what nowhere
  const html = markupOf(answer);
  const page = readPage(html);
  const days = sectionAt(page, 'live-journal');
  const keys = under(days, (e) => e.attrs['data-live-word-line'] !== undefined).map((e) => e.attrs['data-live-word-line']);
  assert.deepEqual([...new Set(keys)], ['why'], 'a line drawn on the days is a why');
  assert.equal(keys.length, PLANS.filter((plan) => plan.vendor?.why !== undefined).length, 'one why a row that holds one');
  assert.deepEqual([...new Set(wearing(days, 'ts-live-words__label').map(textOf))], [LIVE_WHY_LABEL], 'one label on the days: the why’s');
  for (const label of [TIME_NOTES_LABEL, TIME_WHAT_LABEL]) assert.equal(textOf(days).includes(label), false, `${label}: no such label on the days`);
  for (const words of NEVER_DRAWN) assert.equal(textOf(page).includes(words) || html.includes(words), false, `${words}: on no page`);
  // the 5th as drawn: a skipped breakfast and a walk, each with no why, their heads alone; a lunch and a dinner, each its why alone
  assert.deepEqual(itemsDrawn(days, D5), [
    ['Dune Bakery', ['ts-live-words__head'], []],
    ['Moss Bowl', ['ts-live-words__head', 'line:why'], [[LIVE_WHY_LABEL, MOSS_WHY]]],
    ['Fox Trail Co', ['ts-live-words__head'], []],
    ['Tide Grill', ['ts-live-words__head', 'line:why'], [[LIVE_WHY_LABEL, TIDE_WHY]]],
  ], 'the 5th, in clock order');
  assert.deepEqual(itemsDrawn(days, FROM), [['Wren Loft', ['ts-live-words__head', 'line:why'], [[LIVE_WHY_LABEL, LOFT_WHY]]]], 'the 4th: the stay, its why alone');
  // the source: one kind of line, made in one place
  const words = code(WORDS);
  assert.ok(words.includes("export interface LiveWordLine { key: 'why'; label: string; text: string }"), 'a line’s key: why, and no other');
  assert.ok(words.includes("export const liveWordLines = (row: Pick<LiveStopRow, 'why'>): LiveWordLine[] => typedLine('why', LIVE_WHY_LABEL, row.why);"), 'a row’s lines: its why alone');
  assert.doesNotMatch(words, /\bLIVE_NOTES_LABEL\b|\bLIVE_WHAT_LABEL\b/, 'no notes label and no what label in the live words');
});

// ── I3 · SKIPPED ─────────────────────────────────────────────────────────────────────────────────────────────────

test('I3 SKIPPED: a row marked Skipped is no place — a vendor all of whose rows were skipped is not drawn, its TYPE neither when it held no other — no plan sums its budget, no place’s dates hold its day; a row that went and a row still planned are places', async () => {
  const answer = await LIVE;
  const stop = onlyStop(answer);
  // the rows as marked
  for (const [vendor, day, word] of [
    ['Dune Bakery', D5, SKIPPED_WORD], ['Moss Bowl', D5, WENT_WORD], ['Fox Trail Co', D5, WENT_WORD], ['Tide Grill', D5, WENT_WORD],
    ['Cobble Cafe', D6, WENT_WORD], ['Cobble Cafe', D7, SKIPPED_WORD], ['Tide Grill', D7, SKIPPED_WORD], ['Lamp Theatre', D7, SKIPPED_WORD],
    ['Cobble Cafe', D10, PLANNED_WORD], ['Kelp Shack', D11, PLANNED_WORD], ['Wren Loft', FROM, WENT_WORD],
  ] as const) assert.equal(rowAt(stop, vendor, day).went, word, `${vendor} on ${day}: ${word}`);
  // the places: Dune Bakery and Lamp Theatre none — every row of each skipped — and the Concert no TYPE, holding no other
  assert.deepEqual(stop.places.map((type) => [type.category, type.kind, type.places.map((place) => place.vendor)]), [
    ['Trip Lodging', 'Loft Room', ['Wren Loft']],
    ['Trip Meals', 'Lunch', ['Moss Bowl', 'Kelp Shack']],
    ['Trip Meals', 'Breakfast', ['Cobble Cafe']],
    ['Trip Meals', 'Dinner', ['Tide Grill']],
    ['Trip Outings', 'Ridge Walk', ['Fox Trail Co']],
  ], 'every place on the plan, none of them made of skipped rows');
  // each place: its visits, nights, first and last days, money and plan — worked by hand, no skipped row in any
  const facts = (place: LiveStopVendor) => [place.vendor, place.visits, place.nights, place.first, place.last, place.money, place.planCents];
  assert.deepEqual(stop.places.flatMap((type) => type.places.map(facts)), [
    ['Wren Loft', 1, 9, FROM, FROM, { actualCents: 36000, budgetCents: 36000, differenceCents: 0 }, null],
    ['Moss Bowl', 1, null, D5, D5, { actualCents: 1100, budgetCents: 1200, differenceCents: -100 }, null],
    ['Kelp Shack', 0, null, D11, D11, null, 1400],
    ['Cobble Cafe', 1, null, D6, D10, null, 1500], // its plan: $8.00 went (no amount) + $7.00 ahead — the $9.00 skipped on the 7th in no plan
    ['Tide Grill', 1, null, D5, D5, { actualCents: 2300, budgetCents: 2000, differenceCents: 300 }, null], // its last day the 5th — the 7th, skipped, none of its days
    ['Fox Trail Co', 1, null, D5, D5, { actualCents: 500, budgetCents: 500, differenceCents: 0 }, null],
  ], 'each place from its rows that went or are still planned');
  const planned = stop.places.flatMap((type) => type.places.flatMap((place) => (place.planCents === null ? [] : [place.planCents])));
  assert.equal(planned.reduce((sum, cents) => sum + cents, 0), 2900, 'the plans, every one: $14.00 and $15.00 — no skipped row’s budget ($6.00, $9.00, $25.00, $30.00) in any');
  // a row that went and a row still planned are places: Moss Bowl went, Kelp Shack only planned, Cobble Cafe both
  for (const vendor of ['Moss Bowl', 'Kelp Shack', 'Cobble Cafe']) assert.ok(stop.places.some((type) => type.places.some((place) => place.vendor === vendor)), `${vendor}: a place`);
  // the page: the events section draws no place of skipped rows, and Cobble Cafe's plan without the skipped budget
  const events = livePlacesOf(stop, answer.readAt);
  if (events === null) return assert.fail('the stop draws its events');
  assert.ok(events.total !== null && events.total.startsWith(livePlacesCountWords(6)), `the total counts six places: ${events.total}`);
  assert.deepEqual(events.bubbles.map((bubble) => [bubble.label, bubble.count]), [['Loft Room', 1], ['Lunch', 2], ['Breakfast', 1], ['Dinner', 1], ['Ridge Walk', 1]], 'a bubble a TYPE that holds a place — no Concert');
  const section = sectionAt(readPage(markupOf(answer)), 'live-picks');
  const drawn = wearing(section, 'ts-live-events__row')
    .filter((r) => wearing(r, 'ts-live-events__kind').length === 1)
    .map((r): [string, string[]] => [textOf(only(wearing(r, 'ts-live-events__kind'), 'TYPE')), wearing(r, 'ts-live-events__card').map((card) => textOf(only(wearing(card, 'ts-live-events__name'), 'name')))]);
  assert.deepEqual(drawn, [['Loft Room', ['Wren Loft']], ['Lunch', ['Moss Bowl', 'Kelp Shack']], ['Breakfast', ['Cobble Cafe']], ['Dinner', ['Tide Grill']], ['Ridge Walk', ['Fox Trail Co']]], 'each TYPE’s cards as drawn');
  for (const gone of ['Dune Bakery', 'Lamp Theatre', 'Concert', LAMP_WHY]) assert.equal(textOf(section).includes(gone), false, `${gone}: not in the events`);
  const cobble = only(wearing(section, 'ts-live-events__card').filter((card) => textOf(only(wearing(card, 'ts-live-events__name'), 'name')) === 'Cobble Cafe'), 'Cobble Cafe’s card');
  const money = textOf(only(wearing(cobble, 'ts-live-events__money'), 'Cobble Cafe’s money'));
  assert.ok(money.includes(livePlacePlanWords(1500)), `Cobble Cafe’s plan, $15.00: ${money}`);
  assert.equal(money.includes(livePlacePlanWords(2400)), false, 'never $24.00 — the skipped $9.00 in it');
});

// ── I4 · THE TYPE ────────────────────────────────────────────────────────────────────────────────────────────────

test('I4 THE TYPE: LiveStopVendor and liveStopVendorOf at every use — LiveStopPlaceBeen and placeBeenOf in no code; LiveStopPlace still the stop’s own place', async () => {
  const stop = onlyStop(await LIVE);
  // as the compiler holds them: a TYPE's places are LiveStopVendor; the stop's place is LiveStopPlace, both ways
  const vendors: LiveStopVendor[] = stop.places.flatMap((type) => type.places);
  assert.equal(vendors.length, 6, 'six vendors on the plan');
  const place: LiveStopPlace = stop.place;
  const back: LiveStop['place'] = place;
  assert.deepEqual(back, PLACE, 'LiveStopPlace: still the stop’s own place — its city, its region and its country');
  // the source: the new names at each use
  const reader = code(READER);
  for (const use of [
    'export interface LiveStopVendor {',
    'places: LiveStopVendor[];',
    'function liveStopVendorOf(vendor: string, rows: readonly LiveStopRow[]): LiveStopVendor {',
    'const byFirstDay = (a: LiveStopVendor, b: LiveStopVendor): number =>',
    'const places = vendors.map((one) => liveStopVendorOf(one.vendor, one.rows)).sort(byFirstDay);',
  ]) assert.ok(reader.includes(use), `liveStops.ts: ${use}`);
  const cards = code(PLACES);
  for (const use of [
    "import { liveJoinsOf, livePlaceMoneyOf, type LiveStop, type LiveStopVendor } from './liveStops';",
    "const moneyOf = (place: LiveStopVendor): LivePlaceCard['money'] => {",
    'const cardOf = (place: LiveStopVendor, city: string, today: string): LivePlaceCard => ({',
  ]) assert.ok(cards.includes(use), `livePlaces.ts: ${use}`);
  // the old names: in no code — src (tests aside) and scripts; a dated note may name them
  const files = [...codeFiles('src'), ...codeFiles('scripts')].filter((file) => file !== SELF);
  assert.ok(files.includes(READER) && files.includes(PLACES), 'the scan reads the reader and the cards');
  for (const file of files) assert.doesNotMatch(code(file), /\bLiveStopPlaceBeen\b|\bplaceBeenOf\b/, `${file}: no LiveStopPlaceBeen, no placeBeenOf`);
});
