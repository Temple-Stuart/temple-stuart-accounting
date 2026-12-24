/**
 * EVENTLINK-01 (2026-12-23) — A TIME TILE LINKS ITS POSTING FROM ITS PANEL.
 *
 * The rule (src/lib/hub/mapTimeRows.ts timeLinkAtOf): from what timeTileRowOf answers, the address a link to a Time tile is keyed by —
 * undefined for a tile of another layer, null for a Time tile whose row is gone, else the row's own address (LedgerSheetRow.address), the
 * very object. The calendar hands it to the panel on the box's line (src/components/hub/HubCalendar.tsx), and the panel
 * (src/components/hub/EventDetailPanel.tsx) keys its link by it — the handed address when one is handed, else the row's own by targetOf —
 * through the link requests it already sends, to the links route it already reaches. Then the registry's Calendar row, the Time kind's
 * note and the tile id's note.
 *
 * The rows are the time sheet's own, built as calEdit.test.ts builds them (ledgerAnswer.ts taskLedgerAnswerOf over the shared stand-in
 * client, liveStopFixture.ts): a few made-up days at Port Lark in September 2022, read at 08:00 UTC on 2022-09-10. The panel is drawn on
 * the server, and run the way bookname01.test.ts runs a page: chartShow01.test.ts's `mounted` (bookname01's, grown by useMemo and
 * useCallback), grown by useRef and by an unmount that runs every effect's last cleanup, as React does when the panel closes. It runs over
 * a stand-in for the links route — each request kept, in order, and answered by the next reply it was handed, one more refused by name —
 * and a stand-in document for its two listeners; the real fetch is put back, and the stand-in document taken away, when each run ends.
 * Every source is read through code() or comments(). No database, and no request leaves the process. Made-up names only: Brine Lane
 * Chowder, Windward Kite Hire and Gullwing Ferries.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import type { LedgerAddress, LedgerSheetRow } from '../operations/ledger';
import { TOOL_REGISTRY } from '../toolRegistry';
import { ACTUAL_SOURCE_LABEL, CHAIN_LABEL, KIND_FACTS, buildDrill, type DrillRow } from '../calendar/chain';
import { linkedSourceLine, sumLinks, variance, type LinkedPosting } from '../calendar/links';
import { parseRoutineTileId } from '../calendar/linkKeys';
import { LINK_CHANGED_WORDS, unlinkQuery } from '../calendar/linkShares';
import { MANUAL_EVENT_SOURCE } from '../calendar/sources';
import { mapTimeRows, timeLinkAtOf, timeTileId, timeTileRowOf, type TimeEntries } from '../hub/mapTimeRows';
import type { CalendarEvent } from '@/components/shared/CalendarGrid';
import EventDetailPanel from '@/components/hub/EventDetailPanel';
import { OWNER, standIn, tablesOf, type Plan } from './liveStopFixture';

const MAP = 'src/lib/hub/mapTimeRows.ts';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
/** The links route, as the panel reaches it. */
const LINKS = '/api/calendar/links';

Object.assign(globalThis, { React });
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const lineCount = (file: string): number => whole(file).split('\n').length - 1;
const one = <T>(items: readonly T[], what: string): T => {
  assert.equal(items.length, 1, `one ${what}`);
  return items[0];
};

// ── THE SHEET: a few made-up days at Port Lark, read at 08:00 UTC on 2022-09-10 ──────────────────────────────────────────────

