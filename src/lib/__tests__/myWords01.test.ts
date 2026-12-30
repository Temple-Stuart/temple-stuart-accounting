/**
 * MYWORDS-01 (2026-12-08) — A LIVE STOP'S DAY SHOWS THE OWNER'S OWN WORDS, AS TYPED: each row of a day that holds a record — a day row or
 * a cost row, went or skipped — in clock order, its TYPE, its name, its clock and its state, then its WHY, how it went and what got done,
 * each under its label, as the row holds them. No published paragraph, no week title, no chip, no day card under the calendar.
 *
 *   THE WORDS     src/lib/liveStopWords.ts — LIVE_WHY_LABEL typed once; LIVE_NOTES_LABEL and LIVE_WHAT_LABEL the calendar box's own
 *                 (src/lib/hub/timeBox.ts); liveWordLines and liveWordItemOf where liveRowWent and liveChipWords stood.
 *   THE VIEW      src/components/trip/LiveStopView.tsx — each day's items, the ones whose row holds a record; no `journal`; the days
 *                 open on the newest day that holds one (src/lib/liveStops.ts liveJournalOpenDay), else on liveOpenDay's day.
 *   THE DAYS      src/components/trip/LiveStopJournal.tsx — the items' list under the week line, every word a text child.
 *   THE LOOK      src/app/globals.css — eight rules after .ts-live-count, said in the block's header.
 *   THE PAGE      src/app/my-trip/[id]/page.tsx — no published days handed; the loader still reads them.
 *   THE CALENDAR  src/app/calendar/page.tsx — the day card gone; the grid alone, <HubCalendar fillRoom />.
 *   DORMANT       the stop-days route, stopDays.ts, stopDaysRead.ts, the loader, CalendarDayStory.tsx, HubCalendar.tsx and
 *                 TripPostJournal.tsx — main's (9c7a07fe), byte for byte.
 *
 * Made-up everything, through ./liveStopFixture.ts: Port Lark's made-up rows, vendors and words. Sources read through code(),
 * comments() and rejoin alone. No database (the sheet is a stand-in), no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { closureOf } from './importReader';
import { liveDayItemsOf, liveJournalOpenDay, liveOpenDay, livePartOf, liveRowFilled, type LiveStop, type LiveStopCost, type LiveStopsAnswer } from '../liveStops';
import * as LiveWords from '../liveStopWords';
import { LIVE_WHY_LABEL, liveStopsAround, liveWordItemOf, liveWordLines } from '../liveStopWords'; // ITIN-01 (2026-12-20): LIVE_NOTES_LABEL and LIVE_WHAT_LABEL went — a day's item carries its WHY alone
const TIME_NOTES_LABEL = 'How it went'; const TIME_WHAT_LABEL = 'What I got done'; // EVENTBOX-01 (2026-12-23): the box's two old words typed here — imported from '../hub/timeBox' until then, which types them no more
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import LiveStopView from '@/components/trip/LiveStopView';
import { FLIGHT, FROM, STAY, TO, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';

/** The views' JSX compiles to React.createElement: React in scope, as days03.test.ts puts it. */
Object.assign(globalThis, { React });

const WORDS = 'src/lib/liveStopWords.ts';
const READER = 'src/lib/liveStops.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const JOURNAL = 'src/components/trip/LiveStopJournal.tsx';
const GLOBALS = 'src/app/globals.css';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const CAL_PAGE = 'src/app/calendar/page.tsx';
const TIME_BOX = 'src/lib/hub/timeBox.ts';
const LAW = 'scripts/assert-tool-registry.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});

// ── THE MADE-UP STOP: Port Lark, 2027-03-04 → 2027-03-13, read on 2027-03-08 ──────────────────────────────────────────────────────
// The 4th: a kite walk at 10am skipped, the stay from 3pm, a bike rental at 4:30pm and a dinner at 7pm — all three went. The 5th: a
// harbor swim and a noon dinner, neither recorded. The 6th: a night market that went, its record's note its items, and no words. The 9th: a reef dive still
// planned. The flight in lands on the 3rd, on no day of the stop.

const D1 = FROM;
const D2 = '2027-03-05';
const D3 = '2027-03-06';
const D6 = '2027-03-09';
const READ_ON = '2027-03-08';
const OUTING_NOTES = 'Too windy on the cliff';
const STAY_WHY = 'bunks by the quay';
const STAY_NOTES = 'Thin walls,\nwarm showers'; // an inner line break: as typed
const RENTAL_NOTES = '<b>bold</b> brakes & R&amp;D'; // it looks like markup: drawn as text
const RENTAL_WHAT = 'Rode the cliff loop';
const DINNER_WHAT = 'Wrote the day down';
const FLIGHT_NOTES = 'Slept over the sea';

const AIR: Plan = { ...FLIGHT, record: { outcome: 'done', cents: 41000, notes: FLIGHT_NOTES } };
const BUNK: Plan = { ...STAY, kind: 'Bunk Room', vendor: { name: 'Gull Bunkhouse', why: STAY_WHY }, record: { outcome: 'done', cents: 36000, notes: STAY_NOTES } };
const BIKE: Plan = { id: 'bike', kind: 'Bike Rental', account: '9600', day: D1, start: '16:30', minutes: 30, dollars: 45, covers: [D1, D3], vendor: { name: 'Spoke Shack' }, record: { outcome: 'done', cents: 4500, notes: RENTAL_NOTES, what: RENTAL_WHAT } };
const DINNER: Plan = { id: 'dinner', kind: 'Dinner', account: '9500', day: D1, start: '19:00', minutes: 90, dollars: 20, vendor: { name: 'Kelp Kitchen' }, record: { outcome: 'done', cents: 2200, what: DINNER_WHAT } };
const KITES: Plan = { id: 'kites', kind: 'Kite Walk', account: '9960', day: D1, start: '10:00', minutes: 120, dollars: 5, record: { outcome: 'skipped', notes: OUTING_NOTES } };
const SWIM: Plan = { id: 'swim', kind: 'Harbor Swim', account: '9960', day: D2, start: '08:00', minutes: 60, dollars: 5 };
const MARKET: Plan = { id: 'market', kind: 'Night Market', account: '9500', day: D3, start: '18:00', minutes: 60, dollars: 8, record: { outcome: 'done', note: 'Fish tacos' } };
const DIVE: Plan = { id: 'dive', kind: 'Reef Dive', account: '9960', day: D6, start: '09:00', minutes: 120, dollars: 30 };
/** A second dinner, at noon, with no record: two parts of one kind, so the 7pm dinner's part is labelled by its hours, not its kind. */
const NOON: Plan = { id: 'noon-dinner', kind: 'Dinner', account: '9500', day: D2, start: '12:00', minutes: 90, dollars: 12 };
const PLANS: readonly Plan[] = [AIR, BUNK, BIKE, DINNER, KITES, SWIM, MARKET, DIVE, NOON];
const LIVED = liveOf(PLANS, READ_ON);
/** The same stop with nothing recorded. */
const UNRECORDED = liveOf(PLANS.map((plan) => ({ ...plan, record: undefined })), READ_ON);
/** A night flight that lands on the stop's first day at 2am, with a what. */
const NIGHT: Plan = { id: 'night-flight', kind: 'Night Flight', account: '9100', day: '2027-03-03', start: '22:00', minutes: 240, dollars: 300, covers: [FROM, TO], vendor: { name: 'Lowland Air' }, record: { outcome: 'done', cents: 29000, what: 'Read the ferry guide' } };
const LANDING = liveOf([NIGHT, STAY], READ_ON);

