/**
 * REELS-01 (Alex, 2026-12-22): A STOP'S POST ENDS WITH ITS REEL SERIES — a swipe row of the reels themselves, each in
 * Instagram's own player — and a box on Home where the owner pastes a stop's reel addresses.
 *   A1 AN ADDRESS · S1 THE SERIES · M1 THE MIGRATION, BY NAME · R1 THE ROUTE · L1 THE READ AND THE PAGE
 *   V1 THE SECTION, RENDERED · H1 HOME · P1 THE POLICY
 * The rules RUN (src/lib/stopReels.ts). The route RUNS on a stand-in prisma (worklog01c.test.ts's way: its code transpiled,
 * every import handed in): the stand-in honours the where, the select and the order it is asked, refuses as the migration's
 * CHECKs, unique indexes and foreign key do — the url's CHECK read out of migration.sql and run — and rolls a transaction back.
 * The kept read and the stop page RUN the same way. The section, the Home card and Home's first paint are RENDERED
 * (renderToStaticMarkup); the stop is the live tests' made-up trip (liveStopFixture.ts). The policy is next.config.ts's own
 * headers(), each path matched by Next's own matcher, as Next builds a header rule's. Every file is read through the one reader
 * (src/lib/sourceText.ts). This file pins this step's own files only (PINS-01). Every stop, reel code, account name and address
 * here is made up. No database, no browser, no network — and no real reel: nothing here can load Instagram.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'; // DASH-09 (2027-01-02): the address the box is drawn at (dash01.test.ts's way)
import { modifyRouteRegex } from 'next/dist/lib/redirect-status';
import { code, comments, rejoin } from '../sourceText';
import * as reelRules from '../stopReels';
import {
  REEL_KEPT_SHAPE, REEL_SERIES_MAX_CHARACTERS, REEL_SERIES_MAX_LINES, StopReelsError, reelAddressOf, reelFrameOf, reelNoDayWords,
  reelNotAddressWords, reelSeriesOf, reelSeriesText, reelShareWords, reelTooLongWords, reelTooManyLinesWords, reelTwiceWords, type StopReel,
} from '../stopReels';
import * as reelsRead from '../stopReelsRead';
import { StopReelsReadError, readStopReels } from '../stopReelsRead';
import * as liveWords from '../liveStopWords';
import { LIVE_EVENTS_EARLIER, LIVE_EVENTS_LATER, LIVE_REELS_WORDS, LIVE_SECTION_KEYS, liveReelDayWords, liveReelFrameTitle, liveSectionWords, liveStopsAround } from '../liveStopWords';
import { liveStopsOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { utcDay } from '../budget/reportInputs';
import { BODY_NOT_JSON_WORDS } from '../operations/stopRecord';
import { HOME_PAGES, homePagePath } from '../home/dashboardPages'; // DASH-09 (2027-01-02): the Dashboard's pages, and where each stands
import { failClosed } from '../http/failClosed';
import * as admin from '../admin';
import {
  HOME_BLOG_NO_STOPS, HOME_BLOG_READING, HOME_BLOG_SAVE, HOME_BLOG_SAVED, HOME_BLOG_SEGMENT_LABEL, HOME_BLOG_SERIES_LABEL, HOME_BLOG_TITLE,
  homeBlogSaveOf, homeBlogStopsOf,
} from '../home/homeBlog';
import { BEFORE, OWNER, SALT_FLATS, TO, TRIP, TYPED, liveOf, standIn, tablesOf, type Plan } from './liveStopFixture';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';
import { REEL_FRAME_HEIGHT, REEL_FRAME_WIDTH } from '@/components/trip/LiveReels';
import HomeBlog, { HOME_BLOG_ROUTE, HomeBlogView, type HomeBlogState } from '@/components/home/HomeBlog';
import nextConfig from '../../../next.config';

Object.assign(globalThis, { React });

const RULES = 'src/lib/stopReels.ts';
const READ = 'src/lib/stopReelsRead.ts';
const ROUTE = 'src/app/api/operations/stop-reels/route.ts';
const ROW = 'src/components/trip/LiveReels.tsx';
const PLACES = 'src/components/trip/LivePlaces.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const WORDS = 'src/lib/liveStopWords.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const HOME_WORDS = 'src/lib/home/homeBlog.ts';
const HOME_BOX = 'src/components/home/HomeBlog.tsx';
const ANSWERS = 'src/components/answers/AnswersClient.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const CONFIG = 'next.config.ts';
const GLOBALS = 'src/app/globals.css';
const SCHEMA = 'prisma/schema.prisma';
const MIGRATION_NAME = '20261222140000_reels_01_trip_stop_reels';
const MIGRATION = `prisma/migrations/${MIGRATION_NAME}/migration.sql`;

/** A file whole, as the one reader gives it back. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (text: string, part: string): number => text.split(part).length - 1;
/** The line (from 1) a place in a text stands on. */
const lineOf = (text: string, at: number): number => text.slice(0, at).split('\n').length;
const said = (value: unknown): string => JSON.stringify(value);
/** A text as React writes it into a page. */
const html = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

// ─── the made-up world ───────────────────────────────────────────────────────

/** Four made-up reel codes, and a made-up account's name. */
const CODES = ['MadeUp01abc', 'MadeUp02def', 'MadeUp03ghi', 'MadeUp04jkl'] as const;
const ACCOUNT = 'made.up_coast';
/** A reel's kept address: the one form the table holds. */
const keptOf = (reelCode: string): string => `https://www.instagram.com/reel/${reelCode}/`;
const [A, B, C, D] = CODES.map(keptOf);
const PORT_LARK_ID = 'port-lark-2027-03';
const SALT_FLATS_ID = 'salt-flats-2027-03';
const VISITOR = 'visitor-made-up-2';
const OWNER_EMAIL = 'owner@made-up.example';
const VISITOR_EMAIL = 'visitor@made-up.example';
/** A second stay, after the first (homeLive01.test.ts's LODGE): the made-up trip's second live stop, of three days. */
const LODGE: Plan = { id: 'lodge', kind: 'Flats Lodge', account: '9200', day: TO, start: '15:00', minutes: null, dollars: null, covers: [TO, '2027-03-16'], place: SALT_FLATS };
/** The owner's two live stops, read before the trip: Port Lark's nine days, then Salt Flats' three. */
const TWO_STOPS: Promise<LiveStopsAnswer> = liveOf([...TRIP, LODGE], BEFORE);
/** Each stop as the route answers it — its words the stop page's head prints. */
const portLark = (text: string, reels: StopReel[]) => ({ id: PORT_LARK_ID, place: 'Port Lark, Gull Coast, Lowland', dates: 'Mar 4–13, 2027', days: 9, text, reels });
const saltFlats = (text: string, reels: StopReel[]) => ({ id: SALT_FLATS_ID, place: 'Salt Flats, Lowland', dates: 'Mar 13–16, 2027', days: 3, text, reels });

// ─── A1 AN ADDRESS ───────────────────────────────────────────────────────────

/** The five paths of a reel's address. */
const pathsOf = (reelCode: string): string[] => [`/reel/${reelCode}`, `/reels/${reelCode}`, `/p/${reelCode}`, `/${ACCOUNT}/reel/${reelCode}`, `/${ACCOUNT}/p/${reelCode}`];
/** Every way a made-up reel's address may be pasted: the five paths, with and without www, with and without the closing slash, bare or with a query, a fragment, or both. */
const pastedOf = (reelCode: string): string[] => pathsOf(reelCode).flatMap((path) => ['https://www.instagram.com', 'https://instagram.com'].flatMap((host) => ['', '/'].flatMap((slash) => ['', '?igsh=MadeUpShare01', '#made-up', '?utm_source=ig_web_copy_link&igsh=MadeUpShare02#made-up'].map((tail) => `${host}${path}${slash}${tail}`))));
/** Lines that are not a reel's address — each refused in the plain words. */
const NOT_REELS: readonly string[] = [
  // http
  'http://www.instagram.com/reel/MadeUp01abc/', 'http://instagram.com/reel/MadeUp01abc/',
  // another host
  'https://www.made-up.example/reel/MadeUp01abc/', 'https://m.instagram.com/reel/MadeUp01abc/', 'https://instagr.am/reel/MadeUp01abc/',
  // a look-alike host
  'https://instagram.com.evil.example/reel/MadeUp01abc/', 'https://www.instagram.com.evil.example/reel/MadeUp01abc/', 'https://www.instagram.com@evil.example/reel/MadeUp01abc/',
  'https://evilinstagram.com/reel/MadeUp01abc/', 'https://www.instagram.company/reel/MadeUp01abc/', 'https://www.instagram.com:8443/reel/MadeUp01abc/', 'HTTPS://WWW.INSTAGRAM.COM/reel/MadeUp01abc/',
  // /explore/…
  'https://www.instagram.com/explore/', 'https://www.instagram.com/explore/tags/madeupcoast/', 'https://www.instagram.com/explore/reel/MadeUp01abc/', 'https://instagram.com/explore/p/MadeUp01abc/?igsh=MadeUpShare01',
  // an address ending embed/
  'https://www.instagram.com/reel/MadeUp01abc/embed/', 'https://www.instagram.com/reel/MadeUp01abc/embed', 'https://www.instagram.com/p/MadeUp01abc/embed/', `https://www.instagram.com/${ACCOUNT}/reel/MadeUp01abc/embed/`,
  // a code of four, of sixty-five, a blank one, one of a character outside the set
  'https://www.instagram.com/reel/Mad4/', `https://www.instagram.com/reel/MadeUp${'x'.repeat(59)}/`, 'https://www.instagram.com/reel/', 'https://www.instagram.com/reel//', 'https://www.instagram.com/reel/?igsh=MadeUpShare01', 'https://www.instagram.com/reel/MadeUp01ábc/',
  // no scheme, an account's page, a story, another kind of post, the host alone, words
  'www.instagram.com/reel/MadeUp01abc/', 'instagram.com/reel/MadeUp01abc/', `https://www.instagram.com/${ACCOUNT}/`, `https://www.instagram.com/stories/${ACCOUNT}/1234567890/`, 'https://www.instagram.com/tv/MadeUp01abc/',
  'https://www.instagram.com', 'https://www.instagram.com/', 'made up words',
];
/** Phone share links — each refused in its own words. */
const SHARE_LINKS: readonly string[] = ['https://www.instagram.com/share/MadeUpShare9/', 'https://www.instagram.com/share/reel/MadeUpShare9/', 'https://instagram.com/share/p/MadeUpShare9/?igsh=MadeUpShare01'];

