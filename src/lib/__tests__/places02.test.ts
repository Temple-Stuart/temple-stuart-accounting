/**
 * PLACES-02 (Alex, 2026-12-07) — a live stop's places on its page: the owner's editor, and the list of every place he went.
 *
 * THE SHARED PIECES: StopSummaryPanel.tsx's SAME and JSON_BODY are exported, the file otherwise as main holds it; stopPlaces.ts's
 * placeDayWords (a place's day and hours) and placeWhenWords (and its vendor) — an entry's when built by the second, byte for byte.
 * THE EDITOR (src/components/trip/StopPlacesPanel.tsx): client-only, built the way the summary panel is — GET ?stop with redirect
 * 'manual', Write POSTs { stop }, Publish PATCHes { stop, lines } with each box's three lines (an empty box null, anything else as
 * typed, no fact); only a 200 JSON draws it, a 5xx its words, anything else nothing; the boxes open on the newest lines.
 * THE READ AND THE LOADER (src/lib/stopPlacesRead.ts, src/lib/liveStopsLoad.ts, the page): one query of the owner's published lines,
 * no draft column, by stop id; the kept read reads it under 'live-stops-6'; the page hands each stop its lines, or none.
 * THE LIST (src/components/trip/LiveStopView.tsx): drawn only with published lines — a head of four column words, then a row a place:
 * its day and hours (a link that opens its day), its name, its stars, and each line that is not null under its column word. The chips
 * are gone.
 * THE LOOK (src/app/globals.css) and THE WORDS (src/lib/liveStopWords.ts): the places' rules byte for byte after the panel's, the
 * chips' rules gone; each word typed once.
 *
 * Made-up everything, through liveStopFixture.ts: Port Lark's stop, its vendors, its lines and its 2027 days. The view and the panel
 * are drawn with renderToStaticMarkup; the read runs over a stand-in table; the requests over a stand-in fetch; sources are read
 * through code() and comments() (the reader law). No database, no request, no clock, no paid call.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { OWNER, STAY, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';
import type { LiveStop, LiveStopsAnswer } from '../liveStops';
import { dayLabel } from '../tripPostWords';
import { JOIN } from '../tripPostPageWords';
import { ledgerStarsWords } from '../operations/ledger';
import {
  LIVE_NOTES_LABEL, LIVE_PLACES_LABEL, LIVE_PLACES_SUMS_UP, LIVE_PLACE_HEAD, LIVE_SUMMARY_NOTE, LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_PUBLISH,
  LIVE_SUMMARY_REWRITE, LIVE_SUMMARY_WRITE, LIVE_WHAT_LABEL, LIVE_WHY_WENT_LABEL, livePlacesCountWords, liveRowWhenWords, liveSectionWords,
  liveStopsAround, liveSummaryDraftWords, liveSummaryNoWords, liveSummaryPublishedWords,
} from '../liveStopWords';
import { PLACE_LINE_MAX, placeDayWords, placeLineOf, placeTextsOf, placeWhenWords, placesEntriesOf, type PlaceFacts, type PlaceLine, type PlaceText } from '../stopPlaces';
import { StopPlacesReadError, readPublishedPlaces } from '../stopPlacesRead';
import LiveStopView, { LIVE_SECTION_IDS } from '@/components/trip/LiveStopView';
import { JSON_BODY, SAME, send, type Reply } from '@/components/trip/StopSummaryPanel';
import StopPlacesPanel, {
  PLACES_ROUTE, PlacesPanelView, boxesOf, linesAtOf, newestLines, placesPanelOf, placesPublishInit, placesReadInit, placesReadUrl, placesRowOf,
  placesWriteInit, sentLine, type PlaceBox, type PlacesRow,
} from '@/components/trip/StopPlacesPanel';

Object.assign(globalThis, { React });

const PANEL = 'src/components/trip/StopPlacesPanel.tsx';
const SUMMARY_PANEL = 'src/components/trip/StopSummaryPanel.tsx';
const PLACES_FILE = 'src/lib/stopPlaces.ts';
const LEAF = 'src/lib/liveStopWords.ts';
const READ = 'src/lib/stopPlacesRead.ts';
const LOAD = 'src/lib/liveStopsLoad.ts';
const PAGE = 'src/app/my-trip/[id]/page.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const JOURNAL = 'src/components/trip/LiveStopJournal.tsx';
const TYPED_VIEW = 'src/components/trip/TripPostView.tsx';
const ROUTE = 'src/app/api/operations/stop-places/route.ts';
const GLOBALS = 'src/app/globals.css';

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

// ── THE MADE-UP STOP: Port Lark, five places ─────────────────────────────────
// Two days of places marked went, each with a vendor: one with all three lines, one with its how alone, one whose how holds markup,
// one with its why alone, one with none. The stay is a cost row and never a place. Typed out of the page's order.

const D2 = '2027-03-05';
const D3 = '2027-03-06';
const PLANS: readonly Plan[] = [
  { id: 'pier-06', kind: 'Pier Walk', account: '9960', day: D3, start: '21:00', minutes: 30, dollars: null, vendor: { name: 'Old Pier' }, record: { outcome: 'done' } },
  STAY,
  { id: 'tea-06', kind: 'Tea', account: '9500', day: D3, start: '16:00', minutes: 60, dollars: 6, vendor: { name: 'Lamp & Kettle' }, record: { outcome: 'done', what: 'Read the ferry notes' } },
  { id: 'kayak-05', kind: 'Kayak', account: '9960', day: D2, start: '08:00', minutes: 120, dollars: 30, vendor: { name: 'Gull Cove Kayaks', why: 'the calm water before noon' }, record: { outcome: 'done', cents: 3000, rating: 4, notes: 'Glassy water', what: 'Mapped the cove' } },
  { id: 'supper-06', kind: 'Supper', account: '9500', day: D3, start: '19:00', minutes: 90, dollars: 18, vendor: { name: 'Quay Kitchen', why: 'open late' }, record: { outcome: 'done', rating: 5, notes: 'Loud room' } },
  { id: 'brunch-05', kind: 'Brunch', account: '9500', day: D2, start: '11:00', minutes: 60, dollars: 9, vendor: { name: 'Blue Gull Noodles' }, record: { outcome: 'done', note: 'Two noodle bowls', notes: 'Slow and warm' } },
];
let memo: Promise<LiveStopsAnswer> | undefined;
const theAnswer = (): Promise<LiveStopsAnswer> => {
  if (memo === undefined) memo = liveOf(PLANS);
  return memo;
};
const theStop = async (): Promise<LiveStop> => onlyStop(await theAnswer());

const text = (why: string | null, how: string | null, what: string | null): PlaceText => ({ why, how, what });
/** The made-up published lines, one for each place in its order: kayak, brunch, tea, supper, pier. */
const TEXTS: readonly PlaceText[] = [
  text('I went for the calm water before noon.', 'The water was glassy all morning.', 'I mapped the whole cove.'),
  text(null, 'A slow, warm table.', null),
  text(null, 'A <b>quiet</b> table & a kettle.', 'I read the ferry notes.'),
  text('It was the one kitchen open late.', null, null),
  text(null, null, null),
];
const linesOf = async (texts: readonly PlaceText[]): Promise<PlaceLine[]> => placesEntriesOf(await theStop()).map((entry, i) => placeLineOf(entry, texts[i]));
const NO_SUMMARY = { why: null, focus: null, life: null } as const;
const pageOf = async (places: readonly PlaceLine[]): Promise<string> => {
  const answer = await theAnswer();
  return renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: NO_SUMMARY, places }));
};
const placesSectionOf = (page: string): string | null => {
  const at = page.indexOf(`<section id="${LIVE_SECTION_IDS.picks}"`);
  return at === -1 ? null : elementAt(page, at, 'section');
};
const COLUMNS = [['why', LIVE_WHY_WENT_LABEL], ['how', LIVE_NOTES_LABEL], ['what', LIVE_WHAT_LABEL]] as const;
/** One place's row as the list draws it. */
const rowHtml = (line: PlaceLine): string => `<li class="ts-live-places__row"><div class="ts-live-places__place"><a href="#live-journal" class="ts-live-places__when" data-live-pick="${line.day}">${esc(placeDayWords(line))}</a><span class="ts-live-places__name">${esc(line.vendor)}</span>${line.stars === null ? '' : `<span class="ts-live-places__stars">${ledgerStarsWords(line.stars)}</span>`}</div>${COLUMNS.map(([key, word]) => {
  const said = line[key];
  return said === null ? '' : `<p class="ts-live-places__line ts-live-places__line--${key}"><span class="ts-live-places__label">${word}</span>${esc(said)}</p>`;
}).join('')}</li>`;
const HEADS_HTML = '<li class="ts-live-places__heads"><span class="ts-live-places__head">Place</span><span class="ts-live-places__head">Why I went</span><span class="ts-live-places__head">How it went</span><span class="ts-live-places__head">What I got done</span></li>';
const listHtml = (lines: readonly PlaceLine[]): string => `<div class="ts-post-card ts-live-places-card"><ul class="ts-live-places">${HEADS_HTML}${lines.map(rowHtml).join('')}</ul></div>`;

