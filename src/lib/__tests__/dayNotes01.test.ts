/**
 * DAYNOTES-01 (Alex, 2026-12-05) — a live stop's day card shows how it went and what got done.
 *
 * The owner's word changes the live stop's privacy list by exactly two facts: a row hands its record's notes and its what, last, in the
 * sheet's order — twenty-one facts (src/lib/liveStops.ts LIVE_STOP_FACTS). Every other fact, the three things said, and every other name
 * held back (id, key, address, match, account, segments, book, location — for privacy) stay as they were; the build law says so, exactly.
 * DAYS-03 (2026-12-07): the two are DRAWN nowhere now — the day row cards are gone; the rows still hand them, and the days' and the summaries' prompts read them (src/lib/stopDays.ts, src/lib/stopSummary.ts). Until then: the two were DRAWN on a day row's card alone (src/components/trip/LiveStopView.tsx) — SUMMARY-02 (2026-12-06): FOCUS-01's two cards, which gathered them from day rows, are gone; a stop's cards are its published summaries (summary02.test.ts) — each under its label (src/lib/liveStopWords.ts), as a
 * text child — never as HTML — and only when the row holds it. A cost row (the flight, the stay, a booking) hands them and nothing draws
 * them. The kept answer's key changes with its shape (src/lib/liveStopsLoad.ts). Two rules in the live stop's own block (globals.css).
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the view rendered with renderToStaticMarkup; sources read with comments stripped (TEST-TRUTH-01). No database, no request, no clock.
 * Made-up everything: places, vendors, lines ("fixed the ferry timetable"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { LIVE_STOP_FACTS, LIVE_STOP_SAID, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_WHY_LABEL, liveMetadataWords, liveStopsAround } from '../liveStopWords'; // ITIN-01 (2026-12-20): the WHY's label alone — a day's item carries its WHY alone; LIVE_NOTES_LABEL and LIVE_WHAT_LABEL beside it until then // MYWORDS-01 (2026-12-08): the three labels a day's items draw their lines under — DAYS-03 (2026-12-07): LIVE_NOTES_LABEL and LIVE_WHAT_LABEL left with the row cards
import { liveStopCardsOf } from '../liveStopCards';
import { SKIPPED_WORD } from '../operations/stopRecord';
import LiveStopView from '@/components/trip/LiveStopView';
import { FLIGHT, STAY, TYPED, readAtOf, sheetOf, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const GLOBALS = 'src/app/globals.css';
const LOAD = 'src/lib/liveStopsLoad.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const TYPED_PAGE = 'src/components/trip/TripPostView.tsx';
const CARDS = 'src/lib/liveStopCards.ts';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

// ── THE TRIP: Port Lark, read at 08:00 UTC on 2027-03-06 — two days of rows, and the flight and the stay recorded ─────────────────────

const TODAY = '2027-03-06';
const DAY1 = '2027-03-04';
const DAY2 = '2027-03-05';
const WHAT_LINE = 'fixed the ferry timetable';
const KETTLE_NOTES = 'quiet  corner table, good eggs'; // two spaces: the reader keeps what the sheet holds — nothing trimmed
const LONG_WHAT = `${WHAT_LINE}, `.repeat(70).trim(); // nearly 2,000 characters — nothing cut
const COST_SAID = ['zzflight-notes the wing seat rattled', 'zzflight-what drafted the week', 'zzstay-notes thin walls', 'zzstay-what fixed the router'];
const PLANS: readonly Plan[] = [
  { ...FLIGHT, record: { outcome: 'done', cents: 43150, notes: COST_SAID[0], what: COST_SAID[1] } },
  { ...STAY, record: { outcome: 'done', cents: 36000, notes: COST_SAID[2], what: COST_SAID[3] } },
  // Both lines.
  { id: 'kettle', kind: 'Breakfast', account: '9500', day: DAY1, start: '08:00', minutes: 60, dollars: 12, vendor: { name: 'Tin Kettle Cafe', why: 'closest to the ferry' }, record: { outcome: 'done', cents: 1150, notes: KETTLE_NOTES, what: WHAT_LINE } },
  // Only the notes.
  { id: 'gull', kind: 'Lunch', account: '9500', day: DAY1, start: '12:00', minutes: 60, dollars: 9, vendor: { name: 'Blue Gull Noodles' }, record: { outcome: 'done', cents: 900, notes: 'slow but kind service' } },
  // Only the what — a long one.
  { id: 'pier', kind: 'Walk', account: '9960', day: DAY1, start: '16:00', minutes: 60, dollars: 4, vendor: { name: 'Pier Lookout' }, record: { outcome: 'done', what: LONG_WHAT } },
  // A record with neither.
  { id: 'lantern', kind: 'Dinner', account: '9500', day: DAY1, start: '19:00', minutes: 90, dollars: 15, vendor: { name: 'Lantern Deck' }, record: { outcome: 'done', cents: 1500 } },
  // No record.
  { id: 'reef', kind: 'Swim', account: '9960', day: DAY2, start: '09:00', minutes: 60, dollars: 6, vendor: { name: 'Reef Steps' } },
  // A skipped record: its reason is its note, and its notes are handed too.
  { id: 'market', kind: 'Market', account: '9960', day: DAY2, start: '11:00', minutes: 60, dollars: 8, vendor: { name: 'Salt Market' }, record: { outcome: 'skipped', note: 'closed for the tide', notes: 'try again on Friday' } },
  // Text that looks like markup.
  { id: 'tea', kind: 'Tea', account: '9500', day: DAY2, start: '15:00', minutes: 30, dollars: 3, vendor: { name: 'Harbor Tea' }, record: { outcome: 'done', cents: 300, notes: '<b>bold</b> mint', what: 'sorted R&amp;D' } },
];
const answerOf = async (plans: readonly Plan[]): Promise<LiveStopsAnswer> => liveStopsOf(await sheetOf(plans, TODAY), TYPED, { today: TODAY, readAt: readAtOf(TODAY) });
const ANSWER = answerOf(PLANS);
const onlyStop = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one live stop'); return answer.stops[0]; };
const dayRows = (stop: LiveStop): LiveStopRow[] => stop.days.flatMap((day) => day.rows);
const costRows = (stop: LiveStop): LiveStopRow[] => stop.costs.map((cost) => cost.row);
const dayRowOf = (stop: LiveStop, vendor: string): LiveStopRow => {
  const found = dayRows(stop).filter((row) => row.vendor === vendor);
  assert.equal(found.length, 1, `one day row of ${vendor}`);
  return found[0];
};
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
// DAYS-03 (2026-12-07): cardOf, partsOf and saidLine — a day row's card, its parts and a said line, as the view drew them — stood here until then; the cards are gone.
/** What a row's two said lines would be drawn as, were they drawn: the text, escaped as React escapes a text child. */
const escaped = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** MYWORDS-01 (2026-12-08): the item of a day that wears a name, whole, from its <li> to its close — and its lines, each its key, its label and its text as drawn. DAYCAL-01 (2026-12-19): an item is a bar on its day's hours — its <li> wears the bar's class, its shape's and its ink's after the words' own — so it is found by the words' class and the space before the bar's, and held found; `markup.lastIndexOf('<li class="ts-live-words__item"', at)`, the class alone, and never checked, until then. */
const itemNamed = (markup: string, name: string): string => { const at = markup.indexOf(`<span class="ts-live-words__name">${name}</span>`); assert.ok(at > -1, `an item named ${name}`); const from = markup.lastIndexOf('<li class="ts-live-words__item ts-live-bars__bar', at); assert.ok(from > -1, `${name}: its item is a bar`); return markup.slice(from, markup.indexOf('</li>', at) + '</li>'.length); };
const linesIn = (item: string): string[][] => [...item.matchAll(/<div data-live-word-line="(why|notes|what)"><p class="ts-live-words__label">([^<]*)<\/p><p class="ts-live-words__text">([^<]*)<\/p><\/div>/g)].map((m) => [m[1], m[2], m[3]]);

