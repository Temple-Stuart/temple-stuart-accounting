/**
 * TIMESTOP-01 (Alex, 2026-12-05) — the trip log's last stop is drawn from the Time sheet.
 *
 * The typed log's last row, Pererenan (pererenan-2026-12), retires: the log is nine rows and ends at Uluwatu on 2026-12-01, and the
 * reader (src/lib/liveStops.ts, untouched) works that stay out from the Time sheet's rows by its own rules, as it works out every stop
 * after the log's last. The row's photo moves, byte for byte, into LIVE_STOP_IMAGES; its cost row goes; a typed page's corner says its
 * number alone — the "of N" counted the typed log only. Nothing else.
 *
 *   T1 the log — nine rows in trip order, its last Uluwatu, no row pererenan-2026-12; the costs nine rows, the same stops; no rental's
 *      days for it; the trip log law and the costs law pass;
 *   T2 the photo — LIVE_STOP_IMAGES' new entry is the row's own image, byte for byte as main held it, frozen, the row's note above it;
 *      the file the row named, on disk and untouched;
 *   T3 the reader, over a made-up sheet — a stay that begins where the made-up log's last row ends is a live stop, numbered after the
 *      log, with the id its rules make; with the made-up log one row longer it is none, and the stop after it keeps its number;
 *   T4 the corner — a typed page says its number alone, written up or not; no "Stop N of M" on any typed page; the words leaf gives no
 *      count and the view reads stopWords; the live page's corner as it was;
 *   T5 the page's entry — pererenan-2026-12 is no typed entry (entryOf gives null) and is a live stop's shape, so the page asks the live
 *      read; it is prerendered no more; the mount hands the view no count; the metadata's line names no total.
 *
 * The reader is driven over made-up rows only (liveStopFixture.ts: Port Lark, Salt Flats, 2027 days, made-up vendors); the trip log's
 * own rows and photo are public and are named by id. No database, no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { LIVE_STOP_IMAGES, WAS_HERE, wasHereLaw } from '../wasHere';
import { stopWords, tripOrder } from '../wasHereWords';
import { TRIP_COSTS, TRIP_MOTO_DAYS, costsOf, motoDaysOf, tripCostsLaw } from '../tripCosts';
import { postOf } from '../tripPosts';
import { EXPERIENCES } from '../experiences';
import { stopNumber } from '../tripPostWords';
import * as PageWords from '../tripPostPageWords';
import { liveStopsAround } from '../liveStopWords';
import { headerSize, photoBytes, photoShapeViolations } from '../photoSize';
import TripPostView from '@/components/trip/TripPostView';
import LiveStopView from '@/components/trip/LiveStopView';
import * as PostPage from '@/app/my-trip/[id]/page';
import { BEFORE, FROM, SALT_FLATS, TO, TRIP, TYPED, liveOf, onlyStop, readAtOf, typedStop, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const LEAF = 'src/lib/wasHere.ts';
const COSTS = 'src/lib/tripCosts.ts';
const READER = 'src/lib/liveStops.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const PAGE_WORDS = 'src/lib/tripPostPageWords.ts';
const VIEW = 'src/components/trip/TripPostView.tsx';
const LIVE_VIEW = 'src/components/trip/LiveStopView.tsx';
const PERERENAN = 'pererenan-2026-12';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** A typed page's corner: the one <p> the view draws it in. */
const cornerOf = (html: string): string => {
  const found = [...html.matchAll(/<p class="ts-post__count">([^<]*)<\/p>/g)];
  assert.equal(found.length, 1, 'one corner on the page');
  return found[0][1];
};
/** A typed stop's page, as src/app/my-trip/[id]/page.tsx hands the view its props. */
const typedPage = (id: string): string => {
  const row = WAS_HERE.find((r) => r.id === id) ?? assert.fail(`${id} is a typed stop`);
  const costs = costsOf(id) ?? assert.fail(`${id} has its costs`);
  const event = row.experienceId === null ? null : EXPERIENCES.find((e) => e.id === row.experienceId) ?? assert.fail(`${id}'s event is one of the events`);
  return renderToStaticMarkup(React.createElement(TripPostView, { row, costs, post: postOf(id), event, stop: stopNumber(WAS_HERE, id), motoDays: motoDaysOf(id), around: PageWords.stopsAround(WAS_HERE, id) }));
};

