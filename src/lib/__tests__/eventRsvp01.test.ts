/**
 * EVENTRSVP-01 (2026-12-24) — THE OPENED EVENT'S BOX HOLDS ITS ROW'S HOSTED EVENT.
 *
 * The box of a Time tile's panel on /calendar (src/components/hub/TimeRowBox.tsx) holds, after its six parts, the row's hosted event: the
 * time sheet's four cells for it (ledger.ts HOST_COLUMNS), each under its head word, held as the sheet's own box holds them — ONE text, the
 * pick. Its rules (src/lib/hub/timeBox.ts timeHostOpened, timeHostPick, timeHostOpen, timeHostWrite) open it as its cell opens, open its
 * fields by the sheet's rule for a mode and say what Save writes of it; the time sheet's own leaf (cellSaves.ts saveTimeBox) reads its rule
 * with the other two and writes it third, after the record and WHY, through the sheet's own two saves (saveHostCell, clearHostCell). Then
 * the registry's Calendar row and the Time kind's note.
 *
 * The rows are the time sheet's own (ledgerAnswer.ts taskLedgerAnswerOf over the shared stand-in client, liveStopFixture.ts), with one
 * hosted event put in its own table: a few made-up days at Port Lark in June 2031, read at 08:00 UTC on 2031-06-10 — years past the real
 * clock, which the box's own Save reads; the hosting rule opens an event only while its stop is still ahead. The requests are caught by a
 * stand-in fetch that answers only the method and route it is told of, the real one put back when each run ends. The box is drawn on the
 * server, and run the way eventBox01.test.ts runs it — that file's elementsIn, dispatcherHolder, mounted and settled, copied as they are —
 * its controls pressed by their own handlers. Every source is read through code() or comments(). No database, and no request leaves the
 * process. Made-up names only: Reedmouth Lanterns, Gull Point Kites, a lantern walk and a kite morning.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments, rejoin } from '../sourceText';
import { BLANK } from '../budget/format';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import {
  BOOK_WORDS, CLEAR_HOST_QUESTION, CLEAR_RECORD_WORDS, HOST_CHARGE_WORDS, HOST_COLUMNS, KEEP_WORDS, NO_HOST_PICK,
  boxTextOf, cellOpens, headWordOf, hostCellWrite, hostPickSet, hostPickText,
  type HostColumn, type HostPick, type LedgerEditingPlan,
} from '../operations/ledger';
import { HOST_MODES, HOST_WORDS, hostPersonalWords, spotsWords, startedWords } from '../operations/hostedEvents';
import { TOOL_REGISTRY } from '../toolRegistry';
import { KIND_FACTS } from '../calendar/chain';
import { timeTileId, timeTileRowOf, type TimeTileRow } from '../hub/mapTimeRows';
import {
  TIME_BOX_PARTS, TIME_SAVED_WORDS, TIME_SAVE_WORDS, timeBoxOpen, timeBoxWrites, timeHostOpen, timeHostOpened, timeHostPick, timeHostWrite,
  timeRestSavedWords,
} from '../hub/timeBox';
import { saveTimeBox, type TimeBoxHost, type TimeBoxSave } from '../../components/workbench/operations/ledger/cellSaves';
import TimeRowBox from '@/components/hub/TimeRowBox'; import { TimeGuestsDrawn } from '@/components/hub/TimeGuests'; // EVENTGUESTS-01 (2026-12-24): who answered an event, drawn under its fields — the box alone until then
import HostBox from '@/components/workbench/operations/ledger/HostBox';
import { labelClass } from '@/components/hub/EventDetailPanel';
import { BOX, PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';
import { OWNER, standIn, tablesOf, type Plan } from './liveStopFixture';

const RULES = 'src/lib/hub/timeBox.ts';
const BOX_FILE = 'src/components/hub/TimeRowBox.tsx';
const LEAF = 'src/components/workbench/operations/ledger/cellSaves.ts';
const REGISTRY = 'src/lib/toolRegistry.ts';
const CHAIN = 'src/lib/calendar/chain.ts';

Object.assign(globalThis, { React });
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

// ── THE SHEET: a few made-up days at Port Lark, read at 08:00 UTC on 2031-06-10 ──────────────────────────────────────────────

const TODAY = '2031-06-10';
const NOW = new Date(`${TODAY}T08:00:00.000Z`);
const LANTERN = 'Lantern Walk';
const KITE = 'Kite Morning';
const SUPPER = 'Client Supper';
const PIER = 'Pier Pass';
const CAB = 'Cab';
const LANTERN_WHY = 'the long jetty at dusk';
const LANTERN_INVITE = 'Bring a paper lantern';
const KITE_INVITE = 'Kites go up off the point at ten';
const KITE_WHY = 'the wide beach past the dunes';
const PLANS: readonly Plan[] = [
  // A stop that holds an event (below) — its vendor row holds its WHY.
  { id: 'lantern', kind: LANTERN, account: '9960', day: '2031-06-12', start: '19:00', minutes: 90, dollars: 5, vendor: { name: 'Reedmouth Lanterns', why: LANTERN_WHY } },
  // A stop that hosts none — its vendor row holds no WHY yet.
  { id: 'kite', kind: KITE, account: '9960', day: '2031-06-13', start: '10:00', minutes: 120, dollars: 3, vendor: { name: 'Gull Point Kites' } },
  // A row of the made-up shop's book.
  { id: 'supper', kind: SUPPER, account: '9500', entity: 'B', day: '2031-06-12', start: '20:00', minutes: 60, dollars: 40 },
  // A charge on its date — no START TIME.
  { id: 'pier-pass', kind: PIER, account: '9600', day: '2031-06-12', start: null, minutes: null, dollars: 4 },
  // A record joined to no plan of the owner's — the row an event can never be handed for.
  { id: 'cab', kind: CAB, account: '9600', entity: 'X', day: '2031-06-09', start: '21:00', minutes: 30, dollars: 8, record: { outcome: 'done', cents: 800 } },
];
/** The one hosted event, as its table holds it: the lantern walk's, on its plan's one line at that line's own instant (cards01.test.ts's way) — RSVP, four spots, its deadline the evening before, an invite, no guest. */
const EVENTS: readonly unknown[] = [
  { id: 'ev-lantern', routine_id: null, step_id: 'lantern-line', occurrence_at: new Date('2031-06-12T19:00:00.000Z'), mode: 'rsvp', spots: 4, rsvp_by: new Date('2031-06-11T18:00:00.000Z'), invite: LANTERN_INVITE, guests: [] },
];
/** The lantern walk's event as the box's pick — its deadline on the row's own clock (UTC). */
const LANTERN_PICK: HostPick = { mode: 'rsvp', spots: '4', rsvpBy: '2031-06-11T18:00', invite: LANTERN_INVITE };
/** An event typed for the kite morning: RSVP, six spots, a deadline the evening before, an invite. */
const KITE_PICK: HostPick = { mode: 'rsvp', spots: '6', rsvpBy: '2031-06-12T18:00', invite: KITE_INVITE };
/** What the hosting route is sent for KITE_PICK: the row's own address, then the event. */
const KITE_BODY = { kind: 'routine_line', id: 'kite-line', instant: '2031-06-13T10:00:00.000Z', mode: 'rsvp', spots: 6, rsvp_by: '2031-06-12T18:00:00.000Z', invite: KITE_INVITE };

