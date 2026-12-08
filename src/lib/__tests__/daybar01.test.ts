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
import { LiveStopsError, livePartCategories, livePartOf, type LiveStop, type LiveStopPart, type LiveStopsAnswer } from '../liveStops';
import {
  LIVE_ROUTINE_TITLE_TAIL, LiveStopWordsError, liveHoursWords, liveRoutineBarWords, liveRoutineKey, liveRoutineKeyWords, liveRowWhenWords, liveSectionWords, liveStopsAround,
} from '../liveStopWords';
import { minutesText } from '../activities/products';
import { PLACE_JOIN } from '../wasHereWords';
import { JOIN, SECTION_WORDS } from '../tripPostPageWords';
import type { WasHereRow } from '../wasHere';
import type { TripCosts } from '../tripCosts';
import type { TripPost } from '../tripPosts';
import LiveStopView, { LIVE_STOP_PART_INKS } from '@/components/trip/LiveStopView';
import TripPostView from '@/components/trip/TripPostView';
import { STAY, TRIP, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';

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

const pageOf = (answer: LiveStopsAnswer, stop: LiveStop = answer.stops[0]): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null } })); // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones)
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
/** The cost split's rows: each row's dot ink and its name; and its bar's segments' inks. */
const splitRowsOf = (page: string): [string, string][] => [...sectionOf(page, 'live-costs').matchAll(/<div class="ts-post-split__row"><span class="ts-post-dot (ts-post-ink--[a-z]+)" aria-hidden="true"><\/span><p class="ts-post-split__what"><span class="ts-post-split__name">([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]);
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
/** Seven made-up categories, one for each of the seven parts. */
const SEVEN_CATEGORIES = ['Trip Walks', 'Trip Breakfasts', 'Trip Swims', 'Trip Lunches', 'Trip Galleries', 'Trip Suppers', 'Trip Shows'];
/** A stop whose rows hold the categories `of` gives each row, by its part. */
const relabelled = (stop: LiveStop, of: (part: number, row: number) => string | null): LiveStop => {
  let n = 0;
  return { ...stop, days: stop.days.map((day) => ({ ...day, rows: day.rows.map((row) => ({ ...row, category: of(livePartOf(stop.parts, row), n++) })) })) };
};
/** Parts that hold these minutes, each its own kind — the rest of each part as the standard day's first. */
const partsOf = async (minutes: readonly number[]): Promise<LiveStopPart[]> => {
  const first = onlyStop(await STANDARD).parts[0];
  return minutes.map((m, i) => ({ ...first, kind: `Kind ${i + 1}`, label: `Kind ${i + 1}`, minutes: m }));
};

// ── C · A PART'S CATEGORY ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('C1 livePartCategories: one category per part, in the parts’ order — the one every row of the part holds; it reads nothing but its argument, the reader and the loader never call it, and a part’s facts do not change', async () => {
  const stop = onlyStop(await STANDARD);
  assert.deepEqual(stop.parts.map((part) => part.label), ['Brunch', 'Outing', 'Dinner', 'Night Out']);
  assert.deepEqual(livePartCategories(stop), ['Trip Meals', 'Trip Outings', 'Trip Meals', 'Trip Outings']);
  for (const [at, category] of livePartCategories(stop).entries()) {
    const rows = stop.days.flatMap((day) => day.rows).filter((row) => livePartOf(stop.parts, row) === at);
    assert.ok(rows.length > 1 && rows.every((row) => row.category === category), `${stop.parts[at].label}: every row holds ${category}`);
  }
  assert.deepEqual(livePartCategories({ parts: stop.parts, days: stop.days }), livePartCategories(stop), 'its argument alone');
  const before = JSON.stringify(stop);
  livePartCategories(stop);
  assert.equal(JSON.stringify(stop), before, 'nothing of the stop is changed');
  const reader = code(READER);
  const at = reader.indexOf('export function livePartCategories(');
  assert.ok(at > reader.indexOf('export function livePartOf('), 'directly after livePartOf');
  const body = reader.slice(at, reader.indexOf('\n}\n', at));
  assert.doesNotMatch(body, /Date|await|fetch|prisma|process\./, 'no clock, no read');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('livePartCategories(')).sort(), [VIEW, READER], 'asked by the view alone');
  assert.equal(count(reader, 'livePartCategories('), 1, 'the reader defines it and never calls it');
  assert.deepEqual(Object.keys(stop.parts[0]), ['kind', 'start', 'end', 'minutes', 'places', 'filled', 'budgetCents', 'spentCents', 'eachCents', 'label'], 'a part holds no category: the reader’s answer is as it was');
});

