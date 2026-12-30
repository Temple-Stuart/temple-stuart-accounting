/**
 * DAYS-02 (2026-12-07) — THE DAY'S PARAGRAPH UNDER THE CALENDAR: the stop-days route's GET by day
 * (src/app/api/operations/stop-days/route.ts), the card under the grid (src/components/hub/CalendarDayStory.tsx) — its read, its
 * facts, its view, Write and Publish — the calendar's pick (src/components/hub/HubCalendar.tsx onPickDay), and the page that holds
 * the day (src/app/calendar/page.tsx).
 *
 * Made-up everything, through liveStopFixture.ts: Port Lark's stop and its 2027 days; the paragraphs, the titles and the instants
 * are made up here. Sources are read through code() and comments() (the reader law). No database, no request, no paid call, no
 * clock: the route is read from its source, the card's pure parts are called, and its views are drawn with renderToStaticMarkup.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { STAY, liveOf, onlyStop, type Plan } from './liveStopFixture';
import type { LiveStop } from '../liveStops';
import { daysEntriesOf } from '../stopDays';
import { titlePlace } from '../wasHereWords';
import { isIsoDay } from '../budget/days';
import { dayLabel } from '../tripPostWords';
import { JOIN, dayOfWords } from '../tripPostPageWords';
import {
  LIVE_DAY_STORY_LABEL, LIVE_DAYS_NOTHING_RECORDED, LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_PUBLISH, LIVE_SUMMARY_REWRITE, LIVE_SUMMARY_WRITE,
  liveSummaryDraftWords, liveSummaryNoWords, liveSummaryPublishedWords, liveWeekTitleBoxWords, liveWeekWords,
} from '../liveStopWords';
import { labelClass } from '@/components/hub/EventDetailPanel';
import { JSON_BODY, SAME, writeAnswerOf, type Reply } from '@/components/trip/StopSummaryPanel';
import CalendarDayStory, {
  DAYS_ROUTE, DayStoryView, DayStoryWordsView, boxesAfterWrite, dayAnswerOf, dayDrawOf, dayPublishInit, dayReadInit, dayReadUrl, dayStoryOf,
  dayWriteInit, listsOf, newestWords, publishBodyOf, type DayAnswer, type DayBoxes, type DayLists,
} from '@/components/hub/CalendarDayStory';

Object.assign(globalThis, { React });

const ROUTE = 'src/app/api/operations/stop-days/route.ts';
const SUMMARY_ROUTE = 'src/app/api/operations/stop-summary/route.ts';
const CARD = 'src/components/hub/CalendarDayStory.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const PAGE = 'src/app/calendar/page.tsx';
const LAUNCHER = 'src/components/home/ModuleLauncher.tsx';
const EVENT_PANEL = 'src/components/hub/EventDetailPanel.tsx';
const SUMMARY_PANEL = 'src/components/trip/StopSummaryPanel.tsx';
const MATCH = 'src/components/hub/MatchReviewSection.tsx';
const WORDS = 'src/lib/liveStopWords.ts';
const REGISTRY = 'scripts/assert-tool-registry.ts';
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (text: string, needle: string): number => text.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** Text as React writes it into markup. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

/** Each step found after the one before it. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = -1;
  for (const step of steps) {
    const next = body.indexOf(step, at + 1);
    assert.ok(next > at, `${what}: "${step}" after the step before it`);
    at = next;
  }
}
/** A function the file does not export, from its keyword to its close at the line's start. */
const helperOf = (source: string, head: string): string => {
  const start = source.indexOf(head);
  assert.ok(start > -1, head);
  return source.slice(start, source.indexOf('\n}\n', start) + 2);
};
/** One exported handler, from its keyword to the next handler (or the file's end). */
const handlerOf = (source: string, name: 'GET' | 'POST' | 'PATCH'): string => {
  const start = source.indexOf(`export async function ${name}(`);
  assert.ok(start > -1, name);
  const next = source.indexOf('export async function ', start + 1);
  return source.slice(start, next === -1 ? source.length : next);
};

// ── THE MADE-UP STOP ─────────────────────────────────────────────────────────
// Port Lark, 2027-03-04 → 2027-03-13, read on 2027-03-12: nine days, week 1 Mar 4–10 and week 2 Mar 11–12. Records on the 4th, the
// 6th and the 11th; a market not recorded on the 5th; nothing on the 12th.

const D1 = '2027-03-04';
const D2 = '2027-03-05';
const D3 = '2027-03-06';
const D4 = '2027-03-11';
const D5 = '2027-03-12';
const PLANS: readonly Plan[] = [
  STAY,
  { id: 'swim-04', kind: 'Swim', account: '9960', day: D1, start: '07:00', minutes: 60, dollars: 5, vendor: { name: 'Cove Club' }, record: { outcome: 'skipped', notes: 'The tide came in too high' } },
  { id: 'coffee-06', kind: 'Coffee', account: '9500', day: D3, start: '15:00', minutes: 30, dollars: 4, vendor: { name: 'Pier Beans' }, record: { outcome: 'done', what: 'Edited the photos' } },
  { id: 'supper-11', kind: 'Supper', account: '9500', day: D4, start: '19:00', minutes: 120, dollars: 18, vendor: { name: 'Tin Roof Bar' }, record: { outcome: 'done', notes: 'A loud and happy room' } },
  { id: 'market-05', kind: 'Market', account: '9500', day: D2, start: '12:00', minutes: 60, dollars: 8, vendor: { name: 'Fish Market' } },
];
let memo: Promise<LiveStop> | undefined;
const theStop = (): Promise<LiveStop> => {
  if (memo === undefined) memo = liveOf(PLANS, '2027-03-12').then(onlyStop);
  return memo;
};

const EARLY = '2027-03-12T09:00:00.000Z';
const LATE = '2027-03-12T10:00:00.000Z';
const ASKED: DayAnswer['ask'] = { dates: [D1, D3, D4], weeks: [1, 2] };
const NOTHING_ASKED: DayAnswer['ask'] = { dates: [], weeks: [] };
const lists = (days: DayLists['days'], weeks: DayLists['weeks'], at: string): DayLists => ({ days, weeks, at });
/** GET's answer for the made-up stop, built as the route builds it. */
const answerOf = (stop: LiveStop, draft: DayLists | null, published: DayLists | null, ask: DayAnswer['ask'] = ASKED): DayAnswer => ({
  stop: stop.id,
  place: titlePlace(stop.place),
  days: stop.days.map((day) => ({ date: day.date, n: day.n })),
  weeks: stop.weeks.map((week) => ({ n: week.n, first: week.first, last: week.last })),
  draft,
  published,
  recorded: daysEntriesOf(stop).map((day) => day.date),
  ask,
});
const facts = (answer: DayAnswer, day: string) => {
  const read = dayStoryOf(answer, day);
  assert.ok(read !== undefined, `${day}: a day of the stop`);
  return read;
};

