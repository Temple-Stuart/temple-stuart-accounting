/**
 * SUMMARY-02 (Alex, 2026-12-06) — a live stop's summaries on its page: the owner's panel, the published words.
 *
 * THE MIGRATION (prisma/migrations/20261206130000_summary_02_why_checks): two CHECKs for a why — its texts never blank, its published
 * text with its instant — byte for byte; schema.prisma does not change.
 * THE READ (src/lib/stopSummaryRead.ts readPublishedSummaries): one query of the owner's PUBLISHED rows — stop_id, kind, title, text —
 * answered by stop id, { why, focus, life }; a stop with none published is absent; a draft never reaches it.
 * THE LOADER (src/lib/liveStopsLoad.ts): the one kept read reads both for adminUserId(), under the key 'live-stops-5'.
 * THE PAGE (src/app/my-trip/[id]/page.tsx): liveEntryOf hands the found stop's summaries over, or all three null; the mount passes
 * them; no other line of the page moves.
 * THE VIEW (src/components/trip/LiveStopView.tsx): the line under the title is the published why — never the stay's own WHY; the
 * published focus and life are the routine section's pair, as the typed page draws its own cards, focus first; the section stands when
 * a part has hours or a card is published, the bar's card only when a part has hours; the panel sat under the head until BLOGHOME-01 (2026-12-22): the view names none now, and it is mounted on Home.
 * THE PANEL (src/components/trip/StopSummaryPanel.tsx): client-only; GET with redirect 'manual'; BLOGHOME-01 (2026-12-22): a 200 JSON draws its rows and every other reply its words, never nothing (only a 200 JSON drew it, a 5xx
 * its message, anything else nothing, until then); Write and Publish, their bodies; every refusal its own words, by the owner's ruling.
 * THE LOOK (src/app/globals.css) and THE WORDS (src/lib/liveStopWords.ts): FOCUS-01's five rules and three words gone; the panel's
 * thirteen rules and its words, each typed once.
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the view rendered with renderToStaticMarkup; the read run over a stand-in table; the panel's request run over a stand-in fetch;
 * sources read with comments stripped (TEST-TRUTH-01). No database, no request, no clock. Made-up everything: places, owners, words.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import type { LiveStopsAnswer } from '../liveStops';
import { readPublishedSummaries, StopSummaryReadError, type PublishedSummary, type PublishedWords } from '../stopSummaryRead';
import * as LIVE_WORDS from '../liveStopWords';
import {
  LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL, LIVE_SUMMARY_NOTE, LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_PUBLISH, LIVE_SUMMARY_REWRITE, LIVE_SUMMARY_SIGNED_OUT,
  LIVE_SUMMARY_SUMS_UP, LIVE_SUMMARY_TEXT_BOX, LIVE_SUMMARY_TITLE_BOX, LIVE_SUMMARY_UNREACHED, LIVE_SUMMARY_WHY_LABEL, LIVE_SUMMARY_WRITE, LIVE_WHY_LABEL, // MYWORDS-01 (2026-12-08): and LIVE_WHY_LABEL, a day's why line's
  liveReadDay, liveStopsAround, liveSummaryCountWords, liveSummaryDraftWords, liveSummaryNoWords, liveSummaryPublishedWords,
} from '../liveStopWords';
import { dayWords } from '../experienceWords';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';
import StopSummaryPanel, {
  PANEL_KINDS, SUMMARY_ROUTE, SummaryPanelView, panelOf, publishInit, send, summaryReadInit, summaryReadUrl, writeAnswerOf, writeInit,
  type PanelRows, type Reply,
} from '@/components/trip/StopSummaryPanel';
import { FLIGHT, OWNER, STAY, THREE_DAYS, TYPED, dayPlans, liveOf, onlyStop, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const MIGRATION = 'prisma/migrations/20261206130000_summary_02_why_checks/migration.sql';
const READ = 'src/lib/stopSummaryRead.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const LIVE_READ = 'src/lib/liveStopsRead.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const TYPED_VIEW = 'src/components/trip/TripPostView.tsx';
const PANEL = 'src/components/trip/StopSummaryPanel.tsx';
const WORDS = 'src/lib/liveStopWords.ts';
const GLOBALS = 'src/app/globals.css';
const ROUTE = 'src/app/api/operations/stop-summary/route.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(join(process.cwd(), dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(process.cwd(), path)).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});
/** Text written as React writes a text child. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** The element that opens at `at`, whole: its tag counted open and shut to its own close. */
const elementAt = (html: string, at: number, tag: string): string => {
  let depth = 0;
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g');
  re.lastIndex = at;
  for (let m = re.exec(html); m !== null; m = re.exec(html)) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(at, m.index + m[0].length);
  }
  return assert.fail(`<${tag}> at ${at} is never shut`);
};

// ── THE MADE-UP STOP: Port Lark, read on 2027-03-07 ───────────────────────────────────────────────────────────────────────────────

const READ_ON = '2027-03-07';
/** The stay's own WHY — the line under the title until SUMMARY-02. */
const STAY_WHY = 'a bunk by the harbor wall';
/** The flight in and the stay, each with a record that holds notes and a what: a cost row's words, drawn nowhere. */
const COST_SAID = ['qqair-notes the seat rattled', 'qqair-what drafted the week', 'qqbunk-notes thin walls', 'qqbunk-what fixed the router'];
const AIR: Plan = { ...FLIGHT, record: { outcome: 'done', cents: 43150, notes: COST_SAID[0], what: COST_SAID[1] } };
const BUNK: Plan = { ...STAY, record: { outcome: 'done', cents: 36000, notes: COST_SAID[2], what: COST_SAID[3] } };
const SWIM: Plan = { id: 'swim', kind: 'Sea Swim', account: '9960', day: '2027-03-05', start: '07:00', minutes: 60, dollars: 5, record: { outcome: 'done', what: 'mapped the cove', notes: 'cold but clear' } };
/** Day rows with words, and two cost rows with words of their own. */
const SAID = liveOf([AIR, BUNK, SWIM, ...THREE_DAYS.flatMap(dayPlans)], READ_ON);
/** The stay and one visit at a clock with no end: the stop's one part has no hours. */
const DOCK: Plan = { id: 'dock', kind: 'Dock Visit', account: '9960', day: '2027-03-05', start: '10:00', minutes: null, dollars: 5 };
const NO_HOURS = liveOf([STAY, DOCK], READ_ON);

const NOTHING: PublishedSummary = { why: null, focus: null, life: null };
const WHY = 'Came for the cove and the ferry; planned the mornings around the water.';
const FOCUS: PublishedWords = { title: 'Ship the ferry app', text: 'Four mornings at the  harbor desk, and the app shipped.' }; // two spaces: as published
const LIFE: PublishedWords = { title: 'Cold water, slow tea', text: 'A swim before the ferry, tea after it, every day.' };
const ALL: PublishedSummary = { why: WHY, focus: FOCUS, life: LIFE };

const pageOf = (answer: LiveStopsAnswer, summary: PublishedSummary): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const cardHtml = (key: 'focus' | 'life', label: string, words: PublishedWords): string => `<div class="ts-post-card" data-live-summary="${key}"><p class="ts-post-card__label">${label}</p><p class="ts-post-card__title">${esc(words.title)}</p><p class="ts-post-card__text">${esc(words.text)}</p></div>`;
const routineOf = (page: string): string | null => {
  const at = page.indexOf(`<section id="${LIVE_SECTION_IDS.routine}"`);
  return at === -1 ? null : elementAt(page, at, 'section');
};