test('A1 AN ADDRESS — each of the five paths, with and without www, with and without the closing slash, with a query and a fragment, is kept in the one form; http, another host, a look-alike host, /explore/…, an address ending embed/, a code of four and of sixty-five and a blank code are refused; a share link in its own words', () => {
  const pasted = pastedOf(CODES[0]);
  assert.equal(pasted.length, 80, 'five paths × two hosts × two closings × four tails');
  for (const line of pasted) assert.deepEqual(reelAddressOf(line), { ok: true, url: A }, line);
  for (const line of pasted) assert.deepEqual(reelAddressOf(` \t${line}  `), { ok: true, url: A }, `${line}, trimmed`);
  // the code's own bounds: five to sixty-four of A–Z a–z 0–9 _ and -
  const sixtyFour = `MadeUp${'x'.repeat(58)}`;
  assert.equal(sixtyFour.length, 64);
  for (const reelCode of ['Made5', sixtyFour, 'Made_Up-05']) assert.deepEqual(reelAddressOf(`https://instagram.com/p/${reelCode}`), { ok: true, url: keptOf(reelCode) }, reelCode);
  for (const line of NOT_REELS) assert.deepEqual(reelAddressOf(line), { ok: false, share: false }, line);
  for (const line of SHARE_LINKS) assert.deepEqual(reelAddressOf(line), { ok: false, share: true }, line);
  // the words, typed whole
  assert.equal(reelShareWords(2), 'Line 2 is a phone share link. Open the reel in a browser and copy the address from the address bar.');
  assert.equal(reelNotAddressWords(3), 'Line 3 is not a reel\'s address.');
  assert.deepEqual(reelSeriesOf(SHARE_LINKS[1], 9), { ok: false, status: 400, refusals: ['Line 1 is a phone share link. Open the reel in a browser and copy the address from the address bar.'] }, 'the share link, refused in its own words');
  // the frame's address: the kept address and embed/ — and nothing else is framed
  assert.equal(reelFrameOf(A), 'https://www.instagram.com/reel/MadeUp01abc/embed/');
  for (const notKept of ['https://instagram.com/reel/MadeUp01abc/', 'https://www.instagram.com/reel/MadeUp01abc', 'https://www.instagram.com/p/MadeUp01abc/', `${A}embed/`, `${A}?igsh=MadeUpShare01`, SHARE_LINKS[1]]) {
    assert.throws(() => reelFrameOf(notKept), StopReelsError, notKept);
  }
  // pure: no database, no clock, no console — and it imports nothing
  for (const banned of [/\bprisma\b/, /\bfetch\(/, /new Date\b/, /Date\.now/, /\bconsole\./, /process\.env/, /^import /m]) assert.doesNotMatch(code(RULES), banned);
  assert.ok(comments(RULES).includes('THE AUTHORITY — Meta for Developers, "Embed Button" and "oEmbed": a public reel may be embedded, and the frame Instagram\'s own'), 'the authority cited');
});

// ─── S1 THE SERIES ───────────────────────────────────────────────────────────

test('S1 THE SERIES — line N is Day N; an empty line skips its day; closing empty lines dropped; 401 lines and 60,001 characters refused; one reel on two lines refused naming both; a line past the stop\'s days refused; every refusal together, in line order, and nothing kept; the box\'s text reads back to the same series', () => {
  assert.deepEqual(reelSeriesOf(`${A}\n${B}\n${C}`, 9), { ok: true, reels: [{ day: 1, url: A }, { day: 2, url: B }, { day: 3, url: C }] }, 'line N is Day N');
  assert.deepEqual(reelSeriesOf(`${A}\n\n  \n${D}`, 9), { ok: true, reels: [{ day: 1, url: A }, { day: 4, url: D }] }, 'an empty line — or one of spaces — skips its day');
  assert.deepEqual(reelSeriesOf(`\n${B}`, 9), { ok: true, reels: [{ day: 2, url: B }] }, 'Day 1 empty');
  assert.deepEqual(reelSeriesOf(`${A}\n\n\n \n\t\n`, 1), { ok: true, reels: [{ day: 1, url: A }] }, 'closing empty lines dropped — never a day past the stop\'s');
  assert.deepEqual(reelSeriesOf(`${A}\r\n${B}\r\n`, 2), { ok: true, reels: [{ day: 1, url: A }, { day: 2, url: B }] }, 'a pasted line\'s own return trimmed');
  assert.deepEqual(reelSeriesOf(`https://instagram.com/reels/${CODES[0]}?igsh=MadeUpShare01\nhttps://www.instagram.com/${ACCOUNT}/p/${CODES[1]}#made-up`, 9), { ok: true, reels: [{ day: 1, url: A }, { day: 2, url: B }] }, 'every pasted form kept in the one form');
  for (const empty of ['', '\n', ' \n\t\n ']) assert.deepEqual(reelSeriesOf(empty, 9), { ok: true, reels: [] }, `${JSON.stringify(empty)}: a series of no reel`);
  // the bounds: 400 lines, 60,000 characters
  assert.equal(REEL_SERIES_MAX_LINES, 400);
  assert.equal(REEL_SERIES_MAX_CHARACTERS, 60000);
  const fourHundred = `${'\n'.repeat(399)}${A}`;
  assert.deepEqual(reelSeriesOf(fourHundred, 400), { ok: true, reels: [{ day: 400, url: A }] }, '400 lines');
  assert.deepEqual(reelSeriesOf(`${fourHundred}\n\n \n`, 400), { ok: true, reels: [{ day: 400, url: A }] }, '400 lines and closing empty ones — dropped before they are counted');
  assert.deepEqual(reelSeriesOf(`${'\n'.repeat(400)}${A}`, 401), { ok: false, status: 413, refusals: ['The series holds 401 lines. A series holds at most 400, one a day.'] }, '401 lines refused');
  const sixtyThousand = `${A}${' '.repeat(60000 - A.length)}`;
  assert.equal(sixtyThousand.length, 60000);
  assert.deepEqual(reelSeriesOf(sixtyThousand, 9), { ok: true, reels: [{ day: 1, url: A }] }, '60,000 characters');
  assert.deepEqual(reelSeriesOf(`${sixtyThousand} `, 9), { ok: false, status: 413, refusals: ['The series holds 60001 characters. A series holds at most 60000.'] }, '60,001 characters refused');
  assert.deepEqual(reelSeriesOf('made up\n'.repeat(7501), 9), { ok: false, status: 413, refusals: [reelTooLongWords(60008)] }, 'too long, refused before any line is read');
  // one reel on two lines: the later line names the first — however each spelled it
  assert.deepEqual(reelSeriesOf(`${A}\n${B}\nhttps://instagram.com/p/${CODES[0]}`, 9), { ok: false, status: 400, refusals: ['Line 3 is the same reel as line 1.'] });
  // a line past the stop's own days
  assert.deepEqual(reelSeriesOf(`${A}\n${B}\n${C}`, 2), { ok: false, status: 400, refusals: ['This stop has 2 days. Line 3 has no day.'] });
  assert.deepEqual(reelSeriesOf(`${A}\n${B}`, 1), { ok: false, status: 400, refusals: ['This stop has 1 day. Line 2 has no day.'] });
  // several refusals, answered together, in line order — a line's own address first, then its day, then the line it repeats — and nothing kept
  const text = [SHARE_LINKS[1], A, 'made up words', `https://instagram.com/reel/${CODES[0]}/`, `http://www.instagram.com/reel/${CODES[2]}/`, '', D, 'made up', A].join('\n');
  const read = reelSeriesOf(text, 5);
  assert.deepEqual(read, {
    ok: false, status: 400, refusals: [
      'Line 1 is a phone share link. Open the reel in a browser and copy the address from the address bar.',
      'Line 3 is not a reel\'s address.',
      'Line 4 is the same reel as line 2.',
      'Line 5 is not a reel\'s address.',
      'This stop has 5 days. Line 7 has no day.',
      'Line 8 is not a reel\'s address.',
      'This stop has 5 days. Line 8 has no day.',
      'This stop has 5 days. Line 9 has no day.',
      'Line 9 is the same reel as line 2.',
    ],
  });
  assert.ok(!('reels' in read), 'a refused text keeps no reel — not even its good lines');
  // the box's text of a saved series reads back to the same series
  const saved: StopReel[] = [{ day: 1, url: A }, { day: 3, url: C }, { day: 9, url: D }];
  assert.equal(reelSeriesText(saved), `${A}\n\n${C}\n\n\n\n\n\n${D}`);
  assert.deepEqual(reelSeriesOf(reelSeriesText(saved), 9), { ok: true, reels: saved });
  assert.equal(reelSeriesText([]), '');
  // what the rules are handed wrong is refused, loud
  for (const days of [-1, 1.5, Number.NaN]) assert.throws(() => reelSeriesOf(A, days), StopReelsError, `days ${days}`);
  for (const reels of [[{ day: 0, url: A }], [{ day: 2, url: A }, { day: 2, url: B }], [{ day: 3, url: A }, { day: 1, url: B }], [{ day: 1.5, url: A }], [{ day: 1, url: 'https://instagram.com/reel/MadeUp01abc/' }]]) {
    assert.throws(() => reelSeriesText(reels), StopReelsError, said(reels));
  }
  // the words, typed whole
  assert.equal(reelTwiceWords(1, 3), 'Line 3 is the same reel as line 1.');
  assert.equal(reelNoDayWords(9, 10), 'This stop has 9 days. Line 10 has no day.');
  assert.equal(reelTooManyLinesWords(401), 'The series holds 401 lines. A series holds at most 400, one a day.');
  assert.equal(reelTooLongWords(60001), 'The series holds 60001 characters. A series holds at most 60000.');
});

// ─── M1 THE MIGRATION, BY NAME ───────────────────────────────────────────────

/** The migration's statements, exactly as it holds them. */
const STATEMENTS = String.raw`CREATE TABLE "trip_stop_reels" (
  "id"         UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT           NOT NULL,
  "stop_id"    VARCHAR(80)    NOT NULL,
  "day"        INTEGER        NOT NULL,
  "url"        VARCHAR(120)   NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "trip_stop_reels_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trip_stop_reels_stop_not_blank" CHECK (length(btrim("stop_id")) > 0),
  CONSTRAINT "trip_stop_reels_day_range" CHECK ("day" BETWEEN 1 AND 400),
  CONSTRAINT "trip_stop_reels_url_shape" CHECK ("url" ~ '^https://www\.instagram\.com/reel/[A-Za-z0-9_-]{5,64}/$')
);

ALTER TABLE "trip_stop_reels"
  ADD CONSTRAINT "trip_stop_reels_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "trip_stop_reels_one_per_day" ON "trip_stop_reels"("user_id", "stop_id", "day");
CREATE UNIQUE INDEX "trip_stop_reels_one_per_link" ON "trip_stop_reels"("user_id", "stop_id", "url");`;

/** The model, exactly as the schema holds it. */
const MODEL = `model trip_stop_reels {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  user_id    String
  stop_id    String   @db.VarChar(80)
  day        Int
  url        String   @db.VarChar(120)
  created_at DateTime @default(now()) @db.Timestamptz(6)

  @@unique([user_id, stop_id, day], map: "trip_stop_reels_one_per_day")
  @@unique([user_id, stop_id, url], map: "trip_stop_reels_one_per_link")
}`;

/** The url CHECK's pattern, read out of migration.sql as it is written — the stand-in database refuses by it too. */
function urlShapeOf(): string {
  const check = /CONSTRAINT "trip_stop_reels_url_shape" CHECK \("url" ~ '([^']+)'\)/.exec(code(MIGRATION));
  if (check === null) return assert.fail('migration.sql holds the url CHECK');
  return check[1];
}