// ── THE PAGE AS THE TESTS READ IT ────────────────────────────────────────────────────────────────────────────────────────────────

const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
/** An element of the markup, whole: from its opening tag to the close that answers it. */
const elementAt = (html: string, open: string): string => {
  const at = html.indexOf(open);
  assert.ok(at > -1, `found: ${open}`);
  const tag = /^<([a-z]+)/.exec(open)?.[1] ?? assert.fail('a tag');
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g');
  re.lastIndex = at;
  let depth = 0;
  for (let m = re.exec(html); m !== null; m = re.exec(html)) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(at, m.index + m[0].length);
  }
  return assert.fail(`no close for ${open}`);
};
const entryIn = (html: string, date: string): string => elementAt(html, `<div class="ts-post-entry" data-live-day="${date}"`);
/** A run of the markup's text, as it reads. */
const plain = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
/** A day's items as drawn: each its head — every span, its class and its text — and its lines — each its key, its label and its text. DAYCAL-01 (2026-12-19): an item is a bar on the day's hours now — its tag wears the bar's classes and its place, read past here; /<li class="ts-live-words__item" data-live-word="true">…/ until then. */
const itemsOf = (entry: string): { head: string[][]; lines: string[][] }[] => [...entry.matchAll(/<li class="ts-live-words__item ts-live-bars__bar[^"]*" data-live-word="true" style="[^"]*">([\s\S]*?)<\/li>/g)].map((m) => ({
  head: [...elementAt(m[1], '<p class="ts-live-words__head"').matchAll(/<span class="([^"]+)">([^<]*)<\/span>/g)].map((s) => [s[1], plain(s[2])]),
  lines: [...m[1].matchAll(/<div data-live-word-line="([a-z]+)"><p class="ts-live-words__label">([^<]*)<\/p><p class="ts-live-words__text">([^<]*)<\/p><\/div>/g)].map((l) => [l[1], plain(l[2]), plain(l[3])]),
}));
const shownOf = (html: string): string[] => [...html.matchAll(/<div class="ts-post-entry" data-live-day="(\d{4}-\d{2}-\d{2})"(?! hidden)/g)].map((m) => m[1]);
const costOf = (stop: LiveStop, role: LiveStopCost['role']): LiveStopCost => { const found = stop.costs.filter((cost) => cost.role === role); assert.equal(found.length, 1, `one ${role}`); return found[0]; };
const dayRowOf = (stop: LiveStop, kind: string) => { const found = stop.days.flatMap((day) => day.rows).filter((row) => row.kind === kind); assert.equal(found.length, 1, `one ${kind}`); return found[0]; };

// ── W · THE WORDS ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 liveWordLines: the WHY alone, under its label (ITIN-01, 2026-12-20: the WHY, then the NOTES, then the WHAT, each under its label, until then) — a null, empty or white-space-only text gives no line; the text exactly as held, its inner line breaks and its spaces kept, nothing cut', () => {
  assert.deepEqual(liveWordLines({ why: 'picked it for the view' }), [{ key: 'why', label: LIVE_WHY_LABEL, text: 'picked it for the view' }], 'its WHY alone'); // ITIN-01 (2026-12-20): liveWordLines({ what: 'did the thing', notes: 'went fine', why: 'picked it for the view' }) — the WHY, then { key: 'notes', label: LIVE_NOTES_LABEL, text: 'went fine' }, then { key: 'what', label: LIVE_WHAT_LABEL, text: 'did the thing' }, 'in that order, whatever order the row holds them in' — until then
  for (const blank of [null, '', ' ', '\t', '\n', ' \r\n\t ']) assert.deepEqual(liveWordLines({ why: blank }), [], `${JSON.stringify(blank)}: no line, no label`); // ITIN-01 (2026-12-20): { why: blank, notes: blank, what: blank } until then
  assert.deepEqual(liveWordLines({ why: '  two  spaces\nand a break\n' }), [{ key: 'why', label: LIVE_WHY_LABEL, text: '  two  spaces\nand a break\n' }], 'one line, its text as held — nothing trimmed or joined'); // ITIN-01 (2026-12-20): the notes' — liveWordLines({ why: '   ', notes: '  two  spaces\nand a break\n', what: '' }), [{ key: 'notes', label: LIVE_NOTES_LABEL, text: … }] — until then
  const long = 'mapped the north cove, '.repeat(120);
  assert.deepEqual(liveWordLines({ why: long }).map((line) => [line.key, line.text.length]), [['why', long.length]], 'nothing cut'); // ITIN-01 (2026-12-20): the what's — liveWordLines({ why: null, notes: null, what: long }), [['what', long.length]] — until then
});

test('W2 the labels: Why I picked it typed once under src, in the words; How it went and What I got done typed nowhere under src, and the calendar box’s rules (timeBox.ts) hold no label — read by the words under the live names until ITIN-01 (2026-12-20), read by them no more; no component types any of the three', () => { // EVENTBOX-01 (2026-12-23): '… How it went and What I got done typed once each, the calendar box’s (timeBox.ts) — …' until then
  assert.deepEqual([LIVE_WHY_LABEL, /_LABEL\b|_HINT\b/.test(code(TIME_BOX))], ['Why I picked it', false], 'the words’ one label; the box’s rules hold no label and no hint'); // EVENTBOX-01 (2026-12-23): [LIVE_WHY_LABEL, TIME_NOTES_LABEL, TIME_WHAT_LABEL] equal to the three words, the box’s two read from its rules, until then // ITIN-01 (2026-12-20): the box's two by their own names — LIVE_NOTES_LABEL and LIVE_WHAT_LABEL, which read them, until then
  assert.deepEqual(['LIVE_NOTES_LABEL', 'LIVE_WHAT_LABEL'].map((name) => Object.keys(LiveWords).includes(name)), [false, false], 'the words export neither'); // ITIN-01 (2026-12-20): [LIVE_NOTES_LABEL === TIME_NOTES_LABEL, LIVE_WHAT_LABEL === TIME_WHAT_LABEL], [true, true], 'the box’s own two', until then
  const files = srcFiles();
  assert.ok(files.length > 1000, `the walk found the source (${files.length} files)`);
  const typedIn = (said: string): string[][] => files.flatMap((file) => { const n = count(code(file), said); return n === 0 ? [] : [[file, String(n)]]; });
  assert.deepEqual([typedIn('Why I picked it'), typedIn('How it went'), typedIn('What I got done')], [[[WORDS, '1']], [], []], 'the one typed once under src, the box’s two nowhere'); // EVENTBOX-01 (2026-12-23): [[[WORDS, '1']], [[TIME_BOX, '1']], [[TIME_BOX, '1']]], 'each typed once under src' — the box’s two once each in its rules — until then
  const words = code(WORDS);
  assert.ok(words.includes("export const LIVE_WHY_LABEL = 'Why I picked it';\n") && !/\bLIVE_NOTES_LABEL\b|\bLIVE_WHAT_LABEL\b|\bTIME_NOTES_LABEL\b|\bTIME_WHAT_LABEL\b/.test(words), 'the one, typed; the box’s two read nowhere in the words'); // ITIN-01 (2026-12-20): words.includes("export const LIVE_WHY_LABEL = 'Why I picked it';\nexport const LIVE_NOTES_LABEL = TIME_NOTES_LABEL;\nexport const LIVE_WHAT_LABEL = TIME_WHAT_LABEL;"), 'the three, the last two read', until then
  assert.equal(count(words, "import { TIME_NOTES_LABEL, TIME_WHAT_LABEL } from './hub/timeBox';"), 0, 'the box’s own leaf imported no more'); // ITIN-01 (2026-12-20): 1, 'from the box’s own leaf', until then
  for (const file of [VIEW, JOURNAL]) for (const name of ['LIVE_WHY_LABEL', 'LIVE_NOTES_LABEL', 'LIVE_WHAT_LABEL', 'TIME_NOTES_LABEL', 'TIME_WHAT_LABEL']) assert.equal(code(file).includes(name), false, `${file}: names no ${name} — the words hand the label`);
});

