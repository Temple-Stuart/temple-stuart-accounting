/**
 * BLOGHOME-01 (Alex, 2026-12-22) — A STOP'S THREE SUMMARIES ARE WRITTEN AND PUBLISHED FROM HOME'S "Your blog" CARD, FOR THE STOP
 * PICKED THERE; THE OWNER'S PANEL LEAVES THE STOP'S PAGE.
 *
 * H1 HOME'S MOUNT (src/components/home/HomeBlog.tsx): the card mounts the owner's panel once — right after the select, before the
 *    reel series' label — handed the picked stop's id and keyed by it; where no stop is picked it mounts none; it takes the
 *    panel's component alone; across src it is the panel's only mount.
 * H2 THE CARD, DRAWN: no state's markup holds the panel, and no request is made — the panel draws in the browser alone, once its
 *    read answers.
 * H3 THE STOP'S PAGE (src/components/trip/LiveStopView.tsx): it names no panel, keeps its 308 lines, and :166 is a dated comment;
 *    drawn, it holds none of the panel and still holds each published summary once.
 * H4 THE READ IS SAID (src/components/trip/StopSummaryPanel.tsx panelOf): a 200 with its rows draws them; every other reply draws
 *    its words, never nothing.
 * H5 THE BOX ON HOME'S CARD: inside the card's own .ts-live root, every class the box wears is ruled by the thirteen rules
 *    src/app/globals.css already holds; no rule is added for Home.
 *
 * Made-up everything, the suite's own: Port Lark and Salt Flats, their 2027 days (liveStopFixture.ts), and the summaries, the rows
 * and the route's words typed here. Sources are read through code() and comments() (the reader law). No database, no request, no
 * clock, no browser: an effect never runs here, so the panel's read is never sent — what a browser does with the key (a change of
 * stop mounts the panel anew) is React's own rule, held here by the key the card hands it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import type { LiveStopsAnswer } from '../liveStops';
import type { PublishedSummary, PublishedWords } from '../stopSummaryRead';
import type { HomeBlogStop } from '../home/homeBlog';
import { LIVE_SUMMARY_SIGNED_OUT, LIVE_SUMMARY_UNREACHED, liveStopsAround, liveSummaryNoWords } from '../liveStopWords';
import { HomeBlogView, type HomeBlogState } from '@/components/home/HomeBlog';
import LiveStopView from '@/components/trip/LiveStopView';
import StopSummaryPanel, { SummaryPanelView, panelOf, type PanelDraw, type PanelRows, type Reply } from '@/components/trip/StopSummaryPanel';
import { PORT_LARK, SALT_FLATS, TRIP, TYPED, liveOf } from './liveStopFixture';

Object.assign(globalThis, { React });

const HOME = 'src/components/home/HomeBlog.tsx';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const PANEL = 'src/components/trip/StopSummaryPanel.tsx';
const GLOBALS = 'src/app/globals.css';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** Text written as React writes a text child. */
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** Every .ts and .tsx file under src, tests aside. */
const srcFiles = (dir = 'src'): string[] => readdirSync(join(process.cwd(), dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(process.cwd(), path)).isDirectory() ? (name === '__tests__' ? [] : srcFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});

// ── THE MADE-UP CARD: two stops of the suite's own, and the states the card is drawn in ─────────────────────────────────────────

const PORT: HomeBlogStop = { id: 'port-lark-2027-03', place: PORT_LARK, dates: 'Mar 4–13, 2027', days: 10, text: '', reels: [] };
const SALT: HomeBlogStop = { id: 'salt-flats-2027-03', place: SALT_FLATS, dates: 'Mar 13–16, 2027', days: 4, text: '', reels: [] };
const readyOn = (picked: string | null, stops: HomeBlogStop[] = [PORT, SALT]): HomeBlogState => ({ kind: 'ready', stops, picked, text: '', saving: false, said: { kind: 'none' } });
const READING: HomeBlogState = { kind: 'reading' };
const FAILED: HomeBlogState = { kind: 'failed', words: 'Your stops could not be read — made-up: the line dropped.' };
const NO_STOP: HomeBlogState = readyOn(null, []);
/** A picked id the list does not hold: no stop is picked. */
const GONE: HomeBlogState = readyOn('made-up-gone-2027-01');
const noop = (): void => undefined;