test('M1 THE MIGRATION, BY NAME — the one table, its CHECKs by name with their patterns as written, the foreign key, the two unique indexes; no ALTER of an existing table, no UPDATE, DELETE, DROP or INSERT; the CHECK\'s pattern, run, holds every kept address and nothing else; the schema\'s model, and no relation to another block', () => {
  const sql = code(MIGRATION);
  assert.equal(sql.trim(), STATEMENTS, 'exactly these statements, under its header');
  assert.deepEqual(sql.split(';').map((s) => s.trim()).filter((s) => s !== '').map((s) => s.split('"')[0].trim()), ['CREATE TABLE', 'ALTER TABLE', 'CREATE UNIQUE INDEX', 'CREATE UNIQUE INDEX'], 'four statements');
  assert.deepEqual([...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map((m) => m[1]), ['trip_stop_reels'], 'the one table');
  assert.deepEqual([...sql.matchAll(/ALTER TABLE "(\w+)"/g)].map((m) => m[1]), ['trip_stop_reels'], 'no ALTER of an existing table');
  assert.doesNotMatch(sql, /\b(?:DROP|INSERT|TRUNCATE|RENAME|GRANT)\b/i);
  assert.deepEqual([...sql.matchAll(/\b(?:UPDATE|DELETE)\b/gi)].map((m) => m[0]), ['DELETE', 'UPDATE'], 'UPDATE and DELETE only as the foreign key\'s ON DELETE and ON UPDATE');
  assert.deepEqual([...sql.matchAll(/^ {2}CONSTRAINT "(\w+)" CHECK \((.*)\),?$/gm)].map((m) => [m[1], m[2]]), [
    ['trip_stop_reels_stop_not_blank', 'length(btrim("stop_id")) > 0'],
    ['trip_stop_reels_day_range', '"day" BETWEEN 1 AND 400'],
    ['trip_stop_reels_url_shape', String.raw`"url" ~ '^https://www\.instagram\.com/reel/[A-Za-z0-9_-]{5,64}/$'`],
  ], 'the CHECKs by name, their patterns as written');
  assert.ok(sql.includes('ALTER TABLE "trip_stop_reels"\n  ADD CONSTRAINT "trip_stop_reels_user_id_fkey"\n  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;'), 'the foreign key');
  assert.deepEqual([...sql.matchAll(/CREATE UNIQUE INDEX "(\w+)" ON "trip_stop_reels"\(([^)]*)\);/g)].map((m) => [m[1], m[2]]), [
    ['trip_stop_reels_one_per_day', '"user_id", "stop_id", "day"'],
    ['trip_stop_reels_one_per_link', '"user_id", "stop_id", "url"'],
  ], 'the two unique indexes');
  // its header, in the house form
  for (const words of ['REELS-01 (Alex, 2026-12-22) — A TABLE: EACH LIVE STOP\'S REEL SERIES.', 'trip_stop_reels_stop_not_blank', 'trip_stop_reels_day_range', 'trip_stop_reels_url_shape', 'trip_stop_reels_one_per_day', 'trip_stop_reels_one_per_link', 'onDelete: CASCADE', 'NO BACKFILL. No row existed', 'AUTHORED, NOT APPLIED']) {
    assert.ok(comments(MIGRATION).includes(words), words);
  }
  // THE CHECK AND THE KEPT FORM AGREE: the pattern, read out of migration.sql and run, holds every kept address — and refuses what the chat's database refused
  const pattern = urlShapeOf();
  assert.equal(pattern, REEL_KEPT_SHAPE.source.replace(/\\\//g, '/'), 'REEL_KEPT_SHAPE is the CHECK\'s pattern, character for character');
  const shape = new RegExp(pattern);
  for (const reelCode of [...CODES, 'Made5', `MadeUp${'x'.repeat(58)}`, 'Made_Up-05']) {
    for (const line of pastedOf(reelCode)) {
      const read = reelAddressOf(line);
      assert.ok(read.ok && shape.test(read.url), `${line}: kept, and the CHECK holds it`);
    }
  }
  for (const refused of ['https://www.made-up.example/reel/MadeUp01abc/', 'http://www.instagram.com/reel/MadeUp01abc/', 'https://instagram.com/reel/MadeUp01abc/', 'https://www.instagram.com/reels/MadeUp01abc/', 'https://www.instagram.com/p/MadeUp01abc/', SHARE_LINKS[1], `${A}embed/`, `${A}?igsh=MadeUpShare01`, 'https://www.instagram.com/reel/MadeUp01abc', 'https://www.instagram.com.evil.example/reel/MadeUp01abc/', 'https://www.instagram.com/reel/Ma/']) {
    assert.ok(!shape.test(refused), `${refused}: the CHECK refuses it`);
  }
  // THE SCHEMA: the model, on its own lines, under its /// note — and no relation to another block
  const schema = code(SCHEMA);
  assert.equal(count(schema, 'model trip_stop_reels {'), 1);
  const at = schema.indexOf('model trip_stop_reels {');
  assert.equal(schema.slice(at, at + MODEL.length), MODEL, 'the model, field for field');
  assert.deepEqual([lineOf(schema, at), lineOf(schema, at + MODEL.length - 1)], [5121, 5131], 'its own lines, :5121–:5131, where this step wrote them');
  const note = whole(SCHEMA).split('\n').slice(5114, 5120);
  assert.ok(note.every((l) => l.startsWith('/// ')), 'its note on :5115–:5120');
  assert.ok(note[0].startsWith('/// REELS-01 (Alex, 2026-12-22): EACH LIVE STOP\'S REEL SERIES'));
  assert.ok(note.join(' ').includes(MIGRATION_NAME), 'the note names the migration that holds its CHECKs and its key');
  assert.doesNotMatch(MODEL, /@relation|\busers\b/, 'no relation declared');
  assert.equal([...schema.matchAll(/\btrip_stop_reels\b/g)].length, 1, 'no other block names it');
});

// ─── R1 THE ROUTE ────────────────────────────────────────────────────────────

/** A row of trip_stop_reels, as the table holds it. */
interface ReelRow { id: string; user_id: string; stop_id: string; day: number; url: string; created_at: Date }
type Row = Record<string, unknown>;
/** What a handler answers, as the stand-in NextResponse.json hands it back. */
interface Answer { status: number; body: unknown }
/** The made-up world a route runs in: the cookie, the users, the table, and every call made, in order. */
interface World {
  email: string | null;
  readonly users: readonly { id: string; email: string }[];
  rows: ReelRow[];
  readonly calls: string[];
  readonly asked: { call: string; args: unknown }[];
  readonly audits: Row[];
  live: LiveStopsAnswer;
  fault: 'findMany' | 'createMany' | null;
}
let rowsMade = 0;
const rowOf = (userId: string, stopId: string, day: number, url: string): ReelRow => {
  rowsMade += 1;
  return { id: `reel-row-made-up-${rowsMade}`, user_id: userId, stop_id: stopId, day, url, created_at: new Date('2027-02-20T10:00:00.000Z') };
};
/** The owner's series — Port Lark's days 1 and 3, Salt Flats' day 2 — and the visitor's own on Port Lark's id: two accounts may hold the same day and the same address. */
async function worldOf(email: string | null): Promise<World> {
  return {
    email,
    users: [{ id: OWNER, email: OWNER_EMAIL }, { id: VISITOR, email: VISITOR_EMAIL }],
    rows: [rowOf(OWNER, PORT_LARK_ID, 1, A), rowOf(OWNER, PORT_LARK_ID, 3, C), rowOf(OWNER, SALT_FLATS_ID, 2, D), rowOf(VISITOR, PORT_LARK_ID, 1, A), rowOf(VISITOR, PORT_LARK_ID, 2, B)],
    calls: [],
    asked: [],
    audits: [],
    live: await TWO_STOPS,
    fault: null,
  };
}
const holds = (row: ReelRow, where: Row): boolean => Object.entries(where).every(([key, value]) => (row as unknown as Row)[key] === value);

/** The stand-in client: it honours the where, the select and the order it is asked; it refuses as the migration's CHECKs, unique indexes and foreign key do; a transaction rolls back on a throw. */
function prismaOf(world: World) {
  const shape = new RegExp(urlShapeOf());
  const refuse = (constraint: string): never => { throw new Error(`made-up database: the row breaks ${constraint}`); };
  const table = (via: 'prisma' | 'tx') => ({
    findMany: async (args: { where: Row; select: Record<string, true>; orderBy: Record<string, 'asc' | 'desc'>[] }): Promise<Row[]> => {
      world.calls.push(`${via}.trip_stop_reels.findMany`);
      world.asked.push({ call: `${via}.trip_stop_reels.findMany`, args });
      if (world.fault === 'findMany') throw new Error('made-up: the database went away');
      const rows = world.rows.filter((row) => holds(row, args.where)).sort((x, y) => {
        for (const order of args.orderBy) {
          const [key, way] = Object.entries(order)[0];
          const [a, b] = [(x as unknown as Row)[key] as string | number, (y as unknown as Row)[key] as string | number];
          if (a !== b) return (a < b ? -1 : 1) * (way === 'asc' ? 1 : -1);
        }
        return 0;
      });
      return rows.map((row) => Object.fromEntries(Object.keys(args.select).map((key) => [key, (row as unknown as Row)[key]])));
    },
    deleteMany: async (args: { where: Row }): Promise<{ count: number }> => {
      world.calls.push(`${via}.trip_stop_reels.deleteMany`);
      world.asked.push({ call: `${via}.trip_stop_reels.deleteMany`, args });
      const before = world.rows.length;
      world.rows = world.rows.filter((row) => !holds(row, args.where));
      return { count: before - world.rows.length };
    },
    createMany: async (args: { data: { user_id: string; stop_id: string; day: number; url: string }[] }): Promise<{ count: number }> => {
      world.calls.push(`${via}.trip_stop_reels.createMany`);
      world.asked.push({ call: `${via}.trip_stop_reels.createMany`, args });
      if (world.fault === 'createMany') throw new Error('made-up: the database went away');
      // one statement: every row holds, or none is written
      const next = [...world.rows];
      for (const data of args.data) {
        if (data.stop_id.trim() === '') refuse('trip_stop_reels_stop_not_blank');
        if (!Number.isInteger(data.day) || data.day < 1 || data.day > 400) refuse('trip_stop_reels_day_range');
        if (!shape.test(data.url)) refuse('trip_stop_reels_url_shape');
        if (!world.users.some((user) => user.id === data.user_id)) refuse('trip_stop_reels_user_id_fkey');
        if (next.some((row) => row.user_id === data.user_id && row.stop_id === data.stop_id && row.day === data.day)) refuse('trip_stop_reels_one_per_day');
        if (next.some((row) => row.user_id === data.user_id && row.stop_id === data.stop_id && row.url === data.url)) refuse('trip_stop_reels_one_per_link');
        next.push(rowOf(data.user_id, data.stop_id, data.day, data.url));
      }
      world.rows = next;
      return { count: args.data.length };
    },
  });
  return {
    users: {
      findFirst: async (args: { where: { email: string } }): Promise<{ id: string; email: string } | null> => { // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
        world.calls.push('prisma.users.findFirst');
        world.asked.push({ call: 'prisma.users.findFirst', args });
        assert.deepEqual(Object.keys(args.where), ['email']);
        assert.equal(typeof args.where.email, 'string');
        const user = world.users.find((u) => u.email === args.where.email);
        return user === undefined ? null : user;
      },
    },
    trip_stop_reels: table('prisma'),
    $transaction: async <T>(run: (tx: { trip_stop_reels: ReturnType<typeof table> }) => Promise<T>): Promise<T> => {
      world.calls.push('prisma.$transaction');
      const saved = world.rows.map((row) => ({ ...row }));
      try {
        return await run({ trip_stop_reels: table('tx') });
      } catch (error) {
        world.rows = saved;
        world.calls.push('rollback');
        throw error;
      }
    },
  };
}

const transpiled = new Map<string, string>();
/** A file's code transpiled (JSX as React.createElement) and run with every import handed in. */
function moduleOf(file: string, hand: (name: string) => unknown): Row {
  let js = transpiled.get(file);
  if (js === undefined) {
    js = ts.transpileModule(code(file), { fileName: file, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
    transpiled.set(file, js);
  }
  const exported: Row = {};
  new Function('require', 'exports', 'React', js)(hand, exported, React);
  return exported;
}

type Handlers = { GET: () => Promise<Answer>; PUT: (request: unknown) => Promise<Answer> };
/** The route, its code transpiled and run with every import handed in: the stand-in prisma, the cookie, the owner's own check (src/lib/admin.ts's, over the made-up owner), the live stops read, the audit (each call recorded); the house's fail-closed line; the reel rules, the read and the words themselves. */
function routeOf(world: World): Handlers {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: unknown, init?: { status?: number }): Answer => ({ status: init === undefined || init.status === undefined ? 200 : init.status, body }) } };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/admin': return {
        adminUserId: (): string => { world.calls.push('adminUserId'); return admin.adminUserId(OWNER); },
        isAdminUser: (userId: string | null | undefined): boolean => { world.calls.push('isAdminUser'); return admin.isAdminUser(userId, OWNER); },
      };
      case '@/lib/liveStopsRead': return {
        readLiveStops: async (db: unknown, ownerId: string, now: Date): Promise<LiveStopsAnswer> => {
          world.calls.push('readLiveStops');
          assert.equal(db, prisma, 'the live stops read from the same client');
          assert.equal(ownerId, OWNER, 'the owner\'s own stops');
          assert.ok(now instanceof Date, 'read now');
          return world.live;
        },
      };
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/http/failClosedResponse': return {
        failClosedResponse: (stage: string, message: string, error: unknown, status?: number): Answer => {
          const failed = failClosed(stage, message, error, status);
          return { status: failed.status, body: failed.body };
        },
      };
      case '@/lib/operations/stopRecord': return { BODY_NOT_JSON_WORDS };
      case '@/lib/liveStopWords': return liveWords;
      case '@/lib/stopReels': return reelRules;
      case '@/lib/stopReelsRead': return reelsRead;
      default: throw new Error(`reels01: ${ROUTE} imports ${name} — not one it is handed`);
    }
  };
  return moduleOf(ROUTE, hand) as unknown as Handlers;
}
/** A PUT's request, its body read as the route reads it (request.json()) — the read recorded as the call 'body'. */
function requestOf(world: World, body: string): unknown {
  const request = new Request('https://made-up.example/api/operations/stop-reels', { method: 'PUT', headers: { 'content-type': 'application/json' }, body });
  return { json: (): Promise<unknown> => { world.calls.push('body'); return request.json(); } };
}
const put = (world: World, sent: unknown): Promise<Answer> => routeOf(world).PUT(requestOf(world, JSON.stringify(sent)));
/** The gate's three steps, as the owner passes them. */
const OWNER_GATE = ['getVerifiedEmail', 'prisma.users.findFirst', 'isAdminUser'];

