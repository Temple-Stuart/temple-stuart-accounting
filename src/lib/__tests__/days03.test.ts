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
import { readPublishedDays, StopDaysReadError } from '../stopDaysRead'; // MYWORDS-01 (2026-12-08): and the PublishedDays type, the view's `journal`, until then
import { storedDaysOf, storedWeeksOf, type DayStories, type WeekTitles } from '../stopDays';
import { LiveStopsError, liveDayItemsOf, liveJournalOpenDay, liveOpenDay, liveRowFilled, type LiveStop, type LiveStopsAnswer } from '../liveStops'; // MYWORDS-01 (2026-12-08): liveRowFilled for livePartOf — the items for the chips
import * as LiveWords from '../liveStopWords';
import { liveSectionWords, liveStopsAround } from '../liveStopWords'; // MYWORDS-01 (2026-12-08): liveChipWords and liveCostName, the chips', left
import { EARLIER_DAY, JOIN, JOURNAL_INTRO, LATER_DAY, SECTION_WORDS } from '../tripPostPageWords';
import { calendarSeats } from '../tripFigures';
import { PLANNED_WORD } from '../operations/ledger'; // MYWORDS-01 (2026-12-08): WENT_WORD, the chip rule's, left
import { SKIPPED_WORD } from '../operations/stopRecord'; // MYWORDS-01 (2026-12-08): NOT_RECORDED_WORDS, the chip rule's, left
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

test('L1 the loader: the key is live-stops-17 (REELS-01, 2026-12-22; live-stops-16, STOPPAGE-01’s, until then; live-stops-15, BLOG-04’s, before it; live-stops-14, ITIN-01’s, before it; live-stops-13, BLOG-02’s, before it; live-stops-12, BLOG-01’s, before it; live-stops-11, HOST-05a’s, before it; live-stops-10, HOST-04’s, before it; live-stops-9, PASTLIVE-01’s, before it; live-stops-8, MYTIME-01’s, before it; live-stops-7, ACCTYPE-01’s, and live-stops-6, DAYS-03’s, before that), its note dated; the published days are read in the one Promise.all beside the live stops and the summaries, for the one owner; the answer gains `days`', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-17';"), 1); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then // MYTIME-01 (2026-12-08): 'live-stops-8' — a stop's types carry their share of its hours, its fixed bookings their daily amount; 'live-stops-7' until then // ACCTYPE-01 (2026-12-08): 'live-stops-7' — a stop carries its hours, its places picked and its ledger by account and TYPE; 'live-stops-6' until then
  assert.equal(count(load, "'live-stops-"), 1, 'one key');
  assert.ok(whole(LOAD).includes("DAYS-03 (2026-12-07): 'live-stops-5' until the answer carried the owner's published days; an answer kept under that key holds none."), 'its note, dated');
  assert.ok(load.includes('  const [live, summaries, days, reels] = await Promise.all([readLiveStops(prisma, ownerId, new Date()), readPublishedSummaries(prisma, ownerId), readPublishedDays(prisma, ownerId), readStopReels(prisma, ownerId)]);\n  return { ...live, summaries, days, reels };'), 'the four reads, one owner id, one Promise.all'); // REELS-01 (2026-12-22): and the owner's reel series, the fourth read — '  const [live, summaries, days] = …readPublishedDays(prisma, ownerId)]);\n  return { ...live, summaries, days };', 'the three reads, …', until then
  assert.deepEqual([count(load, 'Promise.all('), count(load, 'readPublishedDays('), count(load, 'adminUserId()')], [1, 1, 1]);
  assert.ok(load.includes('export type LiveStopsLoaded = LiveStopsAnswer & { summaries: PublishedSummaries; days: PublishedDaysByStop; reels: StopReelsByStop };')); // REELS-01 (2026-12-22): and `reels: StopReelsByStop` — '… days: PublishedDaysByStop };' until then
});

test('L2 MYWORDS-01 (2026-12-08): the page hands no published days, and the view takes no `journal` — the loader still reads them (L1) and nothing draws them. Until then the page handed the found stop’s published days — the entry the read held under the stop’s own id, or two empty lists — and the view took `journal`, a required prop', () => {
  const page = code(PAGE);
  assert.doesNotMatch(page, /\bjournal\b|read\.days|PublishedDays|stopDaysRead/, 'the page hands none, and reads none of the answer’s `days`'); // MYWORDS-01 (2026-12-08): `journal: Object.keys(read.days).includes(stop.id) ? read.days[stop.id] : { days: [], weeks: [] } };`, its type `; summary: PublishedSummary; journal: PublishedDays }> {`, ` summary={live.summary} journal={live.journal} />}` and the type's import, once each, until then
  assert.equal(count(page, ' summary={live.summary} own={live.own} reels={live.reels} />'), 1, 'the view handed its summaries, and no days'); // REELS-01 (2026-12-22): the one mount hands the stop's reel series too — '… own={live.own} />' until then // PASTLIVE-01 (2026-12-08): and a typed stop's own parts, in the one mount; ' summary={live.summary} />}', the live branch's, until then
  const view = code(VIEW);
  assert.ok(view.includes('export default function LiveStopView({ stop, readAt, around, image, summary, own, reels }: {'), 'no `journal` in its props'); // REELS-01 (2026-12-22): and `reels`, the stop's reel series — '… image, summary, own }: {' until then // PASTLIVE-01 (2026-12-08): and `own`, a typed stop's own parts — '… image, summary }: {' until then // MYWORDS-01 (2026-12-08): '… image, summary, journal }: {' until then
  assert.doesNotMatch(view, /PublishedDays|stopDaysRead|journal\.days|journal\.weeks|storyOf|titleOf/, 'no published days, and nothing that read them'); // MYWORDS-01 (2026-12-08): /\n {2}journal: PublishedDays;\n\}\) \{/, 'required', and never optional, never defaulted, until then
});

