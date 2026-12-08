/**
 * DAYS-03 (2026-12-07) — A LIVE STOP'S CALENDAR IN THE TYPED POST'S FORMAT: THE PUBLISHED PARAGRAPH AND WEEK TITLE, CHIPS FOR THE PLACES
 * MARKED WENT; THE ROW CARDS LEAVE.
 *
 *   THE READ      src/lib/stopDaysRead.ts readPublishedDays — one query of trip_stop_days, the owner's published rows alone, stop_id, days and
 *                 weeks; each list through stopDays.ts storedDaysOf and storedWeeksOf; a refused list thrown by name; a stop with none, absent.
 *   THE LOADER    src/lib/liveStopsLoad.ts — the key 'live-stops-6'; the read in the one Promise.all; the answer's `days`.
 *   THE PAGE      src/app/my-trip/[id]/page.tsx — the found stop's entry, or two empty lists, handed as the view's required `journal`.
 *   THE WORDS     src/lib/liveStopWords.ts — the days section's tab, title and intro read from tripPostPageWords.ts; a chip is a place marked
 *                 went, under its part of the day's label; the words only the row cards read are gone.
 *   THE CALENDAR  src/components/trip/LiveStopJournal.tsx — the typed post's entry markup: the day line, the week line (its title after
 *                 the join, when titled), the paragraph (when published), the chips; a week's title after its when; no card.
 *   THE VIEW      src/components/trip/LiveStopView.tsx — the published words by the stop's own dates and weeks, an outside one drawn
 *                 nowhere; the open day the newest published one's (src/lib/liveStops.ts liveJournalOpenDay), else liveOpenDay's.
 *   THE STYLES    src/app/globals.css — the rules only the cards wore are gone, the rest of the block byte for byte, its header dated.
 *
 * Made-up everything, through ./liveStopFixture.ts: Port Lark's made-up days, vendors and words. Sources read through code() and
 * comments() alone. No database (the read is driven over a stand-in table), no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { readPublishedDays, StopDaysReadError, type PublishedDays } from '../stopDaysRead';
import { storedDaysOf, storedWeeksOf, type DayStories, type WeekTitles } from '../stopDays';
import { LiveStopsError, liveDayItemsOf, liveJournalOpenDay, liveOpenDay, livePartOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import * as LiveWords from '../liveStopWords';
import { liveChipWords, liveCostName, liveSectionWords, liveStopsAround } from '../liveStopWords';
import { EARLIER_DAY, JOIN, JOURNAL_INTRO, LATER_DAY, SECTION_WORDS } from '../tripPostPageWords';
import { calendarSeats } from '../tripFigures';
import { PLANNED_WORD, WENT_WORD } from '../operations/ledger';
import { NOT_RECORDED_WORDS, SKIPPED_WORD } from '../operations/stopRecord';
import LiveStopView from '@/components/trip/LiveStopView';
import LiveStopJournal, { type LiveJournalDay, type LiveJournalWeek } from '@/components/trip/LiveStopJournal';
import TripPostJournal from '@/components/trip/TripPostJournal';
import { SummaryPanelView } from '@/components/trip/StopSummaryPanel';
import { BEFORE, DURING, LIVED, OWNER, TRIP, TYPED, liveOf, onlyStop } from './liveStopFixture';

Object.assign(globalThis, { React });

const READ = 'src/lib/stopDaysRead.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const JOURNAL_FILE = 'src/components/trip/LiveStopJournal.tsx';
const GLOBALS = 'src/app/globals.css';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});
/** A reader's refusal, its words. */
const refusedWhy = (result: DayStories | WeekTitles): string => { if (result.ok) return assert.fail('the reader refused it'); return result.why; };

// ── THE MADE-UP TABLE: the owner's published days, a draft, an unpublished row, another owner's ───────────────────────────────────────