/** Run with the console caught; what was said comes back with the answer. */
async function heard<T>(run: () => Promise<T>): Promise<{ value: T; lines: unknown[][] }> {
  const lines: unknown[][] = [];
  const saved = { log: console.log, info: console.info, warn: console.warn, error: console.error, debug: console.debug };
  const catchIt = (...args: unknown[]): void => { lines.push(args); };
  Object.assign(console, { log: catchIt, info: catchIt, warn: catchIt, error: catchIt, debug: catchIt });
  try {
    return { value: await run(), lines };
  } finally {
    Object.assign(console, saved);
  }
}
/** Run with the console caught: nothing may be logged. */
async function quiet<T>(run: () => Promise<T>): Promise<T> {
  const { value, lines } = await heard(run);
  assert.deepEqual(lines, [], 'nothing was logged');
  return value;
}
/** Every query of the table names the owner — and every write, the stop too. */
function scopedTo(world: World, stopId: string | null): void {
  for (const { call, args } of world.asked.filter((a) => a.call.includes('trip_stop_reels'))) {
    if (call.endsWith('.findMany')) assert.deepEqual((args as { where: Row }).where, { user_id: OWNER }, `${call} names the owner`);
    if (call.endsWith('.deleteMany')) assert.deepEqual((args as { where: Row }).where, { user_id: OWNER, stop_id: stopId }, `${call} names the owner and the stop`);
    if (call.endsWith('.createMany')) for (const data of (args as { data: Row[] }).data) assert.ok(data.user_id === OWNER && data.stop_id === stopId, `${call}: ${said(data)} names the owner and the stop`);
  }
}

test('R1 THE ROUTE — THE GATE, in its order, before any reel is read: no cookie 401, a cookie naming no user 401, anyone not the owner 404 — GET and PUT alike; nothing read past the gate, nothing written', async () => {
  for (const [email, status, error, calls] of [
    [null, 401, 'Unauthorized', ['getVerifiedEmail']],
    ['nobody@made-up.example', 401, 'Unauthorized', ['getVerifiedEmail', 'prisma.users.findFirst']],
    [VISITOR_EMAIL, 404, 'Not found', OWNER_GATE],
  ] as const) {
    for (const method of ['GET', 'PUT'] as const) {
      const world = await worldOf(email);
      const before = said(world.rows);
      const got = await quiet(() => (method === 'GET' ? routeOf(world).GET() : put(world, { stop: PORT_LARK_ID, text: B })));
      assert.deepEqual(got, { status, body: { error } }, `${method} as ${email}`);
      assert.deepEqual(world.calls, calls, `${method} as ${email}: the gate's steps, in order — nothing past them: no body, no stop, no reel`);
      assert.equal(said(world.rows), before, 'nothing written');
      assert.deepEqual(world.audits, [], 'no audit');
    }
  }
  // the owner passes — LOOKUP-EXACT-01 (2026-12-24): by OWNER_EMAIL itself, the user found by equality (until then: 'Owner@Made-Up.example', "the cookie's email found in any case, as the stop-summary route finds it")
  const owner = await worldOf(OWNER_EMAIL);
  assert.equal((await quiet(() => routeOf(owner).GET())).status, 200);
  assert.deepEqual(owner.asked[0], { call: 'prisma.users.findFirst', args: { where: { email: OWNER_EMAIL } } }); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
});

test('R1 THE ROUTE — PUT\'s body: not JSON 400 in the house\'s words; `stop` and `text` refused by name; a stop that is not one of the owner\'s live stops 404 — nothing written', async () => {
  const STOP_REFUSED = { error: 'stop is a live stop\'s id', field: 'stop' };
  const TEXT_REFUSED = { error: 'text is the series: one line a day, each a reel\'s address or empty', field: 'text' };
  for (const [sent, body] of [
    ['made up, not JSON', { error: BODY_NOT_JSON_WORDS }], ['', { error: BODY_NOT_JSON_WORDS }],
    ['null', STOP_REFUSED], ['[]', STOP_REFUSED], ['"port-lark-2027-03"', STOP_REFUSED], ['{"text":""}', STOP_REFUSED], ['{"stop":7,"text":""}', STOP_REFUSED],
    ['{"stop":"port-lark-2027-03"}', TEXT_REFUSED], ['{"stop":"port-lark-2027-03","text":["made up"]}', TEXT_REFUSED],
  ] as const) {
    const world = await worldOf(OWNER_EMAIL);
    const got = await quiet(() => routeOf(world).PUT(requestOf(world, sent)));
    assert.deepEqual(got, { status: 400, body }, sent);
    assert.deepEqual(world.calls, [...OWNER_GATE, 'body'], `${sent}: refused by its field — no stop read, nothing written`);
  }
  for (const stop of ['old-quay-2027-02', 'made-up-nowhere-2027-01', '']) {
    const world = await worldOf(OWNER_EMAIL);
    const before = said(world.rows);
    assert.deepEqual(await quiet(() => put(world, { stop, text: A })), { status: 404, body: { error: 'Not found' } }, `${JSON.stringify(stop)}: not one of the owner's live stops`);
    assert.deepEqual(world.calls, [...OWNER_GATE, 'body', 'adminUserId', 'readLiveStops']);
    assert.equal(said(world.rows), before);
  }
});

test('R1 THE ROUTE — GET: the owner\'s live stops in the page\'s order, each its id, its place and dates in the page head\'s words, its days, its saved series as the box\'s text and its reels; one query, naming the owner', async () => {
  const world = await worldOf(OWNER_EMAIL);
  const got = await quiet(() => routeOf(world).GET());
  assert.deepEqual(got, { status: 200, body: { stops: [portLark(`${A}\n\n${C}`, [{ day: 1, url: A }, { day: 3, url: C }]), saltFlats(`\n${D}`, [{ day: 2, url: D }])] } }, 'the visitor\'s own rows on the same stop id never reach it');
  assert.deepEqual(world.calls, [...OWNER_GATE, 'adminUserId', 'readLiveStops', 'prisma.trip_stop_reels.findMany']);
  assert.deepEqual(world.asked.slice(1), [{ call: 'prisma.trip_stop_reels.findMany', args: { where: { user_id: OWNER }, select: { stop_id: true, day: true, url: true }, orderBy: [{ stop_id: 'asc' }, { day: 'asc' }] } }]);
  // the read's own order, never re-sorted — the page's
  const turned = await worldOf(OWNER_EMAIL);
  turned.live = { ...turned.live, stops: [...turned.live.stops].reverse() };
  const back = await quiet(() => routeOf(turned).GET());
  assert.deepEqual((back.body as { stops: { id: string }[] }).stops.map((s) => s.id), [SALT_FLATS_ID, PORT_LARK_ID]);
});