// ── T1 · THE LOG ─────────────────────────────────────────────────────────────

test('T1 the log: nine rows in trip order, its last Uluwatu — ending 2026-12-01, the seam the reader reads — and no row pererenan-2026-12; the costs: nine rows, the same stops; no rental\'s days for it; the trip log law and the costs law pass', () => {
  assert.equal(WAS_HERE.length, 9);
  const order = tripOrder(WAS_HERE);
  assert.deepEqual(order.map((r) => r.id), ['canggu-2026-07', 'danang-2026-08', 'bangkok-2026-09', 'phuket-2026-10', 'chiangmai-2026-10', 'bangkok-2026-10-21', 'siargao-2026', 'cebu-2026-11', 'uluwatu-2026-11']);
  const last = order[order.length - 1];
  assert.deepEqual([last.id, last.start, last.end], ['uluwatu-2026-11', '2026-11-20', '2026-12-01'], 'the log ends at Uluwatu, on Dec 1');
  assert.equal(WAS_HERE.some((r) => r.id === PERERENAN), false, 'no row pererenan-2026-12');
  assert.deepEqual(TRIP_COSTS.map((c) => c.stopId), order.map((r) => r.id), 'nine cost rows: the same stops, in trip order');
  assert.equal(costsOf(PERERENAN), null, 'no cost row for it');
  assert.equal(Object.keys(TRIP_MOTO_DAYS).includes(PERERENAN), false, 'no rental\'s days for it — it had none');
  assert.deepEqual(wasHereLaw({ throwOnFail: false }), [], 'the trip log law passes the nine');
  assert.deepEqual(tripCostsLaw({ throwOnFail: false }), [], 'the costs law passes the nine');
  // by source: the row, its note and its cost row are gone from the leaves; the note that names the booked-ahead stops says where it went
  assert.doesNotMatch(code(LEAF), /id: 'pererenan-2026-12'/, 'no row of it in the log');
  assert.doesNotMatch(code(COSTS), /pererenan/, 'no cost row of it');
  assert.match(comments(LEAF), /TIMESTOP-01 \(Alex, 2026-12-05\): Pererenan's row retired — the Time sheet draws that stop \(src\/lib\/liveStops\.ts\); its photo is LIVE_STOP_IMAGES' below\./);
});

// ── T2 · THE PHOTO ───────────────────────────────────────────────────────────

/** Main's src/lib/wasHere.ts :174 and :175 (ea2127d1), as the row held them: the photo's note, and its image. */
const NOTE_AT_MAIN = '// TRIPPHOTO-09 (Alex, 2026-11-06): his photo from a day there during the Canggu stay, until he has one from the stop — cropped to 3:2, the one face turned to the camera blurred, metadata stripped.';
const IMAGE_AT_MAIN = "{ src: '/was-here/pererenan-2026-12.jpg', alt: 'Sunset over Pererenan Beach, people walking along the sand and the rocks, a beach bar under the palms', credit: 'Photo: Alex Stuart' }";