const TODAY = '2022-09-10';
const NOW = new Date(`${TODAY}T08:00:00.000Z`);
const PLANS: readonly Plan[] = [
  // A stop that went — its row is its record's, at the record's own address.
  { id: 'chowder', kind: 'Lunch', account: '9500', day: '2022-09-07', start: '12:30', minutes: 60, dollars: 15, vendor: { name: 'Brine Lane Chowder' }, record: { outcome: 'done', cents: 1325 } },
  // A past stop with no record yet — the row the panel is run on.
  { id: 'kites', kind: 'Kite Hire', account: '9960', day: '2022-09-08', start: '14:00', minutes: 90, dollars: 18, vendor: { name: 'Windward Kite Hire' } },
  // A charge on its date — no START TIME, its line's address at the day's first instant.
  { id: 'gallery-pass', kind: 'Gallery Pass', account: '9960', day: '2022-09-08', start: null, minutes: null, dollars: 8 },
  // A line on two days — two rows, one line at two instants.
  { id: 'porridge', kind: 'Breakfast', account: '9500', day: '2022-09-06', start: '07:30', minutes: 30, dollars: 5, endDay: '2022-09-07', rule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=30' },
  // A record whose plan is in no book of the owner's — no BUDGET on its row, its record's address all the same.
  { id: 'cab', kind: 'Cab', account: '9600', day: '2022-09-07', start: '21:00', minutes: 20, dollars: 9, entity: 'X', record: { outcome: 'done', cents: 900 } },
  // A stop still ahead.
  { id: 'ferry', kind: 'Ferry', account: '9600', day: '2022-09-12', start: '09:00', minutes: 90, dollars: 22, vendor: { name: 'Gullwing Ferries' } },
];
type Answer = Awaited<ReturnType<typeof taskLedgerAnswerOf>>;
type Tables = Parameters<typeof standIn>[0];
async function answerOver(tables: Tables): Promise<Answer> {
  const db = standIn(tables);
  const span = await allSpanAsked(db, OWNER, TODAY);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, NOW);
}
const ANSWER = answerOver(tablesOf(PLANS));
const entriesOf = (a: Answer): TimeEntries => ({ recording: a.recording, editing: a.editing });
/** The one row of a kind. */
const rowOf = (a: Answer, kind: string): LedgerSheetRow => one(a.sheet.filter((r) => r.description === kind), `row of ${kind}`);
/** A row's tile, as the calendar draws it. */
const tileOf = (row: LedgerSheetRow): CalendarEvent => one(mapTimeRows([row]), `tile of ${row.key}`);
/** A tile's panel input, as HubCalendar's drillOf builds it: every field it hands buildDrill, as the tile carries it — buildDrill reads an absent one as none. */
const drillOf = (tile: CalendarEvent): DrillRow => buildDrill({
  id: tile.id, source: tile.source, title: tile.title, startDate: tile.startDate, endDate: tile.endDate, startTime: tile.startTime, endTime: tile.endTime,
  location: tile.location, latitude: tile.latitude, longitude: tile.longitude, coaCode: tile.coaCode, budgetAmount: tile.budgetAmount,
  account: tile.account, accountState: tile.accountState, vendor: tile.vendor, provider: tile.provider, tripItemId: tile.tripItemId, itemType: tile.itemType,
});
/** What the calendar hands a tile's panel as linkAt: the rule over the row behind the tile (HubCalendar's openTime). */
const linkAtOf = (a: Answer, tile: CalendarEvent): LedgerAddress | null | undefined => timeLinkAtOf(timeTileRowOf(tile.id, a.sheet, entriesOf(a)));
/** A stored calendar row, entered by hand — made up. */
const STORED: CalendarEvent = { id: 'cal-made-up-lantern-walk', source: MANUAL_EVENT_SOURCE, title: 'Lantern walk', startDate: '2022-09-09', startTime: '19:00', budgetAmount: 6 };

// ── THE PANEL, RUN ─────────────────────────────────────────────────────────────────────────────────────────────────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked (bookname01.test.ts's). */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/** Deps that name the same values, one by one — React's test for keeping a memo, a callback or an effect (chartShow01.test.ts's). */
const sameDeps = (now: readonly unknown[] | undefined, was: readonly unknown[] | undefined): boolean =>
  now !== undefined && was !== undefined && now.length === was.length && now.every((d, i) => Object.is(d, was[i]));

/** A component run as React runs it, as far as the panel needs — chartShow01.test.ts's `mounted` (bookname01.test.ts's, grown by useMemo
 *  and useCallback), grown by useRef and an unmount: its states and its refs kept in call order; each memo, and each callback, kept while
 *  its deps are the same and made again when they change; after each draw, every effect whose deps changed runs, its last cleanup first;
 *  and when the panel closes, every effect's last cleanup runs, as React runs them. Those five kinds and no other: a hook of a sixth kind
 *  finds no handler and throws. */
function mounted<P>(component: (props: P) => React.ReactNode, props: P) {
  const states: unknown[] = [];
  const refs: { current: unknown }[] = [];
  const memos: { deps: readonly unknown[] | undefined; value: unknown }[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (): React.ReactNode => {
    let s = 0;
    let r = 0;
    let m = 0;
    let e = 0;
    const memo = (make: () => unknown, deps: readonly unknown[] | undefined): unknown => {
      const at = m++;
      const was = memos[at];
      if (was !== undefined && sameDeps(deps, was.deps)) return was.value;
      const value = make();
      memos[at] = { deps, value };
      return value;
    };
    const dispatcher = {
      useState: (initial: unknown) => {
        const at = s++;
        if (first) states[at] = initial;
        return [states[at], (next: unknown) => { states[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[at]) : next; }];
      },
      useRef: (initial: unknown) => {
        const at = r++;
        if (first) refs[at] = { current: initial };
        return refs[at];
      },
      useMemo: (make: () => unknown, deps?: readonly unknown[]) => memo(make, deps),
      useCallback: (callback: unknown, deps?: readonly unknown[]) => memo(() => callback, deps),
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        if (!sameDeps(deps, was.deps)) { was.deps = deps; was.run = run; }
      },
    };
    const holder = dispatcherHolder();
    const before = holder.current;
    holder.current = dispatcher;
    let tree: React.ReactNode;
    try { tree = component(props); } finally { holder.current = before; }
    first = false;
    for (const fx of effects) {
      if (fx.run === null) continue;
      if (typeof fx.cleanup === 'function') (fx.cleanup as () => void)();
      fx.cleanup = fx.run();
      fx.run = null;
    }
    return tree;
  };
  const unmount = (): void => {
    for (const fx of effects) if (typeof fx.cleanup === 'function') (fx.cleanup as () => void)();
  };
  return { draw, unmount };
}
/** Let every pending answer land — the stand-in's replies and their bodies (bookname01.test.ts's). */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };

const marked = (tree: React.ReactNode, mark: string): El[] => elementsIn(tree).filter((el) => el.props[mark] !== undefined);
/** A control pressed by its own handler; what the handler hands back is awaited, so a press that fails fails here, by name. */
async function pressed(el: El, handler: string): Promise<void> {
  const run = el.props[handler];
  if (typeof run !== 'function') return assert.fail(`${handler} is no handler on ${String(el.type)}`);
  await (run as () => unknown)();
}
/** A figure of the panel — Planned, Actual or Variance — the words it is drawn with. */
const figureOf = (tree: React.ReactNode, testId: string): unknown => one(elementsIn(tree).filter((el) => el.props.testId === testId), `${testId} figure`).props.value;
const figuresOf = (tree: React.ReactNode): unknown[] => ['planned', 'actual', 'variance'].map((testId) => figureOf(tree, testId));
const chainStateOf = (tree: React.ReactNode): unknown => one(marked(tree, 'data-drill-chain-state'), 'chain state').props['data-drill-chain-state'];
const html = (tree: React.ReactNode): string => renderToStaticMarkup(tree as React.ReactElement);

/** A request the panel sent, as the stand-in route kept it. */
interface Asked { readonly url: string; readonly init: RequestInit | undefined }
interface Reply { readonly status: number; readonly body: Readonly<Record<string, unknown>> }
/** The stand-in route's window, in days — made up; the panel draws it only when the window held more than it offered, as no reply here says. */
const WINDOW_DAYS = 30;
/** The links route's reply to a read, in its own shape: the links, the candidates, and the counts it always says. */
const readReply = (links: readonly unknown[], candidates: readonly unknown[]): Reply => ({
  status: 200, body: { links, candidates, candidatesReversed: 0, candidatesInWindow: candidates.length, candidateWindowDays: WINDOW_DAYS },
});
/** Two made-up postings near the kite hire's day, as the route reads a posting. */
const KITE_POSTING: LinkedPosting = { journalEntryId: 'je-made-up-kites', date: '2022-09-08', description: 'WINDWARD KITE HIRE', amountCents: 1650, reversed: false };
const FERRY_POSTING: LinkedPosting = { journalEntryId: 'je-made-up-ferry', date: '2022-09-09', description: 'GULLWING FERRIES', amountCents: 2200, reversed: false };
/** A posting as the route offers it: the posting, and the shares it holds — none. */
const offered = (p: LinkedPosting) => ({ ...p, shares: [] });
/** A posting as the route answers a link: whole (no share of it), with when it was linked — made up — and by no one named. */
const linkedOf = (p: LinkedPosting) => ({ ...p, shareOfCents: null, linkedAt: '2022-09-10T08:05:00.000Z', linkedBy: null });

/** The links route, stood in: each request kept, in order, and answered by the next reply it was handed. A request to another route, or one
 *  more than it was handed replies for, is kept and refused by name — thrown, as a request that reaches nothing is; never answered. */
function linksRoute(replies: readonly Reply[]) {
  const asked: Asked[] = [];
  const standInFetch = async (url: string, init?: RequestInit): Promise<Response> => {
    asked.push({ url, init });
    if (url !== LINKS && !url.startsWith(`${LINKS}?`)) throw new TypeError(`the stand-in answers the links route alone, not ${url}`);
    const reply = replies[asked.length - 1];
    if (reply === undefined) throw new TypeError(`request ${asked.length} (${url}) is one more than the stand-in route was handed replies for`);
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } });
  };
  return { asked, fetch: standInFetch as unknown as typeof fetch };
}
type Props = React.ComponentProps<typeof EventDetailPanel>;
type Run = { readonly draw: () => React.ReactNode };
/** A run of the panel over the stand-in route and a stand-in document for its two listeners. When the run ends the panel closes — its last
 *  cleanups run, so its timer and its listeners go with it — the real fetch is put back and the stand-in document taken away. */
async function ran(props: Props, replies: readonly Reply[], steps: (panel: Run, asked: readonly Asked[]) => Promise<void>): Promise<readonly Asked[]> {
  assert.equal('document' in globalThis, false, 'no document before the run — the server has none');
  const route = linksRoute(replies);
  const realFetch = globalThis.fetch;
  globalThis.fetch = route.fetch;
  Object.assign(globalThis, { document: { addEventListener: () => undefined, removeEventListener: () => undefined } });
  const panel = mounted(EventDetailPanel, props);
  try {
    await steps(panel, route.asked);
  } finally {
    panel.unmount();
    globalThis.fetch = realFetch;
    delete (globalThis as { document?: unknown }).document;
  }
  return route.asked;
}
/** A read the panel sent: a GET — fetch handed the url alone — to the links route, and its query's pairs, in order. */
const readOf = (a: Asked): string[][] => {
  assert.equal(a.init, undefined, `${a.url}: a GET, the url alone`);
  assert.ok(a.url.startsWith(`${LINKS}?`), `${a.url}: the links route`);
  return [...new URLSearchParams(a.url.slice(LINKS.length + 1)).entries()];
};
const onClose = (): void => undefined;