// ── S · THE SHARED PIECES ────────────────────────────────────────────────────

test('S1 placeDayWords is dayLabel, JOIN, the row’s when-line; placeWhenWords is that, JOIN, the vendor — and every entry’s when is built by it, byte for byte as main built it', async () => {
  const facts: PlaceFacts = { day: D2, start: '08:00', end: '10:00', kind: 'Kayak', items: null, vendor: 'Gull Cove Kayaks', stars: 4 };
  assert.equal(placeDayWords(facts), 'Fri Mar 5 · Kayak · 8–10am');
  assert.equal(placeWhenWords(facts), 'Fri Mar 5 · Kayak · 8–10am · Gull Cove Kayaks');
  for (const one of [facts, { ...facts, items: 'Two noodle bowls', start: '11:00', end: '12:00' }, { ...facts, start: '19:00', end: '20:30', stars: null }]) {
    assert.equal(placeDayWords(one), [dayLabel(one.day), liveRowWhenWords(one)].join(JOIN));
    assert.equal(placeWhenWords(one), [dayLabel(one.day), liveRowWhenWords(one), one.vendor].join(JOIN));
  }
  const stop = await theStop();
  const rows = stop.days.flatMap((day) => day.rows);
  const entries = placesEntriesOf(stop);
  assert.deepEqual(entries.map((entry) => entry.kind), ['Kayak', 'Brunch', 'Tea', 'Supper', 'Pier Walk'], 'in day order, each day’s rows as the page draws them — never the stay');
  for (const entry of entries) {
    const row = rows.find((r) => r.day === entry.day && r.kind === entry.kind) ?? assert.fail(entry.kind);
    assert.equal(entry.when, [dayLabel(row.day), liveRowWhenWords(row), row.vendor].join(JOIN), `${entry.kind}: as main built it`);
    assert.equal(entry.when, placeWhenWords(entry), `${entry.kind}: placeWhenWords`);
  }
  assert.equal(entries[1].when, 'Fri Mar 5 · Two noodle bowls · 11am–12pm · Blue Gull Noodles', 'a row’s items name it, as the page does');
  const src = code(PLACES_FILE);
  assert.equal(count(src, 'export function placeDayWords(facts: PlaceFacts): string {\n  return [dayLabel(facts.day), liveRowWhenWords(facts)].join(JOIN);\n}'), 1);
  assert.equal(count(src, 'export function placeWhenWords(facts: PlaceFacts): string {\n  return [placeDayWords(facts), facts.vendor].join(JOIN);\n}'), 1);
  assert.equal(count(src, 'when: placeWhenWords(facts),'), 1, 'entryOfRow’s when');
  assert.equal(count(src, '.join(JOIN)'), 2, 'the when is built in one place');
  assert.match(comments(PLACES_FILE), /placeDayWords\(facts\) {13}PLACES-02 \(2026-12-07\)/, 'the header names them, dated');
});

test('S2 SAME and JSON_BODY are exported, as they were — and nothing else of StopSummaryPanel.tsx changes', () => {
  assert.deepEqual(SAME, { redirect: 'manual', credentials: 'same-origin' });
  assert.deepEqual(JSON_BODY, { 'Content-Type': 'application/json' });
  const panel = code(SUMMARY_PANEL);
  assert.equal(count(panel, "export const SAME = { redirect: 'manual', credentials: 'same-origin' } as const;"), 1);
  assert.equal(count(panel, "export const JSON_BODY = { 'Content-Type': 'application/json' } as const;"), 1);
  const asMain = whole(SUMMARY_PANEL).replace('export const SAME = ', 'const SAME = ').replace('export const JSON_BODY = ', 'const JSON_BODY = ');
  assert.deepEqual([asMain.length, sha256(asMain)], [17747, '5c550e86a00e92f242ad00099c66da2b90f41c36a617248bdf29b4a1b6a1d122'], 'the two words aside, as main (e3c4e91b) holds it');
});

// ── E · THE EDITOR ───────────────────────────────────────────────────────────