/** The card's own element tree for a state — the view called as the function it is (it holds no hook), nothing drawn and no effect run. */
const treeOf = (state: HomeBlogState): React.ReactElement => HomeBlogView({ state, onPick: noop, onText: noop, onSave: noop });
/** An element's own children, in order: lists flattened, and what draws nothing — false, null, undefined — left out. */
const kidsOf = (element: React.ReactElement): React.ReactElement[] => {
  const flat = (node: React.ReactNode): React.ReactNode[] => (Array.isArray(node) ? node.flatMap(flat) : [node]);
  return flat((element.props as { children?: React.ReactNode }).children).filter((node): node is React.ReactElement => React.isValidElement(node));
};
/** Every element of a tree, in document order. A component is kept as the element it is: never called. */
const elementsOf = (element: React.ReactElement): React.ReactElement[] => [element, ...kidsOf(element).flatMap(elementsOf)];
const panelsOf = (state: HomeBlogState): React.ReactElement[] => elementsOf(treeOf(state)).filter((element) => element.type === StopSummaryPanel);
/** What an element is, by name: a tag, the panel, the fragment — or its own name. */
const nameOf = (element: React.ReactElement): string => (typeof element.type === 'string' ? element.type : element.type === StopSummaryPanel ? 'StopSummaryPanel' : element.type === React.Fragment ? 'Fragment' : String(element.type));
const cardOf = (state: HomeBlogState): string => renderToStaticMarkup(React.createElement(HomeBlogView, { state, onPick: noop, onText: noop, onSave: noop }));

/** Runs `run` with fetch standing in, every call kept; fetch is put back after. */
function watched<T>(run: () => T): { result: T; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const real = globalThis.fetch;
  globalThis.fetch = ((...args: unknown[]) => {
    calls.push(args);
    throw new Error('blogHome01: a request was made');
  }) as typeof fetch;
  try {
    return { result: run(), calls };
  } finally {
    globalThis.fetch = real;
  }
}

// ── H1 · HOME'S MOUNT ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const MOUNT = '<StopSummaryPanel key={picked.id} stopId={picked.id} />';