test('R1 THE ROUTE — PUT refuses with every line\'s words and writes nothing; a text too long, or of too many lines, 413 — nothing written', async () => {
  const world = await worldOf(OWNER_EMAIL);
  const before = said(world.rows);
  const text = [SHARE_LINKS[1], A, 'made up words', `https://instagram.com/p/${CODES[0]}`].join('\n');
  const refusals = [
    'Line 1 is a phone share link. Open the reel in a browser and copy the address from the address bar.',
    'Line 3 is not a reel\'s address.',
    'This stop has 3 days. Line 4 has no day.',
    'Line 4 is the same reel as line 2.',
  ];
  assert.deepEqual(await quiet(() => put(world, { stop: SALT_FLATS_ID, text })), { status: 400, body: { error: refusals[0], field: 'text', refusals } });
  assert.deepEqual(world.calls, [...OWNER_GATE, 'body', 'adminUserId', 'readLiveStops'], 'no transaction, no write, no audit');
  assert.equal(said(world.rows), before);
  for (const [long, words] of [
    [`${A}${' '.repeat(60000)}`, 'The series holds 60043 characters. A series holds at most 60000.'],
    [`${'\n'.repeat(400)}${A}`, 'The series holds 401 lines. A series holds at most 400, one a day.'],
  ] as const) {
    const tooLong = await worldOf(OWNER_EMAIL);
    const kept = said(tooLong.rows);
    assert.deepEqual(await quiet(() => put(tooLong, { stop: PORT_LARK_ID, text: long })), { status: 413, body: { error: 'Payload Too Large', message: words, refusals: [words] } });
    assert.deepEqual(tooLong.calls, [...OWNER_GATE, 'body', 'adminUserId', 'readLiveStops']);
    assert.equal(said(tooLong.rows), kept);
  }
});

test('R1 THE ROUTE — PUT replaces the stop\'s series in ONE transaction, every query naming the owner and the stop; a text of no reel empties the stop; ONE audit row after the write; GET reads back what PUT answered', async () => {
  const world = await worldOf(OWNER_EMAIL);
  const reels: StopReel[] = [{ day: 1, url: B }, { day: 2, url: C }, { day: 4, url: D }];
  const got = await quiet(() => put(world, { stop: PORT_LARK_ID, text: `${B}\nhttps://instagram.com/reels/${CODES[2]}?igsh=MadeUpShare01\n\n${D}\n\n` }));
  assert.deepEqual(got, { status: 200, body: { stop: portLark(`${B}\n${C}\n\n${D}`, reels) } });
  assert.deepEqual(world.calls, [...OWNER_GATE, 'body', 'adminUserId', 'readLiveStops', 'prisma.$transaction', 'tx.trip_stop_reels.deleteMany', 'tx.trip_stop_reels.createMany', 'audit'], 'one transaction — the delete and the write inside it — then one audit');
  scopedTo(world, PORT_LARK_ID);
  const rowsOf = (userId: string, stopId: string): StopReel[] => world.rows.filter((r) => r.user_id === userId && r.stop_id === stopId).sort((x, y) => x.day - y.day).map((r) => ({ day: r.day, url: r.url }));
  assert.deepEqual(rowsOf(OWNER, PORT_LARK_ID), reels, 'the stop\'s series replaced');
  assert.deepEqual(rowsOf(OWNER, SALT_FLATS_ID), [{ day: 2, url: D }], 'the owner\'s other stop untouched');
  assert.deepEqual(rowsOf(VISITOR, PORT_LARK_ID), [{ day: 1, url: A }, { day: 2, url: B }], 'another account\'s rows on the same stop id untouched');
  assert.deepEqual(world.audits, [{
    actor: { user_id: OWNER, email: OWNER_EMAIL, type: 'human_user' },
    action: { type: 'system_other', description: 'Kept the reel series of the stop port-lark-2027-03: 2 days held a reel before, 3 now' },
    target: { table: 'trip_stop_reels' },
    payload: { before: { stop: PORT_LARK_ID, days: 2 }, after: { stop: PORT_LARK_ID, days: 3 } },
  }]);
  const back = await quiet(() => routeOf(world).GET());
  assert.deepEqual((back.body as { stops: unknown[] }).stops[0], (got.body as { stop: unknown }).stop, 'GET reads back the series PUT answered');
  // a text of no reel empties the stop — the delete alone, then the audit
  const emptied = await worldOf(OWNER_EMAIL);
  assert.deepEqual(await quiet(() => put(emptied, { stop: PORT_LARK_ID, text: '\n  \n' })), { status: 200, body: { stop: portLark('', []) } });
  assert.deepEqual(emptied.calls, [...OWNER_GATE, 'body', 'adminUserId', 'readLiveStops', 'prisma.$transaction', 'tx.trip_stop_reels.deleteMany', 'audit']);
  scopedTo(emptied, PORT_LARK_ID);
  assert.deepEqual(emptied.rows.filter((r) => r.user_id === OWNER && r.stop_id === PORT_LARK_ID), [], 'the stop holds no reel');
  assert.equal(emptied.rows.length, 3, 'every other row kept');
  assert.deepEqual(emptied.audits.map((a) => a.payload), [{ before: { stop: PORT_LARK_ID, days: 2 }, after: { stop: PORT_LARK_ID, days: 0 } }]);
  // no paid call, no rate limit: the route imports these and nothing else
  assert.deepEqual([...code(ROUTE).matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['next/server', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/admin', '@/lib/liveStopsRead', '@/lib/audit/writeAuditLog', '@/lib/http/failClosedResponse', '@/lib/operations/stopRecord', '@/lib/liveStopWords', '@/lib/stopReels', '@/lib/stopReelsRead', '@/lib/liveStops']);
  assert.doesNotMatch(code(ROUTE), /\bfetch\(|rateLimit|anthropic|openai/i);
});

test('R1 THE ROUTE — a fault fails closed: a write that fails is rolled back whole, no audit, the house\'s words, logged once; a read that fails, or a row the rules refuse, is said — never drawn', async () => {
  const world = await worldOf(OWNER_EMAIL);
  world.fault = 'createMany';
  const before = said(world.rows);
  const failedPut = await heard(() => put(world, { stop: PORT_LARK_ID, text: B }));
  assert.deepEqual(failedPut.value, { status: 500, body: { ok: false, stage: 'Stop reels PUT', error: 'Failed to keep the reel series', message: 'Failed to keep the reel series' } });
  assert.equal(said(world.rows), before, 'rolled back: the deleted rows back, nothing new');
  assert.deepEqual(world.calls.slice(-4), ['prisma.$transaction', 'tx.trip_stop_reels.deleteMany', 'tx.trip_stop_reels.createMany', 'rollback']);
  assert.deepEqual(world.audits, []);
  assert.equal(failedPut.lines.length, 1);
  assert.equal(failedPut.lines[0][0], '[Stop reels PUT] Failed to keep the reel series');
  const reading = await worldOf(OWNER_EMAIL);
  reading.fault = 'findMany';
  const failedGet = await heard(() => routeOf(reading).GET());
  assert.deepEqual(failedGet.value, { status: 500, body: { ok: false, stage: 'Stop reels GET', error: 'Failed to read the reel series', message: 'Failed to read the reel series' } });
  assert.equal(failedGet.lines.length, 1);
  const planted = await worldOf(OWNER_EMAIL);
  planted.rows.push(rowOf(OWNER, SALT_FLATS_ID, 3, 'https://instagram.com/reel/MadeUp01abc/'));
  assert.equal((await heard(() => routeOf(planted).GET())).value.status, 500, 'a row not in the kept form is refused loud');
});

// ─── L1 THE READ AND THE PAGE ────────────────────────────────────────────────

/** The stop page's own notFound(), thrown. */
class NotFound extends Error {
  constructor() {
    super('made-up: notFound()');
    this.name = 'NotFound';
  }
}
/** The view, standing in: the page hands it its props, and they are read off the element. */
function ViewStandIn(props: Row): null {
  void props;
  return null;
}
/** The element of a type in a React tree, found by walking its children. */
function elementOf(node: unknown, type: unknown): React.ReactElement<Row> | null {
  if (Array.isArray(node)) {
    for (const kid of node) {
      const found = elementOf(kid, type);
      if (found !== null) return found;
    }
    return null;
  }
  if (!React.isValidElement(node)) return null;
  if (node.type === type) return node as React.ReactElement<Row>;
  return elementOf((node.props as { children?: unknown }).children, type);
}
/** The kept read (src/lib/liveStopsLoad.ts), run: its cache recorded, the one database the stand-in, the reels read by the real reader. */
function loaderOf(world: World, kept: { keys: unknown; options: unknown }[]): { loadLiveStops: () => Promise<Row> } {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/cache': return { unstable_cache: (run: () => Promise<unknown>, keys: unknown, options: unknown) => { kept.push({ keys, options }); return run; } };
      case './prisma': return { prisma };
      case './admin': return { adminUserId: (): string => admin.adminUserId(OWNER) };
      case './liveStopsRead': return { readLiveStops: async (db: unknown, ownerId: string): Promise<LiveStopsAnswer> => { assert.equal(db, prisma); assert.equal(ownerId, OWNER); return world.live; } };
      case './stopSummaryRead': return { readPublishedSummaries: async (): Promise<Row> => ({}) };
      case './stopDaysRead': return { readPublishedDays: async (): Promise<Row> => ({}) };
      case './stopReelsRead': return reelsRead;
      default: throw new Error(`reels01: ${LOAD} imports ${name} — not one it is handed`);
    }
  };
  return moduleOf(LOAD, hand) as unknown as { loadLiveStops: () => Promise<Row> };
}
/** The stop page (src/app/my-trip/[id]/page.tsx), run over a kept read: its view standing in, the trip log the made-up one. */
function pageOf(loaded: unknown): { default: (args: { params: Promise<{ id: string }> }) => Promise<unknown> } {
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/navigation': return { notFound: (): never => { throw new NotFound(); } };
      case '@/components/landing/LandingHeader': return { __esModule: true, default: function LandingHeader(): null { return null; } };
      case '@/components/landing/LandingFooter': return { __esModule: true, default: function LandingFooter(): null { return null; } };
      case '@/lib/liveStopsFrontDoor': return { frontDoorLiveOf: async (): Promise<string> => 'made-up front door' };
      case '@/components/trip/LiveStopView': return { __esModule: true, default: ViewStandIn };
      case '@/lib/wasHere': return { WAS_HERE: TYPED, LIVE_STOP_IMAGES: {}, stopImagesOf: (): Row => ({}) };
      case '@/lib/experiences': return { EXPERIENCES: [] };
      case '@/lib/liveStopWords': return liveWords;
      case '@/lib/liveStopsLoad': return { loadLiveStops: async (): Promise<unknown> => loaded };
      default: throw new Error(`reels01: ${PAGE} imports ${name} — not one it is handed`);
    }
  };
  return moduleOf(PAGE, hand) as unknown as { default: (args: { params: Promise<{ id: string }> }) => Promise<unknown> };
}