test('W3 the chip’s words are gone — liveChipWords and liveRowWent stand nowhere under src; the words take LiveDayItem as a type alone, and import nothing of react, next or prisma; liveStopWords.ts holds 536 lines (STOPPAGE-02, 2026-12-21: no longer held — PINS-01) (PASTLIVE-01 (2026-12-08); 537, MYTIME-01’s, until then; MYTIME-01 (2026-12-08): 511, ACCTYPE-01’s, 2026-12-08, until then; it kept its 548 before that)', () => {
  for (const name of ['liveChipWords', 'liveRowWent']) {
    assert.equal(Object.keys(LiveWords).includes(name), false, `${name}: not exported`);
    assert.deepEqual(srcFiles().filter((file) => new RegExp(`\\b${name}\\b`).test(code(file))), [], `${name}: no code under src names it`);
  }
  const words = code(WORDS);
  assert.match(words, /^import type \{ LiveDayItem, LiveStop, [^}]*\} from '\.\/liveStops';$/m, 'LiveDayItem a type alone — the reader imports this file');
  assert.equal([...words.matchAll(/^import (?!type )[^;]*from '\.\/liveStops';/gm)].length, 0, 'no value of the reader');
  assert.equal(count(words, "import { SKIPPED_WORD } from './operations/stopRecord';"), 1, 'the sheet’s own skipped word');
  for (const m of words.matchAll(/from '([^']+)'/g)) assert.doesNotMatch(m[1], /prisma|^next(\/|$)|^react(-dom)?(\/|$)/, `${m[1]}: no prisma, next or react`);
  // STOPPAGE-02 (2026-12-21): assert.equal(whole(WORDS).split('\n').length - 1, 597, 'its lines') — removed: STOPPAGE-02's budget by category's words moved lines MYWORDS-01 never wrote (PINS-01) // BLOG-01 (2026-12-20): 597 — the events section's words below the hours' title, and liveSectionWords asked with what the events hold; 536 until then // PASTLIVE-01 (2026-12-08): 536 — the stops around a page read the story list's first link, one line where its last took two; 537 until then // MYTIME-01 (2026-12-08): 537 — the live page's four labels, a tile's parts, the time's title and line, a type's percent words; 511 until then // ACCTYPE-01 (2026-12-08): 511 — the day's words by account and TYPE where the key by category stood, the ledger's words where the old costs card's stood, and its own words gone; 548, 'its lines: the new words where the old stood', until then
});

// ── I · AN ITEM ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('I1 liveWordItemOf: its TYPE for a day row and a cost row alike — the stay, the ground rental, the flight in — never a part’s label or a cost word; its vendor, else its label; a flight in’s clock its landing, any other row’s its start; none with no clock; skipped on a skipped row, nothing on a went one; planned on any other — a row planned, not recorded or with none (SHOWALL-01, 2026-12-09; nothing on those too until then)', async () => {
  const stop = onlyStop(await LIVED);
  const head = (item: ReturnType<typeof liveWordItemOf>) => [item.kind, item.name, item.when, item.state];
  const flight = costOf(stop, 'flight');
  assert.deepEqual([flight.row.start, flight.row.end], ['09:00', '13:00'], 'the flight in leaves at 9am and lands at 1pm');
  assert.deepEqual(head(liveWordItemOf({ row: flight.row, cost: flight, clock: flight.row.end })), ['Flight', 'Lowland Air', '1pm', null], 'the flight in: its TYPE, its vendor, its landing');
  const stay = costOf(stop, 'stay');
  assert.deepEqual(head(liveWordItemOf({ row: stay.row, cost: stay, clock: stay.row.start })), ['Bunk Room', 'Gull Bunkhouse', '3pm', null], 'the stay: its TYPE, never "Stay"');
  const rental = costOf(stop, 'ground');
  assert.deepEqual(head(liveWordItemOf({ row: rental.row, cost: rental, clock: rental.row.start })), ['Bike Rental', 'Spoke Shack', '4:30pm', null], 'the ground rental: its TYPE, never "Ground transport"');
  const dinner = stop.days[0].rows.find((row) => row.kind === 'Dinner') ?? assert.fail('the 7pm dinner');
  assert.equal(stop.parts[livePartOf(stop.parts, dinner)].label, 'Dinner · 7–8:30pm', 'its part’s label is not its TYPE: two parts hold dinners');
  assert.deepEqual(head(liveWordItemOf({ row: dinner, cost: null, clock: dinner.start })), ['Dinner', 'Kelp Kitchen', '7pm', null], 'a day row that went: nothing in its state');
  const kites = dayRowOf(stop, 'Kite Walk');
  assert.deepEqual([kites.went, head(liveWordItemOf({ row: kites, cost: null, clock: kites.start }))], [SKIPPED_WORD, ['Kite Walk', 'Kite Walk', '10am', SKIPPED_WORD]], 'skipped, with no vendor and no items: its label, its kind');
  const market = dayRowOf(stop, 'Night Market');
  assert.deepEqual([market.went, market.vendor, market.items, head(liveWordItemOf({ row: market, cost: null, clock: market.start }))], [WENT_WORD, null, 'Fish tacos', ['Night Market', 'Fish tacos', '6pm', null]], 'no vendor: its label — its ITEMS — and its TYPE still its kind');
  assert.deepEqual(head(liveWordItemOf({ row: { ...dinner, start: null }, cost: null, clock: null })), ['Dinner', 'Kelp Kitchen', null, null], 'no clock: no when');
  assert.deepEqual(head(liveWordItemOf({ row: { ...flight.row, end: null }, cost: flight, clock: null })), ['Flight', 'Lowland Air', null, null], 'a flight with no landing: no when — never its start');
  for (const went of [PLANNED_WORD, NOT_RECORDED_WORDS, null]) assert.equal(liveWordItemOf({ row: { ...dinner, went }, cost: null, clock: dinner.start }).state, PLANNED_WORD, `${String(went)}: planned`); // SHOWALL-01 (2026-12-09): a row not yet recorded — planned, not recorded, or none — is marked planned, since every row of a day is drawn now; null, `${String(went)}: no state`, until then
  assert.deepEqual(liveWordItemOf({ row: stay.row, cost: stay, clock: stay.row.start }).lines, [{ key: 'why', label: LIVE_WHY_LABEL, text: STAY_WHY }], 'its lines: liveWordLines of the row — its WHY alone'); // ITIN-01 (2026-12-20): and { key: 'notes', label: LIVE_NOTES_LABEL, text: STAY_NOTES } after it until then
  const rule = code(WORDS).split('\n').filter((line) => line.startsWith('export const liveWordItemOf = '));
  assert.equal(rule.length, 1, 'its one line');
  assert.doesNotMatch(rule[0], /liveCostName|livePartOf|\.parts\b|STOP_COST_LABELS/, 'it asks neither the cost words nor the parts');
});

