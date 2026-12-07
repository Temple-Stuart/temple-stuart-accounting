/**
 * DAYNOTES-01 (Alex, 2026-12-05) — a live stop's day card shows how it went and what got done.
 *
 * The owner's word changes the live stop's privacy list by exactly two facts: a row hands its record's notes and its what, last, in the
 * sheet's order — twenty-one facts (src/lib/liveStops.ts LIVE_STOP_FACTS). Every other fact, the three things said, and every other name
 * held back (id, key, address, match, account, segments, book, location — for privacy) stay as they were; the build law says so, exactly.
 * The two are DRAWN on a day row's card alone (src/components/trip/LiveStopView.tsx) — SUMMARY-02 (2026-12-06): FOCUS-01's two cards, which gathered them from day rows, are gone; a stop's cards are its published summaries (summary02.test.ts) — each under its label (src/lib/liveStopWords.ts), as a
 * text child — never as HTML — and only when the row holds it. A cost row (the flight, the stay, a booking) hands them and nothing draws
 * them. The kept answer's key changes with its shape (src/lib/liveStopsLoad.ts). Two rules in the live stop's own block (globals.css).
 *
 * Driven through the shared fixture (liveStopFixture.ts) — the sheet the Time sheet's own answer function builds over a stand-in client —
 * and the view rendered with renderToStaticMarkup; sources read with comments stripped (TEST-TRUTH-01). No database, no request, no clock.
 * Made-up everything: places, vendors, lines ("fixed the ferry timetable"), 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { LIVE_STOP_FACTS, LIVE_STOP_SAID, liveStopsOf, type LiveStop, type LiveStopRow, type LiveStopsAnswer } from '../liveStops';
import { LIVE_NOTES_LABEL, LIVE_WHAT_LABEL, liveMetadataWords, liveStopsAround } from '../liveStopWords';
import { liveStopCardsOf } from '../liveStopCards';
import { SKIPPED_WORD } from '../operations/stopRecord';
import LiveStopView from '@/components/trip/LiveStopView';
import { FLIGHT, STAY, TYPED, readAtOf, sheetOf, type Plan } from './liveStopFixture';

Object.assign(globalThis, { React });

const READER = 'src/lib/liveStops.ts';
const WORDS = 'src/lib/liveStopWords.ts';
const VIEW = 'src/components/trip/LiveStopView.tsx';
const GLOBALS = 'src/app/globals.css';
const LOAD = 'src/lib/liveStopsLoad.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const TYPED_PAGE = 'src/components/trip/TripPostView.tsx';
const CARDS = 'src/lib/liveStopCards.ts';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

// ── THE TRIP: Port Lark, read at 08:00 UTC on 2027-03-06 — two days of rows, and the flight and the stay recorded ─────────────────────

const TODAY = '2027-03-06';
const DAY1 = '2027-03-04';
const DAY2 = '2027-03-05';
const WHAT_LINE = 'fixed the ferry timetable';
const KETTLE_NOTES = 'quiet  corner table, good eggs'; // two spaces: the reader keeps what the sheet holds — nothing trimmed
const LONG_WHAT = `${WHAT_LINE}, `.repeat(70).trim(); // nearly 2,000 characters — nothing cut
const COST_SAID = ['zzflight-notes the wing seat rattled', 'zzflight-what drafted the week', 'zzstay-notes thin walls', 'zzstay-what fixed the router'];
const PLANS: readonly Plan[] = [
  { ...FLIGHT, record: { outcome: 'done', cents: 43150, notes: COST_SAID[0], what: COST_SAID[1] } },
  { ...STAY, record: { outcome: 'done', cents: 36000, notes: COST_SAID[2], what: COST_SAID[3] } },
  // Both lines.
  { id: 'kettle', kind: 'Breakfast', account: '9500', day: DAY1, start: '08:00', minutes: 60, dollars: 12, vendor: { name: 'Tin Kettle Cafe', why: 'closest to the ferry' }, record: { outcome: 'done', cents: 1150, notes: KETTLE_NOTES, what: WHAT_LINE } },
  // Only the notes.
  { id: 'gull', kind: 'Lunch', account: '9500', day: DAY1, start: '12:00', minutes: 60, dollars: 9, vendor: { name: 'Blue Gull Noodles' }, record: { outcome: 'done', cents: 900, notes: 'slow but kind service' } },
  // Only the what — a long one.
  { id: 'pier', kind: 'Walk', account: '9960', day: DAY1, start: '16:00', minutes: 60, dollars: 4, vendor: { name: 'Pier Lookout' }, record: { outcome: 'done', what: LONG_WHAT } },
  // A record with neither.
  { id: 'lantern', kind: 'Dinner', account: '9500', day: DAY1, start: '19:00', minutes: 90, dollars: 15, vendor: { name: 'Lantern Deck' }, record: { outcome: 'done', cents: 1500 } },
  // No record.
  { id: 'reef', kind: 'Swim', account: '9960', day: DAY2, start: '09:00', minutes: 60, dollars: 6, vendor: { name: 'Reef Steps' } },
  // A skipped record: its reason is its note, and its notes are handed too.
  { id: 'market', kind: 'Market', account: '9960', day: DAY2, start: '11:00', minutes: 60, dollars: 8, vendor: { name: 'Salt Market' }, record: { outcome: 'skipped', note: 'closed for the tide', notes: 'try again on Friday' } },
  // Text that looks like markup.
  { id: 'tea', kind: 'Tea', account: '9500', day: DAY2, start: '15:00', minutes: 30, dollars: 3, vendor: { name: 'Harbor Tea' }, record: { outcome: 'done', cents: 300, notes: '<b>bold</b> mint', what: 'sorted R&amp;D' } },
];
const answerOf = async (plans: readonly Plan[]): Promise<LiveStopsAnswer> => liveStopsOf(await sheetOf(plans, TODAY), TYPED, { today: TODAY, readAt: readAtOf(TODAY) });
const ANSWER = answerOf(PLANS);
const onlyStop = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one live stop'); return answer.stops[0]; };
const dayRows = (stop: LiveStop): LiveStopRow[] => stop.days.flatMap((day) => day.rows);
const costRows = (stop: LiveStop): LiveStopRow[] => stop.costs.map((cost) => cost.row);
const dayRowOf = (stop: LiveStop, vendor: string): LiveStopRow => {
  const found = dayRows(stop).filter((row) => row.vendor === vendor);
  assert.equal(found.length, 1, `one day row of ${vendor}`);
  return found[0];
};
const markupOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, places: [] })); // SUMMARY-02 (2026-12-06): the view's required `summary` — none published here (summary02.test.ts draws the published ones) // PLACES-02 (2026-12-07): and its required `places` — none published here (places02.test.ts draws the published ones)
/** A day row's card — the article whose name is the vendor's. */
const cardOf = (markup: string, vendor: string): string => {
  const cards = [...markup.matchAll(/<article class="ts-live-stop" data-live-row="\d+">([\s\S]*?)<\/article>/g)].map((m) => m[1]).filter((card) => card.includes(`<h3 class="ts-live-stop__name">${vendor}</h3>`));
  assert.equal(cards.length, 1, `one card of ${vendor}`);
  return cards[0];
};
/** The card's parts, top down: each paragraph and heading by its class, a said line by its hook. */
const partsOf = (card: string): string[] => [...card.matchAll(/<(p|h3) class="([^"]+)"(?: data-live-said="(\w+)")?>/g)].map((m) => (m[3] === undefined ? m[2] : `${m[2]}:${m[3]}`));
const saidLine = (hook: 'notes' | 'what', label: string, text: string): string => `<p class="ts-live-stop__said" data-live-said="${hook}"><span class="ts-live-stop__said-label">${label}</span>${text}</p>`;

