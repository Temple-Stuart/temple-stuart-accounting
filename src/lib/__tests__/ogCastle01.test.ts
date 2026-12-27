/**
 * OG-CASTLE-01 (Alex, 2026-12-28) — THE LINK PREVIEW IS THE CASTLE CARD, A FINISHED PICTURE THE ROUTE HANDS OUT.
 *
 * The spec is a picture: public/brand/share-card.jpg, with its record beside the other handoffs, design-refs/og-castle-01/README.md.
 * The route, src/app/opengraph-image.tsx, draws nothing any more: it reads that one file and answers with its bytes, at the address
 * the card has always had. This file holds what stands now where ogCrest01.test.ts's T2, T3 and T4 held the card OG-CREST-01 drew.
 *
 *   K1  THE HANDOFF — the card byte for byte, by its size and its sha256; the record's folder holds README.md and nothing else; the
 *       record names the same digest and the same size;
 *   K2  THE CARD, BY ITS OWN HEADER — a JPEG of 1200 × 630, upright; it opens with SOI and ends with EOI; from its start to its first
 *       scan its segments are exactly a JFIF header, two quantisation tables, one baseline frame, four Huffman tables and the scan, so
 *       it carries no EXIF, no profile and no comment; the frame says eight bits and three channels, each at full resolution; it has
 *       one scan, and nothing stands behind that scan's data but the end of the file; it is under the ceiling the record names;
 *   K3  THE ROUTE'S CODE — nine lines: its two imports and no other, nothing from next/og; the three exports as typed; the function,
 *       which is the one read, of the one path, from the project's root, typed once, and the answer as typed. No runtime, dynamic or
 *       revalidate export; no element; no hex, no rgb(), no gradient, no style; no try, no catch, no existsSync, no ?? and no ||;
 *   K4  THE ROUTE, RUN — its own function, called here, answers with a Response: status 200, Content-Type image/jpeg, and a body that
 *       is the card's bytes, every one, by length and by sha256; the size it says is the size jpegSize() reads from what it served;
 *   K5  THE WORDS AND THE ADDRESS — the alt once in the route and once in layout.tsx, the same words, and in the record's table;
 *       layout.tsx holds no other alt; the picture's address in layout.tsx is the one it was, for Open Graph and for Twitter;
 *       src/middleware.ts lists the address once, in PUBLIC_PATHS.
 *
 * Source is read through code() only (the reader law, src/lib/sourceText.ts): every check of what the app does reads a file with its
 * comments removed. The record is read whole, through rejoin() of code() and comments(): it is a page of prose, so the reader's split
 * of it means nothing, and the page itself is the subject. The picture's bytes are read through photoBytes() (src/lib/photoSize.ts).
 * Where a check names the route's own read it is a pattern with its brackets escaped, because the reader law reads this file's code
 * line by line, strings included. Every name, word and number here is the repo's own. K4 calls the route's function and nothing
 * else: no server, no live call, no database, no clock. What the apps that draw link previews show cannot be held here. That is in
 * the PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments, rejoin } from '../sourceText';
import { jpegSize, photoBytes } from '../photoSize';
import handOut, { alt, contentType, size } from '@/app/opengraph-image';

const ROOT = process.cwd();
const CARD = 'public/brand/share-card.jpg';
/** The card as handed over: its size in bytes, and the sha256 of those bytes. Each is typed here and nowhere else in this file. */
const CARD_BYTES = 239351;
const CARD_SHA = 'a6d1af89660936f9ca2fc63f60aafcd6683ad1d5268666ae58b6df397bb77a34';
/** The weight the record says the card is kept under, in bytes. */
const CEILING = 300000;
const FOLDER = 'design-refs/og-castle-01';
const RECORD = `${FOLDER}/README.md`;
const PREVIEW = 'src/app/opengraph-image.tsx';
const LAYOUT = 'src/app/layout.tsx';
const MIDDLEWARE = 'src/middleware.ts';
const ALT = 'The Temple Stuart crest and name over a castle by the water at night';
/** The address the card has always had: the route's own, and where layout.tsx points the picture. */
const ADDRESS = '/opengraph-image';
const SITE = 'https://templestuart.com';
/**
 * The route's one read, as typed. A pattern, its brackets escaped: the reader law reads a test's code line by line, strings included,
 * for a raw read's name followed by its opening bracket.
 */
const READ = /^  const card = await readFile\(join\(process\.cwd\(\), 'public\/brand\/share-card\.jpg'\)\);$/;