test('L1 THE READ AND THE PAGE — the read answers the owner\'s reels by stop, each stop\'s days in order, in one query naming the owner, and refuses a row the rules would not hold; the kept read answers `reels` under \'live-stops-17\'; the page hands the view the found stop\'s reels, and an empty list for a stop with none', async () => {
  const world = await worldOf(OWNER_EMAIL);
  const db = prismaOf(world) as unknown as Parameters<typeof readStopReels>[0];
  assert.deepEqual(await readStopReels(db, OWNER), { [PORT_LARK_ID]: [{ day: 1, url: A }, { day: 3, url: C }], [SALT_FLATS_ID]: [{ day: 2, url: D }] });
  assert.deepEqual(await readStopReels(db, VISITOR), { [PORT_LARK_ID]: [{ day: 1, url: A }, { day: 2, url: B }] });
  assert.deepEqual(await readStopReels(db, 'made-up-no-one'), {}, 'a stop with no reel is absent');
  assert.deepEqual(world.asked.map((a) => (a.args as { where: Row }).where), [{ user_id: OWNER }, { user_id: VISITOR }, { user_id: 'made-up-no-one' }], 'one query a read, each naming its account');
  for (const planted of [
    [rowOf(OWNER, PORT_LARK_ID, 0, A)],
    [rowOf(OWNER, PORT_LARK_ID, 1, 'https://www.instagram.com/p/MadeUp01abc/')],
    [rowOf(OWNER, PORT_LARK_ID, 2, A), rowOf(OWNER, PORT_LARK_ID, 2, B)],
  ]) {
    const refused = await worldOf(OWNER_EMAIL);
    refused.rows = planted;
    await assert.rejects(readStopReels(prismaOf(refused) as unknown as Parameters<typeof readStopReels>[0], OWNER), StopReelsReadError, said(planted));
  }
  assert.ok(code(READ).includes("where: { user_id: ownerId },"), 'the read names the owner');
  // THE KEPT READ: the reels beside the days, under the new key
  const kept: { keys: unknown; options: unknown }[] = [];
  const loading = await worldOf(OWNER_EMAIL);
  const loaded = await loaderOf(loading, kept).loadLiveStops();
  assert.deepEqual(kept, [{ keys: ['live-stops-17'], options: { revalidate: 60 } }], 'kept under \'live-stops-17\', a minute');
  assert.deepEqual(loaded, { ...loading.live, summaries: {}, days: {}, reels: { [PORT_LARK_ID]: [{ day: 1, url: A }, { day: 3, url: C }], [SALT_FLATS_ID]: [{ day: 2, url: D }] } });
  assert.ok(comments(LOAD).includes('\'live-stops-16\' until the answer carried the owner\'s reel series, `reels` by stop id (REELS-01, 2026-12-22)'), 'the key\'s dated note');
  // THE PAGE: the found stop's reels — a required prop — and an empty list for a stop with none
  const read = { ...loading.live, summaries: {}, days: {}, reels: { [PORT_LARK_ID]: [{ day: 1, url: A }, { day: 3, url: C }] } };
  for (const [id, reels] of [[PORT_LARK_ID, [{ day: 1, url: A }, { day: 3, url: C }]], [SALT_FLATS_ID, []]] as const) {
    const view = elementOf(await pageOf(read).default({ params: Promise.resolve({ id }) }), ViewStandIn);
    if (view === null) return assert.fail(`${id}: the page draws the view`);
    assert.equal((view.props.stop as LiveStop).id, id);
    assert.deepEqual(view.props.reels, reels, `${id}: the view handed its reels`);
  }
  await assert.rejects(pageOf(read).default({ params: Promise.resolve({ id: 'made-up-nowhere-2027-01' }) }), NotFound, 'a stop that is not live: not found, as before');
  assert.match(code(VIEW), /\n {2}own: LiveStopOwn \| null; reels: StopReel\[\]; *\n\}\) \{/, 'the view\'s prop is required');
});

// ─── V1 THE SECTION, RENDERED ────────────────────────────────────────────────