// ── D1 · THE FACTS ───────────────────────────────────────────────────────────

test('D1 the twenty-one facts, in order — the record’s notes and its what last, in the sheet’s order; the four said beside them (HOST-04, 2026-12-18: `host`, a row’s hosted event while it is still ahead; the three until then); every row handed — a day row’s and a cost row’s — carries exactly those keys', async () => {
  assert.deepEqual([...LIVE_STOP_FACTS], ['day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars', 'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what']);
  assert.equal(LIVE_STOP_FACTS.length, 21);
  assert.deepEqual([...LIVE_STOP_SAID], ['booking', 'stay', 'inDay', 'host']); // HOST-04 (2026-12-18): and 'host', the fourth — ['booking', 'stay', 'inDay'] until then
  for (const held of ['id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location']) assert.ok(!(LIVE_STOP_FACTS as readonly string[]).includes(held), `${held} stays held back`);
  const stop = onlyStop(await ANSWER);
  const handed = [...dayRows(stop), ...costRows(stop)];
  assert.ok(handed.length >= 9);
  for (const row of handed) assert.deepEqual(Object.keys(row), [...LIVE_STOP_FACTS, ...LIVE_STOP_SAID]);
});

// ── D2 · WHAT A ROW HANDS ────────────────────────────────────────────────────