test('C2 a part whose rows hold two categories, none, or none beside one, is refused by name — naming the part and what its rows hold; the page with it', async () => {
  const two = await TWO_IN_ONE;
  const stop = onlyStop(two);
  assert.deepEqual(stop.parts.map((part) => part.label), ['Harbor Walk'], 'one part: one kind, one start, one end');
  const words = 'livePartCategories: the part "Harbor Walk" holds more than one category — its rows hold ["Trip Meals","Trip Outings"]';
  const refused = thrown(() => livePartCategories(stop));
  assert.ok(refused instanceof LiveStopsError && refused.message === words, String(refused));
  const page = thrown(() => pageOf(two));
  assert.ok(page instanceof LiveStopsError && page.message === words, 'the page stops, naming the part');
  const standard = onlyStop(await STANDARD);
  const none = thrown(() => livePartCategories(relabelled(standard, (part) => (part === 0 ? null : 'Trip Outings'))));
  assert.ok(none instanceof LiveStopsError && none.message === 'livePartCategories: the part "Brunch" holds no category — its rows hold [null]', String(none));
  let first = true;
  const mixed = thrown(() => livePartCategories(relabelled(standard, (part) => {
    if (part !== 0) return 'Trip Outings';
    const category = first ? null : 'Trip Meals';
    first = false;
    return category;
  })));
  assert.ok(mixed instanceof LiveStopsError && mixed.message === 'livePartCategories: the part "Brunch" holds more than one category — its rows hold [null,"Trip Meals"]', String(mixed));
});

// ── W · THE WORDS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 the day’s title: its parts’ minutes summed, in hours and minutes, then the typed post’s tail — 780 minutes, 60, 750, 30; the tail typed once, and the typed post’s own title as it was', async () => {
  const title = async (minutes: readonly number[]): Promise<string> => liveSectionWords('routine', { parts: await partsOf(minutes), state: 'next' }).title;
  assert.equal(await title([480, 300]), '13 hours. Intentionally spent.');
  assert.equal(await title([60]), '1 hour. Intentionally spent.');
  assert.equal(await title([450, 300]), '12 hours 30 minutes. Intentionally spent.');
  assert.equal(await title([30]), '30 minutes. Intentionally spent.');
  assert.equal(await title([0, 30, 0]), '30 minutes. Intentionally spent.', 'a part with no minutes adds nothing');
  assert.equal(liveSectionWords('routine', onlyStop(await STANDARD)).title, '14 hours. Intentionally spent.', 'the standard day: 840 minutes');
  assert.equal(LIVE_ROUTINE_TITLE_TAIL, 'Intentionally spent.');
  assert.equal(count(code(WORDS), "'Intentionally spent.'"), 1, 'typed once, in the live words');
  assert.equal(count(code(VIEW), 'Intentionally'), 0, 'not in the view');
  assert.equal(SECTION_WORDS.routine.title, '24 hours. Intentionally spent.', 'the typed post’s own title, as it was');
  assert.ok(SECTION_WORDS.routine.title.endsWith(` ${LIVE_ROUTINE_TITLE_TAIL}`), 'the tail is the typed post’s');
  assert.ok(comments(WORDS).includes("(src/lib/tripPostPageWords.ts SECTION_WORDS.routine.title, '24 hours.\n * Intentionally spent.', which does not change)"), 'its comment names the typed post’s own title');
});

test('W2 parts that hold no minutes keep the count title; a stop with no part has no such heading, refused by name — two states, neither standing in for the other', async () => {
  assert.equal(liveSectionWords('routine', { parts: await partsOf([0, 0, 0, 0]), state: 'next' }).title, 'Four things a day.');
  assert.equal(liveSectionWords('routine', { parts: await partsOf([0]), state: 'next' }).title, 'One thing a day.');
  assert.ok(thrown(() => liveSectionWords('routine', { parts: [], state: 'next' })) instanceof LiveStopWordsError, 'no part: refused by name');
  const body = code(WORDS).slice(code(WORDS).indexOf("case 'routine': {"), code(WORDS).indexOf("case 'picks':"));
  assert.ok(body.includes('const title = minutes > 0 ? `${liveHoursWords(minutes)}. ${LIVE_ROUTINE_TITLE_TAIL}` : `${capitalised(liveCountWords(things))} ${things === 1 ? \'thing\' : \'things\'} a day.`;'), 'the two states, by the minutes alone');
  assert.doesNotMatch(body, /\bcatch\b|\?\?/, 'nothing caught, nothing stands in');
});