// ── V · THE PAGE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('V1 the page: a day with a stay, a rental and a dinner that went and an outing skipped draws four items in clock order — each its TYPE, its name, its clock (DAYCAL-01, 2026-12-19: both its clocks where its bar runs from one to the other — the walk, the rental, the dinner, the market; the stay, a mark where it starts, its start alone), its state, then its WHY alone (ITIN-01, 2026-12-20: its own words — a cost row’s notes and what among them, on its day — until then); a line not typed draws no label', async () => {
  const page = pageOf(await LIVED);
  assert.deepEqual(itemsOf(entryIn(page, D1)), [
    { head: [['ts-post-chip__kind', 'Kite Walk'], ['ts-live-words__name', 'Kite Walk'], ['ts-live-words__when', '10am–12pm'], ['ts-live-words__state', SKIPPED_WORD]], lines: [] }, // ITIN-01 (2026-12-20): no WHY, no line — [['notes', LIVE_NOTES_LABEL, OUTING_NOTES]] until then // DAYCAL-01 (2026-12-19): the walk's two clocks — '10am' until then
    { head: [['ts-post-chip__kind', 'Bunk Room'], ['ts-live-words__name', 'Gull Bunkhouse'], ['ts-live-words__when', '3pm']], lines: [['why', LIVE_WHY_LABEL, STAY_WHY]] }, // ITIN-01 (2026-12-20): its WHY alone — and ['notes', LIVE_NOTES_LABEL, STAY_NOTES] after it until then
    { head: [['ts-post-chip__kind', 'Bike Rental'], ['ts-live-words__name', 'Spoke Shack'], ['ts-live-words__when', '4:30–5pm']], lines: [] }, // ITIN-01 (2026-12-20): no WHY, no line — [['notes', LIVE_NOTES_LABEL, RENTAL_NOTES], ['what', LIVE_WHAT_LABEL, RENTAL_WHAT]] until then // DAYCAL-01 (2026-12-19): the rental's two clocks, a booking that ends on its own day — '4:30pm' until then
    { head: [['ts-post-chip__kind', 'Dinner'], ['ts-live-words__name', 'Kelp Kitchen'], ['ts-live-words__when', '7–8:30pm']], lines: [] }, // ITIN-01 (2026-12-20): no WHY, no line — [['what', LIVE_WHAT_LABEL, DINNER_WHAT]] until then // DAYCAL-01 (2026-12-19): the dinner's two clocks — '7pm' until then
  ], 'the 4th: the skipped walk, the stay, the rental, the dinner — in clock order');
  assert.deepEqual(itemsOf(entryIn(page, D3)), [{ head: [['ts-post-chip__kind', 'Night Market'], ['ts-live-words__name', 'Fish tacos'], ['ts-live-words__when', '6–7pm']], lines: [] }], 'the 6th: a place with no words is its name and its clock alone — no label'); // DAYCAL-01 (2026-12-19): the market's two clocks — '6pm' until then
  assert.equal(count(entryIn(page, D3), 'ts-live-words__label'), 0, 'no label for a line not typed');
  for (const date of [D1, D3]) assert.equal(count(entryIn(page, date), '<ol class="ts-live-words ts-live-bars" style="'), 1, `${date}: one list`); // DAYCAL-01 (2026-12-19): the list wears ts-live-bars too, and its columns — '<ol class="ts-live-words">' until then
});

test('V2 a planned row and a row not recorded are drawn on their days, each marked planned (SHOWALL-01, 2026-12-09; neither drawn until then); the flight in, landing on no day of the stop, draws nowhere; a stop coming up draws every item of its days, each marked planned (SHOWALL-01, 2026-12-09; no item until then)', async () => {
  const stop = onlyStop(await LIVED);
  assert.deepEqual([dayRowOf(stop, 'Harbor Swim').went, dayRowOf(stop, 'Reef Dive').went], [NOT_RECORDED_WORDS, PLANNED_WORD]);
  const page = pageOf(await LIVED);
  assert.deepEqual([itemsOf(entryIn(page, D2)), itemsOf(entryIn(page, D6))], [[
    { head: [['ts-post-chip__kind', 'Harbor Swim'], ['ts-live-words__name', 'Harbor Swim'], ['ts-live-words__when', '8–9am'], ['ts-live-words__state', PLANNED_WORD]], lines: [] }, // DAYCAL-01 (2026-12-19): the swim's two clocks — '8am' until then
    { head: [['ts-post-chip__kind', 'Dinner'], ['ts-live-words__name', 'Dinner'], ['ts-live-words__when', '12–1:30pm'], ['ts-live-words__state', PLANNED_WORD]], lines: [] }, // DAYCAL-01 (2026-12-19): the noon dinner's two clocks — '12pm' until then
  ], [
    { head: [['ts-post-chip__kind', 'Reef Dive'], ['ts-live-words__name', 'Reef Dive'], ['ts-live-words__when', '9–11am'], ['ts-live-words__state', PLANNED_WORD]], lines: [] }, // DAYCAL-01 (2026-12-19): the dive's two clocks — '9am' until then
  ]], 'the 5th: the swim and the noon dinner, not recorded; the 9th: the dive, planned — each drawn, marked planned'); // SHOWALL-01 (2026-12-09): for (const date of [D2, D6]) entryIn(page, date).includes('ts-live-words') false, `${date}: no item`, until then
  for (const name of ['Harbor Swim', 'Reef Dive']) assert.equal(count(page, `<span class="ts-live-words__name">${name}</span>`), 1, `${name}: one item`); // SHOWALL-01 (2026-12-09): page.includes(…) false, `${name}: no item`, until then
  assert.equal(page.includes(FLIGHT_NOTES), false, 'the flight in’s notes: nowhere — its item is on no day of the stop');
  assert.deepEqual(stop.days.map((day) => liveDayItemsOf(stop, day).filter((item) => liveRowFilled(item.row)).length), [4, 0, 1, 0, 0, 0, 0, 0, 0], 'the items, day by day');
  const coming = pageOf(await liveOf(PLANS.map((plan) => ({ ...plan, record: undefined }))));
  assert.deepEqual([count(coming, '<li class="ts-live-words__item ts-live-bars__bar'), count(coming, `<span class="ts-live-words__state">${PLANNED_WORD}</span>`), count(coming, 'ts-live-words__state')], [8, 8, 8], 'a stop coming up: every item of its days, each marked planned'); // DAYCAL-01 (2026-12-19): an item counted by the bar's tag — '<li class="ts-live-words__item" data-live-word="true">' until then // SHOWALL-01 (2026-12-09): its page .includes('ts-live-words') false, 'a stop coming up: none', until then
});