// ── THE NOTES, AS THIS STEP WRITES THEM ────────────────────────────────────────────────────────────────────────────────────

const RULE_TEXT = [
  'export function timeLinkAtOf(tile: TimeTileRow | undefined): LedgerAddress | null | undefined {',
  '  if (tile === undefined) return undefined;',
  '  return tile.found ? tile.row.address : null;',
  '}',
].join('\n');
const RULE_NOTE = [
  '',
  '/**',
  ' * EVENTLINK-01 (2026-12-23): the address a link to a Time tile is keyed by, as its panel takes it — from what timeTileRowOf answers.',
  " * Undefined for a tile that is not a Time tile (the panel reads that tile's own row, as before); null for a Time tile whose row is gone",
  " * (no link is offered); else the row's own address (LedgerSheetRow.address) — the very object, never one worked out here.",
  ' */',
];
const TILE_ID_NOTE = "/** The id a Time tile carries: the sheet's own key for the row. It holds no routine instant, so the panel reads no link target from it — EVENTLINK-01 (2026-12-23): the calendar hands the panel the row's own address instead (timeLinkAtOf); \"so the panel offers it no link\" until then. */";
const PROP_NOTE = '/** EVENTLINK-01 (2026-12-23): the address a link to this row is keyed by — its kind, id and instant (null for a kind that carries none) — handed by the calendar for a Time tile (mapTimeRows.ts timeLinkAtOf); null, a Time tile whose row is gone (no link is offered); not handed, every other tile (its own, by targetOf). */';
const HEADER_NOTE = " * reaches no new route. EVENTLINK-01 (2026-12-23): it hands a third, `linkAt` — the row's own address (mapTimeRows.ts timeLinkAtOf) — so a posting is linked to the tile as to every linkable row, through the link route the panel already reaches.";
const TIME_NOTE = 'so the panel reads no target from it (EventDetailPanel targetOf) — EVENTLINK-01 (2026-12-23): the calendar hands the panel the row\u2019s own address (the sheet\u2019s: kind, id, instant — LedgerSheetRow.address) and a posting from Books is linked to it there, through the shared link route, as on the time sheet (the panel offered it no link until then) —';
const REGISTRY_NOTE = "EVENTLINK-01 (Alex, 2026-12-23): A TIME TILE LINKS ITS POSTING FROM ITS PANEL — the calendar hands the panel the row's own address (the panel's mount in src/components/hub/HubCalendar.tsx), and the panel links and unlinks a posting from Books at it through the shared link route, by the requests it already sends (EventDetailPanel.tsx:239, :255); no route is new and the link is still the links route's one write; the row is still Time's object — still the two beats, still PARTIAL.";

/** A link as the links route writes it — its POST keeps the kind and the id it is sent, and the instant read as a time — to a made-up posting of $16.50, whole. */
const linkRowAt = (at: LedgerAddress) => ({
  target_kind: at.kind, target_id: at.id, target_instant: new Date(at.instant), journal_entry_id: KITE_POSTING.journalEntryId, share_cents: null,
  journal_entry: { ledger_entries: [{ entry_type: 'D', amount: BigInt(1650) }, { entry_type: 'C', amount: BigInt(1650) }], status: 'posted', is_reversal: false, reversed_by_entry_id: null },
});

