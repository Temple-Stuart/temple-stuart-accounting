/**
 * HOME-LIVE-01 (Alex, 2026-12-05) — OUR STORY LISTS A LIVE STOP, WITH ITS PHOTO; CEBU GETS ITS PHOTO.
 *
 * PART 1 — THE PHOTOS. Cebu's row holds its photo (src/lib/wasHere.ts), and its card and its page draw it by the code that already
 * stood. A live stop — a stop after the trip log's last, worked out from the Time sheet's rows — holds no row, so its photo is typed
 * beside the log, LIVE_STOP_IMAGES, until the Time tab holds one; the build's trip log law holds every entry as it holds a row's photo,
 * and its key. The live stop's page draws it beside its title (src/components/trip/LiveStopView.tsx), resolved by the page
 * (src/app/my-trip/[id]/page.tsx); a stop with no entry draws no figure.
 * The two photos are .webp files, written byte for byte as they reached the build (Alex's answer in the session, 2026-12-05): each is
 * held here by its size and its sha256.
 *
 * PART 2 — THE FRONT DOOR'S READ. `/` (a guest's render alone) and /about read the owner's rows for the live stops Our Story lists,
 * through ONE function — src/lib/liveStopsFrontDoor.ts loadFrontDoorLive, which awaits BLOG-LIVE-01's one loader and hands over the
 * cards' facts (src/lib/liveStopCards.ts): ten things a stop (HOME-LIVE-02, 2026-12-06 — sixteen from BLOG-LIVE-01b, twelve before), and nothing else of a stop or a row. THE ONE CATCH stands there
 * (HARD GATE 2): a throw is logged and said — { read: false } — never silent, never a made-up card. The prop, `live`, is required
 * all the way down. The build's last clause, the front door law, holds the one place by reading the source; here its own code is
 * run over each hand-made break. No test here reaches a database: the catch is held by a loader of this file's own.
 *
 * PART 3 — THE CARDS. A live stop's card stands in Our Story's row after the typed stops', drawn by the ONE card the typed stops are
 * drawn by, from its facts (ten since HOME-LIVE-02, 2026-12-06; sixteen from BLOG-LIVE-01b, twelve before): its number, its chip by the typed cards' own status rule, its place by the title's place, its
 * country, its dates, its photo when it has one, its list — each booking by its category and its type, its budget beside its actual, then the whole stop's (HOME-LIVE-02; the stay, the flight in when it has one and its budget until BLOG-LIVE-01b) — and its link — See the plan
 * → while it is still to come, Read the post → after. The dots count every card. When the read failed, the typed stops stand and
 * one line under the row says the newest stops could not be read. The three new words are typed once, in src/lib/wasHereWords.ts.
 *
 * The live stops are built from ./liveStopFixture.ts — the made-up trip blogLive01.test.ts builds its own from. Source is read through
 * code() and comments() only; a photo's bytes through photoBytes (src/lib/photoSize.ts), the one place a photo is read. Made-up
 * everything but the trip log's own rows and photos: a place ("Port Lark, Gull Coast, Lowland"), vendors, 2027 days, amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import { FLIGHT, FROM, PLACE, SALT_FLATS, STAY, TO, TRIP, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture'; // HOME-LIVE-03 (2026-12-09): dollars left — no card holds the stop's budget now
import { LIVE_STOP_IMAGES, WAS_HERE, WAS_HERE_IMAGE_SRC, stopImagesOf, type WasHereImage, type WasHereRow } from '../wasHere'; // PASTLIVE-01 (2026-12-08): and stopImagesOf, every stop's photo by its id
import type { TripCosts } from '../tripCosts'; // PASTLIVE-01 (2026-12-08): TRIP_COSTS left — no card reads the costs table now
import { headerSize, offThreeTwo, photoBytes, photoShapeViolations } from '../photoSize';
import { liveStopsAround, liveTitleWords } from '../liveStopWords';
import { LIVE_BUDGET_LABEL, LIVE_STOPS_UNREAD, NO_AMOUNT_MARK, PLACE_JOIN, SEE_THE_PLAN, stayWords, stopLabel, stopStatus, titlePlace } from '../wasHereWords'; // HOME-LIVE-03 (2026-12-09): LIVE_WHOLE_STOP_LABEL left — no live line is the whole stop's now // PASTLIVE-01 (2026-12-08): tripOrder, the typed cards' order, left — no typed card is drawn // HOME-LIVE-02 (2026-12-06): the whole stop's label and the mark, for the live lines
import { NOT_IN_LOG, STOP_COST_LABELS, liveStopCostRows, stopCostRows } from '../tripPostWords'; // HOME-LIVE-03 (2026-12-09): STOP_COST_LABELS back — a card's three lines are the typed labels // HOME-LIVE-02 (2026-12-06): STOP_COST_LABELS left: no live line reads the typed labels now
import type { LiveStopPlace, LiveStopState } from '../liveStops';
import { liveStopCardsOf, type FrontDoorLive, type LiveStopCard } from '../liveStopCards';
import { frontDoorLiveOf, loadFrontDoorLive } from '../liveStopsFrontDoor';
import WasHereSection, { READ_THE_POST, WasHereView } from '@/components/landing/WasHereSection';
import LiveStopView from '@/components/trip/LiveStopView';
// PASTLIVE-01 (2026-12-08): the route's module (PostPage), P1-H1's typed page, left this line — every id reaches the one read now, and the route is read by source (P1-H4)

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const LEAF = 'src/lib/wasHere.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
const rowOf = (id: string): WasHereRow => { const found = WAS_HERE.find((r) => r.id === id); if (found === undefined) return assert.fail(`${id} is a row of the trip log`); return found; };
/** A card of the row, from its hook to the next card's. */
const cardOf = (html: string, id: string): string => { const at = html.indexOf(`data-was-here="${id}"`); assert.ok(at > -1, `${id}: its card`); const next = html.indexOf('data-was-here="', at + 1); return html.slice(at, next < 0 ? undefined : next); };
/** A photo's file under public/, by its src. */
const fileOf = (src: string): string => resolve(ROOT, 'public', src.slice(1));
/** The day the trip log's cards are drawn on here: Cebu is coming up. */
const DAY = '2026-11-12';
/** The one credit every photo of the log carries. */
const CREDIT = 'Photo: Alex Stuart';
const CEBU = 'cebu-2026-11';
const CEBU_ALT = 'Cebu City’s lights at night, seen from the hills above it, the sea behind them';

// ══ PART 1 — THE PHOTOS ══════════════════════════════════════════════════════