test('D2 a recorded day row hands its notes and its what exactly as the sheet holds them — nothing trimmed, nothing cut; a row with no record hands null for both; a skipped record hands its notes too', async () => {
  const sheet = await sheetOf(PLANS, TODAY);
  const stop = onlyStop(liveStopsOf(sheet, TYPED, { today: TODAY, readAt: readAtOf(TODAY) }));
  const kettle = dayRowOf(stop, 'Tin Kettle Cafe');
  const source = sheet.find((row) => row.id !== null && row.vendor === 'Tin Kettle Cafe');
  if (source === undefined) return assert.fail('the sheet’s recorded row');
  assert.deepEqual([kettle.notes, kettle.what], [source.notes, source.what], 'as the sheet holds them');
  assert.deepEqual([kettle.notes, kettle.what], [KETTLE_NOTES, WHAT_LINE]);
  assert.deepEqual([dayRowOf(stop, 'Blue Gull Noodles').notes, dayRowOf(stop, 'Blue Gull Noodles').what], ['slow but kind service', null]);
  const pier = dayRowOf(stop, 'Pier Lookout');
  assert.deepEqual([pier.notes, pier.what, pier.what?.length], [null, LONG_WHAT, LONG_WHAT.length], 'the whole what — nothing cut');
  assert.deepEqual([dayRowOf(stop, 'Lantern Deck').notes, dayRowOf(stop, 'Lantern Deck').what], [null, null], 'a record that holds neither');
  const reef = dayRowOf(stop, 'Reef Steps');
  assert.deepEqual([reef.went === SKIPPED_WORD, reef.notes, reef.what], [false, null, null], 'a row with no record: null for both');
  const market = dayRowOf(stop, 'Salt Market');
  assert.deepEqual([market.went, market.items, market.notes, market.what], [SKIPPED_WORD, 'closed for the tide', 'try again on Friday', null], 'a skipped record’s notes are handed');
  assert.deepEqual([dayRowOf(stop, 'Harbor Tea').notes, dayRowOf(stop, 'Harbor Tea').what], ['<b>bold</b> mint', 'sorted R&amp;D'], 'handed as text, as typed');
  assert.match(code(READER), /dailyCostCents: dailyCostCentsOf\(row\),\n\s*notes: row\.notes,\n\s*what: row\.what,\n\s*booking: row\.covers !== null,/, 'handOver: the sheet row’s own two, after the daily cost');
});

// ── D3 · THE CARD ────────────────────────────────────────────────────────────