// ── M · THE MIGRATION ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('M1 the migration holds the two CHECKs for a why, byte for byte, and nothing else; it is the newest, after SUMMARY-01’s', () => {
  const sql = code(MIGRATION);
  const statements = sql.split(';').map((part) => part.replace(/\s+/g, ' ').trim()).filter((part) => part !== '');
  assert.deepEqual(statements, [
    'ALTER TABLE "trip_stop_summaries" ADD CONSTRAINT "trip_stop_summaries_why_text" CHECK ("kind" <> \'why\' OR (("draft_text" IS NULL OR length(btrim("draft_text")) > 0) AND ("text" IS NULL OR length(btrim("text")) > 0)))',
    'ALTER TABLE "trip_stop_summaries" ADD CONSTRAINT "trip_stop_summaries_why_published_at" CHECK ("kind" <> \'why\' OR "text" IS NULL OR "published_at" IS NOT NULL)',
  ]);
  assert.ok(sql.includes('  CHECK ("kind" <> \'why\' OR (("draft_text" IS NULL OR length(btrim("draft_text")) > 0) AND ("text" IS NULL OR length(btrim("text")) > 0)));\n'), 'the first CHECK, byte for byte');
  assert.ok(sql.includes('  CHECK ("kind" <> \'why\' OR "text" IS NULL OR "published_at" IS NOT NULL);'), 'the second, byte for byte');
  const dirs = readdirSync(join(process.cwd(), 'prisma/migrations')).filter((name) => /^\d{14}_/.test(name)).sort();
  // PINS-01 (2026-12-20): its migration and the one before it, each by its place counted back from the newest — a snapshot of main; read by name
  assert.ok(dirs.includes('20261206130000_summary_02_why_checks'), 'the migration exists');
  assert.equal(dirs[dirs.indexOf('20261206130000_summary_02_why_checks') - 1], '20261206120000_summary_01_trip_stop_summaries', 'right after SUMMARY-01’s');
  assert.match(comments(MIGRATION), /schema\.prisma does not change: Prisma holds no CHECK\./);
});

// STOPPAGE-01 (2026-12-21): M2, schema.prisma's whole length and hash (232169, '90b73078…', WORKLOG-01a's), goes, with SCHEMA, read there alone — a whole-schema snapshot over lines SUMMARY-02 never made (PINS-01).

// ── R · THE READ ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

type Row = { user_id: string; stop_id: string; kind: string; title: string | null; text: string | null; published_at: Date | null; draft_title: string | null; draft_text: string | null };
const OTHER = 'owner-made-up-2';
const AT = new Date('2027-03-06T09:30:00.000Z');
const row = (user: string, stop: string, kind: string, words: { title?: string | null; text?: string | null; draft?: string | null; published?: boolean }): Row => ({
  user_id: user, stop_id: stop, kind, title: words.title ?? null, text: words.text ?? null, published_at: words.published === true ? AT : null, draft_title: null, draft_text: words.draft ?? null,
});
const TABLE: readonly Row[] = [
  row(OWNER, 'port-lark-2027-03', 'why', { text: WHY, published: true }),
  row(OWNER, 'port-lark-2027-03', 'focus', { title: FOCUS.title, text: FOCUS.text, published: true, draft: 'a newer focus, not published' }),
  row(OWNER, 'port-lark-2027-03', 'life', { draft: 'a life drafted, never published' }),
  row(OWNER, 'salt-flats-2027-04', 'life', { title: LIFE.title, text: LIFE.text, published: true }),
  row(OWNER, 'reef-end-2027-05', 'why', { draft: 'a why drafted, never published' }),
  row(OTHER, 'port-lark-2027-03', 'focus', { title: 'another owner', text: 'another owner’s focus', published: true }),
];
/** A stand-in for the one table: it keeps each call, and answers findMany by its where and its select, as Prisma would. */
const tableOf = (rows: readonly Row[]) => {
  const calls: unknown[] = [];
  const findMany = async (args: { where: Record<string, unknown>; select: Record<string, true> }) => {
    calls.push(args);
    const kept = rows.filter((r) => Object.entries(args.where).every(([key, want]) => {
      const have = (r as Record<string, unknown>)[key];
      if (typeof want === 'object' && want !== null && 'not' in want) return have !== (want as { not: unknown }).not;
      return have === want;
    }));
    return kept.map((r) => Object.fromEntries(Object.keys(args.select).map((key) => [key, (r as Record<string, unknown>)[key]])));
  };
  return { db: { trip_stop_summaries: { findMany } } as unknown as Parameters<typeof readPublishedSummaries>[0], calls };
};

test('R1 one query: the owner’s rows that are published, and of each its stop, its kind, its title and its text — no draft column', async () => {
  const { db, calls } = tableOf(TABLE);
  await readPublishedSummaries(db, OWNER);
  assert.deepEqual(calls, [{ where: { user_id: OWNER, published_at: { not: null } }, select: { stop_id: true, kind: true, title: true, text: true } }]);
  const src = code(READ);
  assert.equal(count(src, 'findMany('), 1, 'one query');
  assert.doesNotMatch(src, /draft_|findFirst|findUnique|\$queryRaw|update|create|delete|upsert/, 'no draft column, no other read, no write');
});

test('R2 answered by stop id: { why, focus, life }, each null until published; a stop with none published is absent; no draft and no other owner’s row reaches it', async () => {
  const { db } = tableOf(TABLE);
  const read = await readPublishedSummaries(db, OWNER);
  assert.deepEqual(read, {
    'port-lark-2027-03': { why: WHY, focus: FOCUS, life: null },
    'salt-flats-2027-04': { why: null, focus: null, life: LIFE },
  });
  const said = JSON.stringify(read);
  for (const never of ['a newer focus, not published', 'a life drafted, never published', 'a why drafted, never published', 'another owner']) assert.equal(said.includes(never), false, `${never}: not read`);
  assert.deepEqual(await readPublishedSummaries(tableOf([]).db, OWNER), {}, 'nothing published: an empty answer');
});

test('R3 a published row the table should never hold is refused by name — a kind not one of the three, no text, a focus or a life with no title', async () => {
  const refused = async (bad: Row, words: string): Promise<void> => {
    await assert.rejects(readPublishedSummaries(tableOf([bad]).db, OWNER), (error: unknown) => error instanceof StopSummaryReadError && error.message === words);
  };
  await refused(row(OWNER, 'port-lark-2027-03', 'mood', { title: 't', text: 'x', published: true }), 'readPublishedSummaries: the stop port-lark-2027-03 holds a published row of kind "mood" — not focus, life or why');
  await refused(row(OWNER, 'port-lark-2027-03', 'why', { published: true }), "readPublishedSummaries: the stop port-lark-2027-03's published why holds no text");
  await refused(row(OWNER, 'port-lark-2027-03', 'focus', { text: 'x', published: true }), "readPublishedSummaries: the stop port-lark-2027-03's published focus holds no title");
  await refused(row(OWNER, 'port-lark-2027-03', 'life', { text: 'x', published: true }), "readPublishedSummaries: the stop port-lark-2027-03's published life holds no title");
});