const STOP_ID = 'port-lark-2027-03';
const EARLY = '2027-03-05T07:10:00.000Z';
const LATE = '2027-03-06T21:45:00.000Z';
/** The draft's lines, and the lines as the owner published them after his edits. */
const DRAFTED = (): Promise<PlaceLine[]> => linesOf(TEXTS);
const EDITED = async (): Promise<PlaceLine[]> => (await linesOf(TEXTS)).map((line, i) => (i === 0 ? { ...line, why: 'The calm water, before the wind came up.' } : i === 3 ? { ...line, how: 'Loud and happy, as ever.' } : line));
const answered = (status: number, body: Readonly<Record<string, unknown>> | null): Reply => ({ kind: 'answered', status, body });
/** GET's answer as the route builds it: the stop, its draft, its published lines, how many places it holds now. */
const getBody = (draft: unknown, published: unknown, entries: unknown = 5): Record<string, unknown> => ({ stop: STOP_ID, draft, published, entries });
const noop = (): void => undefined;
const panelHtml = (props: Partial<React.ComponentProps<typeof PlacesPanelView>> & Pick<React.ComponentProps<typeof PlacesPanelView>, 'draw'>): string => renderToStaticMarkup(React.createElement(PlacesPanelView, {
  boxes: null, busy: false, said: null, onWrite: noop, onPublish: noop, onEdit: noop, ...props,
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

test('E1 placesRowOf reads GET’s answer — entries a number, draft and published each null or { lines, at }; a bad line, an unreadable instant or a missing entries is undefined, and the panel says the route answered 200 with no words', async () => {
  const drafted = await DRAFTED();
  const edited = await EDITED();
  assert.deepEqual(placesRowOf(getBody({ lines: drafted, at: EARLY }, { lines: edited, at: LATE })), { entries: 5, draft: { lines: drafted, at: EARLY }, published: { lines: edited, at: LATE } });
  assert.deepEqual(placesRowOf(getBody(null, null, 0)), { entries: 0, draft: null, published: null }, 'neither: both null');
  const NO_WORDS = { draw: 'words', words: liveSummaryNoWords(200) };
  assert.equal(liveSummaryNoWords(200), 'the route answered 200 with no words');
  const bad: [string, Record<string, unknown>][] = [
    ['a blank line', getBody({ lines: [{ ...drafted[0], why: '   ' }], at: EARLY }, null)],
    ['a line with a key of its own', getBody(null, { lines: [{ ...edited[0], when: edited[0].day }], at: LATE })],
    ['a line over the limit', getBody({ lines: [{ ...drafted[0], what: 'x'.repeat(PLACE_LINE_MAX + 1) }], at: EARLY }, null)],
    ['no lines', getBody({ lines: [], at: EARLY }, null)],
    ['lines that are no array', getBody(null, { lines: { 0: edited[0] }, at: LATE })],
    ['an instant that does not parse', getBody({ lines: drafted, at: 'the morning after' }, null)],
    ['an instant that is no string', getBody(null, { lines: edited, at: Date.parse(LATE) })],
    ['a published answer without its instant', getBody(null, { lines: edited })],
    ['a draft that is no object', getBody('a draft', null)],
    ['no draft at all', { stop: STOP_ID, published: null, entries: 5 }],
    ['no entries', { stop: STOP_ID, draft: null, published: null }],
    ['entries that are words', getBody(null, null, '5')],
  ];
  for (const [what, body] of bad) {
    assert.equal(placesRowOf(body), undefined, what);
    assert.deepEqual(placesPanelOf(answered(200, body)), NO_WORDS, `${what}: the panel says so`);
  }
  assert.deepEqual(linesAtOf({ lines: drafted, at: EARLY }), { lines: drafted, at: EARLY }, 'a POST’s draft and a PATCH’s published are read the same way');
  assert.equal(linesAtOf(null), undefined);
});

test('E2 placesPanelOf, as panelOf: only a 200 JSON draws the row; a 5xx draws the panel with its words; a 401, a 404, a redirect — anyone not the owner — and every other reply draw nothing', async () => {
  const drafted = await DRAFTED();
  const body = getBody({ lines: drafted, at: EARLY }, null, 5);
  assert.deepEqual(placesPanelOf(answered(200, body)), { draw: 'row', row: { entries: 5, draft: { lines: drafted, at: EARLY }, published: null } });
  const nothing: Reply[] = [
    { kind: 'redirected' }, { kind: 'unreached' }, answered(401, { error: 'Unauthorized' }), answered(404, { error: 'Not found' }), answered(403, { error: 'Forbidden' }),
    answered(429, { error: 'Too many' }), answered(400, { message: 'bad' }), answered(409, { message: 'write the places first' }), answered(200, null), answered(302, null), answered(204, null),
  ];
  for (const reply of nothing) assert.deepEqual(placesPanelOf(reply), { draw: 'nothing' }, JSON.stringify(reply));
  assert.deepEqual(placesPanelOf(answered(500, { error: 'Internal', message: 'the made-up database is down' })), { draw: 'words', words: 'the made-up database is down' });
  assert.deepEqual(placesPanelOf(answered(503, null)), { draw: 'words', words: 'the route answered 503 with no words' }, 'a 5xx that is no JSON: said as such');
  assert.deepEqual(placesPanelOf(answered(500, { error: 'only an error' })), { draw: 'words', words: 'the route answered 500 with no words' }, 'never another field in its place');
  // the read itself, through send: a redirect stays a redirect; a 404 is answered, and draws nothing
  const opaque = { type: 'opaqueredirect', status: 0, headers: new Headers() } as unknown as Response;
  assert.deepEqual(placesPanelOf((await withFetch(async () => opaque, () => send(placesReadUrl(STOP_ID), placesReadInit))).result), { draw: 'nothing' });
  assert.deepEqual(placesPanelOf((await withFetch(async () => json(404, { error: 'Not found' }), () => send(placesReadUrl(STOP_ID), placesReadInit))).result), { draw: 'nothing' });
  assert.deepEqual(placesPanelOf((await withFetch(async () => json(200, body), () => send(placesReadUrl(STOP_ID), placesReadInit))).result), { draw: 'row', row: { entries: 5, draft: { lines: drafted, at: EARLY }, published: null } });
});

test('E3 newestLines — SUMMARY-03’s rule: the published lines when they are as new as the draft or newer, else the draft’s; the one the row holds when it holds one; null when neither; an instant that cannot be read is refused by name', async () => {
  const drafted = await DRAFTED();
  const edited = await EDITED();
  const row = (draft: PlacesRow['draft'], published: PlacesRow['published']): PlacesRow => ({ entries: 5, draft, published });
  assert.deepEqual(newestLines(row({ lines: drafted, at: EARLY }, { lines: edited, at: LATE })), edited, 'published after the draft: the published lines');
  assert.deepEqual(newestLines(row({ lines: drafted, at: LATE }, { lines: edited, at: EARLY })), drafted, 'a draft after the publish: the draft’s');
  assert.deepEqual(newestLines(row({ lines: drafted, at: LATE }, { lines: edited, at: LATE })), edited, 'the same instant: the published lines');
  assert.deepEqual(newestLines(row(null, { lines: edited, at: EARLY })), edited, 'published alone');
  assert.deepEqual(newestLines(row({ lines: drafted, at: EARLY }, null)), drafted, 'a draft alone');
  assert.equal(newestLines(row(null, null)), null, 'neither');
  assert.throws(() => newestLines(row({ lines: drafted, at: 'soon' }, { lines: edited, at: LATE })), (error: unknown) => error instanceof Error && error.message === 'newestLines: the instant "soon" cannot be read', 'never weighed');
  // the boxes open on them: a line's null is an empty box
  assert.equal(boxesOf(null), null);
  const boxes = boxesOf(edited) ?? assert.fail('boxes');
  assert.deepEqual(boxes.map((box) => [box.why, box.how, box.what]), edited.map((line) => [line.why ?? '', line.how ?? '', line.what ?? '']));
  assert.deepEqual(boxes.map((box) => box.line), edited, 'each box keeps the line it opened on — its facts draw its when-line');
  const panel = code(PANEL);
  assert.equal(count(panel, "if (next.draw === 'row') setBoxes(boxesOf(newestLines(next.row)));"), 1, 'the mount opens the boxes on the newest lines');
});

test('E4 the drawn view: the note, then one row — its label, its sums, its count and its states — a block for each line with its when-line and three labeled boxes; Write or Rewrite, Publish with the boxes; the disabled states; a refusal’s words as text', async () => {
  const drafted = await DRAFTED();
  const edited = await EDITED();
  const row: PlacesRow = { entries: 5, draft: { lines: drafted, at: EARLY }, published: { lines: edited, at: LATE } };
  const boxes = boxesOf(newestLines(row)) ?? assert.fail('boxes');
  const html = panelHtml({ draw: { draw: 'row', row }, boxes });
  const head = `<section class="ts-live-summary" data-live-places-panel="true" aria-label="${LIVE_PLACES_LABEL}"><p class="ts-live-summary__note">${LIVE_SUMMARY_NOTE}</p><div class="ts-live-summary__row"><p class="ts-live-summary__label">${LIVE_PLACES_LABEL}</p><p class="ts-live-summary__sums">${LIVE_PLACES_SUMS_UP}</p><p class="ts-live-summary__state">5 places marked went</p><p class="ts-live-summary__state">${liveSummaryPublishedWords(LATE)}</p><p class="ts-live-summary__state">${liveSummaryDraftWords(EARLY)}</p>`;
  assert.ok(html.startsWith(head), 'the note, the label, the sums, the count, published, the draft');
  assert.deepEqual([liveSummaryPublishedWords(LATE), liveSummaryDraftWords(EARLY)], ['Published Mar 6, 2027', 'Draft written Mar 5, 2027']);
  const block = (box: PlaceBox): string => `<div class="ts-live-places-edit"><p class="ts-live-places-edit__when">${esc(placeWhenWords(box.line))}</p>${COLUMNS.map(([key, word]) => `<label class="ts-live-places-edit__field"><span class="ts-live-summary__label">${word}</span><textarea class="ts-live-summary__box ts-live-summary__box--text" rows="2" maxLength="${PLACE_LINE_MAX}">${esc(box[key])}</textarea></label>`).join('')}</div>`;
  const buttons = `<div class="ts-live-summary__buttons"><button type="button" class="ts-live-summary__button">${LIVE_SUMMARY_REWRITE}</button><button type="button" class="ts-live-summary__button ts-live-summary__button--primary">${LIVE_SUMMARY_PUBLISH}</button></div>`;
  assert.equal(html, `${head}${boxes.map(block).join('')}${buttons}</div></section>`, 'a block for each line, then Rewrite and Publish — byte for byte');
  assert.equal(count(html, '<div class="ts-live-places-edit">'), 5);
  assert.ok(html.includes('<p class="ts-live-places-edit__when">Fri Mar 5 · Kayak · 8–10am · Gull Cove Kayaks</p>'));
  assert.ok(html.includes('maxLength="160">The calm water, before the wind came up.</textarea>'), 'the boxes hold the published lines, newer than the draft');
  assert.ok(html.includes('maxLength="160">A &lt;b&gt;quiet&lt;/b&gt; table &amp; a kettle.</textarea>'), 'a box’s words as text');
  assert.ok(html.includes('maxLength="160"></textarea>'), 'a null line: an empty box');
  // no draft, nothing published: Write is the next step, filled; no boxes and no Publish
  const fresh = panelHtml({ draw: { draw: 'row', row: { entries: 3, draft: null, published: null } } });
  assert.ok(fresh.includes(`<p class="ts-live-summary__state">3 places marked went</p><p class="ts-live-summary__state">${LIVE_SUMMARY_NOT_PUBLISHED}</p><div class="ts-live-summary__buttons"><button type="button" class="ts-live-summary__button ts-live-summary__button--primary">${LIVE_SUMMARY_WRITE}</button></div>`));
  assert.equal(count(fresh, '<button '), 1, 'no Publish without boxes');
  assert.equal(count(fresh, 'ts-live-places-edit'), 0);
  // Write disabled while no place is marked went, and every button while a request is out
  const none = panelHtml({ draw: { draw: 'row', row: { entries: 0, draft: null, published: null } } });
  assert.ok(none.includes(`<p class="ts-live-summary__state">No place marked went yet</p>`));
  assert.ok(none.includes(`<button type="button" class="ts-live-summary__button ts-live-summary__button--primary" disabled="">${LIVE_SUMMARY_WRITE}</button>`), 'no place: Write disabled');
  assert.doesNotMatch(fresh, /disabled/, 'places and no request out: Write enabled');
  const busy = panelHtml({ draw: { draw: 'row', row }, boxes, busy: true });
  assert.deepEqual([count(busy, '<button '), count(busy, 'disabled=""')], [2, 2], 'while a request is out: both disabled');
  assert.doesNotMatch(html, /disabled/, 'no request out: both enabled');
  // a refusal's words, in the row, as text, with role alert
  const said = panelHtml({ draw: { draw: 'row', row }, boxes, said: 'place 1’s why is <b>blank</b>' });
  assert.ok(said.endsWith(`${buttons}<p class="ts-live-summary__said" role="alert">place 1’s why is &lt;b&gt;blank&lt;/b&gt;</p></div></section>`));
  assert.equal(count(html, 'role="alert"'), 0, 'no words: no alert');
  const words = panelHtml({ draw: { draw: 'words', words: 'the made-up database is down' } });
  assert.equal(words, `<section class="ts-live-summary" data-live-places-panel="true" aria-label="${LIVE_PLACES_LABEL}"><p class="ts-live-summary__note">${LIVE_SUMMARY_NOTE}</p><p class="ts-live-summary__said" role="alert">the made-up database is down</p></section>`, 'a 5xx: the panel with its words alone');
  assert.doesNotMatch(code(PANEL), /dangerouslySetInnerHTML|innerHTML/);
});

test('E5 the bodies: the read GETs with none; Write POSTs { stop }; Publish PATCHes { stop, lines } — each box’s three lines, an empty box null, anything else exactly as typed, and no fact of a line', async () => {
  assert.deepEqual([placesReadInit.method, placesReadInit.body], [undefined, undefined], 'GET, no body');
  const write = placesWriteInit(STOP_ID);
  assert.deepEqual([write.method, write.headers, write.body], ['POST', { 'Content-Type': 'application/json' }, '{"stop":"port-lark-2027-03"}']);
  const drafted = await DRAFTED();
  const typed: PlaceBox[] = [
    { line: drafted[0], why: 'The calm water.', how: '', what: '  two spaces each side, as typed  ' },
    { line: drafted[1], why: '', how: 'A <b>slow</b> table & tea', what: '' },
    { line: drafted[2], why: '', how: '', what: '' },
  ];
  const publish = placesPublishInit(STOP_ID, typed);
  assert.deepEqual([publish.method, publish.headers], ['PATCH', { 'Content-Type': 'application/json' }]);
  assert.equal(publish.body, JSON.stringify({ stop: STOP_ID, lines: [
    { why: 'The calm water.', how: null, what: '  two spaces each side, as typed  ' },
    { why: null, how: 'A <b>slow</b> table & tea', what: null },
    { why: null, how: null, what: null },
  ] }), 'an empty box sends null; anything else exactly as typed');
  const sent = JSON.parse(String(publish.body)) as { stop: string; lines: Record<string, unknown>[] };
  assert.deepEqual(Object.keys(sent), ['stop', 'lines']);
  for (const line of sent.lines) assert.deepEqual(Object.keys(line), ['why', 'how', 'what'], 'nothing else of a line');
  for (const fact of ['day', 'start', 'end', 'kind', 'items', 'vendor', 'stars', 'when', 'Gull Cove Kayaks', D2]) assert.equal(String(publish.body).includes(fact), false, `${fact}: no fact is sent — the route takes each from its own draft`);
  assert.deepEqual([sentLine(''), sentLine('   '), sentLine('words')], [null, '   ', 'words'], 'a box of spaces is sent as typed: the route refuses it by name');
  assert.deepEqual(placeTextsOf(JSON.parse(String(placesPublishInit(STOP_ID, [{ line: drafted[0], why: '   ', how: '', what: '' }]).body)).lines, 1), { ok: false, why: "place 1's why is blank" });
  // boxes opened on the published lines and sent back as they are: exactly those lines, as the route reads a publish
  const edited = await EDITED();
  const roundTrip = JSON.parse(String(placesPublishInit(STOP_ID, boxesOf(edited) ?? assert.fail('boxes')).body)) as { lines: unknown };
  assert.deepEqual(placeTextsOf(roundTrip.lines, edited.length), { ok: true, texts: edited.map(({ why, how, what }) => ({ why, how, what })) });
});

test('E6 every request goes through send with redirect ‘manual’ and the page’s own cookies — the read, Write and Publish alike — to the owner-only route; the panel never calls fetch itself', async () => {
  assert.equal(PLACES_ROUTE, '/api/operations/stop-places');
  assert.equal(placesReadUrl(STOP_ID), '/api/operations/stop-places?stop=port-lark-2027-03');
  assert.equal(placesReadUrl('a b&c'), '/api/operations/stop-places?stop=a%20b%26c', 'the id encoded');
  assert.deepEqual(placesReadInit, { redirect: 'manual', credentials: 'same-origin' });
  const drafted = await DRAFTED();
  const inits = [placesReadInit, placesWriteInit(STOP_ID), placesPublishInit(STOP_ID, boxesOf(drafted) ?? [])];
  for (const init of inits) assert.deepEqual([init.redirect, init.credentials], ['manual', 'same-origin']);
  const { calls } = await withFetch(async () => json(200, getBody(null, null)), async () => {
    await send(placesReadUrl(STOP_ID), placesReadInit);
    await send(PLACES_ROUTE, inits[1]);
    await send(PLACES_ROUTE, inits[2]);
  });
  assert.deepEqual(calls.map(([url, init]) => [url, init.redirect, init.credentials, init.method]), [
    [placesReadUrl(STOP_ID), 'manual', 'same-origin', undefined],
    [PLACES_ROUTE, 'manual', 'same-origin', 'POST'],
    [PLACES_ROUTE, 'manual', 'same-origin', 'PATCH'],
  ], 'each sent as built');
  const panel = code(PANEL);
  assert.equal(count(panel, 'fetch('), 0, 'no fetch of its own');
  assert.ok(panel.includes("import { JSON_BODY, SAME, send, wordsOf, writeAnswerOf, type Reply } from './StopSummaryPanel';"), 'the summary panel’s pieces');
  assert.deepEqual([count(panel, 'send(placesReadUrl(stopId), placesReadInit)'), count(panel, 'send(PLACES_ROUTE, placesWriteInit(stopId))'), count(panel, 'send(PLACES_ROUTE, placesPublishInit(stopId, boxes))'), count(panel, 'send(')], [1, 1, 1, 3]);
  assert.equal(count(panel, 'writeAnswerOf(reply)'), 2, 'Write’s and Publish’s refusals, by the owner’s ruling');
  assert.equal(count(panel, 'wordsOf(status, body)'), 1, 'a 5xx on the read');
  assert.doesNotMatch(panel, /const SAME|const JSON_BODY|redirect: 'follow'|redirect: 'error'/, 'no request piece of its own');
});

test('E7 Write sets the row’s draft from its answer and the boxes to its lines; Publish sends the boxes, sets the row’s published from its answer, and the boxes stay', () => {
  const panel = code(PANEL);
  const handler = (head: string): string => {
    const at = panel.indexOf(head);
    assert.ok(at > -1, head);
    return panel.slice(at, panel.indexOf('\n  };\n', at));
  };
  const write = handler('const write = (): void => {');
  assert.ok(write.includes('const draft = answer.ok ? linesAtOf(answer.body.draft) : undefined;'), 'the POST’s { draft: { lines, at } }');
  assert.ok(write.includes('setRow({ draft });\n        setBoxes(boxesOf(draft.lines));'), 'the row’s draft, and the boxes its lines');
  const publish = handler('const publish = (): void => {');
  assert.ok(publish.includes('const published = answer.ok ? linesAtOf(answer.body.published) : undefined;'), 'the PATCH’s { published: { lines, at } }');
  assert.ok(publish.includes('else setRow({ published });'), 'the row’s published');
  assert.doesNotMatch(publish, /setBoxes/, 'and the boxes stay: they hold what was just published');
  for (const one of [write, publish]) {
    assert.ok(one.includes('if (!answer.ok) setSaid(answer.words);'), 'a refusal, in its own words');
    assert.ok(one.includes('setSaid(liveSummaryNoWords(200));'), 'a 200 whose lines cannot be read, said as such');
  }
});

test('E8 client-only: a client file that draws nothing until its read answers — so never on the server — and keeps nothing in the browser', () => {
  assert.ok(whole(PANEL).startsWith("'use client';\n"), 'a client file');
  assert.equal(renderToStaticMarkup(React.createElement(StopPlacesPanel, { stopId: STOP_ID })), '', 'nothing until its read answers');
  assert.equal(count(code(PANEL), "if (draw.draw === 'nothing') return null;"), 1);
  assert.doesNotMatch(code(PANEL), /localStorage|sessionStorage|document\.cookie|indexedDB|caches\.|window\.name/, 'nothing kept in the browser');
  assert.doesNotMatch(code(VIEW), /'use client'/, 'the view stays a server file');
});

test('E9 the mount: right after the summary panel, handed the stop’s id, imported beside it; the header names it; the page kept for everyone holds none of it', async () => {
  const view = code(VIEW);
  assert.ok(view.includes('        <StopSummaryPanel stopId={stop.id} />\n        <StopPlacesPanel stopId={stop.id} />\n        <div className="ts-post-tiles">'), 'right after the summary panel, before the figures');
  assert.equal(count(view, '<StopPlacesPanel '), 1);
  assert.ok(view.includes("import StopSummaryPanel from './StopSummaryPanel';\nimport StopPlacesPanel from './StopPlacesPanel';"), 'imported beside it');
  assert.ok(comments(VIEW).includes('PLACES-02 (2026-12-07): and right after it his places panel (StopPlacesPanel.tsx), which asks the owner-only stop-places route the same way;'), 'the header names it, dated');
  const page = await pageOf(await DRAFTED());
  for (const none of ['data-live-places-panel', 'ts-live-places-edit', LIVE_PLACES_SUMS_UP, 'marked went']) assert.equal(page.includes(none), false, `${none}: not on the server’s page`);
});

// ── R · THE READ, THE LOADER AND THE PAGE ────────────────────────────────────

const OTHER = 'owner-made-up-2';
type Row = { user_id: string; stop_id: string; lines: unknown; published_at: Date | null; draft_lines: unknown; draft_at: Date | null };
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
  return { db: { trip_stop_places: { findMany } } as unknown as Parameters<typeof readPublishedPlaces>[0], calls };
};
const tableRows = async (): Promise<Row[]> => {
  const edited = await EDITED();
  const drafted = await DRAFTED();
  return [
    { user_id: OWNER, stop_id: 'port-lark-2027-03', lines: edited, published_at: new Date(LATE), draft_lines: drafted.map((line) => ({ ...line, why: line.why === null ? null : 'a newer draft, never published' })), draft_at: new Date(LATE) },
    { user_id: OWNER, stop_id: 'salt-flats-2027-04', lines: [edited[3]], published_at: new Date(EARLY), draft_lines: null, draft_at: null },
    { user_id: OWNER, stop_id: 'reef-end-2027-05', lines: null, published_at: null, draft_lines: [{ ...drafted[0], why: 'a draft of a stop never published' }], draft_at: new Date(EARLY) },
    { user_id: OTHER, stop_id: 'port-lark-2027-03', lines: [{ ...edited[0], why: 'another owner’s line' }], published_at: new Date(LATE), draft_lines: null, draft_at: null },
  ];
};

test('R1 one query: the owner’s rows that hold published lines, and of each its stop and its lines — no draft column, no other read, no write', async () => {
  const { db, calls } = tableOf(await tableRows());
  await readPublishedPlaces(db, OWNER);
  assert.deepEqual(calls, [{ where: { user_id: OWNER, published_at: { not: null } }, select: { stop_id: true, lines: true } }]);
  const src = code(READ);
  assert.equal(count(src, 'findMany('), 1, 'one query');
  assert.doesNotMatch(src, /draft|findFirst|findUnique|\$queryRaw|\.update|\.create|\.delete|upsert/, 'no draft column, no other read, no write');
  assert.equal(count(src, "import { placeLinesOf, type PlaceLine } from './stopPlaces';"), 1, 'the lines read by the one reader');
});

test('R2 answered by stop id — each stop’s published lines, in their order; a stop with none published is absent; no draft and no other owner’s row reaches it', async () => {
  const edited = await EDITED();
  const { db } = tableOf(await tableRows());
  const read = await readPublishedPlaces(db, OWNER);
  assert.deepEqual(read, { 'port-lark-2027-03': edited, 'salt-flats-2027-04': [edited[3]] });
  const said = JSON.stringify(read);
  for (const never of ['a newer draft, never published', 'a draft of a stop never published', 'another owner’s line', 'reef-end-2027-05']) assert.equal(said.includes(never), false, `${never}: not read`);
  assert.deepEqual(await readPublishedPlaces(tableOf([]).db, OWNER), {}, 'nothing published: an empty answer');
});

test('R3 published lines the table should never hold are refused by name — the page fails loud rather than draw a place that is not there', async () => {
  const edited = await EDITED();
  const refused = async (lines: unknown, why: string): Promise<void> => {
    const bad: Row = { user_id: OWNER, stop_id: 'port-lark-2027-03', lines, published_at: new Date(LATE), draft_lines: null, draft_at: null };
    await assert.rejects(readPublishedPlaces(tableOf([bad]).db, OWNER), (error: unknown) => error instanceof StopPlacesReadError && error.name === 'StopPlacesReadError' && error.message === `readPublishedPlaces: the stop port-lark-2027-03's published lines are refused — ${why}`);
  };
  await refused(null, 'the stored lines are not an array');
  await refused([], 'the stored lines hold 0 items, not 1 to 50');
  await refused([{ ...edited[0], why: ' ' }], "stored place 1's why is blank");
  await refused([edited[0], { ...edited[1], stars: '★' }], "stored place 2's stars is neither null nor a number");
});

test('R4 the loader: the one kept read reads the published places beside the live stops and the summaries, for the one owner, under the key live-stops-6 — its reason dated', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-6';"), 1);
  assert.equal(count(load, "'live-stops-"), 1, 'one key');
  assert.ok(comments(LOAD).includes("PLACES-02 (2026-12-07): 'live-stops-5' until the answer carried the owner's published places; an answer kept under that key holds none."), 'its reason, dated');
  assert.ok(load.includes("import { readPublishedPlaces, type PublishedPlaces } from './stopPlacesRead';"));
  assert.ok(load.includes('export type LiveStopsLoaded = LiveStopsAnswer & { summaries: PublishedSummaries; places: PublishedPlaces };'), 'the answer gains `places`');
  assert.ok(load.includes('const kept = unstable_cache(async (): Promise<LiveStopsLoaded> => {\n  const ownerId = adminUserId();\n  const [live, summaries, places] = await Promise.all([readLiveStops(prisma, ownerId, new Date()), readPublishedSummaries(prisma, ownerId), readPublishedPlaces(prisma, ownerId)]);\n  return { ...live, summaries, places };\n}, [LIVE_STOPS_KEY], { revalidate: LIVE_STOPS_SECONDS });'), 'one Promise.all, the one owner');
  assert.deepEqual([count(load, 'adminUserId()'), count(load, 'readPublishedPlaces('), count(load, 'readPublishedSummaries('), count(load, 'readLiveStops(')], [1, 1, 1, 1]);
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('readPublishedPlaces(')).sort(), [LOAD, READ].sort(), 'the loader alone calls it — the route reads its own row');
});