test('D3 ITIN-01 (2026-12-20): the notes and the what are drawn nowhere on the itinerary — a day’s item carries its WHY alone, and a row with no WHY its head alone; a row not recorded draws its item, planned; the rows hand them still. MYWORDS-01 (2026-12-08) until then: the notes and the what are drawn on their day, as typed, each under its label — after the WHY, the notes, then the what; only the notes; only the what; neither — no line and no label; a row not recorded draws its item, planned, and no line of a record (SHOWALL-01, Alex 2026-12-09; nothing until then); the rows hand them still. DAYS-03 (2026-12-07) until then: drawn nowhere on the page — no said line, no label, no hook, on any day. Until DAYS-03 the card drew the notes, then the what — after the WHY and before the foot, each under its label and with its hook; only the notes; only the what; neither — no element and no label; a row not recorded drew neither', async () => {
  const markup = markupOf(await ANSWER);
  const stop = onlyStop(await ANSWER);
  assert.deepEqual([dayRowOf(stop, 'Tin Kettle Cafe').notes, dayRowOf(stop, 'Tin Kettle Cafe').what], [KETTLE_NOTES, WHAT_LINE], 'the row hands them');
  // MYWORDS-01 (2026-12-08): each row's lines on its day — for (const said of [KETTLE_NOTES, WHAT_LINE, 'slow but kind service', LONG_WHAT, 'try again on Friday']) assert.equal(markup.includes(escaped(said)), false, `… on no line of the page`) until then
  for (const said of [KETTLE_NOTES, WHAT_LINE, 'slow but kind service', LONG_WHAT, 'try again on Friday']) assert.equal(markup.includes(escaped(said)), false, `${said}: on no line of the page`); // ITIN-01 (2026-12-20): drawn nowhere again — on their day, under their labels, from MYWORDS-01 (2026-12-08) until then
  assert.deepEqual(linesIn(itemNamed(markup, 'Tin Kettle Cafe')), [['why', LIVE_WHY_LABEL, 'closest to the ferry']], 'its WHY alone'); // ITIN-01 (2026-12-20): its WHY alone — [['why', LIVE_WHY_LABEL, 'closest to the ferry'], ['notes', LIVE_NOTES_LABEL, escaped(KETTLE_NOTES)], ['what', LIVE_WHAT_LABEL, WHAT_LINE]], 'both lines, after the WHY, each under its label — its two spaces kept', until then
  assert.deepEqual(linesIn(itemNamed(markup, 'Blue Gull Noodles')), [], 'its notes and no WHY: no line'); // ITIN-01 (2026-12-20): [['notes', LIVE_NOTES_LABEL, 'slow but kind service']], 'only the notes', until then
  assert.deepEqual(linesIn(itemNamed(markup, 'Pier Lookout')), [], 'its what and no WHY: no line'); // ITIN-01 (2026-12-20): [['what', LIVE_WHAT_LABEL, LONG_WHAT]], 'only the what — whole, nothing cut', until then
  assert.deepEqual(linesIn(itemNamed(markup, 'Lantern Deck')), [], 'neither: no line and no label');
  assert.deepEqual(linesIn(itemNamed(markup, 'Salt Market')), [], 'a skipped row’s notes: no line'); // ITIN-01 (2026-12-20): [['notes', LIVE_NOTES_LABEL, 'try again on Friday']], 'a skipped row’s notes', until then
  assert.equal(markup.includes('<span class="ts-live-words__name">Reef Steps</span>'), true, 'a row not recorded: an item, planned — its vendor its name, as any row’s'); // SHOWALL-01 (2026-12-09): false, 'a row not recorded: no item — its vendor stands among the places picked alone', until then
  assert.deepEqual([count(markup, 'data-live-said'), count(markup, 'ts-live-stop__said'), count(markup, '>How it went<'), count(markup, '>What I got done<'), count(markup, '<article')], [0, 0, 0, 0, 0], 'no said line of the cards’ and no card; no notes and no what, nor their labels — the stay’s neither'); // ITIN-01 (2026-12-20): `>${LIVE_NOTES_LABEL}<` and `>${LIVE_WHAT_LABEL}<`, [0, 0, 5, 4, 0], 'no said line of the cards’ and no card; five notes and four whats, each under its label — the stay’s too', until then // MYWORDS-01 (2026-12-08): [0, 0, 0, 0, 0] for 'How it went' and 'What I got done' until then — DAYS-03 (2026-12-07): four notes lines and three what lines, each under its label, until then
  assert.doesNotMatch(code(WORDS), /\bLIVE_NOTES_LABEL\b|\bLIVE_WHAT_LABEL\b/, 'their two labels are gone'); // ITIN-01 (2026-12-20): gone again — assert.match(code(WORDS), /export const LIVE_NOTES_LABEL = TIME_NOTES_LABEL;\nexport const LIVE_WHAT_LABEL = TIME_WHAT_LABEL;/, 'their two labels, the calendar box’s own', until then // MYWORDS-01 (2026-12-08): doesNotMatch(code(WORDS), /\bLIVE_NOTES_LABEL\b|\bLIVE_WHAT_LABEL\b/), 'their two labels are gone', until then // DAYS-03 (2026-12-07): ['How it went', 'What I got done'] until then
});