// ── G · THE ROUTE, READ FROM ITS SOURCE ──────────────────────────────────────

test('G1 the gate’s order is kept: the copied gate stands byte for byte, and GET opens with the 401, the owner’s 404, then the stop’s 404 — the stop now asked by ?stop or ?day', () => {
  const route = code(ROUTE);
  const summary = code(SUMMARY_ROUTE);
  for (const head of ['async function ownerOf(', 'function notFound(', 'async function liveStopOf(', 'async function bodyOf(']) assert.equal(helperOf(route, head), helperOf(summary, head), `${head} — as stop-summary’s`);
  const get = handlerOf(route, 'GET');
  const steps = ['const owner = await ownerOf();', 'if (!owner.ok) return owner.response;', 'const stop = await askedStopOf(request.nextUrl.searchParams);', 'if (stop === null) return notFound();'];
  inOrder(get, steps, 'GET');
  const gateEnd = get.indexOf(steps[3]);
  for (const act of ['prisma.trip_stop_days', 'publishedOf(', 'draftOf(', 'daysEntriesOf(', 'titlePlace(']) assert.ok(get.indexOf(act) > gateEnd, `${act}: after the gate`);
  assert.equal(count(get, 'notFound()'), 1, 'one 404 for every stop that is not asked rightly');
});

test('G2 GET takes exactly one of ?stop and ?day: both and neither name no stop; ?day reads the stops as liveStopOf does, refuses a day isIsoDay refuses, and a day no live stop holds — each the same 404', () => {
  const route = code(ROUTE);
  assert.equal(helperOf(route, 'async function askedStopOf('), [
    'async function askedStopOf(params: URLSearchParams): Promise<LiveStop | null> {',
    "  const id = params.get('stop');",
    "  const day = params.get('day');",
    '  if (id !== null && day === null) return liveStopOf(id);',
    '  if (day !== null && id === null) return liveStopOnDay(day);',
    '  return null;',
    '}',
  ].join('\n'), 'both, or neither: null');
  assert.equal(helperOf(route, 'async function liveStopOnDay('), [
    'async function liveStopOnDay(day: string): Promise<LiveStop | null> {',
    '  if (!isIsoDay(day)) return null;',
    '  const { stops } = await readLiveStops(prisma, adminUserId(), new Date());',
    '  const holding = stops.filter((s) => s.days.some((d) => d.date === day));',
    '  return holding.length === 0 ? null : holding[holding.length - 1];',
    '}',
  ].join('\n'), 'a stop whose days hold the day — the later one when two do — or null');
  assert.ok(helperOf(route, 'async function liveStopOf(').includes('const { stops } = await readLiveStops(prisma, adminUserId(), new Date());'), 'read as liveStopOf reads the stops');
  assert.match(route, /import \{ isIsoDay \} from '@\/lib\/budget\/days';/);
  for (const [day, ok] of [[D1, true], ['2027-3-4', false], ['2027-02-30', false], ['', false], ['2027-03-04T00:00', false], ['04/03/2027', false]] as const) assert.equal(isIsoDay(day), ok, `isIsoDay(${JSON.stringify(day)})`);
});

test('G3 both modes answer, beside the fields they answered, the stop’s place (titlePlace), its days ({ date, n }) and its weeks ({ n, first, last }) — one answer for either mode', async () => {
  const get = handlerOf(code(ROUTE), 'GET');
  inOrder(get, [
    'const row = await prisma.trip_stop_days.findFirst({ where: { user_id: user.id, stop_id: stop.id } });',
    'const published = publishedOf(row);',
    'return NextResponse.json({',
    'stop: stop.id,',
    'place: titlePlace(stop.place),',
    'days: stop.days.map((day) => ({ date: day.date, n: day.n })),',
    'weeks: stop.weeks.map((week) => ({ n: week.n, first: week.first, last: week.last })),',
    'draft: draftOf(row),',
    'published,',
    'recorded: daysEntriesOf(stop).map((day) => day.date),',
    'ask: askOf(stop, published),',
  ], 'GET');
  assert.equal(count(get, 'NextResponse.json({'), 1, 'one answer, whichever way the stop was asked');
  assert.match(code(ROUTE), /import \{ titlePlace \} from '@\/lib\/wasHereWords';/);
  const stop = await theStop();
  const answer = answerOf(stop, null, null);
  assert.equal(answer.place, 'Port Lark, Gull Coast');
  assert.deepEqual(answer.days.map((d) => `${d.n}:${d.date}`), ['1:2027-03-04', '2:2027-03-05', '3:2027-03-06', '4:2027-03-07', '5:2027-03-08', '6:2027-03-09', '7:2027-03-10', '8:2027-03-11', '9:2027-03-12']);
  assert.deepEqual(answer.weeks, [{ n: 1, first: D1, last: '2027-03-10' }, { n: 2, first: D4, last: D5 }]);
  assert.deepEqual(dayAnswerOf(JSON.parse(JSON.stringify(answer))), answer, 'the card reads the route’s answer back whole');
});

test('G4 the header says what GET by day answers, and its note now says the page that reads the published words is DAYS-03 — the stop page’s calendar', () => {
  const notes = comments(ROUTE);
  assert.match(notes, /\?day=YYYY-MM-DD {8}→ DAYS-02 \(2026-12-07\): the same answer, for the owner's live stop whose days hold that day —/);
  assert.match(notes, /Exactly one of \?stop and \?day is asked: both, neither, a day isIsoDay refuses and\s*\n \* +a day no live stop holds get the same 404\./);
  assert.match(notes, /DAYS-02 \(2026-12-07\): the calendar's day\s*\n \* card \(src\/components\/hub\/CalendarDayStory\.tsx\) reads, writes and publishes through this route; the page that reads the\s*\n \* published words is DAYS-03 \(the stop page's calendar\) — "No page reads the table yet \(DAYS-02\)" until then\./);
});