test('W3 liveHoursWords: hours and minutes in words — "13 hours" · "1 hour" · "12 hours 30 minutes" · "1 hour 1 minute" · "30 minutes"; 0, a negative and a fraction refused by name', () => {
  assert.deepEqual([780, 60, 750, 61, 30, 1, 120].map(liveHoursWords), ['13 hours', '1 hour', '12 hours 30 minutes', '1 hour 1 minute', '30 minutes', '1 minute', '2 hours']);
  for (const bad of [0, -60, 90.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const error = thrown(() => liveHoursWords(bad));
    assert.ok(error instanceof LiveStopWordsError && error.message === `liveHoursWords: ${String(bad)} is not a whole number of minutes above 0`, `${bad}: refused by name`);
  }
});

test('W4 the key: each category once, in the order the parts first hold it, its parts’ minutes summed; a part with no minutes adds nothing, and a category whose parts hold none is not keyed; pure; a list that is not one per part is refused by name', async () => {
  const parts = await partsOf([60, 0, 90, 45, 30, 0]);
  const categories = ['Trip Outings', 'Trip Rests', 'Trip Meals', 'Trip Outings', 'Trip Meals', 'Trip Naps'];
  const before = JSON.stringify([parts, categories]);
  assert.deepEqual(liveRoutineKey(parts, categories), [{ category: 'Trip Outings', minutes: 105 }, { category: 'Trip Meals', minutes: 120 }]);
  assert.equal(JSON.stringify([parts, categories]), before, 'nothing handed is changed');
  const standard = onlyStop(await STANDARD);
  assert.deepEqual(liveRoutineKey(standard.parts, livePartCategories(standard)), [{ category: 'Trip Meals', minutes: 360 }, { category: 'Trip Outings', minutes: 480 }], 'the standard day: Brunch and Dinner, Outing and Night Out');
  assert.deepEqual(liveRoutineKey(await partsOf([0, 0]), ['Trip Naps', 'Trip Rests']), [], 'no minutes: no line');
  const error = thrown(() => liveRoutineKey(parts, categories.slice(1)));
  assert.ok(error instanceof LiveStopWordsError && error.message === 'liveRoutineKey: 5 categories for 6 parts, where one per part is asked', String(error));
});

test('W5 a key line’s words: its category, JOIN, its hours as the activity cards write them — minutesText reused, not rebuilt; the bar’s words the key’s lines joined; a part’s key line gone, a day row’s when-line as it was', () => {
  assert.deepEqual([liveRoutineKeyWords({ category: 'Trip Outings', minutes: 420 }), liveRoutineKeyWords({ category: 'Trip Meals', minutes: 90 }), liveRoutineKeyWords({ category: 'Trip Naps', minutes: 45 })], [`Trip Outings${JOIN}7h`, `Trip Meals${JOIN}1h 30m`, `Trip Naps${JOIN}45m`]);
  assert.deepEqual([minutesText(420), minutesText(90), minutesText(45)], ['7h', '1h 30m', '45m'], 'the activity cards’ own words');
  const words = code(WORDS);
  assert.equal(count(words, "import { minutesText } from './activities/products';"), 1, 'read from its one home');
  assert.doesNotMatch(words, /(function|const)\s+minutesText\b/, 'no copy of it');
  assert.ok(words.includes('  return `${line.category}${JOIN}${minutesText(line.minutes)}`;'), 'a line’s words');
  const key = [{ category: 'Trip Outings', minutes: 105 }, { category: 'Trip Meals', minutes: 120 }];
  assert.equal(liveRoutineBarWords(key), `Trip Outings${JOIN}1h 45m${PLACE_JOIN}Trip Meals${JOIN}2h`);
  assert.ok(words.includes('  return key.map(liveRoutineKeyWords).join(PLACE_JOIN);'), 'joined as the parts’ lines were');
  assert.deepEqual(srcFiles().filter((file) => /\blivePartKeyWords\b/.test(code(file))), [], 'a part’s key line is gone: no file under src names it');
  assert.equal(liveRowWhenWords({ items: null, kind: 'Dawn Walk', start: '07:00', end: '08:00' }), `Dawn Walk${JOIN}7–8am`, 'withSpan stays: a day row’s when-line reads it');
  assert.match(comments(WORDS), /\*\s+liveHoursWords · LIVE_ROUTINE_TITLE_TAIL · liveRoutineKey · liveRoutineKeyWords · liveRoutineBarWords\s+the day's title/, 'the header list says what each new name does');
});

// ── V · THE DRAWN PAGE ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('V1 the routine section’s title: its hours and the typed post’s tail', async () => {
  const routine = routineOf(pageOf(await STANDARD));
  assert.equal(titleOf(routine), '14 hours. Intentionally spent.');
  assert.match(routine, /<p class="ts-post-section__eyebrow">01 \/ How I structure my day<\/p>/, 'its small heading as it was');
});