// ── W · THE WORDS ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const COMING = liveOf(TRIP);
const HERE = liveOf(LIVED, DURING);

test('W1 the days section in its own words — its tab, its small heading, its title and its line, typed once in the live words (ITIN-01, 2026-12-20: LIVE_ITINERARY_WORDS; the typed post’s own until then — its tab, its title and its line read from tripPostPageWords.ts, its small heading kept); the typed post’s words its own still, and none typed in the live words', async () => {
  const stop = onlyStop(await COMING);
  assert.deepEqual(liveSectionWords('journal', stop), { tab: 'Trip itinerary', eyebrow: 'The itinerary', title: 'Trip itinerary.', intro: 'Tap a day. Each plan says why I picked it, nothing else.' }); // ITIN-01 (2026-12-20): the itinerary's own — { tab: SECTION_WORDS.journal.tab, eyebrow: SECTION_WORDS.journal.eyebrow, title: SECTION_WORDS.journal.title, intro: JOURNAL_INTRO }, the typed post's, until then
  assert.deepEqual([SECTION_WORDS.journal.tab, SECTION_WORDS.journal.title, SECTION_WORDS.journal.eyebrow], ['Daily journal', 'The daily journal.', 'Day by day']);
  const words = code(WORDS);
  assert.ok(words.includes("case 'journal': return { ...LIVE_ITINERARY_WORDS };"), 'its own, answered'); // ITIN-01 (2026-12-20): its own words (itin01.test.ts holds them) — words.includes("case 'journal': return { tab: SECTION_WORDS.journal.tab, eyebrow: SECTION_WORDS.journal.eyebrow, title: SECTION_WORDS.journal.title, intro: JOURNAL_INTRO };"), 'read, never retyped', until then
  for (const typed of ['Daily journal', 'The daily journal.', JOURNAL_INTRO, 'Daily plan', 'The daily plan.', 'Pick a day to see where']) assert.equal(words.includes(typed), false, `${typed}: not typed in the live words`);
});

test('W2 MYWORDS-01 (2026-12-08): the item rule — a row that holds a record, went or skipped, a day row or a cost row, on its one day, is { its TYPE, its vendor else its label, its clock, skipped or nothing, its lines }; planned, not recorded or a row that takes no record is none; a part’s label and a cost word are never its kind. The chip rule until then (DAYS-03; DAYCOST-01, 2026-12-07): a day row marked went that held a vendor was { its part’s label, its vendor }, a cost row { the page’s cost word, its vendor }; planned, skipped, not recorded or with no vendor, none', async () => {
  // MYWORDS-01 (2026-12-08): liveChipWords' own checks — { kind: 'Brunch', value: 'Blue Gull Noodles' } for a row marked went with a vendor under the part { label: 'Brunch' }; null for planned, skipped, not recorded, null, and for no vendor — stood here until then; the function is gone (myWords01.test.ts holds liveWordItemOf's)
  const stop: LiveStop = onlyStop(await HERE);
  assert.deepEqual(stop.parts.map((part) => part.label), ['Brunch', 'Outing', 'Dinner', 'Night Out']);
  // MYWORDS-01 (2026-12-08): the items as the view builds them — the day's items (liveDayItemsOf) whose row holds a record (liveRowFilled), each liveWordItemOf; DAYCOST-01's chips (a day row's under its part, a cost row's under liveCostName) until then
  const itemsOn = (date: string) => stop.days.filter((day) => day.date === date).flatMap((day) => liveDayItemsOf(stop, day).filter((item) => liveRowFilled(item.row)).map(LiveWords.liveWordItemOf)).map(({ kind, name, when, state }) => ({ kind, name, when, state }));
  assert.deepEqual(itemsOn('2027-03-04'), [
    { kind: 'Brunch', name: 'Blue Gull Noodles', when: '10am', state: null },
    { kind: 'Outing', name: 'Outing', when: '1pm', state: SKIPPED_WORD },
    { kind: 'Harbor Hostel', name: 'Harbor Hostel', when: '3pm', state: null },
    { kind: 'Dinner', name: 'Lantern Deck', when: '6pm', state: null },
    { kind: 'Night Out', name: 'Pier & Co / Late Room', when: '9pm', state: null },
  ], 'the three that went, the skipped outing and the stay that went, at its 3pm, on the day it starts — each by its TYPE'); // MYWORDS-01 (2026-12-08): [{ kind: 'Brunch', value: 'Blue Gull Noodles' }, { kind: 'Stay', value: 'Harbor Hostel' }, { kind: 'Dinner', value: 'Lantern Deck' }, { kind: 'Night Out', value: 'Pier & Co / Late Room' }], the skipped outing none, until then
  assert.equal(stop.days[0].rows[0].items, 'Noodle bowl', 'the brunch row’s items — its name is its vendor, never its items');
  assert.deepEqual(itemsOn('2027-03-05'), [], 'not recorded: none');
  assert.deepEqual(onlyStop(await COMING).days.flatMap((day) => day.rows).map((r) => r.went === PLANNED_WORD), Array.from({ length: 12 }, () => true), 'a stop coming up: every day row planned');
});