test('H1 HOME’S MOUNT (by source, and the card’s own element tree RUN): the card mounts the owner’s panel once — right after the select, before the reel series’ label — handed the picked stop’s id and keyed by it, so a change of stop mounts it anew; where no stop is picked it mounts none; it takes the panel’s component alone; across src it is the panel’s only mount', () => {
  const home = code(HOME);
  // BY SOURCE: the one mount, where it stands.
  assert.equal(count(home, MOUNT), 1, 'the mount, as ruled, once');
  assert.equal(count(home, '<StopSummaryPanel'), 1, 'and no mount in another form');
  assert.match(home, /\n {12}<\/select>\n {12}\{ +\}\n {12}<StopSummaryPanel key=\{picked\.id\} stopId=\{picked\.id\} \/>\n {12}<label className="ts-post-card__label ts-post-card__label--more" htmlFor="home-blog-series">\{HOME_BLOG_SERIES_LABEL\}<\/label>\n/, 'right after the select’s closing tag — a comment alone between them — and before the series’ label');
  const opens = home.indexOf("{state.kind === 'ready' && picked !== undefined && (\n          <>\n");
  const shuts = home.indexOf('\n          </>\n        )}\n', opens);
  assert.ok(opens > -1 && shuts > opens, 'the ready state that holds a picked stop');
  assert.ok(home.indexOf(MOUNT) > opens && home.indexOf(MOUNT) < shuts, 'inside it, and nowhere else');
  assert.match(comments(HOME).split('\n')[home.slice(0, home.indexOf(MOUNT)).split('\n').length - 2], /^ {13}\/\* BLOGHOME-01 \(Alex, 2026-12-22\): the picked stop's three summaries, written and published here — the owner's panel, keyed by the stop, so a change of stop mounts it anew \*\/ $/, 'its dated note, on the line above it');
  // BY SOURCE: the import — the component's default, and no other name from that file.
  const tree = ts.createSourceFile(HOME, home, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const fromPanel = tree.statements.filter(ts.isImportDeclaration).filter((node) => node.moduleSpecifier.getText(tree).includes('StopSummaryPanel'));
  assert.deepEqual(fromPanel.map((node) => node.getText(tree)), ["import StopSummaryPanel from '@/components/trip/StopSummaryPanel';"], 'its default, from where the file stands — no named import, no type');
  assert.equal(count(home, 'StopSummaryPanel'), 3, 'named three times, and no more: the import’s name, its file, and the mount’s tag');
  // RUN: the card's own element tree, state by state.
  const [panel, ...more] = panelsOf(readyOn(PORT.id));
  assert.deepEqual(more, [], 'one panel, not two');
  assert.equal(panel.key, PORT.id, 'keyed by the picked stop’s id');
  assert.deepEqual(panel.props, { stopId: PORT.id }, 'handed the picked stop’s id, and nothing else');
  const other = panelsOf(readyOn(SALT.id));
  assert.deepEqual(other.map((element) => [element.key, element.props]), [[SALT.id, { stopId: SALT.id }]], 'another stop picked: its own id, and its own key');
  assert.notEqual(other[0].key, panel.key, 'a change of stop is a change of key — the panel is mounted anew, and one stop’s boxes, words or request never show under another');
  for (const [name, state] of [['reading', READING], ['a failed read', FAILED], ['no stop on the sheet', NO_STOP], ['a picked id the list does not hold', GONE]] as const) {
    assert.deepEqual(panelsOf(state), [], `${name}: no panel is mounted`);
  }
  // RUN: where it stands among the card's pieces — under the select, before the series' label and its box.
  const ready = elementsOf(treeOf(readyOn(PORT.id)));
  const fragment = ready.filter((element) => element.type === React.Fragment);
  assert.equal(fragment.length, 1, 'the ready state’s one fragment');
  const pieces = kidsOf(fragment[0]);
  assert.deepEqual(pieces.slice(0, 5).map(nameOf), ['label', 'select', 'StopSummaryPanel', 'label', 'textarea'], 'the Segment label, the select, the panel, the series’ label, its box');
  assert.deepEqual([pieces[0], pieces[3]].map((label) => (label.props as { htmlFor?: string }).htmlFor), ['home-blog-segment', 'home-blog-series']);
  assert.deepEqual([pieces[2].type === StopSummaryPanel, pieces[2].key, pieces[2].props], [true, PORT.id, { stopId: PORT.id }], 'that piece is the one panel: the component itself, keyed by the stop and handed its id');
  assert.deepEqual(pieces.slice(5).map(nameOf).filter((name) => name === 'StopSummaryPanel'), [], 'and none after the series’ box');
  // ACROSS SRC, tests aside: the component is mounted here alone, and its default is imported here alone.
  const files = srcFiles();
  assert.ok(files.length > 500 && files.includes(HOME) && files.includes(VIEW), `src was walked (${files.length} files)`);
  assert.deepEqual(files.filter((file) => code(file).includes('<StopSummaryPanel')), [HOME], 'the panel’s only mount');
  assert.deepEqual(files.filter((file) => /import\s+StopSummaryPanel\b/.test(code(file))), [HOME], 'and the only file that takes the component');
});

// ── H2 · THE CARD, DRAWN ────────────────────────────────────────────────────────────────────────────────────────────────────────

test('H2 THE CARD, DRAWN (RENDERED HomeBlogView in each state — reading, a failed read, no stop, ready): no state’s markup holds the panel, and no request is made — the panel draws in the browser alone, once its read answers; in the ready state the select stands before the series’ label, with nothing drawn between them', () => {
  const { result: cards, calls } = watched(() => [READING, FAILED, NO_STOP, GONE, readyOn(PORT.id), readyOn(SALT.id)].map((state) => [state.kind, cardOf(state)] as const));
  assert.deepEqual(calls, [], 'drawing the card asks nothing: an effect never runs here');
  assert.deepEqual(cards.map(([kind]) => kind), ['reading', 'failed', 'ready', 'ready', 'ready', 'ready']);
  for (const [kind, html] of cards) {
    assert.ok(html.startsWith(`<div class="ts-live" data-home-blog="${kind}"><div class="ts-post-card ts-post-card--stack" data-home-blog-card="true">`), `${kind}: the card, in its .ts-live root`);
    for (const none of ['data-live-summary-panel', 'data-live-summary-row', 'class="ts-live-summary"', '<section']) assert.equal(count(html, none), 0, `${kind}: no ${none} in the card’s markup`);
  }
  const ready = cardOf(readyOn(PORT.id));
  const select = ready.indexOf('<select id="home-blog-segment"');
  const label = ready.indexOf('<label class="ts-post-card__label ts-post-card__label--more" for="home-blog-series">');
  assert.ok(select > -1 && label > select, 'the select, then the series’ label');
  assert.equal(count(ready, '</select><label class="ts-post-card__label ts-post-card__label--more" for="home-blog-series">'), 1, 'nothing drawn between them until the panel’s read answers');
  assert.equal(watched(() => renderToStaticMarkup(React.createElement(StopSummaryPanel, { stopId: PORT.id }))).result, '', 'the panel alone: nothing, before its read answers');
});

// ── H3 · THE STOP'S PAGE ────────────────────────────────────────────────────────────────────────────────────────────────────────

const WHY = 'Went for the tide tables and the long pier; kept the afternoons free.';
const FOCUS: PublishedWords = { title: 'Chart the tide tables', text: 'Three mornings at the pier desk, and the tables were charted.' };
const LIFE: PublishedWords = { title: 'Salt air, early nights', text: 'A walk along the pier at dusk, and lights out by ten.' };
const PUBLISHED: PublishedSummary = { why: WHY, focus: FOCUS, life: LIFE };
const pageOf = (answer: LiveStopsAnswer, summary: PublishedSummary): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary, own: null, reels: [] }));