test('G5 POST and PATCH are byte for byte main’s (72b0efaf): Write’s paid call is DAYS-01’s, behind its gate and its AI caps, unchanged — but for the form AIFORM-01 asks for (2026-12-07)', () => {
  const route = code(ROUTE);
  assert.equal(sha256(handlerOf(route, 'POST')), '66f9b1c8b51f0a51b83a5655e7ea64a459c8fcb8f3524ae78b8cabd5ae651993', 'POST'); // AIFORM-01 (2026-12-07): the call asks for its form, forced, and the form is read before parseDays (src/lib/ai/answerForm.ts) — main's 14024a4968d4cb20ca6f36997c0cc13376b5ba650e203dd5694927c3216e6a5e until then
  assert.equal(sha256(handlerOf(route, 'PATCH')), 'b04044588f99dbf57ba539614d916d407f313fdfcdb2c437c6d6999b1c1c6657', 'PATCH');
  assert.ok(handlerOf(route, 'POST').indexOf('aiCaps(') < handlerOf(route, 'POST').indexOf('recordUsage('), 'the caps before the paid call');
});

// ── D · THE DAY'S FACTS, ITEM BY ITEM ────────────────────────────────────────

test('D1 the newest words, item by item: published newer wins; the draft newer wins; the same instant goes to the published words; one list alone gives its words; neither gives none', async () => {
  const stop = await theStop();
  const draft = (at: string) => lists([{ date: D1, story: 'The draft’s paragraph.' }], [{ n: 1, title: 'The draft’s title' }], at);
  const published = (at: string) => lists([{ date: D1, story: 'The published paragraph.' }], [{ n: 1, title: 'The published title' }], at);
  const newer = facts(answerOf(stop, draft(EARLY), published(LATE)), D1);
  assert.deepEqual([newer.story, newer.title], ['The published paragraph.', 'The published title'], 'published newer');
  const older = facts(answerOf(stop, draft(LATE), published(EARLY)), D1);
  assert.deepEqual([older.story, older.title], ['The draft’s paragraph.', 'The draft’s title'], 'the draft newer');
  const same = facts(answerOf(stop, draft(EARLY), published(EARLY)), D1);
  assert.deepEqual([same.story, same.title], ['The published paragraph.', 'The published title'], 'the same instant: published wins');
  const onlyDraft = facts(answerOf(stop, draft(EARLY), null), D1);
  assert.deepEqual([onlyDraft.story, onlyDraft.title], ['The draft’s paragraph.', 'The draft’s title'], 'only the draft');
  const onlyPublished = facts(answerOf(stop, null, published(EARLY)), D1);
  assert.deepEqual([onlyPublished.story, onlyPublished.title], ['The published paragraph.', 'The published title'], 'only the published words');
  const neither = facts(answerOf(stop, null, null), D1);
  assert.deepEqual([neither.story, neither.title], [null, null], 'neither');
  assert.deepEqual([newestWords(null, null), newestWords({ words: 'a', at: EARLY }, null), newestWords(null, { words: 'b', at: EARLY })], [null, 'a', 'b']);
});

test('D2 item by item, never list by list: an older draft still gives the words only it holds, and a newer draft loses the items the published list holds newer', async () => {
  const stop = await theStop();
  const draft = lists([{ date: D3, story: 'Only the draft tells the 6th.' }], [{ n: 1, title: 'Only the draft titles week 1' }], EARLY);
  const published = lists([{ date: D1, story: 'Only the published words tell the 4th.' }], [{ n: 2, title: 'Only published for week 2' }], LATE);
  const answer = answerOf(stop, draft, published);
  assert.deepEqual([facts(answer, D1).story, facts(answer, D1).title], ['Only the published words tell the 4th.', 'Only the draft titles week 1']);
  assert.deepEqual([facts(answer, D3).story, facts(answer, D3).title], ['Only the draft tells the 6th.', 'Only the draft titles week 1']);
  assert.deepEqual([facts(answer, D4).story, facts(answer, D4).title], [null, 'Only published for week 2']);
});

test('D3 the day’s n among the stop’s days, their count and its week; which days have their boxes — a recorded day, or one a list holds words for, or for its week; any other shows the head and “Nothing recorded yet” alone', async () => {
  const stop = await theStop();
  const bare = answerOf(stop, null, null);
  assert.deepEqual(bare.recorded, [D1, D3, D4]);
  assert.deepEqual(facts(bare, D4), { n: 8, count: 9, week: { n: 2, first: D4, last: D5 }, recorded: true, story: null, title: null, boxes: true });
  assert.deepEqual([D1, D2, D3, D4, D5].map((day) => facts(bare, day).boxes), [true, false, true, true, false], 'the recorded days');
  const toldSecond = answerOf(stop, null, lists([{ date: D2, story: 'A paragraph for a day with no record.' }], [], EARLY));
  assert.equal(facts(toldSecond, D2).boxes, true, 'a list holds words for the day');
  const titledWeekTwo = answerOf(stop, lists([], [{ n: 2, title: 'The ferry page' }], EARLY), null);
  assert.equal(facts(titledWeekTwo, D5).boxes, true, 'a list holds words for its week');
  assert.equal(facts(titledWeekTwo, D2).boxes, false, 'week 1 holds no title');
  assert.equal(dayStoryOf(bare, '2027-03-13'), undefined, 'the day of leaving holds no day row: not a day of the stop');
  assert.equal(dayStoryOf(bare, '2027-04-01'), undefined);
});

// ── R · THE READ: WHAT DRAWS THE CARD ────────────────────────────────────────

test('R1 only a 200 JSON answer the card can read, holding the day, draws it; a 5xx draws it with its own words; a 404, a 401, a redirect, any other answer and a read that never reached the server draw nothing', async () => {
  const stop = await theStop();
  const body = JSON.parse(JSON.stringify(answerOf(stop, null, null))) as Record<string, unknown>;
  const answered = (status: number, b: Record<string, unknown> | null): Reply => ({ kind: 'answered', status, body: b });
  assert.deepEqual(dayDrawOf(answered(200, body), D1), { draw: 'day', answer: answerOf(stop, null, null) });
  for (const [reply, why] of [
    [answered(200, null), 'a 200 that is no JSON'],
    [answered(200, { ...body, place: 7 }), 'a 200 the card cannot read'],
    [answered(200, { ...body, published: { days: [], weeks: [], at: 'soon' } }), 'a 200 whose instant cannot be read'],
    [answered(404, { error: 'Not found' }), 'a 404 — a day of no live stop, or anyone not the owner'],
    [answered(401, { error: 'Unauthorized' }), 'a 401'],
    [answered(409, { message: 'no' }), 'any other answer'],
    [{ kind: 'redirected' }, 'a redirect'],
    [{ kind: 'unreached' }, 'a read that never reached the server'],
  ] as const) assert.deepEqual(dayDrawOf(reply, D1), { draw: 'nothing' }, why);
  assert.deepEqual(dayDrawOf(answered(200, body), '2027-04-01'), { draw: 'nothing' }, 'a 200 that does not hold the day');
  assert.deepEqual(dayDrawOf(answered(500, { message: 'Failed to read the stop days' }), D1), { draw: 'words', words: 'Failed to read the stop days' });
  assert.deepEqual(dayDrawOf(answered(503, null), D1), { draw: 'words', words: liveSummaryNoWords(503) });
  assert.equal(listsOf({ days: [{ date: D1, story: 3 }], weeks: [], at: EARLY }), undefined, 'a story that is not words');
  assert.equal(listsOf({ days: [], weeks: [{ n: 1.5, title: 'x' }], at: EARLY }), undefined, 'a week that is not whole');
});

