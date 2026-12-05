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
 * cards' facts (src/lib/liveStopCards.ts): twelve things a stop, and nothing else of a stop or a row. THE ONE CATCH stands there
 * (HARD GATE 2): a throw is logged and said — { read: false } — never silent, never a made-up card. The prop, `live`, is required
 * all the way down. The build's last clause, the front door law, holds the one place by reading the source; here its own code is
 * run over each hand-made break. No test here reaches a database: the catch is held by a loader of this file's own.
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
import { FLIGHT, FROM, PLACE, SALT_FLATS, STAY, TO, TRIP, TYPED, dollars, liveOf, onlyStop, type Plan } from './liveStopFixture';
import { LIVE_STOP_IMAGES, WAS_HERE, WAS_HERE_IMAGE_SRC, type WasHereImage, type WasHereRow } from '../wasHere';
import { TRIP_COSTS } from '../tripCosts';
import { headerSize, offThreeTwo, photoBytes, photoShapeViolations } from '../photoSize';
import { liveStopsAround } from '../liveStopWords';
import type { LiveStopPlace, LiveStopState } from '../liveStops';
import { liveStopCardsOf, type LiveStopCard } from '../liveStopCards';
import { frontDoorLiveOf, loadFrontDoorLive } from '../liveStopsFrontDoor';
import { WasHereView } from '@/components/landing/WasHereSection';
import LiveStopView from '@/components/trip/LiveStopView';
import * as PostPage from '@/app/my-trip/[id]/page';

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

