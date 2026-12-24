/**
 * ADDEVENT-01 (2026-12-23) — "+ ADD EVENT" ON THE CALENDAR ADDS A ROW OF THE TIME SHEET.
 *
 * The calendar's form of a new Time row (src/components/hub/TimeRowForm.tsx) and its rules (src/lib/hub/addEvent.ts); the leaf it
 * writes through (src/components/workbench/operations/ledger/rowAdd.ts); the sheet's blank-row rule, said once more and pure
 * (src/lib/operations/newRow.ts); the grid's slot, the grid's file, the registry's row, the page's note and the one-off law's clause.
 *
 * The rule runs over made-up boxes with the clock handed in; its writers are stand-ins that say what they were handed. The leaf's
 * requests are caught by a stand-in fetch, put back when each run ends, as calEdit.test.ts sentBy puts it back. The form is drawn on
 * the server, and run the way bookname01.test.ts runs a page — that file's elementsIn, dispatcherHolder, mounted and settled, copied as
 * they are — its controls pressed by their own handlers, its tree read by its marks. Every source is read through code() or
 * comments(). No database, and no request leaves the process. Made-up books, vendors, accounts, places, tags, days and amounts only:
 * the books Fern House, Quay Studio, Reed Works and Sage Holdings; the vendors Tin Kettle Cafe, Lark Pier Walks, Gull Coast Ferries,
 * Wren Dock Tickets and Heron Boat Tickets; the account 6100; Port Lark on the Gull Coast of Wrenland.
 */
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments } from '../sourceText';
import {
  BOOK_WORDS, EMPTY_EXPENSE, EXPENSE_FIELDS, EXPENSE_STEPS, LOCATION_CLASSES, LOCATION_WORDS, NO_BOOK_WORDS, NO_LOCATION_WORDS, ONE_TIME_WORDS, RECURRING_WORDS,
  TAG_SAME_WORDS, TAG_STANDS_WORDS, VENDORS_LOADING_WORDS, expenseInput, oneOffBody, outcomeWords, recordBody, requiredWords, vendorBody, withNotTried, zoneWords,
  type ExpenseDraft, type ExpenseOutcome,
} from '../operations/ledger';
import { LEDGER_GROUPS } from '../operations/ledgerColumns';
import { vendorsUnreadWords, type PasteVendor } from '../operations/pasteRows';
import {
  BOOKS_NO_LIST_WORDS, BOOK_NOT_READ_WORDS, booksUnreadWords, readNewRow, rowBooksOf, runNewRow,
  type NewRowBook, type NewRowReady, type NewRowTyped, type NewRowVendors, type NewRowWriters,
} from '../operations/newRow';
import {
  ADD_EVENT_CANCEL_WORDS, ADD_EVENT_CLOSE_WORDS, ADD_EVENT_COLUMNS, ADD_EVENT_FIELD, ADD_EVENT_NOT_ADDED_WORDS, ADD_EVENT_OPEN_WORDS, ADD_EVENT_PART_ADDED_WORDS,
  ADD_EVENT_SAVE_WORDS, ADD_EVENT_TITLE, ADD_EVENT_WIDE, addEventGroups, addEventThrownWords, bookWordsOf, firstBookOf, partAdded, refusedColumnOf,
} from '../hub/addEvent';
import { TOOL_REGISTRY } from '../toolRegistry';
import { SECTION_HEADER } from '../ds';
import { addRow, readRowBooks, readRowVendors } from '../../components/workbench/operations/ledger/rowAdd';
import { readCellVendors } from '../../components/workbench/operations/ledger/cellSaves';
import CoaSelect from '@/components/workbench/operations/routines/CoaSelect';
import FrequencyBox from '@/components/workbench/operations/ledger/FrequencyBox';
import TimeRowForm from '@/components/hub/TimeRowForm';
import { INPUT, LABEL } from '@/components/hub/CorrectEventForm';
import { PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';

const RULE = 'src/lib/operations/newRow.ts';
const LEAF = 'src/components/workbench/operations/ledger/rowAdd.ts';
const RULES = 'src/lib/hub/addEvent.ts';
const FORM = 'src/components/hub/TimeRowForm.tsx';
const LOOK = 'src/components/hub/CorrectEventForm.tsx';
const GRID = 'src/components/shared/CalendarGrid.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
const PAGE = 'src/app/calendar/page.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
/** The two files this step does not change that two checks read — each to hold that the two say the same (A7, and one line of A13). */
const BLANK_ROW = 'src/components/workbench/operations/ledger/ExpenseForm.tsx';
const ENTITY_BOX = 'src/components/workbench/operations/ledger/ColumnBox.tsx';

Object.assign(globalThis, { React });
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** A file's lines as wc counts them: its newlines (code() keeps every one). */
const lineCount = (file: string): number => count(code(file), '\n');
/** A line with its runs of space made one — code() leaves a comment's room as spaces. */
const squeeze = (line: string): string => line.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A value as it crosses the wire: JSON and back. */
const wire = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

// ── THE MADE-UP BOOKS, VENDORS AND BOXES ─────────────────────────────────────────────────────────────────────────────

const ZONE = 'UTC';
const NOW = new Date('2027-03-06T08:00:00.000Z');
const BOOKS: readonly NewRowBook[] = [
  { id: 'book-fern', name: 'Fern House', entity_type: 'personal', is_default: false },
  { id: 'book-quay', name: 'Quay Studio', entity_type: 'sole_prop', is_default: true },
  { id: 'book-reed', name: 'Reed Works', entity_type: 'sole_prop', is_default: false },
  { id: 'book-sage', name: 'Sage Holdings', entity_type: 'partnership', is_default: false },
];
const VENDORS: readonly PasteVendor[] = [
  { id: 'v-kettle', vendor_name: 'Tin Kettle Cafe', entity_id: 'book-quay', instagram_tag: null },
  { id: 'v-pier', vendor_name: 'Lark Pier Walks', entity_id: 'book-quay', instagram_tag: 'larkpier' },
  { id: 'v-ferry', vendor_name: 'Gull Coast Ferries', entity_id: 'book-fern', instagram_tag: null },
  { id: 'v-dock', vendor_name: 'Wren Dock Tickets', entity_id: 'book-quay', instagram_tag: null },
];
const READ: NewRowVendors = { kind: 'read', vendors: VENDORS };
const NONE: NewRowTyped = { vendor: '', via: '' };
/** A dinner two days after the clock handed in — still ahead; and the same dinner the day before the clock — passed. */
const AHEAD: ExpenseDraft = { ...EMPTY_EXPENSE, book: 'book-quay', day: '2027-03-08', time: '19:30', end: '21:00', name: 'Harbour dinner', coa: '6100', amount: '84.50' };
const PAST: ExpenseDraft = { ...AHEAD, day: '2027-03-05' };
/** A passed crossing that asks every write of the chain: END, a new vendor and a new booked via, each with a tag, and its record. */
const FULL: ExpenseDraft = { ...PAST, name: 'Ferry to Port Lark', note: 'a calm crossing', tag: '@gullferries', viaTag: '@herontickets' };
const FULL_TYPED: NewRowTyped = { vendor: 'Gull Coast Ferries', via: 'Heron Boat Tickets' };

/** The rule's read of the boxes, which must be taken. */
function readyOf(draft: ExpenseDraft, typed: NewRowTyped, vendors: NewRowVendors): NewRowReady {
  const read = readNewRow(draft, typed, vendors, ZONE, NOW);
  if (!read.ok) return assert.fail(`the rule refused ${read.field}: ${read.message}`);
  return read;
}

// ── THE STAND-IN WRITERS ─────────────────────────────────────────────────────────────────────────────────────────────

type Call = readonly unknown[];
const refusedWords = (writer: string): string => `${writer} refused — the stand-in’s own words`;
/** The seven writers as stand-ins: each says what it was handed, in order, and answers as the sheet's writers answer — the call at `refuseAt` refused in its own words; the record's request lost on the way when `recordUnreached`. */
function standInWriters(refuseAt: number | null, recordUnreached: boolean): { readonly writers: NewRowWriters; readonly calls: Call[] } {
  const calls: Call[] = [];
  let added = 0;
  const answer = <T>(call: Call, value: T): Promise<{ readonly ok: true; readonly value: T } | { readonly ok: false; readonly words: string }> => {
    calls.push(call);
    return Promise.resolve(calls.length - 1 === refuseAt ? { ok: false as const, words: refusedWords(String(call[0])) } : { ok: true as const, value });
  };
  const writers: NewRowWriters = {
    createOneOff: (body) => answer(['createOneOff', body], { routineId: 'r-1' }),
    readOneOffLine: (routineId) => answer(['readOneOffLine', routineId], { lineId: 'l-1' }),
    setLineMinutes: (lineId, minutes) => answer(['setLineMinutes', lineId, minutes], null),
    addVendor: (entityId, name) => { added += 1; return answer(['addVendor', entityId, name], { vendorId: `v-added-${added}` }); },
    setVendor: (body) => answer(['setVendor', body], { outcome: 'set' }),
    setVendorTag: (vendorId, tag) => answer(['setVendorTag', vendorId, tag], null),
    setStopRecord: (body) => {
      calls.push(['setStopRecord', body]);
      if (recordUnreached) return Promise.reject(new TypeError('fetch failed'));
      return Promise.resolve(calls.length - 1 === refuseAt ? { ok: false as const, message: refusedWords('setStopRecord') } : { ok: true as const });
    },
  };
  return { writers, calls };
}
/** A step as the rule says it: with no words, or with the words it holds. */
const step = (s: ExpenseOutcome['step'], state: ExpenseOutcome['state']): ExpenseOutcome => ({ step: s, state, words: '' });
const stepSaid = (s: ExpenseOutcome['step'], state: ExpenseOutcome['state'], words: string): ExpenseOutcome => ({ step: s, state, words });

// ── THE STAND-IN FETCH ───────────────────────────────────────────────────────────────────────────────────────────────

interface Sent { readonly method: string; readonly url: string; readonly body: unknown }
type Reply = { readonly kind: 'answer'; readonly status: number; readonly contentType: string; readonly text: string } | { readonly kind: 'unreached' } | { readonly kind: 'broken' };
const json = (status: number, body: unknown): Reply => ({ kind: 'answer', status, contentType: 'application/json', text: JSON.stringify(body) });
const html = (status: number, text: string): Reply => ({ kind: 'answer', status, contentType: 'text/html', text });
const UNREACHED: Reply = { kind: 'unreached' };
/** An answer whose headers cannot be read — what a writer does not expect, so it throws. */
const BROKEN: Reply = { kind: 'broken' };
const BROKEN_WORDS = 'the stand-in answer holds no headers';
/** A run with every request caught by a stand-in fetch that answers each "METHOD url" as told, and throws by name on one it was not told of; the real fetch is put back when the run ends, whatever happens in it. */
async function withStandIn(replies: Readonly<Record<string, Reply>>, run: (sent: Sent[]) => Promise<void>): Promise<void> {
  const sent: Sent[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = init !== undefined && init.method !== undefined ? init.method : 'GET'; // a request that names no method is a GET, as fetch reads it
    sent.push({ method, url, body: init === undefined || init.body === undefined ? undefined : (JSON.parse(String(init.body)) as unknown) });
    const key = `${method} ${url}`;
    if (!Object.prototype.hasOwnProperty.call(replies, key)) throw new Error(`addEvent01: the stand-in was told no answer for ${key}`);
    const reply = replies[key];
    if (reply.kind === 'unreached') throw new TypeError('fetch failed');
    if (reply.kind === 'broken') return { type: 'basic', status: 200, ok: true, headers: { get: () => { throw new Error(BROKEN_WORDS); } } } as unknown as Response;
    return new Response(reply.text, { status: reply.status, headers: { 'content-type': reply.contentType } });
  }) as typeof fetch;
  try {
    await run(sent);
  } finally {
    globalThis.fetch = realFetch;
  }
}
/** The two reads the form makes on opening, each answered whole — the books with a key the rule drops. */
const OPEN: Readonly<Record<string, Reply>> = {
  'GET /api/entities': json(200, { entities: BOOKS.map((b) => ({ ...b, created_at: '2027-01-02T00:00:00.000Z' })) }),
  'GET /api/operations/vendor-directory': json(200, { vendors: VENDORS }),
};
/** The sheet's routes, each answering as it answers a write it takes. */
const SHEET_ROUTES: Readonly<Record<string, Reply>> = {
  'POST /api/operations/routines': json(201, { routine: { id: 'r-1' } }),
  'GET /api/operations/routines/r-1': json(200, { routine: { id: 'r-1', steps: [{ id: 'l-1' }] } }),
  'PATCH /api/operations/routines/steps/l-1': json(200, { step: { id: 'l-1', duration_minutes: 90 } }),
  'POST /api/operations/vendor-directory': json(201, { id: 'v-new-1', vendor_name: 'Gull Coast Ferries', entity_id: 'book-quay' }),
  'POST /api/operations/plan-vendors': json(200, { outcome: 'set' }),
  'PATCH /api/operations/vendor-directory': json(200, { id: 'v-new-1', instagram_tag: 'gullferries' }),
  'POST /api/operations/stops': json(200, { record: { id: 'rec-1' } }),
};