const GONE = ['liveRowFootWords', 'LiveRowFootWords', 'liveRowNameWords', 'liveRowStateWords', 'LIVE_NO_ROWS_WORDS', 'liveTagHref', 'liveMapHref', 'LIVE_NOTHING_PICKED', 'LIVE_NO_AMOUNT', 'LIVE_MAP_WORDS'] as const; // MYWORDS-01 (2026-12-08): LIVE_NOTES_LABEL and LIVE_WHAT_LABEL are back — the calendar box's two labels, read under the live names for a day's lines — and leave this list

test('W3 the words only the row cards read are gone — not in the words, and nothing under src reads them; the when-line the prompts read stays', () => {
  for (const name of GONE) assert.equal(Object.keys(LiveWords).includes(name), false, `${name}: not exported`);
  const files = srcFiles();
  assert.ok(files.length > 1000, `the walk found the source (${files.length} files)`);
  for (const name of GONE) assert.deepEqual(files.filter((file) => new RegExp(`\\b${name}\\b`).test(code(file))), [], `${name}: nothing reads it`);
  assert.deepEqual(files.filter((file) => /\bliveRowWhenWords\(/.test(code(file))).sort(), [WORDS, 'src/lib/stopDays.ts', 'src/lib/stopSummary.ts'].sort(), 'the when-line: its home and the two prompts');
});

// ── C · THE CALENDAR ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const DATES = ['2027-03-04', '2027-03-05'] as const;
const dayOf = (over: Partial<LiveJournalDay> & { date: string }): LiveJournalDay => ({ label: `Day ${over.date}`, seat: over.date.slice(8), place: `Day ${over.date === DATES[0] ? 1 : 2} of 2`, week: 'Week 1 · Mar 4–10, 2027', items: [], hours: [], columns: 1, ...over }); // DAYCAL-01 (2026-12-19): and a day's hour lines and its columns, which a day holds beside its items now — none and one unless said, as a day with no item holds them; `items: [], ...over` until then // MYWORDS-01 (2026-12-08): a day's items, none unless said — weekTitle: null, story: null, chips: [] until then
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
const WRITTEN = dayOf({ date: DATES[0], items: [{ kind: 'Brunch', name: 'Blue Gull Noodles', when: '10am–1pm', state: null, lines: [{ key: 'why', label: LiveWords.LIVE_WHY_LABEL, text: 'closest bowl to the ferry' }], at: { rowFrom: 1, rowTo: 181, colFrom: 2, colSpan: 1 }, shape: 'bar', ink: 'ts-post-ink--meals', host: null }, { kind: 'Outing', name: 'Outing', when: '1pm', state: SKIPPED_WORD, lines: [], at: { rowFrom: 181, rowTo: 211, colFrom: 2, colSpan: 1 }, shape: 'mark', ink: null, host: null }], hours: [{ label: '10am', rowFrom: 1, rowTo: 61 }, { label: '11am', rowFrom: 61, rowTo: 121 }, { label: '12pm', rowFrom: 121, rowTo: 181 }, { label: '1pm', rowFrom: 181, rowTo: 241 }, { label: '2pm', rowFrom: 241, rowTo: 242 }], columns: 1 }); // DAYCAL-01 (2026-12-19): each item holds its place on the day's grid, its shape, its ink and its mark, and the day its hour lines and its columns — made up by hand here as a day of two would be handed: a brunch from 10am to 1pm, a bar in an ink, on the first minute row to the 181st line; an outing at 1pm with no end, a mark half an hour long with no ink; a line an hour from 10am to 2pm, the last one row; one column, no mark. `when: '10am'` and no place until then // MYWORDS-01 (2026-12-08): two items in their own words — its week's title 'Harbor Week', its paragraph and two chips (Brunch · Blue Gull Noodles, Dinner · Lantern Deck) until then
/** MYWORDS-01 (2026-12-08): WRITTEN's items, as the days draw them. DAYCAL-01 (2026-12-19): as bars on the day's hours — the list wears the bars' class and its columns inline; first a line an hour, aria-hidden, its rows inline and its label in a span; then each item at its rows and its columns, wearing the bar's class, a mark's shape class (a bar wears none) and its ink's class, or the plain one with none — its head and its lines as they were. '<ol class="ts-live-words"><li class="ts-live-words__item" data-live-word="true">…', each item under the one before, until then. */
const ITEMS_MARKUP = '<ol class="ts-live-words ts-live-bars" style="grid-template-columns:var(--ts-live-hours) repeat(1, minmax(0, 1fr))"><li class="ts-live-bars__hour" aria-hidden="true" style="grid-row:1 / 61"><span>10am</span></li><li class="ts-live-bars__hour" aria-hidden="true" style="grid-row:61 / 121"><span>11am</span></li><li class="ts-live-bars__hour" aria-hidden="true" style="grid-row:121 / 181"><span>12pm</span></li><li class="ts-live-bars__hour" aria-hidden="true" style="grid-row:181 / 241"><span>1pm</span></li><li class="ts-live-bars__hour" aria-hidden="true" style="grid-row:241 / 242"><span>2pm</span></li><li class="ts-live-words__item ts-live-bars__bar ts-post-ink--meals" data-live-word="true" style="grid-row:1 / 181;grid-column:2 / span 1"><p class="ts-live-words__head"><span class="ts-post-chip__kind">Brunch</span><span class="ts-live-words__name">Blue Gull Noodles</span><span class="ts-live-words__when">10am–1pm</span></p><div data-live-word-line="why"><p class="ts-live-words__label">Why I picked it</p><p class="ts-live-words__text">closest bowl to the ferry</p></div></li><li class="ts-live-words__item ts-live-bars__bar ts-live-bars__bar--mark ts-live-bars__ink--plain" data-live-word="true" style="grid-row:181 / 211;grid-column:2 / span 1"><p class="ts-live-words__head"><span class="ts-post-chip__kind">Outing</span><span class="ts-live-words__name">Outing</span><span class="ts-live-words__when">1pm</span><span class="ts-live-words__state">skipped</span></p></li></ol>';
const BARE = dayOf({ date: DATES[1] });

test('C1 MYWORDS-01 (2026-12-08): an open day in the typed post’s entry markup — the day line, the week line alone — then, only when it has some, its items, each its head and its own words, every word a text child; no card. Until then (DAYS-03, 2026-12-07): the week line’s join and title when titled, the paragraph when published and the chips’ row without the live class — the typed post’s entry, element for element', () => {
  const html = calendarOf([WRITTEN, BARE], [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', first: DATES[0] }]);
  const written = entryIn(html, DATES[0]);
  assert.deepEqual(partsOf(written), ['ts-post-entry__day', 'ts-post-entry__week'], 'the day line and the week line, in this order'); // MYWORDS-01 (2026-12-08): and ts-post-entry__story, ts-post-entry__chips until then
  assert.ok(written.includes('<p class="ts-post-entry__week">Week 1 · Mar 4–10, 2027</p><ol class="ts-live-words ts-live-bars" style="'), 'its week alone, then its items'); // DAYCAL-01 (2026-12-19): the list wears the bars' class and its columns inline; '…</p><ol class="ts-live-words">' until then // MYWORDS-01 (2026-12-08): `…${JOIN}<span>Harbor Week</span></p><p class="ts-post-entry__story">Ferry in at noon, noodles by the harbor wall.</p>` until then
  assert.equal(elementAt(written, '<ol class="ts-live-words ts-live-bars"'), ITEMS_MARKUP, 'each hour line and each item drawn as ruled'); // DAYCAL-01 (2026-12-19): the list is found by both its classes; elementAt(written, '<ol class="ts-live-words"'), 'each item drawn as ruled', until then // MYWORDS-01 (2026-12-08): the chips' row, '<div class="ts-post-entry__chips"><span class="ts-post-chip">…</span></div>', until then
  const bare = entryIn(html, DATES[1]);
  assert.deepEqual(partsOf(bare), ['ts-post-entry__day', 'ts-post-entry__week'], 'nothing recorded: the day line and the week line');
  assert.equal(bare.includes('ts-live-words'), false, 'and no list');
  assert.equal(count(bare, '<span>'), 1, 'the day line’s name alone — no title’s span');
  for (const gone of ['ts-live-chips', 'ts-live-stop', '<article', 'data-live-row', 'data-live-said', 'ts-post-entry__story', 'ts-post-entry__chips', 'class="ts-post-chip"']) assert.equal(html.includes(gone), false, `${gone}: none`); // MYWORDS-01 (2026-12-08): and the story, the chips' row and the chip
  // the typed post's own entry, for the same day: its day line, element for element — MYWORDS-01 (2026-12-08): the whole entry, element for element, until then
  const typed = renderToStaticMarkup(React.createElement(TripPostJournal, { span: 'Mar 4–5, 2027', count: '2 days', weekdays: ['Thu'], seats: calendarSeats([...DATES]), days: [WRITTEN, BARE].map((day) => ({ date: day.date, label: day.label, seat: day.seat, place: day.place, week: day.week, weekTitle: 'x', story: 'y', chips: [] })), weeks: [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', title: 'x', first: DATES[0] }], earlier: EARLIER_DAY, later: LATER_DAY, join: JOIN }));
  assert.equal(elementAt(written, '<p class="ts-post-entry__day"'), elementAt(elementAt(typed, `<div class="ts-post-entry" data-trip-post-day="${DATES[0]}"`), '<p class="ts-post-entry__day"'), 'the day line, the typed post’s own');
  const source = code(JOURNAL_FILE);
  assert.doesNotMatch(source, /\bcards\b|ReactNode|weekTitle|\.story\b|\.chips\b|dangerouslySetInnerHTML/, 'no cards prop, no published words, no chips, no HTML set'); // MYWORDS-01 (2026-12-08): source.includes('{day.story !== null && <p className="ts-post-entry__story">{day.story}</p>}') && source.includes('{day.weekTitle !== null && <>{join}<span>{day.weekTitle}</span></>}') until then
});

test('C2 MYWORDS-01 (2026-12-08): a week’s button says its when alone — a week holds no title. Until then (DAYS-03, 2026-12-07) its title after its when, only when the week was titled — as the typed post’s week does', () => {
  const html = calendarOf([WRITTEN, BARE], [{ n: 1, when: 'Week 1 · Mar 4–10, 2027', first: DATES[0] }]);
  const inner = (page: string): string => { const button = elementAt(page, '<button type="button" class="ts-post-week'); return button.slice(button.indexOf('>') + 1, -'</button>'.length); };
  assert.equal(inner(html), '<span class="ts-post-week__when">Week 1 · Mar 4–10, 2027</span>', 'its when alone'); // MYWORDS-01 (2026-12-08): titled, '…</span><span class="ts-post-week__title">Harbor Week</span>', until then
  assert.equal(html.includes('ts-post-week__title'), false);
  assert.match(code(JOURNAL_FILE), /<span className="ts-post-week__when">\{week\.when\}<\/span>\n\s*<\/button>/, 'the button’s one child'); // MYWORDS-01 (2026-12-08): '<span className="ts-post-week__when">{week.when}</span>{week.title !== null && <span className="ts-post-week__title">{week.title}</span>}' until then
});

// ── V · THE VIEW ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

// MYWORDS-01 (2026-12-08): the view takes no published days — NOTHING (two empty lists), PUBLISHED (LARK's two paragraphs and its week title, with a day and a week the stop does not hold: OUTSIDE_BEFORE, OUTSIDE_AFTER and OUTSIDE_WEEK), and the page handed them as `journal`, stood here until then
const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const shownOf = (page: string): string[] => [...page.matchAll(/<div class="ts-post-entry" data-live-day="(\d{4}-\d{2}-\d{2})"(?! hidden)/g)].map((m) => m[1]);

test('V1 MYWORDS-01 (2026-12-08): no published word is drawn — no paragraph on any day, no title on any week’s days or button; a day says its week’s line alone. Until then (DAYS-03, 2026-12-07) the published words were drawn by the stop’s own dates and weeks — a paragraph on its day, a title on its week’s days and its button — and one for a date or a week the stop did not hold, nowhere', async () => {
  for (const page of [pageOf(await COMING), pageOf(await HERE)]) {
    assert.deepEqual([count(page, 'ts-post-entry__story'), count(page, 'ts-post-week__title'), count(page, `${JOIN}<span>`)], [0, 0, 0], 'no paragraph, no week title, no join after a week'); // MYWORDS-01 (2026-12-08): LARK's two paragraphs once each on their days, 'Harbor Week' on the first week's seven days and its button, the outside words nowhere, until then
    assert.ok(entryIn(page, '2027-03-04').includes('<p class="ts-post-entry__week">Week 1 · Mar 4–10, 2027</p>') && entryIn(page, '2027-03-11').includes('<p class="ts-post-entry__week">Week 2 · Mar 11–12, 2027</p>'), 'each day its week’s line alone');
  }
  for (const said of [...LARK_DAYS.map((day) => day.story), ...LARK_WEEKS.map((week) => week.title)]) assert.equal(code(VIEW).includes(said), false, `${said}: typed nowhere in the view`);
});

test('V2 MYWORDS-01 (2026-12-08): the calendar opens on the newest day that holds a recorded item; with none, on liveOpenDay’s day — one pure function beside it, taking the stop, the days to open on and today (DAYS-03, 2026-12-07: the newest day whose paragraph was published, until then)', async () => {
  const coming = onlyStop(await COMING);
  const here = onlyStop(await HERE);
  const written = LARK_DAYS.map((day) => day.date);
  assert.deepEqual([liveJournalOpenDay(coming, written, BEFORE), liveJournalOpenDay(coming, [...written].reverse(), BEFORE), liveJournalOpenDay(here, written, DURING)], [1, 1, 1], 'the newest published day — before today’s too');
  assert.deepEqual([liveJournalOpenDay(coming, [], BEFORE), liveJournalOpenDay(here, [], DURING)], [liveOpenDay(coming, BEFORE), liveOpenDay(here, DURING)], 'none published: liveOpenDay’s day');
  assert.deepEqual([liveOpenDay(coming, BEFORE), liveOpenDay(here, DURING)], [0, 2]);
  assert.equal(liveJournalOpenDay(here, ['2027-02-28', '2027-03-20'], DURING), 2, 'a date that is no day of the stop opens none');
  const refused = (() => { try { liveJournalOpenDay(coming, written, 'Mar 6'); } catch (error) { return error; } return null; })();
  assert.ok(refused instanceof LiveStopsError && refused.message === 'liveJournalOpenDay: today "Mar 6" is not YYYY-MM-DD', 'a today that is no day, refused by name');
  assert.deepEqual(shownOf(pageOf(await HERE)), ['2027-03-04'], 'the page opens on the newest day that holds a recorded item — the 4th, read on the 6th'); // MYWORDS-01 (2026-12-08): [['2027-03-05'], ['2027-03-05']] for COMING and HERE with PUBLISHED — the newest published day — until then
  assert.deepEqual([shownOf(pageOf(await COMING)), shownOf(pageOf(await liveOf(TRIP, DURING)))], [['2027-03-04'], ['2027-03-06']], 'none recorded: liveOpenDay’s day, as it was'); // MYWORDS-01 (2026-12-08): COMING and HERE with NOTHING, [['2027-03-04'], ['2027-03-06']], until then — HERE holds a record now
  assert.ok(code(VIEW).includes('const opens = liveJournalOpenDay(stop, stop.days.filter((day) => liveDayItemsOf(stop, day).some((item) => liveRowFilled(item.row))).map((day) => day.date), liveReadDay(readAt));') && code(VIEW).includes('opens={opens}')); // SHOWALL-01 (2026-12-09): the days that hold a recorded item, read from the stop's days — every item is drawn now — '… journalDays.filter((day) => day.items.length > 0) …' until then // MYWORDS-01 (2026-12-08): '… liveJournalOpenDay(stop, journal.days.map((day) => day.date), liveReadDay(readAt));' until then
});

test('V3 MYWORDS-01 (2026-12-08): a day’s items on the page — every row of the day (SHOWALL-01, 2026-12-09; every row that holds a record until then), went, skipped or planned, a day row or the stay on the day it starts, in clock order, each by its TYPE and its name; a day with no record, and a stop coming up, draw their rows planned (none until then). Until then (DAYS-03; DAYCOST-01, 2026-12-07) its chips — the places and the cost rows marked went, the typed post’s chips’ row alone', async () => {
  const page = pageOf(await HERE);
  const list = elementAt(entryIn(page, '2027-03-04'), '<ol class="ts-live-words ts-live-bars"'); // DAYCAL-01 (2026-12-19): the open day's list wears the bars' class beside the words'; '<ol class="ts-live-words"' until then
  assert.deepEqual([...list.matchAll(/<span class="ts-post-chip__kind">([^<]*)<\/span><span class="ts-live-words__name">([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]), [['Brunch', 'Blue Gull Noodles'], ['Outing', 'Outing'], ['Harbor Hostel', 'Harbor Hostel'], ['Dinner', 'Lantern Deck'], ['Night Out', 'Pier &amp; Co / Late Room']]); // MYWORDS-01 (2026-12-08): the chips [['Brunch', 'Blue Gull Noodles'], ['Stay', 'Harbor Hostel'], ['Dinner', 'Lantern Deck'], ['Night Out', 'Pier &amp; Co / Late Room']] until then // DAYCOST-01 (2026-12-07): the stay's chip, on the day it starts, between the brunch and the dinner by its 3pm; the three alone until then
  assert.equal(entryIn(page, '2027-03-05').includes(`<span class="ts-live-words__state">${PLANNED_WORD}</span>`), true, 'not recorded: each row an item, planned'); // SHOWALL-01 (2026-12-09): .includes('ts-live-words') === false, 'not recorded: no item', until then
  assert.equal(pageOf(await COMING).includes(`<span class="ts-live-words__state">${PLANNED_WORD}</span>`), true, 'a stop coming up: its rows, each an item, planned'); // SHOWALL-01 (2026-12-09): .includes('ts-live-words') === false, 'a stop coming up: no item', until then
});

test('V4 no card on the page — no row’s when-line or foot, and no tag (MYWORDS-01, 2026-12-08: a recorded row’s WHY is drawn on its day, under its label, in its own words — drawn nowhere until then; SHOWALL-01, 2026-12-09: a planned row’s too, on each day its row is planned); the days section in the itinerary’s own words (ITIN-01, 2026-12-20: in the typed post’s until then); the view types no word of its own', async () => {
  const page = pageOf(await HERE);
  for (const gone of ['ts-live-stop', 'ts-live-chips', '<article', 'data-live-row', 'data-live-said', '@made.up_bluegull', 'Budget $10.00']) assert.equal(page.includes(gone), false, `${gone}: none`); // MYWORDS-01 (2026-12-08): 'closest bowl to the ferry', the brunch's WHY, left the list
  assert.equal(count(page, `<p class="ts-live-words__label">${LiveWords.LIVE_WHY_LABEL}</p><p class="ts-live-words__text">closest bowl to the ferry</p>`), 3, 'the brunch’s WHY, under its label, on each of its three days — recorded on the 4th, planned on the 5th and the 6th'); // SHOWALL-01 (2026-12-09): 1, 'the brunch’s WHY, once, under its label, on its day', until then — the rows not recorded drew nothing
  const days = elementAt(page, '<section id="live-journal"');
  assert.ok(days.includes(`<h2 class="ts-post-section__title">${LiveWords.LIVE_ITINERARY_WORDS.title}</h2>`) && page.includes(`>${LiveWords.LIVE_ITINERARY_WORDS.tab}</a>`)); // STOPPAGE-01 (2026-12-21): its line's part, `days.includes(`<p class="ts-post-section__intro">${LiveWords.LIVE_ITINERARY_WORDS.intro}</p>`)`, went — the view draws no section's line now (LiveStopView.tsx :105, BLOG-LIVE-01's line, which DAYS-03 never changed): removed, not re-pointed (PINS-01); its title and its tab stand // ITIN-01 (2026-12-20): the itinerary's own — SECTION_WORDS.journal.title, JOURNAL_INTRO and SECTION_WORDS.journal.tab, the typed post's, until then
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
const TOTAL_RULE = '.ts-live .ts-post-cost--own + .ts-post-total { margin-top: 12px; }'; // ACCTYPE-01 (2026-12-08): gone from the block — nothing wears it — and put back where it stood to hold the block against main's
const SPENT_RULE = '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }'; // ACCTYPE-01 (2026-12-08): the block's first rule now

test('S1 the rules only the cards wore are gone; every other line of the live block is main’s, byte for byte (ACCTYPE-01, 2026-12-08: but the total’s margin, gone, and its eighteen rules after a day’s items’) (BLOG-01, 2026-12-20: and the events’ rules, on the five lines of the picks’, which went); its header is main’s, and closes on a dated DAYS-03 sentence that names them — ACCTYPE-01’s sentence after it, before its close (CARDS-01, 2026-12-21: the kept lines main’s byte for byte, by their hash, removed — PINS-01: CARDS-01 changed :248, a line DAYS-03 never wrote)', () => {
  const css = code(GLOBALS);
  assert.equal(GONE_RULES.length, 16);
  for (const rule of GONE_RULES) assert.equal(count(css, rule), 0, `gone: ${rule}`);
  assert.doesNotMatch(css, /\.ts-live-stops?\b|\.ts-live-stop__|\.ts-live-chips\b/, 'no rule names a card or the chips’ row');
  const lines = whole(GLOBALS).split('\n');
  const first = lines.indexOf(SPENT_RULE); // ACCTYPE-01 (2026-12-08): lines.indexOf(TOTAL_RULE), the line above it, until then
  assert.ok(first > 0 && lines.indexOf(TOTAL_RULE) === -1, 'the block’s first rule, the total’s margin gone');
  const kept = [TOTAL_RULE, ...lines.slice(first, first + 19), ...lines.slice(first + 45, first + 51)]; // ACCTYPE-01 (2026-12-08): the total's margin put back where it stood, and around a day's items' eight and the eighteen after them — [...lines.slice(first, first + 20), ...lines.slice(first + 28, first + 34)] until then // MYWORDS-01 (2026-12-08): around a day's items' eight, after the count — lines.slice(first, first + 26) until then
  // CARDS-01 (2026-12-21): the kept lines by their length and hash, [5938, '7daee309a36f4a83aae35ed2c949de7d526d804d08bbe17d34da085fb9bc7c3a'] — main's :243–:257, :262–:266, :267 and :269–:273 — removed (PINS-01: CARDS-01 changed :248, a Join me card's rule's line, which DAYS-03 never wrote) // BLOG-01 (2026-12-20): the events' rules on the picks' five lines, the picks' rules gone with the picks list — [2791, 'f9632e58666c8b4e8f27006c639f85aa39a6db38d9d9582010ce29422d862c26'] until then
  assert.deepEqual(lines.slice(first + 19, first + 27).map((line) => line.slice(0, line.indexOf(' {'))), ['.ts-live .ts-live-words', '.ts-live .ts-live-words__item', '.ts-live .ts-live-words__item:first-child', '.ts-live .ts-live-words__head', '.ts-live .ts-live-words__name', '.ts-live .ts-live-words__when, .ts-live .ts-live-words__state', '.ts-live .ts-live-words__label', '.ts-live .ts-live-words__text'], 'MYWORDS-01’s eight, after the count');
  assert.deepEqual(lines.slice(first + 27, first + 45).map((line) => line.slice(0, line.indexOf(' {'))), ['.ts-live .ts-live-key__account', '.ts-live .ts-live-events__money', '.ts-live .ts-live-ledger__row', '.ts-live .ts-live-ledger__row--head', '.ts-live .ts-live-ledger__col', '.ts-live .ts-live-ledger__col--budget', '.ts-live .ts-live-ledger__label', '.ts-live .ts-live-ledger__label--first', '.ts-live .ts-live-ledger__type', '.ts-live .ts-live-ledger__amount', '.ts-live .ts-live-ledger__amount--budget', '.ts-live .ts-live-ledger__amount--actual', '.ts-live .ts-live-ledger__amount--none', '.ts-live .ts-live-ledger__row--whole', '.ts-live .ts-live-ledger__row--whole .ts-live-ledger__type', '.ts-live .ts-live-split__row', '.ts-live .ts-live-split__dot', '.ts-live .ts-live-split__sum'], 'ACCTYPE-01’s eighteen, after them — the second the events’ money line now'); // BLOG-01 (2026-12-20): '.ts-live .ts-live-events__money', on the line of '.ts-live .ts-live-picks__account', which went with the picks list, until then // ACCTYPE-01 (2026-12-08)
  assert.deepEqual([kept[25], lines[first + 51]], ['}', ''], 'to the block’s end'); // ACCTYPE-01 (2026-12-08): lines[first + 34] until then // MYWORDS-01 (2026-12-08): lines[first + 26] until then
  const header = lines.slice(first - 15, first - 1);
  assert.deepEqual([header.join('\n').length, sha256(header.join('\n'))], [2211, '592ab76ba24b2502610821ec9c1133f86743886b20ae02669bbbc472e72e9542'], 'main’s header :218–:231, its close left for the next line');
  const note = lines[first - 1];
  assert.ok(note.startsWith('   DAYS-03 (2026-12-07): the row cards left the days, and with them the rules only they wore') && note.endsWith(' */'), 'the dated sentence, closing it');
  for (const named of ['.ts-live .ts-live-chips', '.ts-live-stops, .ts-live-stop', 'its foot, budget, spent and link', "the link's hover"]) assert.ok(note.includes(named), named);
});

test('S2 the census holds over the pages, a day’s items among them (MYWORDS-01, 2026-12-08; over pages with published days until then) (STOPPAGE-01, 2026-12-21: the census went — a day’s items worn, and no published word and no chip, stand): every class the page wears is ruled — by the trip post’s port or the live block — and every class the live block rules is worn (BLOG-04, 2026-12-21: but the events section’s, set apart — neither page holds a hosted event)', async () => {
  const pages = [pageOf(await COMING), pageOf(await HERE)]; // MYWORDS-01 (2026-12-08): COMING and HERE with PUBLISHED, and COMING with NOTHING, until then
  const panel = renderToStaticMarkup(React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows: { why: { entries: 0, draft: null, published: null }, focus: { entries: 3, draft: { title: 'Harbor Days', text: 'I mapped the north cove.', at: '2027-03-05T09:00:00.000Z' }, published: { title: 'Harbor Days', text: 'I mapped the north cove.', at: '2027-03-05T10:00:00.000Z' } }, life: { entries: 2, draft: null, published: null } } }, boxes: { why: null, focus: { title: 'Harbor Days', text: 'I mapped the north cove.' }, life: null }, busy: null, said: { why: null, focus: null, life: 'the reply is not a JSON object' }, onWrite: () => undefined, onPublish: () => undefined, onEdit: () => undefined }));
  const worn = new Set([...pages, panel].flatMap((html) => [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' '))));
  assert.ok(['ts-live-words', 'ts-live-words__item', 'ts-live-words__head', 'ts-live-words__name', 'ts-live-words__when', 'ts-live-words__state', 'ts-live-words__label', 'ts-live-words__text', 'ts-post-chip__kind'].every((cls) => worn.has(cls)), 'a day’s items are worn, each of their parts'); // MYWORDS-01 (2026-12-08): ['ts-post-entry__story', 'ts-post-week__title', 'ts-post-entry__chips', 'ts-post-chip'], 'the published words and the chips are worn', until then
  assert.ok(['ts-post-entry__story', 'ts-post-week__title', 'ts-post-entry__chips', 'ts-post-chip'].every((cls) => !worn.has(cls)), 'and no published word and no chip');
  // STOPPAGE-01 (2026-12-21): the census itself — every class worn ruled by the port or the live block, and every class the block rules worn — went: a figure's bubble, on the view's lines BLOG-LIVE-01 drew and DAYS-03 never changed (LiveStopView.tsx :170–:176), wears lucide-react's own two classes and leaves the under bubble's rule unworn on these pages; removed, not re-pointed (PINS-01), with the two lists it read
});

// ── B · WHAT DOES NOT CHANGE ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('B1 the typed posts (BLOG-02, 2026-12-20: their journal alone — their view, TripPostView.tsx, a file this step never changed, no longer held), the card under the calendar, the days’ words and the stop-days route are main’s, byte for byte — but for the form AIFORM-01 asks for in the days’ words and the route (2026-12-07), and the cost rows DAYCOST-01 adds to the days’ words (2026-12-07)', () => {
  const MAIN: Readonly<Record<string, readonly [number, string]>> = {
    // BLOG-02 (2026-12-20): 'src/components/trip/TripPostView.tsx' by its length and hash — a file DAYS-03 never changed, so removed, not re-pointed (PINS-01)
    'src/components/trip/TripPostJournal.tsx': [7554, 'f80fb5ae409dd97389ffc7ec6a303f55ed9b345e2c31f4a5f183b1c2d13937a7'],
    'src/components/hub/CalendarDayStory.tsx': [22204, 'e583664a754acb928d062ce684122089b94ea73e43d53393a2df7f0b5e24d50b'], // CAL-EDIT (2026-12-07): the card reads its day again on the page's `reads` (againOf), exports BOX, STATE, PUBLISH_BUTTON and SAID, and Write wears Publish's disabled look — [20885, 'c771cda483afad3b99fc228a3a1e67a8291c8c9191c994c20d03ad8c4770521f'] until then
    'src/lib/stopDays.ts': [22420, '4f83042c58cfd4a1dbf6f9801623fa1cfee99b96c25b32a7c36d9acc9c41990d'], // DAYCOST-01 (2026-12-07): a cost row's entry on its one day (entryOfCost), daysEntriesOf reading the day's items, daysAskOf reading the costs, and the header and docs saying so — [20283, '458eb08acc0c0567f8a4ad31338878a72dd162a39bed3825e905feaade085167'] until then // AIFORM-01 (2026-12-07): DAYS_FORM, the answer line asking for it by its name, and parseDays handed the form's value — [18728, 'dcd629e545c4c250c73a6beb7034a62570a5d35d585bc87461a8fac2016eec9c'] until then
    // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: 'src/app/api/operations/stop-days/route.ts': [17064, '5cb8c0415952d8cc092618d684c42dbe81a596fdfbd59b7c8d0ed969bc563bc9'], // AIFORM-01 (2026-12-07): POST asks for its form, forced, and reads it before parseDays; its header says so — [16380, '76acba21b729f567b268d65a89af86df2576541b0df1c2e6b912825e25663a62'] until then
  };
  for (const [file, [length, sha]] of Object.entries(MAIN)) assert.deepEqual([whole(file).length, sha256(whole(file))], [length, sha], `${file}: as main (da9d97a1) holds it`);
});