test('H3 THE STOP’S PAGE (by source, and a made-up stop’s page RENDERED): the view names no owner’s panel — no import, no mount — keeps its 308 lines, and :166, where the mount stood, is a dated comment; drawn with its published summaries, the page holds none of the panel and each published summary once, and drawing it asks nothing', async () => {
  const view = code(VIEW);
  const lines = view.split('\n');
  assert.equal(count(view, 'StopSummaryPanel'), 0, 'no import, no mount: the name stands in comments alone');
  assert.equal(count(view, 'stop-summary'), 0, 'and the view names no route');
  assert.equal(lines.length - 1, 308, '308 lines, as before the panel left');
  assert.match(lines[165], /^ {8}\{ +\}$/, ':166 is a comment: its braces, and nothing else, are code');
  assert.match(comments(VIEW).split('\n')[165], /^ {9}\/\* BLOGHOME-01 \(Alex, 2026-12-22\): the owner's panel — `<StopSummaryPanel stopId=\{stop\.id\} \/>`, SUMMARY-02's — stood here, under the head and its photo, until then; it is mounted on Home's "Your blog" card, for the stop picked there \(src\/components\/home\/HomeBlog\.tsx\), and this page mounts no owner's control \*\/ $/, 'the comment, dated: the panel stood here, and is mounted on Home');
  assert.ok(lines[48].startsWith("import LiveShareCard from './LiveShareCard'; import LiveReels from './LiveReels';"), ':49 lost the panel’s import and kept the rest of its line');
  assert.match(comments(VIEW), / {3}· no owner's control — BLOGHOME-01 \(Alex, 2026-12-22\): the owner's panel \(SUMMARY-02, 2026-12-06: StopSummaryPanel\.tsx\) stood here, under the head and its photo, until then/, 'the header says it, dated');
  // RENDERED: Port Lark's page with all three published.
  const answer = await liveOf(TRIP);
  const { result: page, calls } = watched(() => pageOf(answer, PUBLISHED));
  assert.deepEqual(calls, [], 'drawing the page asks nothing');
  for (const none of ['data-live-summary-panel', 'data-live-summary-row', 'ts-live-summary']) assert.equal(count(page, none), 0, `${none}: not on the stop’s page`);
  assert.equal(count(page, `<p class="ts-post__dek">${esc(WHY)}</p>`), 1, 'the line under the title: the published why, once');
  for (const [key, words] of [['focus', FOCUS], ['life', LIFE]] as const) {
    assert.equal(count(page, `data-live-summary="${key}"`), 1, `${key}: its card, once`);
    assert.equal(count(page, `<p class="ts-post-card__title">${esc(words.title)}</p><p class="ts-post-card__text">${esc(words.text)}</p>`), 1, `${key}: its published title and text, once`);
  }
  for (const words of [WHY, FOCUS.title, FOCUS.text, LIFE.title, LIFE.text]) assert.equal(count(page, esc(words)), 1, `“${words}”: drawn once on the page`);
  assert.ok(page.includes('</div><div class="ts-post-tiles">'), 'the hero, then the figures, with nothing between them');
  const bare = pageOf(answer, { why: null, focus: null, life: null });
  assert.deepEqual([count(bare, 'ts-post__dek'), count(bare, 'data-live-summary=')], [0, 0], 'nothing published: no line under the title, no card — and still no panel');
  assert.equal(count(bare, 'data-live-summary-panel'), 0);
});