// ── THE FORM, RUN (bookname01.test.ts's own, copied as it is) ────────────────────────────────────────────────────────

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

interface Form { readonly draw: () => React.ReactNode }
interface Told { readonly added: string[]; part: number; cancel: number }
/** The form opened as the grid opens it: drawn, its reads let land, drawn until the book it opens on is in its box. */
async function opened(): Promise<{ readonly form: Form; readonly told: Told }> {
  const told: Told = { added: [], part: 0, cancel: 0 };
  const form = mounted(TimeRowForm, { onCancel: () => { told.cancel += 1; }, onAdded: (day: string) => { told.added.push(day); }, onPartAdded: () => { told.part += 1; } });
  form.draw();
  await settled();
  form.draw();
  form.draw();
  return { form, told };
}
const only = (els: readonly El[], what: string): El => {
  assert.equal(els.length, 1, `one ${what}`);
  return els[0];
};
const marked = (tree: React.ReactNode, mark: string): El[] => elementsIn(tree).filter((el) => el.props[mark] !== undefined);
const boxIn = (tree: React.ReactNode, column: string): El => only(elementsIn(tree).filter((el) => el.props['data-time-form-box'] === column), `box ${column}`);
const coaIn = (tree: React.ReactNode): El => only(elementsIn(tree).filter((el) => el.type === CoaSelect), 'CoaSelect');
const frequencyIn = (tree: React.ReactNode): El[] => elementsIn(tree).filter((el) => el.type === FrequencyBox);
/** A control pressed by its own handler. */
function press(el: El, handler: string, ...args: readonly unknown[]): void {
  const run = el.props[handler];
  if (typeof run !== 'function') return assert.fail(`${handler} is no handler on ${String(el.type)}`);
  (run as (...a: readonly unknown[]) => unknown)(...args);
}
/** Each box typed in turn, by its own onChange, the form drawn after each — box by box, as a person types. */
function typeBoxes(form: Form, boxes: Readonly<Record<string, string>>): React.ReactNode {
  let tree = form.draw();
  for (const [column, value] of Object.entries(boxes)) {
    press(boxIn(tree, column), 'onChange', { target: { value } });
    tree = form.draw();
  }
  return tree;
}
/** CATEGORY picked through the sheet's own CoaSelect, by its onChange. */
function pickAccount(form: Form, coa: string): React.ReactNode {
  press(coaIn(form.draw()), 'onChange', coa);
  return form.draw();
}
/** Add event pressed, every answer let land, the form drawn. */
async function addPressed(form: Form): Promise<React.ReactNode> {
  press(only(marked(form.draw(), 'data-time-form-submit'), 'Add event'), 'onClick');
  await settled();
  await settled();
  return form.draw();
}
const zoneNow = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;
/** The dinner the form is typed with: still ahead whatever the clock, at Port Lark. */
const DINNER = { date: '2036-05-16', start: '19:30', end: '21:00', country: 'Wrenland', region: 'Gull Coast', city: 'Port Lark', location: 'travel', subAccountName: 'Harbour dinner', description: 'two bowls of chowder', instagramTag: '@tinkettle', budget: '84.50' } as const;
const DINNER_DRAFT: ExpenseDraft = { ...EMPTY_EXPENSE, book: 'book-quay', day: DINNER.date, time: DINNER.start, end: DINNER.end, country: DINNER.country, region: DINNER.region, city: DINNER.city, location: DINNER.location, coa: '6100', name: DINNER.subAccountName, note: DINNER.description, tag: DINNER.instagramTag, amount: DINNER.budget };
/** A row the rule takes, typed with the fewest boxes. */
const BRIEF = { date: '2036-05-16', start: '19:30', end: '21:00', subAccountName: 'Harbour dinner' } as const;

// ── A1–A7 · THE RULE ─────────────────────────────────────────────────────────────────────────────────────────────────

test('A1 readNewRow: none typed is expenseInput’s own value; one of the book’s by name, any case and spacing, with the tag it carries; another book’s vendor is a NEW name; the booked via the same way; a name typed while the vendors read, or after their read failed, refused on its own box in those words — none typed reads on; the rule’s refusals as they are', () => {
  const own = expenseInput(AHEAD, ZONE, NOW);
  if (!own.ok) return assert.fail(own.message);
  assert.deepEqual(readNewRow(AHEAD, NONE, READ, ZONE, NOW), { ok: true, value: own.value, carries: null, viaCarries: null }, 'none typed: the rule’s own value');
  // One of the book's, by name — any case and spacing — with the tag it carries.
  const pier = expenseInput({ ...AHEAD, vendorId: 'v-pier' }, ZONE, NOW);
  if (!pier.ok) return assert.fail(pier.message);
  assert.deepEqual(readNewRow(AHEAD, { vendor: '  lark   PIER walks ', via: '' }, READ, ZONE, NOW), { ok: true, value: pier.value, carries: 'larkpier', viaCarries: null });
  // Another book's vendor typed on this book: a new name.
  const ferry = readyOf(AHEAD, { vendor: ' Gull  Coast Ferries', via: '' }, READ);
  assert.deepEqual(ferry.value.vendor, { kind: 'new', name: 'Gull Coast Ferries' }, 'the name is another book’s: new on this one');
  assert.equal(ferry.carries, null);
  // The booked via, the same way — after the vendor.
  const via = readyOf(AHEAD, { vendor: 'Tin Kettle Cafe', via: 'LARK pier walks' }, READ);
  assert.deepEqual([via.value.vendor, via.value.via, via.carries, via.viaCarries], [{ kind: 'existing', id: 'v-kettle' }, { kind: 'existing', id: 'v-pier' }, null, 'larkpier']);
  const viaNew = readyOf(AHEAD, { vendor: 'Tin Kettle Cafe', via: 'Gull Coast Ferries' }, READ);
  assert.deepEqual(viaNew.value.via, { kind: 'new', name: 'Gull Coast Ferries' });
  // Typed while the vendors read, or after their read failed: refused on its own box, in those words — never guessed.
  const failed: NewRowVendors = { kind: 'failed', words: vendorsUnreadWords('the directory is closed') };
  assert.deepEqual(readNewRow(AHEAD, { vendor: 'Tin Kettle Cafe', via: '' }, { kind: 'reading' }, ZONE, NOW), { ok: false, field: 'vendor', message: VENDORS_LOADING_WORDS });
  assert.deepEqual(readNewRow(AHEAD, { vendor: '', via: 'Lark Pier Walks' }, { kind: 'reading' }, ZONE, NOW), { ok: false, field: 'via', message: VENDORS_LOADING_WORDS });
  assert.deepEqual(readNewRow(AHEAD, { vendor: 'Tin Kettle Cafe', via: '' }, failed, ZONE, NOW), { ok: false, field: 'vendor', message: failed.words });
  assert.deepEqual(readNewRow(AHEAD, { vendor: '', via: 'Lark Pier Walks' }, failed, ZONE, NOW), { ok: false, field: 'via', message: failed.words });
  // None typed reads on, whatever the vendors' read.
  for (const vendors of [{ kind: 'reading' } as const, failed]) assert.deepEqual(readNewRow(AHEAD, { vendor: '  ', via: '' }, vendors, ZONE, NOW), { ok: true, value: own.value, carries: null, viaCarries: null });
  // The rule's own refusals, as they are — with the picks it was handed.
  for (const draft of [{ ...AHEAD, name: '' }, { ...AHEAD, day: '' }, { ...AHEAD, coa: '' }, { ...AHEAD, tag: '@kettle' }, { ...AHEAD, end: '25:00' }, { ...AHEAD, amount: '0' }]) {
    const rule = expenseInput(draft, ZONE, NOW);
    assert.equal(rule.ok, false, 'the rule refuses it');
    assert.deepEqual(readNewRow(draft, NONE, READ, ZONE, NOW), rule);
  }
  assert.deepEqual(readNewRow(AHEAD, { vendor: 'Tin Kettle Cafe', via: 'tin kettle cafe' }, READ, ZONE, NOW), expenseInput({ ...AHEAD, vendorId: 'v-kettle', viaId: 'v-kettle' }, ZONE, NOW), 'the booked via is the vendor: the rule’s refusal');
});