test('R5 the page hands each stop its published lines — the entry under its own id, or an empty list — and the mount passes them as `places`', () => {
  const page = code(PAGE);
  assert.equal(count(page, ', places: Object.keys(read.places).includes(stop.id) ? read.places[stop.id] : [] };'), 1, 'its own key, never a name every object answers to — or none');
  assert.equal(count(page, '; summary: PublishedSummary; places: readonly PlaceLine[] }> {'), 1, 'its type');
  assert.equal(count(page, '{live !== null && <LiveStopView stop={live.stop} readAt={live.readAt} around={live.around} image={live.image} summary={live.summary} places={live.places} />}'), 1, 'handed to the view');
  assert.equal(count(page, "import type { PlaceLine } from '@/lib/stopPlaces';"), 1);
  assert.equal(whole(PAGE).split('\n').length, 113, 'still 112 lines');
  const view = code(VIEW);
  assert.equal(count(view, '  places: readonly PlaceLine[];\n}) {'), 1, 'the view takes it, required');
  assert.doesNotMatch(view, /places\?:/);
});

// ── L · THE LIST ─────────────────────────────────────────────────────────────

test('L1 the places section is drawn only with published lines — its words, its tab; with none, no section and no tab, whatever the stop’s rows hold', async () => {
  const lines = await linesOf(TEXTS);
  const page = await pageOf(lines);
  const section = placesSectionOf(page) ?? assert.fail('the places section');
  assert.ok(section.startsWith('<section id="live-picks" aria-label="Places" class="ts-post-section" data-trip-post-section="picks"><p class="ts-post-section__eyebrow">02 / The experience first hand</p><h2 class="ts-post-section__title">Every place I went.</h2><p class="ts-post-section__intro">Why I went, how it went and what I got done, one line each. Tap a place to see its day.</p>'), 'its words, numbered among the sections drawn');
  assert.ok(page.includes('<a href="#live-picks" class="ts-post-tab">Places</a>'), 'its tab');
  assert.deepEqual(liveSectionWords('picks', await theStop()), { tab: 'Places', eyebrow: 'The experience first hand', title: 'Every place I went.', intro: 'Why I went, how it went and what I got done, one line each. Tap a place to see its day.' });
  const bare = await pageOf([]);
  const stop = await theStop();
  assert.ok(stop.days.flatMap((day) => day.rows).filter((row) => row.vendor !== null).length >= 5, 'the stop’s rows hold vendors');
  assert.equal(placesSectionOf(bare), null, 'no published lines: no section — a state, not a failure');
  for (const none of ['live-picks', 'ts-live-places', 'The experience first hand', 'Every place I went.']) assert.equal(bare.includes(none), false, `${none}: not drawn`);
  assert.ok(bare.includes('<p class="ts-post-section__eyebrow">02 / '), 'the sections after it are numbered without it');
  const view = code(VIEW);
  assert.equal(count(view, "(key !== 'picks' || places.length > 0)"), 1, 'drawn when one line or more is published');
});

