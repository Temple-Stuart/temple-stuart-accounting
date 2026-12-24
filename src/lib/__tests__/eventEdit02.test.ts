/**
 * EVENTEDIT-02 (Alex, 2026-12-24) — EDIT EVENT ON A DAY OF A REPEATING EVENT: the edit asks the time sheet's own question — this day only,
 * or this day and every day after — before anything is sent, and each box is then written as the sheet writes that answer
 * (ledger/rowEdit.ts editRow, through cellSaves.ts saveDayCell). And two fixes to an edit of any row: ENTITY typed back to its own book is
 * not left to save; ITEMS typed beside a VENDOR cleared are refused, never said saved and gone.
 *
 * THE ROWS are the time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the house's stand-in database (liveStopFixture.ts), in a
 * made-up week far ahead of the real clock: a walk on one day with no vendor; a lunch on one day with a vendor and its ITEMS; a swim on five
 * days with no vendor; a roll on five days whose vendor and ITEMS are kept for every day; a watch from 22:00 on five days that ends the next
 * day. Beside them, where a test asks for it: a plan with no line of its own. Each plan's rule is the one the sheet's FREQUENCY compiles, so its
 * box opens holding its pick. THE ROUTES are a stand-in in this file, and it holds state, as eventEdit01.test.ts's does — here taught the
 * routines PATCH's split, by that route's contract and by its own pure rules (splitDays.ts): this day only — the day joins the plan's removed
 * days and stands as a one-off of its own, the change on it, the plan's every-day vendor given to it as its own; this day and every day after —
 * the plan ends the day before and a copy carries on from the day, the change on it; and by the plan-vendors route's grain, a day's own vendor
 * refused where the plan keeps one for every day. A request it was told nothing of is this test's error, thrown by name. THE FORM is drawn and
 * run as eventEdit01.test.ts runs it, the real fetch put back after each run. Made-up everything: places, vendors, tags, days, amounts and words.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { code, comments, rejoin } from '../sourceText';
import { OWNER, slugOf, standIn, tablesOf, type Plan } from './liveStopFixture';
import { taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { shiftDay } from '../budget/reportView';
import {
  CHANGE_DAY_QUESTION, CHANGE_DAY_WORDS, END_AT_START_WORDS, FREQUENCY_SKIPS_DAY_WORDS, ITEMS_CELL_NO_VENDOR_WORDS, ONE_TIME_WORDS, RECURRING_WORDS, REMOVE_DAYS_AFTER_WORDS,
  REPEATING_DATE_WORDS, REPEATING_ROW_WORDS, REPEATING_WHOLE_WORDS, bookWordOf, boxTextOf, dayCellAsk, dayTypedWords, endDateBeforeWords, entityPickValue, frequencyRuleOf, headWordOf,
  ledgerFailedWords, requiredWords, timeTypedWords, type LedgerEditing, type LedgerRecording, type LedgerSheetRow, type PlanCellWrite, type TypedColumn,
} from '../operations/ledger';
import {
  nextRowEdit, rowEditAsk, rowEditLostWords, rowEditOrder, rowEditSplitFound,
  type RowEditAsk, type RowEditAt, type RowEditBoxes, type RowEditReach, type RowEditStep,
} from '../operations/editedRow';
import { editAskOf, editBoxesOf, editDraftOf, editEventThrownWords, editSavedWords, editStoppedWords, editTouched, editTyped, timeEditOf, type EditDraft } from '../hub/eventEdit';
import { ADD_EVENT_COLUMNS, ADD_EVENT_FIELD, type AddEventColumn } from '../hub/addEvent';
import { timeTileId, timeTileRowOf } from '../hub/mapTimeRows';
import { TOOL_REGISTRY } from '../toolRegistry';
// The routes' own pure rules, which the stand-in applies a write by.
import {
  EMPTY_WINDOW_WORDS, END_TIME_REQUIRED_WORDS, START_TIME_REQUIRED_WORDS, allDayTimeInput, clockOfRule, clockOfTime, compileFormToRRule, frequencyWords, isOnceRRule, sameClock, withClock,
} from '../operations/rruleHelpers';
import { SPLIT_ALONE_WORDS, changeCarriesMoney, readSplit, splitColumns, splitDays, splitRoutineName } from '../operations/splitDays';
import { isStop, roleInput } from '../operations/stopRole';
import { readLocationClass } from '../operations/locationClass';
import { readPlace } from '../operations/stay';
import { lineActivityInput, lineMinutesInput } from '../operations/routineInput';
import { carriesPlanMoney, editedPlanMoney, planMoney, type PlanBook } from '../operations/planMoney';
import {
  ITEMS_HELD_BY_DAYS_WORDS, grainAllows, itemsAfter, lineItemsAllow, readInstagramTag, readPlannedItems, readVendorName, takenBy, vendorFits, writeFor,
  type HeldVendor, type Refusal,
} from '../operations/planVendor';
import { rekeyOneOffDate, rekeyPlan, type RekeySchedule } from '../operations/routineRekey';
import { ENTITY_MOVES_ALONE_WORDS, bookMove } from '../operations/bookMove';
import type { RoutineForm } from '../../components/workbench/operations/routines/types';
import { editRow } from '../../components/workbench/operations/ledger/rowEdit';
import { saveDayCell, type CellVendors } from '../../components/workbench/operations/ledger/cellSaves';
import FrequencyBox from '@/components/workbench/operations/ledger/FrequencyBox';
import TimeRowForm from '@/components/hub/TimeRowForm';
import { SAID } from '@/components/hub/CalendarDayStory';

Object.assign(globalThis, { React });

const RULE = 'src/lib/operations/editedRow.ts';
const LEAF = 'src/components/workbench/operations/ledger/rowEdit.ts';
const RULES = 'src/lib/hub/eventEdit.ts';
const FORM = 'src/components/hub/TimeRowForm.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const REGISTRY = 'src/lib/toolRegistry.ts';
const LAW = 'scripts/assert-tool-registry.ts';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const lineCount = (file: string): number => whole(file).split('\n').length - 1;
/** A value as it crosses the wire: JSON and back. */
const wire = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

// ── THE MADE-UP WEEK ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The day most rows are opened on — a Wednesday far ahead of the real clock, so every row is planned; the repeating plans run from two days before it to two days after. */
const D = '2042-05-14';
const day = (n: number): string => shiftDay(D, n);
const FIRST_DAY = day(-2);
const LAST_DAY = day(2);
/** A pick as the sheet's own FREQUENCY compiles it — at this clock, from this day. */
const ruleOf = (pick: string, clock: string, from: string): string => { const read = frequencyRuleOf(pick, clock, from); if (!read.ok) throw new Error(`eventEdit02: ${pick} at ${clock} compiles to no rule: ${read.words}`); return read.rule; };
const DAILY = 'FREQ=DAILY';
const EVERY_OTHER_DAY = 'FREQ=DAILY;INTERVAL=2';
/** A pick that falls on no Wednesday. */
const SUNDAYS = 'FREQ=WEEKLY;BYDAY=SU';
/** A walk at 10:00 for an hour and a half, no vendor — a one-off. */
const WALK: Plan = { id: 'dune-walk', kind: 'Dune Walk', account: '9960', day: D, start: '10:00', minutes: 90, dollars: 14 };
/** A lunch at 12:00 for an hour, its vendor and its ITEMS that day's — a one-off. */
const LUNCH: Plan = { id: 'pier-lunch', kind: 'Pier Lunch', account: '9500', day: D, start: '12:00', minutes: 60, dollars: 22, vendor: { name: 'Lantern Cafe', tag: 'made.up_lanterncafe', items: 'a made-up bowl of dune soup' } };
/** A swim at 07:30 for 45 minutes on five days, no vendor. */
const SWIM: Plan = { id: 'tide-swim', kind: 'Tide Swim', account: '9960', day: FIRST_DAY, start: '07:30', minutes: 45, dollars: 6, rule: ruleOf(DAILY, '07:30', FIRST_DAY), endDay: LAST_DAY };
/** A roll at 09:00 for half an hour on five days, its vendor and its ITEMS kept for every day. */
const ROLL: Plan = { id: 'morning-roll', kind: 'Morning Roll', account: '9500', day: FIRST_DAY, start: '09:00', minutes: 30, dollars: 4, rule: ruleOf(DAILY, '09:00', FIRST_DAY), endDay: LAST_DAY, vendor: { name: 'Dune Bakery', tag: 'made.up_dunebakery', items: 'one made-up dune roll' } };
/** A watch from 22:00 for eight hours on five days — each ends the next day. */
const WATCH: Plan = { id: 'harbour-watch', kind: 'Harbour Watch', account: '9960', day: FIRST_DAY, start: '22:00', minutes: 480, dollars: 11, rule: ruleOf(DAILY, '22:00', FIRST_DAY), endDay: LAST_DAY };
const WEEK: readonly Plan[] = [WALK, LUNCH, SWIM, ROLL, WATCH];
/** An hour at 20:00 on five days, on a plan with no line of its own: its TYPE is the plan's name, its money and its END TIME the plan's. */
const QUIET: Plan = { id: 'quiet-hour', kind: 'Quiet Hour', account: '9960', day: FIRST_DAY, start: '20:00', minutes: 60, dollars: 3, rule: ruleOf(DAILY, '20:00', FIRST_DAY), endDay: LAST_DAY };
const lineOf = (p: Plan): string => `${p.id}-line`;

// ── THE HOUSE — THE PLANS AS THEY STAND ─────────────────────────────────────────────────────────────────────────────

interface LineRow { readonly id: string; is_active: boolean; budget_amount: number | string | null; coa_code: string | null; step_order: number; activity: string; time_of_day: null; duration_minutes: number | null; items: string | null }
interface RoutineRow {
  readonly id: string; entity_id: string; name: string; role: string; location_class: string | null; place: string | null; is_active: boolean;
  start_date: Date | null; end_date: Date | null; removed_days: Date[]; covers_from: Date | null; covers_to: Date | null; budget_amount: string | null; coa_code: string | null;
  schedule_rrule: string; timezone: string; start_time: Date | null; end_time: Date | null; steps: LineRow[];
}
interface DirVendor { readonly id: string; vendor_name: string; readonly entity_id: string; readonly category: string | null; instagram_tag: string | null }
/** A vendor kept on a line — for one occurrence, or, its occurrence null, for every one. */
interface VendorRow { readonly id: string; lineId: string; occurrence: Date | null; vendorId: string; items: string | null; why: string | null }
interface House { readonly routines: RoutineRow[]; readonly directory: DirVendor[]; vendorRows: VendorRow[]; made: number }
interface Book { readonly id: string; readonly name: string; readonly entity_type: string }
interface ChartRow { readonly entity_id: string; readonly code: string; readonly name: string; readonly account_type: string }

/** The fixture's own books and chart, as its tables hold them. */
const BOOKS = tablesOf([]).entities as readonly Book[];
const CHART = tablesOf([]).chart_of_accounts as readonly ChartRow[];
/** Two vendors of the Personal book more: one that carries a tag, one that carries none. */
const EXTRA: readonly DirVendor[] = [
  { id: 'v-reef-kiosk', vendor_name: 'Reef Kiosk', entity_id: 'P', category: null, instagram_tag: 'made.up_reefkiosk' },
  { id: 'v-gull-pantry', vendor_name: 'Gull Pantry', entity_id: 'P', category: null, instagram_tag: null },
];

const bookIn = (id: string): Book => { const b = BOOKS.find((x) => x.id === id); if (b === undefined) throw new Error(`eventEdit02: no book ${id}`); return b; };
const planBookOf = (id: string): PlanBook => {
  const b = bookIn(id);
  return { id: b.id, name: b.name, entityType: b.entity_type, chart: CHART.filter((c) => c.entity_id === id).map((c) => ({ code: c.code, name: c.name, account_type: c.account_type, is_archived: false })) };
};
const routineIn = (house: Pick<House, 'routines'>, id: string): RoutineRow => { const r = house.routines.find((x) => x.id === id); if (r === undefined) throw new Error(`eventEdit02: the house holds no routine ${id}`); return r; };
const routineNamed = (house: House, name: string): RoutineRow => { const found = house.routines.filter((x) => x.name === name); if (found.length !== 1) throw new Error(`eventEdit02: the house holds ${found.length} routines named ${name}`); return found[0]; };
const lineAt = (house: House, lineId: string): { readonly routine: RoutineRow; readonly line: LineRow } | null => {
  const found = house.routines.flatMap((routine) => routine.steps.filter((line) => line.id === lineId).map((line) => ({ routine, line })));
  return found.length === 1 ? found[0] : null;
};
const vendorIn = (house: House, id: string): DirVendor => { const v = house.directory.find((x) => x.id === id); if (v === undefined) throw new Error(`eventEdit02: the directory holds no ${id}`); return v; };
const amountOf = (v: number | string | null): { toString(): string } | null => (v === null ? null : { toString: () => String(v) });
const clockOn = (minutes: number): Date => new Date(Date.UTC(1970, 0, 1, 0, minutes % 1440));
/** A plan's instant on a day, as the sheet keys its row: that day at its rule's clock — read in UTC, the house's one zone. */
function instantOn(r: RoutineRow, on: string): Date {
  if (r.timezone !== 'UTC') throw new Error(`eventEdit02: the house reads instants in UTC alone — ${r.id} is in ${r.timezone}`);
  const clock = clockOfRule(r.schedule_rrule);
  if (clock === null) throw new Error(`eventEdit02: ${r.id} holds no clock to key an occurrence by`);
  return new Date(`${on}T${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}:00.000Z`);
}

/**
 * The house over these plans: the routines as the fixture writes them — a repeating one with its END TIME, as the routes keep one; the directory of their
 * vendors and two more; each vendor kept for its one-off's one occurrence, and for every occurrence of a plan that repeats. The plans named in `lineless`
 * hold no line of their own: the money and the END TIME the plan's.
 */
function houseOf(plans: readonly Plan[], lineless: readonly string[] = []): House {
  const routines = structuredClone(tablesOf(plans).operations_routines) as RoutineRow[];
  for (const p of plans) {
    const r = routineIn({ routines }, p.id);
    if (p.rule !== undefined && r.start_time !== null && p.minutes !== undefined && p.minutes !== null) r.end_time = clockOn(r.start_time.getUTCHours() * 60 + r.start_time.getUTCMinutes() + p.minutes);
    if (lineless.includes(p.id)) { const [line] = r.steps.splice(0); r.budget_amount = line.budget_amount === null ? null : String(line.budget_amount); r.coa_code = line.coa_code; }
  }
  const directory: DirVendor[] = [
    ...plans.flatMap((p): DirVendor[] => (p.vendor === undefined ? [] : [{ id: `v-${slugOf(p.vendor.name)}`, vendor_name: p.vendor.name, entity_id: p.entity === undefined ? 'P' : p.entity, category: null, instagram_tag: p.vendor.tag === undefined ? null : p.vendor.tag }])),
    ...EXTRA.map((v) => ({ ...v })),
  ];
  const vendorRows = plans.flatMap((p): VendorRow[] => (p.vendor === undefined ? [] : [{ id: `pv-${p.id}`, lineId: lineOf(p), occurrence: p.rule === undefined ? instantOn(routineIn({ routines }, p.id), p.day) : null, vendorId: `v-${slugOf(p.vendor.name)}`, items: p.vendor.items === undefined ? null : p.vendor.items, why: null }]));
  return { routines, directory, vendorRows, made: 0 };
}