// ── L · THE LOADER ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('L1 the kept answer’s key is live-stops-17 — the owner’s reel series, by stop id (REELS-01 (2026-12-22)); live-stops-16 — each of a stop’s four figures its budget, what it paid and its difference, and a hosted event its TYPE’s WhatsApp link (STOPPAGE-01 (2026-12-21); live-stops-15, a row’s hosted event handed past as well as ahead, with `past`, BLOG-04’s (2026-12-21), until then; live-stops-14, no row marked Skipped among a stop’s places or in a place’s plan, ITIN-01’s (2026-12-20), until then; live-stops-13, every place on a stop’s plan, been or still ahead, BLOG-02’s (2026-12-20), until then; live-stops-12, a stop carrying the places he had been, BLOG-01’s (2026-12-20), until then; live-stops-11, a row’s hosted event carrying its id and its guests counted, HOST-05a’s (2026-12-19), until then; live-stops-10, a row handing its hosted event while it is still ahead, HOST-04’s, until then; HOST-04 (2026-12-18): live-stops-9, the answer meaning every trip, no seam, PASTLIVE-01’s, until then; PASTLIVE-01 (2026-12-08): live-stops-8, a stop’s types carrying their share of its hours and its fixed bookings their daily amount, MYTIME-01’s, until then; MYTIME-01 (2026-12-08): live-stops-7, a stop carrying its hours, its places picked and its ledger by account and TYPE, ACCTYPE-01, 2026-12-08, until then; live-stops-6, for the published days, DAYS-03, 2026-12-07, until then; live-stops-5, for the published summaries, before that) — and its comment says why, dated', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-17';"), 1); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then // PASTLIVE-01 (2026-12-08): 'live-stops-9' — the answer means every trip, no seam, the typed log's ids kept; 'live-stops-8' until then // MYTIME-01 (2026-12-08): 'live-stops-8' — a stop's types carry their share of its hours, its fixed bookings their daily amount; 'live-stops-7' until then // ACCTYPE-01 (2026-12-08): 'live-stops-7' — a stop carries its hours, its places picked and its ledger by account and TYPE; 'live-stops-6' until then // DAYS-03 (2026-12-07): 'live-stops-5' until then
  assert.equal(count(load, "'live-stops-"), 1, 'one key');
  assert.ok(whole(LOAD).includes("SUMMARY-02 (2026-12-06): 'live-stops-4' until the answer carried the owner's published summaries; an answer kept under that key holds none."));
  assert.ok(whole(LOAD).includes("DAYS-03 (2026-12-07): 'live-stops-5' until the answer carried the owner's published days; an answer kept under that key holds none."), 'and DAYS-03’s, dated'); // DAYS-03 (2026-12-07)
});

test('L2 the one kept read reads both for the one owner — the live stops and the published summaries, for adminUserId() — and answers the live answer and `summaries`; readLiveStops is as main holds it', () => {
  const load = code(LOAD);
  assert.ok(load.includes("import { readPublishedSummaries, type PublishedSummaries } from './stopSummaryRead';"));
  assert.ok(load.includes('export type LiveStopsLoaded = LiveStopsAnswer & { summaries: PublishedSummaries; days: PublishedDaysByStop; reels: StopReelsByStop };')); // REELS-01 (2026-12-22): and `reels: StopReelsByStop` — '… days: PublishedDaysByStop };' until then // DAYS-03 (2026-12-07): and the published days — `{ summaries: PublishedSummaries }` until then
  assert.ok(load.includes('const kept = unstable_cache(async (): Promise<LiveStopsLoaded> => {\n  const ownerId = adminUserId();\n  const [live, summaries, days, reels] = await Promise.all([readLiveStops(prisma, ownerId, new Date()), readPublishedSummaries(prisma, ownerId), readPublishedDays(prisma, ownerId), readStopReels(prisma, ownerId)]);\n  return { ...live, summaries, days, reels };\n}, [LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS });'), 'both reads, one owner id, inside the one kept read'); // REELS-01 (2026-12-22): and the owner's reel series, the fourth read of the one Promise.all — `[live, summaries, days]`, its three reads and `{ ...live, summaries, days }` until then // DAYS-03 (2026-12-07): and the published days, the third read of the one Promise.all — `[live, summaries]`, its two reads and `{ ...live, summaries }` until then
  assert.deepEqual([count(load, 'adminUserId()'), count(load, 'readPublishedSummaries('), count(load, 'readLiveStops(')], [1, 1, 1]);
  assert.ok(load.includes('export function loadLiveStops(): Promise<LiveStopsLoaded> {\n  return kept();\n}'), 'it takes nothing');
  assert.deepEqual([code(LIVE_READ).length, sha256(code(LIVE_READ))], [2018, '2b019b5e39355aa5ebf33037e391242045108b4454ff5e038ef6859531bf3a9b'], 'liveStopsRead.ts as main (f2b353f0) holds it');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('readPublishedSummaries(')).sort(), [LOAD, READ].sort(), 'the loader alone calls it — the route reads its own rows');
});

// ── P · THE PAGE ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('P1 liveEntryOf hands the found stop’s summaries over — the entry under its own id, or all three null — and the mount passes them as `summary` (PASTLIVE-01 (2026-12-08): a typed stop\'s own parts after them, in the one mount)', () => {
  const page = code(PAGE);
  assert.equal(count(page, 'summary: Object.keys(read.summaries).includes(stop.id) ? read.summaries[stop.id] : { why: null, focus: null, life: null }, own: ownOf(stop.id), reels: Object.keys(read.reels).includes(stop.id) ? read.reels[stop.id] : [], footer: await frontDoorLiveOf(async () => read) };'), 1, 'its own key, never a name every object answers to — or all three null'); // REELS-01 (2026-12-22): and the found stop's reel series — the entry under its own id, or an empty list — before the footer's read; '… own: ownOf(stop.id), footer: …' until then // FOOTER-03 (2026-12-09): the footer's read after its own parts — `… own: ownOf(stop.id) };` until then // PASTLIVE-01 (2026-12-08): a typed stop's own parts after it — `… life: null } };` until then // MYWORDS-01 (2026-12-08): no published days after it — `…, journal: Object.keys(read.days).includes(stop.id) ? read.days[stop.id] : { days: [], weeks: [] } };` until then // DAYS-03 (2026-12-07): the published days follow, the same way — `… life: null } };` until then
  assert.equal(count(page, '; image: WasHereImage | null; summary: PublishedSummary; own: LiveStopOwn | null; reels: StopReel[]; footer: FrontDoorLive }> {'), 1, 'its type'); // REELS-01 (2026-12-22): and `reels: StopReel[]` — `… own: LiveStopOwn | null; footer: FrontDoorLive }> {` until then // FOOTER-03 (2026-12-09): and `footer: FrontDoorLive` — `… own: LiveStopOwn | null }> {` until then // PASTLIVE-01 (2026-12-08): and `own: LiveStopOwn | null` — `… summary: PublishedSummary }> {` until then // MYWORDS-01 (2026-12-08): no `journal: PublishedDays` — `… summary: PublishedSummary; journal: PublishedDays }> {` until then // DAYS-03 (2026-12-07): and `journal: PublishedDays` — `summary: PublishedSummary }> {` until then
  assert.equal(count(page, '        <LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} reels={live.reels} />\n'), 1, 'handed to the view'); // REELS-01 (2026-12-22): the one mount hands the stop's reel series too — '… own={live.own} />' until then // PASTLIVE-01 (2026-12-08): the one mount, every id's, and its own parts — `{live !== null && <LiveStopView … summary={live.summary} />}` until then // MYWORDS-01 (2026-12-08): no published days — ` journal={live.journal} />}` until then // DAYS-03 (2026-12-07): and the published days — `summary={live.summary} />}` until then
  assert.equal(count(page, "import type { PublishedSummary } from '@/lib/stopSummaryRead';"), 1);
});

