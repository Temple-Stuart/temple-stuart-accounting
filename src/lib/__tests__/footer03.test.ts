/**
 * FOOTER-03 (Alex's ruling, 2026-12-09) — OUR STORY IN THE FOOTER COMES FROM THE TIME TAB: every trip of the one read, on every page with the
 * footer.
 *
 * The footer's OUR STORY column listed the typed trip log's rows (WAS_HERE) until then. It lists Stop 0 now, then one link per card of the
 * front door's one read (src/lib/liveStopsFrontDoor.ts), in the read's own order, each card's place in the words Our Story's cards title it
 * with (titlePlace) — and, when the read failed, the front door's own line as the list's last row. Every page that mounts the footer hands it
 * the read: / and /about the read they already make; /pricing, /how-it-works, /financial-software, /professional-services and the module
 * pages make it once, drawn per request; the trip page builds it over the read it already made, never a second. What is held here:
 *
 *   F1 footerStoryLinks over made-up cards: Stop 0 to /about, then each card in the cards' order, its number and its place, to its page; a
 *      card whose region is null or the city's own word, its city alone; no card, Stop 0 alone;
 *   F2 the footer, drawn: a read live, OUR STORY's rows exactly Stop 0 and the cards', each to its page, and no unread line; a failed read,
 *      Stop 0 and then the front door's line as the list's last row, and no other stop; nothing else in the footer differs;
 *   F3 each mount, by source: the five pages read once and hand the read on (the module pages through ModulePageClient), the four drawn per
 *      request; / and /about hand the read they already make; the trip page reads once and builds its footer over that read; no file under
 *      src draws the footer without it;
 *   F4 the lines that must not move: LandingFooter.tsx keeps its 214 lines, :205 to :207 as main holds them, where the registry cites them;
 *      footerWords.ts keeps its 161;
 *   L1 THE LAW: the front door law (scripts/assert-tool-registry.ts, its line 11,243), its own code run over the tree as it stands, passes;
 *      run over each break below, it refuses by name.
 *
 * Made-up everything: every card here, its id, its place and its number, is invented. Source is read through code() and comments() only (the
 * reader law). No clock and no live call: no page function is called here, for a page that awaits the read would make it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { FOOTER_STOP_ZERO_LABEL, footerStoryLinks, storyLinkParts } from '../footerWords';
import { ABOUT_PATH } from '../homePages';
import { tripPostHref } from '../tripPostWords';
import { LIVE_STOPS_UNREAD, stopWords, titlePlace } from '../wasHereWords';
import type { FrontDoorLive, LiveStopCard } from '../liveStopCards';
import LandingFooter from '@/components/landing/LandingFooter';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const LAW = 'scripts/assert-tool-registry.ts';
const FOOTER = 'src/components/landing/LandingFooter.tsx';
const WORDS = 'src/lib/footerWords.ts';
const DOOR = 'src/lib/liveStopsFrontDoor.ts';
const CARDS_LEAF = 'src/lib/liveStopCards.ts';
const HOME = 'src/app/page.tsx';
const LANDING = 'src/components/landing/Landing.tsx';
const ABOUT = 'src/app/about/page.tsx';
const PRICING = 'src/app/pricing/page.tsx';
const HOW = 'src/app/how-it-works/page.tsx';
const FS = 'src/app/financial-software/page.tsx';
const PS = 'src/app/professional-services/page.tsx';
const MODULES = 'src/app/modules/[pillar]/page.tsx';
const MODULE_CLIENT = 'src/app/modules/[pillar]/ModulePageClient.tsx';
const TRIP = 'src/app/my-trip/[id]/page.tsx';
/** The four public pages that read nothing until FOOTER-03, in the order the law lists them. */
const FOUR = [PRICING, HOW, FS, PS] as const;
/** The seven door pages, as the law lists them: the two of HOME-LIVE-01, then the five of FOOTER-03. */
const SEVEN = [HOME, ABOUT, ...FOUR, MODULES] as const;
const READ_LINE = 'const live = await loadFrontDoorLive();';
const READ_IMPORT = "import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';";
const FORCE_DYNAMIC = "export const dynamic = 'force-dynamic';";
const HANDED = '<LandingFooter live={live} />';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** A whole file, through the reader: the two halves put back together are the file (sourceText.ts rejoin). */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** React's escaping of text. */
const asHtml = (s: string): string => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;');
/** Every .ts / .tsx file under src that is no test, with its code: the list the build's law reads. */
function lawFiles(dir = 'src'): { file: string; src: string }[] {
  return readdirSync(resolve(ROOT, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' || name === 'node_modules' ? [] : lawFiles(rel);
    return /\.tsx?$/.test(name) ? [{ file: rel, src: code(rel) }] : [];
  });
}