test('P1-H1 Cebu: its row holds its photo; the file is on disk byte for byte as it reached the build — a WebP, 3 : 2 within 1% by its own header, under 400 KB; its card draws it, opening its page; its page draws it beside its title, with its credit; every photo of the log carries the one credit (PASTLIVE-01 (2026-12-08): the card and the page are the read\'s, under the row\'s id; the photo reaches both by stopImagesOf)', async () => {
  const cebu = rowOf(CEBU);
  assert.deepEqual(cebu.image, { src: '/was-here/cebu-2026-11.webp', alt: CEBU_ALT, credit: CREDIT });
  assert.deepEqual(WAS_HERE.filter((r) => r.image === null).map((r) => r.id), [], 'every row of the log holds a photo now');
  // the file
  const bytes = photoBytes(fileOf('/was-here/cebu-2026-11.webp'));
  assert.deepEqual([bytes.length, sha256(bytes)], [133228, '15818111ae3f304600d72ac858992294d0a7eb6e6e23fdbcdb46f5850887ba75'], 'the bytes that reached the build, and no other');
  assert.deepEqual(headerSize('/was-here/cebu-2026-11.webp', bytes), { ok: true, turned: false, width: 1024, height: 683 });
  assert.ok(offThreeTwo({ width: 1024, height: 683 }) < 0.001 && bytes.length <= 400 * 1024, 'within 0.1% of 3 : 2, and under 400 KB');
  assert.deepEqual(photoShapeViolations(CEBU, '/was-here/cebu-2026-11.webp', bytes), [], 'the photo law passes it');
  // its card, by the code that already stood — PASTLIVE-01 (2026-12-08): the read's card under the row's own id, its photo by stopImagesOf through the front door's read; a made-up stop of the
  // fixture stands for each stop the read holds under a typed id. A typed card, drawn from WAS_HERE and TRIP_COSTS, until then
  const answer = await liveOf(TRIP);
  const stand = onlyStop(answer);
  const read = await frontDoorLiveOf(async () => ({ stops: WAS_HERE.map((row) => ({ ...stand, id: row.id })) }));
  const home = renderToStaticMarkup(React.createElement(WasHereView, { today: DAY, live: read }));
  const card = cardOf(home, CEBU);
  assert.ok(card.startsWith(`data-was-here="${CEBU}" data-was-here-live="true" data-was-here-image="photo" data-stop-status="next"><a href="/my-trip/${CEBU}" tabindex="-1" aria-hidden="true" class="ts-story-card__photo"><img src="/was-here/cebu-2026-11.webp" alt="${CEBU_ALT}" loading="lazy"/></a><div class="ts-story-card__body">`), 'its photo, whole in its frame, opens its page — then the body'); // PASTLIVE-01 (2026-12-08): the read's card, its live hook beside its id
  assert.ok(card.includes(`</p><span class="ts-story-card__credit">${CREDIT}</span></div><h3 class="ts-story-card__city">`), 'its credit at the stop line’s right, then its place'); // PASTLIVE-01 (2026-12-08): the place is the read's — the Time tab's; `…<h3 class="ts-story-card__city">Cebu</h3>`, the row's, until then
  assert.equal(count(home, '<img '), WAS_HERE.length, 'a photo on every card'); // PASTLIVE-01 (2026-12-08): each typed row's, by its id
  // its page: the typed view, through the route — PASTLIVE-01 (2026-12-08): the live view, handed the photo the route resolves by stopImagesOf under the found stop's id (the route reaches the
  // one read for every id, so it is read by source, P1-H4); its own parts aside here (pastLive01.test.ts draws them)
  const page = renderToStaticMarkup(React.createElement(LiveStopView, { stop: { ...stand, id: CEBU }, readAt: answer.readAt, around: { before: null, after: null }, image: stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES)[CEBU], summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
  assert.equal(count(page, `<figure class="ts-post-photo"><img src="/was-here/cebu-2026-11.webp" alt="${CEBU_ALT}" class="ts-post-photo__img"/><figcaption class="ts-post-photo__credit">${CREDIT}</figcaption></figure>`), 1, 'beside its title: the photo and its credit'); // PASTLIVE-01 (2026-12-08): the live page's figure, no hook of the typed page; data-trip-post-section="photo" on it until then
  assert.ok(page.indexOf('class="ts-post__head"') < page.indexOf('class="ts-post-photo"') && page.indexOf('class="ts-post-photo"') < page.indexOf('class="ts-post-tiles"'), 'in the hero, after the head and before the figures');
  // the one credit
  const credits = [...WAS_HERE.flatMap((r) => (r.image === null ? [] : [r.image.credit])), ...Object.values(LIVE_STOP_IMAGES).map((image) => image.credit)];
  assert.equal(credits.length, WAS_HERE.length + Object.keys(LIVE_STOP_IMAGES).length);
  assert.deepEqual([...new Set(credits)], [CREDIT], 'the credit every row’s photo carries — Cebu’s and a live stop’s too');
  // typed on the row's own line: no line of the leaf above the new record moved
  const leaf = code(LEAF).split('\n');
  assert.ok(leaf[167].startsWith(`  { id: '${CEBU}', city: 'Cebu',`) && leaf[167].includes("image: { src: '/was-here/cebu-2026-11.webp'"), 'the row stands on its line, 168');
  assert.ok(leaf[116].startsWith('export const WAS_HERE_IMAGE_SRC = ') && leaf[124].startsWith('export const WAS_HERE: readonly WasHereRow[] = ['), 'the lines other files cite still hold what they cite');
  assert.match(comments(LEAF), /HOME-LIVE-01 \(Alex, 2026-12-05\): his photo of the stop, cropped to 3:2, metadata stripped; a \.webp, as the two photos of that day reached the build \(his answer, 2026-12-05\)/);
});

/** The shape of a live stop's id, as the page that serves it holds it. */
function liveIdShape(): { shape: RegExp; literal: string; max: number } {
  const held = /const LIVE_ID = (\/\^.+\$\/);\nconst LIVE_ID_MAX = (\d+);/.exec(code(PAGE));
  if (held === null) return assert.fail('the my-trip page holds the shape of a live stop’s id');
  return { shape: new RegExp(held[1].slice(1, -1)), literal: held[1], max: Number(held[2]) };
}

test('P1-H2 a live stop’s photo: LIVE_STOP_IMAGES is frozen, and so is each entry; each entry is an image of the rows’ own shape — its src by the rows’ rule, its words said, the one credit, its file on disk at no more than 400 KB and within 1% of 3 : 2 by its own header; its key is shaped as a live stop’s id is and is no typed stop’s; the first file is byte for byte the one that reached the build (TIMESTOP-01, 2026-12-05: the one file until then — the second, Pererenan’s, moved from its row); an id that holds no entry has no photo', async () => {
  assert.ok(Object.isFrozen(LIVE_STOP_IMAGES), 'frozen');
  const entries = Object.entries(LIVE_STOP_IMAGES);
  assert.equal(entries.length, 2, 'two entries today'); // TIMESTOP-01 (2026-12-05): Pererenan's photo moved here from its row, which retired; 1, 'one entry today' until then
  const { shape, max } = liveIdShape();
  const typed = new Set(WAS_HERE.map((r) => r.id));
  for (const [id, image] of entries) {
    assert.ok(Object.isFrozen(image), `${id}: its entry is frozen`);
    assert.deepEqual(Object.keys(image), ['src', 'alt', 'credit'], `${id}: an image of the rows’ own shape`);
    assert.match(image.src, WAS_HERE_IMAGE_SRC, `${id}: its src by the rows’ rule`);
    assert.ok([`/was-here/${id}.webp`, `/was-here/${id}.jpg`].includes(image.src), `${id}: its file is named for it — a .webp, or the .jpg a retired row held`); // TIMESTOP-01 (2026-12-05): Pererenan's photo is the .jpg its row held, moved byte for byte; `.webp` alone until then
    assert.ok(image.alt.trim().length > 20 && image.credit === CREDIT, `${id}: its words said, the one credit`);
    assert.ok(shape.test(id) && id.length <= max, `${id}: shaped as a live stop’s id is`);
    assert.ok(!typed.has(id), `${id}: no typed stop’s id`);
    const bytes = photoBytes(fileOf(image.src));
    assert.ok(bytes.length <= 400 * 1024, `${id}: at most 400 KB`);
    const size = headerSize(image.src, bytes);
    if (!size.ok) return assert.fail(`${id}: its header is read — ${size.why}`);
    assert.ok(offThreeTwo(size) <= 0.01, `${id}: within 1% of 3 : 2`);
    assert.deepEqual(photoShapeViolations(id, image.src, bytes), [], `${id}: the photo law passes it`);
  }
  // the first file: the bytes that reached the build // TIMESTOP-01 (2026-12-05): the one file until then; the second, Pererenan's, is held by timeStop01.test.ts
  const only = photoBytes(fileOf(entries[0][1].src));
  assert.deepEqual([only.length, sha256(only)], [257144, '34ef94e468a692a0c8733d00b7a158cdf7385506fc32e7e2c0362910ccd5543f']);
  assert.deepEqual(headerSize(entries[0][1].src, only), { ok: true, turned: false, width: 1122, height: 748 });
  // a live stop's id is that shape — and the made-up one holds no entry: no photo, and nothing stands in
  const stop = onlyStop(await liveOf(TRIP));
  assert.ok(shape.test(stop.id) && stop.id.length <= max, 'the made-up live stop’s id is of the shape');
  assert.equal(Object.keys(LIVE_STOP_IMAGES).includes(stop.id), false);
  for (const inherited of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) assert.equal(Object.keys(LIVE_STOP_IMAGES).includes(inherited), false, `${inherited}: a name every object answers to is no entry`);
  // the leaf: the record stands after the law's call, so no line above it moved; it imports nothing still
  const leaf = code(LEAF);
  assert.ok(leaf.indexOf('\nwasHereLaw();\n') > -1 && leaf.indexOf('\nwasHereLaw();\n') < leaf.indexOf('export const LIVE_STOP_IMAGES: Readonly<Record<string, WasHereImage>> = Object.freeze({'), 'at the foot of the leaf');
  assert.doesNotMatch(leaf, /\bimport\b|\brequire\(/, 'the leaf imports nothing');
  assert.match(comments(LEAF), /HOME-LIVE-01 \(Alex, 2026-12-05\) — A LIVE STOP'S PHOTO, typed here until the Time tab holds one/);
});

/** A WebP's first thirty bytes, extended form (VP8X): its canvas, and nothing else. */
function webpOf(width: number, height: number): Uint8Array {
  const le24 = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];
  const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
  return Uint8Array.from([...ascii('RIFF'), 22, 0, 0, 0, ...ascii('WEBP'), ...ascii('VP8X'), 10, 0, 0, 0, 0x10, 0, 0, 0, ...le24(width - 1), ...le24(height - 1)]);
}

test('P1-H3 the trip log law holds a live stop’s photo as it holds a row’s: its clause stands on the rows’ loop’s closing line (11,254 lines kept, its import on the trip log’s import line, the verdict saying so) — and its own code, run over each hand-made break, refuses by name; the live record passes', () => {
  const lines = code(LAW).split('\n');
  assert.equal(lines.length - 1, 11254, 'the law keeps its 11,254 lines');
  assert.ok(lines[161].startsWith("import { WAS_HERE, wasHereLaw } from '../src/lib/wasHere';") && lines[161].includes("import { LIVE_STOP_IMAGES } from '../src/lib/wasHere';"), 'its import rides the trip log’s import line');
  const line = lines[726];
  const head = 'for (const [liveId, image] of Object.entries(LIVE_STOP_IMAGES)) {';
  const tail = "if (!Object.isFrozen(LIVE_STOP_IMAGES)) violations.push('was here: LIVE_STOP_IMAGES is not frozen — a live stop\\u2019s photo is typed once, in src/lib/wasHere.ts (HOME-LIVE-01)');";
  assert.ok(line.startsWith(`  } ${head}`) && line.trimEnd().endsWith(tail), 'on line 727, after the rows’ loop closes');
  assert.ok(lines[725] === '    }' && lines[727].startsWith("  const logMounts = (codeOf('src/components/landing/Landing.tsx')"), 'between the row’s photo rule and the mount check, which stand where they stood');
  assert.ok(lines[729].includes('with a photo on disk at no more than 400 KB, each within 1% of 3 : 2 by its own header; ${Object.keys(LIVE_STOP_IMAGES).length} live stop photo(s) held the same way, each under a live stop\\u2019s id that is no typed stop\\u2019s (HOME-LIVE-01); every event named exists;'), 'the verdict says so');
  assert.equal(count(code(LAW), 'LIVE_STOP_IMAGES'), 5, 'named five times: its import, its loop, the frozen check twice, the verdict');
  // the shape it holds a key to is the page's own, letter for letter
  const { literal, max } = liveIdShape();
  assert.ok(line.includes(`if (!${literal}.test(liveId) || liveId.length > ${max}) violations.push(`), 'the key’s shape: the my-trip page’s own, and its longest');
  // its own code, run
  const clause = line.slice(line.indexOf(head));
  const compiled = ts.transpileModule(clause, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const good: WasHereImage = { src: '/was-here/port-lark-2027-03.webp', alt: 'A made-up harbor at night', credit: CREDIT };
  interface Disk { readonly exists: boolean; readonly bytes: number; readonly photo: Uint8Array }
  const onDisk: Disk = { exists: true, bytes: 120000, photo: webpOf(1500, 1000) };
  const run = (images: Readonly<Record<string, WasHereImage>>, disk: Disk = onDisk): string[] => {
    const violations: string[] = [];
    new Function('violations', 'LIVE_STOP_IMAGES', 'WAS_HERE', 'WAS_HERE_IMAGE_SRC', 'resolve', 'ROOT', 'existsSync', 'statSync', 'photoShapeViolations', 'photoBytes', compiled)(
      violations, images, WAS_HERE, WAS_HERE_IMAGE_SRC, resolve, ROOT, () => disk.exists, () => ({ size: disk.bytes }), photoShapeViolations, () => disk.photo,
    );
    return violations;
  };
  const held = (key: string, image: WasHereImage = good): Readonly<Record<string, WasHereImage>> => Object.freeze({ [key]: image });
  assert.deepEqual(run(held('port-lark-2027-03')), [], 'a made-up entry in shape passes');
  const breaks: [what: string, got: string[], says: RegExp][] = [
    ['a key with a capital', run(held('Port-Lark-2027-03')), /^was here: the live stop photo "Port-Lark-2027-03": its key is not shaped as a live stop’s id is — a–z, 0–9 and single dashes between them, 80 at most \(HOME-LIVE-01\)$/],
    ['a key with two dashes together', run(held('port--lark')), /"port--lark": its key is not shaped as a live stop’s id is/],
    ['a key of eighty-one letters', run(held('a'.repeat(81))), /its key is not shaped as a live stop’s id is/],
    ['a typed stop’s id for a key', run(held(CEBU)), /^was here: the live stop photo "cebu-2026-11": its key is a typed stop’s id — a typed stop’s photo is its row’s \(HOME-LIVE-01\)$/],
    ['a src outside the photos’ folder', run(held('port-lark-2027-03', { ...good, src: '/photos/port-lark.webp' })), /^was here: the live stop photo "port-lark-2027-03": its src "\/photos\/port-lark\.webp" is not \/was-here\/<slug>\.jpg or \.webp \(HOME-LIVE-01\)$/],
    ['a src of another kind', run(held('port-lark-2027-03', { ...good, src: '/was-here/port-lark-2027-03.png' })), /its src "\/was-here\/port-lark-2027-03\.png" is not \/was-here\/<slug>\.jpg or \.webp/],
    ['no alt', run(held('port-lark-2027-03', { ...good, alt: ' ' })), /^was here: the live stop photo "port-lark-2027-03": its alt is empty \(HOME-LIVE-01\)$/],
    ['no credit', run(held('port-lark-2027-03', { ...good, credit: '' })), /"port-lark-2027-03": its credit is empty/],
    ['a file that is not there', run(held('port-lark-2027-03'), { ...onDisk, exists: false }), /^was here: the live stop photo "port-lark-2027-03": its image \/was-here\/port-lark-2027-03\.webp does not exist under public\/ \(HOME-LIVE-01\)$/],
    ['a file over 400 KB', run(held('port-lark-2027-03'), { ...onDisk, bytes: 400 * 1024 + 1 }), /^was here: the live stop photo "port-lark-2027-03": its image \/was-here\/port-lark-2027-03\.webp is 409601 bytes — at most 400 KB \(HOME-LIVE-01\)$/],
    ['a photo that is not 3 : 2', run(held('port-lark-2027-03'), { ...onDisk, photo: webpOf(1600, 1200) }), /^was here: port-lark-2027-03's photo \/was-here\/port-lark-2027-03\.webp is 1600 × 1200 — 11\.11% from 3 : 2, more than 1%/],
    ['a file that is no photo', run(held('port-lark-2027-03'), { ...onDisk, photo: Uint8Array.from([1, 2, 3]) }), /port-lark-2027-03's photo \/was-here\/port-lark-2027-03\.webp has no size the build can read/],
    ['a record that is not frozen', run({ 'port-lark-2027-03': good }), /^was here: LIVE_STOP_IMAGES is not frozen — a live stop’s photo is typed once, in src\/lib\/wasHere\.ts \(HOME-LIVE-01\)$/],
  ];
  for (const [what, got, says] of breaks) assert.ok(got.some((violation) => says.test(violation)), `${what}: the law says ${says} — it said ${JSON.stringify(got)}`);
  assert.equal(breaks.length, 13);
  assert.equal(run(held('port-lark-2027-03'), { ...onDisk, bytes: 400 * 1024 }).length, 0, 'exactly 400 KB passes');
  // the live record, on the real disk
  const real: string[] = [];
  new Function('violations', 'LIVE_STOP_IMAGES', 'WAS_HERE', 'WAS_HERE_IMAGE_SRC', 'resolve', 'ROOT', 'existsSync', 'statSync', 'photoShapeViolations', 'photoBytes', compiled)(real, LIVE_STOP_IMAGES, WAS_HERE, WAS_HERE_IMAGE_SRC, resolve, ROOT, existsSync, statSync, photoShapeViolations, photoBytes);
  assert.deepEqual(real, [], 'the live record passes, read from the real disk');
  assert.match(comments(LAW), /HOME-LIVE-01 \(Alex, 2026-12-05\): A LIVE STOP’S PHOTO \(src\/lib\/wasHere\.ts LIVE_STOP_IMAGES\) is held as a row’s is/);
});

test('P1-H4 the live page’s head: with a photo the hero holds the head and, beside it, the figure a typed stop’s page draws — a plain <img>, its credit under it, no hook of the typed page; with none it draws no figure; the prop is required, and the page states it — the entry held under the found stop’s own id, or null (PASTLIVE-01 (2026-12-08): the entry of stopImagesOf — a typed row\'s photo or a LIVE_STOP_IMAGES entry — and a typed stop\'s own parts beside it)', async () => {
  const answer = await liveOf(TRIP);
  const stop = onlyStop(answer);
  const image: WasHereImage = { src: '/was-here/port-lark-2027-03.webp', alt: 'A made-up harbor at night, lamps along the wall & a ferry "in"', credit: CREDIT };
  const drawn = (photo: WasHereImage | null): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: photo, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones) // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
  const withPhoto = drawn(image);
  const without = drawn(null);
  const figure = '<figure class="ts-post-photo"><img src="/was-here/port-lark-2027-03.webp" alt="A made-up harbor at night, lamps along the wall &amp; a ferry &quot;in&quot;" class="ts-post-photo__img"/><figcaption class="ts-post-photo__credit">Photo: Alex Stuart</figcaption></figure>';
  assert.equal(count(withPhoto, figure), 1, 'the figure, as a typed stop’s page draws it — with no hook of the typed page on it');
  assert.ok(withPhoto.includes(`</header>${figure}</div><div class="ts-post-tiles">`), 'in the hero, beside the head, before the figures');
  assert.equal(withPhoto.replace(figure, ''), without, 'the photo is the one difference: with none, no figure and no frame — nothing stands in');
  assert.doesNotMatch(without, /<figure|<img|ts-post-photo/);
  assert.ok(without.includes('</header></div><div class="ts-post-tiles">'), 'the hero holds the head alone');
  assert.deepEqual([...new Set([...withPhoto.matchAll(/ (data-[a-z-]+)=/g)].map((m) => m[1]))].sort(), ['data-live-day', 'data-live-pick', 'data-live-stop', 'data-live-stop-state', 'data-live-word', 'data-live-word-line', 'data-trip-post-section'], 'its hooks are what they were'); // SHOWALL-01 (2026-12-09): a day's items, every one of them now — a row not yet recorded drawn, marked planned — bring the journal's two hooks, data-live-word and data-live-word-line, to this made-up stop's page, which drew no item until then (only those whose row held a record) // DAYS-03 (2026-12-07): data-live-row, a day row card's, left with the cards
  assert.equal(count(withPhoto, 'data-trip-post-section="photo"'), 0, 'the typed page’s photo hook is not drawn');
  // the prop: required
  const view = code(VIEW);
  assert.ok(view.includes('export default function LiveStopView({ stop, readAt, around, image, summary, own, reels }: {') && /\n  image: WasHereImage \| null;\n +\n  summary: PublishedSummary;\n +\n  own: LiveStopOwn \| null; reels: StopReel\[\]; *\n\}\) \{/.test(view), 'required: `image`, an image of the rows’ own type or null'); // REELS-01 (2026-12-22): and `reels`, the stop's reel series, on `own`'s line — `({ stop, readAt, around, image, summary, own }: {` and `own: LiveStopOwn | null;` last until then // PASTLIVE-01 (2026-12-08): a typed stop's own parts after the summaries — its doc, then `own: LiveStopOwn | null;`; `({ stop, readAt, around, image, summary }: {` and `summary: PublishedSummary;` last until then // MYWORDS-01 (2026-12-08): the published days' prop left — `({ stop, readAt, around, image, summary, journal }: {` and its doc, then `journal: PublishedDays;`, after the summaries' until then // DAYS-03 (2026-12-07): the published days' prop, required, stands after the summaries' — its doc, then `journal: PublishedDays;`; `({ stop, readAt, around, image, summary }: {` and `  summary: PublishedSummary;\n}) {` until then // SUMMARY-02 (2026-12-06): the published summaries' prop, required, stands after it — its doc, then `summary: PublishedSummary;`; `({ stop, readAt, around, image }: {` and `  image: WasHereImage | null;\n}) {` until then
  assert.doesNotMatch(view, /image\?:|image = /, 'never optional, never defaulted');
  assert.ok(view.includes('{image !== null && (\n            <figure className="ts-post-photo">') && view.includes('<img src={image.src} alt={image.alt} className="ts-post-photo__img" />') && view.includes('<figcaption className="ts-post-photo__credit">{image.credit}</figcaption>'));
  // the page: resolved where the stop is found, by the found stop's own id; handed on
  const page = code(PAGE);
  assert.equal(count(page, 'const stop = read.stops[at]; const images = stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES); return { stop, readAt: read.readAt, around: liveStopsAround(WAS_HERE, read.stops, at), image: Object.keys(images).includes(stop.id) ? images[stop.id] : null, summary: Object.keys(read.summaries).includes(stop.id) ? read.summaries[stop.id] : { why: null, focus: null, life: null }, own: ownOf(stop.id), reels: Object.keys(read.reels).includes(stop.id) ? read.reels[stop.id] : [], footer: await frontDoorLiveOf(async () => read) };'), 1, 'the entry the record holds under the found stop’s id — its own key, never a name every object answers to — or null'); // REELS-01 (2026-12-22): and the found stop's reel series — the entry under its own id, or an empty list — before the footer's read; '… own: ownOf(stop.id), footer: …' until then // FOOTER-03 (2026-12-09): and the footer's read after its own parts, over the read already made — `own: ownOf(stop.id) };` closed it until then. PASTLIVE-01 (2026-12-08): the one map, stopImagesOf — a typed row's photo or a LIVE_STOP_IMAGES entry — and the typed stop's own parts after the summaries; `image: Object.keys(LIVE_STOP_IMAGES).includes(stop.id) ? LIVE_STOP_IMAGES[stop.id] : null` and `… life: null } };` until then // MYWORDS-01 (2026-12-08): no published days after the summaries — `…, journal: Object.keys(read.days).includes(stop.id) ? read.days[stop.id] : { days: [], weeks: [] } };` until then // DAYS-03 (2026-12-07): and its published days after the summaries, or two empty lists — `… life: null } };` until then
  assert.equal(count(page, '<LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} reels={live.reels} />'), 1, 'and handed to the view'); // REELS-01 (2026-12-22): the one mount hands the stop's reel series too — '… own={live.own} />' until then // PASTLIVE-01 (2026-12-08): the one mount, every id's, its own parts with it — `{live !== null && <LiveStopView … summary={live.summary} />}` until then // MYWORDS-01 (2026-12-08): no published days — ` journal={live.journal} />}` until then // DAYS-03 (2026-12-07): and its published days — `summary={live.summary} />}` until then // SUMMARY-02 (2026-12-06): the stop's published summaries are found and handed on beside it (the line before ends `, summary: …`); `image={live.image} />}` and `: null };` until then
  assert.equal(count(page, 'LIVE_STOP_IMAGES'), 2, 'named twice: its import, and the one map\'s making'); // PASTLIVE-01 (2026-12-08): 2 — stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES); 3, 'named three times: its import, and the two of the lookup', until then
  assert.equal(page.split('\n').length - 1, 101, 'the page keeps its 101 lines'); // PASTLIVE-01 (2026-12-08): 101 — one kind of trip page; 112, 'the page keeps its 112 lines', until then
  assert.match(comments(PAGE), /HOME-LIVE-01 \(2026-12-05\): where the stop is found, its photo is resolved too — PASTLIVE-01 \(2026-12-08\): the entry stopImagesOf \(src\/lib\/wasHere\.ts\) holds under the FOUND stop's own id/); // PASTLIVE-01 (2026-12-08): /… — the entry src\/lib\/wasHere\.ts LIVE_STOP_IMAGES holds under the FOUND stop's own id/ until then
});

// ══ PART 2 — THE FRONT DOOR'S READ ═══════════════════════════════════════════

const CARDS = 'src/lib/liveStopCards.ts';
const DOOR = 'src/lib/liveStopsFrontDoor.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const HOME = 'src/app/page.tsx';
const ABOUT = 'src/app/about/page.tsx';
const MIDDLEWARE = 'src/middleware.ts';
const GUEST = 'src/components/landing/GuestLanding.tsx';
const LANDING = 'src/components/landing/Landing.tsx';
const SECTION = 'src/components/landing/WasHereSection.tsx';
/** HOME-LIVE-02's ten (2026-12-06), in the order a card holds them — rule 4's twelve and BLOG-LIVE-01b's four, sixteen, until then. */
const EIGHT = ['id', 'number', 'place', 'from', 'to', 'state', 'costs', 'image']; // HOME-LIVE-03 (2026-12-09): the eight — TEN, budgetCents and spentCents after state, until then // HOME-LIVE-02 (2026-12-06): the stay's, ground's and flight's eight facts gave way to the stop's spent and its costs; SIXTEEN until then
const PORT_LARK_ID = 'port-lark-2027-03';
/** A made-up photo for the made-up stop. */
const HARBOR: WasHereImage = { src: '/was-here/port-lark-2027-03.webp', alt: 'A made-up harbor at night', credit: CREDIT };
/** A second stay, after the first: no region, no vendor, no budget, no flight. */
const LODGE: Plan = { id: 'lodge', kind: 'Flats Lodge', account: '9200', day: TO, start: '15:00', minutes: null, dollars: null, covers: [TO, '2027-03-16'], place: SALT_FLATS };

/** Held by the build's type pass, both ways: a card's place and its state are the reader's own types (the cards' leaf types them by shape). */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const PLACE_IS_THE_READERS: Same<LiveStopCard['place'], LiveStopPlace> = true;
const STATE_IS_THE_READERS: Same<LiveStopCard['state'], LiveStopState> = true;

/** What console.error was handed while `run` ran — and the real one put back, whatever happened. */
async function logged<T>(run: () => Promise<T>): Promise<{ got: T; errors: unknown[][] }> {
  const errors: unknown[][] = [];
  const real = console.error;
  console.error = (...args: unknown[]): void => { errors.push(args); };
  try {
    return { got: await run(), errors };
  } finally {
    console.error = real;
  }
}
const loaded = (file: string): boolean => Object.keys(require.cache).some((name) => name.split('\\').join('/').endsWith(file));

test('P2-H1 the cards’ facts: a card’s keys are exactly the eight (HOME-LIVE-03, 2026-12-09 — the ten until then; HOME-LIVE-02, 2026-12-06 — sixteen before that), its place a new object of three; its costs three lines — the stay, every ground transport row, the first flight row — each its budgets summed and what it paid summed, no vendor (HOME-LIVE-03: its spent the stop’s, and its costs one entry per cost row in the stop’s order — its category, its type, its budget and what it paid — until then); a null budget stays null; an id with no photo, or with one only a prototype answers for, has none; nothing of a day row, a tag, a why or another cost row is in a card; the stops’ order kept; a stop with no stay row is thrown by name; the leaf is pure', async () => { // HOME-LIVE-02 (2026-12-06): the stay's, ground's and first flight's figures, words and vendors until then
  assert.ok(PLACE_IS_THE_READERS && STATE_IS_THE_READERS, 'a card’s place and state are the reader’s own types');
  const answer = await liveOf(TRIP);
  const stop = onlyStop(answer);
  const cards = liveStopCardsOf(answer.stops, { [PORT_LARK_ID]: HARBOR });
  assert.equal(cards.length, 1);
  const card = cards[0];
  assert.deepEqual(Object.keys(card), EIGHT, 'exactly the eight, in order'); // HOME-LIVE-03 (2026-12-09): eight; ten until then // BLOG-LIVE-01b (2026-12-06): sixteen; TWELVE until then // HOME-LIVE-02 (2026-12-06): ten; sixteen until then
  assert.deepEqual(Object.keys(card.place), ['city', 'region', 'country']);
  assert.deepEqual(card, {
    id: PORT_LARK_ID, number: 1, place: PLACE, // PASTLIVE-01 (2026-12-08): 1 — its place among the stops; TYPED.length + 1, after the typed log, until then
    from: FROM, to: TO, state: 'next',
    costs: { stay: { budgetCents: 36000, actualCents: null }, ground: { budgetCents: 1500, actualCents: null }, flightIn: { budgetCents: 42000, actualCents: null } }, image: HARBOR, // HOME-LIVE-03 (2026-12-09): nothing went yet — no actual on a line; the stay, ground transport (the shuttle) and the flight in, each its budget; the pass on none. budgetCents: dollars(TRIP), spentCents: null, and a cost each by its category and its type — Trip Flights/Flight 42000, Trip Lodging/Harbor Hostel 36000, Trip Outings/Reef Pass 6000, Trip Rides/Harbor Shuttle 1500 — until then // HOME-LIVE-02 (2026-12-06): nothing went yet: no spent, no actual; each cost row by its category and its type, in the stop's order. The stay's, ground's and flight's figures, words and names until then
  });
  assert.notEqual(card.place, stop.place, 'its place is a new object — the stop’s own is not handed on');
  assert.equal(card.image, HARBOR, 'the photo is the record’s own entry');
  assert.deepEqual(JSON.parse(JSON.stringify(cards)), cards, 'wire-shaped: what a server page hands a client component');
  // nothing else of a stop or a row: the day rows' vendors, a tag, a why, the booked-via, the items, the other cost rows — all in the stop, none in its card
  const wire = JSON.stringify(cards);
  const whole = JSON.stringify(answer.stops);
  for (const held of ['Blue Gull Noodles', 'Tin Roof Bar', 'made.up_harborhostel', 'made.up_bluegull', 'a bunk by the harbor wall', 'closest bowl to the ferry', 'Farefinch', 'three days of the reef', 'Brunch', 'Night Out', '"days"', '"rows"', 'Reef Pass', 'Harbor Shuttle', 'spentCents']) { // HOME-LIVE-03 (2026-12-09): Reef Pass and Harbor Shuttle (two cost rows' types) and spentCents held off the card again — no type and no spent on it now; costs is a fact's name still // HOME-LIVE-02 (2026-12-06): Reef Pass and Harbor Shuttle are cost rows' types, and costs and spentCents two of the ten facts' names — each on the card by design now; held off it until then
    assert.ok(whole.includes(held), `(the stop holds ${held})`);
    assert.ok(!wire.includes(held), `${held} is nowhere in the cards`);
  }
  // an id with no photo — and a name only a prototype answers for is no photo either
  assert.equal(liveStopCardsOf(answer.stops, {})[0].image, null, 'no entry: null');
  assert.equal(liveStopCardsOf(answer.stops, LIVE_STOP_IMAGES)[0].image, null, 'the made-up stop holds no entry in the real record');
  assert.equal(liveStopCardsOf(answer.stops, Object.create({ [PORT_LARK_ID]: HARBOR }) as Record<string, WasHereImage>)[0].image, null, 'an inherited key is no entry');
  assert.equal(liveStopCardsOf([{ ...stop, id: 'constructor' }], {})[0].image, null, 'nor a name every object answers to');
  // no flight
  const noFlight = liveStopCardsOf((await liveOf(TRIP.filter((plan) => plan !== FLIGHT))).stops, {})[0];
  assert.deepEqual(noFlight.costs.flightIn, { budgetCents: null, actualCents: null }, 'a stop with no flight: the flight in’s line holds no amount — null, never 0'); // HOME-LIVE-03 (2026-12-09): noFlight.costs.map((cost) => cost.type), ['Harbor Hostel', 'Reef Pass', 'Harbor Shuttle'], 'a stop with no flight: no flight among its costs', until then // HOME-LIVE-02 (2026-12-06): the flight's two facts, null, until then
  assert.deepEqual(noFlight.costs.stay, { budgetCents: 36000, actualCents: null }); // HOME-LIVE-03 (2026-12-09): [noFlight.costs[0], noFlight.budgetCents] — [{ category: 'Trip Lodging', type: 'Harbor Hostel', budgetCents: 36000, actualCents: null }, dollars(TRIP) - 42000] — until then // HOME-LIVE-02 (2026-12-06): the stay's figure and name until then
  // two flights: the flight in is the first, alone — the trip page's own flight in (src/lib/liveStops.ts fourOf) // HOME-LIVE-03 (2026-12-09): each its own line on the card, in the stop's order, until then // HOME-LIVE-02 (2026-12-06): the first alone until then
  const twoFlights = liveStopCardsOf((await liveOf([...TRIP, { ...FLIGHT, id: 'flight-2', day: FROM, dollars: 77, vendor: { name: 'Gull Wings' } }])).stops, {})[0];
  assert.deepEqual(twoFlights.costs.flightIn, { budgetCents: 42000, actualCents: null }, 'the first flight’s alone — the second on no line'); // HOME-LIVE-03 (2026-12-09): twoFlights.costs.filter((cost) => cost.category === 'Trip Flights').map((cost) => [cost.type, cost.budgetCents]), [['Flight', 42000], ['Flight', 7700]], 'each flight its own entry, in the stop’s order', until then // HOME-LIVE-02 (2026-12-06): the first flight's figure and vendor until then
  // a flight with no budget and no vendor is still the flight in: its line's budget null, never 0 // HOME-LIVE-03 (2026-12-09): 'still a cost row: its budget null' — its own entry — until then // HOME-LIVE-02 (2026-12-06): nulls of its own until then
  const bareFlight = liveStopCardsOf((await liveOf([{ ...FLIGHT, dollars: null, vendor: undefined }, ...TRIP.filter((plan) => plan !== FLIGHT)])).stops, {})[0];
  assert.deepEqual(bareFlight.costs.flightIn, { budgetCents: null, actualCents: null }); // HOME-LIVE-03 (2026-12-09): bareFlight.costs[0], { category: 'Trip Flights', type: 'Flight', budgetCents: null, actualCents: null }, until then // HOME-LIVE-02 (2026-12-06): its figure and name, null, until then
  // a null budget, a stay with no vendor: said as null, never 0 and never a word
  const bare = liveStopCardsOf((await liveOf([{ ...STAY, dollars: null, vendor: undefined }])).stops, {})[0];
  assert.deepEqual([bare.costs, bare.image], [{ stay: { budgetCents: null, actualCents: null }, ground: { budgetCents: null, actualCents: null }, flightIn: { budgetCents: null, actualCents: null } }, null]); // HOME-LIVE-03 (2026-12-09): [bare.budgetCents, bare.spentCents, bare.costs, bare.image], [null, null, [{ category: 'Trip Lodging', type: 'Harbor Hostel', budgetCents: null, actualCents: null }], null], until then // HOME-LIVE-02 (2026-12-06): the stay's and flight's facts until then
  // two stops: the stops' order, each its own number, a place with no region
  const two = liveStopCardsOf((await liveOf([...TRIP, LODGE])).stops, { [PORT_LARK_ID]: HARBOR });
  assert.deepEqual(two.map((c) => [c.id, c.number, c.place.city, c.place.region, c.place.country, c.from, c.to, c.image === null]), [
    [PORT_LARK_ID, 1, 'Port Lark', 'Gull Coast', 'Lowland', FROM, TO, false], // PASTLIVE-01 (2026-12-08): 1 and 2 — their places among the stops; 3 and 4, after the typed log, until then
    ['salt-flats-2027-03', 2, 'Salt Flats', null, 'Lowland', TO, '2027-03-16', true],
  ]);
  assert.deepEqual(liveStopCardsOf([], {}), [], 'no stop, no card');
  // each state is the stop's own
  for (const [today, state] of [['2027-03-01', 'next'], ['2027-03-06', 'now'], ['2027-03-20', 'past']] as const) assert.equal(liveStopCardsOf((await liveOf(TRIP, today)).stops, {})[0].state, state);
  // a stop with no stay row among its cost rows: the reader's error, thrown here by name
  assert.throws(() => liveStopCardsOf([{ ...stop, costs: stop.costs.filter((cost) => cost.role !== 'stay') }], {}), { message: `liveStopCardsOf: the stop "${PORT_LARK_ID}" holds no stay row among its cost rows` });
  // the stops are not changed by it
  assert.deepEqual(JSON.stringify((await liveOf(TRIP)).stops), whole);
  // the leaf: pure — one import, a type; no clock, no env, no fetch; a card built key by key
  const leaf = code(CARDS);
  assert.deepEqual([...leaf.matchAll(/^import .*$/gm)].map((m) => m[0]), ["import type { WasHereImage } from './wasHere';"], 'one import: a type of the trip log’s leaf');
  assert.equal(count(leaf, 'import'), 1);
  assert.doesNotMatch(leaf, /new Date\(|Date\.now\(|process\.env|\bfetch\s*\(|prisma|\brequire\(|['"]use (client|server)['"]|\.\.\.stop\b|\.\.\.cost\b|\.\.\.stay\b/, 'no clock, no env, no fetch, no client — and no stop or row spread into a card');
  assert.ok(leaf.includes('export type FrontDoorLive = { read: true; cards: LiveStopCard[] } | { read: false };'), 'what the front door is handed, typed in the pure leaf');
  assert.ok(leaf.includes('image: Object.keys(images).includes(stop.id) ? images[stop.id] : null,'), 'the photo by the stop’s own id, as an own key');
  assert.match(comments(CARDS), /HOME-LIVE-01 \(Alex, 2026-12-05\) — THE CARDS' FACTS/);
});

test('P2-H2 the one catch: the loader’s answer is handed over as cards — no stop is a read too; a loader that throws, at once or later, an Error or not, gives { read: false } and ONE console.error holding what was thrown; so does a stop no card can be made of; nothing is logged when nothing is thrown; loadFrontDoorLive takes nothing, reaches the loader on demand and names nothing of a request', async () => {
  assert.ok(loaded('/src/lib/liveStopsFrontDoor.ts') && !loaded('/src/lib/liveStopsLoad.ts'), 'this file runs the front door’s module, and that has not loaded the loader: no test here reaches a database');
  const answer = await liveOf(TRIP);
  const handed = await logged(() => frontDoorLiveOf(async () => answer));
  assert.deepEqual(handed.got, { read: true, cards: liveStopCardsOf(answer.stops, LIVE_STOP_IMAGES) }, 'the loader’s answer, as cards — the photos from the trip log’s own record');
  assert.ok(handed.got.read && handed.got.cards.length === 1 && handed.got.cards[0].id === PORT_LARK_ID && handed.got.cards[0].image === null);
  assert.deepEqual(handed.errors, [], 'nothing thrown, nothing logged');
  // no live stop is a read: an empty list, and not a failure
  const none = await logged(() => frontDoorLiveOf(async () => ({ stops: [] })));
  assert.deepEqual([none.got, none.errors], [{ read: true, cards: [] }, []]);
  // a loader that throws
  const closed = new Error('the made-up sheet is closed');
  const throwers: [what: string, load: () => Promise<{ stops: [] }>, thrown: unknown][] = [
    ['a loader that rejects', async () => { throw closed; }, closed],
    ['a loader that throws before it returns a promise', () => { throw closed; }, closed],
    ['a loader that rejects with something that is no Error', () => Promise.reject('closed'), 'closed'],
    ['a loader that rejects with nothing', () => Promise.reject(undefined), undefined],
  ];
  for (const [what, load, thrown] of throwers) {
    const failed = await logged(() => frontDoorLiveOf(load));
    assert.deepEqual(failed.got, { read: false }, `${what}: { read: false } — and no card`);
    assert.equal(failed.errors.length, 1, `${what}: logged once`);
    assert.deepEqual(failed.errors[0].length, 2, `${what}: the words, then what was thrown`);
    assert.equal(failed.errors[0][0], 'front door: the live stops could not be read —');
    assert.equal(failed.errors[0][1], thrown, `${what}: the thrown thing itself, not a copy and not its message alone`);
  }
  // a stop no card can be made of: the same catch, the same words on the page
  const stop = onlyStop(answer);
  const noStay = await logged(() => frontDoorLiveOf(async () => ({ stops: [{ ...stop, costs: [] }] })));
  assert.deepEqual(noStay.got, { read: false });
  assert.ok(noStay.errors.length === 1 && noStay.errors[0][1] instanceof Error && noStay.errors[0][1].message === `liveStopCardsOf: the stop "${PORT_LARK_ID}" holds no stay row among its cost rows`);
  // the answer is never a card of this file's making: read false holds no cards at all
  assert.deepEqual(Object.keys(noStay.got), ['read']);
  assert.ok(!loaded('/src/lib/liveStopsLoad.ts'), 'and still the loader was never loaded');
  // the source: one try, one catch, logged before it answers; the loader on demand, inside what the try awaits; no parameter
  const door = code(DOOR);
  assert.equal(loadFrontDoorLive.length, 0, 'loadFrontDoorLive takes nothing');
  assert.ok(door.includes('export function loadFrontDoorLive(): Promise<FrontDoorLive> {\n  return frontDoorLiveOf(async () => (await import(\'./liveStopsLoad\')).loadLiveStops());\n}'), 'no parameter; the one loader, imported on demand inside the read');
  assert.ok(door.replace(/ +$/gm, '').includes("  try {\n    const answer = await load();\n    return { read: true, cards: liveStopCardsOf(answer.stops, stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES)) };\n  } catch (error) {\n    console.error('front door: the live stops could not be read —', error);\n    return { read: false };\n  }"), 'the whole of the work inside the one try; the catch logs the error, then answers { read: false }'); // PASTLIVE-01 (2026-12-08): every stop's photo by its id through stopImagesOf, its note at the line's end set aside; `liveStopCardsOf(answer.stops, LIVE_STOP_IMAGES)` until then
  assert.deepEqual([count(door, 'try {'), (door.match(/\bcatch\b/g) ?? []).length, count(door, 'console.error('), count(door, 'loadLiveStops'), count(door, 'import('), count(door, 'export ')], [1, 1, 1, 1, 1, 2], 'one try, one catch, one log, the loader named once in one dynamic import, two exports');
  assert.deepEqual([...door.matchAll(/^import .* from '([^']+)'; *$/gm)].map((m) => m[1]), ['./wasHere', './liveStopCards', './liveStops'], 'its declared imports: the photos’ record, the cards’ facts, a type of the reader’s'); // PASTLIVE-01 (2026-12-08): the first line's note at its end set aside (' *'); /^import .* from '([^']+)';$/gm until then
  assert.ok(door.includes("import type { LiveStopsAnswer } from './liveStops';") && !/from\s*['"][^'"]*liveStopsLoad['"]/.test(door), 'the reader’s by type alone; no import declaration names the loader');
  assert.doesNotMatch(door, /\bcookies\b|\bheaders\b|\bsearchParams\b|\bparams\b|NextRequest|process\.env|prisma|\bfetch\s*\(|['"]next\//, 'nothing of a request, no env, no client, nothing of next');
  assert.match(comments(DOOR), /HARD GATE 2 \(Alex, 2026-12-05\) — "THE ONE CATCH — FALLBACK LOGIC, RULED\."/);
  assert.match(comments(DOOR), /never silent, never a made-up card\./);
  // the loader itself is as SUMMARY-02 left it: it takes nothing and catches nothing — SUMMARY-02 (2026-12-06): its answer is the live stops and their published summaries, `Promise<LiveStopsLoaded>`; as BLOG-LIVE-01 left it, `Promise<LiveStopsAnswer>`, until then
  assert.match(code(LOAD), /export function loadLiveStops\(\): Promise<LiveStopsLoaded> \{\s*return kept\(\);\s*\}/);
  assert.doesNotMatch(code(LOAD), /\bcatch\b|\btry\b/);
});

test('P2-H3 the two pages and the prop: `/` awaits the read beside the day, after every signed-in or ?tab= arrival has returned or been sent on, and hands it to the guest landing; /about awaits it beside its day and hands it to Our Story; each reaches the read by loadFrontDoorLive alone and names no client; the prop is required at every step, never optional and never defaulted; the three rulings are re-said where they stood, dated; no line moved', () => {
  const home = code(HOME);
  const homeLines = home.split('\n');
  assert.equal(homeLines.length - 1, 134, 'the home page keeps its 134 lines');
  assert.ok(homeLines[9].startsWith("import GuestLanding from '@/components/landing/GuestLanding'; import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';"), 'the import rides the guest landing’s line');
  assert.equal(homeLines[131].trimEnd(), '  const today = new Date().toISOString().slice(0, 10); const live = await loadFrontDoorLive();', 'the read, beside the day (:132)');
  assert.equal(homeLines[132], '  return <GuestLanding offerAvailability={offerAvailability} today={today} live={live} />;', 'handed on (:133)');
  // on the guest's branch alone: every other arrival has returned or been sent on above the read
  const at = (needle: string): number => { assert.equal(count(home, needle), 1, `${needle}: once`); return home.indexOf(needle); };
  const order = [at("if (params.tab === 'compliance') return <HomeClient offerAvailability={offerAvailability} />;"), at("redirect(typeof params.tab === 'string' ? (TAB_TO_PATH[params.tab] ?? '/') : '/');"), at('if (params[PUBLIC_HOME_PARAM] === undefined && (await isVerifiedAuthed())) {'), at('redirect(qs === \'\' ? SIGNED_IN_HOME : `${SIGNED_IN_HOME}?${qs}`);'), at('const live = await loadFrontDoorLive();'), at('return <GuestLanding ')]; // FRAME-01 (2026-12-29): re-pointed — the signed-in redirect asks first whether the address asks for the public page (src/lib/shellFrame.ts PUBLIC_HOME_PARAM); `if (await isVerifiedAuthed()) {` until then
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'the ?tab= render, the ?tab= redirect, the signed-in redirect — then the read, then the guest landing');
  assert.equal(home.slice(order[3], order[4]).split('\n  }\n').length - 1, 1, 'the signed-in block closes between its redirect and the read: the read is not inside it');
  assert.equal(count(home, 'loadFrontDoorLive'), 2, 'named twice: its import and its one call');
  // /about
  const about = code(ABOUT);
  const aboutLines = about.split('\n');
  assert.equal(aboutLines.length - 1, 55, '/about’s page keeps its 55 lines');
  assert.equal(aboutLines[7], "import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';", 'its import, on a line of its own under the others');
  assert.deepEqual([aboutLines[42], aboutLines[43], aboutLines[49]], ['export default async function AboutPage() {', '  const today = new Date().toISOString().slice(0, 10); const live = await loadFrontDoorLive();', '        <WasHereSection today={today} live={live} />'], 'async; the read beside its day (:44); handed to Our Story (:50)');
  assert.equal(count(about, 'loadFrontDoorLive'), 2);
  for (const [file, src] of [[HOME, home], [ABOUT, about]] as const) {
    assert.doesNotMatch(src, /prisma|loadLiveStops|liveStopsLoad|liveStopsRead|readLiveStops|liveStopCards|LIVE_STOP_IMAGES|unstable_cache/i, `${file}: no client, and nothing of the read but loadFrontDoorLive`);
    assert.equal((src.match(/\bloadFrontDoorLive\(\)/g) ?? []).length, 1, `${file}: called once, with nothing`);
  }
  assert.doesNotMatch(about, /\bcookies\(|\bheaders\(|searchParams|process\.env/, '/about still reads nothing of a request');
  // the prop, all the way down: required at every step
  const guest = code(GUEST);
  const landing = code(LANDING);
  const section = code(SECTION);
  assert.deepEqual([guest.split('\n').length - 1, landing.split('\n').length - 1], [143, 815], 'the two landings keep their lines');
  assert.ok(guest.includes('export default function GuestLanding({ offerAvailability, today, live }: {') && /\n {2}today: string; +live: FrontDoorLive;\n\}\) \{\n/.test(guest) && guest.includes('      <FrontPage\n        today={today} live={live} fonts={FRONT_FONTS}\n'), 'GuestLanding: taken, typed, handed to the Landing'); // FRONT-PAGE-01 (2026-12-28): re-pointed — handed to the guest home page, with its two faces; to the Landing until then
  assert.ok(/\n {2}today: string; +live: FrontDoorLive;\n\}\n/.test(landing) && landing.includes('export default function Landing({ onRequireAuth, onRequireLogin, today, live }: Props) {') && count(landing, '      <WasHereSection today={today} live={live} />\n') === 1, 'Landing: in its Props, taken, handed to Our Story — its one mount');
  assert.ok(section.replace(/ +$/gm, '').includes('export function WasHereView({ today, live }: { today: string; live: FrontDoorLive }) {\n  const rowRef = useRef<HTMLDivElement>(null);'), 'WasHereView: `live` in its props, required'); // PASTLIVE-01 (2026-12-08): { today, live } alone — the typed rows and their costs were taken too until then; its note at the line's end set aside
  assert.ok(/export default function WasHereSection\(\{ today, live \}: \{ today: string; live: FrontDoorLive \}\) \{\n {2}return <WasHereView today=\{today\} live=\{live\} \/>;\n\}/.test(section), 'WasHereSection: taken and handed to the view'); // PASTLIVE-01 (2026-12-08): `rows={WAS_HERE} costs={TRIP_COSTS}` handed beside it until then
  for (const [file, src] of [[GUEST, guest], [LANDING, landing], [SECTION, section]] as const) {
    assert.doesNotMatch(src, /\blive\?\s*:|\blive\s*=\s*[^{=]|live \?\?|live \|\|/, `${file}: never optional, never defaulted`);
    assert.equal(count(src, file === SECTION ? "import type { FrontDoorLive, LiveStopCard } from '@/lib/liveStopCards';" : "import type { FrontDoorLive } from '@/lib/liveStopCards';"), 1, `${file}: the prop’s type${file === SECTION ? ' and a card’s' : ''}, by type alone, from the pure leaf`);
    assert.doesNotMatch(src, /liveStopsFrontDoor|loadFrontDoorLive|liveStopsLoad|loadLiveStops|prisma/, `${file}: a client component reads nothing — it is handed the cards`);
  }
  // HARD GATE 3: the rulings, re-said where they stood, dated
  const said = (file: string): string => comments(file).replace(/^\s*(\*|\/\/)/gm, ' ').replace(/\s+/g, ' ');
  assert.ok(said(HOME).includes('HOME-LIVE-01 (Alex, 2026-12-05) — WHAT A GUEST’S RENDER READS CHANGED. Until then it read no database: the env presence above, and the clock. Now a guest’s render — and a guest’s alone:'), '`/`’s header, on what a guest’s render reads');
  assert.ok(said(HOME).includes('also READS THE DATABASE, for the live stops Our Story lists after the typed ones: the owner’s own Time sheet rows, through loadFrontDoorLive (src/lib/liveStopsFrontDoor.ts) and nothing else'));
  assert.ok(said(ABOUT).includes('HOME-LIVE-01 (Alex, 2026-12-05) — THE RULING ON WHAT THIS PAGE READS CHANGED. Until then the list above said "no database read, no env read" of the whole page, and "The one thing it reads is the server\'s clock". Now the page READS THE DATABASE, in one place:'), '/about’s header: "no database read", re-said');
  assert.ok(!said(ABOUT).includes('no fetch, no paid call, no database read, no env read, no session read'), 'and the old list is gone from it');
  const mw = comments(MIDDLEWARE).split('\n');
  assert.equal(mw.length - 1, 312, 'the middleware keeps its 312 lines');
  assert.equal(code(MIDDLEWARE).split('\n')[112], "  '/about',", "'/about' stands on :113");
  assert.ok(mw[110].includes('since HOME-LIVE-01 (Alex, 2026-12-05), the front door\'s read (src/lib/liveStopsFrontDoor.ts), which is no pure leaf. THE RULING CHANGED THAT DAY: until then the list above also said "no database read, no env read", and the page read nothing but the clock. Now /about READS THE DATABASE, in one place:'), 'the note above \'/about\', re-said on its own lines');
  assert.ok(!mw.slice(104, 112).join(' ').includes('no paid API, no database read, no env read, no session read'), 'and its old list is gone');
});

/** Every .ts / .tsx file under src that is no test, with its code — the list the build's law reads. */
function lawFiles(dir = 'src'): { file: string; src: string }[] {
  return readdirSync(resolve(ROOT, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' || name === 'node_modules' ? [] : lawFiles(rel);
    return /\.tsx?$/.test(name) ? [{ file: rel, src: code(rel) }] : [];
  });
}

test('P2-H4 the front door law: the last of the script’s laws, on the map law’s closing line (11,254 lines kept) and above the second gate; its own code, run over the tree as it stands, says nothing — and over each hand-made break refuses by name; the trip log law still holds one mount in Landing.tsx, and /about’s as it is typed now', () => {
  const lines = code(LAW).split('\n');
  assert.equal(lines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const line = lines[11242].trimEnd();
  assert.ok(line.startsWith("}); { const before = violations.length; const FD = 'src/lib/liveStopsFrontDoor.ts'; const FC = 'src/lib/liveStopCards.ts'; const FL = 'src/lib/liveStopsLoad.ts'; const FM = 'src/app/my-trip/[id]/page.tsx'; const FH = 'src/app/page.tsx'; const FA = 'src/app/about/page.tsx';"), 'on line 11,243, behind the map law’s closing');
  assert.ok(line.endsWith('` : `✖ The front door law FAILED — ${violations.length - before} violation(s).`); }'), 'a block, closed on its line');
  assert.equal(lines[11232], "lawGuard('The map law', () => {", 'the map law opens where it opened');
  assert.equal(lines.slice(11244).filter((l) => l.includes('violations.push(')).length, 0, 'no law pushes a violation after it: the last of the script’s laws'); // LOOKUP-EXACT-01 (2026-12-24): read from :11245 on — lines.slice(11243) until then; :11244, blank until then, holds the exact lookup clause
  assert.ok(lines[11243].startsWith('{ const before = violations.length; const exactFail = ') && comments(LAW).split('\n')[11243].includes('THE EXACT LOOKUP (LOOKUP-EXACT-01, Alex, 2026-12-24)'), ':11244 is the exact lookup clause'); // LOOKUP-EXACT-01 (2026-12-24): a second check
  assert.ok(lines[11249] === 'if (violations.length > raised) {' && lines[11253] === '}', 'and the second gate stands below it, where it stood');
  assert.equal(count(lines[11242], "'") % 2, 0, 'its single quotes pair (the activity law blanks quoted spans over the law’s code)');
  assert.match(comments(LAW), /THE FRONT DOOR’S LIVE STOPS \(HOME-LIVE-01, Alex, 2026-12-05\) — the last of the script’s laws, on the map law’s closing line/);
  // the trip log law's mount checks: Landing's by its opening words, as it was; /about's as the mount is typed now
  assert.equal(lines[727], "  const logMounts = (codeOf('src/components/landing/Landing.tsx').match(/<WasHereSection today=\\{today\\}/g) ?? []).length;", 'the landing’s mount check, as it was');
  assert.equal((code(LANDING).match(/<WasHereSection today=\{today\}/g) ?? []).length, 1, 'and it still counts one mount in Landing.tsx');
  assert.ok(lines[728].includes('const aboutMounts = (about.match(/<WasHereSection today=\\{today\\} live=\\{live\\} \\/>/g) ?? []).length;'), '/about’s mount, counted as it is typed now');
  assert.match(comments(LAW).split('\n')[728], /HOME-LIVE-01 \(Alex, 2026-12-05\): the mount the clause counts is <WasHereSection today=\{today\} live=\{live\} \/> now/);
  // its own code, run
  const compiled = ts.transpileModule(line.slice('}); '.length), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  type Files = readonly { file: string; src: string }[];
  const run = (files: Files): { violations: string[]; said: string[] } => {
    const violations: string[] = [];
    const said: string[] = [];
    new Function('violations', 'srcFiles', 'console', compiled)(violations, files, { log: (words: string): void => { said.push(words); } });
    return { violations, said };
  };
  const tree = lawFiles();
  const FM = 'src/app/my-trip/[id]/page.tsx';
  const VIEW_FILE = 'src/components/trip/LiveStopView.tsx';
  const srcOf = (file: string): string => { const held = tree.find((f) => f.file === file); if (held === undefined) return assert.fail(`${file} is under src`); return held.src; };
  const swap = (file: string, change: (src: string) => string): Files => { const was = srcOf(file); const now = change(was); assert.notEqual(now, was, `(the break changes ${file})`); return tree.map((f) => (f.file === file ? { file, src: now } : f)); };
  const plus = (file: string, src: string): Files => { assert.ok(!tree.some((f) => f.file === file), `(${file} is a made-up file)`); return [...tree, { file, src }]; };
  const minus = (file: string): Files => { srcOf(file); return tree.filter((f) => f.file !== file); };
  const clean = run(tree);
  assert.deepEqual(clean.violations, [], 'of the tree as it stands the clause says nothing');
  assert.equal(clean.said.length, 1);
  assert.equal(clean.said[0], `✔ The front door law passed — the front door’s live stops are read in one place: ${DOOR} is the only file under src beside the loader, the live stop page, the guests’ route (src/app/api/operations/hosted-events/guests/route.ts — by ruling, HOST-05b 2026-12-19) and the read of who is going (src/lib/operations/eventPeopleRead.ts — by ruling, EVENTGUESTS-01 2026-12-24: each of the two asks the kept answer whether a trip page hands an event, and answers nothing of a row) that names loadLiveStops, and the only one of the 9 live stop files that holds a catch — one; ${CARDS} imports no prisma, no next and no react; the seven pages (${HOME}, ${ABOUT}, src/app/pricing/page.tsx, src/app/how-it-works/page.tsx, src/app/financial-software/page.tsx, src/app/professional-services/page.tsx, src/app/modules/[pillar]/page.tsx) name no prisma and reach the read through loadFrontDoorLive alone, once each, and no eighth file names it; frontDoorLiveOf is named by ${DOOR} and ${FM} alone — the trip page’s footer drawn from its own read (FOOTER-03, Alex 2026-12-09: the footer’s Our Story on every page that mounts it; two pages until then) (HOME-LIVE-01).`); // EVENTGUESTS-01 (2026-12-24): and the read of who is going, a fifth namer, by ruling — the guests’ route the last named until then // HOST-05b (2026-12-19): the guests’ route a namer of loadLiveStops beside the loader and the live stop page, by ruling (the front door law’s clause re-said); `beside the loader and the live stop page that names loadLiveStops` until then. FOOTER-03 (2026-12-09): the seven pages and frontDoorLiveOf's two namers — `${HOME} and ${ABOUT} name no prisma and reach the read through loadFrontDoorLive alone, once each, and no third file names it (HOME-LIVE-01).` until then
  const breaks: [what: string, files: Files, says: RegExp][] = [
    ['another file under src that names the loader', plus('src/app/elsewhere/page.tsx', "import { loadLiveStops } from '@/lib/liveStopsLoad';"), /^front door law: loadLiveStops is named by \[src\/app\/api\/operations\/hosted-events\/guests\/route\.ts, src\/app\/elsewhere\/page\.tsx, src\/app\/my-trip\/\[id\]\/page\.tsx, src\/lib\/liveStopsFrontDoor\.ts, src\/lib\/liveStopsLoad\.ts, src\/lib\/operations\/eventPeopleRead\.ts\] — exactly five files under src, tests apart: the loader itself \(src\/lib\/liveStopsLoad\.ts\), the live stop page \(src\/app\/my-trip\/\[id\]\/page\.tsx\), src\/lib\/liveStopsFrontDoor\.ts and, by ruling \(HOST-05b, 2026-12-19\), the guests’ route \(src\/app\/api\/operations\/hosted-events\/guests\/route\.ts\) and, by ruling \(EVENTGUESTS-01, 2026-12-24\), the read of who is going \(src\/lib\/operations\/eventPeopleRead\.ts\), each of which asks the kept answer one question — does a trip page hand this event \(guestMoves\.ts eventHandedOf\) — and answers nothing of a row; another reader of the owner rows is a ruling, not an import \(HOME-LIVE-01\)$/], // EVENTGUESTS-01 (2026-12-24): the read of who is going the fifth namer, by ruling — last in the list, and the clause’s words re-said; four namers, `exactly four files` and the guests’ route the last ruled until then // HOST-05b (2026-12-19): the guests’ route the fourth namer, by ruling — first in the list, and the clause’s words re-said; three namers, `exactly three files` and `\(src\/app\/my-trip\/\[id\]\/page\.tsx\) and src\/lib\/liveStopsFrontDoor\.ts;` until then
    ['a component that names the loader', swap(SECTION, (src) => `${src}\nvoid loadLiveStops;`), /^front door law: loadLiveStops is named by \[src\/app\/api\/operations\/hosted-events\/guests\/route\.ts, src\/app\/my-trip\/\[id\]\/page\.tsx, src\/components\/landing\/WasHereSection\.tsx, src\/lib\/liveStopsFrontDoor\.ts, src\/lib\/liveStopsLoad\.ts, src\/lib\/operations\/eventPeopleRead\.ts\]/], // EVENTGUESTS-01 (2026-12-24): the read of who is going, last in the list — the four until then // HOST-05b (2026-12-19): the guests’ route the fourth namer, by ruling — first in the list; `\[src\/app\/my-trip` until then
    ['a front door that reads some other way', swap(DOOR, (src) => src.replace('.loadLiveStops()', '.readThem()')), /^front door law: loadLiveStops is named by \[src\/app\/api\/operations\/hosted-events\/guests\/route\.ts, src\/app\/my-trip\/\[id\]\/page\.tsx, src\/lib\/liveStopsLoad\.ts, src\/lib\/operations\/eventPeopleRead\.ts\] — exactly five files/], // EVENTGUESTS-01 (2026-12-24): the read of who is going, last in the list — `exactly four files` until then // HOST-05b (2026-12-19): the guests’ route the fourth namer, by ruling — first in the list; `\[src\/app\/my-trip\/\[id\]\/page\.tsx, src\/lib\/liveStopsLoad\.ts\] — exactly three files` until then
    ['a catch on the live stop page', swap(FM, (src) => src.replace('const read = await loadLiveStops();', 'let read; try { read = await loadLiveStops(); } catch { notFound(); }')), /^front door law: a catch stands in \[src\/app\/my-trip\/\[id\]\/page\.tsx, src\/lib\/liveStopsFrontDoor\.ts\] of the 9 live stop files — in src\/lib\/liveStopsFrontDoor\.ts alone: the one catch, ruled; a live stop page still fails loud \(HOME-LIVE-01\)$/],
    ['a promise’s catch in the loader', swap(LOAD, (src) => src.replace('return kept();', 'return kept().catch(() => NOTHING);')), /^front door law: a catch stands in \[src\/lib\/liveStopsFrontDoor\.ts, src\/lib\/liveStopsLoad\.ts\] of the 9 live stop files/],
    ['a catch in the live stop’s view', swap(VIEW_FILE, (src) => `${src}\ntry { draw(); } catch (error) { hide(error); }`), /^front door law: a catch stands in \[src\/components\/trip\/LiveStopView\.tsx, src\/lib\/liveStopsFrontDoor\.ts\] of the 9 live stop files/],
    ['a new live stop file that holds a catch', plus('src/lib/liveStopsOther.ts', 'export const other = (): void => { try { go(); } catch { /* quiet */ } };'), /^front door law: a catch stands in \[src\/lib\/liveStopsFrontDoor\.ts, src\/lib\/liveStopsOther\.ts\] of the 10 live stop files/],
    ['a second catch in the front door', swap(DOOR, (src) => src.replace('const answer = await load();', 'const answer = await load().catch(() => ({ stops: [] }));')), /^front door law: src\/lib\/liveStopsFrontDoor\.ts holds 2 catches — exactly one \(HOME-LIVE-01\)$/],
    ['a front door that catches nothing', swap(DOOR, (src) => src.replace(/\} catch \(error\) \{[\s\S]*?return \{ read: false \};\n {2}\}/, '} finally { done(); }')), /^front door law: a catch stands in \[\] of the 9 live stop files — in src\/lib\/liveStopsFrontDoor\.ts alone/],
    ['(and the count is said)', swap(DOOR, (src) => src.replace(/\} catch \(error\) \{[\s\S]*?return \{ read: false \};\n {2}\}/, '} finally { done(); }')), /^front door law: src\/lib\/liveStopsFrontDoor\.ts holds 0 catches — exactly one \(HOME-LIVE-01\)$/],
    ['the cards’ leaf importing the client', swap(CARDS, (src) => `import { prisma } from './prisma';\n${src}`), /^front door law: src\/lib\/liveStopCards\.ts imports \.\/prisma — the cards’ facts are pure: no prisma, no next, no react \(HOME-LIVE-01\)$/],
    ['the cards’ leaf importing the generated client', swap(CARDS, (src) => `import type { Prisma } from "@prisma/client";\n${src}`), /src\/lib\/liveStopCards\.ts imports @prisma\/client — the cards’ facts are pure/],
    ['the cards’ leaf importing next’s cache', swap(CARDS, (src) => `import { unstable_cache } from 'next/cache';\n${src}`), /src\/lib\/liveStopCards\.ts imports next\/cache — the cards’ facts are pure/],
    ['the cards’ leaf importing next on demand', swap(CARDS, (src) => `${src}\nexport const later = () => import('next/headers');`), /src\/lib\/liveStopCards\.ts imports next\/headers — the cards’ facts are pure/],
    ['the cards’ leaf importing react', swap(CARDS, (src) => `import * as React from 'react';\n${src}`), /src\/lib\/liveStopCards\.ts imports react — the cards’ facts are pure/],
    ['the cards’ leaf importing react-dom', swap(CARDS, (src) => `import 'react-dom/server';\n${src}`), /src\/lib\/liveStopCards\.ts imports react-dom\/server — the cards’ facts are pure/],
    ['the home page naming the client', swap(HOME, (src) => `import { prisma } from '@/lib/prisma';\n${src}`), /^front door law: src\/app\/page\.tsx names prisma — the page reaches the read through loadFrontDoorLive alone \(HOME-LIVE-01\)$/],
    ['/about calling the loader itself', swap(ABOUT, (src) => src.replace('await loadFrontDoorLive()', "await (await import('@/lib/liveStopsLoad')).loadLiveStops()")), /^front door law: src\/app\/about\/page\.tsx names loadLiveStops — the page reaches the read through loadFrontDoorLive alone \(HOME-LIVE-01\)$/],
    ['(and its module is named)', swap(ABOUT, (src) => src.replace('await loadFrontDoorLive()', "await (await import('@/lib/liveStopsLoad')).loadLiveStops()")), /^front door law: src\/app\/about\/page\.tsx names liveStopsLoad — /],
    ['(and the call it left is counted)', swap(ABOUT, (src) => src.replace('await loadFrontDoorLive()', "await (await import('@/lib/liveStopsLoad')).loadLiveStops()")), /^front door law: src\/app\/about\/page\.tsx calls loadFrontDoorLive 0 time\(s\) — exactly once, imported from @\/lib\/liveStopsFrontDoor \(HOME-LIVE-01\)$/],
    ['the home page reading the sheet’s reader', swap(HOME, (src) => `${src}\nvoid readLiveStops;`), /^front door law: src\/app\/page\.tsx names readLiveStops — /],
    ['a page that reads twice', swap(HOME, (src) => src.replace('const live = await loadFrontDoorLive();', 'const live = await loadFrontDoorLive(); const again = await loadFrontDoorLive();')), /^front door law: src\/app\/page\.tsx calls loadFrontDoorLive 2 time\(s\) — exactly once/],
    ['a page that takes it from another module', swap(HOME, (src) => src.replace("from '@/lib/liveStopsFrontDoor'", "from '@/lib/elsewhere'")), /^front door law: src\/app\/page\.tsx calls loadFrontDoorLive 1 time\(s\) — exactly once, imported from @\/lib\/liveStopsFrontDoor/],
    ['an eighth page reading the front door’s stops', plus('src/app/elsewhere/page.tsx', "import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';\nexport default async function Elsewhere() { return (await loadFrontDoorLive()).read; }"), /^front door law: loadFrontDoorLive is named by \[src\/app\/about\/page\.tsx, src\/app\/elsewhere\/page\.tsx, src\/app\/financial-software\/page\.tsx, src\/app\/how-it-works\/page\.tsx, src\/app\/modules\/\[pillar\]\/page\.tsx, src\/app\/page\.tsx, src\/app\/pricing\/page\.tsx, src\/app\/professional-services\/page\.tsx, src\/lib\/liveStopsFrontDoor\.ts\] — exactly src\/lib\/liveStopsFrontDoor\.ts and the seven pages \(src\/app\/page\.tsx, src\/app\/about\/page\.tsx, src\/app\/pricing\/page\.tsx, src\/app\/how-it-works\/page\.tsx, src\/app\/financial-software\/page\.tsx, src\/app\/professional-services\/page\.tsx, src\/app\/modules\/\[pillar\]\/page\.tsx\); an eighth page reading the owner rows is a ruling, not an import \(HOME-LIVE-01\)$/], // FOOTER-03 (2026-12-09): the seven pages — 'a third page reading the front door’s stops', named beside the two pages alone, until then
    ['a component calling the read itself', swap(LANDING, (src) => `${src}\nvoid loadFrontDoorLive;`), /^front door law: loadFrontDoorLive is named by \[src\/app\/about\/page\.tsx, src\/app\/financial-software\/page\.tsx, src\/app\/how-it-works\/page\.tsx, src\/app\/modules\/\[pillar\]\/page\.tsx, src\/app\/page\.tsx, src\/app\/pricing\/page\.tsx, src\/app\/professional-services\/page\.tsx, src\/components\/landing\/Landing\.tsx, src\/lib\/liveStopsFrontDoor\.ts\]/], // FOOTER-03 (2026-12-09): beside the seven pages — beside the two until then
    ['a file the clause reads that is not on file', minus(CARDS), /^front door law: src\/lib\/liveStopCards\.ts is not on file — the clause reads it \(HOME-LIVE-01\)$/],
    ['the front door’s own file gone', minus(DOOR), /^front door law: src\/lib\/liveStopsFrontDoor\.ts is not on file — the clause reads it \(HOME-LIVE-01\)$/],
  ];
  for (const [what, files, says] of breaks) {
    const { violations, said } = run(files);
    assert.ok(violations.some((violation) => says.test(violation)), `${what}: the law says ${says} — it said ${JSON.stringify(violations)}`);
    assert.ok(violations.every((violation) => violation.startsWith('front door law: ') && violation.endsWith(' (HOME-LIVE-01)')), `${what}: each sentence is the clause’s own, by name`);
    assert.deepEqual(said, [`✖ The front door law FAILED — ${violations.length} violation(s).`], `${what}: and the verdict says how many`);
  }
  assert.equal(breaks.length, 27);
});

// ══ PART 3 — THE CARDS ═══════════════════════════════════════════════════════

const WORDS = 'src/lib/wasHereWords.ts';
const POST_WORDS = 'src/lib/tripPostWords.ts';
const LIVE_WORDS = 'src/lib/liveStopWords.ts';
const GLOBALS = 'src/app/globals.css';
const SALT_FLATS_ID = 'salt-flats-2027-03';
/** The section, drawn: the read's cards, on `today` — PASTLIVE-01 (2026-12-08): the trip log's own rows and costs were handed in too until then, the live stops after them. */
const drawn = (live: FrontDoorLive, today: string = DAY): string => renderToStaticMarkup(React.createElement(WasHereView, { today, live }));
/** The row's cards, whole: what stands between the rail's opening and the dots. */
const railOf = (html: string): string => { const open = '<div class="ts-story-row" id="story-row" data-was-here-rail="true">'; const close = '</div><div class="ts-story-dots" aria-hidden="true">'; assert.equal(count(html, open), 1, 'the rail, once'); assert.equal(count(html, close), 1, 'closed before the dots'); return html.slice(html.indexOf(open) + open.length, html.indexOf(close)); };
/** The row's cards, one by one. */
const articlesOf = (html: string): string[] => [...railOf(html).matchAll(/<article [\s\S]*?<\/article>/g)].map((m) => m[0]);
const idOf = (article: string): string => { const m = /^<article class="ts-story-card" data-was-here="([^"]+)"/.exec(article); if (m === null) return assert.fail('a card opens with its class and its id'); return m[1]; };
const dotsOf = (html: string): number => count(html.slice(html.indexOf('<div class="ts-story-dots" aria-hidden="true">')), '<span class="ts-story-dot"');
/** HOME-LIVE-02 (2026-12-06): a live card's lines, as drawn — the label, the type under it (or none), and each amount's class and words. Until then a card's three lines: the label, the name, the kind, the amount. */
const linesOf = (article: string): string[][] => [...article.matchAll(/<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="([^"]*)"><dt class="ts-story-cost__what">([^<]*)(?:<span class="ts-story-cost__sub">([^<]*)<\/span>)?<\/dt><dd class="([^"]*)" aria-label="[^"]*">([^<]*)<\/dd><dd class="([^"]*)" aria-label="[^"]*">([^<]*)<\/dd><\/div>/g)].map((m) => [m[1], m[3] ?? '(no type)', m[4], m[5], m[6], m[7]]);
/** The two made-up live stops' cards: Port Lark with its photo, then Salt Flats — no photo, no flight, no budget, no region. */
const twoCards = async (today: string = BEFORE_THE_TRIP): Promise<LiveStopCard[]> => liveStopCardsOf((await liveOf([...TRIP, LODGE], today)).stops, { [PORT_LARK_ID]: HARBOR });
const BEFORE_THE_TRIP = '2027-03-01';
/** Port Lark's card, whole, as the row draws it before the stay: every part of rule 9. */
const PORT_LARK_CARD = [
  `<article class="ts-story-card" data-was-here="${PORT_LARK_ID}" data-was-here-live="true" data-was-here-image="photo" data-stop-status="next">`,
  `<a href="/my-trip/${PORT_LARK_ID}" tabindex="-1" aria-hidden="true" class="ts-story-card__photo"><img src="/was-here/port-lark-2027-03.webp" alt="A made-up harbor at night" loading="lazy"/></a>`,
  '<div class="ts-story-card__body"><div class="ts-story-card__meta">',
  '<p class="ts-story-card__stop" data-was-here-stop="1"><span>Stop 1</span><span class="ts-story-chip" data-status="next" data-was-here-label="true">COMING UP</span></p>', // PASTLIVE-01 (2026-12-08): Stop 1 — its place among the stops; Stop 3, after the typed log, until then
  '<span class="ts-story-card__credit">Photo: Alex Stuart</span></div>',
  '<h3 class="ts-story-card__city">Port Lark, Gull Coast</h3><p class="ts-story-card__country">Lowland</p><p class="ts-story-card__dates" data-was-here-stay="true">Mar 4–13, 2027</p>',
  `<div class="ts-story-card__foot"><dl class="ts-story-costs" data-was-here-costs="${PORT_LARK_ID}">`,
  '<div class="ts-story-cost ts-story-cost--two ts-story-cost--head" aria-hidden="true"><dt class="ts-story-cost__what"></dt><dd class="ts-story-cost__col">Budget</dd><dd class="ts-story-cost__col">Actual</dd></div>', // HOME-LIVE-02 (2026-12-06): the list: a head row hidden from screen readers, then each booking by its category and its type, its budget beside its actual, then the whole stop's. The stay, ground transport and the flight in, each with its word and name, and the stop's budget, until then
  '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="Stay"><dt class="ts-story-cost__what">Stay</dt><dd class="ts-story-cost__amount ts-story-cost__budget" aria-label="Budget $360.00">$360.00</dd><dd class="ts-story-cost__amount ts-story-cost__none" aria-label="Actual —">—</dd></div>', // HOME-LIVE-03 (2026-12-09): its three lines — Stay, Ground transport (the shuttle) and Flight in, each its budget, nothing paid yet. Until then a line each booking, its category and its type under it — Trip Flights/Flight $420.00, Trip Lodging/Harbor Hostel $360.00, Trip Outings/Reef Pass $60.00, Trip Rides/Harbor Shuttle $15.00 — then Whole stop $1,065.00, each actual the mark
  '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="Ground transport"><dt class="ts-story-cost__what">Ground transport</dt><dd class="ts-story-cost__amount ts-story-cost__budget" aria-label="Budget $15.00">$15.00</dd><dd class="ts-story-cost__amount ts-story-cost__none" aria-label="Actual —">—</dd></div>',
  '<div class="ts-story-cost ts-story-cost--two" data-was-here-cost="Flight in"><dt class="ts-story-cost__what">Flight in</dt><dd class="ts-story-cost__amount ts-story-cost__budget" aria-label="Budget $420.00">$420.00</dd><dd class="ts-story-cost__amount ts-story-cost__none" aria-label="Actual —">—</dd></div>',
  `</dl><a href="/my-trip/${PORT_LARK_ID}" class="ts-story-card__post" data-was-here-post-link="true">See the plan →</a></div></div></article>`,
].join('');

test('P3-H1 the words: the three new ones are typed once, in the trip log’s words leaf, and the section types none; the title’s place is one function, moved there whole and read back by the live stop page’s words; the status, the chip and the dates take a start and an end — a row’s or a live stop’s — by one rule', async () => {
  assert.deepEqual([SEE_THE_PLAN, LIVE_BUDGET_LABEL, LIVE_STOPS_UNREAD], ['See the plan →', 'Budget', 'My trip could not be read just now.']); // PASTLIVE-01 (2026-12-08): the line alone on a failed read — 'The newest stops could not be read just now.' until then
  const words = code(WORDS);
  for (const typed of ["export const SEE_THE_PLAN = 'See the plan →';", "export const LIVE_BUDGET_LABEL = 'Budget';", "export const LIVE_STOPS_UNREAD = 'My trip could not be read just now.';", "export const PLACE_JOIN = ', ';"]) assert.equal(count(words, typed), 1, `${typed} — once`); // PASTLIVE-01 (2026-12-08): the unread line's new words
  const section = code(SECTION);
  assert.doesNotMatch(section, /See the plan|could not be read|\bBudget\b|\bActual\b|Whole stop|['"`]—['"`]|not in my log|NOT_IN_LOG|['"`], ['"`]/, 'the section types none of the new words, no cost word and no join'); // HOME-LIVE-02 (2026-12-06): each word held by its own boundaries — the section names TRIP.costBudget, a class's key — and the live list's three new words join; /Budget/ bare until then
  assert.deepEqual([count(section, 'SEE_THE_PLAN'), count(section, 'LIVE_STOPS_UNREAD'), count(section, 'LIVE_BUDGET_LABEL')], [2, 2, 0], 'it reads two of them — each its import and its one use; the third the live page’s words and the list’s heads read'); // HOME-LIVE-02 (2026-12-06): the cost lines read the third until then
  // typed nowhere else under src: the three, each in one file
  const everywhere = lawFiles();
  for (const [literal, home] of [['See the plan', WORDS], ['could not be read just now', WORDS]] as const) assert.deepEqual(everywhere.filter((f) => f.src.includes(literal)).map((f) => f.file), [home], `"${literal}" is typed in ${home} alone`);
  assert.deepEqual(everywhere.filter((f) => f.src.includes('LIVE_BUDGET_LABEL')).map((f) => f.file).sort(), [WORDS], 'the budget’s label: typed in the words leaf, and read there alone — by the list’s heads and the said words’ Budget'); // DAYS-03 (2026-12-07): the live page's words read it no more — a day row's foot, its one reader there, left with the cards; ['src/lib/liveStopWords.ts', WORDS] until then // BLOG-LIVE-01b (2026-12-06): the live words read it too, BUDGET_WORD gone; the builder alone until then // HOME-LIVE-02 (2026-12-06): the cost lines' builder no longer reads it — the whole stop's line has its own label; it read it until then
  // the title's place: one function
  assert.deepEqual([titlePlace({ city: 'Port Lark', region: 'Gull Coast' }), titlePlace({ city: 'Salt Flats', region: null }), titlePlace({ city: 'Lark', region: 'Lark' }), titlePlace(PLACE)], ['Port Lark, Gull Coast', 'Salt Flats', 'Lark', 'Port Lark, Gull Coast'], 'the city, and the region after it — left out when it is null or the city’s own word');
  assert.equal(PLACE_JOIN, ', ');
  assert.equal(count(words, 'export function titlePlace(place: { readonly city: string; readonly region: string | null }): string {\n  return place.region === null || place.region === place.city ? place.city : `${place.city}${PLACE_JOIN}${place.region}`;\n}'), 1, 'the function, whole, in the leaf');
  const liveWords = code(LIVE_WORDS);
  assert.equal(count(liveWords, "import { LIVE_COST_HEADS, LIVE_WHOLE_STOP_LABEL, PLACE_JOIN, stopWords, titlePlace } from './wasHereWords';"), 1, 'the live stop page’s words read it, and its join, from the leaf'); // STOPPAGE-01 (2026-12-21): LIVE_FIGURE_SAID_WORDS left the line with the notes, its one reader — `import { LIVE_COST_HEADS, LIVE_FIGURE_SAID_WORDS, LIVE_WHOLE_STOP_LABEL, … } from './wasHereWords';` until then // ACCTYPE-01 (2026-12-08): beside the front door card's two heads and its whole stop's label, the ledger's; `import { LIVE_FIGURE_SAID_WORDS, PLACE_JOIN, stopWords, titlePlace } from './wasHereWords';` until then // DAYS-03 (2026-12-07): LIVE_BUDGET_LABEL left the line with a day row's foot, its one reader there — `import { LIVE_BUDGET_LABEL, LIVE_FIGURE_SAID_WORDS, … } from './wasHereWords';` until then // BLOG-LIVE-01b (2026-12-06): the line reads the budget's label and the said words from the leaf too (BUDGET_WORD gone, the said words moved there); the join, the stop's words and the title's place alone until then
  assert.doesNotMatch(liveWords, /const titlePlace\b|const PLACE_JOIN\b|function titlePlace\b/, 'and hold no copy of either');
  assert.deepEqual([count(liveWords, 'titlePlace')], [2], 'named twice there — its import and the title'); // STOPPAGE-02 (2026-12-21): the file's length second (liveWords.split('\n').length - 1, 597, '… in a file of 597 lines') removed — STOPPAGE-02's budget by category's words, after the title's lines, moved lines HOME-LIVE-01 never wrote (PINS-01) // BLOG-01 (2026-12-20): 597 — the events' words, the section's titles, intro and money words; 536 until then // PASTLIVE-01 (2026-12-08): 536 — liveStopsAround's first link the story list's first; 537 until then // MYTIME-01 (2026-12-08): 537 — the live page's four labels, a tile's parts, the time's title and line, a type's percent words; 511 until then // ACCTYPE-01 (2026-12-08): 511 — the day's words by account and TYPE, the ledger's words, the old costs card's words gone; 548 until then // DAYS-03 (2026-12-07): 548 — the row cards' words gone (the name, the state, the foot and their words, the tag's and the map's links, the two said labels, the empty day's line), the chip by part, the days section's words read; 603 until then // DAYS-02 (2026-12-07): 603 — the calendar's day card's three words, after liveSummaryNoWords; 597 until then // DAYBAR-01 (2026-12-07): 597 — the day's title words, its key and its bar's words by category, and minutesText's import; 552 until then // SUMMARY-02 (2026-12-06): 552 — FOCUS-01's card words gone, the owner's panel's words in their place; 549 until then // FOCUS-01 (2026-12-06): 549 — the stop's two cards' words; 520 until then // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — the live page's four figures, their three words and the one amount rule are worded there now. Until then: [2, 476], '… in a file that keeps its 476 lines' // DAYNOTES-01 (2026-12-05): 518 — the two labels of a day row's said lines and their note; 514 until then // BLOG-LIVE-01b (2026-12-06): 520 — a share row's spent line, its doc and its field; 518 until then
  const stop = onlyStop(await liveOf(TRIP));
  assert.equal(liveTitleWords(stop), 'Nine days in Port Lark, Gull Coast.', 'the live page’s title is what it was');
  assert.equal(count(section, 'titlePlace'), 2, 'the section: its import, and a live card’s place');
  assert.doesNotMatch(section, /liveStopWords|operations\/|liveStops['"]/, 'and nothing of the live stop page’s words, or the sheet’s rules, reaches the section');
  // one status rule, taking a start and an end
  for (const signature of ["export function stopStatus(row: Pick<WasHereRow, 'start' | 'end'>, today: string): StopStatus {", "export function stopLabel(row: Pick<WasHereRow, 'start' | 'end'>, today: string): string | null {", "export function stayWords(row: Pick<WasHereRow, 'start' | 'end'>): string {"]) assert.equal(count(words, signature), 1, signature);
  const leafLines = words.split('\n');
  assert.ok(leafLines[29].startsWith('export function stopStatus(') && leafLines[36].startsWith('export function stopLabel(') && leafLines[44].startsWith('export function stayWords(') && leafLines[49].startsWith('export function tripOrder(') && leafLines[54].startsWith('export function stopWords('), 'each stands on the line it stood on (:30, :37, :45, :50, :55)');
  for (const row of WAS_HERE) for (const today of ['2026-06-30', row.start, '2026-11-12', '2027-06-01']) {
    assert.equal(stopStatus({ start: row.start, end: row.end }, today), stopStatus(row, today), `${row.id} on ${today}: a start and an end give the row’s own status`);
    assert.equal(stopLabel({ start: row.start, end: row.end }, today), stopLabel(row, today));
  }
  for (const row of WAS_HERE) assert.equal(stayWords({ start: row.start, end: row.end }), stayWords(row), `${row.id}: its dates`);
  assert.deepEqual([stopStatus({ start: FROM, end: TO }, '2027-03-03'), stopStatus({ start: FROM, end: TO }, FROM), stopStatus({ start: FROM, end: TO }, '2027-03-12'), stopStatus({ start: FROM, end: TO }, TO)], ['next', 'now', 'now', 'past'], 'a live stop’s from and to, by the typed stops’ rule: the day he leaves is the next stop’s');
  assert.deepEqual([stopLabel({ start: FROM, end: TO }, '2027-03-03'), stopLabel({ start: FROM, end: TO }, FROM), stopLabel({ start: FROM, end: TO }, TO), stayWords({ start: FROM, end: TO })], ['COMING UP', 'I\'M HERE', null, 'Mar 4–13, 2027']);
  assert.doesNotMatch(section, /today\s*[<>]=?|[<>]=?\s*today|\.from\s*[<>]|\.to\s*[<>]/, 'the section compares no day itself: no second status rule');
  assert.deepEqual([...words.matchAll(/^import .*$/gm)].map((m) => m[0]), ["import type { WasHereRow } from './wasHere';", "import { dateWords, dayWords } from './experienceWords';"], 'the leaf’s imports: a row’s type, and the one date module'); // BLOG-FORMAT-01 (Alex, 2026-12-05): re-pointed — "What was on" is cut and the event words left the leaf with it, so StopEvent left its type import. Until then: "import type { StopEvent, WasHereRow } from './wasHere';", 'the leaf’s imports are what they were: types, and the one date module'
  assert.match(comments(WORDS), /HOME-LIVE-01 \(Alex, 2026-12-05\) — A LIVE STOP'S CARD ON THE FRONT DOOR/);
});

test('P3-H2 a live card’s cost lines (HOME-LIVE-03, 2026-12-09): its three — Stay, Ground transport and Flight in, in STOP_COST_LABELS’ order — each its budget and its actual (HOME-LIVE-02, 2026-12-06: one for each of its costs, in its order — its category, its type, its budget and its actual — then the whole stop’s, its budget and what it spent, until then); every amount by the one formatter; a null is the mark, never $0; the typed lines keep their own shape and kinds; the section decides no kind and types no cost word (PASTLIVE-01 (2026-12-08): no card draws the typed lines now — Costs went with the typed cards)', async () => { // HOME-LIVE-02 (2026-12-06): the stay, ground transport and the flight in, each with its word and its name, and the stop's budget, until then
  const [port, salt] = await twoCards();
  const mark = { text: NO_AMOUNT_MARK, none: true }; const money = (text: string) => ({ text, none: false }); // HOME-LIVE-02 (2026-12-06): an amount's two parts, its words and whether it is none
  assert.deepEqual(liveStopCostRows(port), [
    { what: STOP_COST_LABELS.stay, budget: money('$360.00'), actual: mark }, { what: STOP_COST_LABELS.moto, budget: money('$15.00'), actual: mark }, // HOME-LIVE-03 (2026-12-09): the stay, ground transport (the shuttle) and the flight in, each its budget beside its actual — nothing went yet; the pass on none
    { what: STOP_COST_LABELS.flightIn, budget: money('$420.00'), actual: mark }, // HOME-LIVE-03 (2026-12-09): until then a line each cost row, its category and its type — Trip Flights/Flight $420.00, Trip Lodging/Harbor Hostel $360.00, Trip Outings/Reef Pass $60.00, Trip Rides/Harbor Shuttle $15.00 — then the whole stop's, { what: LIVE_WHOLE_STOP_LABEL, name: '', budget: money('$1,065.00'), actual: mark } (HOME-LIVE-02, 2026-12-06)
  ]);
  assert.deepEqual(liveStopCostRows(port).map((r) => r.what), [STOP_COST_LABELS.stay, STOP_COST_LABELS.moto, STOP_COST_LABELS.flightIn], 'the labels: the typed three, in order'); // HOME-LIVE-03 (2026-12-09): [...port.costs.map((cost) => cost.category), LIVE_WHOLE_STOP_LABEL], 'the labels: each cost’s category, then the whole stop’s', until then // HOME-LIVE-02 (2026-12-06): the typed cards' three labels and the one new word until then
  assert.deepEqual(liveStopCostRows(salt), [
    { what: STOP_COST_LABELS.stay, budget: mark, actual: mark },
    { what: STOP_COST_LABELS.moto, budget: mark, actual: mark },
    { what: STOP_COST_LABELS.flightIn, budget: mark, actual: mark },
  ], 'no flight, no ground row, no budget: the three lines, each the mark, never $0'); // HOME-LIVE-03 (2026-12-09): [{ what: 'Trip Lodging', name: 'Flats Lodge', budget: mark, actual: mark }, { what: LIVE_WHOLE_STOP_LABEL, name: '', budget: mark, actual: mark }], 'no flight, no budget: the mark, never $0', until then // HOME-LIVE-02 (2026-12-06): its Stay and its Budget, each not in the log, until then
  assert.deepEqual([NO_AMOUNT_MARK, NOT_IN_LOG], ['—', 'not in my log yet'], 'the live lines’ mark, and the typed lines’ words as they were'); // HOME-LIVE-02 (2026-12-06): NOT_IN_LOG alone until then
  const facts = { costs: { stay: { budgetCents: 0, actualCents: 0 }, ground: { budgetCents: 9000, actualCents: 0 }, flightIn: { budgetCents: null, actualCents: null } } }; // HOME-LIVE-03 (2026-12-09): a made-up card's three lines; { budgetCents: 9000, spentCents: 0, costs: [{ category: 'Trip Lodging', type: 'Bunk Room', budgetCents: 0, actualCents: 0 }] } until then // HOME-LIVE-02 (2026-12-06): a made-up card's three facts the lines read; the stay's, ground's and flight's until then
  assert.deepEqual(liveStopCostRows(facts).map((r) => [r.budget, r.actual]), [[money('$0.00'), money('$0.00')], [money('$90.00'), money('$0.00')], [mark, mark]], 'nothing is an amount, and says $0.00 — only a null is the mark'); // HOME-LIVE-03 (2026-12-09): [[money('$0.00'), money('$0.00')], [money('$90.00'), money('$0.00')]], the booking's and the whole stop's, until then
  assert.deepEqual(liveStopCostRows({ costs: { stay: facts.costs.flightIn, ground: facts.costs.flightIn, flightIn: facts.costs.flightIn } }), [STOP_COST_LABELS.stay, STOP_COST_LABELS.moto, STOP_COST_LABELS.flightIn].map((what) => ({ what, budget: mark, actual: mark })), 'no amount on any line: still the three, each the mark'); // HOME-LIVE-03 (2026-12-09): liveStopCostRows({ ...facts, costs: [] }), [{ what: LIVE_WHOLE_STOP_LABEL, name: '', budget: money('$90.00'), actual: money('$0.00') }], 'no cost row: the whole stop’s line alone', until then
  assert.deepEqual(liveStopCostRows({ costs: { ...facts.costs, stay: { budgetCents: null, actualCents: 12345 } } }).map((r) => [r.budget, r.actual]), [[mark, money('$123.45')], [money('$90.00'), money('$0.00')], [mark, mark]], 'a line paid with no budget: the mark beside what it paid'); // HOME-LIVE-03 (2026-12-09): { ...facts, spentCents: null, costs: [{ ...facts.costs[0], budgetCents: null, actualCents: 12345 }] } — [[mark, money('$123.45')], [money('$90.00'), mark]], '… a stop that says no spent: the mark' — until then
  for (const row of liveStopCostRows(port)) assert.deepEqual([Object.keys(row), Object.keys(row.budget), Object.keys(row.actual)], [['what', 'budget', 'actual'], ['text', 'none'], ['text', 'none']], 'a live line’s own shape'); // HOME-LIVE-03 (2026-12-09): no name — ['what', 'name', 'budget', 'actual'] until then // HOME-LIVE-02 (2026-12-06): a typed cost line's shape until then
  // the typed lines keep their own shape and kinds: an amount as a typed paid amount, nothing as n/a, a null as not in the log
  const typed: TripCosts = { stopId: 'x', stay: { kind: 'paid', name: 'Harbor Hostel', amountCents: 36000 }, moto: { kind: 'none' }, flightIn: { kind: 'unknown' } };
  assert.deepEqual([stopCostRows(typed).map((r) => Object.keys(r).join()), stopCostRows(typed).map((r) => r.kind), stopCostRows(typed)[2].amount], [['what,detail,amount,kind', 'what,detail,amount,kind', 'what,detail,amount,kind'], ['paid', 'none', 'unknown'], NOT_IN_LOG], 'the typed lines: their own shape and kinds, as they were'); // HOME-LIVE-02 (2026-12-06): the live line's label, amount and kind were compared with the typed until then
  // the builder stands at the foot of the trip post's words; no line above it moved
  const post = code(POST_WORDS);
  const postLines = post.split('\n');
  assert.ok(postLines[50].startsWith("export const NOT_IN_LOG = 'not in my log yet';") && postLines[54].startsWith('export const STOP_COST_LABELS = ') && postLines[58].startsWith('export function tripPostHref(') && postLines[82].startsWith('export interface CostRowWords {') && postLines[105].startsWith('export function stopCostRows('), 'the lines other files cite hold what they held (:51, :55, :59, :83, :106)');
  assert.ok(post.indexOf('export function liveStopCostRows(card: {') > post.indexOf('export function writtenLine('), 'at the foot of the file');
  assert.equal(count(post, "import { NO_AMOUNT_MARK, stayWords, stopWords, tripOrder } from './wasHereWords';"), 1, 'the mark, read from the leaf'); // HOME-LIVE-03 (2026-12-09): and the whole stop's label (LIVE_WHOLE_STOP_LABEL) until then // HOME-LIVE-02 (2026-12-06): the one new label, the said words and JOIN, read from the leaf, until then
  assert.doesNotMatch(post.slice(post.indexOf('export function liveStopCostRows(')), /['"]\$|\$0|toFixed|\/ 100/, 'no amount is formatted by hand');
  // the section: a typed stop's three lines go to Costs, a live stop's list to LiveCosts, each handed to the card drawn (HOME-LIVE-02, 2026-12-06; one block drew both until then) — PASTLIVE-01 (2026-12-08): every card's list to LiveCosts; Costs went with the typed cards
  const section = code(SECTION);
  assert.equal(count(section, '<dd className={TRIP.costAmount} data-kind={c.kind}>{c.amount}</dd>'), 0, 'no typed line drawn'); // PASTLIVE-01 (2026-12-08): 0; 1, Costs' amount, until then
  assert.equal(count(section, 'function Costs({ id, rows }: { id: string; rows: readonly CostRowWords[] }) {'), 0, 'no Costs'); // PASTLIVE-01 (2026-12-08): 0; 1 until then
  assert.deepEqual([count(section, 'costs={<Costs id={row.id} rows={stopCostRows(costs)} />}'), count(section, 'costs={<LiveCosts id={card.id} rows={liveStopCostRows(card)} />}'), count(section, '          {costs}\n'), count(section, '<dl ')], [0, 1, 1, 1], 'every card’s list drawn by LiveCosts, the card drawing what it is handed'); // PASTLIVE-01 (2026-12-08): [0, 1, 1, 1] — no typed stop's three; [1, 1, 1, 2], 'a typed stop’s three drawn by Costs, a live stop’s list by LiveCosts, the card drawing what it is handed', until then // HOME-LIVE-02 (2026-12-06): the two lists handed in drawn; lines handed to one block until then
  assert.doesNotMatch(section, /\.kind\s*[!=]==|Cents\s*[!=]==|functionalMoneyWords/, 'the section decides no kind, reads no cents and formats no amount');
});

test('P3-H3 the row with two live stops: the typed cards exactly as they are drawn with none, in the same order — then the two, in the cards’ order; Port Lark’s card whole, every part of rule 9; a card with no photo, no flight, no budget and no country; the same article, classes and parts as a typed card; the dots count every card (PASTLIVE-01 (2026-12-08): the read\'s cards alone — no typed card stands before them, and none when none is handed in; Port Lark Stop 1, Salt Flats Stop 2; the one card, drawn for every stop of the read)', async () => {
  const cards = await twoCards();
  const typedOnly = drawn({ read: true, cards: [] });
  const withTwo = drawn({ read: true, cards });
  const typedArticles = articlesOf(typedOnly);
  const articles = articlesOf(withTwo);
  assert.deepEqual(typedArticles.map(idOf), [], 'with no card handed in: no card — no typed stop stands in'); // PASTLIVE-01 (2026-12-08): none; the typed stops, in trip order, 'with no live stop: the typed stops, in trip order', until then
  assert.equal(railOf(typedOnly), '', 'and nothing in the row'); // PASTLIVE-01 (2026-12-08): the typed cards and nothing else, until then
  assert.deepEqual(articles.map(idOf), [PORT_LARK_ID, SALT_FLATS_ID], 'the two — in the order they were handed in'); // PASTLIVE-01 (2026-12-08): the typed stops, then the two, until then
  assert.equal(railOf(withTwo), articles.join(''), 'the row is the two cards, and nothing else'); // PASTLIVE-01 (2026-12-08): the typed cards exactly as before, each byte for byte, and the typed row with the two cards behind it, until then
  assert.deepEqual(drawn({ read: true, cards: [cards[1], cards[0]] }).match(/data-was-here-live="true"/g)?.length, 2);
  assert.deepEqual(articlesOf(drawn({ read: true, cards: [cards[1], cards[0]] })).map(idOf), [SALT_FLATS_ID, PORT_LARK_ID], 'the cards’ own order, never re-sorted'); // PASTLIVE-01 (2026-12-08): no typed card to pass; .slice(WAS_HERE.length) until then
  // Port Lark's card, whole
  assert.equal(articles[0], PORT_LARK_CARD, 'every part of rule 9: its hooks, its photo opening its page, STOP n and its chip, its place and country, its dates, its list, its link'); // HOME-LIVE-02 (2026-12-06): its list now; its three cost lines until then
  assert.equal(count(PORT_LARK_CARD, `href="/my-trip/${PORT_LARK_ID}"`), 2, 'its photo and its link open the stop’s page');
  assert.deepEqual([cards[0].number, cards[0].state], [1, 'next']); // PASTLIVE-01 (2026-12-08): 1 — its place among the stops; 3, after the typed log, until then
  // Salt Flats: no photo, no flight, no budget; then with no country
  const salt = articles[1]; // PASTLIVE-01 (2026-12-08): the second card; articles[WAS_HERE.length + 1] until then
  assert.ok(salt.startsWith(`<article class="ts-story-card" data-was-here="${SALT_FLATS_ID}" data-was-here-live="true" data-was-here-image="none" data-stop-status="next"><div class="ts-story-card__body"><div class="ts-story-card__meta"><p class="ts-story-card__stop" data-was-here-stop="2"><span>Stop 2</span><span class="ts-story-chip" data-status="next" data-was-here-label="true">COMING UP</span></p></div><h3 class="ts-story-card__city">Salt Flats</h3><p class="ts-story-card__country">Lowland</p><p class="ts-story-card__dates" data-was-here-stay="true">Mar 13–16, 2027</p>`), 'no photo: no frame, no credit — its place opens the card; no region: the city alone');
  assert.doesNotMatch(salt, /<img|ts-story-card__photo|ts-story-card__credit|<figure/, 'nothing stands in for a photo');
  assert.deepEqual(linesOf(salt), [STOP_COST_LABELS.stay, STOP_COST_LABELS.moto, STOP_COST_LABELS.flightIn].map((what) => [what, '(no type)', 'ts-story-cost__amount ts-story-cost__none', '—', 'ts-story-cost__amount ts-story-cost__none', '—']), 'no flight, no ground row, no budget: its three lines, each the mark, never $0'); // HOME-LIVE-03 (2026-12-09): [['Trip Lodging', 'Flats Lodge', …, '—', …, '—'], ['Whole stop', '(no type)', …, '—', …, '—']], 'no flight line; no budget and nothing spent: the mark, never $0', until then // HOME-LIVE-02 (2026-12-06): its stay's line and its budget's, each not in the log, until then
  assert.equal(count(salt, `href="/my-trip/${SALT_FLATS_ID}"`), 1, 'one link to its page: the foot’s');
  assert.ok(salt.endsWith(`<a href="/my-trip/${SALT_FLATS_ID}" class="ts-story-card__post" data-was-here-post-link="true">See the plan →</a></div></div></article>`));
  const nowhere = articlesOf(drawn({ read: true, cards: [{ ...cards[1], place: { city: 'Salt Flats', region: null, country: null } }] }))[0]; // PASTLIVE-01 (2026-12-08): the one card; [WAS_HERE.length] until then
  assert.equal(nowhere, salt.replace('<p class="ts-story-card__country">Lowland</p>', ''), 'a place with no country draws no country line — and nothing in its seat');
  // the same article, classes and parts as a typed card: a typed row of the same facts, drawn by the same card — PASTLIVE-01 (2026-12-08): no typed card is drawn now to set beside it; every card on
  // the row is the read's, each with its live hook. Until then a typed twin (WAS_HERE[0] under Port Lark's id, with its own costs) was drawn by the same card, and but for its live hook, its number,
  // its list and its link's words, Port Lark's card was the twin's ('but for its live hook, its number, its list and its link’s words, a live stop’s card IS a typed stop’s card')
  assert.equal(count(withTwo, '<article class="ts-story-card" data-was-here="'), count(withTwo, 'data-was-here-live="true"'), 'every card on the row is the read’s');
  // every card carries the row's hook; the live ones say so beside it
  assert.equal(count(withTwo, '<article class="ts-story-card" data-was-here="'), 2); // PASTLIVE-01 (2026-12-08): the two; 11, nine typed cards and the two, until then // TIMESTOP-01 (2026-12-05): Pererenan's row retired — the Time sheet draws that stop: nine typed cards and the two live; 12 until then
  assert.deepEqual([count(withTwo, 'data-was-here-live="true"'), count(typedOnly, 'data-was-here-live')], [2, 0]);
  // the dots count every card, typed and live
  assert.deepEqual([dotsOf(typedOnly), dotsOf(withTwo), dotsOf(drawn({ read: true, cards: [cards[0]] }))], [0, 2, 1]); // PASTLIVE-01 (2026-12-08): a dot for each of the read's cards, and none else; [9, 11, 10], the nine typed stops' dots before them, until then // TIMESTOP-01 (2026-12-05): nine typed stops; [10, 12, 11] until then
  assert.equal(count(withTwo, 'data-current="true"'), 1, 'one dot lit: the first card’s, as the page opens');
  assert.equal(withTwo.replace(articles.join(''), '').replace('<span class="ts-story-dot" data-current="true"></span><span class="ts-story-dot" data-current="false"></span></div></div></section>', '</div></div></section>'), typedOnly, 'with read true and no cards: the row with two, less the two cards and their two dots — nothing else differs'); // PASTLIVE-01 (2026-12-08): the two cards are the row, and the first one's dot is the lit one; the two after the typed cards, both unlit, until then
  assert.doesNotMatch(withTwo, /data-was-here-unread|could not be read/, 'a read row says nothing of a failed read');
  // the section: one card, two callers — PASTLIVE-01 (2026-12-08): one card, one caller
  const section = code(SECTION);
  assert.deepEqual([count(section, '<article '), count(section, '<TripCard '), count(section, 'function TripCard({ id, live, image, stop, status, label, place, country, dates, costs, href, link }: TripCardParts) {')], [1, 1, 1], 'one article in the file, drawn for every stop of the read'); // PASTLIVE-01 (2026-12-08): [1, 1, 1]; [1, 2, 1], 'one article in the file, drawn for a typed stop and for a live one', until then
  assert.equal(count(section, '<TripCard id={row.id} live={false} image={row.image} stop={stop} status={stopStatus(row, today)} label={stopLabel(row, today)} place={row.city} country={row.country} dates={stayWords(row)} costs={<Costs id={row.id} rows={stopCostRows(costs)} />} href={tripPostHref(row.id)} link={READ_THE_POST} />'), 0, 'no typed stop’s parts'); // PASTLIVE-01 (2026-12-08): 0; 1, 'a typed stop’s parts', until then // HOME-LIVE-02 (2026-12-06): the typed stop's list handed in drawn; its lines until then
  assert.equal(count(section, '<TripCard id={card.id} live image={card.image} stop={card.number} status={stopStatus(stay, today)} label={stopLabel(stay, today)} place={titlePlace(card.place)} country={card.place.country} dates={stayWords(stay)} costs={<LiveCosts id={card.id} rows={liveStopCostRows(card)} />} href={tripPostHref(card.id)} link={card.state === \'next\' ? SEE_THE_PLAN : READ_THE_POST} />'), 1, 'a live stop’s parts'); // HOME-LIVE-02 (2026-12-06): the live stop's list handed in drawn; its lines until then
  assert.equal(count(section, 'const stay = { start: card.from, end: card.to };'), 1, 'its from and its to, handed to the typed stops’ own rule');
  assert.equal(count(section, '          {tripOrder(rows).map((row, i) => <Entry key={row.id} row={row} costs={costsFor(costs, row.id)} stop={i + 1} today={today} />)}\n'), 0, 'no typed stops’ line'); // PASTLIVE-01 (2026-12-08): 0; 1, 'the typed stops’ line, as it was', until then
  assert.equal(count(section, '{live.read && live.cards.map((card) => <LiveEntry key={card.id} card={card} today={today} />)}'), 1, 'the read’s stops, alone'); // PASTLIVE-01 (2026-12-08): 'then the live stops, after it' until then
  assert.equal(count(section, '{live.read && live.cards.map((card, i) => <span key={card.id} className={TRIP.pagerDot} data-current={i === place.current} />)}'), 1, 'and a dot for each'); // PASTLIVE-01 (2026-12-08): the first card's dot the first; data-current={rows.length + i === place.current}, after the typed stops' dots, until then
  assert.doesNotMatch(section, /\blive\?\s*:|\bimage\?\s*:|\bcountry\?\s*:|\blink\?\s*:/, 'no part of the card is optional');
  assert.match(comments(SECTION), /HOME-LIVE-01 \(Alex, 2026-12-05\) — THE ROW ENDS WITH THE LIVE STOPS\./);
  assert.match(comments(SECTION), /PASTLIVE-01 \(Alex, 2026-12-08\) — THE ROW IS EVERY TRIP, FROM THE TIME TAB: one card per stop of the one read/); // PASTLIVE-01 (2026-12-08): the note that stands before it now
});

test('P3-H4 a live card in each state: the chip is the day’s, by the typed cards’ rule — COMING UP before the stay, I’M HERE with its dot and the ring’s hook during it, none after; the link is the stop’s state’s — See the plan → while it is still to come, Read the post → in any other; its page is its link in every state', async () => {
  const card = (await twoCards())[0];
  const cardOn = (today: string, state: LiveStopCard['state']): string => articlesOf(drawn({ read: true, cards: [{ ...card, state }] }, today))[0]; // PASTLIVE-01 (2026-12-08): the row's first card — no typed card before it; [WAS_HERE.length] until then
  const chipOf = (article: string): string | null => { const m = /<span class="ts-story-chip" data-status="([^"]+)" data-was-here-label="true">(<span class="ts-story-chip__dot" aria-hidden="true"><\/span>)?([^<]*)<\/span>/.exec(article); return m === null ? null : `${m[1]}|${m[2] === undefined ? '' : 'dot|'}${m[3]}`; };
  const linkOf = (article: string): string => { const m = /<a href="([^"]+)" class="ts-story-card__post" data-was-here-post-link="true">([^<]*)<\/a><\/div><\/div><\/article>$/.exec(article); if (m === null) return assert.fail('the card ends with its link'); return `${m[1]}|${m[2]}`; };
  const statusOf = (article: string): string => (/ data-stop-status="([^"]+)">/.exec(article) ?? ['', '(none)'])[1];
  const PAGE_OF = `/my-trip/${PORT_LARK_ID}`;
  // the four states, each on a day of its own: as the reader would hand them over
  const seen = (['next', 'now', 'past', 'final'] as const).map((state) => { const today = state === 'next' ? '2027-03-01' : state === 'now' ? '2027-03-06' : '2027-03-20'; const article = cardOn(today, state); return [state, statusOf(article), chipOf(article), linkOf(article)]; });
  assert.deepEqual(seen, [
    ['next', 'next', 'next|COMING UP', `${PAGE_OF}|See the plan →`],
    ['now', 'now', 'now|dot|I&#x27;M HERE', `${PAGE_OF}|Read the post →`],
    ['past', 'past', null, `${PAGE_OF}|Read the post →`],
    ['final', 'past', null, `${PAGE_OF}|Read the post →`],
  ]);
  assert.equal(READ_THE_POST, 'Read the post →');
  // the states the reader worked out on those days are those states: the fixture's own trip, read on each
  for (const [today, state] of [['2027-03-01', 'next'], ['2027-03-06', 'now'], ['2027-03-20', 'past']] as const) assert.equal((await twoCards(today))[0].state, state, `read on ${today}, the stop is ${state}`);
  // the chip follows the day the page is drawn on, the link the state the stop was read in: each by its own fact, as ruled
  assert.deepEqual([chipOf(cardOn('2027-03-06', 'next')), linkOf(cardOn('2027-03-06', 'next'))], ['now|dot|I&#x27;M HERE', `${PAGE_OF}|See the plan →`], 'the chip by the typed stops’ status rule and the day; the link by the state');
  assert.deepEqual([chipOf(cardOn('2027-03-01', 'now')), linkOf(cardOn('2027-03-01', 'now'))], ['next|COMING UP', `${PAGE_OF}|Read the post →`]);
  // the day he leaves is the next stop's, as a typed stop's is
  assert.deepEqual([statusOf(cardOn('2027-03-12', 'now')), statusOf(cardOn(TO, 'past'))], ['now', 'past']);
  // the photo's link stays out of the tab order in every state; the foot's is the one a keyboard meets
  for (const state of ['next', 'now', 'past', 'final'] as const) assert.equal(count(cardOn('2027-03-06', state), `<a href="${PAGE_OF}" tabindex="-1" aria-hidden="true" class="ts-story-card__photo">`), 1);
});

test('P3-H5 the line when the read failed: the typed cards as they are drawn with no live stop, no live card, and under the row and its dots ONE paragraph in the lede’s class with its hook; with read true there is no such line, whatever the cards’ count; the default export draws it too; no CSS rule is new (PASTLIVE-01 (2026-12-08): no card and no dot at all — the line alone, in its new words)', async () => {
  const typedOnly = drawn({ read: true, cards: [] });
  const unread = drawn({ read: false });
  const LINE = '<p class="ts-story__lede" data-was-here-unread="true">My trip could not be read just now.</p>'; // PASTLIVE-01 (2026-12-08): its new words; 'The newest stops could not be read just now.' until then
  assert.equal(railOf(unread), railOf(typedOnly), 'no card stands in: the row as empty as a read with no stop'); // PASTLIVE-01 (2026-12-08): 'the typed stops, exactly as a read with no live stop draws them' until then
  assert.deepEqual([articlesOf(unread).length, count(unread, 'data-was-here-live'), dotsOf(unread)], [0, 0, 0], 'no card and no dot'); // PASTLIVE-01 (2026-12-08): the line alone (Alex: "Yes, line only"); [9, 0, 9], 'nine cards, none live, nine dots', until then // TIMESTOP-01 (2026-12-05): Pererenan's row retired — the Time sheet draws that stop; [10, 0, 10], 'ten cards, none live, ten dots' until then
  assert.equal(count(unread, LINE), 1, 'the line, once');
  assert.ok(unread.endsWith(`</div>${LINE}</div></section>`), 'under the row and its dots, the last thing in the section');
  assert.equal(unread.replace(LINE, ''), typedOnly, 'the line is the one difference from a read with no live stop');
  assert.equal(count(unread, 'class="ts-story__lede"'), 2, 'the lede’s class, worn twice: the head’s line and this one');
  for (const read of [typedOnly, drawn({ read: true, cards: await twoCards() })]) assert.doesNotMatch(read, /data-was-here-unread|could not be read/, 'read true: no such line');
  // the default export hands the prop on as it is
  assert.equal(renderToStaticMarkup(React.createElement(WasHereSection, { today: DAY, live: { read: false } })), unread);
  assert.equal(renderToStaticMarkup(React.createElement(WasHereSection, { today: DAY, live: { read: true, cards: [] } })), typedOnly);
  // the section: the line by its word and the lede's class; nothing made up when the read failed
  const section = code(SECTION);
  assert.equal(count(section, '{!live.read && <p className={TRIP.sub} data-was-here-unread>{LIVE_STOPS_UNREAD}</p>}'), 1);
  assert.equal(count(section, "  sub: 'ts-story__lede',"), 1, 'TRIP.sub is the lede’s class');
  assert.deepEqual([count(section, 'live.read'), count(section, 'live.cards')], [3, 2], 'the read is asked three times — the cards, their dots, the line — and the cards drawn from twice');
  assert.doesNotMatch(section, /\bcatch\b|\btry\b|\?\?|\|\| \[\]/, 'no catch, no stand-in list: the section draws what it is handed');
  // no new CSS: the two new hooks are named by no rule, and the stylesheet's story rules are what they were (HOME-LIVE-02, 2026-12-06: but for the seventh difference's eight rules, set aside below — seven since HOME-LIVE-03, 2026-12-09)
  const css = code(GLOBALS);
  assert.doesNotMatch(css, /was-here-unread|was-here-live/, 'no rule names either new hook');
  assert.equal(count(css, '.ts-story__lede {'), 1, 'one rule for the lede, the head’s own');
  const port = css.slice(css.indexOf('.ts-story {'), css.indexOf('.ts-chipfade {'));
  assert.ok(port.length > 3000 && port.includes('.ts-story-card__post'), '(the story port was read: from its first rule to the rule after its last)');
  const SEVENTH = ['.ts-story-cost--two { grid-template-columns: minmax(0, 1fr) auto auto; column-gap: 14px; }', '.ts-story-cost--head { padding: 6px 0 4px; }', '.ts-story-cost__col { margin: 0; min-width: 64px; font-family: var(--font-mono); font-size: 10px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); text-align: right; }', '.ts-story-cost--two .ts-story-cost__amount { min-width: 64px; font-size: 13px; font-weight: 600; }', '.ts-story-cost__budget { color: var(--ts-fs-gold-text); }', '.ts-story-cost__actual { color: var(--ts-hero-violet-2); }', '.ts-story-cost--two .ts-story-cost__none { font-weight: 500; color: var(--ts-fs-ink-muted); }']; // HOME-LIVE-03 (2026-12-09): seven — the eighth, '.ts-story-cost__sub { display: block; … color: var(--ts-fs-ink); }', went, its line a note // HOME-LIVE-02 (2026-12-06): the seventh difference's eight rules
  assert.equal(SEVENTH.filter((rule) => port.split('\n').includes(rule)).length, 7, 'the seventh difference’s seven rules, each a line of the port'); // HOME-LIVE-03 (2026-12-09): 7; 8, 'the seventh difference’s eight rules', until then
  assert.equal(createHash('sha256').update(port.split('\n').filter((line) => !SEVENTH.includes(line)).join('\n').replace(/\s+/g, ' ').trim()).digest('hex'), 'bb447a99dbfd3624162aea0138962b3f00bda70675c07e952241bb50334750e9', 'the story port’s rules, whitespace collapsed and the seventh’s eight set aside, are what main held: HOME-LIVE-02 adds those eight and edits none'); // HOME-LIVE-03 (2026-12-09): seven set aside now — the eighth's line is a dated note, which the stylesheet read without its comments holds as blank, so the hash is main's still // HOME-LIVE-02 (2026-12-06): the eight set aside first; the whole port was what main held until then
});