test('P2 no other line of the page moves: 112 lines; only :12, :66, :68, :74 and :107 changed, every other line as main (f2b353f0) holds it — its metadata among them (PASTLIVE-01 (2026-12-08): one kind of trip page — 101 lines; the summaries\' lines :12, :67, :73 and :96, every other line as PASTLIVE-01 leaves it; FOOTER-03 (2026-12-09): and the footer\'s three, :4, :35 and :98; REELS-01 (2026-12-22): every other line no longer held — lines this step never changed, PINS-01)', () => {
  const lines = whole(PAGE).split('\n');
  assert.equal(lines.length, 102, '101 lines and the last newline'); // PASTLIVE-01 (2026-12-08): 101 — entryOf, generateStaticParams and the typed render gone, ownOf in; 113, '112 lines and the last newline', until then
  // REELS-01 (2026-12-22): every other line of the page, held by its length and its sha256 with :4, :12, :35, :67, :73, :96 and :98 set aside ([8311, '5f02e3ca…']) — lines SUMMARY-02 never changed (REELS-01 changed :13 and :65 in place): removed, not re-pointed (PINS-01)
  assert.ok(lines[11].endsWith('// SUMMARY-02 (2026-12-06): a live stop\'s published summaries — on this line, so no line below moves'));
});

// ── V · THE VIEW ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('V1 the line under the title is the published why — never the stay’s own WHY, which is drawn on its day alone, in the stay’s own words (MYWORDS-01, 2026-12-08; drawn nowhere on the page until then)', async () => {
  const answer = await SAID;
  assert.equal(onlyStop(answer).line, STAY_WHY, 'the reader still hands the stay’s WHY (liveStops.ts sets `line: stay.why`) — left as it is');
  const page = pageOf(answer, ALL);
  assert.ok(page.includes(`</h1><p class="ts-post__dek">${esc(WHY)}</p><p class="ts-post__meta">`), 'the published why, under the title');
  assert.equal(count(page, 'ts-post__dek'), 1);
  for (const summary of [ALL, NOTHING]) assert.equal(count(pageOf(answer, summary), STAY_WHY), 1, 'the stay’s WHY: once, on its day'); // MYWORDS-01 (2026-12-08): includes(STAY_WHY) === false, 'the stay’s WHY: nowhere', until then
  assert.equal(count(page, `<p class="ts-live-words__label">${LIVE_WHY_LABEL}</p><p class="ts-live-words__text">${STAY_WHY}</p>`), 1, 'under its label, on the day the stay starts — and never under the title');
  const view = code(VIEW);
  assert.doesNotMatch(view, /\bstop\.line\b/, 'the view reads no stop.line');
  assert.ok(view.includes('{summary.why !== null && <p className="ts-post__dek">{summary.why}</p>}'));
});

test('V2 no line under the title when no why is published — whatever else is', async () => {
  const answer = await SAID;
  for (const summary of [NOTHING, { why: null, focus: FOCUS, life: LIFE }]) {
    const page = pageOf(answer, summary);
    assert.equal(page.includes('ts-post__dek'), false, 'no line');
    assert.ok(page.includes('</h1><p class="ts-post__meta">'), 'the title, then its meta');
  }
});

test('V3 the published focus and life: one pair, focus first, each the typed page’s own routine card with its hook — byte for byte', async () => {
  const page = pageOf(await SAID, ALL);
  assert.equal(count(page, '<div class="ts-post-pair">'), 1);
  assert.ok(page.includes(`<div class="ts-post-pair">${cardHtml('focus', LIVE_FOCUS_LABEL, FOCUS)}${cardHtml('life', LIVE_LIFE_LABEL, LIFE)}</div>`), 'focus first, each whole');
  assert.ok(page.includes('<p class="ts-post-card__text">Four mornings at the  harbor desk, and the app shipped.</p>'), 'two spaces kept: as published');
  const typed = code(TYPED_VIEW);
  const view = code(VIEW);
  const typedCard = '<div key={card.label} className="ts-post-card"><p className="ts-post-card__label">{card.label}</p><p className="ts-post-card__title">{card.title}</p><p className="ts-post-card__text">{card.text}</p></div>';
  const liveCard = '<div key={card.kind} className="ts-post-card" data-live-summary={card.kind}><p className="ts-post-card__label">{card.label}</p><p className="ts-post-card__title">{card.words.title}</p><p className="ts-post-card__text">{card.words.text}</p></div>';
  assert.equal(count(typed, `<div className="ts-post-pair">\n                {post.routine.cards.map((card) => ${typedCard})}`), 1, 'the typed page’s routine card');
  assert.equal(count(view, `<div className="ts-post-pair">\n                  {summaryCards.map((card) => ${liveCard})}`), 1, 'the live page’s: the same card, its key the kind, its hook, its words the published ones');
  assert.deepEqual(drawnOf(pageOf(await SAID, { why: null, focus: null, life: LIFE })), ['life']);
  assert.deepEqual(drawnOf(pageOf(await SAID, { why: WHY, focus: FOCUS, life: null })), ['focus']);
  assert.equal(pageOf(await SAID, { why: WHY, focus: null, life: null }).includes('ts-post-pair'), false, 'a why alone: no pair');
});
const drawnOf = (page: string): string[] => [...page.matchAll(/data-live-summary="(\w+)"/g)].map((m) => m[1]);

test('V4 the routine section stands when a type has hours OR a card is published; the bar’s card only when a type has hours (ACCTYPE-01, 2026-12-08: a part, until then)', async () => {
  // hours, nothing published: the bar's card alone
  const hours = routineOf(pageOf(await SAID, NOTHING));
  assert.ok(hours !== null && hours.includes('<div class="ts-post-bar"') && !hours.includes('ts-post-pair'), 'hours: the bar’s card, no pair');
  // hours and the cards: the bar's card, then the pair
  const both = routineOf(pageOf(await SAID, ALL));
  assert.ok(both !== null && both.indexOf('<div class="ts-post-bar"') < both.indexOf('<div class="ts-post-pair">'), 'the bar’s card, then the pair');
  // no hours, nothing published: no section, and no tab for it
  const stop = onlyStop(await NO_HOURS);
  assert.deepEqual(stop.parts.map((part) => [part.kind, part.minutes]), [['Dock Visit', 0]], 'one part, and it has no hours');
  const bare = pageOf(await NO_HOURS, NOTHING);
  assert.equal(routineOf(bare), null, 'no section');
  assert.equal(bare.includes(`href="#${LIVE_SECTION_IDS.routine}"`), false, 'no tab');
  // no hours, a card published: the section, its pair alone
  for (const summary of [ALL, { why: null, focus: null, life: LIFE }]) {
    const page = pageOf(await NO_HOURS, summary);
    const routine = routineOf(page);
    assert.ok(routine !== null, 'the section stands');
    assert.ok(page.includes(`href="#${LIVE_SECTION_IDS.routine}"`), 'and its tab');
    assert.equal(routine.includes('ts-post-bar'), false, 'no bar’s card');
    assert.ok(routine.endsWith(`<div class="ts-post-stack"><div class="ts-post-pair">${drawnOf(routine).map((key) => cardHtml(key as 'focus' | 'life', key === 'focus' ? LIVE_FOCUS_LABEL : LIVE_LIFE_LABEL, key === 'focus' ? FOCUS : LIFE)).join('')}</div></div></section>`), 'the pair alone');
  }
  const view = code(VIEW);
  assert.ok(view.includes("(key !== 'routine' || hasHours || summaryCards.length > 0)"), 'the rule, by source');
  assert.ok(view.includes('const hasHours = stop.hours.some((account) => account.types.length > 0);')); // ACCTYPE-01 (2026-12-08): a type has hours — the reader's hours, by account and TYPE; 'const hasHours = stop.parts.some((part) => part.minutes > 0);', a part, until then
});