test('T2 the photo: LIVE_STOP_IMAGES\' new entry is the row\'s own image, byte for byte as main held it — its src, its alt, its credit — frozen, with the row\'s note above it as the Bangkok entry\'s stands; the file the row named, on disk and untouched', () => {
  const entry = LIVE_STOP_IMAGES[PERERENAN];
  assert.deepEqual(entry, { src: '/was-here/pererenan-2026-12.jpg', alt: 'Sunset over Pererenan Beach, people walking along the sand and the rocks, a beach bar under the palms', credit: 'Photo: Alex Stuart' });
  assert.ok(Object.isFrozen(entry), 'frozen, as every entry is');
  assert.deepEqual(Object.keys(LIVE_STOP_IMAGES), ['thonglor-2026-12', PERERENAN], 'two entries: HOME-LIVE-01\'s, then this one');
  // byte for byte: the entry's line is main's :175 image inside Object.freeze, main's :174 note on the line above, after the Bangkok entry
  const lines = whole(LEAF).split('\n');
  const at = lines.findIndex((line) => line.startsWith(`  '${PERERENAN}': `));
  assert.ok(at > 0, 'the entry is in the leaf');
  assert.equal(lines[at], `  '${PERERENAN}': Object.freeze(${IMAGE_AT_MAIN}),`, 'the image, byte for byte');
  assert.equal(lines[at - 1], `  ${NOTE_AT_MAIN}`, 'the row\'s note, above it');
  assert.ok(lines[at - 2].startsWith("  'thonglor-2026-12': Object.freeze(") && lines[at - 3].startsWith('  // his photo for the stop'), 'after the Bangkok entry and its note');
  assert.equal(lines[at + 1], '});', 'the last entry');
  assert.equal(count(whole(LEAF), IMAGE_AT_MAIN), 1, 'held once — no row holds it now');
  assert.equal(count(whole(LEAF), NOTE_AT_MAIN), 1, 'and its note once');
  // the file the row named: on disk and untouched — the same bytes, the same header, and the photo law passes it as it passed the row's
  const bytes = photoBytes(resolve(ROOT, 'public', entry.src.slice(1)));
  assert.deepEqual([bytes.length, createHash('sha256').update(bytes).digest('hex')], [126115, 'c3dacc09b798d9f54bd44f862366e9cf51ea6789e9af8826978daab9d0a3c959']);
  assert.deepEqual(headerSize(entry.src, bytes), { ok: true, turned: false, width: 945, height: 630 });
  assert.deepEqual(photoShapeViolations(PERERENAN, entry.src, bytes), []);
});

// ── T3 · THE READER, OVER A MADE-UP SHEET ────────────────────────────────────

/** A second made-up stay, after Port Lark's: Salt Flats, from the day Port Lark's ends. */
const CAMP: Plan = { id: 'camp', kind: 'Dune Camp', account: '9200', day: TO, start: '15:00', minutes: null, dollars: 240, covers: [TO, '2027-03-17'], place: SALT_FLATS };