const count = (text: string, part: string): number => text.split(part).length - 1;
const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
const hex = (byte: number): string => byte.toString(16).toUpperCase().padStart(2, '0');
/** A whole number as the record writes one: 1234567 is 1,234,567. */
const thousands = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
/** The record, whole: the reader's two halves of the page put back together (sourceText.ts rejoin). */
const record = (): string => rejoin(code(RECORD), comments(RECORD));
/** The card's bytes, from its file. */
const card = (): Uint8Array => photoBytes(resolve(ROOT, CARD));

interface Segment {
  readonly marker: number;
  readonly body: Uint8Array;
}

/**
 * A JPEG's segments from its start to its first scan — the scan's own header is the last — and the byte where that scan's data
 * starts. Every segment before a scan has a length: a marker that stands alone there (a restart, an early end) is refused by name.
 */
function untilScan(bytes: Uint8Array): { segments: Segment[]; data: number } {
  const segments: Segment[] = [];
  let at = 2;
  for (;;) {
    assert.ok(at + 4 <= bytes.length && bytes[at] === 0xff, `a segment starts at byte ${at}`);
    const marker = bytes[at + 1];
    assert.ok(marker >= 0xc0 && !(marker >= 0xd0 && marker <= 0xd9), `byte ${at}: a segment with a length, not the lone marker FF ${hex(marker)}`);
    const length = (bytes[at + 2] << 8) | bytes[at + 3];
    assert.ok(length >= 2 && at + 2 + length <= bytes.length, `the segment at byte ${at} ends inside the file`);
    segments.push({ marker, body: bytes.subarray(at + 4, at + 2 + length) });
    at += 2 + length;
    if (marker === 0xda) return { segments, data: at };
  }
}

// ── K1 · THE HANDOFF ─────────────────────────────────────────────────────────

test('K1 the handoff is in the tree: the card byte for byte, by its size and its sha256; the record\'s folder holds README.md and nothing else; the record names the same digest and the same size', () => {
  assert.ok(CARD.startsWith('public/'), `${CARD} is under public/`);
  assert.equal(statSync(resolve(ROOT, CARD)).size, CARD_BYTES, `${CARD}: its size on disk`);
  const bytes = card();
  assert.equal(bytes.length, CARD_BYTES, 'the bytes read are the whole file');
  assert.equal(sha256(bytes), CARD_SHA, `${CARD}: byte for byte as handed over (sha256) — never redrawn, resized, encoded again or edited`);
  assert.deepEqual(readdirSync(resolve(ROOT, FOLDER)), ['README.md'], 'the record\'s folder holds README.md and nothing else: the picture is the spec, so there is no reference page');
  const page = record();
  assert.equal(count(page, CARD_SHA), 1, 'the record names the card\'s digest, once');
  assert.equal(count(page, `| \`${CARD}\` | **The card.** ${size.width} × ${size.height}, JPEG, ${thousands(CARD_BYTES)} bytes, sha256 \`${CARD_SHA}\`. `), 1, 'in the row of its files table that names the card: the same size in pixels, the same size in bytes, the same digest');
});

// ── K2 · THE CARD, BY ITS OWN HEADER ─────────────────────────────────────────