test('V3 a cost row’s notes and what are drawn NOWHERE — the stay’s, the rental’s — the stay’s WHY alone on its day (ITIN-01, 2026-12-20: they ARE drawn on its day until then); and the flight in’s landing is its clock on the page (DAYCAL-01, 2026-12-19: each stands on its day as a mark on the one clock it says, and says that clock still)', async () => {
  const page = pageOf(await LIVED);
  const day1 = entryIn(page, D1);
  assert.deepEqual([count(day1, `>${TIME_NOTES_LABEL}<`), count(day1, `>${TIME_WHAT_LABEL}<`)], [0, 0], 'neither label on the day'); // ITIN-01 (2026-12-20): the stay's notes under LIVE_NOTES_LABEL and the rental's what under LIVE_WHAT_LABEL, once each, until then
  for (const said of [STAY_NOTES, RENTAL_WHAT, DINNER_WHAT, OUTING_NOTES]) assert.equal(count(page, said), 0, `${said}: nowhere`); // ITIN-01 (2026-12-20): 1, `${said}: once, on its day`, until then
  assert.equal(count(page, STAY_WHY), 1, 'the stay’s WHY: once, on its day');
  const landing = pageOf(await LANDING);
  assert.deepEqual(itemsOf(entryIn(landing, D1)), [{ head: [['ts-post-chip__kind', 'Night Flight'], ['ts-live-words__name', 'Lowland Air'], ['ts-live-words__when', '2am']], lines: [] /* ITIN-01 (2026-12-20): no WHY, no line — [['what', LIVE_WHAT_LABEL, 'Read the ferry guide']] until then */ }, { head: [['ts-post-chip__kind', 'Harbor Hostel'], ['ts-live-words__name', 'Harbor Hostel'], ['ts-live-words__when', '3pm'], ['ts-live-words__state', PLANNED_WORD]], lines: [['why', LIVE_WHY_LABEL, 'a bunk by the harbor wall']] }], 'a night flight in on the day it lands, by its landing — then the stay, not recorded, marked planned'); // SHOWALL-01 (2026-12-09): the night flight's item alone until then — the stay, with no record, drew nothing
});

test('V4 text that looks like markup is drawn as text — escaped, never parsed; an inner line break kept for the text’s pre-line; nothing set as HTML (ITIN-01, 2026-12-20: the two lines that held them are notes — the rental’s and the stay’s — drawn nowhere now; each once, escaped and with its break, until then)', async () => {
  const page = pageOf(await LIVED);
  assert.equal(count(page, '&lt;b&gt;bold&lt;/b&gt; brakes &amp; R&amp;amp;D'), 0, 'the rental’s notes: nowhere'); // ITIN-01 (2026-12-20): 1, 'escaped, once', until then
  assert.equal(page.includes('<b>bold</b>'), false, 'no element made of it');
  assert.equal(count(page, `<p class="ts-live-words__text">${STAY_NOTES}</p>`), 0, 'the stay’s notes: nowhere'); // ITIN-01 (2026-12-20): 1, 'the line break as typed', until then
  for (const file of [VIEW, JOURNAL]) assert.doesNotMatch(code(file), /dangerouslySetInnerHTML|innerHTML/, `${file}: sets no HTML`);
});

test('V5 the live days hold no published paragraph, no week title and no chip — on any day or week; the typed post’s days are main’s, byte for byte', async () => {
  for (const answer of [await LIVED, await UNRECORDED, await LANDING]) {
    const page = pageOf(answer);
    for (const gone of ['ts-post-entry__story', 'ts-post-week__title', 'class="ts-post-chip"', 'ts-post-entry__chips']) assert.equal(page.includes(gone), false, `${gone}: none`);
  }
  const days = code(JOURNAL);
  for (const gone of ['weekTitle', 'story', 'chips', 'LiveJournalChip', 'title']) assert.equal(new RegExp(`\\b${gone}\\b`).test(days), false, `the days name no ${gone}`);
  assert.deepEqual([whole('src/components/trip/TripPostJournal.tsx').length, sha256(whole('src/components/trip/TripPostJournal.tsx'))], DORMANT['src/components/trip/TripPostJournal.tsx'], 'TripPostJournal.tsx: main’s');
});

test('V6 the days’ markup: under the day line and the week line, only with items, <ol class="ts-live-words"> (DAYCAL-01, 2026-12-19: wearing ts-live-bars too, a grid of the day’s hours — a line an hour ahead of the items, each item at its place in its ink, and a hosted item’s chip closing its head — BLOG-02, 2026-12-20: the chip wearing data-live-join-mark); an item a <li … data-live-word> holding its head — the TYPE in the chip kind’s class, its name, its when and its state only when it has them — then each line a <div data-live-word-line> of its label and its text; every word a text child; the client piece imports no leaf as a value', () => {
  const days = code(JOURNAL);
  assert.ok(/^\s*'use client';/.test(days), 'still a client piece');
  assert.ok(days.includes('            <p className="ts-post-entry__week">{day.week}</p>\n            {day.items.length > 0 && (\n              <ol className="ts-live-words ts-live-bars" style={{ gridTemplateColumns: `var(--ts-live-hours) repeat(${day.columns}, minmax(0, 1fr))` }}>\n                {day.hours.map((hour, at) => <li key={at} className="ts-live-bars__hour" aria-hidden="true" style={{ gridRow: `${hour.rowFrom} / ${hour.rowTo}` }}><span>{hour.label}</span></li>)}{day.items.map((item, at) => (\n                  <li key={at} className={`ts-live-words__item ts-live-bars__bar${item.shape === \'bar\' ? \'\' : ` ts-live-bars__bar--${item.shape}`} ${item.ink === null ? \'ts-live-bars__ink--plain\' : item.ink}`} data-live-word style={{ gridRow: `${item.at.rowFrom} / ${item.at.rowTo}`, gridColumn: `${item.at.colFrom} / span ${item.at.colSpan}` }}>\n'), 'the week alone, then the list, only with items'); // DAYCAL-01 (2026-12-19): the list a grid of the day's hours — its columns, a line an hour, then each item at its place in its ink — '…<ol className="ts-live-words">\n                {day.items.map((item, at) => (\n                  <li key={at} className="ts-live-words__item" data-live-word>' until then
  assert.ok(days.includes('<p className="ts-live-words__head"><span className="ts-post-chip__kind">{item.kind}</span><span className="ts-live-words__name">{item.name}</span>{item.when !== null && <span className="ts-live-words__when">{item.when}</span>}{item.state !== null && <span className="ts-live-words__state">{item.state}</span>}{item.host !== null && <a href={item.host.href} className="ts-post-chip" data-live-join-mark>{item.host.label}</a>}</p>'), 'the head'); // BLOG-02 (2026-12-20): the chip wears data-live-join-mark — the events' body opens Join me on its press; '…className="ts-post-chip">{item.host.label}</a>}</p>' until then // DAYCAL-01 (2026-12-19): a hosted item's chip closes its head, a link to the join section — '…{item.state}</span>}</p>' until then
  assert.ok(days.includes('{item.lines.map((line) => <div key={line.key} data-live-word-line={line.key}><p className="ts-live-words__label">{line.label}</p><p className="ts-live-words__text">{line.text}</p></div>)}'), 'each line');
  assert.ok(days.includes('<span className="ts-post-week__when">{week.when}</span>\n          </button>'), 'a week’s button: its when alone');
  assert.match(days, /export interface LiveJournalLine \{ key: 'why' \| 'notes' \| 'what'; label: string; text: string \}/);
  assert.match(days, /export interface LiveJournalItem \{ kind: string; name: string; when: string \| null; state: string \| null; lines: LiveJournalLine\[\]; at: \{ rowFrom: number; rowTo: number; colFrom: number; colSpan: number \}; shape: 'top' \| 'bar' \| 'mark'; ink: string \| null; host: \{ label: string; href: string \} \| null \}/); // DAYCAL-01 (2026-12-19): an item holds its place, its shape, its ink and its chip too — /…lines: LiveJournalLine\[\] \}/ until then
  assert.match(days, /\n {2}items: LiveJournalItem\[\]; hours: \{ label: string; rowFrom: number; rowTo: number \}\[\]; columns: number; *\n\}/, 'a day holds its items, its hour lines and its columns'); // DAYCAL-01 (2026-12-19): the day's hour lines and its columns beside its items — /\n {2}items: LiveJournalItem\[\];\n\}/, 'a day holds its items', until then
  assert.deepEqual([...days.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['react', '@/lib/tripFigures', './TripPostJournal'], 'react, a type, and the typed days’ two pure functions — no leaf');
  assert.match(days, /^import type \{ CalendarSeat \} from '@\/lib\/tripFigures';$/m);
});