test('V2 the bar: a segment for each part with minutes, in the parts’ order, each as wide as its minutes and wearing its category’s ink; its words the key’s lines', async () => {
  const stop = onlyStop(await STANDARD);
  const routine = routineOf(pageOf(await STANDARD));
  assert.deepEqual(barOf(routine), [[ink('meals'), '180'], [ink('activity'), '300'], [ink('meals'), '180'], [ink('activity'), '180']]);
  assert.deepEqual(stop.parts.map((part) => String(part.minutes)), barOf(routine).map(([, width]) => width), 'as wide as its minutes');
  assert.equal(barWordsOf(routine), `Trip Meals${JOIN}6h${PLACE_JOIN}Trip Outings${JOIN}8h`);
  assert.equal(barWordsOf(routine), liveRoutineBarWords(liveRoutineKey(stop.parts, livePartCategories(stop))));
});

test('V3 the key: one item per category — its dot its category’s ink, its words its category and its hours', async () => {
  assert.deepEqual(keyOf(routineOf(pageOf(await STANDARD))), [[ink('meals'), `Trip Meals${JOIN}6h`], [ink('activity'), `Trip Outings${JOIN}8h`]]);
  // a category whose parts hold no minutes is not keyed, and is not on the bar
  const noon: Plan[] = [STAY, { id: 'nap', kind: 'Nap', account: '9960', day: '2027-03-05', start: '13:00', minutes: null, dollars: 5 }, { id: 'lunch', kind: 'Lunch', account: '9500', day: '2027-03-05', start: '12:00', minutes: 60, dollars: 5 }];
  const routine = routineOf(pageOf(await liveOf(noon, READ_ON)));
  assert.deepEqual(keyOf(routine), [[ink('meals'), `Trip Meals${JOIN}1h`]], 'the nap’s category holds no minutes');
  assert.deepEqual(barOf(routine), [[ink('meals'), '60']]);
  assert.equal(titleOf(routine), '1 hour. Intentionally spent.');
});

test('V4 two parts of one category wear one ink — on the bar, the key and the cost split’s rows; the days draw no dot (DAYS-03, 2026-12-07: and on the day cards’ dots until then — the cards are gone)', async () => {
  const answer = await STANDARD;
  const stop = onlyStop(answer);
  const page = pageOf(answer);
  const MEALS = ink('meals');
  const OUTINGS = ink('activity');
  assert.deepEqual(barOf(routineOf(page)).map(([dot]) => dot), [MEALS, OUTINGS, MEALS, OUTINGS], 'the bar');
  assert.deepEqual(keyOf(routineOf(page)).map(([dot]) => dot), [MEALS, OUTINGS], 'the key');
  const split = splitRowsOf(page).filter(([, name]) => stop.parts.some((part) => part.label === name));
  assert.deepEqual(split, [[MEALS, 'Brunch'], [OUTINGS, 'Outing'], [MEALS, 'Dinner'], [OUTINGS, 'Night Out']], 'the cost split’s part rows');
  assert.deepEqual(splitBarOf(page).slice(-4), [MEALS, OUTINGS, MEALS, OUTINGS], 'and the split’s bar');
  const categories = livePartCategories(stop);
  const expected = stop.days.flatMap((day) => day.rows.map((row) => (categories[livePartOf(stop.parts, row)] === 'Trip Meals' ? MEALS : OUTINGS)));
  assert.equal(expected.length, 12, 'twelve day rows');
  assert.deepEqual(dayDotsOf(page), [], 'no day card, and no dot on one'); // DAYS-03 (2026-12-07): each day card's dot, its part's category's ink — `expected` — until then
});