test('R2 nothing is drawn on the server, and the card asks GET ?day=<day> with SAME — on mount and whenever the day changes', () => {
  assert.equal(renderToStaticMarkup(React.createElement(CalendarDayStory, { day: D1 })), '', 'the server render holds none of it');
  const card = code(CARD);
  assert.ok(card.includes('const [card, setCard] = useState<Card | null>(null);'), 'nothing until a read answers');
  inOrder(card, ['useEffect(() => {', 'let current = true;', 'void send(dayReadUrl(day), dayReadInit).then((reply) => {', 'if (current) setCard((now) => againOf(now, cardOf(day, reply)));', 'current = false;', '}, [day, reads]);'], 'the read'); // CAL-EDIT (2026-12-07): the read lands through againOf, and it runs again whenever the page's `reads` changes — `setCard(cardOf(day, reply))` and `[day]` until then
  assert.ok(card.includes('if (card === null || card.day !== day || card.draw.draw === \'nothing\') return null;'), 'a card for another day is not drawn');
  assert.equal(dayReadUrl(D1), '/api/operations/stop-days?day=2027-03-04');
  assert.deepEqual(dayReadInit, { redirect: 'manual', credentials: 'same-origin' });
  assert.deepEqual(SAME, { redirect: 'manual', credentials: 'same-origin' });
});

// ── V · THE VIEW ─────────────────────────────────────────────────────────────

const BOX = 'w-full rounded border border-border bg-white px-2 py-1.5 text-sm text-text-primary outline-none focus:border-brand-purple';
const STATE = 'font-mono text-xs text-text-faint';
const WRITE = 'rounded border border-border px-3 py-1.5 text-xs text-text-muted hover:bg-bg-row disabled:opacity-50'; // CAL-EDIT (2026-12-07): Write wears Publish's disabled look — it ended at hover:bg-bg-row until then
const PUBLISH = 'rounded bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50';
const view = (answer: DayAnswer, day: string, boxes: DayBoxes, busy = false, said: string | null = null): string =>
  renderToStaticMarkup(React.createElement(DayStoryView, { day, answer, facts: facts(answer, day), boxes, busy, said, onWrite: () => undefined, onPublish: () => undefined, onEdit: () => undefined }));
const tag = (html: string, hook: string): string => {
  const m = new RegExp(`<[a-z]+[^>]*${hook}[^>]*>`).exec(html);
  assert.ok(m !== null, hook);
  return m[0];
};

test('V1 the view, in the event panel’s own look: the card and its head (the day, its n of the stop’s days, the place, in labelClass), the week’s words and its title box, the paragraph’s label and box, the states, Write and Publish — each word read, each text a text child', async () => {
  const stop = await theStop();
  const answer = answerOf(stop, lists([{ date: D1, story: 'Draft words.' }], [], EARLY), lists([{ date: D1, story: 'A <b>bold</b> day & a calm one.' }], [{ n: 1, title: 'Tides and noodle bowls' }], LATE));
  const html = view(answer, D1, { story: 'A <b>bold</b> day & a calm one.', title: 'Tides and noodle bowls' }, false, 'the route answered 502 with no words');
  const weekWords = liveWeekWords({ n: 1, first: D1, last: '2027-03-10' });
  assert.equal(weekWords, 'Week 1 · Mar 4–10, 2027');
  assert.ok(html.startsWith('<section data-calendar-day-story="true" class="mt-4 max-w-lg rounded-lg border border-border p-3">'), 'the card at the panel’s width');
  inOrder(html, [
    '<div class="flex items-start justify-between gap-3 border-b border-border py-2 last:border-0">',
    `<span class="${labelClass}">${esc(dayLabel(D1) + JOIN + dayOfWords(1, 9))}</span>`,
    `<span class="${labelClass}">Port Lark, Gull Coast</span>`,
    `<p class="${labelClass}">${esc(weekWords)}</p>`,
    `<input data-calendar-week-title="true" aria-label="${esc(liveWeekTitleBoxWords(weekWords))}" class="${BOX}" value="Tides and noodle bowls"/>`,
    `<p class="${labelClass}">${esc(LIVE_DAY_STORY_LABEL)}</p>`,
    `<textarea data-calendar-day-paragraph="true" rows="6" aria-label="${esc(LIVE_DAY_STORY_LABEL)}" class="${BOX}">${esc('A <b>bold</b> day & a calm one.')}</textarea>`,
    `<p class="${STATE}">${esc(liveSummaryPublishedWords(LATE))}</p>`,
    `<p class="${STATE}">${esc(liveSummaryDraftWords(EARLY))}</p>`,
    `<button type="button" data-calendar-day-write="true" class="${WRITE}">${LIVE_SUMMARY_REWRITE}</button>`,
    `<button type="button" data-calendar-day-publish="true" class="${PUBLISH}">${LIVE_SUMMARY_PUBLISH}</button>`,
    '<p class="text-xs text-status-danger" role="alert">the route answered 502 with no words</p>',
  ], 'the card');
  assert.equal(dayLabel(D1) + JOIN + dayOfWords(1, 9), 'Thu Mar 4 · Day 1 of 9');
  assert.equal(liveWeekTitleBoxWords(weekWords), 'Week 1 · Mar 4–10, 2027: title');
  assert.equal(count(html, '<b>'), 0, 'the words are text, never HTML');
  assert.deepEqual([LIVE_DAY_STORY_LABEL, LIVE_DAYS_NOTHING_RECORDED], ['The day’s paragraph', 'Nothing recorded yet']);
});