test('V7 the view: each day’s items are every item of the day (SHOWALL-01, 2026-12-09; its items whose row holds a record until then), each in its own words (DAYCAL-01, 2026-12-19: handed by the bars’ leaf, each with its place on the day’s hours); no week title, no paragraph, no chip, no `journal`; the opening day handed the days that hold a recorded item (SHOWALL-01, 2026-12-09: read from the stop’s days; the days that hold a drawn item until then)', () => {
  const view = code(VIEW);
  assert.equal(count(view, '      ...liveDayBarsOf(liveDayItemsOf(stop, day), typeInkOf, { tab: LIVE_EVENTS_JOIN, href: `#${LIVE_SECTION_IDS.picks}` }),'), 1); // BLOG-01 (2026-12-20): the JOIN mark's door is the events' — `{ tab: liveSectionWords('join', stop).tab, href: `#${LIVE_SECTION_IDS.join}` }`, the join section's, until then // DAYCAL-01 (2026-12-19): every item of the day still, handed to the bars' leaf with the hours bar's inks and the join section's door — '      items: liveDayItemsOf(stop, day).map(liveWordItemOf),\n' until then // SHOWALL-01 (2026-12-09): every item of the day, each with its state — '      items: liveDayItemsOf(stop, day).filter((item) => liveRowFilled(item.row)).map(liveWordItemOf),\n' until then
  assert.equal(count(view, 'const journalWeeks: LiveJournalWeek[] = stop.weeks.map((week) => ({ n: week.n, when: liveWeekWords(week), first: week.first }));'), 1);
  assert.equal(count(view, 'const opens = liveJournalOpenDay(stop, stop.days.filter((day) => liveDayItemsOf(stop, day).some((item) => liveRowFilled(item.row))).map((day) => day.date), liveReadDay(readAt));'), 1); // SHOWALL-01 (2026-12-09): the days that hold a recorded item, read from the stop's days, since every item is drawn now — 'const opens = liveJournalOpenDay(stop, journalDays.filter((day) => day.items.length > 0).map((day) => day.date), liveReadDay(readAt));' until then
  assert.ok(view.includes('export default function LiveStopView({ stop, readAt, around, image, summary, own, reels }: {'), 'no `journal`'); // REELS-01 (2026-12-22): and `reels`, the stop's reel series — '… image, summary, own }: {' until then // PASTLIVE-01 (2026-12-08): and `own`, a typed stop's own parts — '…, image, summary }: {' until then
  for (const gone of ['liveChipWords', 'liveCostName', 'PublishedDays', 'stopDaysRead', 'storyOf', 'titleOf', 'weekTitle', 'story', 'chips']) assert.equal(new RegExp(`\\b${gone}\\b`).test(view), false, `the view names no ${gone}`);
  assert.match(view, /^import \{ liveDayItemsOf, liveJournalOpenDay, liveRowFilled, type LiveStop \} from '@\/lib\/liveStops';$/m); // ACCTYPE-01 (2026-12-08): livePartCategories and livePartOf left the line — the day by account and TYPE is the reader's now
  assert.match(view, /liveTitleWords, liveWeekWords, type LiveSectionKey,/); assert.equal(/\bliveWordItemOf\b/.test(view), false, 'the view names no liveWordItemOf — the bars’ leaf asks it'); // DAYCAL-01 (2026-12-19): liveWordItemOf left the line — /liveTitleWords, liveWeekWords, liveWordItemOf, type LiveSectionKey,/ until then // ACCTYPE-01 (2026-12-08): liveTotalWords and LiveShareRow left the line — /liveTitleWords, liveTotalWords, liveWeekWords, liveWordItemOf, type LiveSectionKey, type LiveShareRow,/ until then
  assert.doesNotMatch(view, /\brow\.(?:notes|what|why)\b/, 'the view reads no row’s words itself — the words do');
});

// ── O · THE OPEN DAY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('O1 the days open on the newest day that holds a recorded item — the 6th, read on the 8th; with none recorded, on liveOpenDay’s day — the rule unchanged, handed other dates', async () => {
  const lived = onlyStop(await LIVED);
  assert.deepEqual(shownOf(pageOf(await LIVED)), [D3], 'the newest recorded day — before today’s');
  const unrecorded = onlyStop(await UNRECORDED);
  const today = liveOpenDay(unrecorded, READ_ON);
  assert.deepEqual([today, unrecorded.days[today].date], [4, READ_ON], 'liveOpenDay’s day: today, he is there');
  assert.deepEqual(shownOf(pageOf(await UNRECORDED)), [READ_ON], 'nothing recorded: liveOpenDay’s day');
  assert.deepEqual([liveJournalOpenDay(lived, [D1, D3], READ_ON), liveJournalOpenDay(lived, [D3, D1], READ_ON), liveJournalOpenDay(lived, [], READ_ON), liveJournalOpenDay(lived, ['2027-03-01'], READ_ON)], [2, 2, 4, 4], 'the newest of its days among those handed; none, or none of its own: liveOpenDay’s');
  const reader = code(READER);
  assert.ok(reader.includes('export function liveJournalOpenDay(stop: Pick<LiveStop, \'state\' | \'days\'>, recorded: readonly string[], today: string): number {') && reader.includes('const newest = stop.days.reduce((at, day, i) => (recorded.includes(day.date) && (at === -1 || day.date > stop.days[at].date) ? i : at), -1);'), 'its parameter named for what it is handed, its body as it was');
  assert.match(comments(READER), /it is handed \(`recorded` — MYWORDS-01, 2026-12-08: the dates of the days that hold a recorded item; the dates of the stop's published\s*\n \* paragraphs, `published`, until then/);
});

// ── P · THE PAGE AND THE CALENDAR ────────────────────────────────────────────────────────────────────────────────────────────────

test('P1 the stop page hands the view no published days — liveEntryOf returns none and the mount passes none; the loader still reads them (BLOG-01, 2026-12-20: its key no longer pinned here — the loader is no file of this step’s, PINS-01; key live-stops-11 until then — HOST-05a (2026-12-19); live-stops-10, HOST-04’s, before it; live-stops-9, PASTLIVE-01’s, before it; live-stops-8, MYTIME-01’s, before it; live-stops-7, ACCTYPE-01’s, and live-stops-6 before that)', () => {
  const page = code(PAGE);
  assert.doesNotMatch(page, /\bjournal\b|read\.days|PublishedDays|stopDaysRead/);
  assert.equal(count(page, '<LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} reels={live.reels} />'), 1); // REELS-01 (2026-12-22): the one mount hands the stop's reel series too — '… own={live.own} />' until then // PASTLIVE-01 (2026-12-08): every id's mount, handed its own parts — '{live !== null && <LiveStopView … summary={live.summary} />}' until then
  // REELS-01 (2026-12-22): `assert.ok(load.includes('return { ...live, summaries, days };'), 'the loader reads the days')` — a pin of the loader, a file MYWORDS-01 never changed: removed (PINS-01), and with it `const load = code('src/lib/liveStopsLoad.ts');`, read for it alone
  assert.equal(whole(PAGE).split('\n').length - 1, 101, 'the page’s lines'); // PASTLIVE-01 (2026-12-08): 101 — one kind of trip page: entryOf, generateStaticParams and the typed render went, ownOf came; 112, 'the page keeps its lines', until then
});

