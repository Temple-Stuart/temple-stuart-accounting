/**
 * DAYBAR-01 (Alex, 2026-12-07) — a live stop's day section in the typed post's format: its hours in the title, one key line per
 * category with its hours, one ink per category.
 *
 * THE CATEGORY (src/lib/liveStops.ts livePartCategories): each part's one category, in the parts' order — every day row of a part
 * holds it; none, or two, is refused by name. Asked by the view at render; the reader and the loader never call it.
 * THE WORDS (src/lib/liveStopWords.ts): the day's title — its hours (liveHoursWords) and the typed post's tail
 * (LIVE_ROUTINE_TITLE_TAIL), or, when its parts hold no minutes, the count of its parts as before; the key (liveRoutineKey), one line
 * per category in the order the parts first hold it, its parts' minutes summed; a line's words (liveRoutineKeyWords) with the
 * activity cards' own minutesText; the bar's words, the key's lines.
 * THE VIEW (src/components/trip/LiveStopView.tsx): a part wears its category's ink — on the bar, the key, the cost split's rows and
 * the day cards' dots — the seventh category the first again. The typed post's own section does not change.
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in
 * client — and the views rendered with renderToStaticMarkup; sources read with comments stripped (TEST-TRUTH-01). No database, no
 * request, no clock. Made-up everything: places, vendors, categories, days and amounts. The reader gives a stop's day rows two
 * categories at most (LIVE_STOP_DAY_ACCOUNTS), so a stop of more is made up here by giving each part's rows a made-up category.
 *
 * ACCTYPE-01 (2026-12-08): the day is the reader's now, by account and TYPE (src/lib/liveStops.ts hours) — livePartCategories, the key by
 * category (liveRoutineKey, liveRoutineKeyWords, liveRoutineBarWords) and a part's ink by its category's place (partInk) went. Each test
 * that held them is re-pointed in place to what took its place, dated; the made-up seven categories went with relabelled, their one use.
 * MYTIME-01 (2026-12-08): the day's title names no hours, and a key line is its TYPE and its percent of the stay's hours — the tail and minutesText's read went; each
 * test that held them is re-pointed in place, dated.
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
import { LiveStopsError, liveStopsOf, type LiveStop, type LiveStopPart, type LiveStopsAnswer } from '../liveStops'; // ACCTYPE-01 (2026-12-08): liveStopsOf, for C2's hand-made sheet — livePartCategories went, and livePartOf with relabelled, its one use here
import {
  LiveStopWordsError, liveHoursBarWords, liveHoursKeyWords, liveHoursWords, liveRowWhenWords, liveSectionWords, liveStopsAround, // MYTIME-01 (2026-12-08): LIVE_ROUTINE_TITLE_TAIL went · ACCTYPE-01 (2026-12-08): the day's words by account and TYPE, for liveRoutineBarWords, liveRoutineKey and liveRoutineKeyWords, which went
} from '../liveStopWords';
import { minutesText } from '../activities/products';
import { PLACE_JOIN } from '../wasHereWords';
import { JOIN, SECTION_WORDS } from '../tripPostPageWords';
import type { WasHereRow } from '../wasHere';
import type { TripCosts } from '../tripCosts';
import type { TripPost } from '../tripPosts';
import LiveStopView, { LIVE_STOP_ACCOUNT_INKS, LIVE_STOP_PART_INKS } from '@/components/trip/LiveStopView'; // ACCTYPE-01 (2026-12-08): and an account's ink by its slot
import TripPostView from '@/components/trip/TripPostView';
import { STAY, TRIP, TYPED, liveOf, onlyStop, readAtOf, sheetOf, type Plan } from './liveStopFixture'; // ACCTYPE-01 (2026-12-08): and the sheet itself, for C2's hand-made rows

Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const TYPED_VIEW = 'src/components/trip/TripPostView.tsx';
const PAGE_WORDS = 'src/lib/tripPostPageWords.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(join(process.cwd(), dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(process.cwd(), path)).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});
const thrown = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  return assert.fail('it was not refused');
};

const pageOf = (answer: LiveStopsAnswer, stop: LiveStop = answer.stops[0]): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const sectionOf = (page: string, id: string): string => {
  const at = page.indexOf(`<section id="${id}"`);
  assert.ok(at > -1, `the section ${id}`);
  return page.slice(at, page.indexOf('</section>', at) + '</section>'.length);
};
const routineOf = (page: string): string => sectionOf(page, 'live-routine');
/** The routine's bar: each segment's ink and its width. */
const barOf = (routine: string): [string, string][] => {
  const bar = /<div class="ts-post-bar" role="img" aria-label="[^"]*">([\s\S]*?)<\/div>/.exec(routine);
  assert.ok(bar !== null, 'the bar');
  return [...bar[1].matchAll(/<span class="ts-post-bar__part (ts-post-ink--[a-z]+)" style="flex-grow:(\d+)"><\/span>/g)].map((m) => [m[1], m[2]]);
};
const barWordsOf = (routine: string): string => {
  const m = /<div class="ts-post-bar" role="img" aria-label="([^"]*)">/.exec(routine);
  assert.ok(m !== null, 'the bar’s words');
  return m[1];
};
/** The routine's key: each item's dot ink and its words. */
const keyOf = (routine: string): [string, string][] => [...routine.matchAll(/<li class="ts-post-key__item"><span class="ts-post-dot (ts-post-ink--[a-z]+)" aria-hidden="true"><\/span>([^<]*)<\/li>/g)].map((m) => [m[1], m[2]]);
const titleOf = (section: string): string => {
  const m = /<h2 class="ts-post-section__title">([^<]*)<\/h2>/.exec(section);
  assert.ok(m !== null, 'the title');
  return m[1];
};
/** The cost split's rows: each row's dot ink and its name; and its bar's segments' inks. ACCTYPE-01 (2026-12-08): a row wears ts-live-split__row, its dot ts-live-split__dot, too. */
const splitRowsOf = (page: string): [string, string][] => [...sectionOf(page, 'live-costs').matchAll(/<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot (ts-post-ink--[a-z]+)" aria-hidden="true"><\/span><p class="ts-post-split__what"><span class="ts-post-split__name">([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]);
const splitBarOf = (page: string): string[] => {
  const bar = /<div class="ts-post-bar ts-post-bar--split" role="img" aria-label="[^"]*">([\s\S]*?)<\/div>/.exec(sectionOf(page, 'live-costs'));
  assert.ok(bar !== null, 'the split’s bar');
  return [...bar[1].matchAll(/class="ts-post-bar__part (ts-post-ink--[a-z]+)"/g)].map((m) => m[1]);
};
/** The day cards' dots, in the order the page draws the cards. */
const dayDotsOf = (page: string): string[] => [...page.matchAll(/<p class="ts-live-stop__when"><span class="ts-post-dot (ts-post-ink--[a-z]+)" aria-hidden="true"><\/span>/g)].map((m) => m[1]);
const ink = (name: string): string => `ts-post-ink--${name}`;

// ── THE MADE-UP STOPS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const READ_ON = '2027-03-07';
/** Port Lark's made-up day: Brunch and Dinner on Trip Meals, Outing and Night Out on Trip Outings — 180, 300, 180 and 180 minutes. */
const STANDARD = liveOf(TRIP);
/** One part, two categories: a walk at nine on two days — on Trip Meals one day and Trip Outings the next. */
const WALK = (id: string, day: string, account: string): Plan => ({ id, kind: 'Harbor Walk', account, day, start: '09:00', minutes: 60, dollars: 5 });
const TWO_IN_ONE = liveOf([STAY, WALK('walk-1', '2027-03-05', '9500'), WALK('walk-2', '2027-03-06', '9960')], READ_ON);
/** Seven parts on one day, an hour each. */
const SEVEN_PLANS: Plan[] = [STAY, ...([['07:00', 'Dawn Walk', '9960'], ['08:00', 'Breakfast', '9500'], ['10:00', 'Swim', '9960'], ['12:00', 'Lunch', '9500'], ['14:00', 'Gallery', '9960'], ['18:00', 'Supper', '9500'], ['21:00', 'Show', '9960']] as const)
  .map(([start, kind, account], i): Plan => ({ id: `seven-${i}`, kind, account, day: '2027-03-05', start, minutes: 60, dollars: 5 }))];
const SEVEN = liveOf(SEVEN_PLANS, READ_ON);
// ACCTYPE-01 (2026-12-08): SEVEN_CATEGORIES (seven made-up categories, one a part) and relabelled (a stop whose day rows hold the categories it gives each, by its part) stood here — the view drew a part by its rows' category, read at render; it draws the reader's hours now, and a TYPE wears its own ink, so neither has a use
/** Parts that hold these minutes, each its own kind — the rest of each part as the standard day's first. */
const partsOf = async (minutes: readonly number[]): Promise<LiveStopPart[]> => {
  const first = onlyStop(await STANDARD).parts[0];
  return minutes.map((m, i) => ({ ...first, kind: `Kind ${i + 1}`, label: `Kind ${i + 1}`, minutes: m }));
};

// ── C · A PART'S CATEGORY ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('C1 ACCTYPE-01 (2026-12-08): livePartCategories went — the reader names each account by the one category its rows hold, in its hours, its picks and its ledger, and places it by its slot; a part holds no category still (one category per part, in the parts’ order, asked by the view at render, until then)', async () => {
  const stop = onlyStop(await STANDARD);
  assert.deepEqual(stop.parts.map((part) => part.label), ['Brunch', 'Outing', 'Dinner', 'Night Out'], 'the parts stay in the answer');
  assert.deepEqual(stop.hours.map((account) => account.category), ['Trip Meals', 'Trip Outings']);
  assert.deepEqual(stop.ledger.map((account) => [account.slot, account.category]), [[0, 'Trip Flights'], [1, 'Trip Lodging'], [2, 'Trip Rides'], [3, 'Trip Meals'], [4, 'Trip Outings']]);
  for (const account of stop.hours) {
    const kinds = account.types.map((type) => type.kind);
    const rows = stop.days.flatMap((day) => day.rows).filter((row) => kinds.includes(row.kind));
    assert.ok(rows.length > 1 && rows.every((row) => row.category === account.category), `${account.category}: every day row of its types holds it`);
  }
  assert.deepEqual(srcFiles().filter((file) => /\blivePartCategories\b/.test(code(file))), [], 'gone: no code under src names it');
  assert.deepEqual(Object.keys(stop.parts[0]), ['kind', 'start', 'end', 'minutes', 'places', 'filled', 'budgetCents', 'spentCents', 'eachCents', 'label'], 'a part holds no category: its facts are as they were');
});