test('A2 runNewRow — a stop ahead with one of the book’s vendors, items and a tag: five writes in order (the stop, its line read back, its minutes, the vendor with the items in its body, the tag), each handed the sheet’s own body; nine steps said, the record "ahead"', async () => {
  const read = readyOf({ ...AHEAD, note: 'two  bowls of chowder', tag: '@tinkettle' }, { vendor: 'Tin Kettle Cafe', via: '' }, READ);
  const v = read.value;
  assert.deepEqual([v.ahead, v.items, v.minutes, v.tag], [true, 'two bowls of chowder', 90, 'tinkettle']);
  const { writers, calls } = standInWriters(null, false);
  const run = await runNewRow(read, writers);
  assert.deepEqual(calls, [
    ['createOneOff', oneOffBody(v)],
    ['readOneOffLine', 'r-1'],
    ['setLineMinutes', 'l-1', 90],
    ['setVendor', vendorBody(v, 'l-1', 'v-kettle', null)],
    ['setVendorTag', 'v-kettle', 'tinkettle'],
  ]);
  assert.equal((calls[3][1] as { readonly items?: string }).items, 'two bowls of chowder', 'the vendor’s one write carries the planned items');
  assert.deepEqual(run, {
    saved: true,
    outcome: [step('stop', 'written'), step('line', 'written'), step('minutes', 'written'), step('directory', 'not asked'), step('viaDirectory', 'not asked'), step('vendor', 'written'), step('tag', 'written'), step('viaTag', 'not asked'), step('record', 'ahead')],
  });
  assert.deepEqual(run.outcome.map((o) => o.step), [...EXPENSE_STEPS], 'the nine steps, in order');
});

test('A3 the record: a stop that has passed takes it last, with recordBody; a row with no START TIME is a charge and takes none; no END, the minutes not asked', async () => {
  const passed = readyOf({ ...PAST, note: 'a table by the window', notes: 'came back for the bread' }, NONE, READ);
  assert.equal(passed.value.ahead, false);
  const a = standInWriters(null, false);
  const ran = await runNewRow(passed, a.writers);
  assert.deepEqual(a.calls, [['createOneOff', oneOffBody(passed.value)], ['readOneOffLine', 'r-1'], ['setLineMinutes', 'l-1', 90], ['setStopRecord', recordBody(passed.value, 'l-1')]], 'the record last, its body the sheet’s');
  assert.deepEqual(ran.outcome.at(-1), step('record', 'written'));
  // No START TIME: a charge on its date — no record.
  const charge = readyOf({ ...PAST, time: '', end: '' }, NONE, READ);
  assert.equal(charge.value.allDay, true);
  const b = standInWriters(null, false);
  const charged = await runNewRow(charge, b.writers);
  assert.deepEqual(b.calls.map((c) => c[0]), ['createOneOff', 'readOneOffLine']);
  assert.deepEqual([charged.outcome[2], charged.outcome[8]], [step('minutes', 'not asked'), step('record', 'charge')]);
  // No END: the minutes not asked; the record still written.
  const noEnd = readyOf({ ...PAST, end: '' }, NONE, READ);
  const c = standInWriters(null, false);
  const unended = await runNewRow(noEnd, c.writers);
  assert.deepEqual(c.calls.map((call) => call[0]), ['createOneOff', 'readOneOffLine', 'setStopRecord']);
  assert.deepEqual([unended.outcome[2], unended.outcome[8], unended.saved], [step('minutes', 'not asked'), step('record', 'written'), true]);
});

test('A4 new names: the vendor added, then the booked via, then ONE vendor write carrying both ids', async () => {
  const read = readyOf(AHEAD, { vendor: 'Gull Coast Ferries', via: 'Heron Boat Tickets' }, READ);
  assert.deepEqual([read.value.vendor, read.value.via], [{ kind: 'new', name: 'Gull Coast Ferries' }, { kind: 'new', name: 'Heron Boat Tickets' }]);
  const { writers, calls } = standInWriters(null, false);
  const run = await runNewRow(read, writers);
  assert.deepEqual(calls.slice(3), [
    ['addVendor', 'book-quay', 'Gull Coast Ferries'],
    ['addVendor', 'book-quay', 'Heron Boat Tickets'],
    ['setVendor', vendorBody(read.value, 'l-1', 'v-added-1', 'v-added-2')],
  ]);
  const body = calls[5][1] as { readonly vendorId: string; readonly bookedViaId?: string };
  assert.deepEqual([body.vendorId, body.bookedViaId], ['v-added-1', 'v-added-2'], 'the one write carries both ids');
  assert.equal(calls.filter((call) => call[0] === 'setVendor').length, 1);
  assert.deepEqual(run.outcome.slice(3, 6), [step('directory', 'written'), step('viaDirectory', 'written'), step('vendor', 'written')]);
});

test('A5 a tag on a vendor that carries one is not written: it stands, in TAG_SAME_WORDS or TAG_STANDS_WORDS', async () => {
  const cases: readonly { readonly draft: ExpenseDraft; readonly typed: NewRowTyped; readonly at: 'tag' | 'viaTag'; readonly words: string }[] = [
    { draft: { ...AHEAD, tag: '@LarkPier' }, typed: { vendor: 'Lark Pier Walks', via: '' }, at: 'tag', words: TAG_SAME_WORDS('LarkPier') },
    { draft: { ...AHEAD, tag: '@pierwalks' }, typed: { vendor: 'Lark Pier Walks', via: '' }, at: 'tag', words: TAG_STANDS_WORDS('larkpier') },
    { draft: { ...AHEAD, viaTag: '@larkpier' }, typed: { vendor: 'Tin Kettle Cafe', via: 'Lark Pier Walks' }, at: 'viaTag', words: TAG_SAME_WORDS('larkpier') },
  ];
  for (const { draft, typed, at, words } of cases) {
    const { writers, calls } = standInWriters(null, false);
    const run = await runNewRow(readyOf(draft, typed, READ), writers);
    assert.deepEqual(calls.filter((call) => call[0] === 'setVendorTag'), [], `${at}: not written`);
    assert.deepEqual(run.outcome.find((o) => o.step === at), stepSaid(at, 'stands', words));
  }
});

test('A6 a refusal at each write of the chain stops the run there: nothing is sent after it, the step holds the route’s words, every step after it is not tried, saved is false; the record’s request that never arrived is its step’s failure', async () => {
  const read = readyOf(FULL, FULL_TYPED, READ);
  const whole = standInWriters(null, false);
  const ran = await runNewRow(read, whole.writers);
  const CHAIN = ['createOneOff', 'readOneOffLine', 'setLineMinutes', 'addVendor', 'addVendor', 'setVendor', 'setVendorTag', 'setVendorTag', 'setStopRecord'];
  assert.deepEqual(whole.calls.map((c) => c[0]), CHAIN, 'the full crossing asks every write, each its own step');
  assert.deepEqual(ran, { saved: true, outcome: EXPENSE_STEPS.map((s) => step(s, 'written')) });
  for (let at = 0; at < CHAIN.length; at += 1) {
    const { writers, calls } = standInWriters(at, false);
    const run = await runNewRow(read, writers);
    assert.deepEqual(calls, whole.calls.slice(0, at + 1), `refused at ${EXPENSE_STEPS[at]}: nothing sent after it`);
    assert.deepEqual(run, { saved: false, outcome: EXPENSE_STEPS.map((s, i) => (i < at ? step(s, 'written') : i === at ? stepSaid(s, 'failed', refusedWords(CHAIN[at])) : step(s, 'not tried'))) });
  }
  const lost = standInWriters(null, true);
  const unreached = await runNewRow(read, lost.writers);
  assert.deepEqual(lost.calls, whole.calls);
  assert.deepEqual(unreached, { saved: false, outcome: EXPENSE_STEPS.map((s) => (s === 'record' ? stepSaid(s, 'failed', 'fetch failed') : step(s, 'written'))) });
});

/** The writes as each file says them, in order, with what each is handed; the steps said, with their states; and the steps that can fail, with their words. */
const WRITE_CALLS = /await (createOneOff|readOneOffLine|setLineMinutes|addVendor|setVendor|setVendorTag|setStopRecord)\(([^;]*)\);/g;
const SAID_STEPS = /done\.push\(\{ step: '(\w+)', state: '([^']+)'/g;
const FAILED_STEPS = /failed\('(\w+)', ([^;]*?)\);/g;
const chainOf = (file: string) => {
  const body = code(file);
  return {
    writes: [...body.matchAll(WRITE_CALLS)].map((m) => [m[1], m[2]]),
    said: [...body.matchAll(SAID_STEPS)].map((m) => [m[1], m[2]]),
    failures: [...body.matchAll(FAILED_STEPS)].map((m) => [m[1], m[2]]),
  };
};