test('P2 the calendar: the day card left — no CalendarDayStory, no picked day, no onPickDay, no onTimeSaved, no useState; the grid alone, <HubCalendar fillRoom />; no page passes the grid either callback; the one-off law’s first section passes over the calendar’s import tree', () => {
  const page = code(CAL_PAGE);
  for (const gone of ['CalendarDayStory', 'onPickDay', 'onTimeSaved', 'useState', 'useEffect', 'localToday', 'picked', 'reads', 'bumpReads']) assert.equal(new RegExp(`\\b${gone}\\b`).test(page), false, `${gone}: gone`);
  assert.ok(page.includes('<AppLayout page wide>\n      <div data-calendar-room className="sm:h-[calc(100dvh-var(--fr-head)-var(--fr-band)-1rem)]">\n        <HubCalendar fillRoom />\n      </div>\n    </AppLayout>'), 'the grid alone in its room'); // FRAME-01 (2026-12-29): re-pointed — the room is one class under the frame, its header and its band off the window by the stylesheet's own two measures; two classes, 60px off from sm and 72px from lg, the old bar's row, until then // DASH-02 (2026-12-27): re-pointed — the room is two classes under the new bar, its row off the window at 60px from sm and at 72px from lg: one class, sm:h-[calc(100vh-4rem-1px)], the old bar's 3rem and its 1px border, until then
  assert.ok(/^\s*'use client';/.test(page), 'its first line kept');
  const mounts = srcFiles().flatMap((file) => [...code(file).matchAll(/<HubCalendar\b[^>]*\/>/g)].map((m) => `${file} ${m[0]}`)).sort();
  assert.deepEqual(mounts, [`${CAL_PAGE} <HubCalendar fillRoom />`, 'src/components/home/ModuleLauncher.tsx <HubCalendar />']);
  assert.deepEqual(srcFiles().filter((file) => /\bonPickDay=|\bonTimeSaved=/.test(code(file))), [], 'no page passes either callback');
  const tree = closureOf([CAL_PAGE]).files;
  assert.ok(tree.includes('src/components/hub/HubCalendar.tsx'), 'the grid in its tree');
  const failed = tree.flatMap((file) => {
    const body = code(file);
    return [
      ...(/AddEventForm/.test(body) ? [`${file}: AddEventForm`] : []),
      ...(/data-add-event/.test(body) ? [`${file}: data-add-event`] : []),
      ...(/<FindThisPlace/.test(body) ? [`${file}: FindThisPlace`] : []),
      ...[...body.matchAll(/fetch\(\s*['"`]\/api\/calendar\/events['"`][\s\S]{0,200}?method:\s*'(\w+)'/g)].filter((m) => m[1] === 'POST').map(() => `${file}: a POST to the events route`),
      ...(/fetch\(\s*['"`]\/api\/chart-of-accounts['"`]/.test(body) ? [`${file}: the merged chart`] : []),
    ];
  });
  assert.deepEqual(failed, [], 'the calendar authors no event');
  assert.match(comments(CAL_PAGE), /MYWORDS-01 \(Alex, 2026-12-08\) — THE DAY CARD LEFT\./);
});

// ── S · THE LOOK ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const RULES = [
  '.ts-live .ts-live-words { margin: 18px 0 0; padding: 0; list-style: none; }',
  '.ts-live .ts-live-words__item { padding: 16px 0 18px; border-top: 1px solid var(--ts-fs-rule); }',
  '.ts-live .ts-live-words__item:first-child { padding-top: 4px; border-top: 0; }',
  '.ts-live .ts-live-words__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; margin: 0; }',
  '.ts-live .ts-live-words__name { font-size: 16px; font-weight: 600; color: var(--ts-fs-ink); }',
  '.ts-live .ts-live-words__when, .ts-live .ts-live-words__state { font-family: var(--font-mono); font-size: 12px; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-words__label { margin: 10px 0 2px; font-family: var(--font-mono); font-size: 10px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-words__text { margin: 0; max-width: 660px; font-size: 15.5px; line-height: 1.65; color: var(--ts-fs-ink); white-space: pre-line; overflow-wrap: anywhere; }',
];

test('S1 the eight rules, byte for byte, right after .ts-live-count — tokens alone; the block’s header says them, in place; every class they rule is worn on a lived page (ACCTYPE-01, 2026-12-08: its eighteen rules follow them now, before the hover; DAYCAL-01, 2026-12-19: the eighth’s line opens with the eighth, byte for byte, and holds after it the nine rules of the open day as bars) (PLANS-CASTLE-01, 2026-12-28: the file is 2327 lines long — 131 more, the rules of the home page’s Financial Software section, every one of them below :1627; 2196 until then)', async () => {
  const lines = whole(GLOBALS).split('\n');
  const at = lines.indexOf('.ts-live-count { font-weight: 600; color: var(--ts-hero-violet-3); }');
  assert.ok(at > 0, 'the count’s rule');
  assert.deepEqual([...lines.slice(at + 1, at + 8), lines[at + 8].slice(0, RULES[7].length)], RULES, 'the eight, in order'); assert.deepEqual([...lines[at + 8].slice(RULES[7].length).matchAll(/ (\.ts-live[^{}]*) \{[^{}]*\}/g)].map((m) => m[1]), ['.ts-live .ts-live-bars', '.ts-live .ts-live-bars__hour', '.ts-live .ts-live-bars__hour::after', '.ts-live .ts-live-bars__hour span', '.ts-live .ts-live-bars .ts-live-bars__bar', '.ts-live .ts-live-bars .ts-live-bars__bar--top', '.ts-live .ts-live-bars .ts-live-bars__bar--mark', '.ts-live-bars__ink--plain', '.ts-live .ts-live-bars .ts-live-words__label'], 'then, on the eighth’s line, DAYCAL-01’s nine'); assert.equal(lines[at + 8].slice(RULES[7].length).replace(/ \.ts-live[^{}]* \{[^{}]*\}/g, ''), '', 'and nothing else on the line'); // DAYCAL-01 (2026-12-19): the nine rules of the open day as bars join the line of the words' last rule — lines.slice(at + 1, at + 9) against RULES, whole, until then
  assert.deepEqual(lines.slice(at + 9, at + 27).map((line) => line.slice(0, line.indexOf(' {'))), ['.ts-live .ts-live-key__account', '.ts-live .ts-live-events__money' /* BLOG-01 (2026-12-20): the events' money, on the line of the picks' account rule, which went — '.ts-live .ts-live-picks__account' until then */, '.ts-live .ts-live-ledger__row', '.ts-live .ts-live-ledger__row--head', '.ts-live .ts-live-ledger__col', '.ts-live .ts-live-ledger__col--budget', '.ts-live .ts-live-ledger__label', '.ts-live .ts-live-ledger__label--first', '.ts-live .ts-live-ledger__type', '.ts-live .ts-live-ledger__amount', '.ts-live .ts-live-ledger__amount--budget', '.ts-live .ts-live-ledger__amount--actual', '.ts-live .ts-live-ledger__amount--none', '.ts-live .ts-live-ledger__row--whole', '.ts-live .ts-live-ledger__row--whole .ts-live-ledger__type', '.ts-live .ts-live-split__row', '.ts-live .ts-live-split__dot', '.ts-live .ts-live-split__sum'], 'then ACCTYPE-01’s eighteen'); assert.equal(lines[at + 27], '@media (hover: hover) {', 'and the block’s hover after them, as it was'); // ACCTYPE-01 (2026-12-08): the day by account and TYPE, the ledger and a share row by account, between the eight and the hover; lines[at + 9], the hover, until then
  for (const rule of RULES) assert.doesNotMatch(rule, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, `${rule.slice(0, 40)}: no colour typed`);
  assert.equal(lines.length - 1, 2327, 'the file: eighteen lines more, and one less (PLANS-CASTLE-01, 2026-12-28: 2327 — 131 more, the rules of the home page’s Financial Software section, every one of them below :1627; 2196 until then)'); // ACCTYPE-01 (2026-12-08): 2196 — its eighteen rules in, the total's margin out; 2179, 'the file: eight lines more', until then
  const header = lines.slice(lines.findIndex((line) => line.startsWith("/* BLOG-LIVE-01 (Alex, 2026-12-04): A LIVE STOP'S PAGE")), at).join('\n');
  assert.ok(header.includes("MYWORDS-01 (Alex, 2026-12-08): and a day's items in their own words (.ts-live-words and its parts, LiveStopJournal.tsx)") && header.split('\n').some((line) => line.includes('its line breaks kept (pre-line) and a long word broken. ACCTYPE-01 (2026-12-08): and the day by account and TYPE') && line.endsWith(' */')), 'said in the header, on its last line'); // ACCTYPE-01 (2026-12-08): ACCTYPE-01's sentence follows on that line, before its close — '… a long word broken. */' until then
  const worn = new Set([...pageOf(await LIVED).matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')));
  for (const rule of RULES) for (const m of rule.matchAll(/\.(ts-live-words[\w-]*)/g)) assert.ok(worn.has(m[1]), `${m[1]}: worn`);
});

// ── R · THE READER'S WORDS AND THE LAW'S ─────────────────────────────────────────────────────────────────────────────────────────

test('R1 the reader’s docs say it in place — its header and the notes doc: drawn on no day (ITIN-01, 2026-12-20, re-said on the same two lines; drawn on their day for every row that holds a record, cost rows too, until then) — no line of it moved (621; ACCTYPE-01, 2026-12-08: 761, its lines below LiveStop grown, none above it moved; MYTIME-01 (2026-12-08): 768, the same; PASTLIVE-01 (2026-12-08): 771, the same); the law re-says its comment on its line, its checks and its length (11,254) as they were; the twenty-one facts and the held-back names stand', () => {
  const reader = whole(READER);
  assert.equal(reader.split('\n').length - 1, 827); // BLOG-01 (2026-12-20): 827 — the places I've been and their types below LiveStop, where the picks' stood, and placesOf where picksOf stood; above :102, :22 re-said in place and none moved; 771 until then // PASTLIVE-01 (2026-12-08): 771 — the seam gone, the typed log's windows and the typed ids given below LiveStop; above it, :2 and :10–:16 re-said in place, none moved; 768 until then // MYTIME-01 (2026-12-08): 768 — a type's percent in hoursOf and its type below LiveStop; above it, :20, :167, :171, :173, :175 and :176 re-said in place, none moved; 761 until then // ACCTYPE-01 (2026-12-08): 761 — the accounts' order, the three figures' shapes, the grouping and the three figures below LiveStop, livePartCategories gone; :18 and :102 unmoved; 621 until then
  assert.ok(reader.split('\n')[17].includes("drawn on no day — ITIN-01 (Alex, 2026-12-20): a day's item carries its why alone; drawn on their day for every row that holds a record, cost rows too, MYWORDS-01 (2026-12-08), his word, until then;"), 'the header, :18'); // ITIN-01 (2026-12-20): re-said in place — 'drawn on their day for every row that holds a record, cost rows too — MYWORDS-01 (2026-12-08), his word;' until then
  assert.ok(reader.split('\n')[101].includes("ITIN-01 (Alex, 2026-12-20): kept on the row and drawn on no day") && reader.split('\n')[101].includes('MYWORDS-01 (2026-12-08), his word, until then: drawn on their day, as typed, for every row that holds a record, cost rows too'), 'the notes doc, :102'); // ITIN-01 (2026-12-20): re-said in place — 'MYWORDS-01 (2026-12-08), his word: drawn on their day, as typed, for every row that holds a record, cost rows too' until then
  const law = whole(LAW).split('\n');
  assert.equal(law.length - 1, 11254);
  assert.ok(law[732].includes('never for a cost row until MYWORDS-01; since MYWORDS-01 (Alex, 2026-12-08), every row that holds a record draws them on its day; the other names stay held back, for privacy)'), 'its comment, :733');
  assert.ok(code(LAW).split('\n')[732].includes("for (const held of ['id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location'])"), 'the eight held back, as they were');
});

// ── D · DORMANT ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Main's (9c7a07fe) dormant files: each its length and its sha-256. */
const DORMANT: Readonly<Record<string, readonly [number, string]>> = {
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: 'src/app/api/operations/stop-days/route.ts': [17064, '5cb8c0415952d8cc092618d684c42dbe81a596fdfbd59b7c8d0ed969bc563bc9'],
  'src/lib/stopDays.ts': [22420, '4f83042c58cfd4a1dbf6f9801623fa1cfee99b96c25b32a7c36d9acc9c41990d'],
  'src/lib/stopDaysRead.ts': [2727, 'ba02a88407a2a0650f132782869f350d2833a04b1b255981973aeeea5176eb3c'],
  // BLOG-01 (2026-12-20): 'src/lib/liveStopsLoad.ts' — the loader, a file MYWORDS-01 never changed, its key and notes undone to main's — stood here: removed (PINS-01)
  'src/components/hub/CalendarDayStory.tsx': [22204, 'e583664a754acb928d062ce684122089b94ea73e43d53393a2df7f0b5e24d50b'],
  // ADDEVENT-01 (2026-12-23): 'src/components/hub/HubCalendar.tsx' — the grid, a file MYWORDS-01 never changed — stood here: removed (PINS-01)
  'src/components/trip/TripPostJournal.tsx': [7554, 'f80fb5ae409dd97389ffc7ec6a303f55ed9b345e2c31f4a5f183b1c2d13937a7'],
};

test('D1 dormant, byte for byte as main (9c7a07fe) holds them: the stop-days route, stopDays.ts, stopDaysRead.ts, the loader until BLOG-01 (2026-12-20) — no file of this step’s, its pin removed (PINS-01) — (ACCTYPE-01, 2026-12-08: but for its key and its note; MYTIME-01 (2026-12-08): and its second note; PASTLIVE-01 (2026-12-08): and its third; HOST-04 (2026-12-18): and its fourth; HOST-05a (2026-12-19): and its fifth), the day card, the grid until ADDEVENT-01 (2026-12-23) — no file of this step’s, its pin removed (PINS-01) — and the typed days', () => {
  // BLOG-01 (2026-12-20): KEY_NOW, NOTE_NOW and undone — the loader's key and notes, undone to main's before its pin was held — stood here; the loader's pin went (PINS-01)
  for (const [file, pin] of Object.entries(DORMANT)) assert.deepEqual([whole(file).length, sha256(whole(file))], [...pin], file);
});
