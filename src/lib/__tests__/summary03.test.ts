/**
 * SUMMARY-03 (Alex, 2026-12-07) — the owner's panel opens on the newest words.
 *
 * THE ROW (src/components/trip/StopSummaryPanel.tsx PanelRow): a row's published words are read with their title, their text and
 * their instant, as the route answers them (GET and PATCH); a draft's or a published instant that Date.parse cannot read refuses the
 * answer, and the panel says the route answered 200 with no words.
 * THE NEWEST WORDS (newestBox, boxesOf): the published words when they are as new as the draft or newer, else the draft's; the one a
 * row holds when it holds one; null when it holds neither. The mount opens the boxes on them; a Rewrite's new draft fills its row's
 * boxes; a Publish leaves them as published.
 *
 * Pure functions called directly, the panel's view drawn with renderToStaticMarkup, sources read with comments stripped (TEST-TRUTH-01).
 * No request, no clock. Made-up words and instants only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments } from '../sourceText';
import { liveSummaryNoWords } from '../liveStopWords';
import { SummaryPanelView, boxesOf, newestBox, panelOf, rowsOf, type PanelRow, type PanelRows, type Reply } from '@/components/trip/StopSummaryPanel';

Object.assign(globalThis, { React });

const PANEL = 'src/components/trip/StopSummaryPanel.tsx';
const ROUTE = 'src/app/api/operations/stop-summary/route.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const thrown = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  return assert.fail('it was not refused');
};

// ── THE MADE-UP WORDS AND INSTANTS ────────────────────────────────────────────────────────────────────────────────────────────────

const EARLY = '2027-04-02T08:15:00.000Z';
const LATE = '2027-04-03T19:40:00.000Z';
const DRAFT = { title: 'Mornings at the quay', text: 'The first draft of the week, as written.' };
const EDITED = { title: 'Mornings on the quay', text: 'The week as the owner put it, after his edits.' };
const row = (draft: { title: string | null; text: string; at: string } | null, published: { title: string | null; text: string; at: string } | null): PanelRow => ({ entries: 3, draft, published });
const answered = (status: number, body: Readonly<Record<string, unknown>> | null): Reply => ({ kind: 'answered', status, body });
/** GET's answer for three rows, as the route builds it: each kind's draft (with its entries), its published words, its entries. */
const getBody = (life: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> => ({
  stop: 'gull-quay-2027-04',
  why: { draft: null, published: null, entries: 0 },
  focus: { draft: { ...DRAFT, entries: 3, at: EARLY }, published: null, entries: 3 },
  life,
});

// ── N · THE NEWEST WORDS ──────────────────────────────────────────────────────────────────────────────────────────────────────────

test('N1 newestBox: published after the draft — the published words; the draft after — the draft’s; the same instant — the published words; one alone — its words; neither — null; a why — its title null', () => {
  assert.deepEqual(newestBox(row({ ...DRAFT, at: EARLY }, { ...EDITED, at: LATE })), EDITED, 'published after the draft');
  assert.deepEqual(newestBox(row({ ...DRAFT, at: LATE }, { ...EDITED, at: EARLY })), DRAFT, 'a Rewrite after the publish');
  assert.deepEqual(newestBox(row({ ...DRAFT, at: EARLY }, { ...EDITED, at: EARLY })), EDITED, 'the same instant: the published words');
  assert.deepEqual(newestBox(row({ ...DRAFT, at: EARLY }, null)), DRAFT, 'only a draft');
  assert.deepEqual(newestBox(row(null, { ...EDITED, at: EARLY })), EDITED, 'only published');
  assert.equal(newestBox(row(null, null)), null, 'neither');
  const why = { title: null, text: 'Came for the quay, stayed for the light.' };
  assert.deepEqual(newestBox(row({ title: null, text: 'A first why.', at: EARLY }, { ...why, at: LATE })), why, 'a why: its title null');
  assert.deepEqual(newestBox(row(null, { ...why, at: LATE })), why);
});

test('N2 one rule, by the two instants: a time newestBox cannot read is refused by name, never weighed — neither words stand in', () => {
  for (const [draftAt, publishedAt, bad] of [[EARLY, 'the third of April', 'the third of April'], ['not a time', LATE, 'not a time']] as const) {
    const error = thrown(() => newestBox(row({ ...DRAFT, at: draftAt }, { ...EDITED, at: publishedAt })));
    assert.ok(error instanceof Error && error.message === `newestBox: the instant ${JSON.stringify(bad)} cannot be read`, String(error));
  }
});

test('N3 boxesOf over three rows gives each kind’s newest words', () => {
  const rows: PanelRows = {
    why: row(null, { title: null, text: 'Came for the quay.', at: EARLY }),
    focus: row({ ...DRAFT, at: LATE }, { ...EDITED, at: EARLY }),
    life: row({ title: 'Slow tea', text: 'A draft of the afternoons.', at: EARLY }, { title: 'Slow tea, long walks', text: 'The afternoons, as published.', at: LATE }),
  };
  assert.deepEqual(boxesOf(rows), {
    why: { title: null, text: 'Came for the quay.' },
    focus: DRAFT,
    life: { title: 'Slow tea, long walks', text: 'The afternoons, as published.' },
  });
  assert.deepEqual(boxesOf({ why: row(null, null), focus: row(null, null), life: row(null, null) }), { why: null, focus: null, life: null }, 'nothing written: no boxes');
});

// ── R · WHAT A ROW CARRIES ────────────────────────────────────────────────────────────────────────────────────────────────────────

test('R1 a row’s published words are read with their title, their text and their instant, as GET and PATCH answer them', () => {
  const rows = rowsOf(getBody({ draft: { ...DRAFT, entries: 2, at: EARLY }, published: { ...EDITED, at: LATE }, entries: 2 }));
  assert.ok(rows !== undefined, 'read');
  assert.deepEqual(rows.life.published, { ...EDITED, at: LATE });
  assert.deepEqual(rows.life.draft, { ...DRAFT, at: EARLY });
  assert.deepEqual(boxesOf(rows).life, EDITED, 'the published words, newer than the draft');
  const route = code(ROUTE);
  assert.ok(route.includes('published: row === undefined || row.text === null ? null : { title: row.title, text: row.text, at: row.published_at },'), 'GET answers them');
  assert.ok(route.includes("return NextResponse.json({ published: { title: after.title, text: after.text, at: after.published_at } });"), 'PATCH answers them');
});

test('R2 a published answer without its title or its text, or an instant — a draft’s or a published one — that does not parse, gives no rows, and the panel says the route answered 200 with no words', () => {
  const bad: [string, Readonly<Record<string, unknown>>][] = [
    ['a published answer with no title', { draft: null, published: { text: EDITED.text, at: LATE }, entries: 2 }],
    ['a published answer with no text', { draft: null, published: { title: EDITED.title, at: LATE }, entries: 2 }],
    ['a published answer with a title that is no string', { draft: null, published: { title: 7, text: EDITED.text, at: LATE }, entries: 2 }],
    ['a published instant that does not parse', { draft: null, published: { ...EDITED, at: 'the third of April' }, entries: 2 }],
    ['a draft instant that does not parse', { draft: { ...DRAFT, entries: 2, at: 'not a time' }, published: null, entries: 2 }],
    ['a published instant that is no string', { draft: null, published: { ...EDITED, at: 1712000000000 }, entries: 2 }],
  ];
  for (const [what, life] of bad) {
    assert.equal(rowsOf(getBody(life)), undefined, `${what}: no rows`);
    assert.deepEqual(panelOf(answered(200, getBody(life))), { draw: 'words', words: liveSummaryNoWords(200) }, `${what}: the route answered 200 with no words`);
  }
  assert.ok(rowsOf(getBody({ draft: null, published: { title: null, text: 'A why, as published.', at: LATE }, entries: 0 })) !== undefined, 'a why’s published title null is read');
});

// ── M · THE MOUNT, A REWRITE, A PUBLISH ───────────────────────────────────────────────────────────────────────────────────────────

test('M1 the mount opens the boxes on boxesOf; a Rewrite’s new draft fills its row’s boxes; a Publish leaves them as published', () => {
  const panel = code(PANEL);
  assert.equal(count(panel, "if (next.draw === 'rows') setBoxes(boxesOf(next.rows));"), 1, 'the mount: each row’s newest words');
  assert.doesNotMatch(panel, /boxOf\(next\.rows/, 'no row’s draft alone');
  assert.equal(count(panel, 'setBoxes((now) => ({ ...now, [kind]: boxOf(draft) }));'), 1, 'a Rewrite: its new draft, the newest words');
  const publish = panel.slice(panel.indexOf('const publish = (kind: SummaryKind): void => {'), panel.indexOf('\n  };\n', panel.indexOf('const publish = (kind: SummaryKind): void => {')));
  assert.ok(publish.includes('else setRow(kind, { published });'), 'a Publish sets the row’s published words');
  assert.doesNotMatch(publish, /setBoxes/, 'and leaves the boxes: they hold what was just published');
  assert.match(comments(PANEL), /SUMMARY-03 \(Alex, 2026-12-07\): THE BOXES OPEN ON THE NEWEST WORDS/, 'the header says it, dated');
});

test('M2 the panel drawn with a row published after its draft: its title box and its text box hold the published words', () => {
  const rows: PanelRows = { why: row(null, null), focus: row({ ...DRAFT, at: EARLY }, { ...EDITED, at: LATE }), life: row(null, null) };
  const html = renderToStaticMarkup(React.createElement(SummaryPanelView, { draw: { draw: 'rows', rows }, boxes: boxesOf(rows), busy: null, said: { why: null, focus: null, life: null }, onWrite: () => undefined, onPublish: () => undefined, onEdit: () => undefined }));
  const focus = /<div class="ts-live-summary__row" data-live-summary-row="focus">[\s\S]*?<\/div><\/div>/.exec(html)?.[0] ?? assert.fail('the focus row');
  assert.ok(focus.includes(`<input class="ts-live-summary__box" aria-label="Title" value="${EDITED.title}"/>`), 'the title box: the published title');
  assert.ok(focus.includes(`<textarea class="ts-live-summary__box ts-live-summary__box--text" aria-label="Text" rows="5">${EDITED.text}</textarea>`), 'the text box: the published text');
  assert.equal(focus.includes(DRAFT.text), false, 'not the draft');
});