test('A7 THE TWO DOORS WRITE ONE WAY: newRow.ts and the blank row (ExpenseForm.tsx) say the same writes in order with what each is handed, the same steps with their states, the same steps that can fail — nine writes, nineteen said, ten failures, each list pinned once', () => {
  const rule = chainOf(RULE);
  const blank = chainOf(BLANK_ROW);
  assert.deepEqual(rule.writes, blank.writes, 'the writes, in order, each handed the same');
  assert.deepEqual(rule.said, blank.said, 'the steps said, in order, with their states');
  assert.deepEqual(rule.failures, blank.failures, 'the steps that can fail, with their words');
  assert.deepEqual(rule.writes, [
    ['createOneOff', 'oneOffBody(v)'],
    ['readOneOffLine', 'created.value.routineId'],
    ['setLineMinutes', 'line.value.lineId, v.minutes'],
    ['addVendor', 'v.bookId, v.vendor.name'],
    ['addVendor', 'v.bookId, v.via.name'],
    ['setVendor', 'vendorBody(v, line.value.lineId, onStop, viaOnStop)'],
    ['setVendorTag', 'onStop, v.tag'],
    ['setVendorTag', 'viaOnStop, v.viaTag'],
    ['setStopRecord', 'recordBody(v, line.value.lineId)'],
  ]);
  assert.deepEqual(rule.said, [
    ['stop', 'written'], ['line', 'written'], ['minutes', 'written'], ['minutes', 'not asked'], ['directory', 'written'], ['directory', 'not asked'],
    ['viaDirectory', 'written'], ['viaDirectory', 'not asked'], ['vendor', 'written'], ['vendor', 'not asked'], ['tag', 'not asked'], ['tag', 'stands'], ['tag', 'written'],
    ['viaTag', 'not asked'], ['viaTag', 'stands'], ['viaTag', 'written'], ['record', 'charge'], ['record', 'ahead'], ['record', 'written'],
  ]);
  assert.deepEqual(rule.failures, [
    ['stop', 'created.words'], ['line', 'line.words'], ['minutes', 'timed.words'], ['directory', 'added.words'], ['viaDirectory', 'addedVia.words'],
    ['vendor', 'setAnswer.words'], ['tag', 'tagged.words'], ['viaTag', 'viaTagged.words'], ['record', 'error instanceof Error ? error.message : String(error)'], ['record', 'record.message'],
  ]);
});

// ── A8–A10 · THE BOOKS AND THE LEAF ──────────────────────────────────────────────────────────────────────────────────

test('A8 rowBooksOf: each book read whole; no list, a broken book, each in its words; an empty list is no books', () => {
  assert.deepEqual(rowBooksOf({ entities: BOOKS.map((b) => ({ ...b, created_at: '2027-01-02T00:00:00.000Z' })) }), { ok: true, books: BOOKS }, 'the four fields, an extra key dropped');
  for (const answer of [{}, { entities: null }, { entities: 'Fern House' }, { books: BOOKS }]) assert.deepEqual(rowBooksOf(answer), { ok: false, words: booksUnreadWords(BOOKS_NO_LIST_WORDS) }, JSON.stringify(answer));
  for (const broken of [null, 'book-fern', { ...BOOKS[0], id: 7 }, { ...BOOKS[0], name: null }, { id: 'book-fern', name: 'Fern House', is_default: false }, { ...BOOKS[0], is_default: 'yes' }]) {
    assert.deepEqual(rowBooksOf({ entities: [BOOKS[1], broken] }), { ok: false, words: booksUnreadWords(BOOK_NOT_READ_WORDS) }, JSON.stringify(broken));
  }
  assert.deepEqual(rowBooksOf({ entities: [] }), { ok: true, books: [] }, 'no books');
  assert.deepEqual([booksUnreadWords('a reason'), BOOKS_NO_LIST_WORDS, BOOK_NOT_READ_WORDS], ['the books could not be read — a reason', 'the answer holds no list of books', 'a book in the answer is not an id, a name, a type and a default']);
});

test('A9 addRow over the stand-in fetch: refused — nothing sent; a past row with a new vendor and a tag — seven requests in the sheet’s order, each body the rule’s own; a route’s refusal on the way — saved false, its words on its step, nothing sent after it', async () => {
  const draft: ExpenseDraft = { ...PAST, tag: '@gullferries' };
  const typed: NewRowTyped = { vendor: 'Gull Coast Ferries', via: '' };
  const v = readyOf(draft, typed, READ).value;
  await withStandIn(SHEET_ROUTES, async (sent) => {
    assert.deepEqual(await addRow({ ...PAST, name: '' }, NONE, READ, ZONE, NOW), { kind: 'refused', field: 'name', message: requiredWords('name') });
    assert.deepEqual(sent, [], 'refused: nothing sent');
    assert.deepEqual(await addRow(draft, typed, READ, ZONE, NOW), {
      kind: 'ran', day: '2027-03-05', saved: true,
      outcome: [step('stop', 'written'), step('line', 'written'), step('minutes', 'written'), step('directory', 'written'), step('viaDirectory', 'not asked'), step('vendor', 'written'), step('tag', 'written'), step('viaTag', 'not asked'), step('record', 'written')],
    });
    assert.deepEqual(sent, [
      { method: 'POST', url: '/api/operations/routines', body: wire(oneOffBody(v)) },
      { method: 'GET', url: '/api/operations/routines/r-1', body: undefined },
      { method: 'PATCH', url: '/api/operations/routines/steps/l-1', body: { duration_minutes: 90 } },
      { method: 'POST', url: '/api/operations/vendor-directory', body: { entityId: 'book-quay', name: 'Gull Coast Ferries' } },
      { method: 'POST', url: '/api/operations/plan-vendors', body: wire(vendorBody(v, 'l-1', 'v-new-1', null)) },
      { method: 'PATCH', url: '/api/operations/vendor-directory', body: { id: 'v-new-1', instagramTag: 'gullferries' } },
      { method: 'POST', url: '/api/operations/stops', body: wire(recordBody(v, 'l-1')) },
    ]);
  });
  await withStandIn({ ...SHEET_ROUTES, 'POST /api/operations/plan-vendors': json(409, { message: 'that stop already holds a vendor' }) }, async (sent) => {
    assert.deepEqual(await addRow(draft, typed, READ, ZONE, NOW), {
      kind: 'ran', day: '2027-03-05', saved: false,
      outcome: [step('stop', 'written'), step('line', 'written'), step('minutes', 'written'), step('directory', 'written'), step('viaDirectory', 'not asked'), stepSaid('vendor', 'failed', 'that stop already holds a vendor'), step('tag', 'not tried'), step('viaTag', 'not tried'), step('record', 'not tried')],
    });
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), ['POST /api/operations/routines', 'GET /api/operations/routines/r-1', 'PATCH /api/operations/routines/steps/l-1', 'POST /api/operations/vendor-directory', 'POST /api/operations/plan-vendors'], 'nothing sent after the refusal');
  });
});