/** A plan ahead with a hosted event on its line (cards01.test.ts's way): the made-up stop draws its events — and so all five sections. */
const REEF: Plan = { id: 'reefwalk', kind: 'Reef Walk', account: '9960', day: '2027-03-05', start: '07:00', minutes: 60, dollars: 5 };
const REEF_EVENT = { id: 'ev-reefwalk', routine_id: null, step_id: 'reefwalk-line', occurrence_at: new Date('2027-03-05T07:00:00.000Z'), mode: 'idea', spots: null, rsvp_by: null, invite: null, guests: [] };
/** THE ONE READ, as liveStopsRead.ts makes it (cards01.test.ts readAt): the sheet's span, the sheet's answer, the pure reader — before the trip. */
async function fiveSections(): Promise<LiveStopsAnswer> {
  const now = '2027-03-01T08:00:00.000Z';
  const db = standIn({ ...tablesOf([...TRIP, REEF]), operations_hosted_events: [REEF_EVENT] });
  const today = utcDay(new Date(now));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(now));
  return liveStopsOf(answer.sheet, TYPED, { today, readAt: now });
}
/** The stop's page drawn, with its reel series. */
const viewOf = (answer: LiveStopsAnswer, reels: StopReel[]): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels }));
/** A day's tile, whole: its label, then Instagram's own embed frame. */
const tileOf = (day: number, url: string): string => `<li class="ts-live-reels__tile" data-live-reel="${day}"><p class="ts-post-chip__kind">Day ${day}</p><div class="ts-live-reels__frame"><iframe src="${url}embed/" width="326" height="631" loading="lazy" title="Day ${day} on Instagram" class="ts-live-reels__embed" scrolling="no" allowfullscreen=""></iframe></div></li>`;
/** The tabs a page draws, by the id each opens. */
const tabsOf = (page: string): string[] => [...page.matchAll(/<a href="#(live-[a-z]+)" class="ts-post-tab[^"]*"/g)].map((m) => m[1]);
const REELS_TAB = '<a href="#live-reels" class="ts-post-tab">Reels</a>';

test('V1 THE SECTION, RENDERED — with reels: the fifth tab "Reels" last; the section last, before the pager; its title; each tile\'s label and frame in day order — the frame\'s src, loading lazy, its title, 326 × 631; no sandbox, no script of Instagram\'s; with none: no tab, no section, and the page as it was', async () => {
  const answer = await fiveSections();
  assert.deepEqual(answer.stops.map((s) => s.id), [PORT_LARK_ID]);
  const reels: StopReel[] = [{ day: 1, url: A }, { day: 3, url: C }, { day: 9, url: D }];
  const drawn = viewOf(answer, reels);
  const none = viewOf(answer, []);
  assert.deepEqual(tabsOf(drawn), ['live-routine', 'live-picks', 'live-journal', 'live-costs', 'live-reels'], 'five tabs — the reels last');
  assert.equal(count(drawn, REELS_TAB), 1, 'its tab, "Reels"');
  const at = drawn.indexOf('<section id="live-reels"');
  assert.ok(at > -1, 'the section drawn');
  const end = drawn.indexOf('</section>', at) + '</section>'.length;
  const section = drawn.slice(at, end);
  const opening = section.slice(0, section.indexOf('>') + 1);
  assert.ok(opening.includes(' aria-label="Reels"') && opening.includes(' data-trip-post-section="reels"'), `its label and its hook — ${opening}`);
  assert.equal(drawn.indexOf('<section id="live-', at + 1), -1, 'the last of the post\'s sections');
  assert.ok(drawn.slice(end).startsWith('<nav class="ts-post-pager"'), 'the pager right after it');
  assert.ok(section.includes('>The reel series.</h2>'), 'its title');
  assert.ok(section.includes('<div class="ts-live-reels" data-live-reels="true">'), 'its row');
  assert.deepEqual([...section.matchAll(/<li class="ts-live-reels__tile"[\s\S]*?<\/li>/g)].map((m) => m[0]), reels.map((r) => tileOf(r.day, r.url)), 'each day\'s tile, in day order: its label, then the frame');
  assert.equal(count(section, `aria-label="${LIVE_EVENTS_EARLIER}"`), 1, 'the Join me row\'s own earlier arrow');
  assert.equal(count(section, `aria-label="${LIVE_EVENTS_LATER}"`), 1, 'and its later arrow');
  assert.ok(section.includes('aria-label="The reel series."'), 'the list named by the title');
  assert.ok(!section.includes('sandbox'), 'no sandbox');
  assert.doesNotMatch(drawn, /<script[^>]*instagram|instagram\.com\/embed\.js|instgrm/i, 'no script of Instagram\'s');
  assert.equal(count(drawn, '<iframe'), 3, 'a frame a reel, and no other');
  assert.ok(!drawn.includes(LIVE_REELS_WORDS.eyebrow) && !drawn.includes(LIVE_REELS_WORDS.intro), 'its small heading and its line typed, never drawn');
  // with none: no tab, no section — and the page as it was: the same page, less the one tab and the one section
  assert.deepEqual(tabsOf(none), ['live-routine', 'live-picks', 'live-journal', 'live-costs']);
  for (const part of ['live-reels', 'ts-live-reels', '<iframe', 'instagram.com']) assert.ok(!none.includes(part), `with none: no ${part}`);
  assert.equal(none, drawn.replace(section, '').replace(REELS_TAB, ''), 'with none, the page as it was');
  // the words, the keys, the frame's size, the row
  assert.deepEqual(LIVE_REELS_WORDS, { tab: 'Reels', eyebrow: 'The reels', title: 'The reel series.', intro: 'A reel a day, in order.' });
  assert.deepEqual(liveSectionWords('reels', answer.stops[0]), LIVE_REELS_WORDS);
  assert.deepEqual(LIVE_SECTION_KEYS, ['routine', 'picks', 'journal', 'costs', 'reels'], 'the fifth key, after costs');
  assert.equal(LIVE_SECTION_IDS.reels, 'live-reels');
  assert.equal(liveReelDayWords(9), 'Day 9');
  assert.equal(liveReelFrameTitle(3), 'Day 3 on Instagram');
  for (const day of [0, 1.5, -2]) assert.throws(() => liveReelDayWords(day), `day ${day}`);
  assert.deepEqual([REEL_FRAME_WIDTH, REEL_FRAME_HEIGHT], [326, 631]);
  assert.ok(code(ROW).includes('import { Row } from \'./LivePlaces\';'), 'the Join me row\'s own rail, used');
  for (const copied of ['ts-live-events__rail', 'scrollBy', '<button', 'useRef']) assert.ok(!code(ROW).includes(copied), `never copied: no ${copied}`);
  assert.ok(code(PLACES).split('\n')[60].startsWith('export function Row('), 'exported on its own line, :61');
  assert.doesNotMatch(code(ROW), /<script|sandbox|embed\.js|instgrm|next\/script/);
  assert.ok(code(VIEW).includes('{drawn.includes(\'reels\') && <PostSection {...head(\'reels\')}><LiveReels reels={reels} label={sectionWords(\'reels\').title} earlier={LIVE_EVENTS_EARLIER} later={LIVE_EVENTS_LATER} /></PostSection>}'), 'drawn in the view, by its key');
  assert.ok(code(VIEW).includes('&& (key !== \'reels\' || reels.length > 0)'), 'ONLY when the stop holds a reel');
  assert.ok(code(WORDS).includes('export const LIVE_SECTION_KEYS = [\'routine\', \'picks\', \'journal\', \'costs\', \'reels\'] as const;'));
  // the widths: scoped to the row, on the line of the events' rows (:247)
  const css = code(GLOBALS).split('\n')[246];
  assert.ok(css.includes('.ts-live .ts-live-reels .ts-live-events__step { flex: 0 0 44px; } .ts-live .ts-live-reels__tile { display: flex; flex-direction: column; gap: 8px; flex: 0 0 326px; scroll-snap-align: start; } .ts-live .ts-live-reels__frame { box-sizing: content-box; width: 326px; height: 631px; overflow: hidden; border-radius: 14px; box-shadow: 0 0 0 1px var(--ts-fs-chip-line); background-color: rgb(var(--ts-fs-white)); } .ts-live .ts-live-reels__embed { display: block; width: 326px; height: 631px; border: 0; }'), 'the four rules');
  assert.equal(count(code(GLOBALS), 'ts-live-reels'), 4, 'and no other');
});

// ─── H1 HOME ─────────────────────────────────────────────────────────────────

/** The home month law's mount checks — the import, the mount-once and the boundary lines, then the order block (statements02.test.ts mountLawOver's way) — run over a page's text: what it would say. */
function mountLawOver(page: string): string[] {
  const lines = code(LAW).split('\n');
  const opens = lines.flatMap((l, i) => (l.startsWith('  const answersAt = hmAnswers.indexOf(\'data-answers\');') ? [i] : []));
  assert.equal(opens.length, 1, 'one line opens the order check');
  const at = opens[0];
  assert.equal(lines[at - 1], '{', 'the order check is a block');
  const checks = lines.slice(at - 4, at - 1);
  assert.ok(checks.every((l) => l.startsWith('if (')), 'the three lines before it: the import, the mount-once and the boundary checks');
  const block = lines.slice(at, at + 7);
  assert.ok(block[6].startsWith('  const mainTags = '), 'the block closes on the main\'s tags');
  const js = ts.transpileModule(`${checks.join('\n')}\n{\n${block.join('\n')}\n}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const sayings: string[] = [];
  new Function('hmAnswers', 'HM_ANSWERS', 'hmFail', js)(page, ANSWERS, (words: string): void => { sayings.push(words); });
  return sayings;
}
/** /home's first paint — AnswersClient rendered, every piece but React standing in: the profile read has not answered, so isAdmin is false. */
function firstPaint(): string {
  const piece = (name: string) => ({ __esModule: true, default: function StandIn(): React.ReactElement { return React.createElement('i', { 'data-stand-in': name }); } });
  const nothing = { __esModule: true, default: function Nothing(): null { return null; } };
  const hand = (name: string): unknown => {
    switch (name) {
      case 'react': return React;
      case 'next/navigation': return { useRouter: () => ({ push: (): void => undefined }) };
      case 'next-auth/react': return { useSession: () => ({ data: null }), signOut: async (): Promise<void> => undefined };
      case '@/components/ui/ShellBar': return nothing;
      case '@/components/shell/Rail': return nothing;
      case '@/components/CheckoutResultBanner': return nothing;
      case '@/lib/auth/signOutFlow': return { signOutFlow: async (): Promise<Row> => ({}) };
      case '@/components/home/HomeDatesBar': return piece('HomeDatesBar');
      case '@/components/home/HomeStatements': return piece('HomeStatements');
      case '@/components/home/HomeBlog': return piece('HomeBlog');
      case '@/components/home/HomeBanner': return { __esModule: true, default: function StandIn({ children }: { children?: React.ReactNode }): React.ReactElement { return React.createElement('i', { 'data-stand-in': 'HomeBanner' }, children); } }; // FRAME-01 (2026-12-29): re-pointed — the banner is handed the dates bar and draws it, so its stand-in draws its children; piece('HomeBanner') until then // DASH-03 (2026-12-27): re-pointed — the page imports its banner, mounted above the rail and the main; the three pieces above alone until then
      default: throw new Error(`reels01: ${ANSWERS} imports ${name} — not one it is handed`);
    }
  };
  const client = moduleOf(ANSWERS, hand) as unknown as { default: () => React.ReactElement }; // FRAME-01 (2026-12-29): re-pointed — the client takes no viewer; it was handed VISITOR_EMAIL until then
  return renderToStaticMarkup(React.createElement(client.default));
}
const doNothing = (): void => undefined;
const cardOf = (state: HomeBlogState): string => renderToStaticMarkup(React.createElement(HomeBlogView, { state, onPick: doNothing, onText: doNothing, onSave: doNothing }));
/** A saved day as the box links it: the Instagram pill's look, a tab of its own. */
const pillOf = (day: number, url: string): string => `<a href="${url}" class="ts-live-events__instagram" target="_blank" rel="noopener noreferrer" data-home-blog-day="${day}"><span class="ts-live-events__instagram-mark" aria-hidden="true"></span><span class="ts-live-events__instagram-tag">Day ${day}</span></a>`;
const CARD_OPEN = (kind: string): string => `<div class="ts-live" data-home-blog="${kind}"><div class="ts-post-card ts-post-card--stack" data-home-blog-card="true"><h3 class="ts-post-card__title">Your blog</h3>`;

test('H1 HOME — AnswersClient mounts the three in order, the third under isAdmin alone, in its own boundary; the home month law changed in place, on its own lines, and it says so of a page that mounts the box for anyone, out of order, twice, or not at all', () => {
  const page = code(ANSWERS);
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog']); // FRAME-01 (2026-12-29): re-pointed — the dates bar stands before the main, in the band over the page; ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'] until then
  assert.equal(count(page, 'import HomeBlog from \'@/components/home/HomeBlog\';'), 1);
  assert.equal(count(page, '<HomeBlog />'), 1);
  assert.match(main, /\{isAdmin && \(\s*<div className="mb-6 sm:mb-8" data-home-blog-mount>\s*<Suspense>\s*<HomeBlog \/>\s*<\/Suspense>\s*<\/div>\s*\)\}\s*$/, 'third and last, in its boundary, under isAdmin alone');
  // the first paint, before the profile read says who: the dates bar and the statements, and no box
  const paint = firstPaint();
  assert.ok(paint.indexOf('data-stand-in="HomeDatesBar"') > -1 && paint.indexOf('data-stand-in="HomeDatesBar"') < paint.indexOf('data-stand-in="HomeStatements"'), 'the bar, then the statements');
  assert.ok(!paint.includes('data-stand-in="HomeBlog"') && !paint.includes('data-home-blog-mount'), 'no box for anyone the profile read has not named the owner');
  // THE LAW, in place: this step's lines, at their numbers — no line of it moved
  const law = whole(LAW).split('\n');
  assert.deepEqual(law.flatMap((l, i) => (l.includes('REELS-01') ? [i + 1] : [])), [10990, 11038, 11039, 11040, 11042, 11048, 11137], 'this step\'s lines of the law, where it wrote them');
  assert.ok(law[10989].includes('1. THE MOUNT on /home: /home mounts the dates bar, then the statements, then — for the owner alone — the blog box — REELS-01 (Alex, 2026-12-22): <HomeDatesBar /> then <HomeStatements /> then <HomeBlog />'), 'the clause, dated');
  assert.ok(law[11136].includes('✔ The home month law passed — /home mounts the dates bar, then the statements, then — for the owner alone — the blog box'), 'its pass line');
  // the law RUN: silent over the page as it stands; it says so of each wrong one
  assert.deepEqual(mountLawOver(page), [], 'the page as it stands: the law says nothing');
  const unguarded = mountLawOver(page.replace('{isAdmin && (', '{('));
  assert.ok(unguarded.some((w) => w.includes('mounts the blog box outside {isAdmin && (…)}')), `for anyone: ${said(unguarded)}`);
  const swapped = mountLawOver(page.replace('<HomeStatements />', '<HOLD />').replace('<HomeBlog />', '<HomeStatements />').replace('<HOLD />', '<HomeBlog />'));
  assert.ok(swapped.some((w) => w.includes('mounts [HomeBlog HomeStatements] in its main — REELS-01 (Alex, 2026-12-22)')), `out of order: ${said(swapped)}`); // FRAME-01 (2026-12-29): re-pointed — '[HomeDatesBar HomeBlog HomeStatements]' until then
  const twice = mountLawOver(page.replace('<HomeBlog />', '<HomeBlog /><HomeBlog />'));
  assert.ok(twice.some((w) => w.includes('mounts the blog box 2 times — once (REELS-01, Alex, 2026-12-22)')), `twice: ${said(twice)}`);
  const missing = mountLawOver(page.replace('import HomeBlog from \'@/components/home/HomeBlog\';', '').replace(/\{isAdmin && \([\s\S]*?<\/div>\s*\)\}/, ''));
  assert.ok(missing.some((w) => w.includes('does not import the blog box (REELS-01, Alex, 2026-12-22)')) && missing.some((w) => w.includes('mounts the blog box 0 times')), `not at all: ${said(missing)}`);
});

test('H1 HOME — the card rendered over the route\'s own answers: its title, the two labels, the select, the box, Save, the saved days as links to the kept addresses; reading and a failed read in words; Save off while it writes; every refusal\'s words; "Saved."; no frame on Home', async () => {
  // reading — the box's own first paint. DASH-09 (2027-01-02): re-pointed — on the Dashboard's address, where alone the box is drawn; at every page under it, and at an address of none, nothing is — so nothing is asked for it there. Drawn at no address at all until then.
  const boxAt = (pathname: string): string => renderToStaticMarkup(React.createElement(PathnameContext.Provider, { value: pathname }, React.createElement(HomeBlog)));
  assert.equal(boxAt(homePagePath('dashboard')), `${CARD_OPEN('reading')}<p class="ts-live-summary__state" role="status">Reading your stops…</p></div></div>`);
  const [, ...under] = HOME_PAGES;
  assert.deepEqual([under.length, ...[...under.map(homePagePath), `${homePagePath('dashboard')}/made-up`, '/made-up'].map(boxAt)], [5, '', '', '', '', '', '', ''], 'no box under the Dashboard, nor anywhere else'); // DASH-10 (2027-01-02): re-pointed — five pages under the Dashboard, your travel's the fifth, and no box on any; four until then
  // ready — over GET's own answer
  const world = await worldOf(OWNER_EMAIL);
  const got = await quiet(() => routeOf(world).GET());
  const read = homeBlogStopsOf(got.status, got.body);
  if (!read.ok) return assert.fail(read.words);
  const ready: HomeBlogState = { kind: 'ready', stops: read.stops, picked: PORT_LARK_ID, text: read.stops[0].text, saving: false, said: { kind: 'none' } };
  const select = '<label class="ts-post-card__label ts-post-card__label--more" for="home-blog-segment">Segment</label><select id="home-blog-segment" class="ts-live-summary__box"';
  const options = '<option value="port-lark-2027-03" selected="">Port Lark, Gull Coast, Lowland · Mar 4–13, 2027</option><option value="salt-flats-2027-03">Salt Flats, Lowland · Mar 13–16, 2027</option></select>';
  const series = '<label class="ts-post-card__label ts-post-card__label--more" for="home-blog-series">The reel series</label><textarea id="home-blog-series" class="ts-live-summary__box ts-live-summary__box--text" rows="8" spellcheck="false"';
  const save = (disabled: string): string => `<div class="ts-live-summary__buttons"><button type="button" class="ts-live-summary__button ts-live-summary__button--primary"${disabled} data-home-blog-save="true">Save</button></div>`;
  assert.equal(cardOf(ready), `${CARD_OPEN('ready')}${select} data-home-blog-segment="true">${options}${series} data-home-blog-series="true">${A}\n\n${C}</textarea>${save('')}<div class="ts-live-summary__buttons" data-home-blog-days="true">${pillOf(1, A)}${pillOf(3, C)}</div></div></div>`);
  // saving — the select and the box held, Save off
  const saving = cardOf({ ...ready, saving: true });
  assert.ok(saving.includes(`${select} disabled="" data-home-blog-segment="true">`) && saving.includes(`${series} readonly="" data-home-blog-series="true">`) && saving.includes(save(' disabled=""')), 'Save off while it writes');
  // refused — every line's words, over PUT's own answer
  const refusing = await worldOf(OWNER_EMAIL);
  const refusedPut = await quiet(() => put(refusing, { stop: PORT_LARK_ID, text: `${SHARE_LINKS[0]}\nmade up words` }));
  const refused = homeBlogSaveOf(refusedPut.status, refusedPut.body);
  if (refused.ok) return assert.fail('a refused text is not saved');
  assert.deepEqual(refused.refusals, ['Line 1 is a phone share link. Open the reel in a browser and copy the address from the address bar.', 'Line 2 is not a reel\'s address.']);
  const refusedCard = cardOf({ ...ready, said: { kind: 'refused', refusals: refused.refusals } });
  assert.ok(refusedCard.includes(`</textarea>${refused.refusals.map((w) => `<p class="ts-live-summary__said" role="alert" data-home-blog-refused="true">${html(w)}</p>`).join('')}${save('')}`), 'each refusal under the box, in the house\'s red words');
  const tooLong = await worldOf(OWNER_EMAIL);
  const tooLongPut = await quiet(() => put(tooLong, { stop: PORT_LARK_ID, text: ' '.repeat(60001) }));
  assert.deepEqual(homeBlogSaveOf(tooLongPut.status, tooLongPut.body), { ok: false, refusals: ['The series holds 60001 characters. A series holds at most 60000.'] });
  assert.deepEqual(homeBlogSaveOf(500, { ok: false, stage: 'Stop reels PUT', error: 'Failed to keep the reel series', message: 'Failed to keep the reel series' }), { ok: false, refusals: ['Not saved — HTTP 500 · Failed to keep the reel series.'] });
  // saved — over PUT's own answer: "Saved." and the new series' links
  const saving2 = await worldOf(OWNER_EMAIL);
  const savedPut = await quiet(() => put(saving2, { stop: PORT_LARK_ID, text: `\n${B}` }));
  const saved = homeBlogSaveOf(savedPut.status, savedPut.body);
  if (!saved.ok) return assert.fail(saved.refusals.join(' '));
  const savedCard = cardOf({ ...ready, stops: [saved.stop, read.stops[1]], text: saved.stop.text, said: { kind: 'saved' } });
  assert.ok(savedCard.endsWith(`${save('')}<p class="ts-live-summary__state" role="status" data-home-blog-saved="true">Saved.</p><div class="ts-live-summary__buttons" data-home-blog-days="true">${pillOf(2, B)}</div></div></div>`), 'Saved., then the saved day\'s link');
  // a failed read, and no stop, said in words — never an empty card
  const failed = homeBlogStopsOf(404, { error: 'Not found' });
  assert.deepEqual(failed, { ok: false, words: 'Your stops could not be read — HTTP 404 · Not found.' });
  assert.equal(cardOf({ kind: 'failed', words: 'Your stops could not be read — HTTP 404 · Not found.' }), `${CARD_OPEN('failed')}<p class="ts-live-summary__said" role="alert">Your stops could not be read — HTTP 404 · Not found.</p></div></div>`);
  assert.deepEqual(homeBlogStopsOf(200, {}), { ok: false, words: 'Your stops could not be read — the answer holds no list of stops.' });
  assert.equal(cardOf({ kind: 'ready', stops: [], picked: null, text: '', saving: false, said: { kind: 'none' } }), `${CARD_OPEN('ready')}<p class="ts-live-summary__state">The sheet holds no live stop yet.</p></div></div>`);
  // NO FRAME ON HOME
  for (const card of [cardOf(ready), saving, refusedCard, savedCard]) assert.equal(count(card, '<iframe'), 0, 'no frame on Home');
  for (const file of [HOME_BOX, HOME_WORDS]) assert.doesNotMatch(code(file), /iframe|embed|reelFrameOf|<script/i, `${file}: no frame, no script`);
  // the one route it asks; its words typed once, in their own home
  assert.equal(HOME_BLOG_ROUTE, '/api/operations/stop-reels');
  assert.deepEqual([...code(HOME_BOX).matchAll(/\bfetch\(([^,]+),/g)].map((m) => m[1]), ['HOME_BLOG_ROUTE']);
  for (const words of [HOME_BLOG_TITLE, HOME_BLOG_SEGMENT_LABEL, HOME_BLOG_SERIES_LABEL, HOME_BLOG_SAVE, HOME_BLOG_SAVED, HOME_BLOG_READING, HOME_BLOG_NO_STOPS]) {
    assert.equal(count(code(HOME_WORDS), `'${words}'`), 1, `${words}: typed once, in the words' home`);
    assert.equal(count(code(HOME_BOX), `'${words}'`), 0, `${words}: never retyped in the box`);
  }
});