test('D4 text that looks like markup is drawn as text — escaped, never parsed (MYWORDS-01, 2026-12-08; drawn nowhere from DAYS-03, 2026-12-07, its card gone; drawn as text on its card before it) (ITIN-01, 2026-12-20: a row’s notes and its what drawn nowhere again — a day’s item carries its WHY alone); the view and the days set no HTML', async () => {
  const markup = markupOf(await ANSWER);
  assert.deepEqual(['&lt;b&gt;bold&lt;/b&gt; mint', 'sorted R&amp;amp;D', '<b>bold</b>'].map((said) => count(markup, said)), [0, 0, 0], 'neither line, and no element made of either'); // ITIN-01 (2026-12-20): Harbor Tea's notes and what drawn nowhere — [1, 1, 0], 'each line once, escaped, and no element made of it', until then // MYWORDS-01 (2026-12-08): drawn on Harbor Tea's day — none of the three, [], until then // DAYS-03 (2026-12-07): both drawn, escaped, on Harbor Tea's card until then
  assert.doesNotMatch(code('src/components/trip/LiveStopJournal.tsx'), /dangerouslySetInnerHTML|innerHTML/, 'the days set no HTML'); // MYWORDS-01 (2026-12-08)
  const view = code(VIEW);
  assert.doesNotMatch(view, /dangerouslySetInnerHTML|innerHTML/, 'the view sets no HTML');
  assert.doesNotMatch(view, /row\.notes|row\.what|row\.why|data-live-said/, 'and draws no row’s notes, what or WHY'); // DAYS-03 (2026-12-07): the two said lines, right after the WHY, until then
});

// ── D5 · A COST ROW ──────────────────────────────────────────────────────────