test('C2 ACCTYPE-01 (2026-12-08): an account whose rows hold two categories, none, or none beside one, is refused by name — naming what its rows hold, never its code; a part whose rows are on two accounts is no refusal now, each account its own (a part of two categories was refused, and the page with it, until then)', async () => {
  const two = await TWO_IN_ONE;
  const stop = onlyStop(two);
  assert.deepEqual(stop.parts.map((part) => part.label), ['Harbor Walk'], 'one part: one kind, one start, one end');
  assert.deepEqual(stop.hours.map((account) => [account.category, account.types.map((type) => type.kind)]), [['Trip Meals', ['Harbor Walk']], ['Trip Outings', ['Harbor Walk']]], 'the walk on two accounts: two accounts, each its one category');
  assert.ok(routineOf(pageOf(two)).includes('<p class="ts-live-key__account">Trip Meals</p>'), 'and the page draws');
  // built by hand from the fixture's pieces — the fixture's chart names each account once, so the sheet's own rows are taken and one row's category name changed
  const sheet = await sheetOf([STAY, WALK('walk-1', '2027-03-05', '9500'), WALK('walk-2', '2027-03-06', '9500')], READ_ON);
  const walks = sheet.filter((row) => row.segments !== null && row.segments.category === '9500');
  assert.equal(walks.length, 2, 'the two walks, on one account');
  const named = (names: readonly (string | null)[]) => sheet.map((row) => { const at = walks.indexOf(row); return at === -1 ? row : { ...row, coa: row.coa === null ? assert.fail('a row on an account names it') : { ...row.coa, name: names[at] } }; });
  const refusal = (names: readonly (string | null)[]): string => { const error = thrown(() => liveStopsOf(named(names), TYPED, { today: READ_ON, readAt: readAtOf(READ_ON) })); assert.ok(error instanceof LiveStopsError, String(error)); return error.message; };
  assert.equal(refusal(['Trip Meals', 'Trip Snacks']), 'liveStopsOf: an account\'s rows hold more than one category — they hold ["Trip Meals","Trip Snacks"]');
  assert.equal(refusal([null, null]), 'liveStopsOf: an account\'s rows hold no category — they hold [null]');
  assert.equal(refusal([null, 'Trip Meals']), 'liveStopsOf: an account\'s rows hold more than one category — they hold [null,"Trip Meals"]');
  for (const words of [refusal(['Trip Meals', 'Trip Snacks']), refusal([null, null])]) assert.doesNotMatch(words, /\b9\d{3}\b/, 'never its code');
});