test('P1-H1 Cebu: its row holds its photo; the file is on disk byte for byte as it reached the build — a WebP, 3 : 2 within 1% by its own header, under 400 KB; its card draws it, opening its page; its page draws it beside its title, with its credit; every photo of the log carries the one credit', async () => {
  const cebu = rowOf(CEBU);
  assert.deepEqual(cebu.image, { src: '/was-here/cebu-2026-11.webp', alt: CEBU_ALT, credit: CREDIT });
  assert.deepEqual(WAS_HERE.filter((r) => r.image === null).map((r) => r.id), [], 'every row of the log holds a photo now');
  // the file
  const bytes = photoBytes(fileOf('/was-here/cebu-2026-11.webp'));
  assert.deepEqual([bytes.length, sha256(bytes)], [133228, '15818111ae3f304600d72ac858992294d0a7eb6e6e23fdbcdb46f5850887ba75'], 'the bytes that reached the build, and no other');
  assert.deepEqual(headerSize('/was-here/cebu-2026-11.webp', bytes), { ok: true, turned: false, width: 1024, height: 683 });
  assert.ok(offThreeTwo({ width: 1024, height: 683 }) < 0.001 && bytes.length <= 400 * 1024, 'within 0.1% of 3 : 2, and under 400 KB');
  assert.deepEqual(photoShapeViolations(CEBU, '/was-here/cebu-2026-11.webp', bytes), [], 'the photo law passes it');
  // its card, by the code that already stood
  const home = renderToStaticMarkup(React.createElement(WasHereView, { rows: WAS_HERE, costs: TRIP_COSTS, today: DAY, live: { read: true, cards: [] } }));
  const card = cardOf(home, CEBU);
  assert.ok(card.startsWith(`data-was-here="${CEBU}" data-was-here-image="photo" data-stop-status="next"><a href="/my-trip/${CEBU}" tabindex="-1" aria-hidden="true" class="ts-story-card__photo"><img src="/was-here/cebu-2026-11.webp" alt="${CEBU_ALT}" loading="lazy"/></a><div class="ts-story-card__body">`), 'its photo, whole in its frame, opens its page — then the body');
  assert.ok(card.includes(`</p><span class="ts-story-card__credit">${CREDIT}</span></div><h3 class="ts-story-card__city">Cebu</h3>`), 'its credit at the stop line’s right, then its place');
  assert.equal(count(home, '<img '), WAS_HERE.length, 'a photo on every card');
  // its page: the typed view, through the route
  const page = renderToStaticMarkup(await PostPage.default({ params: Promise.resolve({ id: CEBU }) }));
  assert.equal(count(page, `<figure class="ts-post-photo" data-trip-post-section="photo"><img src="/was-here/cebu-2026-11.webp" alt="${CEBU_ALT}" class="ts-post-photo__img"/><figcaption class="ts-post-photo__credit">${CREDIT}</figcaption></figure>`), 1, 'beside its title: the photo and its credit');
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

test('P1-H2 a live stop’s photo: LIVE_STOP_IMAGES is frozen, and so is each entry; each entry is an image of the rows’ own shape — its src by the rows’ rule, its words said, the one credit, its file on disk at no more than 400 KB and within 1% of 3 : 2 by its own header; its key is shaped as a live stop’s id is and is no typed stop’s; the one file today is byte for byte the one that reached the build; an id that holds no entry has no photo', async () => {
  assert.ok(Object.isFrozen(LIVE_STOP_IMAGES), 'frozen');
  const entries = Object.entries(LIVE_STOP_IMAGES);
  assert.equal(entries.length, 1, 'one entry today');
  const { shape, max } = liveIdShape();
  const typed = new Set(WAS_HERE.map((r) => r.id));
  for (const [id, image] of entries) {
    assert.ok(Object.isFrozen(image), `${id}: its entry is frozen`);
    assert.deepEqual(Object.keys(image), ['src', 'alt', 'credit'], `${id}: an image of the rows’ own shape`);
    assert.match(image.src, WAS_HERE_IMAGE_SRC, `${id}: its src by the rows’ rule`);
    assert.equal(image.src, `/was-here/${id}.webp`, `${id}: its file is named for it`);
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
  // the one file today: the bytes that reached the build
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

test('P1-H4 the live page’s head: with a photo the hero holds the head and, beside it, the figure a typed stop’s page draws — a plain <img>, its credit under it, no hook of the typed page; with none it draws no figure; the prop is required, and the page states it — the entry held under the found stop’s own id, or null', async () => {
  const answer = await liveOf(TRIP);
  const stop = onlyStop(answer);
  const image: WasHereImage = { src: '/was-here/port-lark-2027-03.webp', alt: 'A made-up harbor at night, lamps along the wall & a ferry "in"', credit: CREDIT };
  const drawn = (photo: WasHereImage | null): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop, readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: photo }));
  const withPhoto = drawn(image);
  const without = drawn(null);
  const figure = '<figure class="ts-post-photo"><img src="/was-here/port-lark-2027-03.webp" alt="A made-up harbor at night, lamps along the wall &amp; a ferry &quot;in&quot;" class="ts-post-photo__img"/><figcaption class="ts-post-photo__credit">Photo: Alex Stuart</figcaption></figure>';
  assert.equal(count(withPhoto, figure), 1, 'the figure, as a typed stop’s page draws it — with no hook of the typed page on it');
  assert.ok(withPhoto.includes(`</header>${figure}</div><div class="ts-post-tiles">`), 'in the hero, beside the head, before the figures');
  assert.equal(withPhoto.replace(figure, ''), without, 'the photo is the one difference: with none, no figure and no frame — nothing stands in');
  assert.doesNotMatch(without, /<figure|<img|ts-post-photo/);
  assert.ok(without.includes('</header></div><div class="ts-post-tiles">'), 'the hero holds the head alone');
  assert.deepEqual([...new Set([...withPhoto.matchAll(/ (data-[a-z-]+)=/g)].map((m) => m[1]))].sort(), ['data-live-day', 'data-live-pick', 'data-live-row', 'data-live-stop', 'data-live-stop-state', 'data-trip-post-section'], 'its hooks are what they were');
  assert.equal(count(withPhoto, 'data-trip-post-section="photo"'), 0, 'the typed page’s photo hook is not drawn');
  // the prop: required
  const view = code(VIEW);
  assert.ok(view.includes('export default function LiveStopView({ stop, readAt, around, image }: {') && view.includes('  image: WasHereImage | null;\n}) {'), 'required: `image`, an image of the rows’ own type or null');
  assert.doesNotMatch(view, /image\?:|image = /, 'never optional, never defaulted');
  assert.ok(view.includes('{image !== null && (\n            <figure className="ts-post-photo">') && view.includes('<img src={image.src} alt={image.alt} className="ts-post-photo__img" />') && view.includes('<figcaption className="ts-post-photo__credit">{image.credit}</figcaption>'));
  // the page: resolved where the stop is found, by the found stop's own id; handed on
  const page = code(PAGE);
  assert.equal(count(page, 'const stop = read.stops[at]; return { stop, readAt: read.readAt, around: liveStopsAround(WAS_HERE, read.stops, at), image: Object.keys(LIVE_STOP_IMAGES).includes(stop.id) ? LIVE_STOP_IMAGES[stop.id] : null };'), 1, 'the entry the record holds under the found stop’s id — its own key, never a name every object answers to — or null');
  assert.equal(count(page, '{live !== null && <LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} />}'), 1, 'and handed to the view');
  assert.equal(count(page, 'LIVE_STOP_IMAGES'), 3, 'named three times: its import, and the two of the lookup');
  assert.equal(page.split('\n').length - 1, 112, 'the page keeps its 112 lines');
  assert.match(comments(PAGE), /HOME-LIVE-01 \(2026-12-05\): where the stop is found, its photo is resolved too — the entry src\/lib\/wasHere\.ts LIVE_STOP_IMAGES holds under the FOUND stop's own id/);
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
/** Rule 4's twelve, in the order a card holds them. */
const TWELVE = ['id', 'number', 'place', 'from', 'to', 'state', 'budgetCents', 'stayCents', 'stayName', 'flightCents', 'flightName', 'image'];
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

test('P2-H1 the cards’ facts: a card’s keys are exactly rule 4’s twelve, its place a new object of three; the stay row’s budget and vendor, the first flight’s — null and null when the stop has none; a null budget stays null; an id with no photo, or with one only a prototype answers for, has none; nothing of a day row, a tag, a why or another cost row is in a card; the stops’ order kept; a stop with no stay row is thrown by name; the leaf is pure', async () => {
  assert.ok(PLACE_IS_THE_READERS && STATE_IS_THE_READERS, 'a card’s place and state are the reader’s own types');
  const answer = await liveOf(TRIP);
  const stop = onlyStop(answer);
  const cards = liveStopCardsOf(answer.stops, { [PORT_LARK_ID]: HARBOR });
  assert.equal(cards.length, 1);
  const card = cards[0];
  assert.deepEqual(Object.keys(card), TWELVE, 'exactly the twelve, in order');
  assert.deepEqual(Object.keys(card.place), ['city', 'region', 'country']);
  assert.deepEqual(card, {
    id: PORT_LARK_ID, number: TYPED.length + 1, place: PLACE, from: FROM, to: TO, state: 'next', budgetCents: dollars(TRIP),
    stayCents: 36000, stayName: 'Harbor Hostel', flightCents: 42000, flightName: 'Lowland Air', image: HARBOR,
  });
  assert.notEqual(card.place, stop.place, 'its place is a new object — the stop’s own is not handed on');
  assert.equal(card.image, HARBOR, 'the photo is the record’s own entry');
  assert.deepEqual(JSON.parse(JSON.stringify(cards)), cards, 'wire-shaped: what a server page hands a client component');
  // nothing else of a stop or a row: the day rows' vendors, a tag, a why, the booked-via, the items, the other cost rows — all in the stop, none in its card
  const wire = JSON.stringify(cards);
  const whole = JSON.stringify(answer.stops);
  for (const held of ['Blue Gull Noodles', 'Tin Roof Bar', 'made.up_harborhostel', 'made.up_bluegull', 'a bunk by the harbor wall', 'closest bowl to the ferry', 'Farefinch', 'three days of the reef', 'Reef Pass', 'Harbor Shuttle', 'Brunch', 'Night Out', '"days"', '"rows"', '"costs"', '"spentCents"']) {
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
  assert.deepEqual([noFlight.flightCents, noFlight.flightName], [null, null], 'a stop with no flight: null and null');
  assert.deepEqual([noFlight.stayCents, noFlight.stayName, noFlight.budgetCents], [36000, 'Harbor Hostel', dollars(TRIP) - 42000]);
  // the FIRST flight, of two
  const twoFlights = liveStopCardsOf((await liveOf([...TRIP, { ...FLIGHT, id: 'flight-2', day: FROM, dollars: 77, vendor: { name: 'Gull Wings' } }])).stops, {})[0];
  assert.deepEqual([twoFlights.flightCents, twoFlights.flightName], [42000, 'Lowland Air'], 'the first cost row whose role is flight');
  // a flight with no budget and no vendor is still the flight: nulls of its own
  const bareFlight = liveStopCardsOf((await liveOf([{ ...FLIGHT, dollars: null, vendor: undefined }, ...TRIP.filter((plan) => plan !== FLIGHT)])).stops, {})[0];
  assert.deepEqual([bareFlight.flightCents, bareFlight.flightName], [null, null]);
  // a null budget, a stay with no vendor: said as null, never 0 and never a word
  const bare = liveStopCardsOf((await liveOf([{ ...STAY, dollars: null, vendor: undefined }])).stops, {})[0];
  assert.deepEqual([bare.budgetCents, bare.stayCents, bare.stayName, bare.flightCents, bare.flightName, bare.image], [null, null, null, null, null, null]);
  // two stops: the stops' order, each its own number, a place with no region
  const two = liveStopCardsOf((await liveOf([...TRIP, LODGE])).stops, { [PORT_LARK_ID]: HARBOR });
  assert.deepEqual(two.map((c) => [c.id, c.number, c.place.city, c.place.region, c.place.country, c.from, c.to, c.image === null]), [
    [PORT_LARK_ID, 3, 'Port Lark', 'Gull Coast', 'Lowland', FROM, TO, false],
    ['salt-flats-2027-03', 4, 'Salt Flats', null, 'Lowland', TO, '2027-03-16', true],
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
  assert.ok(door.includes("  try {\n    const answer = await load();\n    return { read: true, cards: liveStopCardsOf(answer.stops, LIVE_STOP_IMAGES) };\n  } catch (error) {\n    console.error('front door: the live stops could not be read —', error);\n    return { read: false };\n  }"), 'the whole of the work inside the one try; the catch logs the error, then answers { read: false }');
  assert.deepEqual([count(door, 'try {'), (door.match(/\bcatch\b/g) ?? []).length, count(door, 'console.error('), count(door, 'loadLiveStops'), count(door, 'import('), count(door, 'export ')], [1, 1, 1, 1, 1, 2], 'one try, one catch, one log, the loader named once in one dynamic import, two exports');
  assert.deepEqual([...door.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['./wasHere', './liveStopCards', './liveStops'], 'its declared imports: the photos’ record, the cards’ facts, a type of the reader’s');
  assert.ok(door.includes("import type { LiveStopsAnswer } from './liveStops';") && !/from\s*['"][^'"]*liveStopsLoad['"]/.test(door), 'the reader’s by type alone; no import declaration names the loader');
  assert.doesNotMatch(door, /\bcookies\b|\bheaders\b|\bsearchParams\b|\bparams\b|NextRequest|process\.env|prisma|\bfetch\s*\(|['"]next\//, 'nothing of a request, no env, no client, nothing of next');
  assert.match(comments(DOOR), /HARD GATE 2 \(Alex, 2026-12-05\) — "THE ONE CATCH — FALLBACK LOGIC, RULED\."/);
  assert.match(comments(DOOR), /never silent, never a made-up card\./);
  // the loader itself is as BLOG-LIVE-01 left it: it takes nothing and catches nothing
  assert.match(code(LOAD), /export function loadLiveStops\(\): Promise<LiveStopsAnswer> \{\s*return kept\(\);\s*\}/);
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
  const order = [at("if (params.tab === 'compliance') return <HomeClient offerAvailability={offerAvailability} />;"), at("redirect(typeof params.tab === 'string' ? (TAB_TO_PATH[params.tab] ?? '/') : '/');"), at('if (await isVerifiedAuthed()) {'), at('redirect(qs === \'\' ? SIGNED_IN_HOME : `${SIGNED_IN_HOME}?${qs}`);'), at('const live = await loadFrontDoorLive();'), at('return <GuestLanding ')];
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
  assert.ok(guest.includes('export default function GuestLanding({ offerAvailability, today, live }: {') && /\n {2}today: string; +live: FrontDoorLive;\n\}\) \{\n/.test(guest) && guest.includes('      <Landing\n        today={today} live={live}\n'), 'GuestLanding: taken, typed, handed to the Landing');
  assert.ok(/\n {2}today: string; +live: FrontDoorLive;\n\}\n/.test(landing) && landing.includes('export default function Landing({ onRequireAuth, onRequireLogin, today, live }: Props) {') && count(landing, '      <WasHereSection today={today} live={live} />\n') === 1, 'Landing: in its Props, taken, handed to Our Story — its one mount');
  assert.ok(section.includes('today: string; live: FrontDoorLive }) {\n  const rowRef = useRef<HTMLDivElement>(null);'), 'WasHereView: `live` in its props, required');
  assert.ok(/export default function WasHereSection\(\{ today, live \}: \{ today: string; live: FrontDoorLive \}\) \{\n {2}return <WasHereView rows=\{WAS_HERE\} costs=\{TRIP_COSTS\} today=\{today\} live=\{live\} \/>;\n\}/.test(section), 'WasHereSection: taken and handed to the view');
  for (const [file, src] of [[GUEST, guest], [LANDING, landing], [SECTION, section]] as const) {
    assert.doesNotMatch(src, /\blive\?\s*:|\blive\s*=\s*[^{=]|live \?\?|live \|\|/, `${file}: never optional, never defaulted`);
    assert.equal(count(src, "import type { FrontDoorLive } from '@/lib/liveStopCards';"), 1, `${file}: the prop’s type, a type alone, from the pure leaf`);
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
  assert.equal(lines.slice(11243).filter((l) => l.includes('violations.push(')).length, 0, 'no law pushes a violation after it: the last of the script’s laws');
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
  assert.equal(clean.said[0], `✔ The front door law passed — the front door’s live stops are read in one place: ${DOOR} is the only file under src beside the loader and the live stop page that names loadLiveStops, and the only one of the 9 live stop files that holds a catch — one; ${CARDS} imports no prisma, no next and no react; ${HOME} and ${ABOUT} name no prisma and reach the read through loadFrontDoorLive alone, once each, and no third file names it (HOME-LIVE-01).`);
  const breaks: [what: string, files: Files, says: RegExp][] = [
    ['another file under src that names the loader', plus('src/app/elsewhere/page.tsx', "import { loadLiveStops } from '@/lib/liveStopsLoad';"), /^front door law: loadLiveStops is named by \[src\/app\/elsewhere\/page\.tsx, src\/app\/my-trip\/\[id\]\/page\.tsx, src\/lib\/liveStopsFrontDoor\.ts, src\/lib\/liveStopsLoad\.ts\] — exactly three files under src, tests apart: the loader itself \(src\/lib\/liveStopsLoad\.ts\), the live stop page \(src\/app\/my-trip\/\[id\]\/page\.tsx\) and src\/lib\/liveStopsFrontDoor\.ts; another reader of the owner rows is a ruling, not an import \(HOME-LIVE-01\)$/],
    ['a component that names the loader', swap(SECTION, (src) => `${src}\nvoid loadLiveStops;`), /^front door law: loadLiveStops is named by \[src\/app\/my-trip\/\[id\]\/page\.tsx, src\/components\/landing\/WasHereSection\.tsx, src\/lib\/liveStopsFrontDoor\.ts, src\/lib\/liveStopsLoad\.ts\]/],
    ['a front door that reads some other way', swap(DOOR, (src) => src.replace('.loadLiveStops()', '.readThem()')), /^front door law: loadLiveStops is named by \[src\/app\/my-trip\/\[id\]\/page\.tsx, src\/lib\/liveStopsLoad\.ts\] — exactly three files/],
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
    ['a third page reading the front door’s stops', plus('src/app/elsewhere/page.tsx', "import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';\nexport default async function Elsewhere() { return (await loadFrontDoorLive()).read; }"), /^front door law: loadFrontDoorLive is named by \[src\/app\/about\/page\.tsx, src\/app\/elsewhere\/page\.tsx, src\/app\/page\.tsx, src\/lib\/liveStopsFrontDoor\.ts\] — exactly src\/lib\/liveStopsFrontDoor\.ts and the two pages \(src\/app\/page\.tsx, src\/app\/about\/page\.tsx\); a third page reading the owner rows is a ruling, not an import \(HOME-LIVE-01\)$/],
    ['a component calling the read itself', swap(LANDING, (src) => `${src}\nvoid loadFrontDoorLive;`), /^front door law: loadFrontDoorLive is named by \[src\/app\/about\/page\.tsx, src\/app\/page\.tsx, src\/components\/landing\/Landing\.tsx, src\/lib\/liveStopsFrontDoor\.ts\]/],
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