test('D5 a cost row — the flight in, the stay — whose record holds notes and a what: handed over; drawn nowhere, the stay’s WHY alone on its day (ITIN-01, 2026-12-20; the stay’s drawn on its day, the flight’s — it lands on no day of the stop — nowhere, MYWORDS-01, 2026-12-08, until then; neither string anywhere in the rendered page before it); in neither the metadata nor the home cards', async () => {
  const answer = await ANSWER;
  const stop = onlyStop(answer);
  const costs = costRows(stop);
  assert.deepEqual(costs.filter((row) => row.notes !== null || row.what !== null).map((row) => [row.kind, row.notes, row.what]), [['Flight', COST_SAID[0], COST_SAID[1]], ['Harbor Hostel', COST_SAID[2], COST_SAID[3]]].sort((a, b) => (a[0] ?? '').localeCompare(b[0] ?? '')), 'handed over');
  for (const said of COST_SAID) assert.ok(!dayRows(stop).some((row) => row.notes === said || row.what === said), `${said}: no day row`);
  const markup = markupOf(answer);
  assert.deepEqual(COST_SAID.map((said) => count(markup, said)), [0, 0, 0, 0], 'the four, nowhere in the page'); // ITIN-01 (2026-12-20): [0, 0, 1, 1], 'the stay’s two, once each, on its day; the flight in lands on no day of the stop, and its two are nowhere', until then // MYWORDS-01 (2026-12-08): for (const said of COST_SAID) — `${said.split(' ')[0]}: nowhere in the page` — until then
  assert.deepEqual(linesIn(itemNamed(markup, 'Harbor Hostel')), [['why', LIVE_WHY_LABEL, 'a bunk by the harbor wall']], 'the stay: its WHY alone, under its label'); // ITIN-01 (2026-12-20): and ['notes', LIVE_NOTES_LABEL, COST_SAID[2]], ['what', LIVE_WHAT_LABEL, COST_SAID[3]] after it, 'the stay: its WHY, its notes and its what, under their labels', until then
  const metadata = JSON.stringify(liveMetadataWords(stop));
  const cards = JSON.stringify(liveStopCardsOf(answer.stops, {}));
  for (const said of [...COST_SAID, KETTLE_NOTES, WHAT_LINE, 'slow but kind service']) {
    assert.equal(metadata.includes(said), false, `${said}: not in the metadata`);
    assert.equal(cards.includes(said), false, `${said}: not on the home cards`);
  }
});

// ── D6 · THE TWO RULES ───────────────────────────────────────────────────────