test('K2 the card, by its own header: a JPEG of 1200 × 630, upright, from SOI to EOI; from its start to its first scan exactly a JFIF header, two quantisation tables, one baseline frame, four Huffman tables and the scan — no EXIF, no profile, no comment; eight bits, three channels, each at full resolution; one scan; under the ceiling the record names', () => {
  const bytes = card();
  assert.deepEqual(jpegSize(bytes), { ok: true, turned: false, width: 1200, height: 630 }, 'a JPEG whose frame says 1200 × 630, and nothing turns it');
  assert.deepEqual([bytes[0], bytes[1]], [0xff, 0xd8], 'it opens with SOI');
  assert.deepEqual([bytes[bytes.length - 2], bytes[bytes.length - 1]], [0xff, 0xd9], 'it ends with EOI');
  const { segments, data } = untilScan(bytes);
  assert.deepEqual(
    segments.map(({ marker }) => `FF ${hex(marker)}`),
    ['FF E0', 'FF DB', 'FF DB', 'FF C0', 'FF C4', 'FF C4', 'FF C4', 'FF C4', 'FF DA'],
    'from its start to its first scan: the JFIF header (E0), two quantisation tables (DB), one baseline frame (C0), four Huffman tables (C4), the scan (DA) — and nothing else: no EXIF (E1), no profile (E2), no comment (FE), no progressive frame (C2)',
  );
  const [jfif, brightness, colour, frame, ...rest] = segments;
  const scan = rest[rest.length - 1];
  assert.equal(String.fromCharCode(...jfif.body.subarray(0, 5)), 'JFIF\0', 'the first segment is a JFIF header');
  assert.deepEqual([jfif.body.length, jfif.body[12], jfif.body[13]], [14, 0, 0], 'which carries no thumbnail: no second picture inside the file');
  assert.deepEqual([brightness, colour].map(({ body }) => [body[0], body.length]), [[0x00, 65], [0x01, 65]], 'two quantisation tables of eight bits, one to a segment: the brightness\'s and the colour\'s');
  assert.equal(frame.body[0], 8, 'the frame says eight bits to a sample');
  assert.deepEqual([(frame.body[3] << 8) | frame.body[4], (frame.body[1] << 8) | frame.body[2]], [size.width, size.height], 'the size the route says');
  assert.equal(frame.body[5], 3, 'three channels');
  assert.deepEqual([0, 1, 2].map((k) => frame.body[7 + 3 * k]), [0x11, 0x11, 0x11], 'each channel at full resolution: the colour is not halved (4:4:4)');
  assert.deepEqual(rest.slice(0, 4).map(({ body }) => body[0]), [0x00, 0x10, 0x01, 0x11], 'four Huffman tables, one to a segment: two for the brightness and two for the colour');
  assert.deepEqual([...scan.body], [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0], 'the scan carries the three channels whole, in one pass');
  const behind: string[] = [];
  for (let at = data; at < bytes.length - 2; at += 1) if (bytes[at] === 0xff && bytes[at + 1] !== 0x00) behind.push(`FF ${hex(bytes[at + 1])} at byte ${at}`);
  assert.deepEqual(behind, [], 'one scan: no marker stands in its data, so nothing is behind the picture but the EOI that ends the file');
  assert.ok(bytes.length < CEILING, `under the ceiling: ${thousands(bytes.length)} bytes is less than ${thousands(CEILING)}`);
  assert.equal(count(record(), `kept under ${thousands(CEILING)} bytes`), 1, 'and that ceiling is the one the record names');
});

// ── K3 · THE ROUTE'S CODE ────────────────────────────────────────────────────