test('V2 the states: “Not published” until the published list holds the day; the draft’s line only when the draft holds it; no said line without words', async () => {
  const stop = await theStop();
  const titledOnly = answerOf(stop, null, lists([], [{ n: 1, title: 'A title alone' }], LATE));
  const html = view(titledOnly, D1, { story: '', title: 'A title alone' });
  assert.ok(html.includes(`<p class="${STATE}">${LIVE_SUMMARY_NOT_PUBLISHED}</p>`), 'the published list holds the week, not the day');
  assert.equal(count(html, `<p class="${STATE}">`), 1, 'no draft line');
  assert.equal(count(html, 'role="alert"'), 0, 'no said line');
  assert.ok(html.includes('<textarea data-calendar-day-paragraph="true" rows="6"'), 'the boxes: the day is recorded');
});

test('V3 a day with no boxes shows the head and “Nothing recorded yet” alone; a 5xx shows the card with its words alone', async () => {
  const stop = await theStop();
  const html = view(answerOf(stop, null, null), D2, { story: '', title: '' });
  assert.ok(html.includes(`<span class="${labelClass}">${esc(dayLabel(D2) + JOIN + dayOfWords(2, 9))}</span>`));
  assert.ok(html.includes(`<p class="${STATE}">${LIVE_DAYS_NOTHING_RECORDED}</p>`));
  for (const absent of ['<input', '<textarea', '<button', 'role="alert"', LIVE_SUMMARY_NOT_PUBLISHED]) assert.ok(!html.includes(absent), `no ${absent}`);
  assert.equal(renderToStaticMarkup(React.createElement(DayStoryWordsView, { words: 'Failed to read the stop days' })), '<section data-calendar-day-story="true" class="mt-4 max-w-lg rounded-lg border border-border p-3"><p class="text-xs text-status-danger" role="alert">Failed to read the stop days</p></section>');
});