// ── W · THE WORDS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 the day’s title: ACCTYPE-01 (2026-12-08): an average day’s hours, to the nearest whole hour, half up — under 30 minutes, the minutes themselves — then the typed post’s tail; 780 minutes, 60, 750, 30, 29 (its parts’ minutes summed, unrounded, until then); the tail typed once, and the typed post’s own title as it was (MYTIME-01 (2026-12-08): "How I spend my time." whatever the hours — no hour count, no tail)', async () => {
  const title = async (minutes: readonly number[]): Promise<string> => liveSectionWords('routine', { parts: await partsOf(minutes), hours: [{ category: 'Trip Meals', types: minutes.map((m, i) => ({ kind: `Kind ${i + 1}`, minutes: m, percent: Math.round((m * 100) / minutes.reduce((sum, n) => sum + n, 0)) })) }], state: 'next' }).title; // MYTIME-01 (2026-12-08): each type its percent of the stay's hours · ACCTYPE-01 (2026-12-08): the title reads the hours, by account and TYPE; the parts alone until then
  assert.equal(await title([480, 300]), 'How I spend my time.'); // MYTIME-01 (2026-12-08): '13 hours. Intentionally spent.' until then
  assert.equal(await title([60]), 'How I spend my time.'); // MYTIME-01 (2026-12-08): '1 hour. Intentionally spent.' until then
  assert.equal(await title([450, 300]), 'How I spend my time.', '12 hours 30 minutes: no hour count'); // MYTIME-01 (2026-12-08): '13 hours. Intentionally spent.', half up, until then // ACCTYPE-01 (2026-12-08): '12 hours 30 minutes. Intentionally spent.' until then
  assert.equal(await title([30]), 'How I spend my time.', 'half an hour: no hour count'); // MYTIME-01 (2026-12-08): '1 hour. Intentionally spent.', half up, until then // ACCTYPE-01 (2026-12-08): '30 minutes. Intentionally spent.' until then
  assert.equal(await title([29]), 'How I spend my time.', 'under 30 minutes: no minute count'); // MYTIME-01 (2026-12-08): '29 minutes. Intentionally spent.' until then // ACCTYPE-01 (2026-12-08)
  assert.equal(liveSectionWords('routine', onlyStop(await STANDARD)).title, 'How I spend my time.', 'the standard day: 840 minutes'); // MYTIME-01 (2026-12-08): '14 hours. Intentionally spent.' until then
  assert.equal(count(code(WORDS), 'LIVE_ROUTINE_TITLE_TAIL'), 0, 'the tail is gone from the live words'); // MYTIME-01 (2026-12-08): LIVE_ROUTINE_TITLE_TAIL, 'Intentionally spent.', until then
  assert.deepEqual([count(code(WORDS), "'Intentionally spent.'"), count(code(WORDS), "'How I spend my time.'")], [0, 1], 'the tail typed nowhere in the live words; the title once'); // MYTIME-01 (2026-12-08): the tail typed once there until then
  assert.equal(count(code(VIEW), 'Intentionally'), 0, 'not in the view');
  assert.equal(SECTION_WORDS.routine.title, '24 hours. Intentionally spent.', 'the typed post’s own title, as it was');
  assert.ok(SECTION_WORDS.routine.title.endsWith(' Intentionally spent.'), 'the tail is the typed post’s, as it was'); // MYTIME-01 (2026-12-08): read through LIVE_ROUTINE_TITLE_TAIL until then
  assert.ok(comments(WORDS).includes("MYTIME-01 (2026-12-08): LIVE_ROUTINE_TITLE_TAIL ('Intentionally spent.', the typed post's own tail of its routine title) stood"), 'its dated note names the typed post’s own tail'); // MYTIME-01 (2026-12-08): the tail's doc, "(src/lib/tripPostPageWords.ts SECTION_WORDS.routine.title, '24 hours. Intentionally spent.', which does not change)", until then
});