test('A10 the leaf: the books read, or said (a refusal, no JSON, a request that never arrived, an answer with no list); the vendors by the sheet’s read; no fetch, one route, WRITERS as ruled, runNewRow handed them once — and the rule’s file: no fetch, no route, no component, no React, no clock read', async () => {
  await withStandIn(OPEN, async (sent) => {
    assert.deepEqual(await readRowBooks(), { kind: 'read', books: BOOKS });
    assert.deepEqual(sent, [{ method: 'GET', url: '/api/entities', body: undefined }]);
  });
  const said: readonly (readonly [Reply, string])[] = [
    [json(500, { error: 'the books are resting' }), booksUnreadWords('the books are resting')],
    [html(200, '<p>a page</p>'), booksUnreadWords('the route answered 200 with no JSON')],
    [UNREACHED, booksUnreadWords('the request did not reach the server: fetch failed')],
    [json(200, { books: BOOKS }), booksUnreadWords(BOOKS_NO_LIST_WORDS)],
  ];
  for (const [reply, words] of said) await withStandIn({ 'GET /api/entities': reply }, async () => { assert.deepEqual(await readRowBooks(), { kind: 'failed', words }); });
  await withStandIn(OPEN, async (sent) => {
    assert.deepEqual(await readRowVendors(), { kind: 'read', vendors: VENDORS });
    assert.deepEqual(await readRowVendors(), await readCellVendors(), 'the sheet’s own read, its answer as it is');
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), ['GET /api/operations/vendor-directory', 'GET /api/operations/vendor-directory', 'GET /api/operations/vendor-directory']);
  });
  await withStandIn({ 'GET /api/operations/vendor-directory': json(500, { error: 'the directory is closed' }) }, async () => {
    assert.deepEqual(await readRowVendors(), { kind: 'failed', words: vendorsUnreadWords('the directory is closed') });
  });
  // Its code.
  const leaf = code(LEAF);
  assert.doesNotMatch(leaf, /\bfetch\s*\(/, 'no request of its own');
  assert.deepEqual([...leaf.matchAll(/\/api\/[\w\-/[\]]*/g)].map((m) => m[0]), ['/api/entities'], 'one route — the books’');
  assert.match(leaf, /^import \{ addVendor, createOneOff, readOneOffLine, setLineMinutes, setVendor, setVendorTag \} from '\.\/ledgerWrites';$/m);
  assert.match(leaf, /^import \{ setStopRecord \} from '\.\.\/stops\/stopWrites';$/m);
  assert.match(leaf, /^import \{ readJson \} from '\.\.\/week\/weekReads';$/m);
  assert.match(leaf, /^import \{ readCellVendors \} from '\.\/cellSaves';$/m);
  assert.match(leaf, /^const WRITERS: NewRowWriters = \{ createOneOff, readOneOffLine, setLineMinutes, addVendor, setVendor, setVendorTag, setStopRecord \};$/m, 'the seven, by name, in the steps’ order');
  assert.equal(count(leaf, 'runNewRow('), 1);
  assert.match(leaf, /const run = await runNewRow\(read, WRITERS\);/);
  assert.match(leaf, /return readCellVendors\(\);/);
  assert.doesNotMatch(leaf, /\btry\b|\bcatch\b/, 'addRow catches nothing');
  // The rule's file.
  const rule = code(RULE);
  assert.doesNotMatch(rule, /\bfetch\s*\(/);
  assert.equal(rule.includes('/api/'), false, 'no route');
  assert.doesNotMatch(rule, /\bnew Date\(|\bDate\.now\(|\bperformance\.now\(/, 'no clock read: the clock is handed in');
  assert.deepEqual([...rule.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+'([^']+)'/g)].map((m) => m[1]), ['@/lib/operations/ledger', '@/lib/operations/pasteRows', '@/lib/operations/planVendor'], 'no component, no React');
});

// ── A11–A13 · THE FORM'S RULES ───────────────────────────────────────────────────────────────────────────────────────

test('A11 the words, each once in the rules file — and typed nowhere else', () => {
  const rules = code(RULES);
  const WORDS: readonly (readonly [string, string, string])[] = [
    ['ADD_EVENT_OPEN_WORDS', ADD_EVENT_OPEN_WORDS, '+ Add event'],
    ['ADD_EVENT_TITLE', ADD_EVENT_TITLE, 'Add event'],
    ['ADD_EVENT_SAVE_WORDS', ADD_EVENT_SAVE_WORDS, 'Add event'],
    ['ADD_EVENT_CANCEL_WORDS', ADD_EVENT_CANCEL_WORDS, 'Cancel'],
    ['ADD_EVENT_CLOSE_WORDS', ADD_EVENT_CLOSE_WORDS, 'Close'],
    ['ADD_EVENT_NOT_ADDED_WORDS', ADD_EVENT_NOT_ADDED_WORDS, 'Nothing was added. Fix what the lines say, then press Add event again.'],
    ['ADD_EVENT_PART_ADDED_WORDS', ADD_EVENT_PART_ADDED_WORDS, 'The event is on the time sheet, but a later step was not written. Do not add it again — finish it on its tile or on the time sheet.'],
  ];
  for (const [name, value, ruled] of WORDS) {
    assert.equal(value, ruled, name);
    assert.equal(count(rules, `export const ${name} = '${ruled}';`), 1, `${name}, once`);
    assert.equal(count(rules, `${name} =`), 1, `${name} is said once`);
  }
  assert.equal(addEventThrownWords('the line is gone'), 'Add event stopped: the line is gone');
  assert.equal(count(rules, 'export const addEventThrownWords = '), 1);
  for (const file of [FORM, HUB]) {
    const body = code(file);
    for (const [, , ruled] of WORDS) for (const typed of [`'${ruled}'`, `"${ruled}"`, `>${ruled}<`]) assert.equal(body.includes(typed), false, `${file} types ${typed} — it takes the words by name`);
    assert.equal(body.includes('Add event stopped'), false);
  }
});

test('A12 the seventeen boxes: the groups and names the sheet’s own, compared with LEDGER_GROUPS, none typed; the four wide; the field of each; refusedColumnOf', () => {
  assert.deepEqual([...ADD_EVENT_COLUMNS], ['date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'accountName', 'subAccountName', 'description', 'vendor', 'instagramTag', 'budget']);
  const columns = new Set<string>(ADD_EVENT_COLUMNS);
  const fromSheet = LEDGER_GROUPS
    .map((g) => ({ name: g.name, boxes: (g.columns as readonly { readonly key: string; readonly name: string }[]).filter((c) => columns.has(c.key)).map((c) => ({ column: c.key, name: c.name })) }))
    .filter((g) => g.boxes.length > 0);
  assert.deepEqual(addEventGroups(), fromSheet, 'the sheet’s groups, in its order, each its boxes under its names');
  assert.deepEqual(addEventGroups().map((g) => g.name), [0, 1, 2, 3, 5].map((i) => LEDGER_GROUPS[i].name), 'five groups — two of the sheet’s hold none of the boxes');
  assert.deepEqual(addEventGroups().flatMap((g) => g.boxes.map((b) => b.column)), [...ADD_EVENT_COLUMNS], 'each box once, in the sheet’s order');
  const rules = code(RULES);
  for (const g of LEDGER_GROUPS) {
    assert.equal(rules.includes(`'${g.name}'`), false, `the group ${g.name} is not typed`);
    for (const c of g.columns as readonly { readonly name: string }[]) assert.equal(rules.includes(`'${c.name}'`), false, `the name ${c.name} is not typed`);
  }
  assert.deepEqual([...rules.matchAll(/(?:^|\n)\s*import\s[^;]*?from\s+'([^']+)'/g)].map((m) => m[1]), ['@/lib/operations/ledgerColumns', '@/lib/operations/ledger', '@/lib/operations/newRow'], 'pure: the sheet’s rules alone');
  assert.equal(/\bfetch\s*\(|\/api\//.test(rules), false, 'no request, no route');
  assert.deepEqual(ADD_EVENT_WIDE, ['recurring', 'frequency', 'vendor', 'instagramTag']);
  assert.deepEqual(ADD_EVENT_FIELD, { date: 'day', start: 'time', endDate: 'endDate', end: 'end', recurring: 'recurring', frequency: 'frequency', country: 'country', region: 'region', city: 'city', location: 'location', book: 'book', accountName: 'coa', subAccountName: 'name', description: 'note', instagramTag: 'tag', budget: 'amount' });
  assert.equal(refusedColumnOf('vendor'), 'vendor');
  for (const [column, field] of Object.entries(ADD_EVENT_FIELD)) assert.equal(refusedColumnOf(field), column, `${field} is marked on ${column}`);
  const asked = new Set<string>([...Object.values(ADD_EVENT_FIELD), 'vendor']);
  const unasked = EXPENSE_FIELDS.filter((field) => !asked.has(field));
  assert.deepEqual(unasked, ['via', 'viaTag', 'why', 'stars', 'coversFrom', 'coversTo', 'actual', 'notes', 'what']);
  for (const field of unasked) assert.equal(refusedColumnOf(field), null, `${field}: no box of the form`);
});

test('A13 firstBookOf; bookWordsOf — its three lines and its close are ColumnBox’s, read from both files; partAdded', () => {
  assert.equal(firstBookOf(BOOKS), 'book-quay', 'the default one');
  assert.equal(firstBookOf(BOOKS.map((b) => ({ ...b, is_default: false }))), 'book-fern', 'none marked: the first');
  assert.equal(firstBookOf([]), '', 'no book');
  assert.deepEqual(BOOKS.map(bookWordsOf(BOOKS)), [BOOK_WORDS.personal, `${BOOK_WORDS.sole_prop} — Quay Studio`, `${BOOK_WORDS.sole_prop} — Reed Works`, 'Sage Holdings'], 'by the sheet word; two of a type with their names; a type with no word by its name');
  assert.deepEqual(BOOKS.slice(0, 2).map(bookWordsOf(BOOKS.slice(0, 2))), [BOOK_WORDS.personal, BOOK_WORDS.sole_prop], 'one of its type: its word alone');
  const after = (file: string, header: RegExp): string[] => {
    const lines = code(file).split('\n').map((line) => line.trimEnd());
    const at = lines.findIndex((line) => header.test(line));
    assert.ok(at >= 0, `${file}: the rule's header`);
    return lines.slice(at + 1, at + 5);
  };
  assert.deepEqual(after(RULES, /^export const bookWordsOf = \(books: readonly NewRowBook\[\]\) => \(e: NewRowBook\): string => \{$/), after(ENTITY_BOX, /^const bookWordsOf = \(books: readonly Entity\[\]\) => \(e: Entity\): string => \{$/), 'the three lines and the close, character for character');
  assert.equal(partAdded([]), false);
  assert.equal(partAdded(withNotTried([stepSaid('stop', 'failed', 'refused')])), false, 'nothing written');
  assert.equal(partAdded([step('minutes', 'not asked'), stepSaid('tag', 'stands', TAG_STANDS_WORDS('larkpier')), step('record', 'ahead'), step('record', 'charge')]), false, 'said, not written');
  assert.equal(partAdded(withNotTried([step('stop', 'written'), stepSaid('line', 'failed', 'refused')])), true, 'one step written');
});

// ── A14–A18 · THE FORM ───────────────────────────────────────────────────────────────────────────────────────────────

test('A14 the form drawn on the server: the layer, the card, the bar; five groups and seventeen labels and boxes in order; the pickers’ types; one-time picked; FREQUENCY shut; ENTITY shut while the books are reading; the button disabled until the zone is read; no line under it', () => {
  const page = renderToStaticMarkup(React.createElement(TimeRowForm, { onCancel: () => undefined, onAdded: () => undefined, onPartAdded: () => undefined }));
  assert.ok(page.startsWith('<div class="fixed inset-0 z-[70] flex overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Add event" data-time-form-layer="true"><div class="m-auto w-full max-w-lg overflow-hidden rounded-lg border border-border bg-white shadow-sm" data-time-form="true">'), 'the layer, then the card');
  assert.ok(page.includes(`<div class="${SECTION_HEADER}"><span>Add event</span><button type="button" class="rounded bg-bg-row px-2 py-0.5 text-[10px] font-semibold text-text-muted hover:bg-border disabled:opacity-50" data-time-form-cancel="true">Cancel</button></div><div class="space-y-3 bg-white px-4 py-3">`), 'the bar, its one button, then the body');
  const groups = addEventGroups();
  assert.deepEqual([...page.matchAll(/<div data-time-form-group="([^"]*)"><p class="mb-1\.5 font-mono text-\[10px\] font-semibold uppercase tracking-wider text-brand-purple">([^<]*)<\/p><div class="grid grid-cols-2 gap-2 sm:grid-cols-4">/g)].map((m) => [m[1], m[2]]), groups.map((g) => [g.name, g.name]), 'five groups, each its name over its grid');
  const labels = [...page.matchAll(/<div( class="col-span-2")?><label class="([^"]*)" for="time-form-([^"]*)">([^<]*)<\/label>/g)].map((m) => [m[3], m[4], m[2], m[1] !== undefined]);
  assert.deepEqual(labels, groups.flatMap((g) => g.boxes.map((b) => [b.column, b.name, LABEL, ADD_EVENT_WIDE.includes(b.column)])), 'seventeen labels, each the sheet’s name, the wide four in two places');
  assert.deepEqual([...page.matchAll(/data-time-form-box="([^"]*)"/g)].map((m) => m[1]), [...ADD_EVENT_COLUMNS], 'seventeen boxes, in order');
  for (const [column, type] of [['date', 'date'], ['start', 'time'], ['endDate', 'date'], ['end', 'time']] as const) {
    assert.ok(page.includes(`<input id="time-form-${column}" type="${type}" class="${INPUT}" data-time-form-box="${column}" value=""/>`), `${column}: a ${type} picker`);
  }
  assert.ok(page.includes(`<select id="time-form-recurring" class="${INPUT}" data-time-form-box="recurring"><option value="${ONE_TIME_WORDS}" selected="">${ONE_TIME_WORDS}</option><option value="${RECURRING_WORDS}">${RECURRING_WORDS}</option></select>`), 'one-time picked');
  for (const [column, name] of [['frequency', 'Frequency'], ['book', 'Entity']] as const) {
    assert.ok(page.includes(`<input id="time-form-${column}" type="text" class="${INPUT} opacity-40" readonly="" disabled="" aria-label="${name}" data-time-form-box="${column}" value=""/>`), `${column}: shut`);
  }
  assert.ok(page.includes(`<select id="time-form-location" class="${INPUT}" data-time-form-box="location"><option value="" selected="">${NO_LOCATION_WORDS}</option>${LOCATION_CLASSES.map((c) => `<option value="${c}">${LOCATION_WORDS[c]}</option>`).join('')}</select>`), 'LOCATION: none, then the classes');
  assert.ok(page.includes(`<input id="time-form-budget" type="text" inputMode="decimal" class="${INPUT}" data-time-form-box="budget" value=""/>`));
  assert.ok(page.endsWith(`<div class="flex flex-wrap items-center gap-2 pt-1"><button type="button" disabled="" aria-busy="false" class="${PUBLISH_BUTTON} ml-auto" data-time-form-submit="true">Add event</button></div></div></div></div>`), 'the button, disabled — the zone is not read on the server — and no line under it');
  for (const mark of ['data-time-form-zone', 'data-time-form-refused', 'data-time-form-thrown', 'data-time-form-outcome', 'role="alert"']) assert.equal(page.includes(mark), false, `${mark}: none`);
});

test('A15 the form opened (RUN): two reads, once; the zone in zoneWords; the books by their sheet words, the default one picked; CoaSelect handed that book, the box’s class, the books, and no adds; VENDOR offers the vendors of that book alone; the book changed, both follow', async () => {
  await withStandIn(OPEN, async (sent) => {
    const { form } = await opened();
    form.draw();
    await settled();
    let tree = form.draw();
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), ['GET /api/entities', 'GET /api/operations/vendor-directory'], 'two reads, once each');
    const zone = only(marked(tree, 'data-time-form-zone'), 'zone line');
    assert.deepEqual([zone.type, zone.props.className, zone.props.children], ['span', STATE, zoneWords(zoneNow())]);
    const book = boxIn(tree, 'book');
    assert.deepEqual([book.type, book.props.value, book.props.disabled], ['select', 'book-quay', false], 'the default book, shown in its box');
    const options = elementsIn(book.props.children as React.ReactNode);
    assert.deepEqual(options.map((o) => [o.props.value, o.props.children]), BOOKS.map((b) => [b.id, bookWordsOf(BOOKS)(b)]));
    const coa = coaIn(tree);
    assert.deepEqual(Object.keys(coa.props).sort(), ['books', 'className', 'disabled', 'entityId', 'onChange', 'value'], 'no adds');
    assert.deepEqual([coa.props.entityId, coa.props.value, coa.props.className, coa.props.disabled, coa.props.books], ['book-quay', '', INPUT, false, BOOKS]);
    const listed = (t: React.ReactNode): unknown[] => elementsIn(only(marked(t, 'data-time-form-vendors'), 'vendor list').props.children as React.ReactNode).map((o) => o.props.value);
    assert.deepEqual(listed(tree), ['Tin Kettle Cafe', 'Lark Pier Walks', 'Wren Dock Tickets'], 'the vendors of the book alone');
    assert.equal(only(marked(tree, 'data-time-form-vendors'), 'vendor list').props.id, boxIn(tree, 'vendor').props.list);
    press(book, 'onChange', { target: { value: 'book-fern' } });
    tree = form.draw();
    assert.deepEqual([boxIn(tree, 'book').props.value, coaIn(tree).props.entityId, listed(tree)], ['book-fern', 'book-fern', ['Gull Coast Ferries']], 'the book changed: CATEGORY and VENDOR follow');
    assert.equal(sent.length, 2, 'no read again');
  });
});

test('A16 Add event pressed (RUN): a made-up dinner still ahead, typed box by box — five requests in order, the stop’s body the rule’s own for the boxes typed, onAdded told the day; FREQUENCY opens as the sheet’s box on recurring and its pick is cleared by one-time', async () => {
  await withStandIn({ ...OPEN, ...SHEET_ROUTES }, async (sent) => {
    const { form, told } = await opened();
    // FREQUENCY: the sheet's own box on recurring; one-time clears its pick.
    let tree = typeBoxes(form, { recurring: RECURRING_WORDS });
    const fieldset = boxIn(tree, 'frequency');
    assert.deepEqual([fieldset.type, fieldset.props.className, fieldset.props.disabled], ['fieldset', '[&_select]:px-1.5 [&_select]:py-1 [&_select]:font-mono [&_select]:text-[11px] [&_input]:px-1.5 [&_input]:py-1 [&_input]:font-mono [&_input]:text-[11px] [&_label]:font-mono [&_label]:text-[11px] [&_label]:text-text-primary', false]);
    const box = only(frequencyIn(tree), 'FrequencyBox');
    assert.deepEqual([Object.keys(box.props).sort(), box.props.value], [['onChange', 'value'], '']);
    press(box, 'onChange', 'weekly');
    tree = form.draw();
    assert.equal(only(frequencyIn(tree), 'FrequencyBox').props.value, 'weekly');
    tree = typeBoxes(form, { recurring: ONE_TIME_WORDS });
    assert.deepEqual(frequencyIn(tree), [], 'one-time: the sheet’s box is gone');
    assert.deepEqual([boxIn(tree, 'frequency').type, boxIn(tree, 'frequency').props.readOnly, boxIn(tree, 'frequency').props.disabled], ['input', true, true], 'FREQUENCY shut');
    tree = typeBoxes(form, { recurring: RECURRING_WORDS });
    assert.equal(only(frequencyIn(tree), 'FrequencyBox').props.value, '', 'its pick cleared');
    typeBoxes(form, { recurring: ONE_TIME_WORDS });
    // The dinner, box by box.
    typeBoxes(form, DINNER);
    pickAccount(form, '6100');
    typeBoxes(form, { vendor: 'Tin Kettle Cafe' });
    tree = await addPressed(form);
    const read = expenseInput({ ...DINNER_DRAFT, vendorId: 'v-kettle' }, zoneNow(), new Date());
    if (!read.ok) return assert.fail(read.message);
    const v = read.value;
    assert.deepEqual([v.ahead, v.items], [true, DINNER.description]);
    assert.deepEqual(sent.slice(2), [
      { method: 'POST', url: '/api/operations/routines', body: wire(oneOffBody(v)) },
      { method: 'GET', url: '/api/operations/routines/r-1', body: undefined },
      { method: 'PATCH', url: '/api/operations/routines/steps/l-1', body: { duration_minutes: 90 } },
      { method: 'POST', url: '/api/operations/plan-vendors', body: wire(vendorBody(v, 'l-1', 'v-kettle', null)) },
      { method: 'PATCH', url: '/api/operations/vendor-directory', body: { id: 'v-kettle', instagramTag: 'tinkettle' } },
    ], 'five requests, the bodies the rule’s own for the boxes typed');
    assert.deepEqual(told, { added: [DINNER.date], part: 0, cancel: 0 }, 'onAdded told the day');
    assert.deepEqual(marked(tree, 'data-time-form-outcome'), []);
  });
});

test('A17 what it says (RUN): a blank SUBCATEGORY — the rule’s sentence, its box red, nothing sent, cleared by the next edit; the first write refused — "none", every step listed, the form open; a later write refused — "part", Close, every box shut, a second press sends nothing, the calendar told once', async () => {
  const listedSteps = (tree: React.ReactNode): unknown[][] => elementsIn(only(marked(tree, 'data-time-form-outcome'), 'outcome').props.children as React.ReactNode)
    .filter((el) => el.type === 'li').map((li) => [li.props['data-time-form-step'], li.props['data-time-form-state'], li.props.className, li.props.children]);
  const shown = (outcome: readonly ExpenseOutcome[]): unknown[][] => outcome.map((o) => [o.step, o.state, o.state === 'failed' ? 'text-status-danger' : 'text-text-muted', outcomeWords(o)]);
  const boxesOf = (tree: React.ReactNode): El[] => elementsIn(tree).filter((el) => el.props['data-time-form-box'] !== undefined && el.type !== 'div');
  // A blank SUBCATEGORY.
  await withStandIn({ ...OPEN, ...SHEET_ROUTES }, async (sent) => {
    const { form, told } = await opened();
    typeBoxes(form, { date: BRIEF.date, start: BRIEF.start });
    pickAccount(form, '6100');
    let tree: React.ReactNode = await addPressed(form);
    const refused = only(marked(tree, 'data-time-form-refused'), 'refusal');
    assert.deepEqual([refused.props['data-time-form-refused'], refused.props.className, refused.props.role, refused.props.children], ['name', SAID, 'alert', requiredWords('name')], 'the rule’s sentence, under the button');
    assert.equal(boxIn(tree, 'subAccountName').props.className, `${INPUT} border-status-danger`, 'its box red');
    assert.deepEqual(boxesOf(tree).filter((el) => el.props['data-time-form-box'] !== 'subAccountName' && String(el.props.className).includes('border-status-danger')), [], 'no other box red');
    assert.equal(sent.length, 2, 'nothing sent');
    tree = typeBoxes(form, { subAccountName: BRIEF.subAccountName });
    assert.deepEqual([marked(tree, 'data-time-form-refused'), boxIn(tree, 'subAccountName').props.className], [[], INPUT], 'cleared by the next edit');
    assert.deepEqual(told, { added: [], part: 0, cancel: 0 });
  });
  // The first write refused: nothing added, every step listed, the form open — and the next press adds it.
  const refusedFirst: Record<string, Reply> = { ...OPEN, ...SHEET_ROUTES, 'POST /api/operations/routines': json(400, { message: 'the stop could not be made — the stand-in refused it' }) };
  await withStandIn(refusedFirst, async (sent) => {
    const { form, told } = await opened();
    typeBoxes(form, BRIEF);
    pickAccount(form, '6100');
    let tree: React.ReactNode = await addPressed(form);
    const outcome = only(marked(tree, 'data-time-form-outcome'), 'outcome');
    assert.deepEqual([outcome.props['data-time-form-outcome'], outcome.props.role], ['none', 'alert']);
    const words = only(elementsIn(outcome.props.children as React.ReactNode).filter((el) => el.type === 'p'), 'its words');
    assert.deepEqual([words.props.className, words.props.children], [SAID, ADD_EVENT_NOT_ADDED_WORDS]);
    assert.deepEqual(listedSteps(tree), shown(withNotTried([stepSaid('stop', 'failed', 'the stop could not be made — the stand-in refused it')])), 'every step listed');
    assert.equal(only(marked(tree, 'data-time-form-cancel'), 'cancel').props.children, ADD_EVENT_CANCEL_WORDS);
    assert.equal(only(marked(tree, 'data-time-form-submit'), 'submit').props.disabled, false, 'the form open');
    assert.deepEqual(boxesOf(tree).filter((el) => el.props.disabled === true).map((el) => el.props['data-time-form-box']), ['frequency'], 'every box open but FREQUENCY on a one-time row');
    assert.deepEqual([sent.length, told.part, told.added], [3, 0, []]);
    refusedFirst['POST /api/operations/routines'] = SHEET_ROUTES['POST /api/operations/routines'];
    tree = await addPressed(form);
    assert.deepEqual(told.added, [BRIEF.date], 'pressed again, it is added');
  });
  // A later write refused: part, Close, every box shut, a second press sends nothing, the calendar told once.
  await withStandIn({ ...OPEN, ...SHEET_ROUTES, 'PATCH /api/operations/routines/steps/l-1': json(400, { message: 'that line takes no such length' }) }, async (sent) => {
    const { form, told } = await opened();
    typeBoxes(form, BRIEF);
    pickAccount(form, '6100');
    let tree: React.ReactNode = await addPressed(form);
    assert.equal(only(marked(tree, 'data-time-form-outcome'), 'outcome').props['data-time-form-outcome'], 'part');
    assert.equal(only(elementsIn(only(marked(tree, 'data-time-form-outcome'), 'outcome').props.children as React.ReactNode).filter((el) => el.type === 'p'), 'its words').props.children, ADD_EVENT_PART_ADDED_WORDS);
    assert.deepEqual(listedSteps(tree), shown(withNotTried([step('stop', 'written'), step('line', 'written'), stepSaid('minutes', 'failed', 'that line takes no such length')])));
    assert.equal(only(marked(tree, 'data-time-form-cancel'), 'cancel').props.children, ADD_EVENT_CLOSE_WORDS, 'Close');
    assert.deepEqual(boxesOf(tree).filter((el) => el.props.disabled !== true).map((el) => el.props['data-time-form-box']), [], 'every box shut');
    assert.equal(coaIn(tree).props.disabled, true, 'CATEGORY shut');
    assert.equal(only(marked(tree, 'data-time-form-submit'), 'submit').props.disabled, true);
    assert.deepEqual([sent.length, told.part], [5, 1], 'the calendar told once');
    tree = await addPressed(form);
    assert.deepEqual([sent.length, told.part, told.added], [5, 1, []], 'a second press sends nothing');
    assert.equal(only(marked(tree, 'data-time-form-outcome'), 'outcome').props['data-time-form-outcome'], 'part', 'still shut');
    press(only(marked(tree, 'data-time-form-cancel'), 'cancel'), 'onClick');
    assert.equal(told.cancel, 1, 'Close shuts it');
  });
});

test('A18 what it may not do: no fetch, no route, no storage; one addRow; the four workbench imports; the thrown line; INPUT and LABEL exported by CorrectEventForm and imported here — and (RUN) a books read that fails is said in ENTITY’s place, no book reads NO_BOOK_WORDS, a vendors read that fails is said under VENDOR', async () => { // EVENTEDIT-01 (2026-12-24): four, the leaf of an edit the fourth — "the three workbench imports" until then
  const form = code(FORM);
  assert.doesNotMatch(form, /\bfetch\s*\(/);
  assert.equal(form.includes('/api/'), false, 'no route');
  assert.doesNotMatch(form, /localStorage|sessionStorage|document\.cookie|indexedDB/, 'nothing stored in the browser');
  assert.equal(count(form, 'addRow('), 1);
  assert.deepEqual(new Set([...form.matchAll(/\b(use[A-Z]\w*)\(/g)].map((m) => m[1])), new Set(['useState', 'useEffect']), 'its hooks');
  assert.deepEqual([...form.matchAll(/(?:^|\n)import\s+([^;]*?)\s+from\s+'([^']+)';/g)].filter((m) => m[2].includes('/workbench/')).map((m) => [m[1], m[2]]), [
    ['CoaSelect', '@/components/workbench/operations/routines/CoaSelect'],
    ['FrequencyBox', '@/components/workbench/operations/ledger/FrequencyBox'],
    ['{ addRow, readRowBooks, readRowVendors, type RowBooks }', '@/components/workbench/operations/ledger/rowAdd'], ['{ editRow, type RowEdit }', '@/components/workbench/operations/ledger/rowEdit'], // EVENTEDIT-01 (2026-12-24): and the fourth, on this line — rowAdd’s alone until then
  ], 'four imports from the workbench'); // EVENTEDIT-01 (2026-12-24): 'three imports from the workbench' until then
  assert.match(form, /\} catch \(error\) \{\s*setThrown\(addEventThrownWords\(error instanceof Error \? error\.message : String\(error\)\)\);\s*\} finally \{\s*setBusy\(false\);\s*\}/, 'what is thrown is said; busy ends in finally');
  const look = code(LOOK).split('\n');
  assert.equal(look[36].trimEnd(), `export const INPUT = '${INPUT}';`);
  assert.equal(look[37].trimEnd(), `export const LABEL = '${LABEL}';`);
  assert.deepEqual([INPUT, LABEL], ['w-full bg-white border border-border rounded px-1.5 py-1 text-[11px] font-mono text-text-primary outline-none focus:border-brand-purple', 'block text-[9px] uppercase tracking-wider text-text-muted mb-0.5']);
  assert.equal(lineCount(LOOK), 231);
  assert.match(form, /^import \{ INPUT, LABEL \} from '@\/components\/hub\/CorrectEventForm';$/m);
  assert.match(form, /^import \{ PUBLISH_BUTTON, SAID, STATE \} from '@\/components\/hub\/CalendarDayStory';$/m);
  // RUN — what was thrown, said where the form is.
  await withStandIn({ ...OPEN, ...SHEET_ROUTES, 'POST /api/operations/routines': BROKEN }, async () => {
    const { form: opened1, told } = await opened();
    typeBoxes(opened1, BRIEF);
    pickAccount(opened1, '6100');
    const tree = await addPressed(opened1);
    const thrown = only(marked(tree, 'data-time-form-thrown'), 'thrown line');
    assert.deepEqual([thrown.props.className, thrown.props.role, thrown.props.children], [SAID, 'alert', addEventThrownWords(BROKEN_WORDS)]);
    assert.deepEqual([marked(tree, 'data-time-form-outcome'), told.added, told.part], [[], [], 0]);
    const submit = only(marked(tree, 'data-time-form-submit'), 'submit');
    assert.deepEqual([submit.props['aria-busy'], submit.props.disabled], [false, false], 'busy ended');
  });
  // RUN — a books read that fails, said in ENTITY's place.
  await withStandIn({ ...OPEN, 'GET /api/entities': json(500, { error: 'the books are resting' }) }, async () => {
    const tree = (await opened()).form.draw();
    const book = boxIn(tree, 'book');
    assert.deepEqual([book.type, book.props['data-time-form-books-failed'], book.props.role, book.props.className, book.props.children], ['p', true, 'alert', SAID, booksUnreadWords('the books are resting')]);
    assert.equal(coaIn(tree).props.books, undefined, 'CATEGORY handed no books');
  });
  // RUN — no book.
  await withStandIn({ ...OPEN, 'GET /api/entities': json(200, { entities: [] }) }, async () => {
    const tree = (await opened()).form.draw();
    const book = boxIn(tree, 'book');
    assert.deepEqual([book.type, book.props['data-time-form-no-book'], book.props.className, book.props.children], ['p', true, SAID, NO_BOOK_WORDS]);
    assert.equal(coaIn(tree).props.entityId, '', 'no book picked');
  });
  // RUN — a vendors read that fails, said under VENDOR.
  await withStandIn({ ...OPEN, 'GET /api/operations/vendor-directory': json(500, { error: 'the directory is closed' }) }, async () => {
    const tree = (await opened()).form.draw();
    const failed = only(marked(tree, 'data-time-form-vendors-failed'), 'vendors line');
    assert.deepEqual([failed.props.className, failed.props.role, failed.props.children], [SAID, 'alert', vendorsUnreadWords('the directory is closed')]);
  });
});

// ── A19–A22 · THE GRID, ITS FILE, THE REGISTRY, THE PAGE AND THE LAW ─────────────────────────────────────────────────

test('A19 the grid’s slot: :3, :137, :565, :857 as ruled; the prop named three times; 1,253 lines', () => {
  const lines = code(GRID).split('\n');
  assert.equal(lines[2].trimEnd(), "import { useState, useMemo, useRef, useEffect, type ReactNode } from 'react';");
  assert.equal(squeeze(lines[136]), 'enableHubChrome?: boolean; toolbarAction?: ReactNode;');
  assert.match(squeeze(comments(GRID).split('\n')[136]), /^\/\*\* ADDEVENT-01 \(2026-12-23\): one more control at the head of the toolbar.s right side, before Today .* \*\/$/);
  assert.equal(squeeze(lines[564]), 'enableHubChrome = false, toolbarAction,');
  assert.equal(squeeze(lines[856]), '<div className={toolbarRightClass}>{toolbarAction}');
  assert.match(lines[857], /<button onClick=\{goToToday\}/, 'Today right after it');
  assert.equal(count(code(GRID), 'toolbarAction'), 3);
  assert.equal(lineCount(GRID), 1253);
});

test('A20 the grid’s file: :46, :181, :327, :376 as ruled; 428 lines; :201, :208, :217 hold what they held', () => {
  const lines = code(HUB).split('\n');
  assert.equal(squeeze(lines[45]), "import CorrectEventForm, { type EditableEvent } from '@/components/hub/CorrectEventForm'; import TimeRowForm from '@/components/hub/TimeRowForm'; import { ADD_EVENT_OPEN_WORDS } from '@/lib/hub/addEvent'; import { EDIT_EVENT_OPEN_WORDS, timeEditOf } from '@/lib/hub/eventEdit';"); // EVENTEDIT-01 (2026-12-24): the edit’s import after addEvent’s — addEvent’s the last on the line until then
  assert.match(squeeze(comments(HUB).split('\n')[45]), /^\/\/ ADDEVENT-01 \(2026-12-23\): the calendar adds a row of the time sheet .* On this line, so no cited line moves\.$/);
  assert.equal(squeeze(lines[180]), 'const [editEvent, setEditEvent] = useState<EditableEvent | null>(null); const [adding, setAdding] = useState(false); const [editAt, setEditAt] = useState<ReturnType<typeof timeEditOf>>(null);'); // EVENTEDIT-01 (2026-12-24): editAt after adding — the two states alone until then
  assert.equal(squeeze(lines[326]), 'enableHubChrome={true} toolbarAction={isDemo ? undefined : <button type="button" onClick={() => setAdding(true)} className="px-3 py-1.5 text-sm font-medium rounded-md transition-colors bg-brand-purple-hover text-white shadow-sm" data-time-form-open>{ADD_EVENT_OPEN_WORDS}</button>}');
  assert.equal(squeeze(lines[375]), ')}{!isDemo && adding && <TimeRowForm onCancel={() => setAdding(false)} onAdded={() => { setAdding(false); timeSaved(); }} onPartAdded={timeSaved} />}{!isDemo && editAt !== null && <TimeRowForm onCancel={() => setEditAt(null)} onAdded={() => { setEditAt(null); setDetailEvent(null); timeSaved(); }} onPartAdded={() => { setDetailEvent(null); timeSaved(); }} edit={editAt} />}'); // EVENTEDIT-01 (2026-12-24): the form mounted a second time, on a row, after its first — the one mount alone until then
  const hub = code(HUB);
  assert.deepEqual([count(hub, '<TimeRowForm'), count(hub, 'data-time-form-open'), count(hub, 'TimeRowForm')], [2, 1, 4], 'the form mounted twice, one button to add — the import, its path and its two mounts'); // EVENTEDIT-01 (2026-12-24): [1, 1, 3] until then — one form, one button, the import, its path and its mount
  assert.equal(lineCount(HUB), 428);
  assert.ok(lines[200].includes('fetch(`/api/calendar?from=${range.from}&to=${range.to}`)') && lines[207].includes('isRenderedCalendarSource(e.source)') && lines[216].includes('readLedger(range.from, range.to)'), ':201, :208 and :217 hold what the registry cites');
});

test('A21 the registry and the page: PARTIAL, the two beats; the three sentences whole; the write cited at the line that calls addRow; 761 and 86 lines', () => {
  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  if (cal === undefined) return assert.fail('the Calendar row');
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true });
  assert.equal(cal.why, 'the Time tab\'s rows and the Travel tab\'s bookings on one grid, with each day\'s total; a Time row\'s Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel, and Add event adds a new row to the time sheet from the grid — a receipt is not attached anywhere yet — and the other tabs link in when they are finished'); // EVENTBOX-01 (2026-12-23): re-stated by ruling — '… a Time row\'s went or skipped, why, how it went and what got done are written from its panel …' until then
  assert.ok(cal.citation.endsWith(' · no commit: no POST since ONEOFF-01 on the events route — no calendar row is added; a Time row\'s record and WHY are the time sheet\'s, written from its panel through the sheet\'s own rules and writers, and a new row is the time sheet\'s too, added by Add event through the sheet\'s own leaf (each named in the note beside ownTable above) · no decide: no persisted draft'));
  assert.equal(cal.customer, 'What you enter on the time sheet and what you book in Travel show on one grid, with what each day costs; open a Time row there to set its Attendance Status, Purpose, Reflection, Rating and Actual Cost, and press Add event to add a new row — it is saved to your time sheet — and the other tabs join it when they are finished.'); // EVENTBOX-01 (2026-12-23): re-stated by ruling — '… open a Time row there to mark it went or skipped and write why, how it went and what you got done, and press Add event …' until then
  const n = code(FORM).split('\n').findIndex((line) => line.includes('addRow(')) + 1;
  assert.equal(n, 125); // EVENTEDIT-01 (2026-12-24): :97 until then — the edit’s header bullet, import lines and states stand above it · EVENTEDIT-02 (2026-12-24): :118 until then — the question’s header bullet, its chip and its state stand above it
  const notes = comments(REGISTRY);
  assert.ok(notes.includes(`src/components/hub/TimeRowForm.tsx:${n} (ADDEVENT-01, 2026-12-23: a NEW row of the time sheet — through rowAdd.ts addRow, by the sheet's own rule and the writers "+ expense" takes; no calendar_events row)`), 'the write, at the line that calls addRow');
  assert.ok(notes.includes('ADDEVENT-01 (2026-12-23): a row is added from the calendar — "+ Add event" opens the calendar\'s form (src/components/hub/TimeRowForm.tsx), which adds a row of the time sheet through the sheet\'s own leaf (ledger/rowAdd.ts addRow — the sheet\'s rule, then the sheet\'s writers in the sheet\'s order); the row is Time\'s object, not the calendar\'s own; no calendar row is added and the events route still exports no POST; still the two beats, still PARTIAL.'), 'the note above the row');
  assert.ok(squeeze(comments(PAGE).split('\n')[69]).endsWith('THE CALENDAR ADDS A ROW OF THE TIME SHEET: "+ Add event" stands on the grid\'s toolbar (the grid\'s own button and form — the page mounts the grid alone, as before); what it adds is a row of the time sheet, written through the sheet\'s own leaf, never a calendar row; POST is still gone from the events route, and the one-off law holds the door to that.'), 'the page’s note, on :70');
  assert.equal(count(code(PAGE), '<HubCalendar fillRoom />'), 1, 'the page mounts the grid alone');
  assert.deepEqual([lineCount(REGISTRY), lineCount(PAGE)], [761, 86]);
});

test('A22 the law: the clause on :3751 and its note with no apostrophe; :3739, :3740 and :3748 as main holds them; :3730 and the pass line as ruled; 11,254 lines', () => {
  const lines = code(LAW).split('\n');
  const notes = comments(LAW).split('\n');
  const clause = lines[3750];
  assert.ok(clause.startsWith("  if (/INSERT INTO calendar_events/.test(evRoute)) oneoffFail(`${ONEOFF_EV_ROUTE} inserts a row`); { const ADD_FORM = 'src/components/hub/TimeRowForm.tsx'; const ADD_RULES = 'src/lib/hub/addEvent.ts'; const ADD_LEAF = 'src/components/workbench/operations/ledger/rowAdd.ts'; const ADD_RULE = 'src/lib/operations/newRow.ts'; const ADD_GRID = 'src/components/hub/HubCalendar.tsx';"), 'after the INSERT check, on its line');
  for (const piece of [
    'violations.push(`one-off law: ${m} (ADDEVENT-01)`)',
    'for (const f of absent) addFail(',
    'for (const f of [ADD_FORM, ADD_RULES, ADD_RULE]) { const body = codeOf(f); if (/\\bfetch\\s*\\(/.test(body))',
    "if (body.includes('/api/'))",
    "const TAKES = ['CoaSelect from @/components/workbench/operations/routines/CoaSelect', 'FrequencyBox from @/components/workbench/operations/ledger/FrequencyBox', 'addRow, readRowBooks, readRowVendors from @/components/workbench/operations/ledger/rowAdd'];",
    'const adds = [...form.matchAll(/\\baddRow\\(/g)].length; if (adds !== 1)',
    "if (routes.length !== 1 || routes[0] !== '/api/entities')",
    'if (!/const WRITERS: NewRowWriters = \\{ createOneOff, readOneOffLine, setLineMinutes, addVendor, setVendor, setVendorTag, setStopRecord \\};/.test(leaf))',
    'if (handed !== 1 || !/\\brunNewRow\\(read, WRITERS\\)/.test(leaf))',
    "s === 'react' || s.startsWith('react/') || s.startsWith('react-dom')",
    'if (mounts !== 1 || !/\\{!isDemo && adding && <TimeRowForm\\b/.test(grid))',
    'if (opens !== 1 || !/toolbarAction=\\{isDemo \\? undefined : <button\\b',
    'for (const f of shellFiles.filter((s) => s !== ADD_GRID))',
  ]) assert.ok(clause.includes(piece), `the clause holds ${piece}`);
  assert.equal(count(clause, "'") % 2, 0, 'its quotes in pairs (the activity law reads the file with them taken out)');
  const note = squeeze(notes[3750]);
  assert.ok(note.startsWith('// ADDEVENT-01 (2026-12-23): THE CALENDAR ADDS A ROW OF THE TIME SHEET, THROUGH THE LEAF OF THE SHEET ALONE.') && note.endsWith('The scans above stand as they were: the form and the control of EVENT-01 stay refused by name, and the events route still exports no POST. On this line, so the file keeps its 11,254 lines.'));
  assert.equal(note.includes("'"), false, 'its note holds no apostrophe');
  // :3739, :3740 and :3748 — the scans of EVENT-01's form by its name, of its control and of its file — each held by the sha256 of main's line (days02.test.ts L1's way), so their words are not said again here.
  for (const [at, hash] of [
    [3739, '336e0cdb28ef041e52bf5dc8356a33b43ccbca4d9d9f8be3e3edaddfefddc8a9'],
    [3740, 'dbff5be0447ba74bbbc95b05bf31e76a844f470a4060a877cd3c4755048d615f'],
    [3748, '0907e5fd5fad7c7ea0152af48c29bf627597cf2fbb9cc37cfb5ffd926bead0d0'],
  ] as const) assert.equal(sha256(lines[at - 1].trimEnd()), hash, `:${at} as main holds it`);
  const section = squeeze(notes[3729]);
  assert.ok(section.startsWith('// 1. The calendar\'s import tree adds no row of its own ("authors nothing" stood here until ADDEVENT-01') && section.endsWith('the form and the control of EVENT-01 stay gone by name, and the one door that stands since, the form of a new Time row, adds a row of the time sheet through the leaf of the sheet and is held to that on the last line of this section.'), ':3730 as ruled');
  assert.deepEqual([3685, 3687, 3688, 3689].map((i) => squeeze(notes[i])), [
    '// ELSE. The calendar is the view and, since ADDEVENT-01, a door to the time sheet. Three laws:',
    "// 1. /calendar ADDS NO ROW OF ITS OWN. Nothing in the page's import tree",
    '// mounts the add form of EVENT-01 or its control, POSTs to the events',
    '// route or mounts the place lookup; the route exports no POST; its one door adds a time-sheet row.',
  ], 'the header');
  assert.ok(lines[3825].includes("✔ The one-off law passed — /calendar's tree mounts no add form or control of EVENT-01, no place lookup and no POST to the events route, and the route exports none; its one door, the form of a new Time row, adds a row of the time sheet through the leaf of the sheet (ADDEVENT-01); the routines surface picks from one entity's chart;"), 'the pass line');
  assert.equal(lineCount(LAW), 11254);
});