test('V4 shared, not retyped: labelClass is EventDetailPanel’s, imported; SAME, JSON_BODY, readableAt, instantOf, send, wordsOf and writeAnswerOf are StopSummaryPanel’s; Write wears the panel’s button classes and Publish MatchReviewSection’s; no word typed in the card; no HTML set', () => {
  const card = code(CARD);
  assert.match(card, /import \{ labelClass \} from '@\/components\/hub\/EventDetailPanel';/);
  assert.match(card, /import \{ JSON_BODY, SAME, instantOf, readableAt, send, wordsOf, writeAnswerOf, type Reply \} from '@\/components\/trip\/StopSummaryPanel';/);
  assert.ok(!card.includes('text-text-faint uppercase tracking-wide text-xs font-mono'), 'labelClass is not retyped');
  assert.ok(!card.includes("redirect: 'manual'") && !card.includes("'Content-Type'") && !card.includes('Date.parse') && !/\bfetch\(/.test(card), 'SAME, JSON_BODY, the instant readers and send are not retyped');
  assert.ok(whole(EVENT_PANEL).split('\n')[454].includes(`className="${WRITE.replace(' disabled:opacity-50', '')}"`) && WRITE.endsWith(' disabled:opacity-50') && PUBLISH.endsWith(' disabled:opacity-50'), 'EventDetailPanel’s button classes (:455), and Publish’s disabled look'); // CAL-EDIT (2026-12-07): the panel's line moved with its two props, and Write gained Publish's disabled:opacity-50 — `[426]` and the panel's classes alone until then
  assert.ok(whole(MATCH).split('\n')[170].includes(`className="${PUBLISH}"`), 'MatchReviewSection’s primary classes (:171)');
  assert.doesNotMatch(card, /dangerouslySetInnerHTML|innerHTML/);
  assert.doesNotMatch(card, />[^<>{}\n]*[A-Za-z][^<>{}\n]*<\/[a-z]/, 'every text is an expression — no word typed between tags');
  for (const word of ['Write', 'Rewrite', 'Publish', 'Not published', 'Published ', 'Draft written', 'Nothing recorded yet', 'paragraph', ': title', 'Week ', 'Day ']) assert.ok(!card.includes(`'${word}`) && !card.includes(`"${word}`) && !card.includes(`\`${word}`), `no word typed in the card — ${word}`);
  assert.doesNotMatch(card, /—/, 'no long dash in a word the card types');
  for (const name of ['LIVE_DAY_STORY_LABEL', 'LIVE_DAYS_NOTHING_RECORDED', 'liveWeekTitleBoxWords']) assert.equal(count(code(WORDS), `export const ${name} =`), 1, `${name}: liveStopWords.ts’s`);
});

// ── P · PUBLISH ──────────────────────────────────────────────────────────────

const PUBLISHED = lists([{ date: D1, story: 'Published 4th.' }, { date: D3, story: 'Published 6th.' }, { date: D4, story: 'Published 11th.' }], [{ n: 1, title: 'Week one' }, { n: 2, title: 'Week two' }], EARLY);

test('P1 Publish sends the published lists with this day’s paragraph and its week’s title in their place — replaced in place, inserted in date order — and every other published item as it was', async () => {
  const stop = await theStop();
  const replaced = publishBodyOf(answerOf(stop, null, PUBLISHED), D3, 1, { story: 'The 6th, rewritten.', title: 'Week one, rewritten' });
  assert.deepEqual(replaced, {
    stop: stop.id,
    days: [{ date: D1, story: 'Published 4th.' }, { date: D3, story: 'The 6th, rewritten.' }, { date: D4, story: 'Published 11th.' }],
    weeks: [{ n: 1, title: 'Week one, rewritten' }, { n: 2, title: 'Week two' }],
  });
  assert.ok(replaced.days[0] === PUBLISHED.days[0] && replaced.days[2] === PUBLISHED.days[2] && replaced.weeks[1] === PUBLISHED.weeks[1], 'the other items, unchanged');
  const without = lists([PUBLISHED.days[0], PUBLISHED.days[2]], [PUBLISHED.weeks[1]], EARLY);
  const inserted = publishBodyOf(answerOf(stop, null, without), D3, 1, { story: 'The 6th, new.', title: 'Week one, new' });
  assert.deepEqual(inserted.days.map((d) => d.date), [D1, D3, D4], 'in date order');
  assert.deepEqual(inserted.weeks.map((w) => w.n), [1, 2], 'in order');
  assert.deepEqual(publishBodyOf(answerOf(stop, null, null), D2, 1, { story: 'A first paragraph.', title: 'A first title' }), { stop: stop.id, days: [{ date: D2, story: 'A first paragraph.' }], weeks: [{ n: 1, title: 'A first title' }] }, 'nothing published yet');
});

test('P2 an empty box is left out — the day, or the week — and every other item stays; the words go as typed, never trimmed, a blank-only box included', async () => {
  const stop = await theStop();
  const emptied = publishBodyOf(answerOf(stop, null, PUBLISHED), D3, 1, { story: '', title: '' });
  assert.deepEqual(emptied.days, [PUBLISHED.days[0], PUBLISHED.days[2]], 'the day left out');
  assert.deepEqual(emptied.weeks, [PUBLISHED.weeks[1]], 'its week left out');
  const typed = publishBodyOf(answerOf(stop, null, PUBLISHED), D3, 2, { story: '  Spaced words, as typed.  ', title: '   ' });
  assert.deepEqual(typed.days[1], { date: D3, story: '  Spaced words, as typed.  ' }, 'never trimmed');
  assert.deepEqual(typed.weeks, [PUBLISHED.weeks[0], { n: 2, title: '   ' }], 'a blank-only box is sent — the route refuses it by name');
  const init = dayPublishInit(typed);
  assert.deepEqual([init.method, init.headers, init.redirect, init.credentials], ['PATCH', JSON_BODY, 'manual', 'same-origin']);
  assert.deepEqual(JSON.parse(String(init.body)), typed);
});

test('P3 a 200 Publish reads GET again and draws that answer; a refusal says writeAnswerOf’s words', () => {
  const card = code(CARD);
  inOrder(card, [
    'const publish = (): void => {',
    'const body = publishBodyOf(answer, day, facts.week.n, card.boxes);',
    'update((now) => ({ ...now, busy: true, said: null }));',
    'void send(DAYS_ROUTE, dayPublishInit(body)).then((reply) => {',
    'const published = writeAnswerOf(reply);',
    'if (!published.ok) {',
    'update((now) => ({ ...now, busy: false, said: published.words }));',
    'void send(dayReadUrl(day), dayReadInit).then((again) => update(() => cardOf(day, again)));',
  ], 'Publish');
  assert.deepEqual(writeAnswerOf({ kind: 'answered', status: 400, body: { error: 'Validation', message: 'day 1\'s story is blank' } }), { ok: false, words: 'day 1\'s story is blank' });
  assert.equal(DAYS_ROUTE, '/api/operations/stop-days');
});

// ── W · WRITE ────────────────────────────────────────────────────────────────

test('W1 Write says Rewrite when the draft holds this day or its week, else Write; it is disabled while a request is out, or when the answer asks for no date and no week', async () => {
  const stop = await theStop();
  const writeTag = (answer: DayAnswer, busy = false): string => tag(view(answer, D1, { story: '', title: '' }, busy), 'data-calendar-day-write');
  assert.ok(view(answerOf(stop, null, null), D1, { story: '', title: '' }).includes(`>${LIVE_SUMMARY_WRITE}</button>`), 'no draft: Write');
  assert.ok(view(answerOf(stop, lists([{ date: D1, story: 'x' }], [], EARLY), null), D1, { story: 'x', title: '' }).includes(`>${LIVE_SUMMARY_REWRITE}</button>`), 'the draft holds the day');
  assert.ok(view(answerOf(stop, lists([], [{ n: 1, title: 'x' }], EARLY), null), D1, { story: '', title: 'x' }).includes(`>${LIVE_SUMMARY_REWRITE}</button>`), 'the draft holds its week');
  assert.ok(view(answerOf(stop, lists([{ date: D4, story: 'x' }], [{ n: 2, title: 'y' }], EARLY), null), D1, { story: '', title: '' }).includes(`>${LIVE_SUMMARY_WRITE}</button>`), 'the draft holds another day and week only');
  assert.ok(!writeTag(answerOf(stop, null, null)).includes('disabled=""'), 'asked: enabled'); // CAL-EDIT (2026-12-07): the attribute — the class names disabled:opacity-50 now; includes('disabled') until then
  assert.ok(!writeTag(answerOf(stop, null, null, { dates: [], weeks: [2] })).includes('disabled=""'), 'a week asked: enabled'); // CAL-EDIT (2026-12-07): the attribute, as above
  assert.ok(writeTag(answerOf(stop, null, null, NOTHING_ASKED)).includes('disabled=""'), 'nothing asked: disabled');
  assert.ok(writeTag(answerOf(stop, null, null), true).includes('disabled=""'), 'busy: disabled');
  assert.ok(tag(view(answerOf(stop, null, null), D1, { story: '', title: '' }, true), 'data-calendar-day-publish').includes('disabled=""'), 'Publish too, while busy');
  assert.ok(code(CARD).includes('disabled={busy || !facts.boxes}'), 'Publish: disabled while busy, or with no boxes');
});

test('W2 Write sends POST { stop }; its new draft fills only this day’s box and its week’s, each keeping its own when the draft does not hold it; a refusal says writeAnswerOf’s words, a draft it cannot read liveSummaryNoWords(200)', async () => {
  const stop = await theStop();
  const init = dayWriteInit(stop.id);
  assert.deepEqual([init.method, init.headers, init.redirect, init.credentials, JSON.parse(String(init.body))], ['POST', JSON_BODY, 'manual', 'same-origin', { stop: stop.id }]);
  const own: DayBoxes = { story: 'My own words.', title: 'My own title' };
  const full = lists([{ date: D1, story: 'Claude’s 4th.' }, { date: D3, story: 'Claude’s 6th.' }], [{ n: 1, title: 'Claude’s week one' }, { n: 2, title: 'Claude’s week two' }], LATE);
  assert.deepEqual(boxesAfterWrite(full, D1, 1, own), { story: 'Claude’s 4th.', title: 'Claude’s week one' });
  assert.deepEqual(boxesAfterWrite(full, D3, 1, own), { story: 'Claude’s 6th.', title: 'Claude’s week one' });
  assert.deepEqual(boxesAfterWrite(lists([{ date: D3, story: 'Another day.' }], [{ n: 2, title: 'Another week' }], LATE), D1, 1, own), own, 'other days and weeks touch neither box');
  assert.deepEqual(boxesAfterWrite(lists([{ date: D1, story: 'Only the day.' }], [], LATE), D1, 1, own), { story: 'Only the day.', title: 'My own title' });
  inOrder(code(CARD), [
    'const write = (): void => {',
    'update((now) => ({ ...now, busy: true, said: null }));',
    'void send(DAYS_ROUTE, dayWriteInit(answer.stop)).then((reply) => {',
    'const written = writeAnswerOf(reply);',
    'const draft = written.ok ? listsOf(written.body.draft) : undefined;',
    'if (!written.ok) return { ...now, busy: false, said: written.words };',
    'if (draft === undefined) return { ...now, busy: false, said: liveSummaryNoWords(200) };',
    "return { ...now, draw: { draw: 'day', answer: { ...now.draw.answer, draft } }, boxes: boxesAfterWrite(draft, day, facts.week.n, now.boxes), busy: false, said: null };",
  ], 'Write');
  assert.deepEqual(writeAnswerOf({ kind: 'answered', status: 409, body: { error: 'Conflict', message: 'no day of this stop holds a record yet' } }), { ok: false, words: 'no day of this stop holds a record yet' });
  assert.ok(view(answerOf(stop, null, null), D1, { story: '', title: '' }, false, 'no day of this stop holds a record yet').includes('<p class="text-xs text-status-danger" role="alert">no day of this stop holds a record yet</p>'), 'the refusal, said');
});

// ── C · THE CALENDAR AND THE PAGE ────────────────────────────────────────────

test('C1 HubCalendar gains onPickDay, optional, beside fillRoom on its line — no line moves: an event click hands it the event’s start date as the day view reads one, a day click its key; ModuleLauncher’s mount passes none', () => {
  const hub = code(HUB);
  assert.match(hub, / {2}fillRoom\?: boolean; onPickDay\?: \(date: string\) => void; onTimeSaved\?: \(\) => void; *\n\}/, 'beside fillRoom, on its line'); // CAL-EDIT (2026-12-07): onTimeSaved beside it — the line ended at onPickDay's until then
  assert.equal(whole(HUB).replace(/\n$/, '').split('\n').length, 428, 'the registry cites :201, :208 and :217'); // CAL-EDIT (2026-12-07): its lines moved with the Time box — 409, no line moved and the registry citing :192, :199 and :208, until then
  assert.ok(hub.includes('export default function HubCalendar({ demoEvents, onRequireAuth, fillRoom = false, onPickDay, onTimeSaved }: HubCalendarProps = {}) {')); // CAL-EDIT (2026-12-07): onTimeSaved taken beside it — `onPickDay }` until then
  inOrder(hub, ['const handleEventClick = (event: GridEvent) => {', 'setDetailEvent(drillOf(event));', "onPickDay?.((event.startDate || '').slice(0, 10));", '};'], 'the event click');
  assert.ok(hub.includes('onDayClick={(dateKey) => { setOpenDay(dateKey); onPickDay?.(dateKey); }}'), 'the day click');
  assert.ok(hub.includes("const start = (e.startDate || '').slice(0, 10);"), 'the day view reads an event’s day the same way');
  assert.equal(count(hub, 'onPickDay'), 4, 'declared, taken, and called from the two clicks alone');
  const launcher = code(LAUNCHER);
  assert.ok(launcher.includes('<HubCalendar />') && !launcher.includes('onPickDay'), 'the cockpit passes nothing');
});