test('W2 no day that holds hours keeps the count title (ACCTYPE-01, 2026-12-08: parts that hold no minutes, until then); a stop with no part has no such heading, refused by name — two states, neither standing in for the other', async () => {
  assert.equal(liveSectionWords('routine', { parts: await partsOf([0, 0, 0, 0]), hours: [], state: 'next' }).title, 'Four things a day.');
  assert.equal(liveSectionWords('routine', { parts: await partsOf([0]), hours: [], state: 'next' }).title, 'One thing a day.');
  assert.ok(thrown(() => liveSectionWords('routine', { parts: [], hours: [], state: 'next' })) instanceof LiveStopWordsError, 'no part: refused by name');
  const body = code(WORDS).slice(code(WORDS).indexOf("case 'routine': {"), code(WORDS).indexOf("case 'picks':"));
  assert.ok(body.includes('const timed = stop.hours.some((account) => account.types.some((type) => type.minutes > 0));') && body.includes('const title = timed ? LIVE_TIME_TITLE : `${capitalised(liveCountWords(things))} ${things === 1 ? \'thing\' : \'things\'} a day.`;'), 'the two states, by whether any type holds minutes'); // MYTIME-01 (2026-12-08): liveDayMinutes(stop.hours) and the hours title when it was above 0 until then // ACCTYPE-01 (2026-12-08): the hours' minutes, rounded to the hour; the parts' minutes summed — liveHoursWords(minutes) — until then
  assert.doesNotMatch(body, /\bcatch\b|\?\?/, 'nothing caught, nothing stands in');
});