// ── MADE-UP CARDS ────────────────────────────────────────────────────────────

const NO_LINE = { budgetCents: null, actualCents: null };
const cardOf = (id: string, number: number, city: string, region: string | null, from: string, to: string): LiveStopCard => ({
  id, number, place: { city, region, country: 'Fernmark' }, from, to, state: 'past', costs: { stay: NO_LINE, ground: NO_LINE, flightIn: NO_LINE }, image: null,
});
/** A region of its own: drawn after the city. */
const TERN = cardOf('tern-point-2031-04', 1, 'Tern Point', 'Gannet Shore', '2031-04-02', '2031-04-12');
/** No region: the city alone. */
const QUILL = cardOf('quillon-2031-05', 2, 'Quillon', null, '2031-05-01', '2031-05-09');
/** A region that is the city's own word: the city alone. */
const MARROW = cardOf('marrow-vale-2031-06', 3, 'Marrow Vale', 'Marrow Vale', '2031-06-03', '2031-06-20');
/** The read's cards, in the read's own order: COVERS FROM order, numbered 1 to N. */
const CARDS: readonly LiveStopCard[] = [TERN, QUILL, MARROW];
const READ: FrontDoorLive = { read: true, cards: [...CARDS] };
const UNREAD: FrontDoorLive = { read: false };
const STOP_ZERO = { label: FOOTER_STOP_ZERO_LABEL, href: ABOUT_PATH };

// ── F1 · THE LINKS ───────────────────────────────────────────────────────────

test('F1 footerStoryLinks over made-up cards: Stop 0 to /about, then each card in the cards’ order — its number and its place as Our Story’s cards title it — to its page; a card whose region is null or the city’s own word, its city alone; no card, Stop 0 alone', () => {
  assert.equal(ABOUT_PATH, '/about');
  assert.deepEqual(footerStoryLinks(CARDS), [
    STOP_ZERO,
    { label: 'Stop 1 | Tern Point, Gannet Shore', href: '/my-trip/tern-point-2031-04', ownPolicy: true }, // REELS-01b (2026-12-22): each stop's link carries its mark, ownPolicy — a stop's page answers with a policy of its own (next.config.ts), so the footer draws its link as a plain <a>; each expected stop link gains it, here, on the next two lines and at :112 (a label and an href alone, until then). STOP_ZERO, at :98, carries none: /about answers with the site's
    { label: 'Stop 2 | Quillon', href: '/my-trip/quillon-2031-05', ownPolicy: true }, // REELS-01b (2026-12-22): ownPolicy — see :106
    { label: 'Stop 3 | Marrow Vale', href: '/my-trip/marrow-vale-2031-06', ownPolicy: true }, // REELS-01b (2026-12-22): ownPolicy — see :106
  ], 'Stop 0, then the three cards: the region after the city; the city alone where the region is null, and where it is the city’s own word');
  // the words are the cards' own: the card's number in stopWords, its place in titlePlace, its page by the trip page's path
  footerStoryLinks(CARDS).slice(1).forEach((link, i) => {
    assert.deepEqual(link, { label: `${stopWords(CARDS[i].number)} | ${titlePlace(CARDS[i].place)}`, href: tripPostHref(CARDS[i].id), ownPolicy: true }, `${CARDS[i].id}: its words, read where they are typed`); // REELS-01b (2026-12-22): ownPolicy — see :106
  });
  // the cards' own order, never sorted: handed out of their numbers' order, drawn so
  assert.deepEqual(footerStoryLinks([MARROW, TERN]).map((link) => link.label), [FOOTER_STOP_ZERO_LABEL, 'Stop 3 | Marrow Vale', 'Stop 1 | Tern Point, Gannet Shore'], 'handed Stop 3 first, drawn first: the read’s order is the list’s');
  assert.equal(footerStoryLinks([QUILL])[1].label, 'Stop 2 | Quillon', 'a lone card keeps its own number, never its place in the list');
  assert.deepEqual(footerStoryLinks([]), [STOP_ZERO], 'no card: Stop 0 alone');
  // the footer splits each label at its one " | ": the stop, then the place — the region with it
  assert.deepEqual(storyLinkParts(footerStoryLinks([TERN])[1].label), { stop: 'Stop 1', place: 'Tern Point, Gannet Shore' });
});