test('D6 the two rules are gone with the cards (DAYS-03, 2026-12-07) — and the WHY’s and the foot’s around them; the block’s header still names them, dated, and DAYS-03’s sentence says they left; until then the two stood, byte for byte, between the WHY’s and the foot’s', () => {
  const css = code(GLOBALS);
  assert.deepEqual([count(css, '.ts-live-stop__said '), count(css, '.ts-live-stop__said-label '), count(css, '.ts-live-stop__why '), count(css, '.ts-live-stop__foot ')], [0, 0, 0, 0], 'no rule names them'); // DAYS-03 (2026-12-07): one each until then
  const lines = whole(GLOBALS).split('\n');
  const total = lines.indexOf('.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }'); // ACCTYPE-01 (2026-12-08): the block opens on BLOG-LIVE-01b's spent line — its other rule, the total's margin, which stood first, went: nothing wears it
  assert.ok(total > 0 && lines.indexOf('.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }') === -1 && lines.slice(total + 1, total + 14).every((line) => line.startsWith('.ts-live .ts-live-summary')) && lines[total + 14].startsWith('.ts-live .ts-live-events { '), 'BLOG-LIVE-01b’s spent line, the panel’s thirteen, then the events’'); // BLOG-01 (2026-12-20): then the events' bubbles and rows, on the line of the pick's rule, which went — '.ts-live-pick { ', 'then the pick’s', until then // ACCTYPE-01 (2026-12-08): BLOG-LIVE-01b's two — the total's margin, then the spent line — until then // DAYS-03 (2026-12-07): the WHY's, the two said lines', BLOG-LIVE-01b's two, the panel's thirteen and the foot's, in that order, until then
  assert.match(comments(GLOBALS), /DAYNOTES-01 \(Alex, 2026-12-05\): and a day row's two said lines — how it went, what got done — each under its label/);
  assert.match(comments(GLOBALS), /DAYS-03 \(2026-12-07\): the row cards left the days, and with them the rules only they wore — [^*]*said\s+lines and their label/, 'DAYS-03’s sentence names them');
});

// ── D7 · THE KEPT ANSWER'S KEY ───────────────────────────────────────────────

test('D7 the kept answer’s key is live-stops-17 (REELS-01, 2026-12-22; live-stops-16 until then, STOPPAGE-01, 2026-12-21; live-stops-15 before that, BLOG-04, 2026-12-21; live-stops-14 before that, ITIN-01, 2026-12-20; live-stops-13 before that, BLOG-02, 2026-12-20; live-stops-12 before that, BLOG-01, 2026-12-20; live-stops-11 before that, HOST-05a, 2026-12-19; live-stops-10 before that, HOST-04, 2026-12-18; live-stops-9 before that, PASTLIVE-01, 2026-12-08; live-stops-8 before that, MYTIME-01, 2026-12-08; live-stops-7 before that, ACCTYPE-01, 2026-12-08; live-stops-6 until then, DAYS-03, 2026-12-07; live-stops-5 until then, live-stops-4 before SUMMARY-02, live-stops-3 before HOME-LIVE-02) — the answer’s shape changed — its comment says why, and every other line of the loader stands as DAYS-03 left it (REELS-01, 2026-12-22: no longer held — lines this step never changed, PINS-01)', () => { // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid
  const lines = whole(LOAD).split('\n');
  assert.equal(lines.length, 41); // SUMMARY-02 (2026-12-06): 41 — the published summaries read beside the sheet's; 31 until then
  assert.equal(lines[25], "const LIVE_STOPS_KEY = 'live-stops-17';"); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then // MYTIME-01 (2026-12-08): 'live-stops-8' — a stop's types carry their share of its hours, its fixed bookings their daily amount; 'live-stops-7' until then // ACCTYPE-01 (2026-12-08): 'live-stops-7' — a stop carries its hours, its places picked and its ledger by account and TYPE; 'live-stops-6' until then // DAYS-03 (2026-12-07): 'live-stops-6' — the answer carries the published days; 'live-stops-5' until then // SUMMARY-02 (2026-12-06): at [25], 'live-stops-5'; at [22], 'live-stops-4', until then // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid; 'live-stops-3' until then
  assert.ok(lines[24].startsWith('/** The one key the read is kept under — change it whenever the answer\'s shape changes.') && lines[24].endsWith('*/') && lines[24].includes('DAYNOTES-01 (2026-12-05)')); // SUMMARY-02 (2026-12-06): lines[24]; lines[21] until then
  // REELS-01 (2026-12-22): every other line of the loader, held by its length and its sha256 as DAYS-03 left them ([2650, '67e208a6…']) — lines DAYNOTES-01 never changed (REELS-01 changed :10, :20, :28, :29, :33 and :34 in place): removed, not re-pointed (PINS-01)
  assert.ok(!code(LOAD).includes("'live-stops-2'") && !code(LOAD).includes("'live-stops'"), 'the old keys are gone');
});

// ── D8 · WHAT DOES NOT READ THEM ─────────────────────────────────────────────

test('D8 the typed page (TripPostView) and the home cards (liveStopCards.ts) never read notes or what; the two labels are typed nowhere under src from EVENTBOX-01 (2026-12-23) — once each until then, as the calendar box’s (CAL-EDIT, 2026-12-07 — nowhere from DAYS-03, 2026-12-07, and each once in the words before it), and the words read them under their own names (MYWORDS-01, 2026-12-08) (ITIN-01, 2026-12-20: the words read neither — a day’s item carries its WHY alone)', () => { // EVENTBOX-01 (2026-12-23): '… the two labels are typed once each, as the calendar box’s (CAL-EDIT, …' until then
  const typed = code(TYPED_PAGE);
  assert.doesNotMatch(typed, /liveStops|liveStopWords|LiveStopRow/, 'the typed page reads nothing of a live stop');
  assert.doesNotMatch(typed, /\bnotes\b/);
  assert.deepEqual([...typed.matchAll(/(\w+)\.what\b/g)].map((m) => m[1]).sort(), ['cost', 'cost', 'line', 'line'], 'its one `what` is its own cost lines’');
  assert.doesNotMatch(code(CARDS), /\bnotes\b|\bwhat\b/, 'the home cards read neither');
  const words = code(WORDS);
  assert.ok(!words.includes('LIVE_NOTES_LABEL') && !words.includes('LIVE_WHAT_LABEL') && !words.includes('TIME_NOTES_LABEL') && !words.includes('TIME_WHAT_LABEL') && !words.includes('hub/timeBox'), 'the words read neither of the box’s two, and type neither'); // ITIN-01 (2026-12-20): words.includes('export const LIVE_NOTES_LABEL = TIME_NOTES_LABEL;') && words.includes('export const LIVE_WHAT_LABEL = TIME_WHAT_LABEL;') && words.includes("import { TIME_NOTES_LABEL, TIME_WHAT_LABEL } from './hub/timeBox';"), 'the words read the box’s two, never typing them', until then // MYWORDS-01 (2026-12-08): !words.includes('LIVE_NOTES_LABEL') && !words.includes('LIVE_WHAT_LABEL') until then // DAYS-03 (2026-12-07): the two labels left with the row cards — export const LIVE_NOTES_LABEL = 'How it went' and LIVE_WHAT_LABEL = 'What I got done' until then
  const typedOnce = (text: string): number => {
    let n = 0;
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) { if (name !== '__tests__') walk(path); continue; }
        if (/\.(ts|tsx)$/.test(name)) n += count(code(path), text);
      }
    };
    walk('src');
    return n;
  };
  assert.deepEqual([typedOnce('How it went'), typedOnce('What I got done'), count(code('src/lib/hub/timeBox.ts'), 'How it went'), count(code('src/lib/hub/timeBox.ts'), 'What I got done')], [0, 0, 0, 0], 'neither typed anywhere under src — the calendar box types no label of its own'); // EVENTBOX-01 (2026-12-23): [1, 1, 1, 1], 'each typed once under src — the calendar box’s labels, timeBox.ts’s', until then // CAL-EDIT (2026-12-07): TIME_NOTES_LABEL and TIME_WHAT_LABEL, src/lib/hub/timeBox.ts — [0, 0], neither typed anywhere under src, until then // DAYS-03 (2026-12-07): [1, 1], 'each label typed once, in the words', until then
  assert.doesNotMatch(code(VIEW), /How it went|What I got done/, 'the view types neither');
});