test('W3 liveHoursWords: hours and minutes in words — "13 hours" · "1 hour" · "12 hours 30 minutes" · "1 hour 1 minute" · "30 minutes"; 0, a negative and a fraction refused by name', () => {
  assert.deepEqual([780, 60, 750, 61, 30, 1, 120].map(liveHoursWords), ['13 hours', '1 hour', '12 hours 30 minutes', '1 hour 1 minute', '30 minutes', '1 minute', '2 hours']);
  for (const bad of [0, -60, 90.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const error = thrown(() => liveHoursWords(bad));
    assert.ok(error instanceof LiveStopWordsError && error.message === `liveHoursWords: ${String(bad)} is not a whole number of minutes above 0`, `${bad}: refused by name`);
  }
});

test('W4 ACCTYPE-01 (2026-12-08): the key is the reader’s hours — each account once, in its slot, its types each with its minutes a day (MYTIME-01 (2026-12-08): and its percent); the standard day’s accounts hold 360 and 480 minutes, as the key by category summed them (liveRoutineKey — each category once in the order the parts first held it, its parts’ minutes summed — until then; it went)', async () => {
  const standard = onlyStop(await STANDARD);
  assert.deepEqual(standard.hours, [{ category: 'Trip Meals', types: [{ kind: 'Brunch', minutes: 180, percent: 21 }, { kind: 'Dinner', minutes: 180, percent: 21 }] }, { category: 'Trip Outings', types: [{ kind: 'Outing', minutes: 300, percent: 36 }, { kind: 'Night Out', minutes: 180, percent: 21 }] }], 'the standard day: Brunch and Dinner, Outing and Night Out'); // MYTIME-01 (2026-12-08): each its percent, half up
  assert.deepEqual(standard.hours.map((account) => [account.category, account.types.reduce((sum, type) => sum + type.minutes, 0)]), [['Trip Meals', 360], ['Trip Outings', 480]], 'each account’s types, summed, as the key by category held them');
  assert.deepEqual(srcFiles().filter((file) => /\bliveRoutineKey\b/.test(code(file))), [], 'gone: no code under src names it');
});

test('W5 a key line’s words: ACCTYPE-01 (2026-12-08): its TYPE, JOIN, its minutes a day as the activity cards write them (its category, until then) — minutesText reused, not rebuilt; the bar’s words the key’s lines joined, every account’s in turn; a part’s key line gone, a day row’s when-line as it was (MYTIME-01 (2026-12-08): its TYPE, JOIN, its percent of the stay’s hours — minutesText read no more)', () => {
  assert.deepEqual([liveHoursKeyWords({ kind: 'Outing', minutes: 420, percent: 76 }), liveHoursKeyWords({ kind: 'Brunch', minutes: 90, percent: 16 }), liveHoursKeyWords({ kind: 'Nap', minutes: 45, percent: 8 })], [`Outing${JOIN}76%`, `Brunch${JOIN}16%`, `Nap${JOIN}8%`]); // MYTIME-01 (2026-12-08): 420, 90 and 45 of their 555 minutes, half up — `Outing · 7h`, `Brunch · 1h 30m`, `Nap · 45m` until then // ACCTYPE-01 (2026-12-08): liveRoutineKeyWords of a category's line until then
  assert.deepEqual([minutesText(420), minutesText(90), minutesText(45)], ['7h', '1h 30m', '45m'], 'the activity cards’ own words');
  const words = code(WORDS);
  assert.equal(count(words, "import { minutesText } from './activities/products';"), 0, 'read no more: a key line says a percent'); // MYTIME-01 (2026-12-08): 1, 'read from its one home', until then
  assert.doesNotMatch(words, /(function|const)\s+minutesText\b/, 'no copy of it');
  assert.ok(words.includes('  return `${type.kind}${JOIN}${livePercentWords(type.percent, type.minutes)}`;'), 'a line’s words'); // MYTIME-01 (2026-12-08): '  return `${type.kind}${JOIN}${minutesText(type.minutes)}`;' until then // ACCTYPE-01 (2026-12-08): '  return `${line.category}${JOIN}${minutesText(line.minutes)}`;' until then
  const hours = [{ category: 'Trip Outings', types: [{ kind: 'Outing', minutes: 105, percent: 47 }] }, { category: 'Trip Meals', types: [{ kind: 'Brunch', minutes: 60, percent: 27 }, { kind: 'Dinner', minutes: 60, percent: 27 }] }]; // MYTIME-01 (2026-12-08): each its percent of the 225 minutes, half up
  assert.equal(liveHoursBarWords(hours), `Outing${JOIN}47%${PLACE_JOIN}Brunch${JOIN}27%${PLACE_JOIN}Dinner${JOIN}27%`); // MYTIME-01 (2026-12-08): `Outing · 1h 45m, Brunch · 1h, Dinner · 1h` until then // ACCTYPE-01 (2026-12-08): liveRoutineBarWords of the key by category until then
  assert.ok(words.includes('  return hours.flatMap((account) => account.types.map(liveHoursKeyWords)).join(PLACE_JOIN);'), 'joined as the parts’ lines were'); // ACCTYPE-01 (2026-12-08): '  return key.map(liveRoutineKeyWords).join(PLACE_JOIN);' until then
  assert.deepEqual(srcFiles().filter((file) => /\b(?:livePartKeyWords|liveRoutineKeyWords|liveRoutineBarWords)\b/.test(code(file))), [], 'a part’s key line is gone, and the key by category’s two: no file under src names them');
  assert.equal(liveRowWhenWords({ items: null, kind: 'Dawn Walk', start: '07:00', end: '08:00' }), `Dawn Walk${JOIN}7–8am`, 'withSpan stays: a day row’s when-line reads it');
  assert.match(comments(WORDS), /\*\s+LIVE_TIME_TITLE · LIVE_TIME_INTRO · livePercentWords · liveHoursKeyWords · liveHoursBarWords · liveHoursWords\s+the day's title/, 'the header list says what each new name does'); // MYTIME-01 (2026-12-08): '… liveHoursWords · LIVE_ROUTINE_TITLE_TAIL · liveDayMinutes · liveHoursKeyWords · liveHoursBarWords' until then // ACCTYPE-01 (2026-12-08): '… · liveRoutineKey · liveRoutineKeyWords · liveRoutineBarWords' until then
});

// ── V · THE DRAWN PAGE ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('V1 the routine section’s title: its hours and the typed post’s tail (MYTIME-01 (2026-12-08): "How I spend my time.", no hours)', async () => {
  const routine = routineOf(pageOf(await STANDARD));
  assert.equal(titleOf(routine), 'How I spend my time.'); // MYTIME-01 (2026-12-08): '14 hours. Intentionally spent.' until then
  // STOPPAGE-01 (2026-12-21): 'its small heading as it was' went — the view draws no section's small heading now (LiveStopView.tsx :105, BLOG-LIVE-01's line, which DAYBAR-01 never changed): removed, not re-pointed (PINS-01)
});