// ── F2 · THE FOOTER, DRAWN ───────────────────────────────────────────────────

/** OUR STORY's list, drawn: each <li> of the story column's one list, whole. */
const storyRowsOf = (html: string): string[] => {
  const at = html.indexOf('data-footer-story="true"');
  const end = html.indexOf('data-footer-services', at);
  assert.ok(at > -1 && end > at, 'the story column, drawn before the services column');
  const lists = [...html.slice(at, end).matchAll(/<ul\b[^>]*>([\s\S]*?)<\/ul>/g)];
  assert.equal(lists.length, 1, 'the story column holds one list');
  return [...lists[0][1].matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map((m) => m[0]);
};
/** A link row's href, stop and place, as drawn. */
const linkOf = (row: string): { href: string; stop: string; place: string } => {
  const m = /^<li><a [^>]*href="([^"]+)"[^>]*><span class="ts-ft-link__stop">([^<]*)<\/span> <span class="ts-ft-link__place">([^<]*)<\/span><\/a><\/li>$/.exec(row);
  if (m === null) return assert.fail(`a link row: ${row}`);
  return { href: m[1], stop: m[2], place: m[3] };
};
const UNREAD_ROW = `<li data-footer-story-unread="true"><p class="ts-ft-disclaimer">${asHtml(LIVE_STOPS_UNREAD)}</p></li>`;
const drawn = (live: FrontDoorLive): string => renderToStaticMarkup(React.createElement(LandingFooter, { live }));
const linksAsDrawn = (cards: readonly LiveStopCard[]) => footerStoryLinks(cards).map((link) => ({ href: link.href, ...storyLinkParts(link.label) }));

test('F2 the footer drawn with a read live: OUR STORY’s rows exactly Stop 0 and the cards’, each to its page, and no unread line; with a failed read: Stop 0, then the front door’s line as the list’s last row, and no other stop — nothing else in the footer differs', () => {
  const read = drawn(READ);
  const rows = storyRowsOf(read);
  assert.deepEqual(rows.map(linkOf), linksAsDrawn(CARDS), 'Stop 0 and the three cards, in the read’s order, each its stop, its place and its page');
  assert.deepEqual(rows.map(linkOf).map((link) => link.href), ['/about', '/my-trip/tern-point-2031-04', '/my-trip/quillon-2031-05', '/my-trip/marrow-vale-2031-06']);
  assert.equal(count(read, 'data-footer-story-unread'), 0, 'a read live: no unread line');
  assert.equal(count(read, asHtml(LIVE_STOPS_UNREAD)), 0, 'and none of its words');
  // a read with no card: Stop 0 alone, and still no unread line — an empty read is a read
  const empty = drawn({ read: true, cards: [] });
  assert.deepEqual(storyRowsOf(empty).map(linkOf), linksAsDrawn([]), 'an empty read: Stop 0 alone');
  assert.equal(count(empty, 'data-footer-story-unread'), 0);
  // a failed read: Stop 0, then the front door's own line, the list's last row — and no other stop
  const unread = drawn(UNREAD);
  const unreadRows = storyRowsOf(unread);
  assert.equal(unreadRows.length, 2, 'two rows');
  assert.deepEqual(linkOf(unreadRows[0]), linksAsDrawn([])[0], 'Stop 0, first');
  assert.equal(unreadRows[1], UNREAD_ROW, 'then the front door’s line, in the footer’s own small-text class, the last row');
  assert.equal(count(unread, 'data-footer-story-unread'), 1, 'once');
  assert.equal(count(unread, 'href="/my-trip/'), 0, 'and no stop of any trip');
  // nothing else differs: outside the story list the three drawings are one
  const outside = (html: string): string => { const at = html.indexOf('data-footer-story="true"'); const list = html.indexOf('<ul', at); const end = html.indexOf('</ul>', list); return html.slice(0, list) + html.slice(end); };
  assert.equal(outside(unread), outside(read), 'a failed read changes the story list alone');
  assert.equal(outside(empty), outside(read), 'and so does an empty one');
});

// ── F3 · THE MOUNTS ──────────────────────────────────────────────────────────