test('L2 the chips are gone — their markup, their const and their rows’ walk; the page draws no pick of the stop’s own rows', async () => {
  const view = code(VIEW);
  for (const gone of ['ts-post-picks', 'ts-post-pick', 'ts-live-pick', 'const picks', 'picks.map', 'pick.rows', 'dayRows']) assert.equal(view.includes(gone), false, `${gone}: gone from the view`);
  for (const page of [await pageOf(await linesOf(TEXTS)), await pageOf([])]) {
    assert.doesNotMatch(page, /ts-post-picks|ts-post-pick\b|ts-post-pick__|ts-live-pick/, 'no chip drawn');
  }
});

test('L3 heads, then one row a line in its order: the link to its day, its name, its stars; each line that is not null under its column word; markup as text; nothing drawn empty; no long dash', async () => {
  const lines = await linesOf(TEXTS);
  const section = placesSectionOf(await pageOf(lines)) ?? assert.fail('the places section');
  const list = section.slice(section.indexOf('<div class="ts-post-card ts-live-places-card">'), -'</section>'.length);
  assert.equal(list, listHtml(lines), 'the list, byte for byte');
  assert.ok(list.startsWith(`<div class="ts-post-card ts-live-places-card"><ul class="ts-live-places">${HEADS_HTML}<li class="ts-live-places__row">`), 'the heads first: Place and the three column words');
  assert.ok(list.includes('<li class="ts-live-places__row"><div class="ts-live-places__place"><a href="#live-journal" class="ts-live-places__when" data-live-pick="2027-03-05">Fri Mar 5 · Kayak · 8–10am</a><span class="ts-live-places__name">Gull Cove Kayaks</span><span class="ts-live-places__stars">★★★★</span></div><p class="ts-live-places__line ts-live-places__line--why"><span class="ts-live-places__label">Why I went</span>I went for the calm water before noon.</p><p class="ts-live-places__line ts-live-places__line--how"><span class="ts-live-places__label">How it went</span>The water was glassy all morning.</p><p class="ts-live-places__line ts-live-places__line--what"><span class="ts-live-places__label">What I got done</span>I mapped the whole cove.</p></li>'), 'a place that says all three');
  assert.ok(list.includes('<li class="ts-live-places__row"><div class="ts-live-places__place"><a href="#live-journal" class="ts-live-places__when" data-live-pick="2027-03-06">Sat Mar 6 · Tea · 4–5pm</a><span class="ts-live-places__name">Lamp &amp; Kettle</span></div><p class="ts-live-places__line ts-live-places__line--how"><span class="ts-live-places__label">How it went</span>A &lt;b&gt;quiet&lt;/b&gt; table &amp; a kettle.</p><p class="ts-live-places__line ts-live-places__line--what"><span class="ts-live-places__label">What I got done</span>I read the ferry notes.</p></li>'), 'no stars, no why: neither drawn; markup drawn as text');
  assert.ok(list.endsWith('<li class="ts-live-places__row"><div class="ts-live-places__place"><a href="#live-journal" class="ts-live-places__when" data-live-pick="2027-03-06">Sat Mar 6 · Pier Walk · 9–9:30pm</a><span class="ts-live-places__name">Old Pier</span></div></li></ul></div>'), 'a place that says nothing: its place alone');
  assert.deepEqual([...list.matchAll(/data-live-pick="([^"]*)"/g)].map((m) => m[1]), lines.map((line) => line.day), 'each row’s link opens its own day');
  assert.equal(count(list, `href="#${LIVE_SECTION_IDS.journal}"`), 5, 'to the days');
  assert.deepEqual([...list.matchAll(/<span class="ts-live-places__stars">([^<]*)<\/span>/g)].map((m) => m[1]), ['★★★★', '★★★★★'], 'stars only where there are some');
  assert.deepEqual([count(list, 'ts-live-places__line--why"'), count(list, 'ts-live-places__line--how"'), count(list, 'ts-live-places__line--what"')], [2, 3, 2], 'a line only where it is not null');
  assert.doesNotMatch(list, /<(\w+)[^>]*><\/\1>/, 'nothing drawn empty');
  assert.doesNotMatch(section, /—/, 'no long dash');
  assert.doesNotMatch(list, /<b>/, 'no markup of a line drawn as markup');
  // in its order, as published — never sorted
  const reversed = [...lines].reverse();
  assert.equal(placesSectionOf(await pageOf(reversed))?.includes(listHtml(reversed)), true, 'drawn in the order given');
});

test('L4 the link opens its day through the journal’s own handler — no new script; no word of the list is typed in the view', () => {
  const journal = code(JOURNAL);
  assert.ok(journal.includes("event.target.closest('a[data-live-pick]')"), 'the journal listens for any link that carries data-live-pick');
  assert.ok(journal.includes("link.getAttribute('data-live-pick')"));
  const view = code(VIEW);
  const section = view.slice(view.indexOf("{drawn.includes('picks') && ("), view.indexOf("<PostSection {...head('costs')}>"));
  assert.ok(section.includes('<a href={`#${LIVE_SECTION_IDS.journal}`} className="ts-live-places__when" data-live-pick={line.day}>{placeDayWords(line)}</a>'));
  assert.doesNotMatch(section, /onClick|<script|useEffect/, 'no new script');
  assert.doesNotMatch(section, />[^<{}\s][^<{}]*</, 'no text typed between tags: every word is an expression');
  assert.ok(view.includes('const PLACE_HEADS = [LIVE_PLACE_HEAD, LIVE_WHY_WENT_LABEL, LIVE_NOTES_LABEL, LIVE_WHAT_LABEL] as const;'), 'the heads: the leaf’s words');
  assert.ok(view.includes("const PLACE_LINES = [['why', LIVE_WHY_WENT_LABEL], ['how', LIVE_NOTES_LABEL], ['what', LIVE_WHAT_LABEL]] as const;"), 'the lines’ column words: the leaf’s');
  for (const word of [LIVE_PLACE_HEAD, LIVE_WHY_WENT_LABEL, LIVE_NOTES_LABEL, LIVE_WHAT_LABEL, LIVE_PLACES_LABEL, 'The experience first hand', 'Every place I went.']) {
    for (const file of [VIEW, PANEL]) assert.equal([`'${word}'`, `"${word}"`, `>${word}<`].some((typed) => code(file).includes(typed)), false, `${file}: “${word}” is not typed`);
  }
  assert.ok(view.includes('{line.stars !== null && <span className="ts-live-places__stars">{ledgerStarsWords(line.stars)}</span>}'), 'the stars as a row’s state draws them');
  assert.equal(ledgerStarsWords(4), '★★★★');
});

test('L5 the view’s header says the section, dated', () => {
  const said = comments(VIEW);
  assert.ok(said.includes("every place he went — PLACES-02 (2026-12-07): the stop's published place lines, in their order (`places`, src/lib/stopPlacesRead.ts, read by the one loader)"));
  assert.equal(said.includes('the places he picked'), false, 'the chips’ line is gone');
});

// ── K · THE LOOK ─────────────────────────────────────────────────────────────

/** The places' rules, exactly as the rule gives them. */
const PLACES_RULES = [
  '.ts-live .ts-live-places-edit { margin-top: 18px; padding-top: 14px; border-top: 1px dashed var(--ts-fs-rule); }',
  '.ts-live .ts-live-places-edit__when { margin: 0; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ts-hero-violet-2); overflow-wrap: anywhere; }',
  '.ts-live .ts-live-places-edit__field { display: block; margin-top: 10px; }',
  '.ts-live .ts-live-places-card { margin-top: clamp(20px, 2.4vw, 32px); }',
  '.ts-live .ts-live-places { margin: 0; padding: 0; list-style: none; }',
  '.ts-live .ts-live-places__heads, .ts-live .ts-live-places__row { display: grid; grid-template-columns: minmax(0, 0.9fr) repeat(3, minmax(0, 1fr)); column-gap: 20px; }',
  '.ts-live .ts-live-places__head { padding-bottom: 10px; font-family: var(--font-mono); font-size: 11px; line-height: 1.3; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  '.ts-live .ts-live-places__row { padding: 16px 0; border-top: 1px solid var(--ts-fs-rule); }',
  '.ts-live .ts-live-places__place { grid-column: 1; }',
  '.ts-live .ts-live-places__when { display: block; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ts-hero-violet-2); text-decoration: none; }',
  '.ts-live .ts-live-places__name { display: block; margin-top: 6px; font-size: 17px; line-height: 1.3; font-weight: 600; color: var(--ts-hero-violet-4); }',
  '.ts-live .ts-live-places__stars { display: block; margin-top: 4px; font-size: 13px; letter-spacing: 0.08em; color: var(--ts-hero-violet-2); }',
  '.ts-live .ts-live-places__line { margin: 0; font-size: 15px; line-height: 1.6; color: var(--ts-fs-ink); overflow-wrap: anywhere; }',
  '.ts-live .ts-live-places__line--why { grid-column: 2; }',
  '.ts-live .ts-live-places__line--how { grid-column: 3; }',
  '.ts-live .ts-live-places__line--what { grid-column: 4; }',
  '.ts-live .ts-live-places__label { display: none; }',
  '@media (max-width: 760px) {',
  '  .ts-live .ts-live-places__heads { display: none; }',
  '  .ts-live .ts-live-places__row { grid-template-columns: minmax(0, 1fr); row-gap: 12px; }',
  '  .ts-live .ts-live-places__place, .ts-live .ts-live-places__line--why, .ts-live .ts-live-places__line--how, .ts-live .ts-live-places__line--what { grid-column: 1; }',
  '  .ts-live .ts-live-places__label { display: block; margin-bottom: 2px; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  '}',
];
const SAID_RULE = '.ts-live .ts-live-summary__said { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: rgb(var(--ts-red)); overflow-wrap: anywhere; }';
const LIVE_OPEN = '.ts-live .ts-live-chips {';
/** The live stop's block in globals.css, its comments removed: from its first rule to body's. */
const liveBlock = (): string => {
  const css = code(GLOBALS);
  const at = css.indexOf(LIVE_OPEN);
  const end = css.indexOf('\nbody {', at);
  assert.ok(at > -1 && end > at && count(css, LIVE_OPEN) === 1, 'one block, from its first rule to body’s');
  return css.slice(at, end);
};