test('V2 the bar: ACCTYPE-01 (2026-12-08): a block for each TYPE with minutes a day, every account’s in turn, each as wide as its minutes a day and wearing its own ink by its place among the day’s types (a part in its category’s ink, until then); its words the key’s lines', async () => {
  const stop = onlyStop(await STANDARD);
  const routine = routineOf(pageOf(await STANDARD));
  assert.deepEqual(barOf(routine), [[ink('meals'), '180'], [ink('activity'), '180'], [ink('focus'), '300'], [ink('sleep'), '180']]); // ACCTYPE-01 (2026-12-08): [meals 180, activity 300, meals 180, activity 180], the parts by category, until then
  assert.deepEqual(stop.hours.flatMap((account) => account.types.map((type) => String(type.minutes))), barOf(routine).map(([, width]) => width), 'as wide as its minutes a day');
  assert.equal(barWordsOf(routine), `Brunch${JOIN}21%${PLACE_JOIN}Dinner${JOIN}21%${PLACE_JOIN}Outing${JOIN}36%${PLACE_JOIN}Night Out${JOIN}21%`); // MYTIME-01 (2026-12-08): each TYPE's percent — 3h, 3h, 5h, 3h until then // ACCTYPE-01 (2026-12-08): Trip Meals · 6h, Trip Outings · 8h until then
  assert.equal(barWordsOf(routine), liveHoursBarWords(stop.hours));
});

test('V3 the key: ACCTYPE-01 (2026-12-08): under each account’s name, one item per TYPE — its dot its ink, its words its TYPE and its minutes a day (one item per category, its category’s ink, until then)', async () => {
  const standard = routineOf(pageOf(await STANDARD));
  assert.deepEqual(keyOf(standard), [[ink('meals'), `Brunch${JOIN}21%`], [ink('activity'), `Dinner${JOIN}21%`], [ink('focus'), `Outing${JOIN}36%`], [ink('sleep'), `Night Out${JOIN}21%`]]); // MYTIME-01 (2026-12-08): its percent — 3h, 3h, 5h, 3h until then
  assert.deepEqual([...standard.matchAll(/<p class="ts-live-key__account">([^<]*)<\/p>/g)].map((m) => m[1]), ['Trip Meals', 'Trip Outings'], 'each account’s name over its types');
  // a type whose rows hold no minutes is not keyed, and is not on the bar
  const noon: Plan[] = [STAY, { id: 'nap', kind: 'Nap', account: '9960', day: '2027-03-05', start: '13:00', minutes: null, dollars: 5 }, { id: 'lunch', kind: 'Lunch', account: '9500', day: '2027-03-05', start: '12:00', minutes: 60, dollars: 5 }];
  const routine = routineOf(pageOf(await liveOf(noon, READ_ON)));
  assert.deepEqual(keyOf(routine), [[ink('meals'), `Lunch${JOIN}100%`]], 'the nap holds no minutes, and its account none with it'); // MYTIME-01 (2026-12-08): the whole of the hours — `Lunch · 1h` until then // ACCTYPE-01 (2026-12-08): `Trip Meals · 1h`, the nap's category holding none, until then
  assert.deepEqual(barOf(routine), [[ink('meals'), '60']]);
  assert.equal(titleOf(routine), 'How I spend my time.'); // MYTIME-01 (2026-12-08): '1 hour. Intentionally spent.' until then
});