test('V5 no raw entry and no fold: the rows’ notes and whats are drawn nowhere — a day’s item carries its WHY alone (ITIN-01, 2026-12-20; until then drawn on their day, once, in their own words — the stay’s too; the flight’s, landing on no day of the stop, nowhere — MYWORDS-01, 2026-12-08; drawn nowhere from DAYS-03, 2026-12-07 — on their day cards until then — a cost row’s nowhere)', async () => {
  const answer = await SAID;
  const page = pageOf(answer, ALL);
  for (const gone of ['ts-live-said-', 'data-live-said-card', '<details', 'Show all']) assert.equal(count(page, gone), 0, `${gone}: none`);
  assert.deepEqual(COST_SAID.map((said) => count(page, said)), [0, 0, 0, 0], 'the stay’s and the flight’s, nowhere'); // ITIN-01 (2026-12-20): [0, 0, 1, 1], 'the stay’s, once each, on its day; the flight’s, nowhere', until then // MYWORDS-01 (2026-12-08): for (const said of COST_SAID) — `…: nowhere` — until then
  for (const said of ['mapped the cove', 'cold but clear']) assert.equal(count(page, said), 0, `${said}: nowhere`); // ITIN-01 (2026-12-20): 1, `once, on its day`, until then // MYWORDS-01 (2026-12-08): 0, `nowhere — its day card is gone`, until then // DAYS-03 (2026-12-07): 1, `once — on its day card`, until then
  const stop = onlyStop(answer);
  assert.ok(stop.costs.some((cost) => cost.row.notes === COST_SAID[0]) && stop.costs.some((cost) => cost.row.what === COST_SAID[3]), 'the cost rows hold them');
});

test('V6 a published why, title or text that looks like markup is drawn as text — a text child, never HTML', async () => {
  const markup: PublishedSummary = { why: '<i>why</i> & so', focus: { title: '<b>bold</b> title', text: 'R&amp;D <script>x</script>' }, life: null };
  const page = pageOf(await SAID, markup);
  assert.ok(page.includes('<p class="ts-post__dek">&lt;i&gt;why&lt;/i&gt; &amp; so</p>'));
  assert.ok(page.includes('<p class="ts-post-card__title">&lt;b&gt;bold&lt;/b&gt; title</p><p class="ts-post-card__text">R&amp;amp;D &lt;script&gt;x&lt;/script&gt;</p>'));
  assert.equal(count(page, '<script'), 0);
  assert.equal(count(page, '<b>bold'), 0);
  assert.doesNotMatch(code(VIEW), /dangerouslySetInnerHTML|innerHTML/, 'the view sets no HTML');
});

test('V7 the view names no owner’s panel — BLOGHOME-01 (2026-12-22): where it stood, after the head and its photo and before the figures, a dated comment stands, and the panel is mounted on Home (it stood there, handed the stop’s id, until then) — and the page kept for everyone holds none of it', async () => {
  const view = code(VIEW);
  assert.match(view, /          \)\}\n        <\/div>\n        \{ +\}\n        <div className="ts-post-tiles">/, 'after the hero, before the tiles: a comment alone'); // BLOGHOME-01 (2026-12-22): re-pointed — the mount stood there, view.includes('          )}\n        </div>\n        <StopSummaryPanel stopId={stop.id} />\n        <div className="ts-post-tiles">'), 'after the hero, before the tiles', until then
  assert.equal(count(view, 'StopSummaryPanel'), 0, 'the view names no panel: no mount, no import'); // BLOGHOME-01 (2026-12-22): re-pointed — count(view, '<StopSummaryPanel ') was 1 until then
  assert.match(whole(VIEW).split('\n')[165], /^ {8}\{\/\* BLOGHOME-01 \(Alex, 2026-12-22\): the owner's panel — `<StopSummaryPanel stopId=\{stop\.id\} \/>`, SUMMARY-02's — stood here, [^*]*it is mounted on Home's "Your blog" card[^*]*\*\/\}$/, ':166, the dated comment'); // BLOGHOME-01 (2026-12-22): re-pointed — view.includes("import StopSummaryPanel from './StopSummaryPanel';") until then
  const page = pageOf(await SAID, ALL);
  for (const none of ['ts-live-summary', 'data-live-summary-panel', 'data-live-summary-row', LIVE_SUMMARY_NOTE]) assert.equal(page.includes(none), false, `${none}: not on the server's page`);
  assert.ok(page.includes('</div><div class="ts-post-tiles">'), 'the hero, then the tiles, on the server');
});

// ── C · THE PANEL ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const STOP_ID = 'port-lark-2027-03';
const AT_ISO = '2027-03-06T09:30:00.000Z';
const ROWS: PanelRows = {
  why: { entries: 0, draft: null, published: null },
  focus: { entries: 3, draft: null, published: null },
  life: { entries: 2, draft: { title: LIFE.title, text: LIFE.text, at: AT_ISO }, published: { title: LIFE.title, text: LIFE.text, at: AT_ISO } }, // SUMMARY-03 (2026-12-07): a row's published words beside their instant, as the route answers them; published: { at: AT_ISO } until then
};
const GET_BODY = { stop: STOP_ID, why: { draft: null, published: null, entries: 0 }, focus: { draft: null, published: null, entries: 3 }, life: { draft: { title: LIFE.title, text: LIFE.text, entries: 2, at: AT_ISO }, published: { title: LIFE.title, text: LIFE.text, at: AT_ISO }, entries: 2 } };
const answered = (status: number, body: Readonly<Record<string, unknown>> | null): Reply => ({ kind: 'answered', status, body });
const BOXES_NONE = { why: null, focus: null, life: null } as const;
const SAID_NONE = { why: null, focus: null, life: null } as const;
const noop = (): void => undefined;
const panelHtml = (props: Partial<React.ComponentProps<typeof SummaryPanelView>>): string => renderToStaticMarkup(React.createElement(SummaryPanelView, {
  draw: { draw: 'rows', rows: ROWS }, boxes: { ...BOXES_NONE, life: { title: LIFE.title, text: LIFE.text } }, busy: null, said: SAID_NONE, onWrite: noop, onPublish: noop, onEdit: noop, ...props,
}));

/** Runs `run` with fetch answered by `answer`, the calls kept; fetch is put back after. */
async function withFetch<T>(answer: (url: string, init: RequestInit) => Promise<Response>, run: () => Promise<T>): Promise<{ result: T; calls: [string, RequestInit][] }> {
  const calls: [string, RequestInit][] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push([url, init]);
    return answer(url, init);
  }) as typeof fetch;
  try {
    return { result: await run(), calls };
  } finally {
    globalThis.fetch = real;
  }
}
const json = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('C1 every request goes with redirect ‘manual’ and the page’s own cookies — the read, Write and Publish alike — to the owner-only route, and fetch is called in one place', async () => {
  const SAME = { redirect: 'manual', credentials: 'same-origin' };
  assert.deepEqual(summaryReadInit, SAME, 'the read: GET, no body');
  for (const init of [writeInit(STOP_ID, 'focus'), publishInit(STOP_ID, 'life', { title: 't', text: 'x' }), publishInit(STOP_ID, 'why', { title: null, text: 'x' })]) {
    assert.deepEqual([init.redirect, init.credentials], ['manual', 'same-origin']);
  }
  assert.equal(SUMMARY_ROUTE, '/api/operations/stop-summary');
  assert.ok(existsSync(join(process.cwd(), ROUTE)), 'SUMMARY-01’s route');
  assert.equal(summaryReadUrl(STOP_ID), '/api/operations/stop-summary?stop=port-lark-2027-03');
  assert.equal(summaryReadUrl('a b&c'), '/api/operations/stop-summary?stop=a%20b%26c', 'the id encoded');
  const { calls } = await withFetch(async () => json(200, GET_BODY), () => send(summaryReadUrl(STOP_ID), summaryReadInit));
  assert.deepEqual(calls, [[summaryReadUrl(STOP_ID), SAME]], 'the read sent as built');
  const panel = code(PANEL);
  assert.equal(count(panel, 'fetch('), 1, 'one call of fetch');
  assert.ok(panel.includes('res = await fetch(url, init);'));
  assert.deepEqual([count(panel, 'send(summaryReadUrl(stopId), summaryReadInit)'), count(panel, 'send(SUMMARY_ROUTE, writeInit(stopId, kind))'), count(panel, 'send(SUMMARY_ROUTE, publishInit(stopId, kind, box))')], [1, 1, 1], 'each request with its own init');
  assert.equal(count(panel, "const SAME = { redirect: 'manual', credentials: 'same-origin' } as const;"), 1);
});