type Answer = Awaited<ReturnType<typeof taskLedgerAnswerOf>>;
async function answerOf(): Promise<Answer> {
  const db = standIn({ ...tablesOf(PLANS), operations_hosted_events: EVENTS });
  const span = await allSpanAsked(db, OWNER, TODAY);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, NOW);
}
const ANSWER = answerOf();
type Found = Extract<TimeTileRow, { readonly found: true }>;
/** The row behind a kind's own tile. */
const foundOf = (a: Answer, kind: string): Found => {
  const rows = a.sheet.filter((r) => r.description === kind);
  assert.equal(rows.length, 1, `one row of ${kind}`);
  const time = timeTileRowOf(timeTileId(rows[0]), a.sheet, { recording: a.recording, editing: a.editing });
  if (time === undefined || !time.found) return assert.fail(`${kind}: found behind its own tile`);
  return time;
};
/** A row's plan entry — the row has one, or the test is wrong. */
const planOf = (t: Found): LedgerEditingPlan => {
  if (!t.editing.plan) return assert.fail(`${t.row.key}: a row with a plan`);
  return t.editing;
};
const openedOf = (t: Found) => timeHostOpened(t.row, t.recording, t.editing);
/** What the box hands the leaf of its own parts with WHY typed (timeBox.ts timeBoxWrites) — refused, the test's error. */
const whyTyped = (t: Found, why: string) => {
  const o = timeBoxOpen(t.row, t.recording, t.editing);
  const writes = timeBoxWrites(t.row, t.recording, o.box, { ...o.box, why }, o);
  if (!writes.ok) return assert.fail(`refused before the save: ${writes.words}`);
  return writes;
};
/** Nothing of the box's own parts to write. */
const NOTHING_ELSE = { record: null, why: null } as const;
const setOf = (pick: HostPick): TimeBoxHost => ({ clear: false, text: hostPickText(pick) });
const CLEAR: TimeBoxHost = { clear: true };

// ── THE STAND-IN FETCH ───────────────────────────────────────────────────────────────────────────────────────────────────────

interface Sent { readonly method: string; readonly url: string; readonly body: RequestInit['body'] }
interface Reply { readonly status: number; readonly body: Record<string, unknown> }
const ROUTE = '/api/operations/hosted-events';
const PLAN_VENDORS = '/api/operations/plan-vendors';
const OK: Reply = { status: 200, body: { ok: true } };
const REFUSED_WORDS = 'made-up refusal: the point is shut to kites that morning';
const REFUSED: Reply = { status: 409, body: { message: REFUSED_WORDS } };
const CLEAR_REFUSED_WORDS = 'made-up refusal: nothing is hosted at that address';
/**
 * A run with the stand-in fetch: each request kept as it was sent, in order, and answered by the reply told for its method and its route —
 * the url's path, before any query. A method and route no reply is told for is the test's error, thrown by name. The real fetch is put back
 * when the run ends.
 */