test('V4 ACCTYPE-01 (2026-12-08): each TYPE wears its own ink — on the bar and the key, the same on both; the cost split’s rows by account, each in its slot’s ink (two parts of one category wore one ink on the bar, the key and the split’s part rows until then); the days draw no dot (DAYS-03, 2026-12-07: and on the day cards’ dots until then — the cards are gone)', async () => {
  const answer = await STANDARD;
  const page = pageOf(answer);
  const TYPES = ['meals', 'activity', 'focus', 'sleep'].map(ink);
  assert.deepEqual(barOf(routineOf(page)).map(([dot]) => dot), TYPES, 'the bar');
  assert.deepEqual(keyOf(routineOf(page)).map(([dot]) => dot), TYPES, 'the key');
  assert.deepEqual(splitRowsOf(page), [[ink('flight'), 'Trip Flights'], [ink('stay'), 'Trip Lodging'], [ink('entertainment'), 'Trip Rides'], [ink('meals'), 'Trip Meals'], [ink('sleep'), 'Trip Outings']], 'the cost split’s rows, by account'); // ACCTYPE-01 (2026-12-08): its part rows, [meals Brunch, activity Outing, meals Dinner, activity Night Out], until then
  assert.deepEqual(splitBarOf(page), [...LIVE_STOP_ACCOUNT_INKS].map(ink), 'and the split’s bar, an account a block in its slot’s ink');
  assert.deepEqual(dayDotsOf(page), [], 'no day card, and no dot on one'); // DAYS-03 (2026-12-07): each day card's dot, its part's category's ink, until then
});