test('K3 the route\'s code is nine lines: its two imports and no other, nothing from next/og; the three exports as typed; the one read, of the one path, from the project\'s root, typed once; the answer as typed — no runtime, dynamic or revalidate export, no element, no hex, no rgb(), no gradient, no style, no try, no catch, no existsSync, no ?? and no ||', () => {
  const route = code(PREVIEW);
  const lines = route.split('\n').filter((line) => line.trim() !== '');
  // the imports
  assert.deepEqual(route.match(/^import\b.*$/gm), ['import { readFile } from \'node:fs/promises\';', 'import { join } from \'node:path\';'], 'its two imports, as they were, and no other');
  assert.equal((route.match(/\bimport\b/g) ?? []).length, 2, 'nothing is brought in another way');
  assert.ok(!route.includes('next/og') && !route.includes('ImageResponse'), 'nothing from next/og: the route draws nothing');
  // the one read
  assert.equal((route.match(/\breadFile\(/g) ?? []).length, 1, 'one read');
  assert.equal(count(route, CARD), 1, `of the one path, typed once: ${CARD}`);
  assert.equal(count(route, 'public/'), 1, 'and no other file under public/ is named');
  assert.equal(count(route, 'join(process.cwd(), '), 1, 'from the project\'s root');
  assert.equal(lines.filter((line) => READ.test(line)).length, 1, 'the read, as typed');
  // the exports
  assert.doesNotMatch(route, /\b(runtime|dynamic|revalidate)\b/, 'no runtime, dynamic or revalidate export: Node.js, the default, and read once, at build');
  assert.deepEqual(
    route.match(/^export\b.*$/gm),
    [`export const alt = '${ALT}';`, 'export const size = { width: 1200, height: 630 };', 'export const contentType = \'image/jpeg\';', 'export default async function Image() {'],
    'the three exports as typed, then the function, and no other export',
  );
  assert.equal((route.match(/\bexport\b/g) ?? []).length, 4, 'four exports in all');
  // the answer
  assert.equal(count(route, '\n  return new Response(new Uint8Array(card), { headers: { \'Content-Type\': contentType } });\n'), 1, 'the answer as typed: the card\'s bytes, whole, under the type the route says');
  assert.equal((route.match(/\breturn\b/g) ?? []).length, 1, 'one answer');
  // nothing is drawn
  assert.doesNotMatch(route, /<\/?[A-Za-z]/, 'no element');
  assert.doesNotMatch(route, /#[0-9A-Fa-f]{3,8}\b/, 'no hex');
  assert.doesNotMatch(route, /\brgba?\s*\(/i, 'no rgb()');
  assert.doesNotMatch(route, /gradient/i, 'no gradient');
  assert.doesNotMatch(route, /style/i, 'no style');
  // one card, one file: nothing stands in for it
  assert.doesNotMatch(route, /\btry\b/, 'no try');
  assert.doesNotMatch(route, /\bcatch\b/, 'no catch');
  assert.doesNotMatch(route, /existsSync/, 'no existsSync: the route does not ask whether the card is there');
  assert.ok(!route.includes('??'), 'no ??');
  assert.ok(!route.includes('||'), 'no ||');
  // and nothing else: the nine lines, in their order
  assert.equal(lines.length, 9, `nine lines of code: ${lines.length}`);
  assert.deepEqual(lines.slice(0, 6), [...(route.match(/^import\b.*$/gm) ?? []), ...(route.match(/^export\b.*$/gm) ?? [])], 'the imports, the exports, the function\'s opening line');
  assert.match(lines[6], READ, 'the read is the function\'s first line');
  assert.deepEqual(lines.slice(7), ['  return new Response(new Uint8Array(card), { headers: { \'Content-Type\': contentType } });', '}'], 'the answer is its second, and it closes');
});

// ── K4 · THE ROUTE, RUN ──────────────────────────────────────────────────────

test('K4 the route, run: its own function answers with a Response — status 200, Content-Type image/jpeg, and a body that is the card\'s bytes, every one, by length and by sha256; the size it says is the size jpegSize() reads from what it served', async () => {
  const answer = await handOut();
  assert.ok(answer instanceof Response, 'the route answers with a Response');
  assert.equal(answer.status, 200, 'status 200');
  assert.equal(answer.headers.get('Content-Type'), 'image/jpeg', 'Content-Type image/jpeg');
  assert.equal(contentType, 'image/jpeg', 'and that is the type the route says of itself — og:image:type, as served');
  const body = new Uint8Array(await answer.arrayBuffer());
  assert.equal(body.length, CARD_BYTES, 'the body is as long as the card');
  assert.equal(sha256(body), CARD_SHA, 'and is the card\'s bytes, every one (sha256): nothing drawn, nothing encoded again, nothing cut');
  assert.deepEqual(jpegSize(body), { ok: true, turned: false, ...size }, 'what it served reads as a JPEG, upright, and the size the route says — og:image:width and og:image:height, as served — is the size of what it served');
  assert.equal(alt, ALT, 'and the alt it says — og:image:alt, as served — is the card\'s words');
});

// ── K5 · THE WORDS AND THE ADDRESS ───────────────────────────────────────────

test('K5 the words and the address: the alt once in the route and once in layout.tsx, the same words, and in the record\'s table; layout.tsx holds no other alt; the picture\'s address in layout.tsx is the one it was, for Open Graph and for Twitter; src/middleware.ts lists it once, in PUBLIC_PATHS', () => {
  const route = code(PREVIEW);
  const layout = code(LAYOUT);
  assert.equal(count(route, `export const alt = '${ALT}';`), 1, 'the route\'s alt');
  assert.equal(count(route, ALT), 1, 'typed once there');
  assert.equal(count(layout, `        alt: "${ALT}",\n`), 1, 'layout.tsx\'s image entry says the same words');
  assert.equal((layout.match(/\balt\b/g) ?? []).length, 1, 'layout.tsx holds no other alt');
  assert.equal(count(record(), `| the route's \`alt\`, and the image entry in \`src/app/layout.tsx\` | ${ALT} |`), 1, 'the record\'s table of strings holds the same words, for both');
  // the address
  assert.equal(count(layout, `        url: "${SITE}${ADDRESS}",\n`), 1, 'Open Graph\'s picture is at the address it was');
  assert.equal(count(layout, `    images: ["${SITE}${ADDRESS}"],\n`), 1, 'Twitter\'s picture is at the same address');
  assert.equal(count(layout, ADDRESS), 2, 'layout.tsx names the address twice, and no other address under it');
  const middleware = code(MIDDLEWARE);
  assert.equal(count(middleware, `'${ADDRESS}'`), 1, 'src/middleware.ts names the address once');
  const from = middleware.indexOf('const PUBLIC_PATHS = [');
  const to = middleware.indexOf('\n];', from);
  assert.ok(from >= 0 && to > from, 'PUBLIC_PATHS is a list in src/middleware.ts');
  assert.equal(count(middleware.slice(from, to), `\n  '${ADDRESS}',\n`), 1, 'and that once is a line of PUBLIC_PATHS: the apps that draw previews hold no session');
});