test('K1 the places’ rules, byte for byte, directly after the panel’s refusal rule and before the day card’s foot — each once', () => {
  const css = code(GLOBALS);
  assert.equal(count(css, `${SAID_RULE}\n${PLACES_RULES.join('\n')}\n.ts-live-stop__foot {`), 1, 'in place, in order, nothing between');
  for (const rule of PLACES_RULES.filter((line) => line.includes('{') && line.includes('}'))) assert.equal(count(css, rule.trim()), 1, `${rule.trim().slice(0, 60)}: once`);
  assert.equal(count(liveBlock(), '@media (max-width: 760px)'), 1, 'the fold, once, in the live block');
});

test('K2 the chips’ rules are gone — the pick, its link, its hover and the reduced-motion block whose one rule it was; the hover block keeps its other rule and closes the block', () => {
  const css = code(GLOBALS);
  assert.doesNotMatch(css, /ts-live-pick/, 'no rule names a pick');
  const block = liveBlock();
  assert.doesNotMatch(block, /prefers-reduced-motion|transition/, 'its one motion is gone, and its block with it');
  assert.ok(block.trimEnd().endsWith('@media (hover: hover) {\n  .ts-live-stop__link:hover { color: var(--ts-hero-violet-2); text-decoration: underline; }\n}'), 'the hover block, its other rule alone, last');
});