test('V5 a seventh category wears the first ink again — on the bar and the key', async () => {
  const answer = await SEVEN;
  const stop = relabelled(onlyStop(answer), (part) => SEVEN_CATEGORIES[part]);
  assert.deepEqual(livePartCategories(stop), SEVEN_CATEGORIES);
  const routine = routineOf(pageOf(answer, stop));
  const inks = ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto', 'meals'].map(ink);
  assert.deepEqual([...LIVE_STOP_PART_INKS], ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto'], 'the six inks, in their order');
  assert.deepEqual(barOf(routine), inks.map((dot) => [dot, '60']));
  assert.deepEqual(keyOf(routine), SEVEN_CATEGORIES.map((category, i) => [inks[i], `${category}${JOIN}1h`]));
  assert.equal(titleOf(routine), '7 hours. Intentionally spent.');
});

test('V6 the view: a part’s ink by its category’s place, the key by liveRoutineKey, the bar’s words by the key; no word typed; LIVE_STOP_PART_INKS and partInk say the ink follows the category', () => {
  const view = code(VIEW);
  assert.ok(view.includes('  const categories = livePartCategories(stop);\n  const routineKey = liveRoutineKey(stop.parts, categories);'));
  assert.ok(view.includes('const partInk = (categories: readonly string[], at: number): string => inkClass(LIVE_STOP_PART_INKS[[...new Set(categories)].indexOf(categories[at]) % LIVE_STOP_PART_INKS.length]);'), 'the one rule');
  assert.doesNotMatch(view, /LIVE_STOP_PART_INKS\[at %/, 'by a part’s place no more');
  assert.equal(count(view, 'partInk(categories, '), 3, 'the bar, the key, the split’s part rows'); // DAYS-03 (2026-12-07): 4 — and the day cards' dots — until then
  assert.ok(view.includes('aria-label={liveRoutineBarWords(routineKey)}'));
  assert.ok(view.includes('{routineKey.map((line) => <li key={line.category} className="ts-post-key__item"><span className={`ts-post-dot ${partInk(categories, categories.indexOf(line.category))}`} aria-hidden="true" />{liveRoutineKeyWords(line)}</li>)}'));
  assert.doesNotMatch(view, /Intentionally|livePartKeyWords|liveHoursWords|minutesText/, 'the view words nothing itself');
  const said = comments(VIEW);
  assert.ok(said.includes('the seventh category wears the first again. By a part\'s own place among the parts until then.'), 'LIVE_STOP_PART_INKS says it');
  assert.ok(said.includes('so two parts of one category wear one ink and the seventh category wears the first again.'), 'partInk says it');
  assert.match(said, /the day he aims for — DAYBAR-01 \(2026-12-07\): its title, its hours/, 'the header’s day line, dated');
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

test('T1 the typed post’s day section is drawn byte for byte as main (cd53fc6a) draws it: its view and its words as main holds them, and nothing of DAYBAR-01 reaches them', () => {
  const page = renderToStaticMarkup(React.createElement(TripPostView, { row: GULL_BAY, costs: GULL_COSTS, post: GULL_POST, event: null, stop: 1, motoDays: null, around: { before: null, after: null } }));
  const section = sectionOf(page, 'post-routine');
  assert.equal(titleOf(section), '24 hours. Intentionally spent.');
  assert.deepEqual([sha256(section), section.length], ['0f15436569721d348bc8b7a10bbae39012569c63e6e256dc307ddad3b3ba203a', 1784], 'the section, as main draws it');
  assert.deepEqual([whole(TYPED_VIEW).length, sha256(whole(TYPED_VIEW))], [22455, '394dd007e28692df47c4c6569825e4f48d4cd0568ed9ca998d5ef61600bedc1c'], 'TripPostView.tsx as main holds it');
  assert.deepEqual([whole(PAGE_WORDS).length, sha256(whole(PAGE_WORDS))], [19427, 'c0b787d83c8207f098822708be37bbe0bd7948f4488caf1bb0df5d80385cb0f1'], 'its words as main holds them');
  assert.deepEqual(closureOf([TYPED_VIEW]).files.filter((file) => [READER, WORDS, VIEW].includes(file)), [], 'nothing DAYBAR-01 touches is in its reach');
});