test('V5 ACCTYPE-01 (2026-12-08): a seventh TYPE wears the first ink again — on the bar and the key (a seventh category, the seven made up by relabelling each part’s rows, until then)', async () => {
  const routine = routineOf(pageOf(await SEVEN));
  const inks = ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto', 'meals'].map(ink);
  assert.deepEqual([...LIVE_STOP_PART_INKS], ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto'], 'the six inks, in their order');
  assert.deepEqual(barOf(routine), inks.map((dot) => [dot, '60']));
  assert.deepEqual(keyOf(routine), ['Breakfast', 'Lunch', 'Supper', 'Dawn Walk', 'Swim', 'Gallery', 'Show'].map((kind, i) => [inks[i], `${kind}${JOIN}14%`]), 'the meals’ three, then the outings’ four, each in its own ink'); // MYTIME-01 (2026-12-08): each 60 of the 420 minutes, 14% — '1h' each until then
  assert.equal(titleOf(routine), 'How I spend my time.'); // MYTIME-01 (2026-12-08): '7 hours. Intentionally spent.' until then
});

test('V6 the view: ACCTYPE-01 (2026-12-08): a TYPE’s ink by its place among the day’s types, the key and the bar from the reader’s hours, the bar’s words liveHoursBarWords (a part’s ink by its category’s place, the key by liveRoutineKey, until then); no word typed; LIVE_STOP_PART_INKS says the seventh wears the first again', () => {
  const view = code(VIEW);
  assert.ok(view.includes('  const dayTypes = stop.hours.flatMap((account) => account.types).map((type, at) => ({ type, ink: inkClass(LIVE_STOP_PART_INKS[at % LIVE_STOP_PART_INKS.length]) }));'), 'the one rule: a type’s place among the day’s types');
  assert.doesNotMatch(view, /\bpartInk\b|\blivePartCategories\b|\bliveRoutineKey\b/, 'a part’s ink by its category, and the key by category, are gone');
  assert.ok(view.includes('aria-label={liveHoursBarWords(stop.hours)}'));
  assert.ok(view.includes('{account.types.map((one, i) => <li key={i} className="ts-post-key__item"><span className={`ts-post-dot ${one.ink}`} aria-hidden="true" />{liveHoursKeyWords(one.type)}</li>)}'));
  assert.doesNotMatch(view, /Intentionally|livePartKeyWords|liveHoursWords|minutesText/, 'the view words nothing itself');
  const said = comments(VIEW);
  assert.ok(said.includes('the seventh wearing the first again; the port\'s own classes, as colours only.'), 'LIVE_STOP_PART_INKS says it'); // ACCTYPE-01 (2026-12-08): '… the seventh category wears the first again. By a part's own place among the parts until then.' until then; partInk, gone, said it too
  assert.match(said, /the day he aims for — MYTIME-01 \(2026-12-08\): its title, "How I spend my time\.", and its own line, no hour count \(ACCTYPE-01, 2026-12-08: an average day's hours/, 'the header’s day line, dated'); // PASTLIVE-01 (2026-12-08): the header's :13 re-said in place, the title MYTIME-01 gave it; /the day he aims for — ACCTYPE-01 \(2026-12-08\): its title, an average day's hours/ until then // ACCTYPE-01 (2026-12-08): /… DAYBAR-01 \(2026-12-07\): its title, its hours/ until then
});

// ── T · THE TYPED POST ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A made-up typed stop, written up, with a day of 24 hours in four blocks. */
const GULL_BAY: WasHereRow = { id: 'gull-bay-2027-02', city: 'Gull Bay', country: 'Lowland', countryCode: 'LL', start: '2027-02-01', end: '2027-02-10', experienceId: null, line: null, image: null, writtenOn: '2027-02-20', did: [], learned: [], events: [] };
const GULL_COSTS: TripCosts = { stopId: GULL_BAY.id, stay: { kind: 'paid', name: 'Gull Inn', amountCents: 27000 }, moto: { kind: 'none' }, flightIn: { kind: 'none' } };
const GULL_POST: TripPost = {
  stopId: GULL_BAY.id, title: 'Nine days in Gull Bay.', dek: 'A bay, an inn and a long walk.', short: [{ label: 'Best day', value: 'the walk' }], lessons: [{ lead: 'Walk early.', rest: 'The tide turns.' }],
  costs: [], costNote: 'From the log.', weeks: [{ title: 'Arriving', days: [{ date: '2027-02-01', story: 'Found the inn.', chips: [] }] }], picks: [{ heading: 'Food', items: ['Bay chowder'] }], writtenOn: '2027-02-20',
  routine: { blocks: [{ kind: 'sleep', hours: 8 }, { kind: 'meals', hours: 2 }, { kind: 'activity', hours: 6 }, { kind: 'focus', hours: 8 }], cards: [{ label: 'The focus', title: 'Write the bay guide', text: 'Mornings at the inn.' }, { label: 'The life', title: 'Slow walks', text: 'The bay at dusk.' }] }, feature: null,
};

test('T1 the typed post’s day section is drawn byte for byte as main (cd53fc6a) draws it: its view and its words as main holds them, and nothing of DAYBAR-01 reaches them (BLOG-02, 2026-12-20: its view — TripPostView.tsx, a file this step never changed — no longer held whole)', () => {
  const page = renderToStaticMarkup(React.createElement(TripPostView, { row: GULL_BAY, costs: GULL_COSTS, post: GULL_POST, event: null, stop: 1, motoDays: null, around: { before: null, after: null } }));
  const section = sectionOf(page, 'post-routine');
  assert.equal(titleOf(section), '24 hours. Intentionally spent.');
  assert.deepEqual([sha256(section), section.length], ['0f15436569721d348bc8b7a10bbae39012569c63e6e256dc307ddad3b3ba203a', 1784], 'the section, as main draws it');
  // BLOG-02 (2026-12-20): TripPostView.tsx by its length and hash, as main held it — a file DAYBAR-01 never changed, so removed, not re-pointed (PINS-01)
  const wordsRest = whole(PAGE_WORDS).split('\n').filter((_, i) => ![20, 31, 318, 319, 323].includes(i)).join('\n'); assert.deepEqual([wordsRest.length, sha256(wordsRest)], [18864, 'b6546ab676f45c843d2c41f3d7d4ec10f5b1730e225579b552d9d38002fa4d41'], 'its words as main holds them, but the five lines FOOTER-03 re-said in place'); // FOOTER-03 (2026-12-09): :21, :32, :319, :320 and :324 — the stops around a typed page, built here once the footer's list takes the read's cards — set aside; main (ead891af) reads the same without them. The file whole, [19427, 'c0b787d83c8207f098822708be37bbe0bd7948f4488caf1bb0df5d80385cb0f1'], until then
  assert.deepEqual(closureOf([TYPED_VIEW]).files.filter((file) => [READER, WORDS, VIEW].includes(file)), [], 'nothing DAYBAR-01 touches is in its reach');
});