// ── H4 · THE READ IS SAID ───────────────────────────────────────────────────────────────────────────────────────────────────────

const STOP_ID = PORT.id;
const AT_ISO = '2027-03-06T09:30:00.000Z';
const ROWS: PanelRows = {
  why: { entries: 0, draft: null, published: null },
  focus: { entries: 3, draft: { title: FOCUS.title, text: FOCUS.text, at: AT_ISO }, published: null },
  life: { entries: 2, draft: null, published: { title: LIFE.title, text: LIFE.text, at: AT_ISO } },
};
/** The three rows as the route's GET answers them. */
const GET_BODY = {
  stop: STOP_ID,
  why: { draft: null, published: null, entries: 0 },
  focus: { draft: { title: FOCUS.title, text: FOCUS.text, entries: 3, at: AT_ISO }, published: null, entries: 3 },
  life: { draft: null, published: { title: LIFE.title, text: LIFE.text, at: AT_ISO }, entries: 2 },
};
const answered = (status: number, body: Readonly<Record<string, unknown>> | null): Reply => ({ kind: 'answered', status, body });
/** A refusal that holds both fields: the words come from the status's one field, never the other. */
const BOTH = { error: 'made-up: the error field', message: 'made-up: the message field' };
/** panelOf, held to its type: were its answer widened to hold 'nothing', this line would not type-check (npx tsc --noEmit). */
const saidOf = (reply: Reply): Exclude<PanelDraw, { draw: 'nothing' }> => panelOf(reply);
const wordsFor = (reply: Reply): string | null => {
  const draw = saidOf(reply);
  return draw.draw === 'words' ? draw.words : null;
};