test('C2 a 200 JSON draws the rows; every other reply draws the panel with its words, never nothing — BLOGHOME-01 (2026-12-22): a redirect and a 401 signed out, a read that never arrived no connection, a 404, a 429 and a 400 the route’s own, any other “the route answered N with no words” (each of them drew nothing until then); a 5xx draws the panel with its own message', async () => {
  assert.deepEqual(panelOf(answered(200, GET_BODY)), { draw: 'rows', rows: ROWS });
  for (const [reply, words] of [[{ kind: 'redirected' }, LIVE_SUMMARY_SIGNED_OUT], [{ kind: 'unreached' }, LIVE_SUMMARY_UNREACHED], [answered(401, { error: 'Unauthorized' }), LIVE_SUMMARY_SIGNED_OUT], [answered(404, { error: 'Not found' }), 'Not found'], [answered(403, { error: 'Forbidden' }), liveSummaryNoWords(403)], [answered(429, { error: 'Too many' }), 'Too many'], [answered(400, { message: 'bad' }), 'bad'], [answered(200, null), liveSummaryNoWords(200)], [answered(302, null), liveSummaryNoWords(302)]] as const) {
    assert.deepEqual(panelOf(reply), { draw: 'words', words }, JSON.stringify(reply)); // BLOGHOME-01 (2026-12-22): re-pointed — the same nine replies, each its words, by name; { draw: 'nothing' } for all nine until then
  }
  assert.deepEqual(panelOf(answered(500, { error: 'Internal', message: 'the made-up database is down' })), { draw: 'words', words: 'the made-up database is down' });
  assert.deepEqual(panelOf(answered(503, null)), { draw: 'words', words: 'the route answered 503 with no words' }, 'a 5xx that is no JSON: said as such');
  assert.deepEqual(panelOf(answered(500, { error: 'only an error' })), { draw: 'words', words: 'the route answered 500 with no words' }, 'never another field in its place');
  assert.deepEqual(panelOf(answered(200, { stop: STOP_ID })), { draw: 'words', words: 'the route answered 200 with no words' }, 'a 200 JSON whose rows cannot be read');
  // the request read once: a redirect stays a redirect; an answer that is no JSON holds no body; a request that never arrived
  const opaque = { type: 'opaqueredirect', status: 0, headers: new Headers() } as unknown as Response;
  assert.deepEqual((await withFetch(async () => opaque, () => send(summaryReadUrl(STOP_ID), summaryReadInit))).result, { kind: 'redirected' });
  assert.deepEqual((await withFetch(async () => new Response('<html>a sign-in page</html>', { status: 200, headers: { 'content-type': 'text/html' } }), () => send(summaryReadUrl(STOP_ID), summaryReadInit))).result, answered(200, null));
  assert.deepEqual((await withFetch(async () => new Response('{not json', { status: 500, headers: { 'content-type': 'application/json' } }), () => send(summaryReadUrl(STOP_ID), summaryReadInit))).result, answered(500, null));
  assert.deepEqual((await withFetch(async () => { throw new TypeError('made-up: offline'); }, () => send(summaryReadUrl(STOP_ID), summaryReadInit))).result, { kind: 'unreached' });
  assert.deepEqual((await withFetch(async () => json(404, { error: 'Not found' }), () => send(summaryReadUrl(STOP_ID), summaryReadInit))).result, answered(404, { error: 'Not found' }));
});

test('C3 the three methods’ bodies: GET none; Write POSTs { stop, kind }; Publish PATCHes { stop, kind, title, text } with the boxes’ words — a why its text alone', () => {
  assert.equal(summaryReadInit.method, undefined, 'GET');
  assert.equal(summaryReadInit.body, undefined);
  const write = writeInit(STOP_ID, 'focus');
  assert.deepEqual([write.method, write.headers, write.body], ['POST', { 'Content-Type': 'application/json' }, '{"stop":"port-lark-2027-03","kind":"focus"}']);
  const life = publishInit(STOP_ID, 'life', { title: 'Cold water', text: 'tea after it' });
  assert.deepEqual([life.method, life.headers, life.body], ['PATCH', { 'Content-Type': 'application/json' }, '{"stop":"port-lark-2027-03","kind":"life","title":"Cold water","text":"tea after it"}']);
  assert.equal(publishInit(STOP_ID, 'focus', { title: FOCUS.title, text: FOCUS.text }).body, JSON.stringify({ stop: STOP_ID, kind: 'focus', title: FOCUS.title, text: FOCUS.text }));
  assert.equal(publishInit(STOP_ID, 'why', { title: null, text: WHY }).body, JSON.stringify({ stop: STOP_ID, kind: 'why', text: WHY }), 'a why: its text alone');
});