test('F3 each mount by source: the five pages read once and hand the read to the footer (the module pages through ModulePageClient); the four are drawn per request; / and /about hand the read they already make; the trip page reads once and builds its footer through frontDoorLiveOf over that read; no file under src draws the footer without it', () => {
  for (const page of [...FOUR, MODULES]) {
    const src = code(page);
    assert.equal(count(src, 'loadFrontDoorLive('), 1, `${page}: the read, called once`);
    assert.equal(count(src, READ_LINE), 1, `${page}: ${READ_LINE}`);
    assert.equal(count(src, READ_IMPORT), 1, `${page}: imported from the front door’s file`);
    assert.equal(count(src, FORCE_DYNAMIC), 1, `${page}: drawn per request, never at build`);
    const opens = src.search(/^export default async function \w+\(/m);
    assert.ok(opens > -1 && src.indexOf(READ_LINE) > opens, `${page}: the read inside its async page function, once per request`);
  }
  for (const page of FOUR) assert.equal(count(code(page), HANDED), 1, `${page}: the footer, handed the read`);
  // the module pages: the read handed on, and the client page draws the footer with it
  assert.equal(count(code(MODULES), '<ModulePageClient pillar={def} availability={availability} live={live} />'), 1, 'the module page hands the read on');
  const client = code(MODULE_CLIENT);
  assert.equal(count(client, "import type { FrontDoorLive } from '@/lib/liveStopCards';"), 1, 'the read’s type alone, from the pure leaf');
  assert.match(client, /export default function ModulePageClient\(\{ pillar, availability, live \}: \{[\s\S]*?\n {2}live: FrontDoorLive;\n\}\) \{/, 'taken, typed and required');
  assert.equal(count(client, HANDED), 1, 'and handed to the footer');
  assert.doesNotMatch(client, /loadFrontDoorLive|liveStopsFrontDoor|loadLiveStops|prisma/, 'a client page reads nothing: it is handed the read');
  // / and /about: the read they already make
  assert.equal(count(code(HOME), READ_LINE), 1, '/ reads once, as it did');
  assert.equal(count(code(LANDING), HANDED), 1, 'and Landing.tsx hands the footer the read it takes');
  assert.equal(count(code(ABOUT), 'loadFrontDoorLive('), 1, '/about reads once, as it did');
  assert.equal(count(code(ABOUT), HANDED), 1, 'and hands the footer that read');
  // the trip page: one read, and its footer built over it — never the front door's own read, a second
  const trip = code(TRIP);
  assert.equal(count(trip, 'loadLiveStops('), 1, 'the trip page calls the loader once');
  assert.equal(count(trip, 'const read = await loadLiveStops();'), 1);
  assert.equal(count(trip, 'footer: await frontDoorLiveOf(async () => read)'), 1, 'its footer: the cards of that read');
  assert.equal(count(trip, '<LandingFooter live={live.footer} />'), 1, 'handed to the footer');
  assert.doesNotMatch(trip, /\bloadFrontDoorLive\b/, 'and never the front door’s own read');
  // no file under src draws the footer without the read
  const files = lawFiles();
  assert.deepEqual(files.filter((f) => f.src.includes('<LandingFooter')).map((f) => f.file).sort(), [...FOUR, ABOUT, TRIP, MODULE_CLIENT, LANDING].sort(), 'the eight mounts');
  for (const { file, src } of files) assert.equal(count(src, '<LandingFooter'), count(src, '<LandingFooter live={'), `${file}: every mount hands the read`);
  assert.deepEqual(files.filter((f) => f.src.includes('<LandingFooter />')).map((f) => f.file), [], 'no <LandingFooter /> anywhere under src');
});

// ── F4 · THE LINES THAT DO NOT MOVE ──────────────────────────────────────────

test('F4 LandingFooter.tsx keeps its 214 lines, :205 to :207 as main holds them, where the registry cites them; footerWords.ts keeps its 161', () => {
  const footer = whole(FOOTER).split('\n');
  assert.equal(footer.length, 215, '214 lines and the last line break');
  assert.deepEqual(footer.slice(204, 207), [
    '            <Link href="/how-pricing-works" className="ts-ft-legal__link">PRICING</Link>',
    '            <Link href="/terms" className="ts-ft-legal__link">TERMS</Link>',
    '            <Link href="/privacy" className="ts-ft-legal__link">PRIVACY</Link>',
  ], ':205, :206 and :207, as main holds them');
  const law = code(LAW).split('\n');
  assert.deepEqual([221, 222, 223].map((i) => [':205', ':207', ':206'].filter((n) => law[i].includes(`LandingFooter.tsx${n}`))), [[':205'], [':207'], [':206']], 'the registry’s lines 222 to 224 cite them there');
  assert.equal(whole(WORDS).split('\n').length, 162, 'footerWords.ts: 161 lines and the last line break');
});

// ── L1 · THE LAW ─────────────────────────────────────────────────────────────

test('L1 the front door law, its own code run over the tree as it stands, passes; over each break — a door page reading twice, naming the loader, naming the client, reading from elsewhere, reading nothing, gone; an eighth page; the trip page’s second read; frontDoorLiveOf named by a third file or by the front door alone — it refuses by name', () => {
  const lines = code(LAW).split('\n');
  assert.equal(lines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const line = lines[11242].trimEnd();
  assert.ok(line.startsWith("}); { const before = violations.length; const FD = 'src/lib/liveStopsFrontDoor.ts';"), 'the front door law, on line 11,243');
  assert.equal(count(line, "'") % 2, 0, 'its single quotes pair (the activity law blanks quoted spans over the law’s code)');
  const compiled = ts.transpileModule(line.slice('}); '.length), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  type Files = readonly { file: string; src: string }[];
  const run = (files: Files): { violations: string[]; said: string[] } => {
    const violations: string[] = [];
    const said: string[] = [];
    new Function('violations', 'srcFiles', 'console', compiled)(violations, files, { log: (words: string): void => { said.push(words); } });
    return { violations, said };
  };
  const tree = lawFiles();
  const srcOf = (file: string): string => { const held = tree.find((f) => f.file === file); if (held === undefined) return assert.fail(`${file} is under src`); return held.src; };
  const swap = (file: string, change: (src: string) => string): Files => { const was = srcOf(file); const now = change(was); assert.notEqual(now, was, `(the break changes ${file})`); return tree.map((f) => (f.file === file ? { file, src: now } : f)); };
  const plus = (file: string, src: string): Files => { assert.ok(!tree.some((f) => f.file === file), `(${file} is a made-up file)`); return [...tree, { file, src }]; };
  const minus = (file: string): Files => { srcOf(file); return tree.filter((f) => f.file !== file); };
  // the tree as it stands: nothing said but the pass
  const clean = run(tree);
  assert.deepEqual(clean.violations, [], 'of the tree as it stands the law says nothing');
  assert.deepEqual(clean.said, [`✔ The front door law passed — the front door’s live stops are read in one place: ${DOOR} is the only file under src beside the loader, the live stop page, the guests’ route (src/app/api/operations/hosted-events/guests/route.ts — by ruling, HOST-05b 2026-12-19) and the read of who is going (src/lib/operations/eventPeopleRead.ts — by ruling, EVENTGUESTS-01 2026-12-24: each of the two asks the kept answer whether a trip page hands an event, and answers nothing of a row) that names loadLiveStops, and the only one of the 9 live stop files that holds a catch — one; ${CARDS_LEAF} imports no prisma, no next and no react; the seven pages (${SEVEN.join(', ')}) name no prisma and reach the read through loadFrontDoorLive alone, once each, and no eighth file names it; frontDoorLiveOf is named by ${DOOR} and ${TRIP} alone — the trip page’s footer drawn from its own read (FOOTER-03, Alex 2026-12-09: the footer’s Our Story on every page that mounts it; two pages until then) (HOME-LIVE-01).`]); // EVENTGUESTS-01 (2026-12-24): and the read of who is going, a fifth namer, by ruling — the guests’ route the last named until then // HOST-05b (2026-12-19): the guests’ route a namer of loadLiveStops beside the loader and the live stop page, by ruling (the front door law’s clause re-said); `beside the loader and the live stop page that names loadLiveStops` until then
  const doors = (extra: readonly string[]): string => `front door law: loadFrontDoorLive is named by [${[DOOR, ...SEVEN, ...extra].sort().join(', ')}] — exactly ${DOOR} and the seven pages (${SEVEN.join(', ')}); an eighth page reading the owner rows is a ruling, not an import (HOME-LIVE-01)`;
  const livers = (named: readonly string[]): string => `front door law: frontDoorLiveOf is named by [${[...named].sort().join(', ')}] — exactly ${DOOR} and ${TRIP}: the trip page draws its footer from its own read, never a second (HOME-LIVE-01)`;
  const breaks: [what: string, files: Files, says: readonly string[]][] = [
    ['a door page reading twice', swap(PRICING, (src) => src.replace(READ_LINE, `${READ_LINE} const again = await loadFrontDoorLive();`)), [`front door law: ${PRICING} calls loadFrontDoorLive 2 time(s) — exactly once, imported from @/lib/liveStopsFrontDoor (HOME-LIVE-01)`]],
    ['a door page naming the loader', swap(HOW, (src) => src.replace('await loadFrontDoorLive()', "await (await import('@/lib/liveStopsLoad')).loadLiveStops()")), [`front door law: ${HOW} names loadLiveStops — the page reaches the read through loadFrontDoorLive alone (HOME-LIVE-01)`, `front door law: ${HOW} calls loadFrontDoorLive 0 time(s) — exactly once, imported from @/lib/liveStopsFrontDoor (HOME-LIVE-01)`]],
    ['an eighth page naming loadFrontDoorLive', plus('src/app/elsewhere/page.tsx', `${READ_IMPORT}\nexport default async function Elsewhere() { return (await loadFrontDoorLive()).read; }`), [doors(['src/app/elsewhere/page.tsx'])]],
    ['the trip page calling loadFrontDoorLive: a second read', swap(TRIP, (src) => src.replace("import { frontDoorLiveOf } from '@/lib/liveStopsFrontDoor';", READ_IMPORT).replace('footer: await frontDoorLiveOf(async () => read)', 'footer: await loadFrontDoorLive()')), [doors([TRIP]), livers([DOOR])]],
    ['frontDoorLiveOf named by a third file', plus('src/lib/elsewhere.ts', "import { frontDoorLiveOf } from './liveStopsFrontDoor';\nexport const again = () => frontDoorLiveOf(async () => ({ stops: [] }));"), [livers([DOOR, TRIP, 'src/lib/elsewhere.ts'])]],
    ['the trip page building its footer some other way', swap(TRIP, (src) => src.replace("import { frontDoorLiveOf } from '@/lib/liveStopsFrontDoor'; ", '').replace('footer: await frontDoorLiveOf(async () => read)', 'footer: { read: false }')), [livers([DOOR])]],
    ['a door page naming the client', swap(FS, (src) => `import { prisma } from '@/lib/prisma';\n${src}`), [`front door law: ${FS} names prisma — the page reaches the read through loadFrontDoorLive alone (HOME-LIVE-01)`]],
    ['a door page taking the read from another module', swap(PS, (src) => src.replace("from '@/lib/liveStopsFrontDoor'", "from '@/lib/elsewhere'")), [`front door law: ${PS} calls loadFrontDoorLive 1 time(s) — exactly once, imported from @/lib/liveStopsFrontDoor (HOME-LIVE-01)`]],
    ['the module page reading nothing', swap(MODULES, (src) => src.replace(READ_LINE, 'const live = { read: false } as const;')), [`front door law: ${MODULES} calls loadFrontDoorLive 0 time(s) — exactly once, imported from @/lib/liveStopsFrontDoor (HOME-LIVE-01)`]],
    ['a door page gone', minus(PRICING), [`front door law: ${PRICING} is not on file — the clause reads it (HOME-LIVE-01)`]],
    ['the client module page calling the read itself', swap(MODULE_CLIENT, (src) => `${src}\nvoid loadFrontDoorLive;`), [doors([MODULE_CLIENT])]],
    ['a door page naming the sheet’s reader', swap(HOW, (src) => `${src}\nvoid readLiveStops;`), [`front door law: ${HOW} names readLiveStops — the page reaches the read through loadFrontDoorLive alone (HOME-LIVE-01)`]],
  ];
  for (const [what, files, says] of breaks) {
    const { violations, said } = run(files);
    for (const sentence of says) assert.ok(violations.includes(sentence), `${what}: the law says «${sentence}» — it said ${JSON.stringify(violations)}`);
    assert.ok(violations.every((violation) => violation.startsWith('front door law: ') && violation.endsWith(' (HOME-LIVE-01)')), `${what}: each sentence is the law’s own, by name`);
    assert.deepEqual(said, [`✖ The front door law FAILED — ${violations.length} violation(s).`], `${what}: and the verdict says how many`);
  }
  assert.equal(breaks.length, 12);
});