/** The tables as the house now holds them — a routine left out of this one read, by its name — each read a copy, the answer never sharing a row with the house. */
function tablesNow(house: House, leftOut: string | null) {
  const rows = house.vendorRows.flatMap((v) => {
    const at = lineAt(house, v.lineId);
    if (at === null) throw new Error(`eventEdit02: vendor row ${v.id} names no line of the house`);
    if (at.routine.name === leftOut) return [];
    const vendor = vendorIn(house, v.vendorId);
    return [{
      id: v.id, routine_id: null, step_id: v.lineId, task_id: null, occurrence_at: v.occurrence, items: v.items,
      vendor: { id: vendor.id, vendor_name: vendor.vendor_name, entity_id: vendor.entity_id, instagram_tag: vendor.instagram_tag }, booked_via_id: null, booked_via: null, why: v.why,
      routine: null, step: { activity: at.line.activity, routine_id: at.routine.id, routine: { name: at.routine.name, timezone: at.routine.timezone } }, task: null,
    }];
  });
  return structuredClone({ ...tablesOf([]), operations_routines: house.routines.filter((r) => r.name !== leftOut), planned_item_vendors: rows });
}
/** The sheet's own answer over the house, as the ledger route makes it: the caller's from and to, read at the real clock. */
const sheetAnswerOf = (house: House, from: string, to: string, leftOut: string | null) => taskLedgerAnswerOf(standIn(tablesNow(house, leftOut)), OWNER, { from, to }, new Date());
type SheetAnswer = { readonly sheet: readonly LedgerSheetRow[]; readonly recording: Readonly<Record<string, LedgerRecording>>; readonly editing: Readonly<Record<string, LedgerEditing>> };
/** The answer as the browser holds it: over the wire. */
const answerOf = async (house: House, from: string, to: string = from): Promise<SheetAnswer> => wire(await sheetAnswerOf(house, from, to, null)) as SheetAnswer;

/** The plan's row on that day, as the browser holds it, with its two entries — found by its routine and its day, this test's own way. */
async function atOf(house: House, routineId: string, on: string = D): Promise<RowEditAt> {
  const answer = await answerOf(house, on);
  const found = answer.sheet.flatMap((row) => { const e = answer.editing[row.key]; return e.plan && e.routineId === routineId && row.day === on ? [{ row, editing: e }] : []; });
  assert.equal(found.length, 1, `one row of ${routineId} on ${on}`);
  return { row: found[0].row, recording: answer.recording[found[0].row.key], editing: found[0].editing };
}
type Boxes = Readonly<Record<AddEventColumn, string>>;
type Typed = Readonly<Partial<Record<AddEventColumn, string>>>;
/** The row's own seventeen boxes, as the form holds them. */
const ownOf = (at: RowEditAt): Boxes => editBoxesOf(editDraftOf(at));
/** Those boxes with these typed over them; and the boxes typed, in the form's order. */
function typedOver(at: RowEditAt, typed: Typed): { readonly boxes: Boxes; readonly columns: readonly AddEventColumn[] } {
  return { boxes: { ...ownOf(at), ...typed }, columns: ADD_EVENT_COLUMNS.filter((c) => Object.prototype.hasOwnProperty.call(typed, c)) };
}
/** Those boxes typed one after another as the form types them — START DATE, START TIME and END TIME each carrying the end with it — and the boxes typed in. */
function typedInForm(at: RowEditAt, typed: Typed): { readonly boxes: Boxes; readonly columns: readonly AddEventColumn[] } {
  let held: EditDraft = editDraftOf(at);
  let columns: readonly AddEventColumn[] = [];
  for (const column of ADD_EVENT_COLUMNS) {
    const text = typed[column];
    if (text === undefined) continue;
    const after: EditDraft = column === 'vendor' ? { ...held, vendor: text } : { ...held, draft: editTyped(held.draft, ADD_EVENT_FIELD[column], text) };
    columns = editTouched(columns, held, after);
    held = after;
  }
  return { boxes: editBoxesOf(held), columns };
}
/** Every row of a routine in the days around the week, by its day: its seventeen boxes as the sheet now holds them. */
async function daysOf(house: House, routineId: string): Promise<Readonly<Record<string, Boxes>>> {
  const answer = await answerOf(house, day(-6), day(8));
  const rows = answer.sheet.flatMap((row): [string, Boxes][] => {
    const e = answer.editing[row.key];
    return e.plan && e.routineId === routineId ? [[row.day, ownOf({ row, recording: answer.recording[row.key], editing: e })]] : [];
  });
  assert.equal(new Set(rows.map(([on]) => on)).size, rows.length, `${routineId}: one row a day`);
  return Object.fromEntries(rows);
}
/** Those days, some of them only. */
const daysWhere = (days: Readonly<Record<string, Boxes>>, keep: (on: string) => boolean): Readonly<Record<string, Boxes>> => Object.fromEntries(Object.entries(days).filter(([on]) => keep(on)));
const vendorsOf = (house: House): CellVendors => ({ kind: 'read', vendors: house.directory.map((v) => ({ id: v.id, vendor_name: v.vendor_name, entity_id: v.entity_id, instagram_tag: v.instagram_tag })) });
/** The clock handed to a run — the rows are far ahead of it. */
const NOW = new Date('2036-03-06T08:00:00.000Z');

// ── THE ROUTES — A STAND-IN THAT HOLDS STATE ───────────────────────────────────────────────────────────────────────