// ── D1 · THE FACTS ───────────────────────────────────────────────────────────

test('D1 the twenty-one facts, in order — the record’s notes and its what last, in the sheet’s order; the three said beside them; every row handed — a day row’s and a cost row’s — carries exactly those keys', async () => {
  assert.deepEqual([...LIVE_STOP_FACTS], ['day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars', 'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what']);
  assert.equal(LIVE_STOP_FACTS.length, 21);
  assert.deepEqual([...LIVE_STOP_SAID], ['booking', 'stay', 'inDay']);
  for (const held of ['id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location']) assert.ok(!(LIVE_STOP_FACTS as readonly string[]).includes(held), `${held} stays held back`);
  const stop = onlyStop(await ANSWER);
  const handed = [...dayRows(stop), ...costRows(stop)];
  assert.ok(handed.length >= 9);
  for (const row of handed) assert.deepEqual(Object.keys(row), [...LIVE_STOP_FACTS, ...LIVE_STOP_SAID]);
});

// ── D2 · WHAT A ROW HANDS ────────────────────────────────────────────────────

test('D2 a recorded day row hands its notes and its what exactly as the sheet holds them — nothing trimmed, nothing cut; a row with no record hands null for both; a skipped record hands its notes too', async () => {
  const sheet = await sheetOf(PLANS, TODAY);
  const stop = onlyStop(liveStopsOf(sheet, TYPED, { today: TODAY, readAt: readAtOf(TODAY) }));
  const kettle = dayRowOf(stop, 'Tin Kettle Cafe');
  const source = sheet.find((row) => row.id !== null && row.vendor === 'Tin Kettle Cafe');
  if (source === undefined) return assert.fail('the sheet’s recorded row');
  assert.deepEqual([kettle.notes, kettle.what], [source.notes, source.what], 'as the sheet holds them');
  assert.deepEqual([kettle.notes, kettle.what], [KETTLE_NOTES, WHAT_LINE]);
  assert.deepEqual([dayRowOf(stop, 'Blue Gull Noodles').notes, dayRowOf(stop, 'Blue Gull Noodles').what], ['slow but kind service', null]);
  const pier = dayRowOf(stop, 'Pier Lookout');
  assert.deepEqual([pier.notes, pier.what, pier.what?.length], [null, LONG_WHAT, LONG_WHAT.length], 'the whole what — nothing cut');
  assert.deepEqual([dayRowOf(stop, 'Lantern Deck').notes, dayRowOf(stop, 'Lantern Deck').what], [null, null], 'a record that holds neither');
  const reef = dayRowOf(stop, 'Reef Steps');
  assert.deepEqual([reef.went === SKIPPED_WORD, reef.notes, reef.what], [false, null, null], 'a row with no record: null for both');
  const market = dayRowOf(stop, 'Salt Market');
  assert.deepEqual([market.went, market.items, market.notes, market.what], [SKIPPED_WORD, 'closed for the tide', 'try again on Friday', null], 'a skipped record’s notes are handed');
  assert.deepEqual([dayRowOf(stop, 'Harbor Tea').notes, dayRowOf(stop, 'Harbor Tea').what], ['<b>bold</b> mint', 'sorted R&amp;D'], 'handed as text, as typed');
  assert.match(code(READER), /dailyCostCents: dailyCostCentsOf\(row\),\n\s*notes: row\.notes,\n\s*what: row\.what,\n\s*booking: row\.covers !== null,/, 'handOver: the sheet row’s own two, after the daily cost');
});