test('C2 MYWORDS-01 (2026-12-08): the day card left the page — no picked day, no import of the card or of localToday, the grid alone in its room; its doc says so, and says what DAYS-02 did. Until then the page held the picked day in React state — the viewer’s local date today, read on mount — passed onPickDay, and mounted the card right after the room, inside AppLayout', () => {
  const page = code(PAGE);
  assert.ok(page.startsWith("'use client';"));
  assert.doesNotMatch(page, /CalendarDayStory|localToday|useState|useEffect|onPickDay|setPicked/, 'no card, no picked day, no today read'); // MYWORDS-01 (2026-12-08): the two imports — /import CalendarDayStory from '@\/components\/hub\/CalendarDayStory';/ and /import \{ localToday \} from '@\/lib\/localToday';/ — and today on mount, inOrder(page, ['const [picked, setPicked] = useState<string | null>(null);', 'useEffect(() => {', 'setPicked(localToday());', '}, []);']), until then
  assert.match(page, /<AppLayout page wide>\s*<div data-calendar-room className="sm:h-\[calc\(100dvh-var\(--fr-head\)-var\(--fr-band\)-1rem\)\]">\s*<HubCalendar fillRoom \/>\s*<\/div>\s*<\/AppLayout>/, 'the grid alone in its room'); // FRAME-01 (2026-12-29): re-pointed — the room is one class under the frame, its header and its band off the window by the stylesheet's own two measures; two classes, 60px off from sm and 72px from lg, the old bar's row, until then // DASH-02 (2026-12-27): re-pointed — the room is two classes under the new bar, its row off the window at 60px from sm and at 72px from lg: one class, `sm:h-\[calc\(100vh-4rem-1px\)\]`, the old bar's 3rem and its 1px border, until then // MYWORDS-01 (2026-12-08): `<HubCalendar fillRoom onPickDay=\{setPicked\} onTimeSaved=\{bumpReads\} \/>\s*<\/div>\s*\{picked !== null && <CalendarDayStory day=\{picked\} reads=\{reads\} \/>\}\s*<\/AppLayout>`, 'right after the room, inside AppLayout', until then // CAL-EDIT (2026-12-07): the grid hands the page onTimeSaved and the card takes the count — `onPickDay=\{setPicked\} \/>` and `day=\{picked\} \/>` until then
  assert.equal(count(page, '<CalendarDayStory'), 0); // MYWORDS-01 (2026-12-08): 1 until then
  const notes = comments(PAGE);
  assert.match(notes, /MYWORDS-01 \(Alex, 2026-12-08\) — THE DAY CARD LEFT\. The day's words are his\s*\n \* own, drawn on the stop page/); // MYWORDS-01 (2026-12-08): /DAYS-02 \(Alex, 2026-12-07\) — THE DAY'S PARAGRAPH UNDER THE GRID\. PLAN-01 and … grid/ until then
  assert.match(notes, /Until then, DAYS-02 \(2026-12-07\): the day's paragraph was written and\s*\n \* published from under the grid/);
  assert.match(notes, /No calendar row is added, and the one-off law's checks\s*\n \* \(scripts\/assert-tool-registry\.ts, its section 1 from :3730\) stand and pass\./); // MYWORDS-01 (2026-12-08): '… stand unchanged\s*\n \* and pass\.' until then
});

test('C3 the card reads no clock, speaks to /api/operations/stop-days alone, imports none of the days’ server words, and nothing on the calendar stores a thing in the browser', () => {
  const card = code(CARD);
  for (const clock of [/new Date\(/, /Date\.now/, /localToday/, /performance\.now/]) assert.doesNotMatch(card, clock);
  assert.deepEqual([...card.matchAll(/['"`](\/api\/[^'"`?$]*)/g)].map((m) => m[1]), ['/api/operations/stop-days'], 'the one route');
  assert.doesNotMatch(card, /from '@\/lib\/stopDays'|trip_stop_days/, 'it reads the days through the route alone');
  for (const file of [CARD, PAGE, HUB]) for (const store of [/localStorage/, /sessionStorage/, /document\.cookie/, /history\.(push|replace)State/, /router\.(push|replace)/]) assert.doesNotMatch(code(file), store, `${file}: ${store}`);
});

// ── L · THE LAWS THAT STAND ──────────────────────────────────────────────────

/** The registry's own import reading (scripts/assert-tool-registry.ts IMPORT_SPEC and resolveImport), over code(). */
const IMPORT_SPEC = /(?:^|\n)\s*(?:import|export)[\s\S]{0,400}?from\s+['"]([^'"]+)['"]/g;
function resolveImport(fromFile: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = `src/${spec.slice(2)}`;
  else if (spec.startsWith('.')) {
    const dir = fromFile.split('/').slice(0, -1);
    for (const part of spec.split('/')) {
      if (part === '.') continue;
      else if (part === '..') dir.pop();
      else dir.push(part);
    }
    base = dir.join('/');
  } else return null;
  for (const cand of [`${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`]) if (existsSync(resolve(process.cwd(), cand))) return cand;
  return null;
}

test('L1 the one-off law’s section 1 still passes over the calendar’s import tree — the card in it — and its checks stand as main holds them', () => {
  const seen = new Set<string>();
  const stack = [PAGE];
  const failed: string[] = [];
  while (stack.length > 0) {
    const file = stack.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    const body = code(file);
    if (/AddEventForm/.test(body)) failed.push(`${file}: AddEventForm`);
    if (/data-add-event/.test(body)) failed.push(`${file}: data-add-event`);
    if (/<FindThisPlace/.test(body)) failed.push(`${file}: FindThisPlace`);
    for (const m of body.matchAll(/fetch\(\s*['"`]\/api\/calendar\/events['"`][\s\S]{0,200}?method:\s*'(\w+)'/g)) if (m[1] === 'POST') failed.push(`${file}: a POST to the events route`);
    if (/fetch\(\s*['"`]\/api\/chart-of-accounts['"`]/.test(body)) failed.push(`${file}: the merged chart`);
    for (const m of body.matchAll(IMPORT_SPEC)) {
      const next = resolveImport(file, m[1]);
      if (next !== null) stack.push(next);
    }
  }
  assert.deepEqual(failed, []);
  for (const file of [CARD, HUB, EVENT_PANEL, SUMMARY_PANEL, WORDS]) assert.ok(seen.has(file), `${file}: in the calendar’s import tree`);
  const registry = code(REGISTRY);
  const from = registry.indexOf('  const stack = [ONEOFF_CAL_PAGE];');
  const to = registry.indexOf("  if (/INSERT INTO calendar_events/.test(evRoute)) oneoffFail(`${ONEOFF_EV_ROUTE} inserts a row`);");
  assert.ok(from > -1 && to > from);
  assert.equal(sha256(registry.slice(from, to)), '33ce02ca0feb76f3eb7f401b954b1008cf8b86ad01b1befe2f43339be41a3b06', 'section 1, unchanged');
  assert.match(registry, /const ONEOFF_CAL_PAGE = 'src\/app\/calendar\/page\.tsx';/);
});

test('L2 EventDetailPanel.tsx exports labelClass, once — EVENTLINK-01 (2026-12-23): its whole-file hash, byte for byte main’s but for its export — and, CAL-EDIT (2026-12-07), the panel’s moreFacts and box — and, LINKNEAR-01 (2026-12-08), the window’s count and its two lines — until then, is removed; StopSummaryPanel.tsx exports the four names the day card shares, each once — BLOGHOME-01 (2026-12-22): its whole-file hash, byte for byte main’s but for its exports until then, is removed', () => {
  const panel = whole(EVENT_PANEL);
  assert.equal(count(panel, 'export const labelClass ='), 1);
  // EVENTLINK-01 (2026-12-23): the panel's whole-file hash, removed (PINS-01: lines DAYS-02 never wrote — as BLOGHOME-01 removed the summary panel's below); the count of its one export above stands, DAYS-02's own. Until then: assert.equal(sha256(panel.replace('export const labelClass =', 'const labelClass =')), '66e6e0c3bcd21f8d0869cb6b1005a7b9bd3a10b4709e44a372113222f0c5cabc', 'EventDetailPanel.tsx: labelClass exported, and CAL-EDIT’s moreFacts and box, and LINKNEAR-01’s window count, and SPLIT-02’s unlink by its row'); // SPLIT-02 (2026-12-08): the panel's unlink names its row — :253 guards its target and :255's DELETE reads linkShares.ts unlinkQuery, in place, its import joining :69 (split02.test.ts) — 9e927dca774d05a31b342a590baceb3ae660ed278823f783f81f8a009d6d0825 until then // LINKNEAR-01 (2026-12-08): the panel's load refuses an answer without the window's count and keeps it, and both its lists say what they left out (linkNear01.test.ts) — b5a94a9e0e06ffb6672926a490c476347a422dbe20e391f7882a0d4e3828eaec until then // CAL-EDIT (2026-12-07): the panel takes moreFacts and box and draws its census line only with no box — main's f8eb9e968096e40178e61db8488444ac02f13793f61b6428906b67ec4b578e6c until then
  const summary = whole(SUMMARY_PANEL);
  const undone = ['SAME', 'JSON_BODY', 'readableAt', 'instantOf'].reduce((text, name) => {
    assert.equal(count(text, `export const ${name} =`), 1, name);
    return text.replace(`export const ${name} =`, `const ${name} =`);
  }, summary);
  void undone; // BLOGHOME-01 (2026-12-22): assert.equal(sha256(undone), '5c550e86a00e92f242ad00099c66da2b90f41c36a617248bdf29b4a1b6a1d122', 'StopSummaryPanel.tsx: four exported, nothing else') — the panel's whole-file hash — removed (PINS-01: BLOGHOME-01 re-said panelOf and the file's docs, lines DAYS-02 never wrote); the four export counts above stand, DAYS-02's own, and `undone` is read here so that no line of theirs changes
});