test('H4 THE READ IS SAID (RUN on panelOf): a 200 with its three rows draws them; every other reply draws the box with its words, never nothing — no connection and signed out by name, a 404 and a 429 their error, a 400 and a 5xx their message, any other “the route answered N with no words”, and a 200 that is no JSON or whose rows cannot be read the same for 200', () => {
  assert.deepEqual(saidOf(answered(200, GET_BODY)), { draw: 'rows', rows: ROWS }, 'a 200 with its three rows: the rows');
  // WORDS, by name.
  assert.equal(wordsFor({ kind: 'unreached' }), LIVE_SUMMARY_UNREACHED, 'a request that never arrived');
  assert.equal(wordsFor({ kind: 'redirected' }), LIVE_SUMMARY_SIGNED_OUT, 'a redirect');
  assert.equal(wordsFor(answered(401, { error: 'Unauthorized' })), LIVE_SUMMARY_SIGNED_OUT, 'a 401');
  assert.equal(wordsFor(answered(401, BOTH)), LIVE_SUMMARY_SIGNED_OUT, 'a 401 with words of its own: signed out all the same, never its error');
  assert.equal(wordsFor(answered(404, { error: 'made-up: no such stop on the sheet' })), 'made-up: no such stop on the sheet', 'a 404: its error');
  assert.equal(wordsFor(answered(429, { error: 'made-up: too many this hour' })), 'made-up: too many this hour', 'a 429: its error');
  for (const status of [404, 429]) assert.equal(wordsFor(answered(status, BOTH)), BOTH.error, `${status}: the error field, never the message`);
  assert.equal(wordsFor(answered(400, { message: 'made-up: stop is not a text' })), 'made-up: stop is not a text', 'a 400: its message');
  assert.equal(wordsFor(answered(403, BOTH)), liveSummaryNoWords(403), 'a 403: a status with no field of its own');
  assert.equal(wordsFor(answered(200, null)), liveSummaryNoWords(200), 'a 200 that is no JSON');
  assert.equal(wordsFor(answered(200, { stop: STOP_ID })), liveSummaryNoWords(200), 'a 200 that holds no rows');
  assert.equal(wordsFor(answered(200, { ...GET_BODY, life: { ...GET_BODY.life, published: { title: LIFE.title, text: LIFE.text, at: 'the sixth of March' } } })), liveSummaryNoWords(200), 'a 200 whose row holds an instant that cannot be read');
  for (const status of [500, 502, 503]) assert.equal(wordsFor(answered(status, BOTH)), BOTH.message, `${status}: the message field, never the error`);
  assert.equal(wordsFor(answered(500, { error: 'Internal', message: 'made-up: the database is down' })), 'made-up: the database is down', 'a 5xx: its message');
  assert.equal(wordsFor(answered(503, null)), liveSummaryNoWords(503), 'a 5xx that is no JSON');
  assert.deepEqual([LIVE_SUMMARY_UNREACHED, LIVE_SUMMARY_SIGNED_OUT, liveSummaryNoWords(403)], ['no connection: the request did not reach the server', 'signed out — sign in again', 'the route answered 403 with no words'], 'the words, as the leaf holds them');
  // NEVER NOTHING: every status, with no body, with an empty one, with both fields.
  const every: Reply[] = [{ kind: 'unreached' }, { kind: 'redirected' }];
  for (const status of [0, 100, 200, 201, 204, 301, 302, 304, 400, 401, 402, 403, 404, 405, 409, 413, 418, 422, 429, 500, 501, 502, 503, 504, 599]) for (const body of [null, {}, BOTH]) every.push(answered(status, body));
  for (const reply of every) {
    const draw: PanelDraw = panelOf(reply);
    assert.notEqual(draw.draw, 'nothing', `${JSON.stringify(reply)}: said`);
    assert.ok(draw.draw === 'words' && draw.words.trim() !== '', `${JSON.stringify(reply)}: words, and not empty ones`);
  }
  assert.equal(every.length, 77);
});