test('T3 the reader, over a made-up sheet: a stay that begins where the made-up log\'s last row ends is a live stop — numbered after the log, with the id its rules make (the city\'s slug, the year and month of its COVERS FROM); with the made-up log one row longer, ending where that stay ends, it is none, and the stop after it keeps its number; the reader as it was (PASTLIVE-01 (2026-12-08): no seam — that stay is in no typed window, a stop numbered by its date among the stops, with the id its rules make; with the made-up log one row longer it is in that row\'s window and takes its id, and the stop after it keeps its number; the reader holds no seam)', async () => {
  const typed = tripOrder(TYPED);
  assert.equal(typed[typed.length - 1].end, FROM, 'the made-up log ends the day the stay begins');
  const short = await liveOf([...TRIP, CAMP]);
  assert.deepEqual(short.stops.map((s) => [s.id, s.number, s.from, s.to]), [['port-lark-2027-03', 1, FROM, TO], ['salt-flats-2027-03', 2, TO, '2027-03-17']], 'the stay is a stop, numbered by its date among the stops — and the one after it next'); // PASTLIVE-01 (2026-12-08): 1 and 2 — no typed stop has a stay here; TYPED.length + 1 and + 2, after the log, until then
  assert.deepEqual(short.refused, []);
  // the log one row longer: a typed row over the same stay, under the id the reader would give it — as the log held Pererenan
  const longer = [...TYPED, typedStop('port-lark-2027-03', FROM, TO)];
  const long = await liveOf([...TRIP, CAMP], BEFORE, longer);
  assert.deepEqual(long.stops.map((s) => [s.id, s.number]), [['port-lark-2027-03', 1], ['salt-flats-2027-03', 2]], 'the stay the log holds is a stop still — its typed row\'s window holds it, so it takes that id'); // PASTLIVE-01 (2026-12-08): no seam; [['salt-flats-2027-03', longer.length + 1]], 'the stay the log holds is no live stop', until then
  assert.equal(long.stops[1].number, short.stops[1].number, 'the stop after it keeps its number, either way'); // PASTLIVE-01 (2026-12-08): long.stops[1] — the stay the log holds is a stop too; long.stops[0] until then
  assert.deepEqual(long.refused, [], 'and nothing is refused — the stay takes its typed row\'s id, so no id is made for it'); // PASTLIVE-01 (2026-12-08): 'the stay is before the seam, so no id is asked of it' until then
  // the reader is untouched: its seam is the typed log's last end, and a live stop's number counts the log — PASTLIVE-01 (2026-12-08): no seam: the typed log's windows, each typed id given once, every typed id taken from the start, and a stop's number its place among the stops
  const reader = code(READER);
  for (const line of ['  const windows = tripOrder(typedStops).map((stop) => {', '  const taken = new Set(typedStops.map((stop) => stop.id));', '  const given = new Set<string>();', 'number: i + 1,']) assert.equal(count(reader, line), 1, `the reader holds ${line.trim()}`); // PASTLIVE-01 (2026-12-08): the windows, taken, given and the number; '  const typed = tripOrder(typedStops);', '  const lastTyped = typed[typed.length - 1];', '  const seam = lastTyped.end;' and 'number: typedStops.length + i + 1,' until then
  assert.doesNotMatch(reader, /\bseam\b|typedStops\.length \+ i \+ 1/, 'and no seam'); // PASTLIVE-01 (2026-12-08)
  assert.equal(reader.replace(/\n$/, '').split('\n').length, 771, 'its 771 lines, as PASTLIVE-01 leaves them'); // PASTLIVE-01 (2026-12-08): the seam gone, the typed log's windows and the typed ids given; 768, 'its 768 lines, as MYTIME-01 leaves them', until then // MYTIME-01 (2026-12-08): a type's percent in hoursOf and its type; 761, 'its 761 lines, as ACCTYPE-01 leaves them', until then // ACCTYPE-01 (2026-12-08): the accounts' order, the three figures' shapes, the grouping and the three figures below LiveStop, livePartCategories gone; 621, 'its 621 lines, as DAYCOST-01 leaves them', until then // DAYCOST-01 (2026-12-07): a day's items, LiveDayItem and liveDayItemsOf, appended at its end; 588, 'its 588 lines, as DAYS-03 leaves them', until then // DAYS-03 (2026-12-07): the calendar's open day once paragraphs are published, liveJournalOpenDay, joined after liveOpenDay; 577, 'its 577 lines, as DAYBAR-01 leaves them', until then // DAYBAR-01 (2026-12-07): a part's category, livePartCategories, joined after livePartOf; 555, 'its 555 lines, as HOME-LIVE-02 leaves them', until then // HOME-LIVE-02 (2026-12-06): a cost row's paidCents and its doc joined; 553 until then
});

// ── T4 · THE CORNER ──────────────────────────────────────────────────────────