const OTHER = 'owner-made-up-2';
const LARK = 'port-lark-2027-03';
const LARK_DAYS = [{ date: '2027-03-04', story: 'Ferry in at noon, noodles by the harbor wall.' }, { date: '2027-03-05', story: 'The reef pass, then a late dinner under the tin roof.' }];
const LARK_WEEKS = [{ n: 1, title: 'Harbor Week' }];
const SALT_WEEKS = [{ n: 1, title: 'Salt and Wind' }];
const DRAFT_STORY = 'a newer paragraph, drafted, never published';
const UNPUBLISHED_STORY = 'a paragraph in a row never published';
const OTHER_STORY = 'another owner’s paragraph';
interface Row { user_id: string; stop_id: string; published_at: Date | null; days: unknown; weeks: unknown; draft_days: unknown; draft_weeks: unknown; draft_at: Date | null }
const row = (owner: string, stop: string, published: { days: unknown; weeks: unknown } | null, draft: { days: unknown; weeks: unknown } | null = null): Row => ({
  user_id: owner, stop_id: stop,
  published_at: published === null ? null : new Date('2027-03-06T09:00:00.000Z'), days: published === null ? null : published.days, weeks: published === null ? null : published.weeks,
  draft_at: draft === null ? null : new Date('2027-03-06T08:00:00.000Z'), draft_days: draft === null ? null : draft.days, draft_weeks: draft === null ? null : draft.weeks,
});
const TABLE: readonly Row[] = [
  row(OWNER, LARK, { days: LARK_DAYS, weeks: LARK_WEEKS }, { days: [{ date: '2027-03-04', story: DRAFT_STORY }], weeks: [] }),
  row(OWNER, 'salt-flats-2027-04', { days: [], weeks: SALT_WEEKS }),
  row(OWNER, 'reef-end-2027-05', null, { days: [{ date: '2027-05-02', story: UNPUBLISHED_STORY }], weeks: [] }),
  row(OTHER, LARK, { days: [{ date: '2027-03-04', story: OTHER_STORY }], weeks: [] }),
];
/** A stand-in for the one table: it keeps each call, and answers findMany by its where and its select, as Prisma would. */
const tableOf = (rows: readonly Row[]) => {
  const calls: unknown[] = [];
  const findMany = async (args: { where: Record<string, unknown>; select: Record<string, true> }) => {
    calls.push(args);
    const kept = rows.filter((r) => Object.entries(args.where).every(([key, want]) => {
      const have = (r as unknown as Record<string, unknown>)[key];
      if (typeof want === 'object' && want !== null && 'not' in want) return have !== (want as { not: unknown }).not;
      return have === want;
    }));
    return kept.map((r) => Object.fromEntries(Object.keys(args.select).map((key) => [key, (r as unknown as Record<string, unknown>)[key]])));
  };
  return { db: { trip_stop_days: { findMany } } as unknown as Parameters<typeof readPublishedDays>[0], calls };
};

// ── R · THE READ ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('R1 one query of trip_stop_days: the owner’s rows that are published, selecting stop_id, days and weeks — no draft column, no other read, no write', async () => {
  const { db, calls } = tableOf(TABLE);
  await readPublishedDays(db, OWNER);
  assert.deepEqual(calls, [{ where: { user_id: OWNER, published_at: { not: null } }, select: { stop_id: true, days: true, weeks: true } }]);
  const src = code(READ);
  assert.equal(count(src, 'findMany('), 1, 'one query');
  assert.equal(count(src, 'trip_stop_days'), 2, 'one table: its type and its query');
  assert.doesNotMatch(src, /draft|findFirst|findUnique|\$queryRaw|\$executeRaw|update|create|delete|upsert/, 'no draft column, no other read, no write');
});

test('R2 answered by stop id — { days, weeks }, each list as published, read through storedDaysOf and storedWeeksOf; a stop with nothing published is absent; no draft, no unpublished row and no other owner’s row reaches it; nothing published: an empty answer', async () => {
  const read = await readPublishedDays(tableOf(TABLE).db, OWNER);
  assert.deepEqual(read, { [LARK]: { days: LARK_DAYS, weeks: LARK_WEEKS }, 'salt-flats-2027-04': { days: [], weeks: SALT_WEEKS } });
  const days = storedDaysOf(LARK_DAYS);
  const weeks = storedWeeksOf(LARK_WEEKS);
  assert.ok(days.ok && weeks.ok);
  assert.deepEqual(read[LARK], { days: days.days, weeks: weeks.weeks }, 'what the two readers hold');
  assert.equal(Object.keys(read).includes('reef-end-2027-05'), false, 'a stop with nothing published is absent');
  const said = JSON.stringify(read);
  for (const never of [DRAFT_STORY, UNPUBLISHED_STORY, OTHER_STORY]) assert.equal(said.includes(never), false, `${never}: not read`);
  assert.deepEqual(await readPublishedDays(tableOf([]).db, OWNER), {}, 'nothing published: an empty answer');
});

test('R3 a published list the readers refuse is refused by name — a StopDaysReadError naming the stop and the reader’s own words, so the page fails loud', async () => {
  const cases: readonly (readonly [what: string, days: unknown, weeks: unknown, side: 'days' | 'weeks'])[] = [
    ['days that are no list', { date: '2027-03-04', story: 'x' }, [], 'days'],
    ['a day with a key more', [{ date: '2027-03-04', story: 'x', mood: 'sunny' }], [], 'days'],
    ['days out of order', [{ date: '2027-03-05', story: 'x' }, { date: '2027-03-04', story: 'y' }], [], 'days'],
    ['weeks that are no list', [], 'Harbor Week', 'weeks'],
    ['a week numbered 0', [], [{ n: 0, title: 'x' }], 'weeks'],
  ];
  for (const [what, days, weeks, side] of cases) {
    const why = side === 'days' ? refusedWhy(storedDaysOf(days)) : refusedWhy(storedWeeksOf(weeks));
    await assert.rejects(readPublishedDays(tableOf([row(OWNER, LARK, { days, weeks })]).db, OWNER), (error: unknown) => error instanceof StopDaysReadError && error.name === 'StopDaysReadError' && error.message === `readPublishedDays: the stop ${LARK}'s published ${side} are refused — ${why}`, what);
  }
});