test('H4 THE READ IS SAID (by source): panelOf’s return type holds no ‘nothing’, and its body, whole, is the rule — the reply read as a write’s is, then the rows or their words; the one ‘nothing’ a draw is made with is the mount’s first state, before its read answers', () => {
  const panel = code(PANEL);
  const opens = "export function panelOf(reply: Reply): Exclude<PanelDraw, { draw: 'nothing' }> {\n";
  assert.equal(count(panel, opens), 1, 'its return type says it');
  assert.equal(count(panel, 'export function panelOf('), 1);
  const from = panel.indexOf(opens) + opens.length;
  const body = panel.slice(from, panel.indexOf('\n}\n', from));
  assert.equal(body, [
    '  const answer = writeAnswerOf(reply);',
    "  if (!answer.ok) return { draw: 'words', words: answer.words };",
    '  const rows = rowsOf(answer.body);',
    "  return rows === undefined ? { draw: 'words', words: liveSummaryNoWords(200) } : { draw: 'rows', rows };",
  ].join('\n'), 'the rule, whole');
  assert.equal(count(body, 'nothing'), 0, 'its body holds no ‘nothing’');
  assert.equal(count(panel, "return { draw: 'nothing' }"), 0, 'no function of the file answers nothing');
  assert.equal(count(panel, "({ draw: 'nothing' })"), 1, 'the one draw of nothing: the mount’s first state');
  assert.match(comments(PANEL), /BLOGHOME-01 \(Alex, 2026-12-22\): THE READ IS SAID — never 'nothing'\. The reply is read as a write's is \(writeAnswerOf\)\./, 'the rule’s doc, dated');
  assert.match(comments(PANEL), /BLOGHOME-01 \(Alex, 2026-12-22\): IT STANDS ON HOME'S "Your blog" CARD,\n \* for the stop picked there, keyed by it \(src\/components\/home\/HomeBlog\.tsx\)/, 'the header says where it stands, dated');
});

// ── H5 · THE BOX ON HOME'S CARD ─────────────────────────────────────────────────────────────────────────────────────────────────

const BOXES_NONE = { why: null, focus: null, life: null } as const;
const SAID_NONE = { why: null, focus: null, life: null } as const;
/** The box, drawn by its pure view inside the card's own root — the element the card itself opens with, the box its one child. */
const boxOnCard = (props: Partial<React.ComponentProps<typeof SummaryPanelView>>): string => renderToStaticMarkup(React.cloneElement(
  treeOf(readyOn(PORT.id)),
  undefined,
  React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows: ROWS }, boxes: BOXES_NONE, busy: null, said: SAID_NONE, onWrite: noop, onPublish: noop, onEdit: noop, ...props }),
));
const classesOf = (html: string): string[] => [...new Set([...html.matchAll(/ class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')))].sort();

test('H5 THE BOX ON HOME’S CARD (the box RENDERED inside the card’s own root, and the sheet by source): inside the card’s .ts-live root the box wears only classes src/app/globals.css rules under .ts-live — the thirteen rules it already held, each beginning at that root — and the sheet holds no rule naming home-blog: none is added for Home', () => {
  const root = treeOf(readyOn(PORT.id));
  assert.deepEqual([root.type, (root.props as { className?: string }).className], ['div', 'ts-live'], 'the card’s root is a .ts-live');
  assert.ok(elementsOf(root).some((element) => element.type === StopSummaryPanel), 'and the panel is mounted inside it');
  // The box in each of its forms: its rows at rest, its rows with boxes and a request out and a refusal said, and its words alone.
  const forms = [
    boxOnCard({}),
    boxOnCard({ boxes: { why: { title: null, text: WHY }, focus: { title: FOCUS.title, text: FOCUS.text }, life: { title: LIFE.title, text: LIFE.text } }, busy: 'focus', said: { ...SAID_NONE, life: 'made-up: nothing is typed for life on this stop yet' } }),
    boxOnCard({ draw: { draw: 'words', words: LIVE_SUMMARY_SIGNED_OUT } }),
  ];
  for (const html of forms) assert.ok(html.startsWith('<div class="ts-live" data-home-blog="ready"><section class="ts-live-summary" data-live-summary-panel="true"') && html.endsWith('</section></div>'), 'the box, inside the card’s root');
  assert.ok(forms[2].includes(`<p class="ts-live-summary__said" role="alert">${esc(LIVE_SUMMARY_SIGNED_OUT)}</p></section>`), 'a read that holds no rows: its words, in its rows’ place');
  const worn = classesOf(forms.join('')).filter((cls) => cls !== 'ts-live');
  assert.deepEqual(worn, ['ts-live-summary', 'ts-live-summary__box', 'ts-live-summary__box--text', 'ts-live-summary__button', 'ts-live-summary__button--primary', 'ts-live-summary__buttons', 'ts-live-summary__label', 'ts-live-summary__note', 'ts-live-summary__row', 'ts-live-summary__said', 'ts-live-summary__state', 'ts-live-summary__sums'], 'the twelve classes the box wears, and no other');
  // The sheet: the thirteen rules, each beginning at the root class — every class the box wears is ruled there, once.
  const css = code(GLOBALS);
  const rules = css.split('\n').filter((line) => line.startsWith('.ts-live .ts-live-summary'));
  assert.equal(rules.length, 13, 'the thirteen rules stand');
  assert.equal(count(css, '.ts-live-summary'), 13, 'and no other rule names the box');
  const ruled = rules.map((rule) => rule.slice('.ts-live .'.length, rule.indexOf(' {')));
  for (const cls of worn) assert.equal(ruled.filter((selector) => selector === cls).length, 1, `${cls}: ruled under .ts-live, once`);
  assert.deepEqual(ruled.filter((selector) => !worn.includes(selector)), ['ts-live-summary__button:disabled'], 'the thirteenth is a button’s, while it is off');
  assert.equal(count(css, 'home-blog'), 0, 'no rule names home-blog: none is added for the box on Home');
  assert.equal(count(comments(GLOBALS), 'BLOGHOME-01'), 0, 'and the sheet is as it was: this step says nothing in it');
});