// ─── P1 THE POLICY ───────────────────────────────────────────────────────────

/** The site-wide policy, byte for byte as main holds it. */
const SITE = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://js.stripe.com; connect-src 'self' https://production.plaid.com https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://api.stripe.com; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-src https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://js.stripe.com https://hooks.stripe.com; worker-src 'self' blob:";
/** The stop page's: the site's, with the one host added to frame-src — and nothing else changed. */
const STOP_PAGE = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://js.stripe.com; connect-src 'self' https://production.plaid.com https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://api.stripe.com; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-src https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://js.stripe.com https://hooks.stripe.com https://www.instagram.com; worker-src 'self' blob:";

test('P1 THE POLICY — the site-wide value byte for byte as on main; the /my-trip/:id rule stands after it and differs from it by the one host in frame-src; the receipt rule unchanged — and Next\'s own matcher serves the stop page alone the frame', async () => {
  if (nextConfig.headers === undefined) return assert.fail('next.config.ts holds headers()');
  const rules = await nextConfig.headers();
  assert.deepEqual(rules, [
    { source: '/:path*', headers: [{ key: 'Content-Security-Policy', value: SITE }] },
    { source: '/api/books/documents/:id/file', headers: [{ key: 'Content-Security-Policy', value: 'sandbox' }] },
    { source: '/my-trip/:id', headers: [{ key: 'Content-Security-Policy', value: STOP_PAGE }] },
  ], 'the site-wide rule, the receipt\'s in its place, then the stop page\'s — last');
  assert.ok(!SITE.includes('instagram'), 'the site-wide value names no Instagram host');
  const site = SITE.split('; ');
  const stop = STOP_PAGE.split('; ');
  assert.equal(stop.length, site.length);
  assert.deepEqual(site.flatMap((directive, i) => (directive === stop[i] ? [] : [[directive, stop[i]]])), [
    ['frame-src https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://js.stripe.com https://hooks.stripe.com', 'frame-src https://cdn.plaid.com https://payment-wrapper.liteapi.travel https://js.stripe.com https://hooks.stripe.com https://www.instagram.com'],
  ], 'frame-src, and only it, gains the one host — script-src and connect-src name no Instagram host: a frame only');
  // Next.js, "headers — Header Overriding Behavior": when two rules match one path and set the same key, the last one wins.
  // Each path matched as Next builds a header rule's matcher (next/dist/server/lib/router-utils/filesystem.js buildCustomRoute).
  const servedOf = (path: string): string => {
    const matching = rules.filter((rule) => getPathMatch(rule.source, { strict: true, removeUnnamedParams: true, regexModifier: (regex: string) => modifyRouteRegex(regex) })(path) !== false);
    assert.ok(matching.length > 0, `${path}: a rule matches`);
    return matching[matching.length - 1].headers[0].value;
  };
  assert.equal(servedOf(`/my-trip/${PORT_LARK_ID}`), STOP_PAGE, 'a stop\'s page may frame the reels');
  for (const path of ['/', '/home', '/answers', '/my-trip', `/my-trip/${PORT_LARK_ID}/more`, '/api/operations/stop-reels']) assert.equal(servedOf(path), SITE, `${path}: the site-wide policy`);
  assert.equal(servedOf('/api/books/documents/made-up-1/file'), 'sandbox', 'the receipt\'s own');
  // both values built from the one list; the host typed once
  const config = code(CONFIG);
  assert.equal(count(config, 'const CSP_DIRECTIVES: readonly string[] = ['), 1, 'the one list');
  assert.equal(count(config, 'value: CSP_DIRECTIVES.join(\'; \'),'), 1, 'the site-wide value: the list joined');
  assert.equal(count(config, 'value: stopPageDirectives().join(\'; \'),'), 1, 'the stop page\'s: built from it');
  assert.ok(config.includes('return CSP_DIRECTIVES.map((directive) => (directive === frames[0] ? `${directive} ${INSTAGRAM_FRAME_HOST}` : directive));'), 'the one host added to frame-src, nothing else changed');
  assert.equal(count(config, 'instagram'), 1, 'the host typed once');
  assert.ok(comments(CONFIG).includes('(Next.js, "headers — Header Overriding Behavior" — the precedent, DOCUMENTS-01b)'), 'the authority cited');
});
