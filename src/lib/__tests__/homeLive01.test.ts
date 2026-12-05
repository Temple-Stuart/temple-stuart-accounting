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
 * The live stops are built from ./liveStopFixture.ts — the made-up trip blogLive01.test.ts builds its own from. Source is read through
 * code() and comments() only; a photo's bytes through photoBytes (src/lib/photoSize.ts), the one place a photo is read. Made-up
 * everything but the trip log's own rows and photos: a place ("Port Lark, Gull Coast, Lowland"), vendors, 2027 days, amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import { TRIP, TYPED, liveOf, onlyStop } from './liveStopFixture';
import { LIVE_STOP_IMAGES, WAS_HERE, WAS_HERE_IMAGE_SRC, type WasHereImage, type WasHereRow } from '../wasHere';
import { TRIP_COSTS } from '../tripCosts';
import { headerSize, offThreeTwo, photoBytes, photoShapeViolations } from '../photoSize';
import { liveStopsAround } from '../liveStopWords';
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
  const home = renderToStaticMarkup(React.createElement(WasHereView, { rows: WAS_HERE, costs: TRIP_COSTS, today: DAY }));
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