async function withFetch<T>(replies: Readonly<Record<string, Reply>>, run: (sent: readonly Sent[]) => Promise<T>): Promise<T> {
  const sent: Sent[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent.push({ method: String(init.method), url, body: init.body });
    const asked = `${String(init.method)} ${url.split('?')[0]}`;
    if (!(asked in replies)) throw new Error(`the stand-in fetch is told no reply for ${asked}`);
    const reply = replies[asked];
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  try {
    return await run(sent);
  } finally {
    globalThis.fetch = realFetch;
  }
}
/** The leaf's save, over the stand-in fetch: its answer, and every request it sent. */
const savedBy = (replies: Readonly<Record<string, Reply>>, save: () => Promise<TimeBoxSave>): Promise<{ readonly save: TimeBoxSave; readonly sent: readonly Sent[] }> =>
  withFetch(replies, async (sent) => ({ save: await save(), sent }));
const asked = (sent: readonly Sent[]): string[] => sent.map((s) => `${s.method} ${s.url.split('?')[0]}`);
const bodyOf = (s: Sent): unknown => JSON.parse(String(s.body));
/** A DELETE's query, read back. */
const queryOf = (s: Sent): Record<string, string> => Object.fromEntries(new URLSearchParams(s.url.slice(s.url.indexOf('?') + 1)));

// ── THE BOX, RUN (eventBox01.test.ts's own, copied as it is) ─────────────────────────────────────────────────────────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;

/** A component run as React runs it, as far as these two need (blog02.test.ts E5’s way, grown): its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first. */
function mounted<P>(component: (props: P) => React.ReactNode, props: P) {
  const states: unknown[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (): React.ReactNode => {
    let s = 0;
    let e = 0;
    const dispatcher = {
      useState: (initial: unknown) => {
        const at = s++;
        if (first) states[at] = initial;
        return [states[at], (next: unknown) => { states[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[at]) : next; }];
      },
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        const same = deps !== undefined && was.deps !== undefined && deps.length === was.deps.length && deps.every((d, i) => Object.is(d, (was.deps as readonly unknown[])[i]));
        if (!same) { was.deps = deps; was.run = run; }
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
  return { draw };
}
/** Let every pending answer land — the route's awaits and the Response bodies. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };

const only = (els: readonly El[], what: string): El => {
  assert.equal(els.length, 1, `one ${what}`);
  return els[0];
};
const marked = (tree: React.ReactNode, mark: string): El[] => elementsIn(tree).filter((el) => el.props[mark] !== undefined);
/** A control pressed by its own handler. */
function press(el: El, handler: string, ...args: readonly unknown[]): void {
  const run = el.props[handler];
  if (typeof run !== 'function') return assert.fail(`${handler} is no handler on ${String(el.type)}`);
  (run as (...a: readonly unknown[]) => unknown)(...args);
}
/** The box as the panel mounts it: TimeRowBox hands the row's card (it holds no state of its own), and the card is run. */
function runBox(time: Found, onSaved: () => void) {
  const card = TimeRowBox({ time, onSaved });
  if (!React.isValidElement(card) || typeof card.type !== 'function') return assert.fail('TimeRowBox hands its row’s card');
  return mounted(card.type as (props: Record<string, unknown>) => React.ReactNode, card.props as Record<string, unknown>);
}

const draw = (time: TimeTileRow): string => renderToStaticMarkup(React.createElement(TimeRowBox, { time, onSaved: () => undefined }));
/** The labels drawn, in order — each element in the panel's label look, and what it says. */
const labelsOf = (html: string): string[] => [...html.matchAll(new RegExp(`<(?:span|p) class="${labelClass}">([^<]*)</(?:span|p)>`, 'g'))].map((m) => m[1]);

// ── THE HOSTED PART, AS DRAWN ────────────────────────────────────────────────────────────────────────────────────────────────

/** The four fields' look, THE CHANGE's own: the day card's box, shut as the sheet's own fields are shut. */
const HOSTED = `${BOX} disabled:bg-bg-row disabled:text-text-faint disabled:cursor-not-allowed`;
/** The two answers to a clear, THE CHANGE's own look. */
const ANSWER_LOOK = 'ml-2 rounded-full border border-border px-2 py-0.5 text-xs text-text-muted hover:bg-bg-row disabled:opacity-50';
type Open = Readonly<Record<HostColumn, boolean>>;
const ALL_OPEN: Open = { host: true, spots: true, rsvpBy: true, invite: true };
const MODE_ALONE: Open = { host: true, spots: false, rsvpBy: false, invite: false };
const ALL_SHUT: Open = { host: false, spots: false, rsvpBy: false, invite: false };
const shutAttr = (open: boolean): string => (open ? '' : ' disabled=""');
/** The hosted part as the box draws it — a pick, which of its four fields are open, and the cell's refusal under them (none: no line). */
const hostedDrawn = (pick: HostPick, open: Open, refusal: string | null): string => {
  const options = (['', ...HOST_MODES] as const).map((mode) => `<option value="${mode}"${mode === pick.mode ? ' selected=""' : ''}>${mode === '' ? BLANK : HOST_WORDS[mode]}</option>`).join('');
  const label = (column: HostColumn): string => `<p class="${labelClass}">${esc(headWordOf(column))}</p>`;
  return `<div class="space-y-2 border-b border-border py-2" data-time-hosted="true"><div class="grid grid-cols-2 gap-3">`
    + `<div class="space-y-1">${label('host')}<select data-time-host="true" aria-label="${esc(headWordOf('host'))}" class="${HOSTED}"${shutAttr(open.host)}>${options}</select></div>`
    + `<div class="space-y-1">${label('spots')}<input type="text" inputMode="numeric" maxLength="3" data-time-spots="true" aria-label="${esc(headWordOf('spots'))}" class="${HOSTED}"${shutAttr(open.spots)} value="${esc(pick.spots)}"/></div></div>`
    + `<div class="space-y-1">${label('rsvpBy')}<input type="datetime-local" data-time-rsvp-by="true" aria-label="${esc(headWordOf('rsvpBy'))}" class="${HOSTED}"${shutAttr(open.rsvpBy)} value="${esc(pick.rsvpBy)}"/></div>`
    + `<div class="space-y-1">${label('invite')}<textarea data-time-invite="true" rows="2" aria-label="${esc(headWordOf('invite'))}" class="${HOSTED}"${shutAttr(open.invite)}>${esc(pick.invite)}</textarea></div>`
    + (refusal === null ? '' : `<p class="${STATE}" data-time-refusal="host">${esc(refusal)}</p>`)
    + '</div>';
};
/** Which of the four the sheet's own box draws open for a pick — HostBox.tsx, drawn on the server: each field by its own mark, shut where it is disabled. */
const hostBoxOpen = (pick: HostPick): Record<string, boolean> => {
  const html = renderToStaticMarkup(React.createElement(HostBox, { value: hostPickText(pick), onChange: () => undefined, at: 'host' }));
  const fields = [...html.matchAll(/<(?:select|input)\b[^>]*>/g)].map((m) => m[0]);
  assert.equal(fields.length, 4, 'the sheet’s own box draws four fields');
  return Object.fromEntries(fields.map((tag): [string, boolean] => {
    const at = /data-ledger-host-field="(\w+)"/.exec(tag);
    if (at === null) return assert.fail(`${tag}: no mark of the sheet’s box`);
    return [at[1], !tag.includes(' disabled=""')];
  }));
};

// ── V1 · IT OPENS AS ITS CELL OPENS ──────────────────────────────────────────────────────────────────────────────────────────

test('V1 it opens as its cell opens: timeHostOpened is the cell’s box text (boxTextOf) and its refusal (cellOpens), for every row; the event held, as ONE text, its pick; none held, the blank pick; a Business row, a charge and a record with no plan, each refused in the sheet’s own words; timeHostPick reads the text back, and a text the box does not write is thrown by name', async () => {
  const a = await ANSWER;
  assert.deepEqual(a.sheet.map((r) => r.description).sort(), [CAB, SUPPER, KITE, LANTERN, PIER], 'the five made-up rows');
  for (const row of a.sheet) {
    const t = foundOf(a, row.description);
    assert.deepEqual(openedOf(t), { text: boxTextOf(t.row, 'host', t.editing), refusal: cellOpens('host', t.row, t.recording, t.editing).refusal }, `${row.description}: its cell’s box text and refusal`);
  }
  assert.deepEqual(openedOf(foundOf(a, LANTERN)), { text: hostPickText(LANTERN_PICK), refusal: null }, 'the event held, as ONE text');
  assert.equal(hostPickText(LANTERN_PICK), '{"mode":"rsvp","spots":"4","rsvpBy":"2031-06-11T18:00","invite":"Bring a paper lantern"}');
  assert.deepEqual(openedOf(foundOf(a, KITE)), { text: hostPickText(NO_HOST_PICK), refusal: null }, 'none held: the blank pick');
  assert.deepEqual(openedOf(foundOf(a, SUPPER)), { text: hostPickText(NO_HOST_PICK), refusal: hostPersonalWords(BOOK_WORDS.personal) }, 'a Business row: refused in the sheet’s words');
  assert.equal(hostPersonalWords(BOOK_WORDS.personal), 'only a Personal row is hosted');
  assert.deepEqual(openedOf(foundOf(a, PIER)), { text: hostPickText(NO_HOST_PICK), refusal: HOST_CHARGE_WORDS }, 'a charge: refused in the sheet’s words');
  assert.equal(HOST_CHARGE_WORDS, `a charge hosts no event — give it a ${headWordOf('start')} first`);
  const cab = foundOf(a, CAB);
  if (cab.editing.plan) return assert.fail('the cab’s record is joined to no plan');
  assert.deepEqual(openedOf(cab), { text: hostPickText(NO_HOST_PICK), refusal: cab.editing.words }, 'a record with no plan: the sheet’s sentence for it');
  assert.deepEqual(timeHostPick(hostPickText(LANTERN_PICK)), LANTERN_PICK, 'the text, read back');
  assert.deepEqual(timeHostPick(hostPickText(NO_HOST_PICK)), NO_HOST_PICK);
  for (const text of ['', LANTERN, '{}', '{"mode":"party","spots":"","rsvpBy":"","invite":""}', ` ${hostPickText(NO_HOST_PICK)}`]) {
    assert.throws(() => timeHostPick(text), { message: `timeBox: the hosted event's box holds ${JSON.stringify(text)} — no text the sheet's box writes` }, `${JSON.stringify(text)}: thrown by name, never read as a pick`);
  }
});

// ── V2 · ITS FIELDS, BY THE SHEET'S RULE FOR A MODE ──────────────────────────────────────────────────────────────────────────

test('V2 its fields are open by the sheet’s rule for a mode: under none and under each of the four modes, timeHostOpen is what the sheet’s own box (HostBox.tsx, drawn on the server) draws open or shut for that pick; the rule is read once (hostPickSet), and no mode is named in the rules', () => {
  for (const mode of ['', ...HOST_MODES] as const) {
    const pick = hostPickSet(KITE_PICK, mode);
    assert.deepEqual(timeHostOpen(pick), hostBoxOpen(pick), `${mode === '' ? BLANK : HOST_WORDS[mode]}: as the sheet’s own box draws it`);
  }
  assert.ok(Object.values(hostBoxOpen(NO_HOST_PICK)).includes(false), 'with nothing hosted the sheet’s box shuts a field — the comparison is not empty');
  const rules = code(RULES);
  const from = rules.indexOf('export function timeHostOpen(pick: HostPick): Readonly<Record<HostColumn, boolean>> {');
  assert.ok(from > 0, 'timeHostOpen, read');
  assert.equal(count(rules.slice(from, rules.indexOf('\n}\n', from)), 'hostPickSet('), 1, 'it asks the sheet’s rule for a mode');
  assert.equal(count(rules, 'hostPickSet('), 1, 'the rule is read once');
  assert.doesNotMatch(rules, /['"`](?:idea|open|rsvp|apply)['"`]/, 'no mode is named in the rules');
  assert.equal(rules.includes('HOST_MODES') || rules.includes('HOST_WORDS'), false, 'nor the list of them');
});

// ── V3 · WHAT SAVE WRITES OF IT ──────────────────────────────────────────────────────────────────────────────────────────────

test('V3 what Save writes of it (timeHostWrite): nothing typed, the same number typed another way, the same invite with its spaces doubled and a line broken — nothing; a shut part — nothing, whatever is typed, even a clear; a changed field, or a mode on a row that hosts none — the text as typed, its spaces as typed; none on a row that holds an event — a clear; none on a row that hosts none — nothing; a text that is no pick — thrown by name', async () => {
  const a = await ANSWER;
  const lantern = foundOf(a, LANTERN);
  const kite = foundOf(a, KITE);
  const lo = openedOf(lantern);
  const ko = openedOf(kite);
  const writeOf = (t: Found, typed: string) => { const o = openedOf(t); return timeHostWrite(t.row, o.text, typed, o.refusal); };
  assert.equal(writeOf(lantern, lo.text), null, 'nothing typed: nothing');
  assert.equal(writeOf(kite, ko.text), null);
  assert.equal(writeOf(lantern, hostPickText({ ...LANTERN_PICK, spots: '04' })), null, 'the same number typed another way');
  assert.equal(writeOf(lantern, hostPickText({ ...LANTERN_PICK, invite: ' Bring  a paper\nlantern ' })), null, 'the same invite, its spaces doubled and a line broken');
  const shut = openedOf(foundOf(a, SUPPER)).refusal;
  assert.equal(shut, hostPersonalWords(BOOK_WORDS.personal), 'the sheet’s refusal, handed');
  for (const typed of [hostPickText({ ...LANTERN_PICK, spots: '9' }), hostPickText(NO_HOST_PICK), hostPickText(KITE_PICK)]) {
    assert.equal(timeHostWrite(lantern.row, lo.text, typed, shut), null, `a shut part: nothing, whatever is typed — ${typed}`);
  }
  const supper = foundOf(a, SUPPER);
  assert.equal(writeOf(supper, hostPickText(KITE_PICK)), null, 'the Business row: nothing');
  const changed = hostPickText({ ...LANTERN_PICK, spots: '5', invite: `${LANTERN_INVITE}  and  a coat` });
  assert.deepEqual(writeOf(lantern, changed), { clear: false, text: changed }, 'a changed field: the text as typed, its spaces as typed');
  const spaced = hostPickText({ ...LANTERN_PICK, spots: ' 4' });
  assert.deepEqual(writeOf(lantern, spaced), { clear: false, text: spaced }, 'a space typed before the number is a change');
  assert.deepEqual(hostCellWrite(lantern.row, planOf(lantern), spaced, NOW), { ok: false, words: spotsWords(' 4') }, 'and the rule refuses it when it is saved');
  const open = hostPickText({ mode: 'open', spots: '', rsvpBy: '', invite: `  ${KITE_INVITE}  ` });
  assert.deepEqual(writeOf(kite, open), { clear: false, text: open }, 'a mode on a row that hosts none: the text as typed, its spaces as typed');
  assert.deepEqual(writeOf(kite, hostPickText(KITE_PICK)), { clear: false, text: hostPickText(KITE_PICK) });
  assert.deepEqual(writeOf(lantern, hostPickText(NO_HOST_PICK)), { clear: true }, 'none on a row that holds an event: a clear');
  assert.equal(writeOf(kite, hostPickText(NO_HOST_PICK)), null, 'none on a row that hosts none: nothing');
  for (const [opened, typed, text] of [[ko.text, 'rsvp', 'rsvp'], ['{}', ko.text, '{}']] as const) {
    assert.throws(() => timeHostWrite(kite.row, opened, typed, null), { message: `timeBox: the hosted event's box holds ${JSON.stringify(text)} — no text the sheet's box writes` }, `${text}: thrown by name`);
  }
});

// ── V4 · THE LEAF, OVER THE STAND-IN FETCH ───────────────────────────────────────────────────────────────────────────────────

test('V4 the leaf (cellSaves.ts saveTimeBox), over the stand-in fetch: with no event handed — five arguments, or null — nothing of one is read or sent; a set, one POST whose body is the one the sheet’s own rule builds for the row; a clear, one DELETE with the row’s address in its query, all three; after WHY’s write, third; its rule read before anything is sent — letters in Capacity beside a good WHY, and a stop the handed clock finds begun, each refused in the rule’s words, WHY not sent; a route’s refusal in its own words, restSaved false alone and true after WHY; a refused clear; an event handed for a row with no plan, thrown by name, nothing sent', async () => {
  const a = await ANSWER;
  const lantern = foundOf(a, LANTERN);
  const kite = foundOf(a, KITE);
  const cab = foundOf(a, CAB);
  const why = whyTyped(kite, KITE_WHY);
  assert.equal(why.why, KITE_WHY, 'WHY typed, and open on the kite morning');
  const begun = new Date('2031-06-13T10:30:00.000Z');
  const both = { [`POST ${PLAN_VENDORS}`]: OK, [`POST ${ROUTE}`]: OK };
  // No event handed: nothing of one read — a row with no plan, and a stop the clock finds begun, are no refusal — and nothing sent.
  for (const [label, save] of [
    ['five arguments', () => saveTimeBox(kite.row, kite.recording, kite.editing, why, NOW)],
    ['null', () => saveTimeBox(kite.row, kite.recording, kite.editing, why, NOW, null)],
    ['five arguments, the stop begun', () => saveTimeBox(kite.row, kite.recording, kite.editing, why, begun)],
  ] as const) {
    const r = await savedBy(both, save);
    assert.deepEqual([r.save, asked(r.sent)], [{ ok: true }, [`POST ${PLAN_VENDORS}`]], `${label}: WHY alone`);
  }
  for (const save of [() => saveTimeBox(cab.row, cab.recording, cab.editing, NOTHING_ELSE, NOW), () => saveTimeBox(cab.row, cab.recording, cab.editing, NOTHING_ELSE, NOW, null)]) {
    const r = await savedBy({}, save);
    assert.deepEqual([r.save, r.sent], [{ ok: true }, []], 'a row with no plan, no event handed: nothing read, nothing sent');
  }
  // A set: one POST, the body the sheet's own rule builds for the row.
  const set = await savedBy({ [`POST ${ROUTE}`]: OK }, () => saveTimeBox(kite.row, kite.recording, kite.editing, NOTHING_ELSE, NOW, setOf(KITE_PICK)));
  assert.deepEqual([set.save, asked(set.sent)], [{ ok: true }, [`POST ${ROUTE}`]], 'one POST');
  const built = hostCellWrite(kite.row, planOf(kite), hostPickText(KITE_PICK), NOW);
  if (!built.ok) return assert.fail(`the sheet’s rule refused the kite morning’s event: ${built.words}`);
  assert.deepEqual(bodyOf(set.sent[0]), built.body, 'the body the sheet’s own rule builds');
  assert.deepEqual(built.body, KITE_BODY, 'the row’s own address, then the event');
  // A clear: one DELETE, the row's address in its query, all three.
  const clear = await savedBy({ [`DELETE ${ROUTE}`]: OK }, () => saveTimeBox(lantern.row, lantern.recording, lantern.editing, NOTHING_ELSE, NOW, CLEAR));
  assert.deepEqual([clear.save, asked(clear.sent)], [{ ok: true }, [`DELETE ${ROUTE}`]], 'one DELETE');
  assert.deepEqual(queryOf(clear.sent[0]), { kind: lantern.row.address.kind, id: lantern.row.address.id, instant: lantern.row.address.instant }, 'the row’s own address, all three');
  assert.deepEqual(lantern.row.address, { kind: 'routine_line', id: 'lantern-line', instant: '2031-06-12T19:00:00.000Z' });
  assert.equal(clear.sent[0].body, undefined, 'a clear sends no body');
  // After WHY's write, third.
  const third = await savedBy(both, () => saveTimeBox(kite.row, kite.recording, kite.editing, why, NOW, setOf(KITE_PICK)));
  assert.deepEqual([third.save, asked(third.sent)], [{ ok: true }, [`POST ${PLAN_VENDORS}`, `POST ${ROUTE}`]], 'WHY, then the event');
  assert.deepEqual(bodyOf(third.sent[1]), KITE_BODY);
  // Its rule read before anything is sent: refused in its words, WHY not sent.
  const letters = await savedBy(both, () => saveTimeBox(kite.row, kite.recording, kite.editing, why, NOW, setOf({ ...KITE_PICK, spots: 'six' })));
  assert.deepEqual([letters.save, letters.sent], [{ ok: false, words: spotsWords('six'), restSaved: false }, []], 'letters in Capacity: the rule’s words, nothing sent');
  const started = await savedBy(both, () => saveTimeBox(kite.row, kite.recording, kite.editing, why, begun, setOf(KITE_PICK)));
  assert.deepEqual([started.save, started.sent], [{ ok: false, words: startedWords(new Date(KITE_BODY.instant)), restSaved: false }, []], 'a stop begun by the clock handed in: the rule’s words, nothing sent');
  // A route's refusal, in its own words.
  const alone = await savedBy({ [`POST ${ROUTE}`]: REFUSED }, () => saveTimeBox(kite.row, kite.recording, kite.editing, NOTHING_ELSE, NOW, setOf(KITE_PICK)));
  assert.deepEqual([alone.save, asked(alone.sent)], [{ ok: false, words: REFUSED_WORDS, restSaved: false }, [`POST ${ROUTE}`]], 'alone: nothing else was written');
  const afterWhy = await savedBy({ [`POST ${PLAN_VENDORS}`]: OK, [`POST ${ROUTE}`]: REFUSED }, () => saveTimeBox(kite.row, kite.recording, kite.editing, why, NOW, setOf(KITE_PICK)));
  assert.deepEqual([afterWhy.save, asked(afterWhy.sent)], [{ ok: false, words: REFUSED_WORDS, restSaved: true }, [`POST ${PLAN_VENDORS}`, `POST ${ROUTE}`]], 'after WHY: the rest was written');
  const refusedClear = await savedBy({ [`DELETE ${ROUTE}`]: { status: 404, body: { error: CLEAR_REFUSED_WORDS } } }, () => saveTimeBox(lantern.row, lantern.recording, lantern.editing, NOTHING_ELSE, NOW, CLEAR));
  assert.deepEqual([refusedClear.save, asked(refusedClear.sent)], [{ ok: false, words: CLEAR_REFUSED_WORDS, restSaved: false }, [`DELETE ${ROUTE}`]], 'a refused clear, in the route’s words');
  // An event handed for a row with no plan: the caller's error, thrown by name; nothing sent.
  for (const host of [setOf(KITE_PICK), CLEAR]) {
    await withFetch({}, async (sent) => {
      await assert.rejects(saveTimeBox(cab.row, cab.recording, cab.editing, NOTHING_ELSE, NOW, host), { message: `cellSaves: a hosted event is handed for ${cab.row.key}, and the row has no plan to host one` });
      assert.deepEqual(sent, [], 'nothing sent');
    });
  }
});

// ── V5 · THE LEAF, BY ITS CONTENT ────────────────────────────────────────────────────────────────────────────────────────────

test('V5 the leaf, by its content: the sixth argument, null unless handed; TimeBoxHost; TimeBoxSave with restSaved, and `recordSaved` typed nowhere in its code; saveTimeBox’s lines in order — the three rules, the three refusals, the record, WHY, the event; timeHostRead’s three lines; each of the two writers still called in one place; the box’s block where it stood', () => {
  const leaf = code(LEAF);
  assert.ok(leaf.includes('export async function saveTimeBox(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing, writes: TimeBoxWrite, now: Date, host: TimeBoxHost | null = null): Promise<TimeBoxSave> {'), 'the sixth argument, null unless handed');
  assert.ok(leaf.includes('export type TimeBoxHost = { readonly clear: true } | { readonly clear: false; readonly text: string };'), 'TimeBoxHost');
  assert.ok(leaf.includes('export type TimeBoxSave = { readonly ok: true } | { readonly ok: false; readonly words: string; readonly restSaved: boolean };'), 'TimeBoxSave, with restSaved');
  assert.equal(leaf.includes('recordSaved'), false, '`recordSaved` typed nowhere in its code');
  const from = leaf.indexOf('export async function saveTimeBox(');
  const lines = leaf.slice(from, leaf.indexOf('\n}\n', from)).split('\n').map((line) => line.trim());
  const inOrder = [
    'const record = writes.record === null ? null : timeRecordRead(row, recording, writes.record, now);',
    'const why = writes.why === null ? null : timeWhyRead(row, editing, writes.why);',
    'const event = host === null ? null : timeHostRead(row, editing, host, now);',
    'if (record !== null && !record.ok) return { ok: false, words: record.words, restSaved: false };',
    'if (why !== null && !why.ok) return { ok: false, words: why.words, restSaved: false };',
    'if (event !== null && !event.ok) return { ok: false, words: event.words, restSaved: false };',
    'if (record !== null) {',
    'if (why !== null) {',
    'if (event !== null) {',
    'const saved = event.text === null ? await clearHostCell(row) : await saveHostCell(row, event.editing, event.text, now);',
    'if (!saved.ok) return { ok: false, words: saved.words, restSaved: record !== null || why !== null };',
    'return { ok: true };',
  ];
  for (const line of inOrder) assert.equal(lines.filter((l) => l === line).length, 1, `saveTimeBox holds once: ${line}`);
  const at = inOrder.map((line) => lines.indexOf(line));
  assert.deepEqual(at, [...at].sort((x, y) => x - y), 'the three rules, the three refusals, the record, WHY, the event — in that order');
  const read = leaf.indexOf('function timeHostRead(row: LedgerSheetRow, editing: LedgerEditing, host: TimeBoxHost, now: Date): TimeHostRead {');
  assert.ok(read > 0 && read < from, 'timeHostRead, before saveTimeBox');
  const readLines = leaf.slice(read, leaf.indexOf('\n}\n', read)).split('\n').map((line) => line.trim());
  const three = [
    'if (!editing.plan) throw new Error(`cellSaves: a hosted event is handed for ${row.key}, and the row has no plan to host one`);',
    'if (host.clear) return { ok: true, editing, text: null };',
    'const read = hostCellWrite(row, editing, host.text, now);',
  ];
  const readAt = three.map((line) => readLines.indexOf(line));
  assert.ok(readAt.every((n) => n > 0), 'timeHostRead’s three lines: the row with no plan thrown, a clear reading no rule, the sheet’s rule with the clock handed in');
  assert.deepEqual(readAt, [...readAt].sort((x, y) => x - y), 'in that order');
  assert.equal(count(leaf, 'setHostedEvent('), 1, 'setHostedEvent, called in one place');
  assert.equal(count(leaf, 'clearHostedEvent('), 1, 'clearHostedEvent, called in one place');
  const all = whole(LEAF).split('\n');
  assert.ok(all[205].startsWith("// ── CAL-EDIT (2026-12-07): A TIME ROW'S BOX ON THE CALENDAR ──"), 'the box’s block opens on :206, where it stood');
  assert.ok(all[212].includes('`restSaved` saying whether anything was already written'), 'its note names restSaved (:213)');
  assert.ok(all[214].startsWith("// EVENTRSVP-01 (2026-12-24): AND THE ROW'S HOSTED EVENT, THIRD."), 'and says the event, dated (:215)');
});

// ── V6 · THE BOX, DRAWN ──────────────────────────────────────────────────────────────────────────────────────────────────────

test('V6 the box drawn: its labels the box’s six, then HOST_COLUMNS’ four, each its column’s head word; a row that holds an event opens filled; a row that hosts none, Access Type alone open; a Business row, a charge and a record with no plan, all four fields shut over the sheet’s own refusal; the choice none, then the four modes; Save shut with nothing changed; nothing asked; no placeholder', async () => { // EVENTGUESTS-01 (2026-12-24): on the row that holds an event, Going after them, over who answered it
  const a = await ANSWER;
  for (const kind of [LANTERN, KITE, SUPPER, PIER, CAB]) {
    const html = draw(foundOf(a, kind));
    assert.deepEqual(labelsOf(html), [...[...TIME_BOX_PARTS, ...HOST_COLUMNS].map(headWordOf), ...(kind === LANTERN ? ['Going'] : [])], `${kind}: the labels drawn, in order`); // EVENTGUESTS-01 (2026-12-24): and Going after the ten, on the row that holds an event — the ten alone, on every row, until then
    assert.ok(html.indexOf('data-time-actual') < html.indexOf('data-time-hosted') && html.indexOf('data-time-hosted') < html.indexOf('data-time-save'), `${kind}: after Actual Cost, before Save`);
    assert.ok(html.includes(`<button type="button" data-time-save="true" class="${PUBLISH_BUTTON}" disabled="">${TIME_SAVE_WORDS}</button>`), `${kind}: Save shut with nothing changed`);
    assert.equal(html.includes('data-time-clear'), false, `${kind}: nothing asked`);
    assert.equal(html.includes('placeholder='), false, `${kind}: no placeholder`);
    assert.deepEqual([...html.matchAll(/<option value="([^"]*)"(?: selected="")?>([^<]*)<\/option>/g)].map((m) => [m[1], m[2]]), [['', BLANK], ...HOST_MODES.map((mode) => [mode, HOST_WORDS[mode]])], `${kind}: the choice — none, then the four modes`);
  }
  assert.ok(draw(foundOf(a, LANTERN)).includes(`${hostedDrawn(LANTERN_PICK, ALL_OPEN, null).slice(0, -'</div>'.length)}${renderToStaticMarkup(React.createElement(TimeGuestsDrawn, { spots: 4, going: 0, answer: null }))}</div>`), 'a row that holds an event opens filled, all four open — and who answered it under them, not read yet'); // EVENTGUESTS-01 (2026-12-24): and TimeGuests' drawn part, last in the hosted part — the four fields alone until then
  assert.ok(draw(foundOf(a, KITE)).includes(hostedDrawn(NO_HOST_PICK, MODE_ALONE, null)), 'a row that hosts none: Access Type open, the other three shut');
  const cab = foundOf(a, CAB);
  if (cab.editing.plan) return assert.fail('the cab’s record is joined to no plan');
  for (const [kind, refusal] of [[SUPPER, hostPersonalWords(BOOK_WORDS.personal)], [PIER, HOST_CHARGE_WORDS], [CAB, cab.editing.words]] as const) {
    const html = draw(foundOf(a, kind));
    assert.ok(html.includes(hostedDrawn(NO_HOST_PICK, ALL_SHUT, refusal)), `${kind}: all four shut, the sheet’s refusal under them`);
    assert.equal(count(html, 'data-time-refusal="host"'), 1, `${kind}: the refusal drawn once`);
  }
  for (const kind of [LANTERN, KITE]) assert.equal(count(draw(foundOf(a, kind)), 'data-time-refusal="host"'), 0, `${kind}: no refusal`);
});

// ── V7 · THE BOX, RUN ────────────────────────────────────────────────────────────────────────────────────────────────────────

const HOST_MARKS = ['data-time-host', 'data-time-spots', 'data-time-rsvp-by', 'data-time-invite'] as const;
/** A run of the box, read: a field by its mark, the four fields' values and which are shut, Save, the line under it and the question. */
const readerOf = (tree: () => React.ReactNode) => {
  const field = (mark: string): El => only(marked(tree(), mark), mark);
  return {
    field,
    values: (): unknown[] => HOST_MARKS.map((mark) => field(mark).props.value),
    shut: (): unknown[] => HOST_MARKS.map((mark) => field(mark).props.disabled),
    saveShut: (): unknown => field('data-time-save').props.disabled,
    said: (): unknown[][] => marked(tree(), 'data-time-said').map((el) => [el.props.className, el.props.children]),
    question: (): El[] => marked(tree(), 'data-time-clear'),
  };
};

test('V7 the box run, over the stand-in fetch: on a row that hosts none, Open opens the invite, RSVP all three, Idea empties both limits by the sheet’s rule and keeps the invite, and Save sends one POST — the row’s own address and the event as typed — says Saved and tells the calendar once; a mode the box does not offer, thrown by name; on a row that holds an event, none then Save draws the sheet’s question and its two answers and sends nothing; keep puts the event back, nothing left to save; any edit takes the question away; clear sends one DELETE at the row’s own address, Saved; a route’s refusal said in its words — alone, nothing saved; after WHY, the rest saved and the calendar told', async () => {
  const a = await ANSWER;
  const kite = foundOf(a, KITE);
  const lantern = foundOf(a, LANTERN);
  // A row that hosts none.
  await withFetch({ [`POST ${ROUTE}`]: OK }, async (sent) => {
    const told = { saved: 0 };
    const box = runBox(kite, () => { told.saved += 1; });
    let tree = box.draw();
    const r = readerOf(() => tree);
    const pick = (value: string): void => { press(r.field('data-time-host'), 'onChange', { target: { value } }); tree = box.draw(); };
    const typeIn = (mark: string, value: string): void => { press(r.field(mark), 'onChange', { target: { value } }); tree = box.draw(); };
    assert.deepEqual([r.values(), r.shut(), r.saveShut()], [['', '', '', ''], [false, true, true, true], true], 'it opens: Access Type alone open, Save shut');
    pick('open');
    assert.deepEqual([r.values(), r.shut(), r.saveShut()], [['open', '', '', ''], [false, true, true, false], false], 'Open opens the invite — and Save');
    pick('rsvp');
    assert.deepEqual(r.shut(), [false, false, false, false], 'RSVP opens all three');
    typeIn('data-time-spots', '6');
    typeIn('data-time-rsvp-by', KITE_PICK.rsvpBy);
    typeIn('data-time-invite', KITE_INVITE);
    assert.deepEqual(r.values(), ['rsvp', '6', KITE_PICK.rsvpBy, KITE_INVITE], 'each field as typed');
    pick('idea');
    assert.deepEqual([r.values(), r.shut()], [['idea', '', '', KITE_INVITE], [false, true, true, false]], 'Idea empties both limits and keeps the invite');
    assert.deepEqual(hostPickSet(KITE_PICK, 'idea'), { mode: 'idea', spots: '', rsvpBy: '', invite: KITE_INVITE }, 'by the sheet’s rule');
    pick('rsvp');
    typeIn('data-time-spots', '6');
    typeIn('data-time-rsvp-by', KITE_PICK.rsvpBy);
    press(r.field('data-time-save'), 'onClick'); tree = box.draw();
    assert.equal(r.saveShut(), true, 'Save shut while its request is out');
    await settled(); tree = box.draw();
    assert.deepEqual(asked(sent), [`POST ${ROUTE}`], 'one request');
    assert.deepEqual(bodyOf(sent[0]), KITE_BODY, 'the row’s own address and the event as typed');
    assert.deepEqual([r.said(), told.saved, r.question()], [[[STATE, TIME_SAVED_WORDS]], 1, []], 'Saved; the calendar told once; nothing asked');
    assert.throws(() => pick('party'), { message: 'TimeRowBox: "party" is no mode the box offers' }, 'a mode the box does not offer: thrown by name');
  });
  // A row that holds an event.
  await withFetch({ [`DELETE ${ROUTE}`]: OK }, async (sent) => {
    const told = { saved: 0 };
    const box = runBox(lantern, () => { told.saved += 1; });
    let tree = box.draw();
    const r = readerOf(() => tree);
    const pick = (value: string): void => { press(r.field('data-time-host'), 'onChange', { target: { value } }); tree = box.draw(); };
    const save = async (): Promise<void> => { press(r.field('data-time-save'), 'onClick'); tree = box.draw(); await settled(); tree = box.draw(); };
    const held = [LANTERN_PICK.mode, LANTERN_PICK.spots, LANTERN_PICK.rsvpBy, LANTERN_PICK.invite];
    assert.deepEqual([r.values(), r.shut(), r.saveShut(), r.question()], [held, [false, false, false, false], true, []], 'it opens filled; Save shut; nothing asked');
    pick('');
    assert.deepEqual([r.values(), r.shut(), r.saveShut()], [['', '', '', ''], [false, true, true, true], false], 'none: the blank pick, and Save opens');
    await save();
    const question = only(r.question(), 'the question');
    assert.deepEqual([question.props.className, question.props.role, elementsIn(question.props.children as React.ReactNode).length], [SAID, 'alert', 2], 'asked under Save, as the line is');
    assert.equal((question.props.children as readonly unknown[])[0], CLEAR_HOST_QUESTION, 'the sheet’s own question');
    const yes = only(marked(tree, 'data-time-clear-yes'), 'clear');
    const keep = only(marked(tree, 'data-time-clear-keep'), 'keep');
    assert.deepEqual([yes.props.children, yes.props.className, keep.props.children, keep.props.className], [CLEAR_RECORD_WORDS, ANSWER_LOOK, KEEP_WORDS, ANSWER_LOOK], 'its two answers, the sheet’s words');
    assert.deepEqual([sent, told.saved], [[], 0], 'nothing sent until it is answered');
    press(keep, 'onClick'); tree = box.draw();
    assert.deepEqual([r.values(), r.saveShut(), r.question()], [held, true, []], 'keep puts the event back: nothing left to save, nothing asked');
    pick('');
    await save();
    assert.equal(r.question().length, 1, 'asked again');
    press(r.field('data-time-why'), 'onChange', { target: { value: `${LANTERN_WHY} at low tide` } }); tree = box.draw();
    assert.deepEqual(r.question(), [], 'an edit of Purpose takes the question away');
    press(r.field('data-time-why'), 'onChange', { target: { value: LANTERN_WHY } }); tree = box.draw();
    await save();
    assert.equal(r.question().length, 1, 'asked again');
    pick('open');
    assert.deepEqual(r.question(), [], 'an edit of the event takes it away');
    pick('');
    await save();
    press(only(marked(tree, 'data-time-clear-yes'), 'clear'), 'onClick'); tree = box.draw();
    assert.deepEqual(r.question(), [], 'answered: the question gone');
    await settled(); tree = box.draw();
    assert.deepEqual(asked(sent), [`DELETE ${ROUTE}`], 'one DELETE');
    assert.deepEqual(queryOf(sent[0]), { kind: 'routine_line', id: 'lantern-line', instant: '2031-06-12T19:00:00.000Z' }, 'at the row’s own address');
    assert.deepEqual([r.said(), told.saved, r.question()], [[[STATE, TIME_SAVED_WORDS]], 1, []], 'Saved; the calendar told once');
  });
  // A route's refusal: alone, then after WHY.
  await withFetch({ [`POST ${PLAN_VENDORS}`]: OK, [`POST ${ROUTE}`]: REFUSED }, async (sent) => {
    const told = { saved: 0 };
    const box = runBox(kite, () => { told.saved += 1; });
    let tree = box.draw();
    const r = readerOf(() => tree);
    const save = async (): Promise<void> => { press(r.field('data-time-save'), 'onClick'); tree = box.draw(); await settled(); tree = box.draw(); };
    press(r.field('data-time-host'), 'onChange', { target: { value: 'open' } }); tree = box.draw();
    press(r.field('data-time-invite'), 'onChange', { target: { value: KITE_INVITE } }); tree = box.draw();
    await save();
    assert.deepEqual([asked(sent), r.said(), told.saved], [[`POST ${ROUTE}`], [[SAID, REFUSED_WORDS]], 0], 'alone: the route’s words, nothing saved, the calendar not told');
    press(r.field('data-time-why'), 'onChange', { target: { value: KITE_WHY } }); tree = box.draw();
    assert.deepEqual(r.said(), [], 'an edit clears the line');
    await save();
    assert.deepEqual(asked(sent), [`POST ${ROUTE}`, `POST ${PLAN_VENDORS}`, `POST ${ROUTE}`], 'WHY, then the event');
    assert.deepEqual([r.said(), told.saved], [[[SAID, timeRestSavedWords(REFUSED_WORDS)]], 1], 'after WHY: the rest was saved, and the calendar told');
  });
});

// ── V8 · WHAT IT MAY NOT DO, THE REGISTRY AND THE NOTES ──────────────────────────────────────────────────────────────────────

/** The registry's dated sentence, at the end of the note above Calendar's row (:172) — THE CHANGE's own words. */
const REGISTRY_SENTENCE = "EVENTRSVP-01 (Alex, 2026-12-24): THE OPENED EVENT HOLDS ITS ROW'S HOSTED EVENT — after Actual Cost the box draws Access Type, Capacity, RSVP Deadline and Invitation Text under the time table's titles, and Save sets the event whole, or clears it once asked, in the same call of cellSaves.ts saveTimeBox (src/components/hub/TimeRowBox.tsx and that line) — by the sheet's own rule for those four cells and through its own two saves, the requests the time sheet already sends; no route is new; the event is still Time's object — still the two beats, still PARTIAL.";
/** The Time kind's dated sentence, at the end of its note — THE CHANGE's own words, the apostrophe the file's own. */
const TIME_NOTE_SENTENCE = ' EVENTRSVP-01 (2026-12-24): its hosted event (Access Type, Capacity, RSVP Deadline, Invitation Text) is set and cleared from its panel too (TimeRowBox), by the sheet’s own rule and through its own two saves, as on the time sheet.';
/** The six parts of the box as main held them (its lines 82–132, between the card's opening and Save), by their hash. */
const SIX_PARTS_SHA = '7cbcb77aa6f0e9a314f38378ea6619f3d32dc26be7cd7433d9efacd4eb3554e7';

test('V8 what it may not do, the registry and the notes: the box and its rules send no request, name no route and store nothing; saveTimeBox called once, on the line the registry cites, the event handed sixth; ONE thing taken from the workbench; HostBox named nowhere in the box; the rules’ two imports and no clock; the box’s own six parts as they were; ten labels, none typed; Calendar PARTIAL with its two beats; :172’s dated sentence in it; :175 citing the line the call stands on, CAL-EDIT’s parenthesis whole, :73 cited nowhere, no path of the hosting route named; 761 lines; the Time kind’s note ending with its dated sentence; 495 lines; the two headers dated', () => { // EVENTEDIT-01 (2026-12-24): in it, EVENTEDIT-01’s sentence following — "at its end" until then
  const box = code(BOX_FILE);
  const rules = code(RULES);
  for (const [file, src] of [[BOX_FILE, box], [RULES, rules]] as const) {
    assert.doesNotMatch(src, /\bfetch\s*\(|\/api\//, `${file}: no request, no route`);
    assert.doesNotMatch(src, /localStorage|sessionStorage|document\.cookie|indexedDB/, `${file}: nothing stored`);
  }
  const lines = box.split('\n');
  const at = lines.findIndex((line) => line.includes('saveTimeBox(')) + 1;
  assert.equal(count(box, 'saveTimeBox('), 1, 'saveTimeBox, called once');
  assert.equal(at, 102, 'on :102');
  assert.equal(lines[at - 1], '    void saveTimeBox(row, recording, editing, writes, new Date(), hostWrite).then((saved) => {', 'the event handed sixth');
  assert.equal(count(box, 'saved.restSaved'), 2, 'restSaved read where recordSaved was');
  assert.equal(box.includes('recordSaved'), false);
  assert.ok(box.indexOf('  const save = (): void => {') < box.indexOf('  const press = (): void => {'), 'the asking, a function of its own after save');
  const workbench = [...box.matchAll(/^import\s+([\s\S]+?)\s+from\s+'([^']+)';$/gm)].filter((m) => m[2].includes('workbench')).map((m) => `${m[1].replace(/\s+/g, ' ')} from ${m[2]}`);
  assert.deepEqual(workbench, ["{ saveTimeBox } from @/components/workbench/operations/ledger/cellSaves"], 'ONE thing taken from the workbench');
  assert.equal(whole(BOX_FILE).includes('HostBox'), false, 'HostBox named nowhere in the box');
  assert.deepEqual([...rules.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['@/lib/operations/stopRecord', '@/lib/operations/ledger'], 'the rules’ two imports');
  assert.doesNotMatch(rules, /\bnew Date\b|\bDate\.now\b|from 'react'|\buse(?:State|Effect)\b|\bwindow\b|\bdocument\b/, 'the rules: no clock, no React, no browser');
  const all = whole(BOX_FILE).split('\n');
  const card = all.indexOf('    <div className={CARD} data-time-box>');
  const hosted = all.indexOf('      <div className={`space-y-2 ${PART}`} data-time-hosted>');
  assert.ok(card > 0 && hosted > card, 'the card and its hosted part, found');
  assert.deepEqual([hosted - card - 1, sha256(all.slice(card + 1, hosted).join('\n'))], [51, SIX_PARTS_SHA], 'the box’s own six parts, as they were');
  assert.equal(count(box, 'className={labelClass}>'), 10, 'ten labels');
  assert.deepEqual([...box.matchAll(/className=\{labelClass\}>\{headWordOf\('(\w+)'\)\}</g)].map((m) => m[1]), [...TIME_BOX_PARTS, ...HOST_COLUMNS], 'each its column’s head word, in order');
  for (const file of [BOX_FILE, RULES]) for (const column of HOST_COLUMNS) assert.equal(code(file).includes(headWordOf(column)), false, `${file}: ${headWordOf(column)} is not typed`);
  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  if (cal === undefined) return assert.fail('the Calendar row');
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true }, 'its two beats');
  const notes = comments(REGISTRY).split('\n');
  assert.ok(notes[171].includes(` ${REGISTRY_SENTENCE} `), ':172’s dated sentence, in it, a space after it'); // EVENTEDIT-01 (2026-12-24): at its end until then — EVENTEDIT-01’s sentence follows it
  assert.equal(count(whole(REGISTRY), REGISTRY_SENTENCE), 1);
  assert.ok(notes[174].includes(`src/components/hub/TimeRowBox.tsx:${at} (CAL-EDIT, 2026-12-07: a Time row's record — POST /api/operations/stops — and its WHY — POST /api/operations/plan-vendors — through cellSaves.ts saveTimeBox, by the time sheet's own rules) and, EVENTRSVP-01 (2026-12-24), its hosted event in that same call — set and cleared through the sheet's own two saves (the line was :73 until then)`), ':175 cites the line the call stands on, CAL-EDIT’s parenthesis whole');
  assert.equal(count(whole(REGISTRY), 'TimeRowBox.tsx:73'), 0, ':73 cited nowhere');
  assert.equal(whole(REGISTRY).includes('hosted-events'), false, 'the registry names no path of the hosting route');
  assert.equal(whole(REGISTRY).split('\n').length - 1, 761, '761 lines');
  const time = KIND_FACTS.find((f) => f.kind === 'routine');
  if (time === undefined) return assert.fail('the Time kind');
  assert.ok(time.note.endsWith(`(kind routine_line).${TIME_NOTE_SENTENCE}`), 'the Time kind’s note, ending with its dated sentence');
  assert.equal(time.note.includes('hosted-events'), false, 'it names no path of the hosting route');
  assert.equal(whole(CHAIN).split('\n').length - 1, 495, '495 lines');
  assert.ok(comments(BOX_FILE).split('\n')[15].includes(" EVENTRSVP-01 (2026-12-24): after Actual Cost it holds the row's hosted event — its four fields opened by the sheet's rules (timeHostOpened, timeHostOpen) and written in that same save (timeHostWrite), a clear asked first. "), 'the box’s header, dated (:16)'); // EVENTGUESTS-01 (2026-12-24): in the line, EVENTGUESTS-01’s sentence following — `endsWith`, at its end, until then
  assert.ok(comments(RULES).split('\n')[18].endsWith(" EVENTRSVP-01 (2026-12-24): the box holds the row's hosted event too — its four as the sheet's own box holds them, as ONE text, the pick; its rules stand at the end of this file."), 'the rules’ header, dated (:19)');
});