test('R4 built as stopSummaryRead.ts is — its doc says so; one table through a Pick of the client; nothing caught; the loader alone calls it, never the stop-days route', () => {
  assert.match(comments(READ), /Built as src\/lib\/stopSummaryRead\.ts is\./);
  const src = code(READ);
  assert.ok(src.includes("type Db = Pick<PrismaClient, 'trip_stop_days'>;"));
  assert.doesNotMatch(src, /\bcatch\b|\btry\b/, 'a throw is not caught');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('readPublishedDays(')).sort(), [LOAD, READ].sort());
});

// ── L · THE LOADER AND THE PAGE ──────────────────────────────────────────────────────────────────────────────────────────────────

test('L1 the loader: the key is live-stops-6, its note dated; the published days are read in the one Promise.all beside the live stops and the summaries, for the one owner; the answer gains `days`', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-6';"), 1);
  assert.equal(count(load, "'live-stops-"), 1, 'one key');
  assert.ok(whole(LOAD).includes("DAYS-03 (2026-12-07): 'live-stops-5' until the answer carried the owner's published days; an answer kept under that key holds none."), 'its note, dated');
  assert.ok(load.includes('  const [live, summaries, days] = await Promise.all([readLiveStops(prisma, ownerId, new Date()), readPublishedSummaries(prisma, ownerId), readPublishedDays(prisma, ownerId)]);\n  return { ...live, summaries, days };'), 'the three reads, one owner id, one Promise.all');
  assert.deepEqual([count(load, 'Promise.all('), count(load, 'readPublishedDays('), count(load, 'adminUserId()')], [1, 1, 1]);
  assert.ok(load.includes('export type LiveStopsLoaded = LiveStopsAnswer & { summaries: PublishedSummaries; days: PublishedDaysByStop };'));
});

test('L2 the page hands the found stop’s published days — the entry the read holds under the stop’s own id, or two empty lists — and the view takes `journal`, a required prop', () => {
  const page = code(PAGE);
  assert.equal(count(page, 'journal: Object.keys(read.days).includes(stop.id) ? read.days[stop.id] : { days: [], weeks: [] } };'), 1, 'its own key — or two empty lists');
  assert.equal(count(page, '; summary: PublishedSummary; journal: PublishedDays }> {'), 1, 'its type');
  assert.equal(count(page, ' summary={live.summary} journal={live.journal} />}'), 1, 'handed to the view');
  assert.ok(page.includes("import type { PublishedDays } from '@/lib/stopDaysRead';"));
  const view = code(VIEW);
  assert.ok(view.includes('export default function LiveStopView({ stop, readAt, around, image, summary, journal }: {'));
  assert.match(view, /\n {2}journal: PublishedDays;\n\}\) \{/, 'required');
  assert.doesNotMatch(view, /journal\?:|journal = /, 'never optional, never defaulted');
});

// ── W · THE WORDS ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const COMING = liveOf(TRIP);
const HERE = liveOf(LIVED, DURING);

test('W1 the days section takes the typed post’s own words — its tab, its title and its line read from tripPostPageWords.ts; its small heading stays; none typed in the live words', async () => {
  const stop = onlyStop(await COMING);
  assert.deepEqual(liveSectionWords('journal', stop), { tab: SECTION_WORDS.journal.tab, eyebrow: SECTION_WORDS.journal.eyebrow, title: SECTION_WORDS.journal.title, intro: JOURNAL_INTRO });
  assert.deepEqual([SECTION_WORDS.journal.tab, SECTION_WORDS.journal.title, SECTION_WORDS.journal.eyebrow], ['Daily journal', 'The daily journal.', 'Day by day']);
  const words = code(WORDS);
  assert.ok(words.includes("case 'journal': return { tab: SECTION_WORDS.journal.tab, eyebrow: SECTION_WORDS.journal.eyebrow, title: SECTION_WORDS.journal.title, intro: JOURNAL_INTRO };"), 'read, never retyped');
  for (const typed of ['Daily journal', 'The daily journal.', JOURNAL_INTRO, 'Daily plan', 'The daily plan.', 'Pick a day to see where']) assert.equal(words.includes(typed), false, `${typed}: not typed in the live words`);
});