test('K3 the block’s header gains one dated sentence naming PLACES-02', () => {
  const said = comments(GLOBALS);
  assert.ok(said.includes("PLACES-02 (Alex, 2026-12-07): and the places — the owner's places panel under the summary panel, its when-line and three labeled boxes for each place (.ts-live-places-edit and its parts), and the page's list of every place he went (.ts-live-places and its parts): a head of four column words over one row a place, four columns that fold into one under 760px, each line under its own column word there; a pick's chip and its rules (.ts-live-pick …) are gone. */"), 'the sentence, closing the header');
  assert.equal(count(said, 'PLACES-02'), 1, 'one sentence');
});

test('K4 every places rule begins at the page’s own root class; every colour is a token :root already holds — no hex, no rgb value', () => {
  const rules = PLACES_RULES.filter((line) => line.includes('{') && line.includes('}'));
  assert.equal(rules.length, 21);
  for (const rule of rules) {
    const selector = rule.slice(0, rule.indexOf('{')).trim();
    for (const one of selector.split(',')) assert.match(one.trim(), /^\.ts-live \.ts-live-places/, `${one.trim()}: rooted at .ts-live`);
  }
  const text = PLACES_RULES.join('\n');
  assert.doesNotMatch(text, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, 'no colour typed');
  const css = code(GLOBALS);
  const rootAt = css.indexOf(':root {');
  const root = css.slice(rootAt, css.indexOf('\n}', rootAt));
  const read = [...new Set([...text.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(read, ['--font-mono', '--ts-fs-ink', '--ts-fs-ink-muted', '--ts-fs-rule', '--ts-hero-violet-2', '--ts-hero-violet-4']);
  for (const token of read.filter((name) => name !== '--font-mono')) assert.equal([...root.matchAll(new RegExp(`(^|[\\s;{])${token}\\s*:`, 'gm'))].length, 1, `${token}: declared in :root, once`);
});

test('K5 every class the list and the panel wear is ruled, and every class the places’ rules name is worn', async () => {
  const lines = await linesOf(TEXTS);
  const list = placesSectionOf(await pageOf(lines)) ?? assert.fail('the places section');
  const row: PlacesRow = { entries: 5, draft: { lines, at: EARLY }, published: null };
  const panel = [panelHtml({ draw: { draw: 'row', row }, boxes: boxesOf(lines), said: 'made-up words' }), panelHtml({ draw: { draw: 'row', row }, boxes: boxesOf(lines), busy: true })].join('');
  const classesOf = (html: string): string[] => [...new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')))];
  const worn = classesOf(list + panel);
  const css = code(GLOBALS);
  const block = liveBlock();
  for (const name of worn.filter((c) => c.startsWith('ts-live'))) assert.match(block, new RegExp(`\\.${name}(?![\\w-])`), `.${name}: ruled in the live block`);
  for (const name of worn.filter((c) => !c.startsWith('ts-live'))) assert.match(css, new RegExp(`\\.${name}(?![\\w-])`), `.${name}: ruled by the port`);
  const ruled = [...new Set([...PLACES_RULES.join('\n').matchAll(/\.(ts-live-places[\w-]*)/g)].map((m) => m[1]))].sort();
  assert.deepEqual(worn.filter((c) => c.startsWith('ts-live-places')).sort(), ruled, 'the places’ classes: each worn is ruled, each ruled is worn');
});

// ── W · THE WORDS, AND WHAT DOES NOT CHANGE ─────────────────────────────────

test('W1 the words, each typed once in the live words leaf, dated — the panel and the view type none', () => {
  assert.deepEqual([LIVE_PLACES_LABEL, LIVE_PLACES_SUMS_UP, LIVE_WHY_WENT_LABEL, LIVE_PLACE_HEAD], ['The places', 'One short line each, for every place marked went', 'Why I went', 'Place']);
  assert.deepEqual([0, 1, 2, 12].map(livePlacesCountWords), ['No place marked went yet', '1 place marked went', '2 places marked went', '12 places marked went']);
  assert.deepEqual([LIVE_NOTES_LABEL, LIVE_WHAT_LABEL], ['How it went', 'What I got done'], 'the other two column words, as they were');
  const leaf = code(LEAF);
  for (const word of ['The places', 'One short line each, for every place marked went', 'Why I went', 'Place', 'No place marked went yet', 'Places', 'The experience first hand', 'Every place I went.', 'Why I went, how it went and what I got done, one line each. Tap a place to see its day.']) {
    assert.equal(count(leaf, `'${word}'`), 1, `“${word}”: typed once in the leaf`);
  }
  assert.ok(leaf.includes("export const livePlacesCountWords = (n: number): string => (n === 0 ? 'No place marked went yet' : n === 1 ? '1 place marked went' : `${n} places marked went`);"));
  for (const word of ['One short line each, for every place marked went', 'Why I went', 'No place marked went yet', 'place marked went', 'places marked went', 'The experience first hand', 'Every place I went.']) {
    assert.deepEqual(srcFiles().filter((file) => file !== LEAF && code(file).includes(word)), [], `“${word}”: typed nowhere else`);
  }
  assert.ok(comments(LEAF).includes('PLACES-02 (Alex, 2026-12-07): THE PLACES'), 'dated');
  assert.ok(leaf.indexOf('export const liveSummaryNoWords') < leaf.indexOf('export const LIVE_PLACES_LABEL'), 'after liveSummaryNoWords');
});

test('W2 nothing else changes: no route, no table, no migration; the typed post and its words, the stop-places route and the schema as main (e3c4e91b) holds them', () => {
  const asMain: [string, number, string][] = [
    [TYPED_VIEW, 22455, '394dd007e28692df47c4c6569825e4f48d4cd0568ed9ca998d5ef61600bedc1c'],
    ['src/lib/tripPostWords.ts', 11301, 'b78ac09ff7f1de9c1a89c481aa983e109aff6d866521b47f1d013f9f28634cba'],
    ['src/lib/tripPostPageWords.ts', 19427, 'c0b787d83c8207f098822708be37bbe0bd7948f4488caf1bb0df5d80385cb0f1'],
    [ROUTE, 12259, '615255ba3b1de90efaa414c08798a44e7d653ac58ebacb7db5fc38f58b5a1b34'],
    ['prisma/schema.prisma', 222091, '323869857f6103c7b1d932dbd2d046c340f2ff09faa35d0d9c0ac93d04669153'],
  ];
  for (const [file, length, hash] of asMain) assert.deepEqual([whole(file).length, sha256(whole(file))], [length, hash], `${file}: as main holds it`);
  const migrations = readdirSync(join(process.cwd(), 'prisma/migrations')).filter((name) => /^\d{14}_/.test(name)).sort();
  assert.equal(migrations[migrations.length - 1], '20261207120000_places_01_trip_stop_places', 'no migration after PLACES-01’s');
  assert.deepEqual(srcFiles('src/app/api').filter((file) => file.includes('stop-places')), [ROUTE], 'one stop-places route, PLACES-01’s');
});