// ── D9 · THE LAW ─────────────────────────────────────────────────────────────

test('D9 the build law, re-said in place: exactly the twenty-one, in order; the eight still held back — notes no longer among them; its words say twenty-one; no new clause', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its lines');
  const line = lawLines[732];
  const head = "{ const before = violations.length; const LS = 'src/lib/liveStops.ts';";
  const tail = '✖ The live stop law FAILED — ${violations.length - before} violation(s).`); }';
  const clause = line.slice(line.indexOf(head), line.indexOf(tail) + tail.length);
  assert.ok(clause.length > 1000, 'the clause, on its line');
  assert.ok(clause.includes(`const TWENTY_ONE = [${LIVE_STOP_FACTS.map((f) => `'${f}'`).join(', ')}];`), 'the twenty-one, in the reader’s order');
  assert.ok(clause.includes("for (const held of ['id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location'])"), 'the eight held back');
  assert.ok(clause.includes('exactly the twenty-one, in order: ${TWENTY_ONE.join'), 'its message says twenty-one');
  assert.ok(clause.includes('a row hands over ${TWENTY_ONE.length} facts and none of id, key, address, match, account, segments, book or location;'));
  assert.doesNotMatch(clause, /NINETEEN|nineteen|'notes', 'id'/, 'no nineteen left, and notes no longer held');
  assert.match(whole(LAW).split('\n')[732], /twenty-one facts a row \(DAYNOTES-01, Alex, 2026-12-05: nineteen until the record's notes and its what joined, drawn on a day row's card and, since FOCUS-01 \(2026-12-06\), gathered from day rows into the stop's two cards, never for a cost row until MYWORDS-01; since MYWORDS-01 \(Alex, 2026-12-08\), every row that holds a record draws them on its day; the other names stay held back, for privacy\)/); // MYWORDS-01 (2026-12-08): every row that holds a record draws them on its day — '… two cards, never for a cost row; the other names …' until then // FOCUS-01 (2026-12-06): the law's words say where the two are drawn now; "drawn on a day row's card alone" until then
});