test('W2 the chip rule: a day row marked went that holds a vendor is { its part’s label, its vendor }; planned, skipped, not recorded, a row that takes no record and a row with no vendor give none — and the part is the row’s own, never its items; DAYCOST-01 (2026-12-07): a cost row marked went that holds a vendor is { the page’s cost word, its vendor }, on its one day', async () => {
  const brunch = { label: 'Brunch' };
  assert.deepEqual(liveChipWords({ went: WENT_WORD, vendor: 'Blue Gull Noodles' }, brunch), { kind: 'Brunch', value: 'Blue Gull Noodles' });
  for (const went of [PLANNED_WORD, SKIPPED_WORD, NOT_RECORDED_WORDS, null]) assert.equal(liveChipWords({ went, vendor: 'Blue Gull Noodles' }, brunch), null, `${String(went)}: no chip`);
  assert.equal(liveChipWords({ went: WENT_WORD, vendor: null }, brunch), null, 'went with no vendor: no chip');
  const stop: LiveStop = onlyStop(await HERE);
  assert.deepEqual(stop.parts.map((part) => part.label), ['Brunch', 'Outing', 'Dinner', 'Night Out']);
  // DAYCOST-01 (2026-12-07): the chips as the view builds them — the day's items (liveDayItemsOf): a day row's under its part, a cost row's under the page's own cost word (liveCostName); built from day.rows, its rows alone, until then
  const chipsOn = (date: string) => stop.days.filter((day) => day.date === date).flatMap((day) => liveDayItemsOf(stop, day).flatMap((item) => { const chip = item.cost === null ? liveChipWords(item.row, stop.parts[livePartOf(stop.parts, item.row)]) : liveChipWords(item.row, { label: liveCostName(item.cost) }); return chip === null ? [] : [chip]; }));
  assert.deepEqual(chipsOn('2027-03-04'), [{ kind: 'Brunch', value: 'Blue Gull Noodles' }, { kind: 'Stay', value: 'Harbor Hostel' }, { kind: 'Dinner', value: 'Lantern Deck' }, { kind: 'Night Out', value: 'Pier & Co / Late Room' }], 'the three marked went, and the stay that went, at its 3pm, on the day it starts; the skipped outing, with no vendor, none'); // DAYCOST-01 (2026-12-07): and the stay's chip; the three alone until then
  assert.equal(stop.days[0].rows[0].items, 'Noodle bowl', 'the brunch row’s items — not its chip’s kind');
  assert.deepEqual(chipsOn('2027-03-05'), [], 'not recorded: none');
  assert.deepEqual(onlyStop(await COMING).days.flatMap((day) => day.rows).map((r) => r.went === PLANNED_WORD), Array.from({ length: 12 }, () => true), 'a stop coming up: every day row planned');
});

const GONE = ['liveRowFootWords', 'LiveRowFootWords', 'liveRowNameWords', 'liveRowStateWords', 'LIVE_NOTES_LABEL', 'LIVE_WHAT_LABEL', 'LIVE_NO_ROWS_WORDS', 'liveTagHref', 'liveMapHref', 'LIVE_NOTHING_PICKED', 'LIVE_NO_AMOUNT', 'LIVE_MAP_WORDS'] as const;