// ── D3 · THE CARD ────────────────────────────────────────────────────────────

test('D3 the card: the notes, then the what — after the WHY and before the foot, each under its label and with its hook; only the notes; only the what; neither — no element and no label; a row not recorded draws neither', async () => {
  const markup = markupOf(await ANSWER);
  const kettle = cardOf(markup, 'Tin Kettle Cafe');
  assert.deepEqual(partsOf(kettle), ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__why', 'ts-live-stop__said:notes', 'ts-live-stop__said:what', 'ts-live-stop__foot']);
  assert.ok(kettle.includes(`<p class="ts-live-stop__why">closest to the ferry</p>${saidLine('notes', 'How it went', KETTLE_NOTES)}${saidLine('what', 'What I got done', WHAT_LINE)}<p class="ts-live-stop__foot">`), 'the two lines, whole, between the WHY and the foot');
  const gull = cardOf(markup, 'Blue Gull Noodles');
  assert.deepEqual(partsOf(gull), ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__said:notes', 'ts-live-stop__foot'], 'only the notes — and no WHY on this row');
  assert.ok(gull.includes(saidLine('notes', 'How it went', 'slow but kind service')));
  const pier = cardOf(markup, 'Pier Lookout');
  assert.deepEqual(partsOf(pier), ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__said:what', 'ts-live-stop__foot'], 'only the what');
  assert.ok(pier.includes(saidLine('what', 'What I got done', LONG_WHAT)), 'the whole what');
  for (const vendor of ['Lantern Deck', 'Reef Steps']) {
    const card = cardOf(markup, vendor);
    assert.ok(!card.includes('ts-live-stop__said') && !card.includes('data-live-said') && !card.includes('How it went') && !card.includes('What I got done'), `${vendor}: neither — no element, no label`);
  }
  assert.deepEqual(partsOf(cardOf(markup, 'Salt Market')), ['ts-live-stop__when', 'ts-live-stop__name', 'ts-live-stop__said:notes', 'ts-live-stop__foot'], 'a skipped record’s notes are drawn');
  assert.equal(count(markup, 'data-live-said="notes"'), 4);
  assert.equal(count(markup, 'data-live-said="what"'), 3);
  assert.deepEqual([LIVE_NOTES_LABEL, LIVE_WHAT_LABEL], ['How it went', 'What I got done']);
});

test('D4 text that looks like markup is drawn as text — escaped, never parsed', async () => {
  const tea = cardOf(markupOf(await ANSWER), 'Harbor Tea');
  assert.ok(tea.includes(saidLine('notes', 'How it went', '&lt;b&gt;bold&lt;/b&gt; mint')));
  assert.ok(tea.includes(saidLine('what', 'What I got done', 'sorted R&amp;amp;D')));
  assert.ok(!tea.includes('<b>'), 'no element made of it');
  const view = code(VIEW);
  assert.doesNotMatch(view, /dangerouslySetInnerHTML|innerHTML/, 'the view sets no HTML');
  assert.ok(view.includes('{row.notes !== null && <p className="ts-live-stop__said" data-live-said="notes"><span className="ts-live-stop__said-label">{LIVE_NOTES_LABEL}</span>{row.notes}</p>}'));
  assert.ok(view.includes('{row.what !== null && <p className="ts-live-stop__said" data-live-said="what"><span className="ts-live-stop__said-label">{LIVE_WHAT_LABEL}</span>{row.what}</p>}'));
  assert.ok(view.includes('{row.why !== null && <p className="ts-live-stop__why">{row.why}</p>}\n        {row.notes !== null &&'), 'right after the WHY');
});

// ── D5 · A COST ROW ──────────────────────────────────────────────────────────

test('D5 a cost row — the flight in, the stay — whose record holds notes and a what: handed over, and neither string anywhere in the rendered page, its metadata or the home cards', async () => {
  const answer = await ANSWER;
  const stop = onlyStop(answer);
  const costs = costRows(stop);
  assert.deepEqual(costs.filter((row) => row.notes !== null || row.what !== null).map((row) => [row.kind, row.notes, row.what]), [['Flight', COST_SAID[0], COST_SAID[1]], ['Harbor Hostel', COST_SAID[2], COST_SAID[3]]].sort((a, b) => (a[0] ?? '').localeCompare(b[0] ?? '')), 'handed over');
  for (const said of COST_SAID) assert.ok(!dayRows(stop).some((row) => row.notes === said || row.what === said), `${said}: no day row`);
  const markup = markupOf(answer);
  for (const said of COST_SAID) {
    const fragment = said.split(' ')[0];
    assert.equal(markup.includes(fragment), false, `${fragment}: nowhere in the page`);
  }
  const metadata = JSON.stringify(liveMetadataWords(stop));
  const cards = JSON.stringify(liveStopCardsOf(answer.stops, {}));
  for (const said of [...COST_SAID, KETTLE_NOTES, WHAT_LINE, 'slow but kind service']) {
    assert.equal(metadata.includes(said), false, `${said}: not in the metadata`);
    assert.equal(cards.includes(said), false, `${said}: not on the home cards`);
  }
});

// ── D6 · THE TWO RULES ───────────────────────────────────────────────────────

test('D6 the two rules, byte for byte, between the WHY’s and the foot’s — in the live stop’s own block, whose header names them; the owner’s panel’s thirteen (SUMMARY-02) where FOCUS-01’s five stood', () => {
  const lines = whole(GLOBALS).split('\n');
  const why = lines.indexOf('.ts-live-stop__why { margin: 10px 0 0; max-width: 660px; font-size: clamp(16px, 0.2vw + 15px, 17.5px); line-height: 1.65; color: var(--ts-fs-ink); text-wrap: pretty; }');
  assert.ok(why > 0, 'the WHY’s rule');
  assert.deepEqual(lines.slice(why + 1, why + 3), [
    '.ts-live-stop__said { margin: 12px 0 0; max-width: 660px; font-size: 15.5px; line-height: 1.6; color: var(--ts-fs-ink); overflow-wrap: anywhere; text-wrap: pretty; }',
    '.ts-live-stop__said-label { display: block; margin-bottom: 2px; font-family: var(--font-mono); font-size: 11px; line-height: 1.4; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ts-fs-ink-muted); }',
  ]);
  assert.ok(lines[why + 3].startsWith('.ts-live .ts-post-cost--own + .ts-post-total { ') && lines[why + 4].startsWith('.ts-live .ts-live-split__spent { ') && lines.slice(why + 5, why + 18).every((line) => line.startsWith('.ts-live .ts-live-summary')) && lines.slice(why + 18, why + 41).every((line) => /^(?:\s*\.ts-live \.ts-live-places|@media \(max-width: 760px\) \{$|\}$)/.test(line)) && lines[why + 41].startsWith('.ts-live-stop__foot { '), 'then BLOG-LIVE-01b’s two, the panel’s thirteen, the places’ twenty-three lines, then the foot’s'); // SUMMARY-02 (2026-12-06): the owner's panel's thirteen rules (.ts-live .ts-live-summary…) stand where FOCUS-01's five (.ts-live .ts-live-said-…) stood, the foot's at why + 18; FOCUS-01's five, the foot's at why + 10, until then // BLOG-LIVE-01b (2026-12-06): the total's margin and the spent line stand after the said label; the foot's came next until then // FOCUS-01 (2026-12-06): the stop's two cards' five rules stand between the spent line's and the foot's; the foot's at why + 5 until then // PLACES-02 (2026-12-07): the places' twenty-one rules and their fold's two braces stand after the panel's thirteen — the foot's at why + 41; why + 18 until then
  assert.equal(count(code(GLOBALS), '.ts-live-stop__said '), 1);
  assert.equal(count(code(GLOBALS), '.ts-live-stop__said-label '), 1);
  assert.match(comments(GLOBALS), /DAYNOTES-01 \(Alex, 2026-12-05\): and a day row's two said lines — how it went, what got done — each under its label/);
});

// ── D7 · THE KEPT ANSWER'S KEY ───────────────────────────────────────────────

test('D7 the kept answer’s key is live-stops-6 (PLACES-02, 2026-12-07; live-stops-5 until then, live-stops-4 before SUMMARY-02, live-stops-3 before HOME-LIVE-02) — the answer’s shape changed — its comment says why, and every other line of the loader stands as PLACES-02 left it', () => { // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid
  const lines = whole(LOAD).split('\n');
  assert.equal(lines.length, 41); // SUMMARY-02 (2026-12-06): 41 — the published summaries read beside the sheet's; 31 until then
  assert.equal(lines[25], "const LIVE_STOPS_KEY = 'live-stops-6';"); // SUMMARY-02 (2026-12-06): at [25], 'live-stops-5'; at [22], 'live-stops-4', until then // HOME-LIVE-02 (2026-12-06): a cost row gained what it paid; 'live-stops-3' until then // PLACES-02 (2026-12-07): 'live-stops-6' — the answer carries the owner's published places; 'live-stops-5' until then
  assert.ok(lines[24].startsWith('/** The one key the read is kept under — change it whenever the answer\'s shape changes.') && lines[24].endsWith('*/') && lines[24].includes('DAYNOTES-01 (2026-12-05)')); // SUMMARY-02 (2026-12-06): lines[24]; lines[21] until then
  const others = [...lines.slice(0, 24), ...lines.slice(26)].join('\n');
  assert.deepEqual([others.length, sha256(others)], [2609, '1fc32323d114108837b8f3d5ad06c00395c2be274a700c9e6145a1f46f46943e'], 'every other line as PLACES-02 left it'); // SUMMARY-02 (2026-12-06): the loader changed past its key; [1467, '9c4889354b2669505d927ca1f24c0e3a6d1ae227be4ce86be5ec917e006f7188'], as main held it, until then // PLACES-02 (2026-12-07): the loader changed past its key again — the places' read, its type, the kept read's third read, the header's sentence; [2175, '544beaa06925ebadc3c40f291dbdc0f748fc44ded90497ad30db809362c9acf1'], as SUMMARY-02 left it, until then
  assert.ok(!code(LOAD).includes("'live-stops-2'") && !code(LOAD).includes("'live-stops'"), 'the old keys are gone');
});

// ── D8 · WHAT DOES NOT READ THEM ─────────────────────────────────────────────

test('D8 the typed page (TripPostView) and the home cards (liveStopCards.ts) never read notes or what; the words type each label once', () => {
  const typed = code(TYPED_PAGE);
  assert.doesNotMatch(typed, /liveStops|liveStopWords|LiveStopRow/, 'the typed page reads nothing of a live stop');
  assert.doesNotMatch(typed, /\bnotes\b/);
  assert.deepEqual([...typed.matchAll(/(\w+)\.what\b/g)].map((m) => m[1]).sort(), ['cost', 'cost', 'line', 'line'], 'its one `what` is its own cost lines’');
  assert.doesNotMatch(code(CARDS), /\bnotes\b|\bwhat\b/, 'the home cards read neither');
  const words = code(WORDS);
  assert.ok(words.includes("export const LIVE_NOTES_LABEL = 'How it went';") && words.includes("export const LIVE_WHAT_LABEL = 'What I got done';"));
  const typedOnce = (text: string): number => {
    let n = 0;
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) { if (name !== '__tests__') walk(path); continue; }
        if (/\.(ts|tsx)$/.test(name)) n += count(code(path), text);
      }
    };
    walk('src');
    return n;
  };
  assert.deepEqual([typedOnce('How it went'), typedOnce('What I got done')], [1, 1], 'each label typed once, in the words');
  assert.doesNotMatch(code(VIEW), /How it went|What I got done/, 'the view types neither');
});

// ── D9 · THE LAW ─────────────────────────────────────────────────────────────

test('D9 the build law, re-said in place: exactly the twenty-one, in order; the eight still held back — notes no longer among them; its words say twenty-one; no new clause', () => {
  const lawLines = code(LAW).split('\n');
  assert.equal(lawLines.length - 1, 11254, 'the law keeps its lines');
  const line = lawLines[732];
  const head = "{ const before = violations.length; const LS = 'src/lib/liveStops.ts';";
  const tail = '✖ The live stop law FAILED — ${violations.length - before} violation(s).`); }';
  const clause = line.slice(line.indexOf(head), line.indexOf(tail) + tail.length);
  assert.ok(clause.length > 1000, 'the clause, on its line');
  assert.ok(clause.includes(`const TWENTY_ONE = [${LIVE_STOP_FACTS.map((f) => `'${f}'`).join(', ')}];`), 'the twenty-one, in the reader’s order');
  assert.ok(clause.includes("for (const held of ['id', 'key', 'address', 'match', 'account', 'segments', 'book', 'location'])"), 'the eight held back');
  assert.ok(clause.includes('exactly the twenty-one, in order: ${TWENTY_ONE.join'), 'its message says twenty-one');
  assert.ok(clause.includes('a row hands over ${TWENTY_ONE.length} facts and none of id, key, address, match, account, segments, book or location;'));
  assert.doesNotMatch(clause, /NINETEEN|nineteen|'notes', 'id'/, 'no nineteen left, and notes no longer held');
  assert.match(whole(LAW).split('\n')[732], /twenty-one facts a row \(DAYNOTES-01, Alex, 2026-12-05: nineteen until the record's notes and its what joined, drawn on a day row's card and, since FOCUS-01 \(2026-12-06\), gathered from day rows into the stop's two cards, never for a cost row; the other names stay held back, for privacy\)/); // FOCUS-01 (2026-12-06): the law's words say where the two are drawn now; "drawn on a day row's card alone" until then
});