test('T4 the corner: a typed page says its number alone — "Stop 1" on Canggu, written up, "Stop 3" on Bangkok, not — and every typed page its own number, no "Stop N of M" anywhere on it; the words leaf gives no count, the view reads stopWords and takes no count; the live page\'s corner as it was', async () => {
  const canggu = typedPage('canggu-2026-07');
  assert.ok(canggu.includes('data-trip-post-kind="written"'), 'Canggu is written up');
  assert.equal(cornerOf(canggu), 'Stop 1');
  const bangkok = typedPage('bangkok-2026-09');
  assert.ok(bangkok.includes('data-trip-post-kind="stop"'), 'Bangkok is not');
  assert.equal(cornerOf(bangkok), 'Stop 3');
  tripOrder(WAS_HERE).forEach((row, i) => {
    const html = typedPage(row.id);
    assert.equal(cornerOf(html), stopWords(i + 1), `${row.id}: its number alone`);
    assert.doesNotMatch(html, /Stop \d+ of \d+/, `${row.id}: no "Stop N of M" anywhere on the page`);
  });
  // by source: the words leaf gives no count, and its index names none; the view's corner reads stopWords, and it takes no count
  assert.equal('stopCountWords' in PageWords, false, 'no stopCountWords');
  assert.doesNotMatch(code(PAGE_WORDS), /stopCountWords| of \$\{stops\}/, 'nor its words'); assert.equal((code(PAGE_WORDS).match(/\bstopWords\b/g) ?? []).length, 2, 'stopWords imported and read once, by stopsAround — the stops around a typed page, labelled here — and by nothing that counts'); // FOOTER-03 (2026-12-09): the footer's list takes the read's cards, so stopsAround labels the typed rows itself, by the ruling on its callers; /stopCountWords|\bstopWords\b| of \$\{stops\}/, 'nor its words, nor the import only it read', until then
  assert.doesNotMatch(comments(PAGE_WORDS), /stopCountWords|Stop 1 of 10|THE CRUMB/, 'its index line and its section went with it');
  assert.equal(count(code(VIEW), '<p className="ts-post__count">{stopWords(stop)}</p>'), 1, 'the corner: stopWords(stop), as a live page reads stopWords(stop.number)');
  assert.doesNotMatch(code(VIEW), /\bstops\b|stopCountWords/, 'the view takes no count');
  assert.equal(count(code(VIEW), "import { listWords, stayWords, stopWords } from '@/lib/wasHereWords';"), 1, 'stopWords rides the view\'s wasHereWords import');
  // the live page's corner, as it was
  const live = onlyStop(await liveOf(TRIP));
  const html = renderToStaticMarkup(React.createElement(LiveStopView, { stop: live, readAt: readAtOf(BEFORE), around: liveStopsAround(TYPED, [live], 0), image: null, summary: { why: null, focus: null, life: null }, own: null })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // MYWORDS-01 (2026-12-08): the view takes no `journal` — DAYS-03 (2026-12-07): the view's required `journal` — none published here (days03.test.ts draws the published ones) // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones)
  assert.equal(cornerOf(html), stopWords(live.number), 'its number alone, as it was');
  assert.equal(live.number, 1); // PASTLIVE-01 (2026-12-08): 1 — its place among the stops, no typed stop having a stay here; TYPED.length + 1, after the typed log, until then
  assert.equal(count(code(LIVE_VIEW), '<p className="ts-post__count">{stopWords(stop.number)}</p>'), 1, 'its line, as it was');
});

// ── T5 · THE PAGE'S ENTRY ────────────────────────────────────────────────────

test('T5 the page\'s entry: pererenan-2026-12 is no typed entry — entryOf, as the page holds it, gives null — and its id is of a live stop\'s shape, so the page asks the live read; it is prerendered no more; the mount hands the view no count; the metadata\'s "Stop N of my trip" names no total and stays (PASTLIVE-01 (2026-12-08): entryOf went — every id asks the live read, pererenan-2026-12 and the log\'s own alike, and a typed id\'s own parts are ownOf\'s; nothing is prerendered; the mount hands the view no count; the metadata is the live words for every id, the typed line gone)', () => {
  const page = code(PAGE);
  // PASTLIVE-01 (2026-12-08): entryOf went — one kind of trip page; its typed entry (the row, its costs, its post, its event, or null) is no page's now; ownOf, a typed id's own parts, stands in its place
  assert.doesNotMatch(page, /\bentryOf\b/, 'no entryOf'); // PASTLIVE-01 (2026-12-08): entryOf's signature counted once, 'entryOf, as it was', until then
  const signature = 'function ownOf(id: string): LiveStopOwn | null {';
  assert.equal(count(page, signature), 1, 'ownOf, where entryOf stood');
  const open = page.indexOf(signature) + signature.length;
  let depth = 1;
  let end = open;
  for (; end < page.length && depth > 0; end += 1) {
    if (page[end] === '{') depth += 1;
    else if (page[end] === '}') depth -= 1;
  }
  const body = page.slice(open, end - 1);
  assert.ok(body.includes('const row = WAS_HERE.find((r) => r.id === id);\n  if (row === undefined) return null;'), 'its body was read');
  const ownOf = new Function('WAS_HERE', 'EXPERIENCES', 'id', body) as (...args: unknown[]) => unknown;
  const ownOfId = (id: string): unknown => ownOf(WAS_HERE, EXPERIENCES, id);
  assert.equal(ownOfId(PERERENAN), null, 'no typed row, so no own parts'); // PASTLIVE-01 (2026-12-08): ownOf's; entryOf's, 'no typed entry', until then
  assert.notEqual(ownOfId('uluwatu-2026-11'), null, 'the log\'s last has its own parts still'); // PASTLIVE-01 (2026-12-08): ownOf's; entryOf's, 'the log\'s last is a typed entry still', until then
  // so the page asks the live read — and the id is of a live stop's shape, so the read is asked, not a 404 before it — PASTLIVE-01 (2026-12-08): for every id
  assert.equal(count(page, '  const live = await liveEntryOf(id);'), 1); // PASTLIVE-01 (2026-12-08): every id's; '  const entry = entryOf(id);\n  const live = entry === null ? await liveEntryOf(id) : null;' until then
  const held = /const LIVE_ID = (\/\^.+\$\/);\nconst LIVE_ID_MAX = (\d+);/.exec(page) ?? assert.fail('the page holds the shape of a live stop\'s id');
  assert.ok(new RegExp(held[1].slice(1, -1)).test(PERERENAN) && PERERENAN.length <= Number(held[2]), 'a live stop\'s shape');
  // prerendered no more: the static params are the log's nine; dynamicParams draws the rest — PASTLIVE-01 (2026-12-08): no static params at all; every id is drawn on demand
  assert.equal('generateStaticParams' in PostPage, false, 'no generateStaticParams'); // PASTLIVE-01 (2026-12-08): the log's nine, and not pererenan-2026-12, until then
  assert.equal(PostPage.dynamicParams, true);
  // the mount hands the view no count; the metadata's line names no total, and stays — PASTLIVE-01 (2026-12-08): the one mount, LiveStopView's; the metadata the live words for every id, the typed line gone with the typed page
  assert.equal(count(page, '<LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} own={live.own} />'), 1); // PASTLIVE-01 (2026-12-08): the one mount; TripPostView's, '<TripPostView row={entry.row} costs={entry.costs} post={entry.post} event={entry.event} stop={stopNumber(WAS_HERE, id)} motoDays={motoDaysOf(id)} around={stopsAround(WAS_HERE, id)} />', until then
  assert.doesNotMatch(page, /stops=\{/, 'no count handed');
  assert.equal(count(page, '`Stop ${stopNumber(WAS_HERE, id)} of my trip: where I stayed and what it cost.`'), 0, 'the typed line went'); // PASTLIVE-01 (2026-12-08): 0; 1, the typed description, until then
  assert.equal(count(page, '  const live = liveMetadataWords((await liveEntryOf(id)).stop);'), 1, 'the live words, for every id');
  assert.match(comments(PAGE), /Until then a typed stop came first, drawn by TripPostView with its costs, its post, its\n \* event, its number,/, 'the page\'s doc says so'); // PASTLIVE-01 (2026-12-08): the page's doc names the typed page that stood; /how many stops the log holds \(TIMESTOP-01, 2026-12-05: no longer — a typed page's corner says its number alone\)/, 'the mount\'s doc says so', until then
});