test('W3 the words only the row cards read are gone — not in the words, and nothing under src reads them; the when-line the prompts read stays', () => {
  for (const name of GONE) assert.equal(Object.keys(LiveWords).includes(name), false, `${name}: not exported`);
  const files = srcFiles();
  assert.ok(files.length > 1000, `the walk found the source (${files.length} files)`);
  for (const name of GONE) assert.deepEqual(files.filter((file) => new RegExp(`\\b${name}\\b`).test(code(file))), [], `${name}: nothing reads it`);
  assert.deepEqual(files.filter((file) => /\bliveRowWhenWords\(/.test(code(file))).sort(), [WORDS, 'src/lib/stopDays.ts', 'src/lib/stopSummary.ts'].sort(), 'the when-line: its home and the two prompts');
});

// ── C · THE CALENDAR ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const DATES = ['2027-03-04', '2027-03-05'] as const;
const dayOf = (over: Partial<LiveJournalDay> & { date: string }): LiveJournalDay => ({ label: `Day ${over.date}`, seat: over.date.slice(8), place: `Day ${over.date === DATES[0] ? 1 : 2} of 2`, week: 'Week 1 · Mar 4–10, 2027', weekTitle: null, story: null, chips: [], ...over });
const calendarOf = (days: readonly LiveJournalDay[], weeks: readonly LiveJournalWeek[], opens = 0): string => renderToStaticMarkup(React.createElement(LiveStopJournal, { span: 'Mar 4–5, 2027', count: '2 days', weekdays: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'], seats: calendarSeats(days.map((day) => day.date)), days, weeks, earlier: EARLIER_DAY, later: LATER_DAY, join: JOIN, opens }));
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
const partsOf = (entry: string): string[] => [...entry.matchAll(/<(?:p|div) class="(ts-post-entry__[a-z]+[^"]*)"/g)].map((m) => m[1]);
const WRITTEN = dayOf({ date: DATES[0], weekTitle: 'Harbor Week', story: 'Ferry in at noon, noodles by the harbor wall.', chips: [{ kind: 'Brunch', value: 'Blue Gull Noodles' }, { kind: 'Dinner', value: 'Lantern Deck' }] });
const BARE = dayOf({ date: DATES[1] });

test('C1 an open day in the typed post’s own entry markup — the day line, the week line (the join and its title only when titled), the paragraph only when published, the chips’ row without the live class — and no card', () => {
  const html = calendarOf([WRITTEN, BARE], [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', title: 'Harbor Week', first: DATES[0] }]);
  const written = entryIn(html, DATES[0]);
  assert.deepEqual(partsOf(written), ['ts-post-entry__day', 'ts-post-entry__week', 'ts-post-entry__story', 'ts-post-entry__chips'], 'in this order');
  assert.ok(written.includes(`<p class="ts-post-entry__week">Week 1 · Mar 4–10, 2027${JOIN}<span>Harbor Week</span></p><p class="ts-post-entry__story">Ferry in at noon, noodles by the harbor wall.</p>`));
  assert.ok(written.includes('<div class="ts-post-entry__chips"><span class="ts-post-chip"><span class="ts-post-chip__kind">Brunch</span><span>Blue Gull Noodles</span></span><span class="ts-post-chip"><span class="ts-post-chip__kind">Dinner</span><span>Lantern Deck</span></span></div>'), 'each chip drawn as it was');
  const bare = entryIn(html, DATES[1]);
  assert.deepEqual(partsOf(bare), ['ts-post-entry__day', 'ts-post-entry__week'], 'nothing published, nothing marked went: the day line and the week line');
  assert.ok(bare.includes('<p class="ts-post-entry__week">Week 1 · Mar 4–10, 2027</p>'), 'untitled: no join, no title');
  assert.equal(count(bare, '<span>'), 1, 'the day line’s name alone — no title’s span');
  for (const gone of ['ts-live-chips', 'ts-live-stop', '<article', 'data-live-row', 'data-live-said']) assert.equal(html.includes(gone), false, `${gone}: none`);
  // the typed post's own entry, for the same day: the same markup, but for its own hooks
  const typed = renderToStaticMarkup(React.createElement(TripPostJournal, { span: 'Mar 4–5, 2027', count: '2 days', weekdays: ['Thu'], seats: calendarSeats([...DATES]), days: [{ ...WRITTEN, weekTitle: 'Harbor Week', story: WRITTEN.story ?? assert.fail('a story'), chips: WRITTEN.chips.map((chip) => ({ kind: chip.kind.toLowerCase(), label: chip.kind, value: chip.value })) }, { ...BARE, weekTitle: 'x', story: 'y', chips: [] }], weeks: [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', title: 'Harbor Week', first: DATES[0] }], earlier: EARLIER_DAY, later: LATER_DAY, join: JOIN }));
  const typedEntry = elementAt(typed, `<div class="ts-post-entry" data-trip-post-day="${DATES[0]}"`).replace(' data-trip-post-day=', ' data-live-day=').replace(/ data-trip-post-chip="[^"]*"/g, '');
  assert.equal(written, typedEntry, 'the typed post’s entry, element for element');
  const source = code(JOURNAL_FILE);
  assert.doesNotMatch(source, /\bcards\b|ReactNode/, 'no cards prop');
  assert.ok(source.includes('{day.story !== null && <p className="ts-post-entry__story">{day.story}</p>}') && source.includes('{day.weekTitle !== null && <>{join}<span>{day.weekTitle}</span></>}'));
});

test('C2 a week’s button says its title after its when, only when the week is titled — as the typed post’s week does', () => {
  const titled = calendarOf([WRITTEN, BARE], [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', title: 'Harbor Week', first: DATES[0] }]);
  const untitled = calendarOf([WRITTEN, BARE], [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', title: null, first: DATES[0] }]);
  const inner = (html: string): string => { const button = elementAt(html, '<button type="button" class="ts-post-week'); return button.slice(button.indexOf('>') + 1, -'</button>'.length); };
  assert.equal(inner(titled), '<span class="ts-post-week__when">Week 1 · Mar 4–10, 2027</span><span class="ts-post-week__title">Harbor Week</span>');
  assert.equal(inner(untitled), '<span class="ts-post-week__when">Week 1 · Mar 4–10, 2027</span>', 'untitled: its when alone');
  assert.equal(untitled.includes('ts-post-week__title'), false);
  assert.ok(code(JOURNAL_FILE).includes('<span className="ts-post-week__when">{week.when}</span>{week.title !== null && <span className="ts-post-week__title">{week.title}</span>}'));
});

// ── V · THE VIEW ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const NOTHING: PublishedDays = { days: [], weeks: [] };
const OUTSIDE_BEFORE = 'Made-up words for a day before the stay.';
const OUTSIDE_AFTER = 'Made-up words for a day after the stay.';
const OUTSIDE_WEEK = 'A week the stop does not hold';
const PUBLISHED: PublishedDays = {
  days: [{ date: '2027-02-28', story: OUTSIDE_BEFORE }, ...LARK_DAYS, { date: '2027-03-20', story: OUTSIDE_AFTER }],
  weeks: [...LARK_WEEKS, { n: 7, title: OUTSIDE_WEEK }],
};
const pageOf = (answer: LiveStopsAnswer, journal: PublishedDays): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, journal }));
const shownOf = (page: string): string[] => [...page.matchAll(/<div class="ts-post-entry" data-live-day="(\d{4}-\d{2}-\d{2})"(?! hidden)/g)].map((m) => m[1]);

test('V1 the published words are drawn by the stop’s own dates and weeks — a paragraph on its day, a title on its week’s days and its button; one for a date or a week the stop does not hold is drawn nowhere', async () => {
  const page = pageOf(await COMING, PUBLISHED);
  assert.ok(entryIn(page, '2027-03-04').includes(`<p class="ts-post-entry__story">${LARK_DAYS[0].story}</p>`));
  assert.ok(entryIn(page, '2027-03-05').includes(`<p class="ts-post-entry__story">${LARK_DAYS[1].story}</p>`));
  assert.deepEqual([count(page, LARK_DAYS[0].story), count(page, LARK_DAYS[1].story), count(page, 'ts-post-entry__story')], [1, 1, 2], 'each once, on its day');
  for (const outside of [OUTSIDE_BEFORE, OUTSIDE_AFTER, OUTSIDE_WEEK]) assert.equal(page.includes(outside), false, `${outside}: drawn nowhere`);
  assert.equal(count(page, `${JOIN}<span>Harbor Week</span>`), 7, 'the first week’s seven days');
  assert.equal(count(page, '<span class="ts-post-week__title">Harbor Week</span>'), 1, 'and its button');
  assert.equal(count(page, 'ts-post-week__title'), 1, 'the second week is untitled');
  assert.ok(entryIn(page, '2027-03-11').includes('<p class="ts-post-entry__week">Week 2 · Mar 11–12, 2027</p>'));
});

test('V2 the calendar opens on the newest day whose paragraph is published; with none published, on liveOpenDay’s day — one pure function beside it, taking the stop, the published dates and today', async () => {
  const coming = onlyStop(await COMING);
  const here = onlyStop(await HERE);
  const written = LARK_DAYS.map((day) => day.date);
  assert.deepEqual([liveJournalOpenDay(coming, written, BEFORE), liveJournalOpenDay(coming, [...written].reverse(), BEFORE), liveJournalOpenDay(here, written, DURING)], [1, 1, 1], 'the newest published day — before today’s too');
  assert.deepEqual([liveJournalOpenDay(coming, [], BEFORE), liveJournalOpenDay(here, [], DURING)], [liveOpenDay(coming, BEFORE), liveOpenDay(here, DURING)], 'none published: liveOpenDay’s day');
  assert.deepEqual([liveOpenDay(coming, BEFORE), liveOpenDay(here, DURING)], [0, 2]);
  assert.equal(liveJournalOpenDay(here, ['2027-02-28', '2027-03-20'], DURING), 2, 'a date that is no day of the stop opens none');
  const refused = (() => { try { liveJournalOpenDay(coming, written, 'Mar 6'); } catch (error) { return error; } return null; })();
  assert.ok(refused instanceof LiveStopsError && refused.message === 'liveJournalOpenDay: today "Mar 6" is not YYYY-MM-DD', 'a today that is no day, refused by name');
  assert.deepEqual([shownOf(pageOf(await COMING, PUBLISHED)), shownOf(pageOf(await HERE, PUBLISHED))], [['2027-03-05'], ['2027-03-05']], 'the page opens on it');
  assert.deepEqual([shownOf(pageOf(await COMING, NOTHING)), shownOf(pageOf(await HERE, NOTHING))], [['2027-03-04'], ['2027-03-06']], 'none published: as it did');
  assert.ok(code(VIEW).includes('const opens = liveJournalOpenDay(stop, journal.days.map((day) => day.date), liveReadDay(readAt));') && code(VIEW).includes('opens={opens}'));
});

test('V3 a day’s chips on the page: the places marked went, each under its part of the day — and (DAYCOST-01, 2026-12-07) a cost row that went, under the page’s cost word, in clock order — the typed post’s chips’ row alone', async () => {
  const page = pageOf(await HERE, NOTHING);
  const chips = elementAt(entryIn(page, '2027-03-04'), '<div class="ts-post-entry__chips"');
  assert.deepEqual([...chips.matchAll(/<span class="ts-post-chip__kind">([^<]*)<\/span><span>([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]), [['Brunch', 'Blue Gull Noodles'], ['Stay', 'Harbor Hostel'], ['Dinner', 'Lantern Deck'], ['Night Out', 'Pier &amp; Co / Late Room']]); // DAYCOST-01 (2026-12-07): the stay's chip, on the day it starts, between the brunch and the dinner by its 3pm; the three alone until then
  assert.equal(entryIn(page, '2027-03-05').includes('ts-post-entry__chips'), false, 'not recorded: no chip');
  assert.equal(pageOf(await COMING, NOTHING).includes('ts-post-chip'), false, 'a stop coming up: no chip');
});

test('V4 no card on the page — no row’s when-line, name, WHY or foot; the days section in the typed post’s words; the view types no word of its own', async () => {
  const page = pageOf(await HERE, PUBLISHED);
  for (const gone of ['ts-live-stop', 'ts-live-chips', '<article', 'data-live-row', 'data-live-said', 'closest bowl to the ferry', '@made.up_bluegull', 'Budget $10.00']) assert.equal(page.includes(gone), false, `${gone}: none`);
  const days = elementAt(page, '<section id="live-journal"');
  assert.ok(days.includes(`<h2 class="ts-post-section__title">${SECTION_WORDS.journal.title}</h2>`) && days.includes(`<p class="ts-post-section__intro">${JOURNAL_INTRO}</p>`) && page.includes(`>${SECTION_WORDS.journal.tab}</a>`));
  const tree = ts.createSourceFile(VIEW, code(VIEW), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const typed: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text)) typed.push(`text ${node.text.trim()}`);
    if (ts.isJsxAttribute(node) && ['aria-label', 'alt', 'title', 'placeholder'].includes(node.name.getText(tree)) && node.initializer !== undefined && ts.isStringLiteral(node.initializer)) typed.push(`${node.name.getText(tree)}="${node.initializer.text}"`);
    if (ts.isJsxExpression(node) && node.expression !== undefined && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) && /[A-Za-z]/.test(node.expression.text)) typed.push(`child ${node.expression.text}`);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.deepEqual(typed, [], 'no word typed in its JSX');
});

// ── S · THE STYLES ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The sixteen rules only the row cards wore, by how each began. */
const GONE_RULES = ['.ts-live .ts-live-chips {', '.ts-live-stops {', '.ts-live-stop {', '.ts-live-stop:last-child {', '.ts-live-stop__when {', '.ts-live-stop__state {', '.ts-live-stop__state--went {', '.ts-live-stop__name {', '.ts-live-stop__why {', '.ts-live-stop__said {', '.ts-live-stop__said-label {', '.ts-live-stop__foot {', '.ts-live-stop__budget {', '.ts-live-stop__spent {', '.ts-live-stop__link {', '.ts-live-stop__link:hover {'];
const TOTAL_RULE = '.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }';

test('S1 the rules only the cards wore are gone; every other line of the live block is main’s, byte for byte; its header is main’s, and closes on a dated DAYS-03 sentence that names them', () => {
  const css = code(GLOBALS);
  assert.equal(GONE_RULES.length, 16);
  for (const rule of GONE_RULES) assert.equal(count(css, rule), 0, `gone: ${rule}`);
  assert.doesNotMatch(css, /\.ts-live-stops?\b|\.ts-live-stop__|\.ts-live-chips\b/, 'no rule names a card or the chips’ row');
  const lines = whole(GLOBALS).split('\n');
  const first = lines.indexOf(TOTAL_RULE);
  assert.ok(first > 0, 'the block’s first rule');
  const kept = lines.slice(first, first + 26);
  assert.deepEqual([kept.join('\n').length, sha256(kept.join('\n'))], [2791, 'f9632e58666c8b4e8f27006c639f85aa39a6db38d9d9582010ce29422d862c26'], 'main’s lines :243–:257, :262–:266, :267 and :269–:273, byte for byte');
  assert.deepEqual([kept[25], lines[first + 26]], ['}', ''], 'to the block’s end');
  const header = lines.slice(first - 15, first - 1);
  assert.deepEqual([header.join('\n').length, sha256(header.join('\n'))], [2211, '592ab76ba24b2502610821ec9c1133f86743886b20ae02669bbbc472e72e9542'], 'main’s header :218–:231, its close left for the next line');
  const note = lines[first - 1];
  assert.ok(note.startsWith('   DAYS-03 (2026-12-07): the row cards left the days, and with them the rules only they wore') && note.endsWith(' */'), 'the dated sentence, closing it');
  for (const named of ['.ts-live .ts-live-chips', '.ts-live-stops, .ts-live-stop', 'its foot, budget, spent and link', "the link's hover"]) assert.ok(note.includes(named), named);
});

test('S2 the census holds over pages with published days: every class the page wears is ruled — by the trip post’s port or the live block — and every class the live block rules is worn', async () => {
  const pages = [pageOf(await COMING, PUBLISHED), pageOf(await HERE, PUBLISHED), pageOf(await COMING, NOTHING)];
  const panel = renderToStaticMarkup(React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows: { why: { entries: 0, draft: null, published: null }, focus: { entries: 3, draft: { title: 'Harbor Days', text: 'I mapped the north cove.', at: '2027-03-05T09:00:00.000Z' }, published: { title: 'Harbor Days', text: 'I mapped the north cove.', at: '2027-03-05T10:00:00.000Z' } }, life: { entries: 2, draft: null, published: null } } }, boxes: { why: null, focus: { title: 'Harbor Days', text: 'I mapped the north cove.' }, life: null }, busy: null, said: { why: null, focus: null, life: 'the reply is not a JSON object' }, onWrite: () => undefined, onPublish: () => undefined, onEdit: () => undefined }));
  const worn = new Set([...pages, panel].flatMap((html) => [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' '))));
  assert.ok(['ts-post-entry__story', 'ts-post-week__title', 'ts-post-entry__chips', 'ts-post-chip'].every((cls) => worn.has(cls)), 'the published words and the chips are worn');
  const css = code(GLOBALS);
  const port = css.slice(css.indexOf('.ts-post {'), css.indexOf('.ts-about {'));
  const portRuled = new Set([...port.matchAll(/\.(ts-post[\w-]*)/g)].map((m) => m[1]));
  const block = css.slice(css.indexOf(TOTAL_RULE), css.indexOf('\nbody {', css.indexOf(TOTAL_RULE)));
  const liveRuled = new Set([...block.matchAll(/\.(ts-live[\w-]*)/g)].map((m) => m[1]));
  assert.ok(portRuled.size > 100 && liveRuled.size > 15, `the two lists were read (${portRuled.size}, ${liveRuled.size})`);
  assert.deepEqual([...worn].filter((cls) => !portRuled.has(cls) && !liveRuled.has(cls)).sort(), [], 'every class worn is ruled');
  assert.deepEqual([...liveRuled].filter((cls) => !worn.has(cls)).sort(), [], 'every class the live block rules is worn');
});

// ── B · WHAT DOES NOT CHANGE ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('B1 the typed posts, the card under the calendar, the days’ words and the stop-days route are main’s, byte for byte — but for the form AIFORM-01 asks for in the days’ words and the route (2026-12-07), and the cost rows DAYCOST-01 adds to the days’ words (2026-12-07)', () => {
  const MAIN: Readonly<Record<string, readonly [number, string]>> = {
    'src/components/trip/TripPostView.tsx': [22455, '394dd007e28692df47c4c6569825e4f48d4cd0568ed9ca998d5ef61600bedc1c'],
    'src/components/trip/TripPostJournal.tsx': [7554, 'f80fb5ae409dd97389ffc7ec6a303f55ed9b345e2c31f4a5f183b1c2d13937a7'],
    'src/components/hub/CalendarDayStory.tsx': [22204, 'e583664a754acb928d062ce684122089b94ea73e43d53393a2df7f0b5e24d50b'], // CAL-EDIT (2026-12-07): the card reads its day again on the page's `reads` (againOf), exports BOX, STATE, PUBLISH_BUTTON and SAID, and Write wears Publish's disabled look — [20885, 'c771cda483afad3b99fc228a3a1e67a8291c8c9191c994c20d03ad8c4770521f'] until then
    'src/lib/stopDays.ts': [22420, '4f83042c58cfd4a1dbf6f9801623fa1cfee99b96c25b32a7c36d9acc9c41990d'], // DAYCOST-01 (2026-12-07): a cost row's entry on its one day (entryOfCost), daysEntriesOf reading the day's items, daysAskOf reading the costs, and the header and docs saying so — [20283, '458eb08acc0c0567f8a4ad31338878a72dd162a39bed3825e905feaade085167'] until then // AIFORM-01 (2026-12-07): DAYS_FORM, the answer line asking for it by its name, and parseDays handed the form's value — [18728, 'dcd629e545c4c250c73a6beb7034a62570a5d35d585bc87461a8fac2016eec9c'] until then
    'src/app/api/operations/stop-days/route.ts': [17064, '5cb8c0415952d8cc092618d684c42dbe81a596fdfbd59b7c8d0ed969bc563bc9'], // AIFORM-01 (2026-12-07): POST asks for its form, forced, and reads it before parseDays; its header says so — [16380, '76acba21b729f567b268d65a89af86df2576541b0df1c2e6b912825e25663a62'] until then
  };
  for (const [file, [length, sha]] of Object.entries(MAIN)) assert.deepEqual([whole(file).length, sha256(whole(file))], [length, sha], `${file}: as main (da9d97a1) holds it`);
});