test('C4 three rows — the line under the title, The focus, The life — each its label, its “Sums up every …” line, its count and its states; Write disabled at no entry and while a request is out; Rewrite once a draft stands; Publish with the boxes', () => {
  const html = panelHtml({});
  assert.ok(html.startsWith(`<section class="ts-live-summary" data-live-summary-panel="true" aria-label="${LIVE_SUMMARY_NOTE}"><p class="ts-live-summary__note">${LIVE_SUMMARY_NOTE}</p>`));
  assert.deepEqual([...html.matchAll(/data-live-summary-row="(\w+)"/g)].map((m) => m[1]), [...PANEL_KINDS]);
  assert.deepEqual(PANEL_KINDS, ['why', 'focus', 'life']);
  assert.deepEqual([...html.matchAll(/<p class="ts-live-summary__label">([^<]*)<\/p>/g)].map((m) => m[1]), [LIVE_SUMMARY_WHY_LABEL, LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL]);
  assert.deepEqual([...html.matchAll(/<p class="ts-live-summary__sums">([^<]*)<\/p>/g)].map((m) => m[1]), [LIVE_SUMMARY_SUMS_UP.why, LIVE_SUMMARY_SUMS_UP.focus, LIVE_SUMMARY_SUMS_UP.life]);
  const states = [...html.matchAll(/<p class="ts-live-summary__state">([^<]*)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(states, ['Nothing typed yet', LIVE_SUMMARY_NOT_PUBLISHED, '3 typed', LIVE_SUMMARY_NOT_PUBLISHED, '2 typed', liveSummaryPublishedWords(AT_ISO), liveSummaryDraftWords(AT_ISO)]);
  const button = (kind: string, what: 'write' | 'publish'): string | undefined => new RegExp(`<button [^>]*data-live-summary-${what}="${kind}"[^>]*>([^<]*)</button>`).exec(html)?.[0];
  assert.match(button('why', 'write') ?? '', /disabled=""/, 'no entry: Write disabled');
  assert.doesNotMatch(button('focus', 'write') ?? 'missing', /disabled/, 'entries: Write enabled');
  assert.ok((button('focus', 'write') ?? '').includes('class="ts-live-summary__button ts-live-summary__button--primary"') && (button('focus', 'write') ?? '').endsWith(`>${LIVE_SUMMARY_WRITE}</button>`), 'no draft: Write, filled');
  assert.ok((button('life', 'write') ?? '').endsWith(`>${LIVE_SUMMARY_REWRITE}</button>`) && (button('life', 'write') ?? '').includes('class="ts-live-summary__button"'), 'a draft: Rewrite, not filled');
  assert.ok((button('life', 'publish') ?? '').includes('class="ts-live-summary__button ts-live-summary__button--primary"') && (button('life', 'publish') ?? '').endsWith(`>${LIVE_SUMMARY_PUBLISH}</button>`), 'a draft: Publish, filled');
  assert.equal(button('focus', 'publish'), undefined, 'no draft: no Publish');
  assert.ok(html.includes(`<input class="ts-live-summary__box" aria-label="${LIVE_SUMMARY_TITLE_BOX}" value="${esc(LIFE.title)}"/>`), 'the title box');
  assert.ok(html.includes(`<textarea class="ts-live-summary__box ts-live-summary__box--text" aria-label="${LIVE_SUMMARY_TEXT_BOX}" rows="5">${esc(LIFE.text)}</textarea>`), 'the text box');
  const whyBox = panelHtml({ boxes: { ...BOXES_NONE, why: { title: null, text: WHY } } });
  const whyRow = /<div class="ts-live-summary__row" data-live-summary-row="why">[\s\S]*?<\/div><\/div>/.exec(whyBox)?.[0] ?? '';
  assert.ok(whyRow.includes('<textarea') && !whyRow.includes('<input'), 'a why: its text box alone');
  // while a request is out, every button is disabled
  const busy = panelHtml({ busy: 'focus' });
  assert.equal(count(busy, '<button '), 4);
  assert.equal(count(busy, 'disabled=""'), 4, 'all four');
  assert.ok(code(PANEL).includes('disabled={row.entries === 0 || busy !== null}'));
});

test('C5 every refusal shows its own words — the owner’s ruling, 2026-12-06: 429 and 404 the body’s error; 400, 409, 413, 502 and a 5xx its message; a redirect or a 401 signed out; no JSON or no such field “the route answered N with no words”; no connection by name', () => {
  assert.deepEqual(writeAnswerOf({ kind: 'unreached' }), { ok: false, words: LIVE_SUMMARY_UNREACHED });
  assert.deepEqual(writeAnswerOf({ kind: 'redirected' }), { ok: false, words: LIVE_SUMMARY_SIGNED_OUT });
  assert.deepEqual(writeAnswerOf(answered(401, { error: 'Unauthorized' })), { ok: false, words: LIVE_SUMMARY_SIGNED_OUT });
  const BOTH_FIELDS = { error: 'the error field', message: 'the message field' };
  for (const status of [404, 429]) assert.deepEqual(writeAnswerOf(answered(status, BOTH_FIELDS)), { ok: false, words: 'the error field' }, `${status}: error`);
  for (const status of [400, 409, 413, 502, 500, 503]) assert.deepEqual(writeAnswerOf(answered(status, BOTH_FIELDS)), { ok: false, words: 'the message field' }, `${status}: message`);
  for (const [status, body] of [[429, { message: 'm' }], [404, { message: 'm' }], [409, { error: 'e' }], [502, { error: 'e' }], [500, null], [409, { message: 7 }]] as const) {
    assert.deepEqual(writeAnswerOf(answered(status, body)), { ok: false, words: liveSummaryNoWords(status) }, `${status} ${JSON.stringify(body)}: no words — never another field`);
  }
  assert.deepEqual(writeAnswerOf(answered(403, BOTH_FIELDS)), { ok: false, words: 'the route answered 403 with no words' }, 'a status the ruling names no field for');
  assert.deepEqual(writeAnswerOf(answered(200, { draft: { title: 't', text: 'x', at: AT_ISO } })), { ok: true, body: { draft: { title: 't', text: 'x', at: AT_ISO } } });
  assert.deepEqual([LIVE_SUMMARY_SIGNED_OUT, LIVE_SUMMARY_UNREACHED, liveSummaryNoWords(413)], ['signed out — sign in again', 'no connection: the request did not reach the server', 'the route answered 413 with no words']);
  // drawn in its row, as text
  const html = panelHtml({ said: { ...SAID_NONE, focus: 'nothing is typed for <b>focus</b> on this stop yet' } });
  assert.ok(html.includes('<p class="ts-live-summary__said" role="alert">nothing is typed for &lt;b&gt;focus&lt;/b&gt; on this stop yet</p>'));
  const words = renderToStaticMarkup(React.createElement(SummaryPanelView, { draw: { draw: 'words', words: 'the made-up database is down' }, boxes: BOXES_NONE, busy: null, said: SAID_NONE, onWrite: noop, onPublish: noop, onEdit: noop }));
  assert.equal(words, `<section class="ts-live-summary" data-live-summary-panel="true" aria-label="${LIVE_SUMMARY_NOTE}"><p class="ts-live-summary__note">${LIVE_SUMMARY_NOTE}</p><p class="ts-live-summary__said" role="alert">the made-up database is down</p></section>`, 'a 5xx: the panel with its words alone');
  assert.doesNotMatch(code(PANEL), /dangerouslySetInnerHTML|innerHTML/);
});

test('C6 client-only: it is a client file, draws nothing on the server, and stores nothing in the browser', () => {
  assert.ok(whole(PANEL).startsWith("'use client';\n"), 'a client file');
  assert.equal(renderToStaticMarkup(React.createElement(StopSummaryPanel, { stopId: STOP_ID })), '', 'nothing until its read answers');
  assert.doesNotMatch(code(PANEL), /localStorage|sessionStorage|document\.cookie|indexedDB|caches\.|window\.name/, 'nothing kept in the browser');
  assert.doesNotMatch(code(VIEW), /'use client'/, 'the view stays a server file');
});

test('C7 the panel’s words are typed once, in the live words leaf — the panel and the live page’s other files type none; a time is worded by dayWords of liveReadDay, as the read line is', () => {
  const words = code(WORDS);
  const panel = code(PANEL);
  const livePage = [PANEL, VIEW, PAGE, 'src/components/trip/LiveStopJournal.tsx', 'src/lib/liveStops.ts'];
  /** A word typed: a phrase anywhere; a single word as a literal or as JSX text — not inside a name such as WriteAnswer. */
  const typesIt = (src: string, word: string): boolean => (word.includes(' ') ? src.includes(word) : [`'${word}'`, `"${word}"`, `\`${word}\``, `>${word}<`].some((form) => src.includes(form)));
  const typed = [LIVE_SUMMARY_NOTE, LIVE_SUMMARY_WHY_LABEL, ...Object.values(LIVE_SUMMARY_SUMS_UP), LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_WRITE, LIVE_SUMMARY_REWRITE, LIVE_SUMMARY_PUBLISH, LIVE_SUMMARY_TITLE_BOX, LIVE_SUMMARY_TEXT_BOX, LIVE_SUMMARY_SIGNED_OUT, LIVE_SUMMARY_UNREACHED];
  for (const word of typed) {
    assert.equal(count(words, Object.values(LIVE_SUMMARY_SUMS_UP).includes(word) ? `\`Sums up every \${headWordOf('${(['why', 'what', 'notes'] as const)[Object.values(LIVE_SUMMARY_SUMS_UP).indexOf(word)]}')}\`` : `'${word}'`), 1, `${word}: typed once in the leaf`); // SHEETWORDS-01 (2026-12-21): re-pointed — the three "Sums up every …" lines name their column through headWordOf, typed once as a template
    assert.deepEqual(livePage.filter((file) => typesIt(code(file), word)), [], `${word}: in no other file of the live page`);
  }
  for (const literal of ['Nothing typed yet', ' typed`', 'Published ', 'Draft written ', 'with no words']) assert.equal(count(panel, literal), 0, `the panel types no “${literal}”`);
  assert.deepEqual([liveSummaryCountWords(0), liveSummaryCountWords(1), liveSummaryCountWords(12)], ['Nothing typed yet', '1 typed', '12 typed']);
  assert.equal(liveSummaryPublishedWords(AT_ISO), `Published ${dayWords(liveReadDay(AT_ISO))}`);
  assert.equal(liveSummaryDraftWords(AT_ISO), `Draft written ${dayWords(liveReadDay(AT_ISO))}`);
  assert.deepEqual([liveSummaryPublishedWords(AT_ISO), liveSummaryDraftWords(AT_ISO)], ['Published Mar 6, 2027', 'Draft written Mar 6, 2027'], 'the day alone, as the read line says it');
});

// ── K · THE LOOK ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const PANEL_RULES = [
  '.ts-live .ts-live-summary { margin-top: clamp(20px, 2.4vw, 32px); padding: 18px 20px 20px; border: 1.5px dashed var(--ts-hero-violet-2); border-radius: 14px; background-color: var(--ts-ps-wash); }',
  '.ts-live .ts-live-summary__note { margin: 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-hero-violet-2); }',
  '.ts-live .ts-live-summary__row { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--ts-fs-rule); }',
  '.ts-live .ts-live-summary__label { margin: 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-summary__sums { margin: 4px 0 0; font-size: 15px; line-height: 1.5; color: var(--ts-fs-ink); }',
  '.ts-live .ts-live-summary__state { margin: 2px 0 0; font-family: var(--font-mono); font-size: 12px; line-height: 1.4; color: var(--ts-fs-ink-soft); }',
  '.ts-live .ts-live-summary__box { display: block; box-sizing: border-box; width: 100%; margin-top: 10px; padding: 8px 10px; border: 1px solid var(--ts-fs-chip-line); border-radius: 8px; background-color: rgb(var(--ts-fs-white)); font: inherit; font-size: 15px; line-height: 1.5; color: var(--ts-fs-ink); }',
  '.ts-live .ts-live-summary__box--text { resize: vertical; }',
  '.ts-live .ts-live-summary__buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }',
  '.ts-live .ts-live-summary__button { min-height: 36px; padding: 6px 16px; border: 1px solid var(--ts-hero-violet-2); border-radius: 999px; background-color: transparent; font-family: var(--font-mono); font-size: 12px; font-weight: 600; letter-spacing: 0.06em; color: var(--ts-hero-violet-2); cursor: pointer; }',
  '.ts-live .ts-live-summary__button--primary { background-color: var(--ts-hero-violet-2); color: rgb(var(--ts-fs-white)); }',
  '.ts-live .ts-live-summary__button:disabled { opacity: 0.45; cursor: not-allowed; }',
  '.ts-live .ts-live-summary__said { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: rgb(var(--ts-red)); overflow-wrap: anywhere; }',
];

test('K1 the panel’s thirteen rules, byte for byte, in the live block where FOCUS-01’s five stood — each beginning at the page’s root class, every colour a :root token: a dashed violet box, small mono labels, pill buttons with the next step filled', () => {
  const css = code(GLOBALS);
  const spent = '.ts-live .ts-live-split__spent { display: block; margin-top: 2px; }';
  assert.ok(css.includes(`${spent}\n${PANEL_RULES.join('\n')}\n.ts-live .ts-live-events { `), 'in place, in order'); // BLOG-01 (2026-12-20): then the events' bubbles and rows, on the line of the pick's rule, which went — '.ts-live-pick { ' until then // DAYS-03 (2026-12-07): then the pick's — the foot's, '.ts-live-stop__foot { ', gone with the cards, until then
  for (const rule of PANEL_RULES) assert.equal(count(css, rule), 1, rule.split(' {')[0]);
  assert.equal(count(css, '.ts-live-summary'), 13, 'no other rule names the panel');
  assert.equal(count(css, '.ts-live-said-'), 0, 'FOCUS-01’s five are gone');
  const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
  for (const rule of PANEL_RULES) {
    assert.ok(rule.startsWith('.ts-live .ts-live-summary'), 'begins at the root class');
    assert.doesNotMatch(rule, /#[0-9a-fA-F]{3,8}\b/, 'no hex');
    assert.doesNotMatch(rule.replace(/rgb\(var\(--ts-[\w-]+\)\)/g, ''), /rgba?\(/, 'an rgb() wraps a token alone');
    for (const [, token] of rule.matchAll(/var\((--ts-[\w-]+)\)/g)) assert.equal([...root.matchAll(new RegExp(`(^|[\\s;{])${token}\\s*:`, 'gm'))].length, 1, `${token}: in :root`);
  }
  assert.ok(PANEL_RULES[0].includes('border: 1.5px dashed var(--ts-hero-violet-2)'), 'a dashed violet box');
  assert.ok([PANEL_RULES[1], PANEL_RULES[3]].every((rule) => rule.includes('font-family: var(--font-mono); font-size: 11px;')), 'small mono labels');
  assert.ok(PANEL_RULES[9].includes('border-radius: 999px') && PANEL_RULES[10].includes('background-color: var(--ts-hero-violet-2)'), 'pill buttons, the next step filled');
});

test('K2 the live block’s header: FOCUS-01’s sentence is gone and SUMMARY-02’s, dated, names the panel and says FOCUS-01’s cards are gone — DAYS-03’s, on the next line, closes it (DAYS-03, 2026-12-07; SUMMARY-02’s closed it until then)', () => {
  const said = comments(GLOBALS);
  assert.equal(count(said, "FOCUS-01 (Alex, 2026-12-06): and the stop's two cards under its day"), 0);
  assert.equal(count(said, "SUMMARY-02 (Alex, 2026-12-06): and the owner's panel under the head (.ts-live-summary and its parts, StopSummaryPanel.tsx) — a dashed violet box, small mono labels, the draft's two boxes, pill buttons with the next step filled, and a refusal's words — drawn in the browser alone; FOCUS-01's two cards of every typed what and notes, and their fold (.ts-live-said-…), are gone.\n   DAYS-03 (2026-12-07): the row cards left the days"), 1); // DAYS-03 (2026-12-07): '… are gone. */' — SUMMARY-02's sentence closing the header — until then
});

// ── W · THE WORDS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('W1 FOCUS-01’s three words are gone — liveSaidCards, liveSaidMoreWords, LIVE_SAID_SHOWN — from the leaf and from every file under src; the two labels stay', () => {
  for (const name of ['liveSaidCards', 'liveSaidMoreWords', 'LIVE_SAID_SHOWN']) {
    assert.equal(name in LIVE_WORDS, false, `${name}: not exported`);
    assert.deepEqual(srcFiles().filter((file) => code(file).includes(name)), [], `${name}: named nowhere`);
  }
  assert.deepEqual([LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL], ['The focus', 'The life']);
});