// ── K1 · THE ADDRESS ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('K1 the address: timeLinkAtOf hands a tile of another layer nothing, a gone row null, and every other row its own address — the very object, its instant an instant, never a day; a link at its three strings is joined to that row alone; the tile’s id still parses to no target; the rule’s text, at the file’s end; `time:` typed once; the rule pure', async () => {
  const a = await ANSWER;
  assert.equal(a.sheet.length, 7, 'seven rows: two for the two-day line, one for each other plan');
  for (const row of a.sheet) {
    const tile = tileOf(row);
    const at = timeLinkAtOf(timeTileRowOf(tile.id, a.sheet, entriesOf(a)));
    assert.equal(at, row.address, `${row.key}: the row’s own address, the very object`);
    assert.match(row.address.instant, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, `${row.key}: an instant`);
    assert.notEqual(row.address.instant, row.day, `${row.key}: never the day`);
    assert.equal(new Date(row.address.instant).toISOString(), row.address.instant, `${row.key}: the instant as the route reads it back`);
    assert.equal(parseRoutineTileId(tile.id), null, `${row.key}: the tile’s id still parses to no target`);
  }
  assert.deepEqual([...new Set(a.sheet.map((r) => r.address.kind))], ['routine_line'], 'each plan is one line, so each row is a line’s');
  const breakfasts = a.sheet.filter((r) => r.description === 'Breakfast').map((r) => r.address);
  assert.deepEqual(breakfasts.map((b) => [b.kind, b.id, b.instant]), [['routine_line', 'porridge-line', '2022-09-06T07:30:00.000Z'], ['routine_line', 'porridge-line', '2022-09-07T07:30:00.000Z']], 'one line on two days: its instant tells them apart');

  assert.equal(timeLinkAtOf(undefined), undefined, 'not a Time tile: undefined');
  assert.equal(timeLinkAtOf(timeTileRowOf(STORED.id, a.sheet, entriesOf(a))), undefined, 'a stored calendar row’s tile: undefined — the panel reads its own row');
  const kites = rowOf(a, 'Kite Hire');
  const gone = timeTileRowOf(timeTileId(kites), a.sheet.filter((r) => r !== kites), entriesOf(a));
  assert.deepEqual(gone, { found: false });
  assert.equal(timeLinkAtOf(gone), null, 'a Time tile whose row is gone: null');

  // The three strings the sheet joins a link by: a link the route writes at a row's handed address is that row's alone on the sheet.
  for (const row of a.sheet) {
    const at = timeLinkAtOf(timeTileRowOf(timeTileId(row), a.sheet, entriesOf(a)));
    if (at === undefined || at === null) return assert.fail(`${row.key}: its address`);
    const joined = await answerOver({ ...tablesOf(PLANS), planned_item_links: [linkRowAt(at)] });
    assert.deepEqual(joined.sheet.map((r) => r.key), a.sheet.map((r) => r.key), 'the same rows');
    for (const r of joined.sheet) {
      if (r.key !== row.key) { assert.equal(r.match, null, `a link at ${row.key}’s address is not ${r.key}’s`); continue; }
      if (r.match === null) return assert.fail(`${row.key}: the link at its address is joined to it`);
      assert.deepEqual([r.match.cents, r.match.postings], [1650, 1], `${row.key}: its match is the posting`);
    }
  }

  const map = code(MAP);
  assert.equal(map.split('\n').slice(140, 144).join('\n'), RULE_TEXT, ':141–:144 — the rule’s text');
  assert.deepEqual(comments(MAP).split('\n').slice(134, 140), RULE_NOTE, ':135–:140 — a line between, then its note, dated');
  assert.equal(lineCount(MAP), 144, 'at the end of the file: nothing follows it');
  assert.equal(count(map, 'timeLinkAtOf'), 1, 'one rule, declared once');
  assert.ok(map.split('\n')[23].includes('startOf, type LedgerAddress, type LedgerColumn,'), ':24 — the import gains the type, in its place by name');
  assert.ok(code(MAP).split('\n')[42].startsWith('export function timeTileOf('), ':43 still holds timeTileOf — nothing above the rule moved');
  assert.equal(count(map, 'time:'), 1, '`time:` typed once, in timeTileId');
  assert.doesNotMatch(map, /from 'react'|\bfetch\s*\(|\/api\/|localStorage|sessionStorage|Date\.now\(|Math\.random\(/, 'the file stays pure: no React, no request, no route, no storage, no clock');
});

// ── K2 · THE PANEL TAKES IT ────────────────────────────────────────────────────────────────────────────────────────────────

test('K2 the panel takes it: linkAt on its props (:104, documented there, dated), in its signature (:185) and in its memo (:191) — named nowhere else in its code; targetOf’s two lines as they were; the link offered where it was; the header’s dated sentence; 599 lines', () => {
  const p = code(PANEL);
  const lines = p.split('\n');
  const notes = comments(PANEL).split('\n');
  assert.match(lines[103], /^ {2}box\?: ReactNode; +linkAt\?: \{ kind: LinkableKind; id: string; instant: string \| null \} \| null;$/, ':104 — on box’s line, after it');
  assert.equal(notes[103].trim(), PROP_NOTE, ':104 — its note on that line, dated');
  assert.equal(lines[184], 'export default function EventDetailPanel({ row, onClose, linkable = true, onCorrect, onRemoved, moreFacts, box, linkAt }: Props) {', ':185 — taken last');
  assert.equal(lines[190], '  const target = useMemo(() => linkAt === undefined ? targetOf(row) : linkAt, [row, linkAt]);', ':191 — the handed address when one is handed, else the row’s own, memoised on both');
  assert.equal(count(p, 'linkAt'), 5);
  assert.equal([lines[103], lines[184], lines[190]].map((l) => count(l, 'linkAt')).join(' '), '1 1 3', 'its props, its signature, its memo — nowhere else');
  assert.equal(lines[170], '    const parsed = parseRoutineTileId(row.id);', ':171 as it was');
  assert.equal(lines[174], "    return parsed ? { kind: 'routine', id: parsed.routineId, instant: parsed.instant } : null;", ':175 as it was');
  assert.equal(lines[539], '          {linkable && target && (', ':540 — the link offered where it was');
  assert.ok(lines[542].includes('data-drill-link-open'), ':543 — its button');
  assert.equal(notes[59], HEADER_NOTE, ':60 — the CAL-EDIT paragraph’s dated sentence, at its end');
  assert.equal(lineCount(PANEL), 599);
});

// ── K3 · THE PANEL DRAWN ───────────────────────────────────────────────────────────────────────────────────────────────────

const drawn = (props: Props): string => renderToStaticMarkup(React.createElement(EventDetailPanel, props));
const offersLink = (markup: string): boolean => /<button type="button" data-drill-link-open="true"[^>]*>Link a posting from Books<\/button>/.test(markup);

test('K3 the panel drawn: a Time tile handed its address offers “Link a posting from Books”; handed null, or nothing, or on a calendar that links nothing (linkable false), none; a stored calendar row offers it as before; every row of the sheet is offered its link', async () => {
  const a = await ANSWER;
  const kites = tileOf(rowOf(a, 'Kite Hire'));
  const at = linkAtOf(a, kites);
  assert.equal(at, rowOf(a, 'Kite Hire').address);
  assert.equal(offersLink(drawn({ row: drillOf(kites), onClose, linkAt: at })), true, 'handed its address');
  assert.equal(offersLink(drawn({ row: drillOf(kites), onClose, linkAt: null })), false, 'handed null — its row gone');
  assert.equal(offersLink(drawn({ row: drillOf(kites), onClose })), false, 'handed nothing — its id parses to no target, as before');
  assert.equal(offersLink(drawn({ row: drillOf(kites), onClose, linkable: false, linkAt: at })), false, 'a calendar that links nothing');
  assert.equal(linkAtOf(a, STORED), undefined);
  assert.equal(offersLink(drawn({ row: drillOf(STORED), onClose, linkAt: linkAtOf(a, STORED) })), true, 'a stored calendar row, as before');
  for (const row of a.sheet) {
    const tile = tileOf(row);
    assert.equal(offersLink(drawn({ row: drillOf(tile), onClose, linkAt: linkAtOf(a, tile) })), true, `${row.key}: offered its link`);
  }
});

// ── K4 · THE PANEL, RUN ON A TIME TILE ─────────────────────────────────────────────────────────────────────────────────────

test('K4 the panel run on a Time tile: opened, one read at the row’s kind, id and instant; the list read near its day and drawn in the route’s order; Link — one POST of the row’s address and the posting, then one read; Actual, Variance and the chain from the link leaf; Unlink — one DELETE by unlinkQuery, then one read, Actual blank again; six requests, no seventh', async () => {
  const a = await ANSWER;
  const row = rowOf(a, 'Kite Hire');
  const tile = tileOf(row);
  const at = linkAtOf(a, tile);
  if (at === undefined || at === null) return assert.fail('the kite hire’s address');
  const drill = drillOf(tile);
  const address = [['kind', at.kind], ['id', at.id], ['instant', at.instant]];
  assert.deepEqual(address, [['kind', 'routine_line'], ['id', 'kites-line'], ['instant', '2022-09-08T14:00:00.000Z']]);
  const linkedSum = sumLinks([KITE_POSTING]);
  const replies: Reply[] = [
    readReply([], []),
    readReply([], [offered(KITE_POSTING), offered(FERRY_POSTING)]),
    { status: 201, body: { link: { journalEntryId: KITE_POSTING.journalEntryId, linkedAt: '2022-09-10T08:05:00.000Z', shareCents: null } } },
    readReply([linkedOf(KITE_POSTING)], []),
    { status: 200, body: { unlinked: KITE_POSTING.journalEntryId } },
    readReply([], []),
  ];
  const asked = await ran({ row: drill, onClose, linkAt: at }, replies, async (panel, asked) => {
    panel.draw();
    await settled();
    const opened = panel.draw();
    assert.equal(asked.length, 1, 'opened: one request');
    assert.deepEqual(readOf(asked[0]), address, 'at the row’s kind, id and instant — no near');
    assert.deepEqual(figuresOf(opened), ['$18.00', '—', '—'], 'Planned said; Actual and Variance blank');
    assert.equal(chainStateOf(opened), 'NOT_LINKED');
    assert.ok(html(opened).includes(`data-drill-chain-state="NOT_LINKED">${CHAIN_LABEL.NOT_LINKED}</p>`));

    await pressed(one(marked(opened, 'data-drill-link-open'), 'link button'), 'onClick');
    await settled();
    const picking = panel.draw();
    assert.equal(asked.length, 2, 'the button: one request');
    assert.deepEqual(readOf(asked[1]), [...address, ['near', row.day]], 'near the row’s day');
    assert.equal(row.day, '2022-09-08');
    assert.deepEqual(marked(picking, 'data-drill-candidate').map((el) => el.props['data-drill-candidate']), [KITE_POSTING.journalEntryId, FERRY_POSTING.journalEntryId], 'drawn in the route’s order');

    await pressed(one(marked(picking, 'data-drill-pick').filter((el) => el.props['data-drill-pick'] === KITE_POSTING.journalEntryId), 'Link of the kite posting'), 'onClick');
    await settled();
    const linked = panel.draw();
    assert.equal(asked.length, 4, 'Link: one POST, then one read');
    assert.equal(asked[2].url, LINKS);
    assert.equal(asked[2].init?.method, 'POST');
    assert.deepEqual(JSON.parse(String(asked[2].init?.body)), { kind: at.kind, id: at.id, instant: at.instant, journalEntryId: KITE_POSTING.journalEntryId }, 'the row’s kind, id and instant, with the posting’s id');
    assert.deepEqual(readOf(asked[3]), address, 'read again — no near');
    const posting = one(marked(linked, 'data-drill-link'), 'linked posting');
    assert.equal(posting.props['data-drill-link'], KITE_POSTING.journalEntryId);
    assert.ok(html(posting).includes('<span class="font-mono tabular-nums">$16.50</span>'), 'drawn with its amount');
    assert.equal(variance(drill.planned, 16.5), 1.5, 'the link leaf’s variance: planned less the posting');
    assert.deepEqual(figuresOf(linked), ['$18.00', '$16.50', '$1.50'], 'Actual its amount; Variance planned less it');
    assert.equal(chainStateOf(linked), 'PLANNED_AND_SETTLED');
    const markup = html(linked);
    assert.ok(markup.includes(`data-drill-chain-state="PLANNED_AND_SETTLED">${CHAIN_LABEL.PLANNED_AND_SETTLED}</p>`));
    assert.ok(markup.includes(`<p class="mt-1 text-xs leading-relaxed" data-drill-chain-line="true">${linkedSourceLine(linkedSum)}</p>`), 'the chain’s line in the link leaf’s words');
    assert.ok(markup.includes(`data-drill-actual-source="true">That actual is <span class="font-mono">${ACTUAL_SOURCE_LABEL.linked}</span> — ${linkedSourceLine(linkedSum)}.</p>`), 'the source line in the chain’s and the link leaf’s own words');

    await pressed(one(marked(linked, 'data-drill-unlink'), 'Unlink'), 'onClick');
    await settled();
    const unlinked = panel.draw();
    assert.equal(asked.length, 6, 'Unlink: one DELETE, then one read');
    assert.equal(asked[4].url, `${LINKS}?${unlinkQuery(KITE_POSTING.journalEntryId, at)}`, 'the DELETE’s query is unlinkQuery’s, for that posting and that row');
    assert.equal(asked[4].init?.method, 'DELETE');
    assert.deepEqual(readOf(asked[5]), address);
    assert.deepEqual(figuresOf(unlinked), ['$18.00', '—', '—'], 'Actual blank again');
    assert.equal(marked(unlinked, 'data-drill-links').length, 0);

    panel.draw();
    await settled();
    panel.draw();
  });
  assert.equal(asked.length, 6, 'six requests, no seventh');
});

// ── K5 · REFUSED, GONE, NOT LINKABLE, ANOTHER LAYER ────────────────────────────────────────────────────────────────────────

test('K5 refused, gone, not linkable, another layer: a POST the route refuses — its own words under the list, nothing read again, nothing linked; a gone row (null), nothing handed, a calendar that links nothing, and a handed null over a row’s own target — no request and no button; a stored calendar row — one read by its own id, no instant, as before', async () => {
  const a = await ANSWER;
  const row = rowOf(a, 'Kite Hire');
  const tile = tileOf(row);
  const at = linkAtOf(a, tile);
  const refusedAsked = await ran({ row: drillOf(tile), onClose, linkAt: at }, [readReply([], []), readReply([], [offered(KITE_POSTING)]), { status: 409, body: { error: LINK_CHANGED_WORDS } }], async (panel, asked) => {
    panel.draw();
    await settled();
    await pressed(one(marked(panel.draw(), 'data-drill-link-open'), 'link button'), 'onClick');
    await settled();
    await pressed(one(marked(panel.draw(), 'data-drill-pick'), 'Link'), 'onClick');
    await settled();
    const refused = panel.draw();
    assert.equal(asked.length, 3, 'the refused POST: nothing read again');
    assert.equal(asked[2].init?.method, 'POST');
    assert.equal(one(marked(refused, 'data-drill-refusal'), 'refusal').props.children, LINK_CHANGED_WORDS, 'the route’s own words');
    const markup = html(refused);
    assert.ok(markup.indexOf('data-drill-refusal') > markup.indexOf('data-drill-candidates'), 'under the list');
    assert.equal(marked(refused, 'data-drill-links').length, 0, 'nothing linked');
    assert.equal(figureOf(refused, 'actual'), '—');
  });
  assert.equal(refusedAsked.length, 3);

  const gone = timeLinkAtOf(timeTileRowOf(tile.id, a.sheet.filter((r) => r !== row), entriesOf(a)));
  assert.equal(gone, null);
  const none: readonly [string, Props][] = [
    ['a gone row, handed null', { row: drillOf(tile), onClose, linkAt: gone }],
    ['a Time tile handed nothing', { row: drillOf(tile), onClose }],
    ['a calendar that links nothing, the address handed', { row: drillOf(tile), onClose, linkable: false, linkAt: at }],
    ['a handed null over a stored row’s own target', { row: drillOf(STORED), onClose, linkAt: null }],
  ];
  for (const [what, props] of none) {
    const asked = await ran(props, [], async (panel) => {
      panel.draw();
      await settled();
      assert.equal(marked(panel.draw(), 'data-drill-link-open').length, 0, `${what}: no button`);
    });
    assert.equal(asked.length, 0, `${what}: no request`);
  }

  const storedAsked = await ran({ row: drillOf(STORED), onClose, linkAt: linkAtOf(a, STORED) }, [readReply([], [])], async (panel) => {
    panel.draw();
    await settled();
    assert.equal(marked(panel.draw(), 'data-drill-link-open').length, 1, 'its link offered, as before');
  });
  assert.equal(storedAsked.length, 1, 'a stored calendar row: one read');
  assert.deepEqual(readOf(storedAsked[0]), [['kind', 'calendar_event'], ['id', STORED.id]], 'by its own id, no instant');
});

// ── K6 · WHAT IT MAY NOT DO ────────────────────────────────────────────────────────────────────────────────────────────────

test('K6 what it may not do: the panel’s code holds four requests and names two routes, the events route and the links route, and stores nothing; HubCalendar hands linkAt once, by the rule, on the box’s line; its import; 428 lines', () => {
  const p = code(PANEL);
  assert.equal([...p.matchAll(/\bfetch\(/g)].length, 4, 'the remove, and the links read, made and unmade');
  assert.deepEqual([...new Set([...p.matchAll(/\/api\/[a-z/]+/g)].map((m) => m[0]))].sort(), ['/api/calendar/events', LINKS], 'two routes');
  assert.doesNotMatch(p, /localStorage|sessionStorage|document\.cookie|indexedDB/, 'nothing stored');
  const hub = code(HUB);
  const lines = hub.split('\n');
  assert.equal(count(hub, 'linkAt'), 1, 'handed once');
  assert.equal(lines[357], '          box={openTime === undefined ? undefined : <>{timeEditOf(openTime) !== null && <div className="mt-3 flex justify-end"><button type="button" onClick={() => setEditAt(timeEditOf(openTime))} className="rounded border border-border px-3 py-1.5 text-xs text-text-muted hover:bg-bg-row" data-time-edit-open>{EDIT_EVENT_OPEN_WORDS}</button></div>}<TimeRowBox key={detailEvent.id} time={openTime} onSaved={timeSaved} /></>} linkAt={timeLinkAtOf(openTime)}', ':358 — on the box’s line, by the rule, the door to an edit before the box, linkAt as it was'); // EVENTEDIT-01 (2026-12-24): the door before the box — the box alone before linkAt until then
  assert.equal(count(hub, 'timeLinkAtOf'), 2, 'its import and its one use');
  assert.ok(lines[36].includes('timeFactsOf, timeLinkAtOf, timeRowsFailedWords'), ':37 — the import gains it, in its place by name');
  assert.equal(lineCount(HUB), 428);
});

// ── K7 · THE REGISTRY AND THE NOTES ────────────────────────────────────────────────────────────────────────────────────────

test('K7 the registry and the notes: Calendar PARTIAL with its two beats; the dated note above the row, in it; 761 lines; the Time kind still linkable, its note saying the calendar hands the address and saying neither old phrase; the tile id’s note re-said', () => { // EVENTRSVP-01 (2026-12-24): in it, this step’s sentence following — "at its end" until then
  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  if (cal === undefined) return assert.fail('the Calendar row');
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true });
  const notes = comments(REGISTRY).split('\n');
  assert.ok(notes[171].includes(` ${REGISTRY_NOTE} `), 'the dated note, in the note above the row (:172)'); // EVENTRSVP-01 (2026-12-24): its dated sentence follows it — at the note's end (endsWith) until then
  assert.equal(count(comments(REGISTRY), REGISTRY_NOTE), 1);
  assert.ok(code(REGISTRY).split('\n')[172].startsWith('  Calendar: {'), 'the row opens on :173');
  assert.equal(lineCount(REGISTRY), 761);
  const time = KIND_FACTS.find((f) => f.kind === 'routine');
  if (time === undefined) return assert.fail('the Time kind');
  assert.equal(time.linkable, true, 'still linkable');
  assert.ok(time.note.includes(TIME_NOTE), 'the calendar hands the panel the row’s address');
  assert.ok(time.note.includes('were written there until EVENTBOX-01). Until CAL-TWO an occurrence was synthesised'), 'its close, re-said');
  assert.equal(time.note.includes('so the panel offers it no link'), false);
  assert.equal(time.note.includes('is still the next step'), false);
  assert.equal(comments(MAP).split('\n')[26], TILE_ID_NOTE, 'the tile id’s note, re-said in place, dated');
});