interface Sent { readonly method: string; readonly url: string; readonly body: unknown }
type Body = Readonly<Record<string, unknown>>;
interface Answer { readonly status: number; readonly body: unknown }
type RouteName = 'routines' | 'line' | 'directory' | 'plan-vendors';
interface Routes {
  readonly sent: readonly Sent[];
  /** The route's next request — or, after so many more it takes, the one then — is refused, 400, in these words: nothing applied. */
  readonly refuse: (route: RouteName, words: string, after?: number) => void;
  /** The ledger's next read fails, 503, in these words. */
  readonly failRead: (words: string) => void;
  /** The ledger's next read leaves the routine of this name out. */
  readonly leaveOut: (name: string) => void;
}
const refusalOf = (r: Refusal): Answer => ({ status: r.status, body: { error: r.error, message: r.message } });
const invalid = (field: string, message: string): Answer => ({ status: 400, body: { error: 'Validation', field, message } });
const NAME_TAKEN: Answer = { status: 409, body: { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' } };
const NOT_FOUND: Answer = { status: 404, body: { error: 'Not found' } };
/** A request the stand-in was told nothing of — kept, and thrown by name. */
class Unheard extends Error {}

const ROUTINE_KEYS = ['name', 'start_date', 'end_date', 'start_time', 'end_time', 'role', 'location_class', 'place', 'entity_id', 'coa_code', 'budget_amount', 'cadence_mode', 'custom_rrule'];
const LINE_KEYS = ['activity', 'duration_minutes', 'coa_code', 'budget_amount', 'items'];
const keysHeld = (body: Body, keys: readonly string[], what: string): void => {
  const others = Object.keys(body).filter((k) => !keys.includes(k));
  if (others.length > 0) throw new Unheard(`${what} with ${others.join(', ')}`);
};

/** A day as the routines PATCH reads it (its parseDateOrNull): blank is none; else YYYY-MM-DD. */
function dayIn(v: unknown, field: string): { readonly ok: true; readonly value: Date | null } | { readonly ok: false; readonly answer: Answer } {
  if (v === null || v === undefined || v === '') return { ok: true, value: null };
  if (typeof v !== 'string') return { ok: false, answer: invalid(field, 'must be string YYYY-MM-DD or null') };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { ok: false, answer: invalid(field, 'must match YYYY-MM-DD') };
  const d = new Date(`${v}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw new Unheard(`a day the stand-in does not read: ${v}`);
  return { ok: true, value: d };
}
/** A time as the routes read it (parseTime.ts parseTimeOrNull): blank is none; else HH:MM, anchored on 1970-01-01. */
function timeIn(v: unknown, field: string): { readonly ok: true; readonly value: Date | null } | { readonly ok: false; readonly answer: Answer } {
  if (v === null || v === undefined || v === '') return { ok: true, value: null };
  if (typeof v !== 'string') return { ok: false, answer: invalid(field, 'must be string HH:MM or null') };
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  if (m === null) return { ok: false, answer: invalid(field, 'must match HH:MM') };
  const [hh, mm] = [Number(m[1]), Number(m[2])];
  if (hh > 23 || mm > 59) throw new Unheard(`a time the stand-in does not read: ${v}`);
  return { ok: true, value: new Date(Date.UTC(1970, 0, 1, hh, mm, 0, 0)) };
}
const dayKey = (d: Date | null): number | null => (d === null ? null : d.getTime());
const dateOf = (on: string): Date => new Date(`${on}T00:00:00.000Z`);

/**
 * PATCH /api/operations/routines/[id] with { split } — A DAY OF A REPEATING PLAN SPLIT OFF, by the route's contract, in its order: the split alone in the body, read by
 * its rule (splitDays.ts readSplit); the change on the new routine's columns and lines (splitColumns, the money against the plan's book); the split's plan
 * (splitDays) — a one-off, a day the plan does not happen on, every day after on its first day and a rule that skips the day refused in its words; the new
 * routine's name (splitRoutineName), refused where another holds it. Then the writes: the new routine; its lines, the plan's copied; the moved days' own vendor
 * rows carried to it; the plan's every-day vendor given to it — its own row on the day for this day only, an every-day row for every day after; and the
 * plan — the day among its removed days, or its end the day before.
 */
function routineSplit(house: House, r: RoutineRow, body: Body): Answer {
  if (Object.keys(body).length !== 1) return invalid('split', SPLIT_ALONE_WORDS);
  const read = readSplit(body.split);
  if (!read.ok) return invalid('split', read.words);
  const ask = read.ask;
  const times: { start?: Date | null; end?: Date | null } = {};
  if (ask.change !== null && ask.change.to === 'routine') {
    if ('start_time' in ask.change.body) { const t = timeIn(ask.change.body.start_time, 'start_time'); if (!t.ok) return t.answer; times.start = t.value; }
    if ('end_time' in ask.change.body) { const t = timeIn(ask.change.body.end_time, 'end_time'); if (!t.ok) return t.answer; times.end = t.value; }
  }
  const lines = r.steps.filter((line) => line.is_active);
  const rows = house.vendorRows.filter((v) => lines.some((line) => line.id === v.lineId));
  const held = rows.flatMap((v) => (v.occurrence === null ? [] : [v.occurrence]));
  const columns = splitColumns(
    { ...r, budget_amount: amountOf(r.budget_amount) }, lines.map((line) => ({ ...line, budget_amount: amountOf(line.budget_amount) })), ask, times,
    changeCarriesMoney(ask.change) ? planBookOf(r.entity_id) : null,
  );
  if (!columns.ok) return columns.status === 404 ? NOT_FOUND : invalid(columns.field, columns.words);
  const parted = splitDays(r, ask, columns.routine.schedule_rrule, held);
  if (!parted.ok) return invalid('split', parted.words);
  const name = splitRoutineName(r.name, ask);
  if (house.routines.some((x) => x.name === name)) return NAME_TAKEN;
  house.made += 1;
  const id = `r-made-${house.made}`;
  const { target } = parted;
  const { money } = columns.routine;
  const copyOf = new Map(columns.lines.map((line, n): [string, string] => [line.from, `${id}-line-${n + 1}`]));
  const lineTo = (from: string): string => { const to = copyOf.get(from); if (to === undefined) throw new Error(`eventEdit02: the split copied no line ${from}`); return to; };
  house.routines.push({
    id, entity_id: r.entity_id, name, role: columns.routine.role, location_class: columns.routine.location_class, place: columns.routine.place, is_active: r.is_active,
    start_date: dateOf(target.startDate), end_date: target.endDate === null ? null : dateOf(target.endDate), removed_days: target.removedDays.map(dateOf), covers_from: null, covers_to: null,
    budget_amount: money.amount, coa_code: money.coaCode, schedule_rrule: target.rule, timezone: r.timezone, start_time: columns.routine.start_time, end_time: columns.routine.end_time,
    steps: columns.lines.map((line) => ({ id: lineTo(line.from), is_active: true, budget_amount: line.money.amount, coa_code: line.money.coaCode, step_order: line.step_order, activity: line.activity, time_of_day: null, duration_minutes: line.duration_minutes, items: line.items })),
  });
  for (const v of rows) {
    if (v.occurrence === null) {
      house.made += 1;
      house.vendorRows.push({ id: `pv-made-${house.made}`, lineId: lineTo(v.lineId), occurrence: ask.reach === 'day' ? parted.dayAt : null, vendorId: v.vendorId, items: v.items, why: v.why });
      continue;
    }
    const to = parted.carry.get(v.occurrence.getTime());
    if (to !== undefined) { v.lineId = lineTo(v.lineId); v.occurrence = to; }
  }
  if ('removedDays' in parted.plan) r.removed_days = parted.plan.removedDays.map(dateOf); else r.end_date = dateOf(parted.plan.endDate);
  return { status: 200, body: { routine: { id: r.id }, split: { day: ask.day, reach: ask.reach, routine: { id } } } };
}

/** ENTITY to another book — the routines PATCH's move, by bookMove.ts's own plan; the stand-in moves a plan that holds no vendor row. */
function bookMoved(house: House, r: RoutineRow, target: Book, body: Body): Answer {
  if (Object.keys(body).some((key) => key !== 'entity_id' && key !== 'coa_code')) return invalid('entity_id', ENTITY_MOVES_ALONE_WORDS);
  if (house.vendorRows.some((v) => r.steps.some((s) => s.id === v.lineId))) throw new Unheard(`a book move of ${r.id}, which holds a vendor row`);
  const picked = typeof body.coa_code === 'string' ? body.coa_code.trim() : null;
  const plan = bookMove({
    routine: { coa_code: r.coa_code, budget_amount: amountOf(r.budget_amount) }, lines: r.steps.map((s) => ({ id: s.id, coa_code: s.coa_code, budget_amount: amountOf(s.budget_amount) })), vendorRows: [],
    source: { entityType: bookIn(r.entity_id).entity_type }, target: { word: bookWordOf(target.entity_type), book: planBookOf(target.id), vendors: house.directory.filter((v) => v.entity_id === target.id).map((v) => ({ id: v.id, vendor_name: v.vendor_name })) },
    picked, counts: { links: 0, coded: 0, otherBook: 0 },
  });
  if (!plan.ok) return { status: plan.status, body: { error: plan.status === 409 ? 'Conflict' : 'Validation', field: plan.field, message: plan.words } }; // as the route answers a refused plan (its MoveRefused), the plan's status 400 or 409
  const money = plan.money;
  if (money !== null) for (const s of r.steps) if (money.lines.includes(s.id)) s.coa_code = money.coaCode;
  if (money !== null && money.routine) r.coa_code = money.coaCode;
  const from = r.entity_id;
  r.entity_id = target.id;
  return { status: 200, body: { routine: { id: r.id }, moved: { from, to: target.id } } };
}

/** PATCH /api/operations/routines/[id] — the split alone; else the fields a cell sends, in the route's order and by its rules, the rows at the old instants moved to the new (routineRekey.ts). */
function routinePatch(house: House, id: string, body: Body): Answer {
  const r = house.routines.find((x) => x.id === id);
  if (r === undefined) return NOT_FOUND;
  if ('split' in body) return routineSplit(house, r, body);
  keysHeld(body, ROUTINE_KEYS, `PATCH /api/operations/routines/${id}`);
  if ('entity_id' in body) {
    const target = BOOKS.find((b) => b.id === body.entity_id);
    if (target === undefined) return NOT_FOUND;
    if (target.id !== r.entity_id) return bookMoved(house, r, target, body);
    throw new Unheard(`the own book of ${r.id} sent, with ${Object.keys(body).join(', ')}`);
  }
  let name = r.name;
  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0 || body.name.trim().length > 200) return invalid('name', 'required, max 200 chars');
    const trimmed = body.name.trim();
    if (trimmed !== r.name && house.routines.some((x) => x.id !== r.id && x.name === trimmed)) return NAME_TAKEN;
    name = trimmed;
  }
  let role = r.role;
  if (body.role !== undefined) { const read = roleInput(body.role); if (!read.ok) return invalid(read.field, read.message); role = read.role; }
  let amount = r.budget_amount;
  let account = r.coa_code;
  const sent = editedPlanMoney(body.budget_amount, body.coa_code, { amount: amountOf(r.budget_amount), account: r.coa_code });
  if (sent !== null) {
    const money = planMoney(sent, carriesPlanMoney(sent) ? planBookOf(r.entity_id) : null, 'routine', { amount: 'budget_amount', account: 'coa_code' });
    if ('error' in money) return invalid(money.error.field, money.error.message);
    amount = money.value.amount;
    account = money.value.coaCode;
  }
  let start = r.start_date;
  let end = r.end_date;
  if ('start_date' in body) { const read = dayIn(body.start_date, 'start_date'); if (!read.ok) return read.answer; start = read.value; }
  if ('end_date' in body) { const read = dayIn(body.end_date, 'end_date'); if (!read.ok) return read.answer; end = read.value; }
  if (start !== null && end !== null && start > end) return invalid('end_date', 'end_date must be on or after start_date');
  const effectiveRole = roleInput(role);
  if (!effectiveRole.ok) throw new Error(`eventEdit02: ${r.id} holds role ${role}`);
  const stored = roleInput(r.role);
  const wasAllDay = stored.ok && !isStop(stored.role);
  const allDay = allDayTimeInput(effectiveRole.role, body);
  if (!allDay.ok) return invalid(allDay.field, allDay.message);
  let startTime = r.start_time;
  let endTime = r.end_time;
  if (allDay.allDay) { startTime = null; endTime = null; } else {
    if ('start_time' in body) { const read = timeIn(body.start_time, 'start_time'); if (!read.ok) return read.answer; if (read.value === null) return invalid('start_time', START_TIME_REQUIRED_WORDS); startTime = read.value; }
    if ('end_time' in body) { const read = timeIn(body.end_time, 'end_time'); if (!read.ok) return read.answer; endTime = read.value; }
    if (wasAllDay && startTime === null) return invalid('start_time', START_TIME_REQUIRED_WORDS);
  }
  if (startTime !== null && endTime !== null && startTime.getTime() === endTime.getTime()) return invalid('end_time', EMPTY_WINDOW_WORDS);
  const startTimeWords = allDay.allDay ? allDay.start_time : startTime !== null ? startTime.toISOString().slice(11, 16) : '';
  const clock = clockOfTime(startTimeWords);
  let rule = r.schedule_rrule;
  if ('cadence_mode' in body || 'custom_rrule' in body) {
    try { rule = compileFormToRRule({ ...body, start_date: start === null ? '' : start.toISOString().slice(0, 10), start_time: startTimeWords } as unknown as RoutineForm); } catch (error) {
      return invalid('schedule_rrule', error instanceof Error ? error.message : String(error));
    }
  } else if (clock !== null && !sameClock(clockOfRule(r.schedule_rrule), clock)) rule = withClock(r.schedule_rrule, clock);
  if (isOnceRRule(rule)) {
    if (start === null) return invalid('start_date', 'a one-off needs its date — it cannot be cleared while the cadence is once');
    if (end === null) end = start;
  }
  if (('start_time' in body || 'end_time' in body) && startTime !== null && endTime === null && !isOnceRRule(rule)) return invalid('end_time', END_TIME_REQUIRED_WORDS);
  let locationClass = r.location_class;
  if ('location_class' in body) { const read = readLocationClass(body.location_class); if (!read.ok) return invalid('location_class', read.words); locationClass = read.value; }
  let place = r.place;
  if ('place' in body) { const read = readPlace(body.place); if (!read.ok) return invalid('place', read.message); place = read.place; }
  const ruleClock = clockOfRule(rule);
  const clockMoved = !sameClock(clockOfRule(r.schedule_rrule), ruleClock) && ruleClock !== null;
  const dateMoved = isOnceRRule(r.schedule_rrule) && isOnceRRule(rule) && dayKey(start) !== dayKey(r.start_date);
  if (clockMoved || dateMoved) {
    const before: RekeySchedule = { timezone: r.timezone, schedule_rrule: r.schedule_rrule, start_date: r.start_date, end_date: r.end_date, removed_days: r.removed_days };
    const after: RekeySchedule = { timezone: r.timezone, schedule_rrule: rule, start_date: start, end_date: end, removed_days: r.removed_days };
    const held = house.vendorRows.filter((v) => v.occurrence !== null && r.steps.some((s) => s.id === v.lineId));
    const instants = held.flatMap((v) => (v.occurrence === null ? [] : [v.occurrence]));
    const plan = dateMoved ? rekeyOneOffDate(before, after, instants) : rekeyPlan(before, after, instants, new Date());
    if (!plan.ok) return invalid(dateMoved ? 'start_date' : 'start_time', plan.message);
    const toOf = new Map(plan.moves.map((m) => [m.from.getTime(), m.to]));
    for (const v of held) { const to = v.occurrence === null ? undefined : toOf.get(v.occurrence.getTime()); if (to !== undefined) v.occurrence = to; }
  }
  Object.assign(r, { name, role, budget_amount: amount, coa_code: account, start_date: start, end_date: end, start_time: startTime, end_time: endTime, schedule_rrule: rule, location_class: locationClass, place });
  return { status: 200, body: { routine: { id: r.id } } };
}

/** PATCH /api/operations/routines/steps/[stepId] — the line's own fields, by the route's rules (routineInput.ts, planVendor.ts, planMoney.ts). */
function linePatch(house: House, lineId: string, body: Body): Answer {
  keysHeld(body, LINE_KEYS, `PATCH /api/operations/routines/steps/${lineId}`);
  const at = lineAt(house, lineId);
  if (at === null) return NOT_FOUND;
  const next: LineRow = { ...at.line };
  if (body.activity !== undefined) { const a = lineActivityInput(body.activity); if ('error' in a) return invalid(a.error.field, a.error.message); next.activity = a.value; }
  if (body.items !== undefined) {
    const items = readPlannedItems(body.items);
    if (!items.ok) return invalid('items', items.message);
    const held = house.vendorRows.filter((v) => v.lineId === lineId && v.items !== null).length;
    if (items.items !== null && held > 0) return { status: 409, body: { error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) } };
    next.items = items.items;
  }
  if (body.duration_minutes !== undefined) { const m = lineMinutesInput(body.duration_minutes); if ('error' in m) return invalid(m.error.field, m.error.message); next.duration_minutes = m.value; }
  const sent = editedPlanMoney(body.budget_amount, body.coa_code, { amount: amountOf(at.line.budget_amount), account: at.line.coa_code });
  if (sent !== null) {
    const money = planMoney(sent, carriesPlanMoney(sent) ? planBookOf(at.routine.entity_id) : null, 'line', { amount: 'budget_amount', account: 'coa_code' });
    if ('error' in money) return invalid(money.error.field, money.error.message);
    next.budget_amount = money.value.amount;
    next.coa_code = money.value.coaCode;
  }
  Object.assign(at.line, next);
  return { status: 200, body: { step: { id: lineId } } };
}

/** POST /api/operations/vendor-directory — a vendor added to a book: its name by the rule, none of the same name in that book. */
function vendorAdded(house: House, body: Body): Answer {
  keysHeld(body, ['entityId', 'name'], 'POST /api/operations/vendor-directory');
  if (!BOOKS.some((b) => b.id === body.entityId)) return NOT_FOUND;
  const name = readVendorName(body.name);
  if (!name.ok) return refusalOf(name);
  const entityId = String(body.entityId);
  const taken = takenBy(name.name, house.directory.filter((v) => v.entity_id === entityId));
  if (taken !== null) return { status: 409, body: { error: 'vendor-exists', message: `this book already has "${taken.vendor_name}" — the same vendor, ignoring case and spacing` } };
  house.made += 1;
  const made: DirVendor = { id: `v-made-${house.made}`, vendor_name: name.name, entity_id: entityId, category: null, instagram_tag: null };
  house.directory.push(made);
  return { status: 201, body: { id: made.id, vendor_name: made.vendor_name, entity_id: made.entity_id } };
}
/** PATCH /api/operations/vendor-directory — a vendor's tag, by the rule (one leading @ dropped; blank is none). */
function vendorTagged(house: House, body: Body): Answer {
  keysHeld(body, ['id', 'instagramTag'], 'PATCH /api/operations/vendor-directory');
  const read = readInstagramTag(body.instagramTag);
  if (!read.ok) return refusalOf(read);
  const v = house.directory.find((x) => x.id === body.id);
  if (v === undefined) return NOT_FOUND;
  v.instagram_tag = read.tag;
  return { status: 200, body: { ...v, changed: true } };
}
/** POST /api/operations/plan-vendors — the vendor at a line's address, by the route's rules: its items, its book, the grain (a day's own refused, 409, where the plan keeps one for every occurrence), the write it takes (a vendor replaced keeps the row's ITEMS). */
function vendorSet(house: House, body: Body): Answer {
  keysHeld(body, ['kind', 'id', 'instant', 'vendorId', 'items'], 'POST /api/operations/plan-vendors');
  if (body.kind !== 'routine_line') throw new Unheard(`a plan-vendors write of kind ${String(body.kind)}`);
  const at = lineAt(house, String(body.id));
  if (at === null) return { status: 404, body: { error: 'not-found', message: 'No such plan' } };
  const instant = body.instant === undefined || body.instant === null ? null : new Date(String(body.instant));
  if (instant !== null && Number.isNaN(instant.getTime())) return { status: 400, body: { error: 'bad-instant', message: 'instant is not a valid timestamp' } };
  let said: string | null | undefined;
  if (body.items !== undefined) { const items = readPlannedItems(body.items); if (!items.ok) return refusalOf(items); said = items.items; }
  const onLine = lineItemsAllow(said, at.line.items);
  if (!onLine.ok) return refusalOf(onLine);
  if (typeof body.vendorId !== 'string') return { status: 400, body: { error: 'Validation', message: 'vendorId is required' } };
  const vendor = house.directory.find((v) => v.id === body.vendorId);
  const fits = vendorFits(vendor === undefined ? null : { id: vendor.id, vendor_name: vendor.vendor_name, entity_id: vendor.entity_id, is_active: true }, bookIn(at.routine.entity_id), BOOKS);
  if (!fits.ok) return refusalOf(fits);
  const lineRows = house.vendorRows.filter((v) => v.lineId === at.line.id);
  const held: HeldVendor[] = lineRows.map((v) => ({ id: v.id, occurrenceAt: v.occurrence, vendorId: v.vendorId, vendorName: vendorIn(house, v.vendorId).vendor_name }));
  const grain = grainAllows({ kind: 'routine_line', id: at.line.id, instant }, held, at.routine.timezone);
  if (!grain.ok) return refusalOf(grain);
  const existing = grain.existing;
  const row = existing === null ? undefined : lineRows.find((v) => v.id === existing.id);
  const write = writeFor(existing, fits.vendor.id);
  const itemsNow = row === undefined ? null : row.items;
  const itemsNext = itemsAfter(itemsNow, said);
  if (write === 'unchanged' && itemsNext === itemsNow) return { status: 200, body: { outcome: 'unchanged' } };
  if (row === undefined) { house.made += 1; house.vendorRows.push({ id: `pv-made-${house.made}`, lineId: at.line.id, occurrence: instant, vendorId: fits.vendor.id, items: itemsNext, why: null }); } else { row.vendorId = fits.vendor.id; row.items = itemsNext; }
  return { status: 200, body: { outcome: write === 'create' ? 'set' : write === 'replace' ? 'replaced' : 'items' } };
}
/** DELETE /api/operations/plan-vendors — the vendor at exactly that address, its ITEMS with it; none there is the route's 404. */
function vendorCleared(house: House, query: URLSearchParams): Answer {
  const keys = [...query.keys()];
  if (query.get('kind') !== 'routine_line' || keys.some((k) => !['kind', 'id', 'instant'].includes(k))) throw new Unheard(`DELETE /api/operations/plan-vendors?${query.toString()}`);
  const lineId = query.get('id');
  if (lineId === null || lineAt(house, lineId) === null) return { status: 404, body: { error: 'not-found', message: 'No such plan' } };
  const instant = query.get('instant');
  const at = instant === null ? null : new Date(instant).getTime();
  const row = house.vendorRows.find((v) => v.lineId === lineId && dayKey(v.occurrence) === at);
  if (row === undefined) return { status: 404, body: { error: 'not-found', message: 'No vendor at that address' } };
  house.vendorRows = house.vendorRows.filter((v) => v !== row);
  return { status: 200, body: { outcome: 'cleared' } };
}

/** A run with every request answered by the stand-in routes over the house; the requests, in order, handed back. The real fetch is put back when the run ends, whatever happens in it; a request the stand-in was told nothing of is thrown by name after it. */
async function withRoutes(house: House, run: (routes: Routes) => Promise<void>): Promise<readonly Sent[]> {
  const sent: Sent[] = [];
  const unheard: string[] = [];
  const refusing = new Map<RouteName, { readonly words: string; readonly after: number }>();
  let failing: string | null = null;
  let leftOut: string | null = null;
  const routes: Routes = { sent, refuse: (route, words, after = 0) => { refusing.set(route, { words, after }); }, failRead: (words) => { failing = words; }, leaveOut: (name) => { leftOut = name; } };
  const refused = (route: RouteName): Answer | null => {
    const next = refusing.get(route);
    if (next === undefined) return null;
    if (next.after > 0) { refusing.set(route, { words: next.words, after: next.after - 1 }); return null; }
    refusing.delete(route);
    return invalid(route, next.words);
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = init !== undefined && init.method !== undefined ? init.method : 'GET'; // a request that names no method is a GET, as fetch reads it
    const body = init === undefined || init.body === undefined ? undefined : (JSON.parse(String(init.body)) as unknown);
    sent.push({ method, url, body });
    const at = new URL(url, 'http://stand-in.invalid');
    const given = (typeof body === 'object' && body !== null ? body : {}) as Body;
    const answered = (a: Answer): Response => new Response(JSON.stringify(a.body), { status: a.status, headers: { 'content-type': 'application/json' } });
    try {
      if (method === 'GET' && at.pathname === '/api/entities') return answered({ status: 200, body: { entities: BOOKS.map((b) => ({ ...b, is_default: b.id === 'P', created_at: '2036-01-02T00:00:00.000Z' })) } });
      if (method === 'GET' && at.pathname === '/api/operations/vendor-directory') return answered({ status: 200, body: { vendors: house.directory.map((v) => ({ ...v })) } });
      if (method === 'GET' && at.pathname === '/api/operations/ledger') {
        const from = at.searchParams.get('from');
        const to = at.searchParams.get('to');
        if (from === null || to === null || [...at.searchParams.keys()].length !== 2) throw new Unheard(`${method} ${url}`);
        if (failing !== null) { const words = failing; failing = null; return answered({ status: 503, body: { message: words } }); }
        const out = leftOut;
        leftOut = null;
        return answered({ status: 200, body: await sheetAnswerOf(house, from, to, out) });
      }
      if (body === undefined && method !== 'DELETE') throw new Unheard(`${method} ${url} with no body`);
      const line = /^\/api\/operations\/routines\/steps\/([^/]+)$/.exec(at.pathname);
      if (method === 'PATCH' && line !== null) { const no = refused('line'); return answered(no !== null ? no : linePatch(house, line[1], given)); }
      const routine = /^\/api\/operations\/routines\/([^/]+)$/.exec(at.pathname);
      if (method === 'PATCH' && routine !== null) { const no = refused('routines'); return answered(no !== null ? no : routinePatch(house, routine[1], given)); }
      if (at.pathname === '/api/operations/vendor-directory' && (method === 'POST' || method === 'PATCH')) {
        const no = refused('directory');
        return answered(no !== null ? no : method === 'POST' ? vendorAdded(house, given) : vendorTagged(house, given));
      }
      if (at.pathname === '/api/operations/plan-vendors' && (method === 'POST' || method === 'DELETE')) {
        const no = refused('plan-vendors');
        return answered(no !== null ? no : method === 'POST' ? vendorSet(house, given) : vendorCleared(house, at.searchParams));
      }
      throw new Unheard(`${method} ${url}`);
    } catch (error) {
      if (error instanceof Unheard) unheard.push(error.message);
      throw error;
    }
  }) as typeof fetch;
  try {
    await run(routes);
  } finally {
    globalThis.fetch = realFetch;
  }
  if (unheard.length > 0) throw new Error(`eventEdit02: the stand-in routes were told nothing of ${unheard.join(' · ')}`);
  return sent;
}
/** The writes of a run — every request but the reads. */
const writesOf = (sent: readonly Sent[]): readonly Sent[] => sent.filter((s) => s.method !== 'GET');
const readOf = (on: string): Sent => ({ method: 'GET', url: `/api/operations/ledger?${new URLSearchParams({ from: on, to: on }).toString()}`, body: undefined });
const routinePatchSent = (id: string, body: unknown): Sent => ({ method: 'PATCH', url: `/api/operations/routines/${id}`, body });
const linePatchSent = (id: string, body: unknown): Sent => ({ method: 'PATCH', url: `/api/operations/routines/steps/${id}`, body });
/** The split of a plan's day, as the routes are sent it. */
const splitSent = (p: Plan, reach: RowEditReach, change: unknown, on: string = D): Sent => routinePatchSent(p.id, { split: { day: on, reach, change } });
const nameOf = (p: Plan): string => `${p.kind} · ${p.day}`;
/** The name the split gives the routine it makes. */
const splitName = (p: Plan, reach: RowEditReach, on: string = D): string => splitRoutineName(nameOf(p), { day: on, reach });

// ── THE LEAF'S RUNS, AND WHAT THE RULE SAYS ──────────────────────────────────────────────────────────────────────────

type Ran = Awaited<ReturnType<typeof editRow>>;
interface Typing { readonly boxes: RowEditBoxes; readonly columns: readonly TypedColumn[] }
/** editRow run once over the stand-in routes, with the reach the edit was answered with: what it answered, and every request in order. */
async function edited(house: House, at: RowEditAt, { boxes, columns }: Typing, reach: RowEditReach | null, before: (routes: Routes) => void = () => {}): Promise<{ readonly ran: Ran; readonly sent: readonly Sent[] }> {
  const answered: Ran[] = [];
  const sent = await withRoutes(house, async (routes) => { before(routes); answered.push(await editRow(at, boxes, columns, vendorsOf(house), NOW, reach)); });
  assert.equal(answered.length, 1, 'one answer');
  return { ran: answered[0], sent };
}
const stoppedOf = (ran: Ran): Extract<Ran, { readonly kind: 'stopped' }> => (ran.kind === 'stopped' ? ran : assert.fail(`stopped, not ${JSON.stringify(ran)}`));
/** What the rule asks of these boxes typed on that row. */
const asksOf = (at: RowEditAt, typed: Typed): RowEditAsk | null => { const { boxes, columns } = typedOver(at, typed); return rowEditAsk(at, boxes, columns); };
/** The rule's next step for these boxes typed on that row, with that reach. */
const stepOf = (at: RowEditAt, typed: Typed, reach: RowEditReach | null, saved: readonly TypedColumn[] = []): RowEditStep => { const { boxes, columns } = typedOver(at, typed); return nextRowEdit(at, boxes, columns, saved, reach); };
/** The sheet's two answers, in its order and its words. */
const THIS_DAY = { reach: 'day', words: CHANGE_DAY_WORDS } as const;
const EVERY_AFTER = { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS } as const;
const said = (at: RowEditAt, ...answers: RowEditAsk['answers'][number][]): RowEditAsk => ({ question: CHANGE_DAY_QUESTION(at.row.description, at.row.day, at.editing.routineName), answers });
/** The write the sheet's own answer of that reach holds for a cell's text on that row. */
function writeOf(at: RowEditAt, column: TypedColumn, text: string, reach: RowEditReach): PlanCellWrite {
  const ask = dayCellAsk(at.row, at.editing, column, text);
  if (ask === null || !ask.ok) return assert.fail(`${column}: the sheet asks which days`);
  const answer = ask.answers.find((a) => a.reach === reach);
  return answer === undefined ? assert.fail(`${column}: the sheet answers ${reach}`) : answer.write;
}
/** The seven cells of the sheet that offer both answers, each with a text it takes on the swim. */
const SEVEN: readonly (readonly [AddEventColumn, string])[] = [['start', '08:00'], ['end', '08:30'], ['location', 'homebase'], ['accountName', '9400'], ['subAccountName', 'Tide Dip'], ['budget', '9.00'], ['city', 'Dune Point']];
const REACHES = ['day', 'after'] as const;
/** RECURRENCE typed to one-time, as the form types it: FREQUENCY's pick goes with it. */
const ONE_TIME: Typed = { recurring: ONE_TIME_WORDS, frequency: '' };
const FREQUENCY_SUNDAY_WORDS = FREQUENCY_SKIPS_DAY_WORDS(frequencyWords(ruleOf(SUNDAYS, '07:30', D), D), D);

// ── D1 · WHAT AN EDIT ASKS ───────────────────────────────────────────────────────────────────────────────────────────

test('D1 what an edit asks: nothing on a one-off, and with nothing typed in; on a repeating day the sheet’s question and its two answers, in its words and order, for each of seven cells, for ITEMS that are the plan’s line’s, and for several together; RECURRENCE to one-time — this day only; FREQUENCY — every day after; each beside another box too; FREQUENCY typed back to the plan’s pick — nothing; a box of the whole plan’s — this day only, alone and beside boxes that offer both; VENDOR where the plan keeps none — nothing; a text its rule refuses — nothing; FREQUENCY that cannot go — nothing; the plan’s first day the same; editAskOf that very reading', async () => {
  const house = houseOf([...WEEK, QUIET], [QUIET.id]);
  const [walk, lunch, swim, roll, quiet, first] = [await atOf(house, WALK.id), await atOf(house, LUNCH.id), await atOf(house, SWIM.id), await atOf(house, ROLL.id), await atOf(house, QUIET.id), await atOf(house, SWIM.id, FIRST_DAY)];
  for (const at of [swim, roll, quiet, first]) assert.deepEqual([at.editing.once, boxTextOf(at.row, 'frequency', at.editing)], [false, DAILY], 'a day of a repeating plan, its FREQUENCY the plan’s own pick');
  assert.deepEqual([roll, lunch].map((at) => at.editing.vendor !== null && at.editing.vendor.every), [true, false], 'the roll keeps its vendor for every day; the lunch, that day’s');

  for (const typed of [{ start: '11:00' }, { date: day(1) }, { book: 'B' }, { vendor: 'Reef Kiosk' }, { budget: '9.00' }, { recurring: RECURRING_WORDS, frequency: DAILY }] satisfies Typed[]) for (const at of [walk, lunch]) assert.equal(asksOf(at, typed), null, `a one-off asks nothing: ${Object.keys(typed).join(', ')}`);
  assert.equal(asksOf(swim, {}), null, 'nothing typed in');
  assert.equal(rowEditAsk(swim, { ...ownOf(swim), budget: '9.00' }, []), null, 'a box differs, and nobody typed in it');
  assert.equal(asksOf(swim, { budget: '6.00', city: 'Port Lark' }), null, 'typed in, and as the row holds them');

  assert.deepEqual([THIS_DAY, EVERY_AFTER], [{ reach: 'day', words: 'this day only' }, { reach: 'after', words: 'this day and every day after' }], 'the sheet’s own words');
  for (const [column, text] of [...SEVEN, ['description', 'a made-up towel'] as const]) assert.deepEqual(asksOf(swim, { [column]: text }), said(swim, THIS_DAY, EVERY_AFTER), `${column}: the sheet’s question and its two answers`);
  assert.deepEqual(asksOf(swim, Object.fromEntries(SEVEN)), said(swim, THIS_DAY, EVERY_AFTER), 'the seven together');
  assert.deepEqual(asksOf(swim, ONE_TIME), said(swim, THIS_DAY), 'RECURRENCE to one-time');
  assert.deepEqual(asksOf(swim, { ...ONE_TIME, start: '08:00', budget: '9.00' }), said(swim, THIS_DAY), 'and beside boxes that offer both');
  assert.deepEqual(asksOf(swim, { frequency: EVERY_OTHER_DAY }), said(swim, EVERY_AFTER), 'FREQUENCY');
  assert.deepEqual(asksOf(swim, { frequency: EVERY_OTHER_DAY, start: '08:00', budget: '9.00' }), said(swim, EVERY_AFTER), 'and beside boxes that offer both');
  for (const typed of [{ frequency: DAILY }, { recurring: RECURRING_WORDS, frequency: DAILY }] satisfies Typed[]) assert.equal(asksOf(swim, typed), null, 'the plan’s own pick — nothing');

  const wholes: readonly (readonly [string, RowEditAt, Typed])[] = [
    ['START DATE', swim, { date: day(3) }], ['END DATE', swim, { endDate: day(1) }], ['ENTITY', swim, { book: 'B' }], ['a TYPE that is the plan’s name', quiet, { subAccountName: 'Still Hour' }],
    ['VENDOR kept for every day', roll, { vendor: 'Reef Kiosk' }], ['VENDOR kept for every day, cleared', roll, { vendor: '' }], ['ITEMS kept on that vendor', roll, { description: 'two made-up dune rolls' }],
  ];
  for (const [what, at, typed] of wholes) {
    assert.deepEqual(asksOf(at, typed), said(at, THIS_DAY), `${what}: this day only`);
    assert.deepEqual(asksOf(at, { start: at === quiet ? '19:00' : '08:00', city: 'Dune Point', budget: '9.00', ...typed }), said(at, THIS_DAY), `${what}: and beside boxes that offer both`);
    assert.equal(asksOf(at, { ...typed, frequency: EVERY_OTHER_DAY }), null, `${what}: beside FREQUENCY no answer reaches both — nothing asked`);
  }
  assert.equal(asksOf(swim, { vendor: 'Reef Kiosk' }), null, 'VENDOR where the plan keeps none — that day’s own');
  assert.equal(asksOf(swim, { vendor: 'Reef Kiosk', instagramTag: '@made.up_reefkiosk2' }), null, 'nor the tag beside it');

  for (const typed of [{ date: 'a made-up day' }, { endDate: day(-1) }, { start: '7:5' }, { end: '07:30' }, { subAccountName: ' ' }, { instagramTag: '@made.up_reefkiosk2' }] satisfies Typed[]) {
    assert.equal(asksOf(swim, typed), null, `${JSON.stringify(typed)}: refused, it asks nothing`);
    assert.deepEqual(asksOf(swim, { ...typed, budget: '9.00' }), said(swim, THIS_DAY, EVERY_AFTER), `${JSON.stringify(typed)}: and beside BUDGETED COST leaves that box its two answers`);
  }
  for (const frequency of ['', SUNDAYS]) assert.equal(asksOf(swim, { frequency, budget: '9.00' }), null, `FREQUENCY ${JSON.stringify(frequency)}, which its rule refuses, beside BUDGETED COST — nothing`);

  for (const [column, text] of SEVEN) assert.deepEqual(asksOf(first, { [column]: text }), said(first, THIS_DAY, EVERY_AFTER), `${column} on the plan’s first day`);
  assert.deepEqual([asksOf(first, ONE_TIME), asksOf(first, { frequency: EVERY_OTHER_DAY }), asksOf(first, { date: day(3) }), asksOf(first, { frequency: DAILY })], [said(first, THIS_DAY), said(first, EVERY_AFTER), said(first, THIS_DAY), null], 'and the rest of it');

  const before = editDraftOf(swim);
  const after: EditDraft = { ...before, draft: editTyped(before.draft, 'time', '08:00') };
  const touched = editTouched([], before, after);
  assert.deepEqual(touched, ['start', 'end'], 'START TIME with the END TIME it carries');
  assert.deepEqual(editAskOf(swim, after, touched), rowEditAsk(swim, editBoxesOf(after), touched), 'editAskOf: that very reading');
  assert.deepEqual(editAskOf(swim, after, touched), said(swim, THIS_DAY, EVERY_AFTER));
  assert.deepEqual([editAskOf(swim, after, []), editAskOf(swim, before, touched), editAskOf(walk, { ...editDraftOf(walk), vendor: 'Reef Kiosk' }, ['vendor'])], [null, null, null], 'of the boxes typed in, as the form holds them, on the row handed');
});

// ── D2 · THE ORDER AND THE NEXT STEP ─────────────────────────────────────────────────────────────────────────────────

test('D2 the order and the next step: RECURRENCE in its place on a repeating day, never a step on a one-off; FREQUENCY last; ITEMS right after VENDOR on every row; a box that asks is the very write the sheet’s answer of that reach holds; no reach, or one it does not offer, thrown by name, before any box is the step; this day only with a box of the whole plan’s — RECURRENCE’s own answer first; one whose text is refused waits; on every day after, or with no reach, such a box is refused in the sheet’s words before any box beside it; a FREQUENCY its rule refuses before every one; an END DATE before its START DATE and an END TIME on its START TIME in their rule’s words; VENDOR where the plan keeps none is its cell’s own save', async () => {
  const house = houseOf([...WEEK, QUIET], [QUIET.id]);
  const [walk, lunch, swim, roll, quiet, first] = [await atOf(house, WALK.id), await atOf(house, LUNCH.id), await atOf(house, SWIM.id), await atOf(house, ROLL.id), await atOf(house, QUIET.id), await atOf(house, SWIM.id, FIRST_DAY)];
  const order = (at: RowEditAt, columns: readonly TypedColumn[]): readonly TypedColumn[] => rowEditOrder(at, ownOf(at), columns);
  assert.deepEqual(order(swim, ['location', 'recurring', 'budget']), ['location', 'recurring', 'budget', 'frequency'], 'RECURRENCE in its place, FREQUENCY last');
  assert.deepEqual(order(walk, ['location', 'recurring', 'budget']), ['location', 'budget', 'frequency'], 'and left out on a one-off');
  assert.deepEqual(order(swim, ['frequency', 'budget', 'city']), ['budget', 'city', 'frequency'], 'FREQUENCY last');
  for (const at of [walk, lunch, swim, roll]) {
    assert.deepEqual(order(at, ['city', 'description', 'vendor', 'instagramTag']), ['city', 'vendor', 'description', 'instagramTag'], 'ITEMS right after VENDOR, handed before it');
    assert.deepEqual(order(at, ['vendor', 'budget', 'description']), ['vendor', 'description', 'budget'], 'and handed later');
    assert.deepEqual([order(at, ['description', 'budget']), order(at, ['budget', 'vendor'])], [['description', 'budget'], ['budget', 'vendor']], 'one without the other, where it stands');
  }

  for (const [column, text] of [...SEVEN, ['description', 'a made-up towel'] as const]) {
    for (const reach of REACHES) {
      const write = writeOf(swim, column, text, reach);
      assert.ok(write.to === 'split' && write.reach === reach && write.day === D && write.change !== null, `${column}: the sheet’s answer ${reach} is the split`);
      assert.deepEqual(stepOf(swim, { [column]: text }, reach), { kind: 'answer', column, write }, `${column}, ${reach}`);
    }
    const [kept, plan] = REACHES.map((reach) => writeOf(first, column, text, reach));
    assert.deepEqual([kept.to, plan.to === 'split'], ['split', false], `${column}: on the plan’s first day every day after is the plan’s own write`);
    assert.deepEqual([stepOf(first, { [column]: text }, 'day'), stepOf(first, { [column]: text }, 'after')], [{ kind: 'answer', column, write: kept }, { kind: 'answer', column, write: plan }]);
  }
  assert.deepEqual(stepOf(swim, { frequency: EVERY_OTHER_DAY }, 'after'), { kind: 'answer', column: 'frequency', write: writeOf(swim, 'frequency', EVERY_OTHER_DAY, 'after') }, 'FREQUENCY alone');
  assert.deepEqual(stepOf(swim, { frequency: EVERY_OTHER_DAY, budget: '9.00' }, 'after'), { kind: 'answer', column: 'budget', write: writeOf(swim, 'budget', '9.00', 'after') }, 'and it waits while another box is left');

  const askFirst = (column: string, what: string) => ({ message: `editedRow: ${column} on a day of the plan "${nameOf(SWIM)}" asks which days, and ${what} — the edit asks first (rowEditAsk)` });
  assert.throws(() => stepOf(swim, { budget: '9.00' }, null), askFirst('budget', 'no reach was handed'), 'no reach');
  assert.throws(() => nextRowEdit(swim, typedOver(swim, { budget: '9.00' }).boxes, ['budget'], []), askFirst('budget', 'no reach was handed'), 'none is what it reads when it is handed none');
  assert.throws(() => stepOf(swim, ONE_TIME, 'after'), askFirst('recurring', '"after" is not one of its answers'), 'a reach RECURRENCE does not offer');
  for (const typed of [{ frequency: EVERY_OTHER_DAY }, { frequency: EVERY_OTHER_DAY, budget: '9.00' }] satisfies Typed[]) assert.throws(() => stepOf(swim, typed, 'day'), askFirst('frequency', '"day" is not one of its answers'), 'nor FREQUENCY — read before the box ahead of it is the step');

  const beside: Typed = { city: 'Dune Point', location: 'homebase', budget: '9.00' };
  const oneTime = (at: RowEditAt): RowEditStep => ({ kind: 'answer', column: 'recurring', write: { to: 'split', routineId: at.editing.routineId, day: D, reach: 'day', change: null } });
  const wholes: readonly (readonly [AddEventColumn, RowEditAt, string, string])[] = [
    ['date', swim, day(3), REPEATING_DATE_WORDS(nameOf(SWIM))], ['endDate', swim, day(1), REPEATING_WHOLE_WORDS(nameOf(SWIM), headWordOf('endDate'))], ['book', swim, 'B', REPEATING_WHOLE_WORDS(nameOf(SWIM), headWordOf('book'))],
    ['subAccountName', quiet, 'Still Hour', REPEATING_WHOLE_WORDS(nameOf(QUIET), headWordOf('subAccountName'))], ['vendor', roll, 'Reef Kiosk', REPEATING_ROW_WORDS(nameOf(ROLL))], ['description', roll, 'two made-up dune rolls', REPEATING_ROW_WORDS(nameOf(ROLL))],
  ];
  for (const [column, at, text, words] of wholes) {
    for (const typed of [{ [column]: text }, { ...beside, [column]: text }] as Typed[]) {
      assert.deepEqual(stepOf(at, typed, 'day'), oneTime(at), `${column}, this day only: the day made one-time first — RECURRENCE’s own answer`);
      for (const reach of ['after', null] as const) assert.deepEqual(stepOf(at, typed, reach), { kind: 'refused', column, words }, `${column}, ${reach === null ? 'no reach' : 'every day after'}: refused in the sheet’s words, before any box beside it`);
      for (const reach of [...REACHES, null]) assert.deepEqual(stepOf(at, { ...typed, frequency: EVERY_OTHER_DAY }, reach), { kind: 'refused', column, words }, `${column} beside FREQUENCY, whatever the reach`);
    }
  }
  assert.deepEqual(stepOf(swim, { ...beside, ...ONE_TIME, date: day(3) }, 'day'), oneTime(swim), 'RECURRENCE typed to one-time beside one: the same');

  const NO_DAY = 'a made-up day';
  for (const reach of REACHES) assert.deepEqual(stepOf(swim, { date: NO_DAY, budget: '9.00' }, reach), { kind: 'answer', column: 'budget', write: writeOf(swim, 'budget', '9.00', reach) }, `${reach}: a START DATE that is no day waits, and the first box that asks is the step`);
  for (const reach of [...REACHES, null]) {
    assert.deepEqual(stepOf(swim, { date: NO_DAY }, reach), { kind: 'refused', column: 'date', words: dayTypedWords(NO_DAY) }, 'alone, refused in its rule’s words');
    assert.deepEqual(stepOf(swim, { date: NO_DAY, frequency: EVERY_OTHER_DAY }, reach), { kind: 'refused', column: 'date', words: dayTypedWords(NO_DAY) }, 'and beside FREQUENCY, nothing sent');
    assert.deepEqual(stepOf(swim, { date: day(3), budget: '9.00', frequency: SUNDAYS }, reach), { kind: 'refused', column: 'frequency', words: FREQUENCY_SUNDAY_WORDS }, 'a FREQUENCY its rule refuses, before every one');
    assert.deepEqual(stepOf(swim, { budget: '9.00', frequency: '' }, reach), { kind: 'refused', column: 'frequency', words: requiredWords('frequency') }, 'and one left blank');
    assert.deepEqual(stepOf(swim, { endDate: day(-1) }, reach), { kind: 'refused', column: 'endDate', words: endDateBeforeWords(D, day(-1)) }, 'an END DATE before its START DATE');
    assert.deepEqual(stepOf(swim, { end: '07:30' }, reach), { kind: 'refused', column: 'end', words: END_AT_START_WORDS }, 'an END TIME on its START TIME');
    assert.deepEqual(stepOf(swim, { start: '7:5' }, reach), { kind: 'refused', column: 'start', words: timeTypedWords('7:5') }, 'a START TIME that is no clock');
  }
  assert.deepEqual(stepOf(swim, { vendor: 'Reef Kiosk' }, null), { kind: 'save', column: 'vendor', text: 'Reef Kiosk' }, 'VENDOR where the plan keeps none — its cell’s own save');
  assert.deepEqual(stepOf(swim, { vendor: 'Reef Kiosk', budget: '9.00' }, 'day'), { kind: 'answer', column: 'budget', write: writeOf(swim, 'budget', '9.00', 'day') }, 'and the box that asks goes before it');
  assert.deepEqual([stepOf(walk, { recurring: RECURRING_WORDS, frequency: DAILY }, null), stepOf(walk, { recurring: RECURRING_WORDS, frequency: DAILY }, 'day')], [{ kind: 'save', column: 'frequency', text: DAILY }, { kind: 'done' }], 'a one-off: FREQUENCY, as it was — and on the one this day only made, never');
});

// ── D3 · THIS DAY ONLY, ONE BOX ──────────────────────────────────────────────────────────────────────────────────────

test('D3 this day only, one box: for each of the seven cells the run’s one write is, request for request, the one the sheet’s own saveDayCell sends for that answer on that row; then one read of the day; the day stands as a one-off named by the split and holding the box typed; the plan’s other days, and every other plan, as they were', async () => {
  for (const [column, text] of SEVEN) {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const before = await daysOf(house, SWIM.id);
    const others = [await daysOf(house, WALK.id), await daysOf(house, LUNCH.id), await daysOf(house, ROLL.id), await daysOf(house, WATCH.id)];
    const typed = typedInForm(at, { [column]: text });
    const { ran, sent } = await edited(house, at, typed, 'day');
    const bySheet = await withRoutes(houseOf(WEEK), async () => { assert.deepEqual(await saveDayCell(writeOf(at, column, text, 'day')), { ok: true }); });
    assert.equal(bySheet.length, 1, `${column}: the sheet’s own save is one request`);
    assert.deepEqual(sent, [...bySheet, readOf(D)], `${column}: the sheet’s request, then one read of the day`);
    assert.deepEqual(ran, { kind: 'saved', saved: [column], day: D }, column);
    const after = await atOf(house, routineNamed(house, splitName(SWIM, 'day')).id);
    assert.equal(after.editing.once, true, `${column}: the day stands as a one-off of its own`);
    assert.deepEqual(ownOf(after), { ...typed.boxes, ...ONE_TIME }, `${column}: holding every box as the form held it`);
    assert.deepEqual(await daysOf(house, SWIM.id), daysWhere(before, (on) => on !== D), `${column}: the plan’s other days as they were`);
    assert.deepEqual([await daysOf(house, WALK.id), await daysOf(house, LUNCH.id), await daysOf(house, ROLL.id), await daysOf(house, WATCH.id)], others, `${column}: and every other plan`);
  }
});

// ── D4 · THIS DAY AND EVERY DAY AFTER ────────────────────────────────────────────────────────────────────────────────

test('D4 this day and every day after: from a day inside the plan — the split, then the next box as its cell’s own write to the copy, whose first day it is; the days before as they were, the day and those after it changed; from the plan’s first day — no split, each box its cell’s own write to the plan, every day changed; and this day only on the first day is still a split', async () => {
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const before = await daysOf(house, SWIM.id);
    assert.deepEqual(Object.keys(before), [-2, -1, 0, 1, 2].map(day), 'five days');
    const { ran, sent } = await edited(house, at, typedInForm(at, { start: '08:00', budget: '9.00' }), 'after');
    assert.deepEqual(ran, { kind: 'saved', saved: ['start', 'budget'], day: D });
    const copy = routineNamed(house, splitName(SWIM, 'after'));
    assert.deepEqual(sent, [splitSent(SWIM, 'after', { to: 'routine', body: { start_time: '08:00' } }), readOf(D), linePatchSent(copy.steps[0].id, { budget_amount: '9.00' }), readOf(D)], 'the split, then BUDGETED COST on the copy’s line');
    assert.deepEqual(await daysOf(house, SWIM.id), daysWhere(before, (on) => on < D), 'the days before as they were');
    assert.deepEqual(await daysOf(house, copy.id), Object.fromEntries([0, 1, 2].map(day).map((on) => [on, { ...before[on], start: '08:00', end: '08:45', budget: '9.00' }])), 'the day and those after it changed');
  }
  for (const [column, text] of SEVEN) {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id, FIRST_DAY);
    const before = await daysOf(house, SWIM.id);
    const { boxes, columns } = typedInForm(at, { [column]: text });
    const { ran, sent } = await edited(house, at, { boxes, columns }, 'after');
    assert.deepEqual(ran, { kind: 'saved', saved: [column], day: FIRST_DAY }, `${column}, from the first day`);
    assert.equal(sent.length, 2);
    assert.deepEqual([sent[0].method, Object.keys(sent[0].body as object).includes('split'), sent[1]], ['PATCH', false, readOf(FIRST_DAY)], `${column}: the cell’s own write, no split`);
    assert.equal(house.routines.length, WEEK.length, `${column}: no routine made`);
    const typed = Object.fromEntries(columns.filter((c) => c !== 'endDate').map((c) => [c, boxes[c]]));
    assert.deepEqual(await daysOf(house, SWIM.id), Object.fromEntries(Object.entries(before).map(([on, own]) => [on, { ...own, ...typed }])), `${column}: every day of the plan holds it`);
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id, FIRST_DAY);
    const { ran, sent } = await edited(house, at, typedInForm(at, { start: '08:00', budget: '9.00' }), 'after');
    assert.deepEqual(ran, { kind: 'saved', saved: ['start', 'budget'], day: FIRST_DAY });
    assert.deepEqual(sent, [routinePatchSent(SWIM.id, { start_time: '08:00' }), readOf(FIRST_DAY), linePatchSent(lineOf(SWIM), { budget_amount: '9.00' }), readOf(FIRST_DAY)], 'two boxes from the first day: each the cell’s own write to the plan');
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id, FIRST_DAY);
    const before = await daysOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedInForm(at, { budget: '9.00' }), 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['budget'], day: FIRST_DAY });
    assert.deepEqual(sent, [splitSent(SWIM, 'day', { to: 'line', lineId: lineOf(SWIM), body: { budget_amount: '9.00' } }, FIRST_DAY), readOf(FIRST_DAY)], 'this day only on the first day is still a split');
    assert.deepEqual(await daysOf(house, SWIM.id), daysWhere(before, (on) => on !== FIRST_DAY));
  }
});

// ── D5 · SEVERAL BOXES, THIS DAY ONLY ────────────────────────────────────────────────────────────────────────────────

test('D5 several boxes, this day only: START DATE among them — the split with no change first, then START DATE, read on the day typed, START TIME, SUBCATEGORY in its two requests, a VENDOR new to the book, added then set, and BUDGETED COST, each the one-off’s own cell; with none of the whole plan’s among them — the first that asks is the split, its change its own; either way the row holds every box typed in', async () => {
  const several: Typed = { start: '08:00', subAccountName: 'Tide Dip', vendor: 'Made Up Shack', budget: '9.00' };
  const vendorSent = (line: string, on: string, vendorId: string): readonly Sent[] => [
    { method: 'POST', url: '/api/operations/vendor-directory', body: { entityId: 'P', name: 'Made Up Shack' } },
    { method: 'POST', url: '/api/operations/plan-vendors', body: { kind: 'routine_line', id: line, instant: `${on}T08:00:00.000Z`, vendorId } },
  ];
  const vendorId = (house: House): string => { const v = house.directory.find((x) => x.vendor_name === 'Made Up Shack'); return v === undefined ? assert.fail('the vendor was added to the book') : v.id; };
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const before = await daysOf(house, SWIM.id);
    const typed = typedInForm(at, { date: day(3), ...several });
    const { ran, sent } = await edited(house, at, typed, 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['recurring', 'date', 'start', 'subAccountName', 'vendor', 'budget'], day: day(3) });
    const made = routineNamed(house, `Tide Dip · ${day(3)} 08:00`);
    const line = made.steps[0].id;
    assert.deepEqual(sent, [
      splitSent(SWIM, 'day', null), readOf(D),
      routinePatchSent(made.id, { start_date: day(3), end_date: day(3), name: `Tide Swim · ${day(3)} 07:30` }), readOf(day(3)),
      routinePatchSent(made.id, { start_time: '08:00', name: `Tide Swim · ${day(3)} 08:00` }), readOf(day(3)),
      routinePatchSent(made.id, { name: `Tide Dip · ${day(3)} 08:00` }), linePatchSent(line, { activity: 'Tide Dip' }), readOf(day(3)),
      ...vendorSent(line, day(3), vendorId(house)), readOf(day(3)),
      linePatchSent(line, { budget_amount: '9.00' }), readOf(day(3)),
    ], 'request for request');
    assert.deepEqual(ownOf(await atOf(house, made.id, day(3))), { ...typed.boxes, ...ONE_TIME }, 'the row holds every box typed in');
    assert.deepEqual(await daysOf(house, SWIM.id), daysWhere(before, (on) => on !== D), 'the plan’s other days as they were');
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const typed = typedInForm(at, several);
    const { ran, sent } = await edited(house, at, typed, 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['start', 'subAccountName', 'vendor', 'budget'], day: D });
    const made = routineNamed(house, `Tide Dip · ${D} 08:00`);
    const line = made.steps[0].id;
    assert.deepEqual(sent, [
      splitSent(SWIM, 'day', { to: 'routine', body: { start_time: '08:00' } }), readOf(D),
      routinePatchSent(made.id, { name: `Tide Dip · ${D} 08:00` }), linePatchSent(line, { activity: 'Tide Dip' }), readOf(D),
      ...vendorSent(line, D, vendorId(house)), readOf(D),
      linePatchSent(line, { budget_amount: '9.00' }), readOf(D),
    ], 'the first that asks is the split, its change its own');
    assert.deepEqual(ownOf(await atOf(house, made.id)), { ...typed.boxes, ...ONE_TIME }, 'the row holds every box typed in');
  }
});

// ── D6 · RECURRENCE AND FREQUENCY ────────────────────────────────────────────────────────────────────────────────────

test('D6 RECURRENCE to one-time alone — the split with no change; beside a START DATE typed — the day moved after it; FREQUENCY — the split with the rule its change, last, nothing read after it; beside another box — that box’s split, then FREQUENCY the copy’s own write, last', async () => {
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, ONE_TIME), 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['recurring'], day: D });
    assert.deepEqual(sent, [splitSent(SWIM, 'day', null), readOf(D)], 'the split with no change');
    assert.deepEqual(ownOf(await atOf(house, routineNamed(house, splitName(SWIM, 'day')).id)), { ...ownOf(at), ...ONE_TIME }, 'the day as it was, a one-off');
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const typed = typedInForm(at, { date: day(3), ...ONE_TIME });
    const { ran, sent } = await edited(house, at, typed, 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['recurring', 'date'], day: day(3) });
    const made = routineNamed(house, `Tide Swim · ${day(3)} 07:30`);
    assert.deepEqual(sent, [splitSent(SWIM, 'day', null), readOf(D), routinePatchSent(made.id, { start_date: day(3), end_date: day(3), name: made.name }), readOf(day(3))], 'then the day moved');
    assert.deepEqual(ownOf(await atOf(house, made.id, day(3))), typed.boxes);
  }
  const rule = ruleOf(EVERY_OTHER_DAY, '07:30', D);
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const before = await daysOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { frequency: EVERY_OTHER_DAY }), 'after');
    assert.deepEqual(ran, { kind: 'saved', saved: ['frequency'], day: D });
    assert.deepEqual(sent, [splitSent(SWIM, 'after', { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: rule } })], 'the split with the rule its change — nothing read after it');
    const copy = routineNamed(house, splitName(SWIM, 'after'));
    assert.deepEqual([Object.keys(await daysOf(house, SWIM.id)), Object.keys(await daysOf(house, copy.id))], [[day(-2), day(-1)], [D, day(2)]], 'the days before stand; every other day from it');
    assert.deepEqual(await daysOf(house, SWIM.id), daysWhere(before, (on) => on < D));
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { frequency: EVERY_OTHER_DAY, budget: '9.00' }), 'after');
    assert.deepEqual(ran, { kind: 'saved', saved: ['budget', 'frequency'], day: D });
    const copy = routineNamed(house, splitName(SWIM, 'after'));
    assert.deepEqual(sent, [splitSent(SWIM, 'after', { to: 'line', lineId: lineOf(SWIM), body: { budget_amount: '9.00' } }), readOf(D), routinePatchSent(copy.id, { cadence_mode: 'custom', custom_rrule: rule })], 'BUDGETED COST’s split, one read, then FREQUENCY on the copy, last');
    assert.deepEqual(Object.values(await daysOf(house, copy.id)).map((own) => [own.date, own.budget]), [[D, '9.00'], [day(2), '9.00']]);
  }
});

// ── D7 · STOPS, AND THE ROW A SPLIT MADE ─────────────────────────────────────────────────────────────────────────────

test('D7 stops: the route refuses the split, or its name is another routine’s — stopped at that box in the route’s words, nothing after it, the very row handed back; a split saved and its row not in the sheet’s answer, and the read after it failing — stopped at no box, with no row; rowEditSplitFound by hand — by the split’s name and the TYPE the change gave, with its entry; none for the row’s old TYPE, for another reach or another day; two rows of that routine and TYPE — none; a plan with no line — the one row of the routine; a plan with two lines — the copy of the line opened, every box after it on that line', async () => {
  const WORDS = 'a made-up refusal of the split';
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const before = await daysOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedInForm(at, { start: '08:00', budget: '9.00' }), 'day', (routes) => routes.refuse('routines', WORDS));
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['start', WORDS, []], 'at that box, in the route’s words');
    assert.equal(stop.at, at, 'the very row handed back');
    assert.deepEqual(sent, [splitSent(SWIM, 'day', { to: 'routine', body: { start_time: '08:00' } })], 'nothing after it');
    assert.deepEqual(await daysOf(house, SWIM.id), before, 'and nothing of the plan moved');
  }
  for (const reach of REACHES) {
    const house = houseOf([SWIM, WALK]);
    routineIn(house, WALK.id).name = splitName(SWIM, reach);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { budget: '9.00' }), reach);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved, stop.at === at, sent.length], ['budget', 'a routine with this name already exists', [], true, 1], `${reach}: a name another routine holds`);
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { budget: '9.00', city: 'Dune Point' }), 'day', (routes) => routes.leaveOut(splitName(SWIM, 'day')));
    assert.deepEqual(ran, { kind: 'stopped', saved: ['city'], column: null, words: rowEditLostWords(D), at: null }, 'saved, and not found again');
    assert.equal(sent.length, 2, 'nothing after the read');
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { budget: '9.00', city: 'Dune Point' }), 'day', (routes) => routes.failRead('the sheet is resting for a made-up reason'));
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.at, stop.saved, sent.length], [null, null, ['city'], 2], 'the read fails');
    assert.ok(stop.words.startsWith(ledgerFailedWords('the sheet is resting for a made-up reason')), 'in the read’s words');
  }

  const splitOf = (p: Plan, change: Extract<PlanCellWrite, { readonly to: 'split' }>['change']) => ({ to: 'split', routineId: p.id, day: D, reach: 'day', change }) as const;
  {
    const house = houseOf([SWIM, WALK]);
    const at = await atOf(house, SWIM.id);
    const write = splitOf(SWIM, { to: 'line', lineId: lineOf(SWIM), body: { activity: 'Tide Dip' } });
    await withRoutes(house, async () => { assert.deepEqual(await saveDayCell(write), { ok: true }); });
    const { sheet, editing } = await answerOf(house, D);
    const row = sheet.find((r) => r.description === 'Tide Dip');
    if (row === undefined) return assert.fail('the row the split made');
    const found = rowEditSplitFound(sheet, editing, at, write);
    if (found === null) return assert.fail('found');
    assert.ok(found.row === row && found.editing === editing[row.key], 'that very row, with its very entry');
    for (const change of [null, { to: 'line', lineId: lineOf(SWIM), body: { budget_amount: '9.00' } }, { to: 'routine', body: { start_time: '08:00' } }] as const) assert.equal(rowEditSplitFound(sheet, editing, at, { ...write, change }), null, 'none for the row’s old TYPE');
    assert.deepEqual([rowEditSplitFound(sheet, editing, at, { ...write, reach: 'after' }), rowEditSplitFound(sheet, editing, at, { ...write, day: day(1) }), rowEditSplitFound([], editing, at, write)], [null, null, null], 'none for another reach, another day, or a sheet without it');
    const beside = (key: string, over: { readonly description?: string }): LedgerSheetRow => ({ ...row, ...over, key });
    const twin = beside(`${row.key}:twin`, {});
    assert.equal(rowEditSplitFound([...sheet, twin], { ...editing, [twin.key]: editing[row.key] }, at, write), null, 'two rows of that routine and TYPE — none, never the first');
    const other = beside(`${row.key}:other`, { description: 'Tide Rest' });
    assert.equal(rowEditSplitFound([other, ...sheet], { ...editing, [other.key]: editing[row.key] }, at, write)?.row, row, 'another line of it is passed over');
  }
  {
    const house = houseOf([QUIET], [QUIET.id]);
    const at = await atOf(house, QUIET.id);
    const write = splitOf(QUIET, { to: 'routine', body: { start_time: '19:00' } });
    await withRoutes(house, async () => { assert.deepEqual(await saveDayCell(write), { ok: true }); });
    const { sheet, editing } = await answerOf(house, D);
    const found = rowEditSplitFound(sheet, editing, at, write);
    assert.deepEqual([found?.row.description, found?.row.time, found?.editing.lineId], [splitName(QUIET, 'day'), '19:00', null], 'a plan with no line — the one row of the routine, whatever its TYPE');
    const twin = { ...sheet[0], key: `${sheet[0].key}:twin` };
    assert.equal(rowEditSplitFound([...sheet, twin], { ...editing, [twin.key]: editing[sheet[0].key] }, at, write), null, 'and of two, none');
  }
  for (const reach of REACHES) {
    const house = houseOf([SWIM]);
    const [line] = routineIn(house, SWIM.id).steps;
    routineIn(house, SWIM.id).steps.push({ ...line, id: 'tide-swim-line-2', activity: 'Tide Rest', step_order: 1 });
    const answer = await answerOf(house, D);
    const row = answer.sheet.find((r) => r.description === 'Tide Rest');
    if (row === undefined) return assert.fail('the second line’s row');
    const entry = answer.editing[row.key];
    if (!entry.plan) return assert.fail('its plan');
    const at: RowEditAt = { row, recording: answer.recording[row.key], editing: entry };
    const { ran, sent } = await edited(house, at, typedOver(at, { subAccountName: 'Tide Nap', budget: '9.00' }), reach);
    assert.deepEqual(ran, { kind: 'saved', saved: ['subAccountName', 'budget'], day: D }, `${reach}: a plan of two lines`);
    const made = routineNamed(house, splitName(SWIM, reach));
    assert.deepEqual(made.steps.map((s) => [s.activity, Number(s.budget_amount)]), [['Tide Swim', 6], ['Tide Nap', 9]], 'both boxes on the copy of the line opened');
    assert.equal(sent.length, 4);
  }
});

// ── D8 · VENDOR AND ITEMS ────────────────────────────────────────────────────────────────────────────────────────────

test('D8 VENDOR on a repeating day: where the plan keeps none — nothing asked, that day’s own, at the row’s instant, the other days keeping none; beside BUDGETED COST the box that asks goes first; where the plan keeps one for every day — this day only, the day made one-time, then VENDOR, its ITEMS, or VENDOR cleared, the one-off’s own, the other days keeping theirs; beside FREQUENCY — refused in the sheet’s words, nothing sent, no vendor added to the book. VENDOR cleared with ITEMS typed, on that day and on a one-off — stopped at ITEMS in the sheet’s words, VENDOR saved; VENDOR replaced with ITEMS typed — both held', async () => {
  const vendorPost = (line: string, clock: string, rest: Body): Sent => ({ method: 'POST', url: '/api/operations/plan-vendors', body: { kind: 'routine_line', id: line, instant: `${D}T${clock}:00.000Z`, ...rest } });
  const vendorDelete = (line: string, clock: string): Sent => ({ method: 'DELETE', url: `/api/operations/plan-vendors?${new URLSearchParams({ kind: 'routine_line', id: line, instant: `${D}T${clock}:00.000Z` }).toString()}`, body: undefined });
  const vendorsHeld = async (house: House, id: string): Promise<Readonly<Record<string, readonly string[]>>> => Object.fromEntries(Object.entries(await daysOf(house, id)).map(([on, own]) => [on, [own.vendor, own.description]]));
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const typed = typedOver(at, { vendor: 'Reef Kiosk' });
    assert.equal(rowEditAsk(at, typed.boxes, typed.columns), null, 'nothing asked');
    const { ran, sent } = await edited(house, at, typed, null);
    assert.deepEqual(ran, { kind: 'saved', saved: ['vendor'], day: D });
    assert.deepEqual(sent, [vendorPost(lineOf(SWIM), '07:30', { vendorId: 'v-reef-kiosk' }), readOf(D)], 'that day’s own, at the row’s instant');
    assert.deepEqual(await vendorsHeld(house, SWIM.id), Object.fromEntries([-2, -1, 0, 1, 2].map((n) => [day(n), [n === 0 ? 'Reef Kiosk' : '', '']])), 'the other days keep none');
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { vendor: 'Reef Kiosk', budget: '9.00' }), 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['budget', 'vendor'], day: D }, 'the box that asks goes first');
    const made = routineNamed(house, splitName(SWIM, 'day'));
    assert.deepEqual(sent, [splitSent(SWIM, 'day', { to: 'line', lineId: lineOf(SWIM), body: { budget_amount: '9.00' } }), readOf(D), vendorPost(made.steps[0].id, '07:30', { vendorId: 'v-reef-kiosk' }), readOf(D)]);
    assert.deepEqual([await vendorsHeld(house, made.id), Object.values(await vendorsHeld(house, SWIM.id)).flat().join('')], [{ [D]: ['Reef Kiosk', ''] }, ''], 'on the one-off; the plan’s days keep none');
  }
  const KEPT = ['Dune Bakery', 'one made-up dune roll'];
  for (const [what, typed, saved, writes, held] of [
    ['VENDOR', { vendor: 'Reef Kiosk' }, ['recurring', 'vendor'], (line) => [vendorPost(line, '09:00', { vendorId: 'v-reef-kiosk' })], ['Reef Kiosk', KEPT[1]]],
    ['its ITEMS', { description: 'two made-up dune rolls' }, ['recurring', 'description'], (line) => [vendorPost(line, '09:00', { vendorId: 'v-dune-bakery', items: 'two made-up dune rolls' })], [KEPT[0], 'two made-up dune rolls']],
    ['VENDOR with ITEMS', { vendor: 'Reef Kiosk', description: 'two made-up dune rolls' }, ['recurring', 'vendor', 'description'], (line) => [vendorPost(line, '09:00', { vendorId: 'v-reef-kiosk' }), vendorPost(line, '09:00', { vendorId: 'v-reef-kiosk', items: 'two made-up dune rolls' })], ['Reef Kiosk', 'two made-up dune rolls']],
    ['VENDOR cleared', { vendor: '' }, ['recurring', 'vendor'], (line) => [vendorDelete(line, '09:00')], ['', '']],
  ] as const satisfies readonly (readonly [string, Typed, readonly string[], (line: string) => readonly Sent[], readonly string[]])[]) {
    const house = houseOf(WEEK);
    const at = await atOf(house, ROLL.id);
    const { ran, sent } = await edited(house, at, typedOver(at, typed), 'day');
    assert.deepEqual(ran, { kind: 'saved', saved, day: D }, `${what}, this day only: the day made one-time, then its own`);
    const made = routineNamed(house, splitName(ROLL, 'day'));
    assert.deepEqual(sent, [splitSent(ROLL, 'day', null), readOf(D), ...writes(made.steps[0].id).flatMap((write) => [write, readOf(D)])], what);
    assert.deepEqual(await vendorsHeld(house, made.id), { [D]: held }, `${what}: held by that day`);
    assert.deepEqual(await vendorsHeld(house, ROLL.id), Object.fromEntries([-2, -1, 1, 2].map((n) => [day(n), KEPT])), `${what}: the other days keep theirs`);
  }
  for (const reach of [null, ...REACHES]) {
    const house = houseOf(WEEK);
    const at = await atOf(house, ROLL.id);
    const typed = typedOver(at, { vendor: 'Made Up Shack', frequency: EVERY_OTHER_DAY });
    assert.equal(rowEditAsk(at, typed.boxes, typed.columns), null, 'beside FREQUENCY nothing is asked');
    const { ran, sent } = await edited(house, at, typed, reach);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved, stop.at === at], ['vendor', REPEATING_ROW_WORDS(nameOf(ROLL)), [], true], 'refused in the sheet’s words');
    assert.deepEqual([sent, house.directory.some((v) => v.vendor_name === 'Made Up Shack')], [[], false], 'nothing sent, and no vendor added to the book');
  }
  for (const [p, reach, saved] of [[ROLL, 'day', ['recurring', 'vendor']], [LUNCH, null, ['vendor']]] as const) {
    const house = houseOf(WEEK);
    const at = await atOf(house, p.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { vendor: '', description: 'a made-up tray' }), reach);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['description', ITEMS_CELL_NO_VENDOR_WORDS, saved], `${p.kind}: VENDOR cleared with ITEMS typed — stopped at ITEMS, never said saved`);
    assert.deepEqual([stop.at?.row.vendor, writesOf(sent).some((s) => JSON.stringify(s.body ?? '').includes('a made-up tray'))], [null, false], `${p.kind}: VENDOR cleared, the ITEMS never sent`);
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, LUNCH.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { vendor: 'Reef Kiosk', description: 'a made-up tray' }), null);
    assert.deepEqual(ran, { kind: 'saved', saved: ['vendor', 'description'], day: D }, 'on a one-off, VENDOR replaced with ITEMS typed');
    assert.deepEqual(writesOf(sent), [vendorPost(lineOf(LUNCH), '12:00', { vendorId: 'v-reef-kiosk' }), vendorPost(lineOf(LUNCH), '12:00', { vendorId: 'v-reef-kiosk', items: 'a made-up tray' })]);
    assert.deepEqual(await vendorsHeld(house, LUNCH.id), { [D]: ['Reef Kiosk', 'a made-up tray'] }, 'both held');
  }
});

// ── D9 · THE WHOLE PLAN'S BOXES, ON THIS DAY ALONE ───────────────────────────────────────────────────────────────────

test('D9 the whole plan’s boxes on this day alone — the day made one-time, the split with no change, then the one-off’s own write: START DATE, the plan’s other days as they were; END DATE, the line’s minutes to that day; ENTITY with its CATEGORY, one write of the two, never the CATEGORY on the old book; a TYPE that is the plan’s name; and a refusal after the day was made one-time — RECURRENCE said saved, the row handed back a one-off', async () => {
  for (const [what, p, typed, saved, on, write] of [
    ['START DATE', SWIM, { date: day(3) }, 'date', day(3), (made) => routinePatchSent(made, { start_date: day(3), end_date: day(3), name: `Tide Swim · ${day(3)} 07:30` })],
    ['END DATE', SWIM, { endDate: day(1) }, 'endDate', D, (_made, line) => linePatchSent(line, { duration_minutes: 24 * 60 + 45 })],
    ['ENTITY with its CATEGORY', SWIM, { book: 'B', accountName: '9500' }, 'book', D, (made) => routinePatchSent(made, { entity_id: 'B', coa_code: '9500' })],
    ['a TYPE that is the plan’s name', QUIET, { subAccountName: 'Still Hour' }, 'subAccountName', D, (made) => routinePatchSent(made, { name: 'Still Hour' })],
  ] as const satisfies readonly (readonly [string, Plan, Typed, AddEventColumn, string, (made: string, line: string) => Sent])[]) {
    const house = houseOf([...WEEK, QUIET], [QUIET.id]);
    const at = await atOf(house, p.id);
    const before = await daysOf(house, p.id);
    const inForm = typedInForm(at, typed);
    const { ran, sent } = await edited(house, at, inForm, 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['recurring', saved], day: on }, what);
    const [made] = house.routines.filter((r) => r.id.startsWith('r-made-'));
    const line = made.steps.length === 0 ? 'none' : made.steps[0].id;
    assert.deepEqual(sent, [splitSent(p, 'day', null), readOf(D), write(made.id, line), readOf(on)], `${what}: the split with no change, then its own write`);
    assert.deepEqual(ownOf(await atOf(house, made.id, on)), { ...inForm.boxes, ...ONE_TIME }, `${what}: the row holds it`);
    assert.deepEqual(await daysOf(house, p.id), daysWhere(before, (d) => d !== D), `${what}: the plan’s other days as they were`);
  }
  {
    const WORDS = 'a made-up refusal of the day typed';
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedInForm(at, { date: day(3), budget: '9.00' }), 'day', (routes) => routes.refuse('routines', WORDS, 1));
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['date', WORDS, ['recurring']], 'refused after the day was made one-time: RECURRENCE said saved');
    if (stop.at === null) return assert.fail('the row handed back');
    assert.deepEqual([stop.at.editing.once, stop.at.editing.routineId, ownOf(stop.at)], [true, routineNamed(house, splitName(SWIM, 'day')).id, { ...ownOf(at), ...ONE_TIME }], 'a one-off, in the routine the split made');
    assert.equal(writesOf(sent).length, 2, 'nothing after it');
  }
});

// ── D10 · THE END THE CLOCKS CARRY ───────────────────────────────────────────────────────────────────────────────────

test('D10 the end the clocks carry: a START TIME or an END TIME typed past midnight, or back before it, offers both answers, and either lands the four boxes as the form held them, with nothing left; an END DATE the clocks do not reach asks this day only, and lands; an end cleared on a row that ends the next day — this day only, and every day after is refused before anything is sent; an END DATE typed blank is its START DATE', async () => {
  const clocksOf = (own: RowEditBoxes): readonly (string | undefined)[] => [own.date, own.start, own.endDate, own.end];
  for (const [p, typed, lands, writes] of [
    [SWIM, { end: '06:00' }, ['07:30', day(1), '06:00'], 1], [SWIM, { start: '23:45' }, ['23:45', day(1), '00:30'], 1],
    [WATCH, { start: '23:30' }, ['23:30', day(1), '07:30'], 1], [WATCH, { start: '13:00' }, ['13:00', D, '21:00'], 1], [WATCH, { start: '13:00', end: '20:00' }, ['13:00', D, '20:00'], 2],
    [WATCH, { end: '05:00' }, ['22:00', day(1), '05:00'], 1], [WATCH, { end: '23:00' }, ['22:00', day(1), '23:00'], 1],
    [QUIET, { end: '01:00' }, ['20:00', day(1), '01:00'], 1], [QUIET, { start: '23:30' }, ['23:30', day(1), '00:30'], 2], [QUIET, { end: '19:00' }, ['20:00', day(1), '19:00'], 1],
    [QUIET, { start: '23:30', end: '23:45', endDate: D }, ['23:30', D, '23:45'], 2],
  ] as const satisfies readonly (readonly [Plan, Typed, readonly string[], number])[]) {
    for (const reach of REACHES) {
      const label = `${p.kind}, ${JSON.stringify(typed)}, ${reach}`;
      const house = houseOf([p], [QUIET.id]);
      const at = await atOf(house, p.id);
      const inForm = typedInForm(at, typed);
      assert.deepEqual(clocksOf(inForm.boxes), [D, ...lands], `${label}: as the form holds them`);
      assert.deepEqual(rowEditAsk(at, inForm.boxes, inForm.columns), said(at, THIS_DAY, EVERY_AFTER), `${label}: both answers`);
      const { ran, sent } = await edited(house, at, inForm, reach);
      assert.deepEqual([ran.kind, writesOf(sent).length], ['saved', writes], `${label}: nothing left`);
      const days = await daysOf(house, routineNamed(house, splitName(p, reach)).id);
      assert.deepEqual(Object.keys(days), reach === 'day' ? [D] : [D, day(1), day(2)], label);
      assert.deepEqual(clocksOf(days[D]), [D, ...lands], `${label}: lands as the form held it`);
      if (reach === 'after') assert.deepEqual(clocksOf(days[day(1)]), [day(1), lands[0], lands[1] === D ? day(1) : day(2), lands[2]], `${label}: and on the day after it`);
    }
  }
  for (const [p, typed, lands] of [
    [SWIM, { start: '08:00', endDate: day(1) }, ['08:00', day(1), '08:45']], [SWIM, { endDate: day(1), end: '09:00' }, ['07:30', day(1), '09:00']], [WATCH, { endDate: D, end: '23:00' }, ['22:00', D, '23:00']],
    [WATCH, { end: '' }, ['22:00', day(1), '']], [WATCH, { start: '' }, ['', day(1), '']],
  ] as const satisfies readonly (readonly [Plan, Typed, readonly string[]])[]) {
    const label = `${p.kind}, ${JSON.stringify(typed)}`;
    const house = houseOf([p]);
    const at = await atOf(house, p.id);
    const inForm = typedInForm(at, typed);
    assert.deepEqual(clocksOf(inForm.boxes), [D, ...lands], `${label}: as the form holds them`);
    assert.deepEqual(rowEditAsk(at, inForm.boxes, inForm.columns), said(at, THIS_DAY), `${label}: this day only`);
    const barred = await edited(house, at, inForm, 'after');
    const stop = stoppedOf(barred.ran);
    assert.deepEqual([stop.column, stop.words, stop.saved, barred.sent], ['endDate', REPEATING_WHOLE_WORDS(nameOf(p), headWordOf('endDate')), [], []], `${label}: on every day after refused, nothing sent`);
    const { ran } = await edited(house, at, inForm, 'day');
    assert.equal(ran.kind, 'saved', label);
    assert.deepEqual(clocksOf(ownOf(await atOf(house, house.routines[1].id))), [D, ...lands], `${label}: lands as the form held it`);
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const blank = typedInForm(at, { endDate: '' });
    assert.deepEqual([blank.boxes.endDate, blank.columns, rowEditAsk(at, blank.boxes, blank.columns)], ['', ['endDate'], null], 'an END DATE typed blank is its START DATE, where the clocks end — nothing asked');
    const { ran, sent } = await edited(house, at, blank, null);
    assert.deepEqual([ran, sent], [{ kind: 'saved', saved: [], day: D }, []], 'and nothing left to save');
    const quiet = await atOf(houseOf([QUIET], [QUIET.id]), QUIET.id);
    const past = typedInForm(quiet, { start: '23:30', end: '23:45' });
    assert.deepEqual([clocksOf(past.boxes), rowEditAsk(quiet, past.boxes, past.columns)], [[D, '23:30', day(1), '23:45'], said(quiet, THIS_DAY)], 'a plan with no line of its own reads its END TIME within the day: the next day the form holds is END DATE’s own to write');
  }
});

// ── D11 · A BOX TYPED BACK ───────────────────────────────────────────────────────────────────────────────────────────

test('D11 a box typed back: ENTITY typed back to the row’s own book, a CATEGORY held — nothing left, nothing asked, nothing sent, on a one-off and on a repeating day; RECURRENCE typed to one-time and back with FREQUENCY picked as it was, beside BUDGETED COST, this day only — one write, and the day is a one-off still; START DATE beside FREQUENCY — stopped at START DATE in the sheet’s words; a FREQUENCY its rule refuses beside BUDGETED COST — stopped at FREQUENCY, never dropped; nothing sent in either', async () => {
  for (const p of [WALK, SWIM]) {
    const house = houseOf(WEEK);
    const at = await atOf(house, p.id);
    const back = typedOver(at, { book: 'P' });
    assert.deepEqual([ownOf(at).book, ownOf(at).accountName, entityPickValue('P', '9960') === 'P'], ['P', '9960', false], 'its own book, a CATEGORY held — the two are one text of the sheet’s box');
    assert.deepEqual([nextRowEdit(at, back.boxes, back.columns, []), rowEditAsk(at, back.boxes, back.columns)], [{ kind: 'done' }, null], `${p.kind}: nothing left, nothing asked`);
    const { ran, sent } = await edited(house, at, back, null);
    assert.deepEqual([ran, sent], [{ kind: 'saved', saved: [], day: D }, []], `${p.kind}: nothing sent`);
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, WALK.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { book: 'P', accountName: '9400' }), null);
    assert.deepEqual(ran, { kind: 'saved', saved: ['accountName'], day: D }, 'and a CATEGORY typed beside it is its own write');
    assert.deepEqual(writesOf(sent), [linePatchSent(lineOf(WALK), { coa_code: '9400' })]);
  }
  {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const typed = typedOver(at, { recurring: RECURRING_WORDS, frequency: DAILY, budget: '9.00' });
    assert.deepEqual(rowEditAsk(at, typed.boxes, typed.columns), said(at, THIS_DAY, EVERY_AFTER), 'FREQUENCY picked as it was asks nothing of its own');
    const { ran, sent } = await edited(house, at, typed, 'day');
    assert.deepEqual(ran, { kind: 'saved', saved: ['budget'], day: D });
    assert.deepEqual(writesOf(sent), [splitSent(SWIM, 'day', { to: 'line', lineId: lineOf(SWIM), body: { budget_amount: '9.00' } })], 'one write');
    assert.equal((await atOf(house, routineNamed(house, splitName(SWIM, 'day')).id)).editing.once, true, 'and the day is a one-off still');
  }
  for (const [typed, column, words] of [
    [{ date: day(3), frequency: EVERY_OTHER_DAY }, 'date', REPEATING_DATE_WORDS(nameOf(SWIM))], [{ frequency: SUNDAYS, budget: '9.00' }, 'frequency', FREQUENCY_SUNDAY_WORDS], [{ recurring: RECURRING_WORDS, frequency: '', budget: '9.00' }, 'frequency', requiredWords('frequency')],
  ] as const satisfies readonly (readonly [Typed, AddEventColumn, string])[]) {
    const house = houseOf(WEEK);
    const at = await atOf(house, SWIM.id);
    const { ran, sent } = await edited(house, at, typedOver(at, typed), null);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved, stop.at === at, sent], [column, words, [], true, []], `${JSON.stringify(typed)}: stopped there, nothing sent`);
  }
});

// ── THE FORM, RUN (eventEdit01.test.ts's own runner, copied as it is) ──────────────────────────────────────────────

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

/** A component run as React runs it, as far as this one needs: its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first. */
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
const only = (els: readonly El[], what: string): El => {
  assert.equal(els.length, 1, `one ${what}`);
  return els[0];
};
const marked = (tree: React.ReactNode, mark: string): El[] => elementsIn(tree).filter((el) => el.props[mark] !== undefined);
const boxIn = (tree: React.ReactNode, column: string): El => only(elementsIn(tree).filter((el) => el.props['data-time-form-box'] === column), `box ${column}`);
/** A control pressed by its own handler. */
function press(el: El, handler: string, ...args: readonly unknown[]): void {
  const run = el.props[handler];
  if (typeof run !== 'function') return assert.fail(`${handler} is no handler on ${String(el.type)}`);
  (run as (...a: readonly unknown[]) => unknown)(...args);
}
const textOf = (node: React.ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map((kid: React.ReactNode) => textOf(kid)).join('');
  if (!React.isValidElement(node)) return '';
  return textOf((node as El).props.children as React.ReactNode);
};
/** FREQUENCY's own box, in the form's. */
const frequencyIn = (tree: React.ReactNode): El => only(elementsIn(boxIn(tree, 'frequency')).filter((el) => el.type === FrequencyBox), 'FrequencyBox');
/** Each box typed in turn, by its own onChange — FREQUENCY's through the sheet's own box — the form drawn after each, as a person types. */
function typeBoxes(form: Form, boxes: Typed): React.ReactNode {
  let tree = form.draw();
  for (const [column, value] of Object.entries(boxes)) {
    if (column === 'frequency') press(frequencyIn(tree), 'onChange', value); else press(boxIn(tree, column), 'onChange', { target: { value } });
    tree = form.draw();
  }
  return tree;
}
const submitIn = (tree: React.ReactNode): El => only(marked(tree, 'data-time-form-submit'), 'submit');
const OPEN_READS = 2;
/** The form opened on a row as the grid opens it: its reads let land; drawn until the books are in. */
async function openedOn(edit: RowEditAt): Promise<{ readonly form: Form; readonly told: Told }> {
  const told: Told = { added: [], part: 0, cancel: 0 };
  const form = mounted(TimeRowForm, { onCancel: () => { told.cancel += 1; }, onAdded: (on: string) => { told.added.push(on); }, onPartAdded: () => { told.part += 1; }, edit });
  form.draw();
  await settled();
  form.draw();
  form.draw();
  return { form, told };
}
/** Every answer let land until the button is no longer busy, the form drawn. */
async function landed(form: Form): Promise<React.ReactNode> {
  let tree = form.draw();
  for (let i = 0; i < 40 && submitIn(tree).props['aria-busy'] === true; i += 1) { await settled(); tree = form.draw(); }
  assert.equal(submitIn(tree).props['aria-busy'], false, 'the run has ended');
  return form.draw();
}
/** Save changes pressed. */
async function savePressed(form: Form): Promise<React.ReactNode> { press(submitIn(form.draw()), 'onClick'); return landed(form); }
/** The question drawn, and its answers' buttons, each by its reach. */
const questionIn = (tree: React.ReactNode): El[] => marked(tree, 'data-time-form-asks');
const answersIn = (tree: React.ReactNode): El[] => marked(tree, 'data-time-form-reach');
const answerIn = (tree: React.ReactNode, reach: RowEditReach): El => only(answersIn(tree).filter((el) => el.props['data-time-form-reach'] === reach), `answer ${reach}`);
/** The form run on a row of a fresh house: what was sent after it opened, what the caller was told. */
async function formRun(p: Plan, run: (form: Form, routes: Routes, at: RowEditAt, house: House) => Promise<void>): Promise<{ readonly told: Told; readonly sent: readonly Sent[]; readonly house: House }> {
  const house = houseOf(WEEK);
  const at = await atOf(house, p.id);
  let told: Told = { added: [], part: 0, cancel: 0 };
  const sent = await withRoutes(house, async (routes) => { const opened = await openedOn(at); told = opened.told; await run(opened.form, routes, at, house); });
  assert.deepEqual(sent.slice(0, OPEN_READS).map((s) => [s.method, s.url]), [['GET', '/api/entities'], ['GET', '/api/operations/vendor-directory']], 'opened: the books and the vendors read');
  return { told, sent: sent.slice(OPEN_READS), house };
}

// ── D12 · THE FORM ON A REPEATING DAY ────────────────────────────────────────────────────────────────────────────────

test('D12 the form on a repeating day, run: its tile opens it, holding the plan’s RECURRENCE and FREQUENCY; Save changes with a box that asks sends nothing and draws the question right after the button’s row, in an alert, its two answers in the sheet’s words; a typing takes it away; asked again and answered, it is gone and the edit runs with that reach, the caller told the day once; RECURRENCE to one-time, START DATE and FREQUENCY each draw one answer; VENDOR where the plan keeps none is sent at once; a one-off asks nothing; the route’s refusal of a split is said, and asked again; a day made one-time and then refused is a one-off, and asks no more; what the rule throws is said where the form is', async () => {
  {
    const house = houseOf(WEEK);
    const answer = await answerOf(house, D);
    const at = await atOf(house, SWIM.id);
    const row = answer.sheet.find((r) => r.key === at.row.key);
    if (row === undefined) return assert.fail('the swim’s row');
    const tile = timeTileRowOf(timeTileId(row), answer.sheet, answer);
    if (tile === undefined || !tile.found) return assert.fail('the swim’s tile');
    const opened = timeEditOf(tile);
    assert.ok(opened !== null && opened.row === tile.row && opened.recording === tile.recording && opened.editing === tile.editing, 'the tile of a repeating day opens the form, on its very row');
  }
  const nothingFrom = async (form: Form, routes: Routes, run: () => Promise<React.ReactNode>): Promise<React.ReactNode> => {
    const before = routes.sent.length;
    const tree = await run();
    await settled();
    assert.deepEqual(routes.sent.slice(before), [], 'nothing sent');
    assert.equal(submitIn(form.draw()).props['aria-busy'], false);
    return tree;
  };
  {
    const { told, sent, house } = await formRun(SWIM, async (form, routes, at) => {
      const first = form.draw();
      assert.deepEqual([boxIn(first, 'recurring').props.value, frequencyIn(first).props.value, boxIn(first, 'start').props.value], [RECURRING_WORDS, DAILY, '07:30'], 'opened holding the plan’s RECURRENCE and FREQUENCY');
      assert.equal(questionIn(first).length, 0, 'no question before a press');
      typeBoxes(form, { start: '08:00' });
      const asked = await nothingFrom(form, routes, () => savePressed(form));
      const question = only(questionIn(asked), 'question');
      assert.equal(question.props.role, 'alert', 'in an alert');
      assert.deepEqual(elementsIn(question).filter((el) => el.type === 'p').map((el) => [textOf(el), el.props.className]), [[CHANGE_DAY_QUESTION('Tide Swim', D, nameOf(SWIM)), SAID]], 'the sheet’s question, said as the form says');
      assert.deepEqual(answersIn(question).map((el) => [el.type, el.props['data-time-form-reach'], textOf(el), el.props.disabled, el.props.className]), [THIS_DAY, EVERY_AFTER].map(({ reach, words }) => ['button', reach, words, false, 'rounded-full border border-border px-2 py-0.5 text-xs text-text-muted hover:bg-bg-row disabled:opacity-50']), 'its two answers, in the sheet’s words and order');
      assert.equal(answersIn(asked).length, 2, 'and nowhere else');
      const siblings = elementsIn(asked).map((el) => el.props.children).find((kids): kids is React.ReactNode[] => Array.isArray(kids) && kids.includes(question));
      if (siblings === undefined) return assert.fail('the question stands in the form');
      assert.equal(marked(siblings[siblings.indexOf(question) - 1], 'data-time-form-submit').length, 1, 'right after the button’s row');
      const typedOn = await nothingFrom(form, routes, async () => typeBoxes(form, { city: 'Dune Point' }));
      assert.deepEqual([questionIn(typedOn).length, answersIn(typedOn).length], [0, 0], 'a typing takes it away');
      await nothingFrom(form, routes, () => savePressed(form));
      const again = await nothingFrom(form, routes, () => savePressed(form));
      assert.equal(questionIn(again).length, 1, 'asked again — and pressed again, the one question');
      press(answerIn(again, 'day'), 'onClick');
      const running = form.draw();
      assert.deepEqual([questionIn(running).length, submitIn(running).props['aria-busy'], submitIn(running).props.disabled], [0, true, true], 'answered: the question gone, the run out, the button shut');
      const done = await landed(form);
      assert.deepEqual(['data-time-form-asks', 'data-time-form-stopped', 'data-time-form-thrown'].map((mark) => marked(done, mark).length), [0, 0, 0]);
      assert.equal(at.editing.once, false);
    });
    const made = routineNamed(house, splitName(SWIM, 'day'));
    assert.deepEqual(sent, [splitSent(SWIM, 'day', { to: 'routine', body: { start_time: '08:00' } }), readOf(D), routinePatchSent(made.id, { place: 'Dune Point, Gull Coast, Lowland' }), readOf(D)], 'run with that reach');
    assert.deepEqual(told, { added: [D], part: 0, cancel: 0 }, 'the caller told the day once');
  }
  {
    const { told, sent, house } = await formRun(SWIM, async (form) => { typeBoxes(form, { budget: '9.00' }); press(answerIn(await savePressed(form), 'after'), 'onClick'); await landed(form); });
    assert.deepEqual(sent, [splitSent(SWIM, 'after', { to: 'line', lineId: lineOf(SWIM), body: { budget_amount: '9.00' } }), readOf(D)], 'the other answer, its own reach');
    assert.deepEqual([told.added, Object.values(await daysOf(house, routineNamed(house, splitName(SWIM, 'after')).id)).map((own) => own.budget)], [[D], ['9.00', '9.00', '9.00']]);
  }
  for (const [what, typed, answer] of [['RECURRENCE to one-time', { recurring: ONE_TIME_WORDS }, THIS_DAY], ['START DATE', { date: day(3) }, THIS_DAY], ['FREQUENCY', { frequency: EVERY_OTHER_DAY }, EVERY_AFTER]] as const satisfies readonly (readonly [string, Typed, RowEditAsk['answers'][number]])[]) {
    const { told, sent } = await formRun(SWIM, async (form, routes) => {
      typeBoxes(form, typed);
      const asked = await nothingFrom(form, routes, () => savePressed(form));
      assert.deepEqual(answersIn(asked).map((el) => [el.props['data-time-form-reach'], textOf(el)]), [[answer.reach, answer.words]], `${what}: one answer`);
      press(answerIn(asked, answer.reach), 'onClick');
      await landed(form);
    });
    assert.deepEqual([told.added, (sent[0].body as { split: { reach: string } }).split.reach], [[what === 'START DATE' ? day(3) : D], answer.reach], `${what}: answered and saved`);
  }
  for (const [p, typed, url] of [[SWIM, { vendor: 'Reef Kiosk' }, '/api/operations/plan-vendors'], [SWIM, { start: '07:30' }, null], [WALK, { budget: '9.00' }, `/api/operations/routines/steps/${lineOf(WALK)}`], [LUNCH, { vendor: 'Reef Kiosk' }, '/api/operations/plan-vendors']] as const satisfies readonly (readonly [Plan, Typed, string | null])[]) {
    const { told, sent } = await formRun(p, async (form) => { typeBoxes(form, typed); assert.equal(questionIn(await savePressed(form)).length, 0, `${p.kind}: nothing asked`); });
    assert.deepEqual([writesOf(sent).map((s) => s.url), told.added], [url === null ? [] : [url], [D]], `${p.kind}, ${JSON.stringify(typed)}: sent at once`);
  }
  {
    const WORDS = 'a made-up refusal of the split';
    const { told, sent } = await formRun(SWIM, async (form, routes) => {
      typeBoxes(form, { budget: '9.00' });
      routes.refuse('routines', WORDS);
      press(answerIn(await savePressed(form), 'day'), 'onClick');
      const stopped = await landed(form);
      assert.deepEqual([textOf(only(marked(stopped, 'data-time-form-stopped'), 'stop')), questionIn(stopped).length, boxIn(stopped, 'budget').props.value], [editStoppedWords('budget', WORDS), 0, '9.00'], 'the refusal by its box, the question gone, the box as typed');
      const again = await nothingFrom(form, routes, () => savePressed(form));
      assert.deepEqual([questionIn(again).length, marked(again, 'data-time-form-stopped').length], [1, 0], 'pressed again: asked again, what stopped the last run cleared');
      press(answerIn(again, 'day'), 'onClick');
      await landed(form);
    });
    assert.deepEqual([told, writesOf(sent).length], [{ added: [D], part: 0, cancel: 0 }, 2]);
  }
  {
    const WORDS = 'a made-up refusal of the day typed';
    const { told, sent, house } = await formRun(SWIM, async (form, routes) => {
      typeBoxes(form, { date: day(3) });
      routes.refuse('routines', WORDS, 1);
      press(answerIn(await savePressed(form), 'day'), 'onClick');
      const stopped = await landed(form);
      const stop = only(marked(stopped, 'data-time-form-stopped'), 'stop');
      assert.equal(textOf(stop), `${editStoppedWords('date', WORDS)}${editSavedWords(['recurring'])}`, 'stopped at START DATE, RECURRENCE said saved');
      assert.deepEqual([boxIn(stopped, 'recurring').props.value, boxIn(stopped, 'date').props.value, questionIn(stopped).length], [ONE_TIME_WORDS, day(3), 0], 'the form filled again from the one-off, START DATE as typed');
      const done = await savePressed(form);
      assert.equal(questionIn(done).length, 0, 'a one-off now: pressed again, it asks nothing');
    });
    const made = routineNamed(house, `Tide Swim · ${day(3)} 07:30`);
    assert.deepEqual(writesOf(sent).slice(1).map((s) => s.url), [`/api/operations/routines/${made.id}`, `/api/operations/routines/${made.id}`], 'START DATE sent again to the one-off');
    assert.deepEqual([told.added, told.part], [[day(3)], 1]);
  }
  {
    const { told, sent } = await formRun(SWIM, async (form, routes, at) => {
      typeBoxes(form, { recurring: 'a made-up recurrence' });
      let words = '';
      try { dayCellAsk(at.row, at.editing, 'recurring', 'a made-up recurrence'); } catch (error) { words = error instanceof Error ? error.message : assert.fail('an error'); }
      assert.ok(words !== '', 'a RECURRENCE the sheet holds no words for is thrown by name');
      const tree = await nothingFrom(form, routes, () => savePressed(form));
      assert.deepEqual([textOf(only(marked(tree, 'data-time-form-thrown'), 'thrown line')), questionIn(tree).length], [editEventThrownWords(words), 0], 'what the rule throws is said where the form is');
    });
    assert.deepEqual([told, sent], [{ added: [], part: 0, cancel: 0 }, []]);
  }
});

// ── D13 · THE SOURCES ────────────────────────────────────────────────────────────────────────────────────────────────

/** The registry's dated sentence at the end of the note above Calendar's row (:172) — THE CHANGE's own words. */
const EDIT_DAY_SENTENCE = "EVENTEDIT-02 (Alex, 2026-12-24): EDIT EVENT OPENS ON A DAY OF A REPEATING EVENT TOO — there Save changes asks first, the time sheet's own question, this day only or this day and every day after, and each box that asks is written as the sheet writes that answer (ledger/rowEdit.ts editRow — cellSaves.ts saveDayCell: the routines PATCH's split, or the whole plan's own write on its first day), a box that is the whole plan's on this day only, the day made one-time first, and the row found again in the routine a split makes; no route is new; the row is still Time's object — still the two beats, still PARTIAL.";
const LAW_COUNT = "const saves = [...editLeaf.matchAll(/\\bsaveCell\\(/g)].length; const answerSaves = [...editLeaf.matchAll(/\\bsaveDayCell\\(/g)].length; const reads = [...editLeaf.matchAll(/\\breadLedger\\(/g)].length; if (saves !== 1 || answerSaves !== 1 || reads !== 1) editFail(`${EDIT_LEAF} calls saveCell ${saves} times, saveDayCell ${answerSaves} times and readLedger ${reads} times — each once`);";
const LAW_PASSAGE = 'EVENTEDIT-02 (2026-12-24): A DAY OF A REPEATING PLAN IS EDITED THROUGH THE ANSWER SAVE OF THE SHEET.';

test('D13 the sources: no word of the question or of an answer typed in the rule, the leaf, the edit’s rules or the form, and none of them sends a request or names a route; the leaf — one saveCell, one saveDayCell, one readLedger, no try and no catch, its lines as ruled, the routine and line kept from the row found; the rule takes splitRoutineName from ./splitDays; the form — its two hooks, one editAskOf, one editRow, its answers shut while a run is out; timeEditOf with no once test; the law’s count and its dated passage, 11,254 lines; the registry’s dated sentence at :172’s end, 761 lines; the grid’s three notes, 428 lines', () => {
  for (const file of [RULE, LEAF, RULES, FORM]) {
    const body = code(file);
    for (const words of [CHANGE_DAY_WORDS, REMOVE_DAYS_AFTER_WORDS, 'is a day of the plan']) assert.equal(body.includes(words), false, `${file}: "${words}" is the sheet’s, not typed`);
    assert.doesNotMatch(body, /\bfetch\s*\(|\/api\//, `${file}: no request, no route`);
  }
  const leaf = code(LEAF);
  const leafLines = leaf.split('\n').map((l) => l.trim());
  assert.deepEqual([count(leaf, 'saveCell('), count(leaf, 'saveDayCell('), count(leaf, 'readLedger(')], [1, 1, 1], 'one saveCell, one saveDayCell, one readLedger');
  assert.doesNotMatch(leaf, /\btry\b|\bcatch\b/, 'no try and no catch');
  for (const line of [
    'const step = nextRowEdit(at, typed, columns, saved, reach);',
    "const save = step.kind === 'answer' ? await saveDayCell(step.write) : await saveCell(at.row, at.recording, at.editing, step.column, step.text, vendors, now);",
    "const day = step.kind === 'save' && step.column === 'date' ? step.text.trim() : at.row.day;",
    "const found = step.kind === 'answer' && step.write.to === 'split' ? rowEditSplitFound(read.value.sheet, read.value.editing, at, step.write) : rowEditFound(read.value.sheet, read.value.editing, ids);",
  ]) assert.equal(leafLines.filter((l) => l === line).length, 1, line);
  assert.equal(leafLines.indexOf('ids = rowEditIdsOf(found.editing);'), leafLines.indexOf('if (found === null) return { kind: \'stopped\', saved, column: null, words: rowEditLostWords(day), at: null };') + 1, 'the routine and line of the row found, kept');
  assert.equal(count(code(RULE), "import { splitRoutineName } from './splitDays';"), 1, 'the split’s own name for the routine it makes');

  const form = code(FORM);
  assert.equal(count(form, "import { useEffect, useState, type ReactNode } from 'react';"), 1, 'its two hooks');
  assert.doesNotMatch(form, /\buse(?!Effect\b|State\b)[A-Z]\w*\(/, 'no other');
  assert.deepEqual(['editAskOf(', 'editRow(', ' data-time-form-asks', ' data-time-form-reach='].map((words) => count(form, words)), [1, 1, 1, 1], 'one editAskOf, one editRow, one question, one row of answers');
  assert.match(form, /void saveChanges\(answer\.reach\); \}\} disabled=\{locked\} className=\{ANSWER\} data-time-form-reach=\{answer\.reach\}>/, 'an answer is shut while a run is out');
  assert.equal(code(RULES).includes('.once'), false, 'timeEditOf reads no once');

  assert.equal(count(code(LAW).split('\n')[3750], LAW_COUNT), 1, 'the law counts the answer save beside the two');
  const note = comments(LAW).split('\n')[3750];
  const passage = note.slice(note.indexOf(LAW_PASSAGE), note.indexOf(' The scans above stand as they were:'));
  assert.ok(note.indexOf(LAW_PASSAGE) > note.indexOf('EVENTEDIT-01 (2026-12-24)') && passage.length > LAW_PASSAGE.length && passage.length < note.length, 'its dated passage, after the one of the edit, before the close');
  assert.deepEqual([passage.includes('(those two alone until then)'), passage.includes("'")], [true, false], 'saying what stood until then, with no apostrophe');
  assert.equal(lineCount(LAW), 11254, '11,254 lines');

  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  assert.deepEqual([cal?.status, cal?.beats], ['PARTIAL', { discover: true, decide: false, commit: false, record: true }], 'Calendar is PARTIAL, its two beats');
  assert.ok(comments(REGISTRY).split('\n')[171].endsWith(` ${EDIT_DAY_SENTENCE}`), ':172 — the dated sentence at its end');
  assert.equal(count(whole(REGISTRY), EDIT_DAY_SENTENCE), 1);
  assert.equal(lineCount(REGISTRY), 761, '761 lines');

  const hub = whole(HUB).split('\n');
  assert.ok(hub[45].includes(' EVENTEDIT-02 (2026-12-24): and a day of a repeating row too'), ':46');
  assert.ok(hub[180].endsWith(' · EVENTEDIT-02 (2026-12-24): or a day of a repeating row'), ':181');
  assert.ok(hub[355].includes(' EVENTEDIT-02 (2026-12-24): a day of a repeating plan has it too (none until then).'), ':356');
  assert.equal(count(whole(HUB), 'a day of a repeating plan has none'), 0, 'and no line says it has none');
  assert.equal(lineCount(HUB), 428, '428 lines');
});
