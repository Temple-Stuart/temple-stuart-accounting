/**
 * EVENTEDIT-01 (Alex, 2026-12-24) — EDIT EVENT: a one-time Time row's panel opens the calendar's form on that row, filled with it, and
 * Save changes writes it box by box through the time sheet's own leaf of an edit (ledger/rowEdit.ts editRow — the sheet's rule for each
 * cell, then its own save, the sheet read again between).
 *
 * THE ROWS are the time sheet's own answer (ledgerAnswer.ts taskLedgerAnswerOf) over the house's stand-in database (liveStopFixture.ts),
 * on made-up days far ahead of the real clock: a lunch whose vendor carries a tag, a walk from 10:00 to 12:00 with no vendor, a crossing
 * that ends on the next day, a pass charged on its date, and a stretch that repeats. THE ROUTES are a stand-in in this file, and it holds
 * state: every write is applied to the plans as its route's contract says — by the routes' own pure rules where they have them — so a
 * read between two saves is the sheet as the save before it left it. Every request is kept in order; a route can be told to refuse its
 * next request, the read to fail once (or to come back broken), and a plan to be left out of one read; a request it was told nothing of is
 * this test's error, thrown by name. THE FORM is drawn and run as addEvent01.test.ts runs it, the real fetch put back after each run.
 * Made-up everything: places, vendors, tags, days, amounts and words.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { code, comments, rejoin } from '../sourceText';
import { OWNER, slugOf, standIn, tablesOf, type Plan } from './liveStopFixture';
import { taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { shiftDay } from '../budget/reportView';
import {
  EMPTY_EXPENSE, END_AT_START_WORDS, END_NEEDS_START_WORDS, ONE_TIME_WORDS, RECURRING_WORDS, REGION_NEEDS_COUNTRY_WORDS, TAG_NEEDS_VENDOR_WORDS,
  bookWordOf, boxTextOf, endDateBeforeWords, entityPickValue, headWordOf, ledgerFailedWords, requiredWords,
  type ExpenseDraft, type LedgerEditing, type LedgerRecording, type LedgerSheetRow, type TypedColumn,
} from '../operations/ledger';
import {
  nextRowEdit, rowEditBoxesOf, rowEditEndFollows, rowEditFound, rowEditIdsOf, rowEditLostWords, rowEditOrder,
  type RowEditAt, type RowEditBoxes, type RowEditClock,
} from '../operations/editedRow';
import {
  EDIT_EVENT_OPEN_WORDS, EDIT_EVENT_SAVE_WORDS, EDIT_EVENT_TITLE, editBoxesOf, editDraftOf, editEventThrownWords, editRefilled, editSavedWords,
  editStoppedColumnOf, editStoppedWords, editTouched, editTyped, editZoneWords, timeEditOf, type EditDraft,
} from '../hub/eventEdit';
import { ADD_EVENT_CANCEL_WORDS, ADD_EVENT_CLOSE_WORDS, ADD_EVENT_COLUMNS, ADD_EVENT_FIELD, ADD_EVENT_SAVE_WORDS, ADD_EVENT_TITLE, type AddEventColumn } from '../hub/addEvent';
import { timeTileId, timeTileRowOf } from '../hub/mapTimeRows';
import { TOOL_REGISTRY } from '../toolRegistry';
// The routes' own pure rules, which the stand-in applies a write by.
import {
  EMPTY_WINDOW_WORDS, END_TIME_REQUIRED_WORDS, START_TIME_REQUIRED_WORDS, allDayTimeInput, clockOfRule, clockOfTime, compileFormToRRule, isOnceRRule, sameClock, withClock,
} from '../operations/rruleHelpers';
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
import { saveCell, type CellVendors } from '../../components/workbench/operations/ledger/cellSaves';
import CoaSelect from '@/components/workbench/operations/routines/CoaSelect';
import TimeRowForm from '@/components/hub/TimeRowForm';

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

// ── THE MADE-UP DAYS AND PLANS ───────────────────────────────────────────────────────────────────────────────────────

/** The day the rows stand on — far ahead of the real clock, so every row is planned. */
const D = '2041-06-12';
const day = (n: number): string => shiftDay(D, n);
/** A lunch at 12:30 for an hour, its vendor carrying a tag (held for that day's occurrence). */
const TAGGED: Plan = { id: 'kelp-lunch', kind: 'Kelp Lunch', account: '9500', day: D, start: '12:30', minutes: 60, dollars: 18, vendor: { name: 'Tern Kitchen', tag: 'made.up_ternkitchen' } };
/** A walk from 10:00 to 12:00, no vendor. */
const PLAIN: Plan = { id: 'reef-walk', kind: 'Reef Walk', account: '9960', day: D, start: '10:00', minutes: 120, dollars: 25 };
/** A crossing from 22:00 for ten hours — it ends on the next day. */
const NIGHT: Plan = { id: 'night-crossing', kind: 'Night Crossing', account: '9600', day: D, start: '22:00', minutes: 600, dollars: 40 };
/** A pass charged on its date — no clock; its rule's clock the all-day one, as the routes leave an all-day one-off. */
const CHARGE: Plan = { id: 'harbour-pass', kind: 'Harbour Pass', account: '9960', day: D, start: null, minutes: null, dollars: 12, rule: 'FREQ=DAILY;COUNT=1;BYHOUR=0;BYMINUTE=0' };
/** A stretch at 07:00 every day from two days before to eight days after. */
const REPEATING: Plan = { id: 'dock-stretch', kind: 'Dock Stretch', account: '9960', day: day(-2), start: '07:00', minutes: 45, dollars: 6, rule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', endDay: day(8) };
const ALL: readonly Plan[] = [TAGGED, PLAIN, NIGHT, CHARGE, REPEATING];
const lineOf = (p: Plan): string => `${p.id}-line`;
/** A FREQUENCY the sheet's box picks, and the rule takes on any day. */
const EVERY_OTHER_DAY = 'FREQ=DAILY;INTERVAL=2';

// ── THE HOUSE — THE PLANS AS THEY STAND ─────────────────────────────────────────────────────────────────────────────

interface LineRow { readonly id: string; is_active: boolean; budget_amount: number | string | null; coa_code: string | null; step_order: number; activity: string; time_of_day: null; duration_minutes: number | null; items: string | null }
interface RoutineRow {
  readonly id: string; entity_id: string; name: string; role: string; location_class: string | null; place: string | null; is_active: boolean;
  start_date: Date | null; end_date: Date | null; removed_days: Date[]; covers_from: Date | null; covers_to: Date | null; budget_amount: string | null; coa_code: string | null;
  schedule_rrule: string; timezone: string; start_time: Date | null; end_time: Date | null; steps: LineRow[];
}
interface DirVendor { readonly id: string; vendor_name: string; readonly entity_id: string; readonly category: string | null; instagram_tag: string | null }
interface VendorRow { readonly id: string; readonly lineId: string; occurrence: Date | null; vendorId: string; items: string | null; why: string | null }
interface House { readonly routines: RoutineRow[]; readonly directory: DirVendor[]; vendorRows: VendorRow[]; made: number }
interface Book { readonly id: string; readonly name: string; readonly entity_type: string }
interface ChartRow { readonly entity_id: string; readonly code: string; readonly name: string; readonly account_type: string }

/** The fixture's own books and chart, as its tables hold them. */
const BOOKS = tablesOf([]).entities as readonly Book[];
const CHART = tablesOf([]).chart_of_accounts as readonly ChartRow[];
/** Two vendors of the Personal book more: one that carries a tag, one that carries none. */
const EXTRA: readonly DirVendor[] = [
  { id: 'v-shell-bakery', vendor_name: 'Shell Bakery', entity_id: 'P', category: null, instagram_tag: 'made.up_shellbakery' },
  { id: 'v-kelp-cart', vendor_name: 'Kelp Cart', entity_id: 'P', category: null, instagram_tag: null },
];

const bookIn = (id: string): Book => { const b = BOOKS.find((x) => x.id === id); if (b === undefined) throw new Error(`eventEdit01: no book ${id}`); return b; };
const planBookOf = (id: string): PlanBook => {
  const b = bookIn(id);
  return { id: b.id, name: b.name, entityType: b.entity_type, chart: CHART.filter((c) => c.entity_id === id).map((c) => ({ code: c.code, name: c.name, account_type: c.account_type, is_archived: false })) };
};
const routineIn = (house: Pick<House, 'routines'>, id: string): RoutineRow => { const r = house.routines.find((x) => x.id === id); if (r === undefined) throw new Error(`eventEdit01: the house holds no routine ${id}`); return r; };
const lineAt = (house: House, lineId: string): { readonly routine: RoutineRow; readonly line: LineRow } | null => {
  const found = house.routines.flatMap((routine) => routine.steps.filter((line) => line.id === lineId).map((line) => ({ routine, line })));
  return found.length === 1 ? found[0] : null;
};
const vendorIn = (house: House, id: string): DirVendor => { const v = house.directory.find((x) => x.id === id); if (v === undefined) throw new Error(`eventEdit01: the directory holds no ${id}`); return v; };
const amountOf = (v: number | string | null): { toString(): string } | null => (v === null ? null : { toString: () => String(v) });
/** A one-off's one instant, as the sheet keys its row: its day at its rule's clock — read in UTC, the house's one zone. */
function instantOf(r: RoutineRow): Date {
  if (r.timezone !== 'UTC') throw new Error(`eventEdit01: the house reads instants in UTC alone — ${r.id} is in ${r.timezone}`);
  const clock = clockOfRule(r.schedule_rrule);
  if (clock === null || r.start_date === null) throw new Error(`eventEdit01: ${r.id} holds no clock or no day to key an occurrence by`);
  return new Date(`${r.start_date.toISOString().slice(0, 10)}T${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}:00.000Z`);
}

/** The house over these plans: the routines as the fixture writes them, the directory of their vendors and two more, and each vendor held for its row's one occurrence. */
function houseOf(plans: readonly Plan[]): House {
  const routines = structuredClone(tablesOf(plans).operations_routines) as RoutineRow[];
  const directory: DirVendor[] = [
    ...plans.flatMap((p): DirVendor[] => (p.vendor === undefined ? [] : [{ id: `v-${slugOf(p.vendor.name)}`, vendor_name: p.vendor.name, entity_id: p.entity === undefined ? 'P' : p.entity, category: null, instagram_tag: p.vendor.tag === undefined ? null : p.vendor.tag }])),
    ...EXTRA.map((v) => ({ ...v })),
  ];
  const vendorRows = plans.flatMap((p): VendorRow[] => (p.vendor === undefined ? [] : [{ id: `pv-${p.id}`, lineId: lineOf(p), occurrence: instantOf(routineIn({ routines }, p.id)), vendorId: `v-${slugOf(p.vendor.name)}`, items: null, why: null }]));
  return { routines, directory, vendorRows, made: 0 };
}

/** The tables as the house now holds them — a plan left out of this one read — each read a copy, the answer never sharing a row with the house. */
function tablesNow(house: House, leftOut: string | null) {
  const rows = house.vendorRows.flatMap((v) => {
    const at = lineAt(house, v.lineId);
    if (at === null) throw new Error(`eventEdit01: vendor row ${v.id} names no line of the house`);
    if (at.routine.id === leftOut) return [];
    const vendor = vendorIn(house, v.vendorId);
    return [{
      id: v.id, routine_id: null, step_id: v.lineId, task_id: null, occurrence_at: v.occurrence, items: v.items,
      vendor: { id: vendor.id, vendor_name: vendor.vendor_name, entity_id: vendor.entity_id, instagram_tag: vendor.instagram_tag }, booked_via_id: null, booked_via: null, why: v.why,
      routine: null, step: { activity: at.line.activity, routine_id: at.routine.id, routine: { name: at.routine.name, timezone: at.routine.timezone } }, task: null,
    }];
  });
  return structuredClone({ ...tablesOf([]), operations_routines: house.routines.filter((r) => r.id !== leftOut), planned_item_vendors: rows });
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
/** The row's own seventeen boxes, as the form holds them, with these typed over them; and the boxes typed, in the form's order. */
function typedOver(at: RowEditAt, typed: Readonly<Partial<Record<AddEventColumn, string>>>): { readonly boxes: Readonly<Record<AddEventColumn, string>>; readonly columns: readonly AddEventColumn[] } {
  return { boxes: { ...editBoxesOf(editDraftOf(at)), ...typed }, columns: ADD_EVENT_COLUMNS.filter((c) => Object.prototype.hasOwnProperty.call(typed, c)) };
}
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
  /** The route's next request is refused, 400, in these words — nothing applied. */
  readonly refuse: (route: RouteName, words: string) => void;
  /** The ledger's next read fails, 503, in these words. */
  readonly failRead: (words: string) => void;
  /** The ledger's next read comes back with headers that cannot be read — what the read does not expect, so it throws. */
  readonly breakRead: () => void;
  /** The ledger's next read leaves this plan out. */
  readonly leaveOut: (routineId: string) => void;
}
const BROKEN_WORDS = 'the stand-in answer holds no headers';
const refusalOf = (r: Refusal): Answer => ({ status: r.status, body: { error: r.error, message: r.message } });
const invalid = (field: string, message: string): Answer => ({ status: 400, body: { error: 'Validation', field, message } });
/** A request the stand-in was told nothing of — kept, and thrown by name. */
class Unheard extends Error {}

const ROUTINE_KEYS = ['name', 'start_date', 'end_date', 'start_time', 'end_time', 'role', 'location_class', 'place', 'entity_id', 'coa_code', 'cadence_mode', 'custom_rrule'];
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

/** PATCH /api/operations/routines/[id] — the fields a cell sends, in the route's order and by its rules; the rows at the old instants moved to the new (routineRekey.ts). */
function routinePatch(house: House, id: string, body: Body): Answer {
  keysHeld(body, ROUTINE_KEYS, `PATCH /api/operations/routines/${id}`);
  const r = house.routines.find((x) => x.id === id);
  if (r === undefined) return { status: 404, body: { error: 'Not found' } };
  if ('entity_id' in body) {
    const target = BOOKS.find((b) => b.id === body.entity_id);
    if (target === undefined) return { status: 404, body: { error: 'Not found' } };
    if (target.id !== r.entity_id) return bookMoved(house, r, target, body);
    if (Object.keys(body).length === 1) return { status: 200, body: { routine: { id: r.id }, rekeyed: null } };
    throw new Unheard(`the own book of ${r.id} sent with ${Object.keys(body).join(', ')}`);
  }
  if ('coa_code' in body) throw new Unheard(`a routine's own account on ${r.id}`);
  let name = r.name;
  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0 || body.name.trim().length > 200) return invalid('name', 'required, max 200 chars');
    const trimmed = body.name.trim();
    if (trimmed !== r.name && house.routines.some((x) => x.id !== r.id && x.name === trimmed)) return { status: 409, body: { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' } };
    name = trimmed;
  }
  let role = r.role;
  if (body.role !== undefined) { const read = roleInput(body.role); if (!read.ok) return invalid(read.field, read.message); role = read.role; }
  let start = r.start_date;
  let end = r.end_date;
  if ('start_date' in body) { const read = dayIn(body.start_date, 'start_date'); if (!read.ok) return read.answer; start = read.value; }
  if ('end_date' in body) { const read = dayIn(body.end_date, 'end_date'); if (!read.ok) return read.answer; end = read.value; }
  if (start !== null && end !== null && start > end) return invalid('end_date', 'end_date must be on or after start_date');
  const effectiveRole = roleInput(role);
  if (!effectiveRole.ok) throw new Error(`eventEdit01: ${r.id} holds role ${role}`);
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
  Object.assign(r, { name, role, start_date: start, end_date: end, start_time: startTime, end_time: endTime, schedule_rrule: rule, location_class: locationClass, place });
  return { status: 200, body: { routine: { id: r.id } } };
}

/** PATCH /api/operations/routines/steps/[stepId] — the line's own fields, by the route's rules (routineInput.ts, planVendor.ts, planMoney.ts). */
function linePatch(house: House, lineId: string, body: Body): Answer {
  keysHeld(body, LINE_KEYS, `PATCH /api/operations/routines/steps/${lineId}`);
  const at = lineAt(house, lineId);
  if (at === null) return { status: 404, body: { error: 'Not found' } };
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
  if (!BOOKS.some((b) => b.id === body.entityId)) return { status: 404, body: { error: 'Not found' } };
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
  if (v === undefined) return { status: 404, body: { error: 'Not found' } };
  if (v.instagram_tag === read.tag) return { status: 200, body: { ...v, changed: false } };
  v.instagram_tag = read.tag;
  return { status: 200, body: { ...v, changed: true } };
}
/** POST /api/operations/plan-vendors — the vendor at a line's address, by the route's rules: its items, its book, the grain, the write it takes. */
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
/** DELETE /api/operations/plan-vendors — the vendor at exactly that address; none there is the route's 404. */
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
  const refusing = new Map<RouteName, string>();
  let failing: string | null = null;
  let breaking = false;
  let leftOut: string | null = null;
  const routes: Routes = { sent, refuse: (route, words) => { refusing.set(route, words); }, failRead: (words) => { failing = words; }, breakRead: () => { breaking = true; }, leaveOut: (id) => { leftOut = id; } };
  const refused = (route: RouteName): Answer | null => {
    const words = refusing.get(route);
    if (words === undefined) return null;
    refusing.delete(route);
    return invalid(route, words);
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
        if (breaking) { breaking = false; return { type: 'basic', status: 200, ok: true, headers: { get: () => { throw new Error(BROKEN_WORDS); } } } as unknown as Response; }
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
  if (unheard.length > 0) throw new Error(`eventEdit01: the stand-in routes were told nothing of ${unheard.join(' · ')}`);
  return sent;
}
/** The writes of a run — every request but the reads. */
const writesOf = (sent: readonly Sent[]): readonly Sent[] => sent.filter((s) => s.method !== 'GET');
const readOf = (on: string): Sent => ({ method: 'GET', url: `/api/operations/ledger?${new URLSearchParams({ from: on, to: on }).toString()}`, body: undefined });
const OPEN_READS: readonly Sent[] = [{ method: 'GET', url: '/api/entities', body: undefined }, { method: 'GET', url: '/api/operations/vendor-directory', body: undefined }];

// ── THE FORM, RUN (addEvent01.test.ts's own, copied as it is) ──────────────────────────────────────────────────────────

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
const only = (els: readonly El[], what: string): El => {
  assert.equal(els.length, 1, `one ${what}`);
  return els[0];
};
const marked = (tree: React.ReactNode, mark: string): El[] => elementsIn(tree).filter((el) => el.props[mark] !== undefined);
const boxIn = (tree: React.ReactNode, column: string): El => only(elementsIn(tree).filter((el) => el.props['data-time-form-box'] === column), `box ${column}`);
const coaIn = (tree: React.ReactNode): El => only(elementsIn(tree).filter((el) => el.type === CoaSelect), 'CoaSelect');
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
const textOf = (node: React.ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map((kid: React.ReactNode) => textOf(kid)).join('');
  if (!React.isValidElement(node)) return '';
  return textOf((node as El).props.children as React.ReactNode);
};
const submitIn = (tree: React.ReactNode): El => only(marked(tree, 'data-time-form-submit'), 'submit');
/** The form opened as the grid opens it — on a row, or on none: its first draw kept; its reads let land; drawn until the book is in its box. */
async function openedOn(edit: RowEditAt | undefined): Promise<{ readonly form: Form; readonly told: Told; readonly first: React.ReactNode }> {
  const told: Told = { added: [], part: 0, cancel: 0 };
  const form = mounted(TimeRowForm, { onCancel: () => { told.cancel += 1; }, onAdded: (on: string) => { told.added.push(on); }, onPartAdded: () => { told.part += 1; }, edit });
  const first = form.draw();
  await settled();
  form.draw();
  form.draw();
  return { form, told, first };
}
/** Save changes pressed, every answer let land until the button is no longer busy, the form drawn. */
async function savePressed(form: Form): Promise<React.ReactNode> {
  press(submitIn(form.draw()), 'onClick');
  let tree = form.draw();
  for (let i = 0; i < 40 && submitIn(tree).props['aria-busy'] === true; i += 1) {
    await settled();
    tree = form.draw();
  }
  assert.equal(submitIn(tree).props['aria-busy'], false, 'the run has ended');
  return form.draw();
}
/** A box's value as the form draws it — CATEGORY's through CoaSelect. */
const valueIn = (tree: React.ReactNode, column: AddEventColumn): unknown => (column === 'accountName' ? coaIn(tree).props.value : boxIn(tree, column).props.value);

// ── E1 · THE ROW IT OPENS ON, AND THE ROW AS THE FORM'S DRAFT ─────────────────────────────────────────────────────────

test('E1 the row it opens on: timeEditOf hands a found row of a plan with its two entries, the very objects — a one-time row, a charge on its date too, and a day of a repeating plan — and null for a tile of another layer and a gone row; editDraftOf holds the seventeen as boxTextOf says, VENDOR apart; editBoxesOf reads them back; editTouched; editRefilled', async () => {
  const house = houseOf(ALL);
  const answer = await answerOf(house, D);
  const rowOf = (p: Plan): LedgerSheetRow => {
    const rows = answer.sheet.filter((row) => { const e = answer.editing[row.key]; return e.plan && e.routineId === p.id; });
    assert.equal(rows.length, 1, `one row of ${p.id} on ${D}`);
    return rows[0];
  };
  for (const p of [TAGGED, CHARGE]) {
    const tile = timeTileRowOf(timeTileId(rowOf(p)), answer.sheet, answer);
    if (tile === undefined || !tile.found) return assert.fail(`${p.id}: its tile's row`);
    const at = timeEditOf(tile);
    if (at === null) return assert.fail(`${p.id}: Edit event opens on it`);
    assert.equal(at.row, tile.row, 'the very row');
    assert.equal(at.recording, tile.recording, 'the very recording entry');
    assert.equal(at.editing, tile.editing, 'the very editing entry');
  }
  assert.equal(timeEditOf(timeTileRowOf('cal:made-up-1', answer.sheet, answer)), null, 'a tile of another layer');
  assert.equal(timeEditOf(undefined), null);
  assert.deepEqual(timeTileRowOf('time:line:gone-line:2041-06-12T10:00:00.000Z', answer.sheet, answer), { found: false });
  assert.equal(timeEditOf(timeTileRowOf('time:line:gone-line:2041-06-12T10:00:00.000Z', answer.sheet, answer)), null, 'a gone row');
  const stretch = timeTileRowOf(timeTileId(rowOf(REPEATING)), answer.sheet, answer);
  if (stretch === undefined || !stretch.found || !stretch.editing.plan) return assert.fail('the stretch: a found row of a plan');
  assert.equal(stretch.editing.once, false, 'the stretch repeats');
  const onStretch = timeEditOf(stretch); assert.ok(onStretch !== null && onStretch.row === stretch.row && onStretch.recording === stretch.recording && onStretch.editing === stretch.editing, 'a day of a repeating plan: that very row, with its two entries'); // EVENTEDIT-02 (2026-12-24): null until then

  const at = await atOf(house, TAGGED.id);
  const held = editDraftOf(at);
  for (const column of ADD_EVENT_COLUMNS) {
    if (column === 'vendor') continue;
    assert.equal(held.draft[ADD_EVENT_FIELD[column]], boxTextOf(at.row, column, at.editing), `${column}: as boxTextOf says`);
  }
  assert.equal(held.vendor, 'Tern Kitchen', 'VENDOR apart — the vendor’s name');
  assert.equal(held.draft.vendorName, '', 'and not in the draft');
  const fields = new Set<string>(ADD_EVENT_COLUMNS.filter((c) => c !== 'vendor').map((c) => ADD_EVENT_FIELD[c]));
  for (const key of Object.keys(EMPTY_EXPENSE) as (keyof ExpenseDraft)[]) if (!fields.has(key)) assert.equal(held.draft[key], EMPTY_EXPENSE[key], `${key}: the empty draft's`);
  assert.equal(held.draft.time, '12:30');
  assert.equal(held.draft.end, '13:30');
  assert.equal(held.draft.tag, '@made.up_ternkitchen');
  assert.deepEqual(editBoxesOf(held), rowEditBoxesOf(at, ADD_EVENT_COLUMNS), 'read back, each box the row’s own');

  const typed = (draft: ExpenseDraft, vendor: string = held.vendor): EditDraft => ({ draft, vendor });
  const homebase = typed({ ...held.draft, location: 'homebase' });
  assert.deepEqual(editTouched([], held, homebase), ['location'], 'a box typed');
  assert.deepEqual(editTouched(['location'], homebase, held), ['location'], 'typed back — still typed in');
  assert.deepEqual(editTouched(['budget'], held, typed({ ...held.draft, city: 'Kelp Cove' })), ['city', 'budget'], 'in the form’s order');
  assert.deepEqual(editTouched([], held, typed(editTyped(held.draft, 'time', '13:00'))), ['start', 'end'], 'START TIME with the END TIME it carries');
  assert.deepEqual(editTouched([], held, typed(held.draft, 'Shell Bakery')), ['vendor'], 'VENDOR, typed apart');
  assert.deepEqual(editTouched([], held, held), [], 'nothing changed');

  const typedIn = typed({ ...held.draft, region: '', name: 'Kelp Brunch', amount: '20.00' });
  const touched = editTouched([], held, typedIn);
  assert.deepEqual(touched, ['region', 'subAccountName', 'budget']);
  const r = routineIn(house, TAGGED.id);
  r.place = 'Port Lark, Lowland';
  r.location_class = 'fixed';
  r.steps[0].activity = 'Kelp Supper';
  const now = await atOf(house, TAGGED.id);
  const refilled = editRefilled(typedIn, touched, now, ['region']);
  assert.deepEqual(refilled.touched, ['subAccountName', 'budget'], 'the boxes still typed in');
  assert.equal(refilled.held.draft.name, 'Kelp Brunch', 'still typed in, as typed — not the row’s Kelp Supper');
  assert.equal(refilled.held.draft.amount, '20.00');
  assert.equal(refilled.held.draft.region, boxTextOf(now.row, 'region', now.editing), 'saved — as the row holds it');
  assert.equal(refilled.held.draft.location, 'fixed', 'nobody typed it — as the row now holds it');
  assert.equal(refilled.held.vendor, 'Tern Kitchen');
  for (const column of ADD_EVENT_COLUMNS) if (!refilled.touched.includes(column)) assert.equal(editBoxesOf(refilled.held)[column], boxTextOf(now.row, column, now.editing), `${column}: the row's own`);
});

// ── E2 · THE ORDER ───────────────────────────────────────────────────────────────────────────────────────────────────

test('E2 the order: as handed; RECURRENCE never in it; FREQUENCY last where it or RECURRENCE was typed in, and not there otherwise; one of the END pair typed in, both read where it stood; END DATE first for a later day and for a day before the START DATE; END TIME first for the START DATE, for a blank END DATE (read trimmed) and for a blank END TIME', async () => {
  const house = houseOf([PLAIN]);
  const at = await atOf(house, PLAIN.id);
  const order = (typed: Readonly<Partial<Record<AddEventColumn, string>>>, columns: readonly TypedColumn[]): readonly TypedColumn[] => rowEditOrder(at, typedOver(at, typed).boxes, columns);
  assert.deepEqual(order({}, ['budget', 'city', 'location']), ['budget', 'city', 'location'], 'the order handed, not the form’s');
  assert.deepEqual(order({}, ['recurring']), ['frequency'], 'RECURRENCE never in it — FREQUENCY in its place');
  assert.deepEqual(order({}, ['location', 'recurring', 'budget']), ['location', 'budget', 'frequency'], 'FREQUENCY last where RECURRENCE was typed in');
  assert.deepEqual(order({}, ['frequency', 'budget']), ['budget', 'frequency'], 'FREQUENCY last where it was typed in');
  assert.deepEqual(order({}, ['budget', 'city']), ['budget', 'city'], 'and not there otherwise');
  assert.deepEqual(order({ end: '13:00' }, ['city', 'end', 'budget']), ['city', 'end', 'endDate', 'budget'], 'END TIME typed in: both read, where it stood');
  assert.deepEqual(order({ endDate: day(1) }, ['city', 'endDate', 'budget']), ['city', 'endDate', 'end', 'budget'], 'END DATE typed in: both read, where it stood');
  assert.deepEqual(order({ endDate: day(1), end: '09:00' }, ['endDate', 'end']), ['endDate', 'end'], 'END DATE first for a later day');
  assert.deepEqual(order({ endDate: day(-1), end: '09:00' }, ['end', 'endDate']), ['endDate', 'end'], 'END DATE first for a day before the START DATE');
  assert.deepEqual(order({ endDate: D, end: '09:00' }, ['endDate', 'end']), ['end', 'endDate'], 'END TIME first for the START DATE');
  assert.deepEqual(order({ endDate: ` ${D} `, end: '09:00' }, ['endDate', 'end']), ['end', 'endDate'], 'the START DATE, read trimmed');
  assert.deepEqual(order({ endDate: '  ', end: '09:00' }, ['endDate', 'end']), ['end', 'endDate'], 'END TIME first for a blank END DATE, read trimmed');
  assert.deepEqual(order({ endDate: day(1), end: '' }, ['endDate', 'end']), ['end', 'endDate'], 'END TIME first for a blank END TIME');
  assert.deepEqual(order({ endDate: day(1), end: ' ' }, ['endDate', 'end']), ['end', 'endDate'], 'a blank END TIME, read trimmed');
});

// ── E3 · THE NEXT STEP ───────────────────────────────────────────────────────────────────────────────────────────────

test('E3 the next step: nothing typed in — done; a box nobody typed in is never the step; a box typed in — its text, once; compared as typed; ENTITY with the CATEGORY the form holds; RECURRENCE handing FREQUENCY last; FREQUENCY waits while another box is left; the tag waits for VENDOR; COUNTRY cleared waits for REGION cleared; END TIME on its START TIME refused; a box the edit does not hold thrown by name', async () => {
  const house = houseOf([PLAIN]);
  const at = await atOf(house, PLAIN.id);
  const next = (typed: Readonly<Partial<Record<AddEventColumn, string>>>, columns: readonly TypedColumn[], saved: readonly TypedColumn[] = []) => nextRowEdit(at, typedOver(at, typed).boxes, columns, saved);
  assert.deepEqual(next({}, []), { kind: 'done' }, 'nothing typed in');
  assert.deepEqual(next({ budget: '99.00', city: 'Kelp Cove' }, []), { kind: 'done' }, 'two boxes differ, nobody typed in either');
  assert.deepEqual(next({ budget: '99.00', city: 'Port Lark' }, ['city']), { kind: 'done' }, 'CITY typed in as it stands; BUDGETED COST differs and is not the step');
  assert.deepEqual(next({ budget: '30.00' }, ['budget']), { kind: 'save', column: 'budget', text: '30.00' }, 'a box typed in — its text');
  assert.deepEqual(next({ budget: '30.00' }, ['budget'], ['budget']), { kind: 'done' }, 'once');
  const own = boxTextOf(at.row, 'budget', at.editing);
  assert.equal(own, '25.00');
  assert.deepEqual(next({ budget: own }, ['budget']), { kind: 'done' }, 'its own text — nothing to write');
  assert.deepEqual(next({ budget: `${own} ` }, ['budget']), { kind: 'save', column: 'budget', text: `${own} ` }, 'compared as typed — never trimmed');
  assert.deepEqual(next({ book: 'B', accountName: '9500' }, ['book']), { kind: 'save', column: 'book', text: entityPickValue('B', '9500') }, 'ENTITY with the CATEGORY the form holds, not typed in');
  assert.deepEqual(next({ book: 'B', accountName: '9500' }, ['book', 'accountName']), { kind: 'save', column: 'book', text: entityPickValue('B', '9500') }, 'and typed in');
  assert.deepEqual(next({ book: 'B', accountName: '' }, ['book']), { kind: 'save', column: 'book', text: entityPickValue('B', null) }, 'alone where the CATEGORY is blank');
  assert.equal(entityPickValue('B', null), 'B');
  assert.deepEqual(next({ recurring: RECURRING_WORDS, frequency: EVERY_OTHER_DAY }, ['recurring', 'frequency']), { kind: 'save', column: 'frequency', text: EVERY_OTHER_DAY }, 'RECURRENCE hands FREQUENCY');
  assert.deepEqual(next({ recurring: RECURRING_WORDS, frequency: EVERY_OTHER_DAY }, ['recurring']), { kind: 'save', column: 'frequency', text: EVERY_OTHER_DAY }, 'RECURRENCE alone typed in');
  assert.deepEqual(next({ recurring: RECURRING_WORDS, frequency: '' }, ['recurring']), { kind: 'refused', column: 'frequency', words: requiredWords('frequency') }, 'a blank one, in the sheet’s words');
  assert.deepEqual(next({ recurring: ONE_TIME_WORDS, frequency: EVERY_OTHER_DAY }, ['frequency']), { kind: 'done' }, 'one-time reads no FREQUENCY');
  assert.deepEqual(next({ recurring: RECURRING_WORDS, frequency: EVERY_OTHER_DAY, location: 'fixed' }, ['recurring', 'location']), { kind: 'save', column: 'location', text: 'fixed' }, 'FREQUENCY last, behind a box taken');
  assert.deepEqual(next({ recurring: RECURRING_WORDS, frequency: EVERY_OTHER_DAY, instagramTag: '@made.up_reefwalk' }, ['recurring', 'instagramTag']), { kind: 'refused', column: 'instagramTag', words: TAG_NEEDS_VENDOR_WORDS }, 'behind a box refused — the run stops there, FREQUENCY not sent');
  assert.deepEqual(next({ vendor: 'Shell Bakery', instagramTag: '@made.up_reefwalk' }, ['instagramTag', 'vendor']), { kind: 'save', column: 'vendor', text: 'Shell Bakery' }, 'the tag waits for VENDOR');
  assert.deepEqual(next({ instagramTag: '@made.up_reefwalk' }, ['instagramTag']), { kind: 'refused', column: 'instagramTag', words: TAG_NEEDS_VENDOR_WORDS }, 'and alone is refused in the sheet’s words');
  assert.deepEqual(next({ country: '', region: '' }, ['country', 'region']), { kind: 'save', column: 'region', text: '' }, 'COUNTRY cleared waits for REGION cleared');
  assert.deepEqual(next({ country: '' }, ['country']), { kind: 'refused', column: 'country', words: REGION_NEEDS_COUNTRY_WORDS }, 'and alone is refused in its rule’s words');
  assert.deepEqual(next({ end: '10:00' }, ['end']), { kind: 'refused', column: 'end', words: END_AT_START_WORDS }, 'END TIME on its START TIME');
  const { budget: _gone, ...noBudget } = typedOver(at, {}).boxes;
  assert.equal(_gone, '25.00');
  assert.throws(() => nextRowEdit(at, noBudget as RowEditBoxes, ['budget'], []), /^Error: editedRow: the edit holds no box for budget$/, 'a box the edit does not hold — thrown by name');
});

// ── THE LEAF'S RUNS ──────────────────────────────────────────────────────────────────────────────────────────────────

type Ran = Awaited<ReturnType<typeof editRow>>;
/** editRow run once over the stand-in routes: what it answered, and every request in order. */
async function edited(house: House, at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[], before: (routes: Routes) => void = () => {}): Promise<{ readonly ran: Ran; readonly sent: readonly Sent[] }> {
  const answered: Ran[] = [];
  const sent = await withRoutes(house, async (routes) => { before(routes); answered.push(await editRow(at, typed, columns, vendorsOf(house), NOW)); });
  assert.equal(answered.length, 1, 'one answer');
  return { ran: answered[0], sent };
}
const stoppedOf = (ran: Ran): Extract<Ran, { readonly kind: 'stopped' }> => (ran.kind === 'stopped' ? ran : assert.fail(`stopped, not ${JSON.stringify(ran)}`));
const endsOf = (at: RowEditAt): readonly [string, string] => [boxTextOf(at.row, 'endDate', at.editing), boxTextOf(at.row, 'end', at.editing)];

// ── E4 · THE END PAIR LANDS ──────────────────────────────────────────────────────────────────────────────────────────

test('E4 the END pair lands: a stop from 22:00 holding each of five lengths — on its day, the next day, a whole day and two beyond — typed to each of twelve ends: each lands on the day and clock typed; a length of nothing is refused in the sheet’s words; an END TIME before its START TIME on its own day ends the next day; END TIME cleared with a later END DATE leaves that day and no clock', async () => {
  const LENGTHS = [60, 600, 1440, 1740, 2940] as const;
  const OWN: Readonly<Record<(typeof LENGTHS)[number], readonly [string, string]>> = { 60: [D, '23:00'], 600: [day(1), '08:00'], 1440: [day(1), '22:00'], 1740: [day(2), '03:00'], 2940: [day(2), '23:00'] };
  let runs = 0;
  for (const minutes of LENGTHS) {
    for (const endDay of [D, day(1), day(2)]) {
      for (const clock of ['06:00', '21:00', '22:00', '23:30']) {
        const house = houseOf([{ ...NIGHT, minutes }]);
        const at = await atOf(house, NIGHT.id);
        assert.deepEqual(endsOf(at), OWN[minutes], `${minutes} min: its own end`);
        const label = `${minutes} min, typed to ${endDay} ${clock}`;
        const { ran } = await edited(house, at, typedOver(at, { endDate: endDay, end: clock }).boxes, ['endDate', 'end']);
        runs += 1;
        const after = await atOf(house, NIGHT.id);
        assert.deepEqual([after.row.day, boxTextOf(after.row, 'start', after.editing)], [D, '22:00'], `${label}: its start stands`);
        if (endDay === D && clock === '22:00') {
          const stop = stoppedOf(ran);
          assert.equal(stop.words, END_AT_START_WORDS, `${label}: a length of nothing, in the sheet’s words`);
          // Where it stops: END TIME first on its own day; on a row that ends on a later day END TIME is a length there (saved, unless the row's own), and END DATE then refused.
          const [ownDay, ownClock] = OWN[minutes];
          assert.deepEqual([stop.column, stop.saved], ownDay === D ? ['end', []] : ['endDate', ownClock === '22:00' ? [] : ['end']], `${label}: where it stops`);
          continue;
        }
        assert.equal(ran.kind, 'saved', label);
        assert.deepEqual(endsOf(after), [endDay === D && clock < '22:00' ? day(1) : endDay, clock], `${label}: lands on the day and clock typed — before 22:00 on its own day, the next day`);
      }
    }
  }
  assert.equal(runs, 60, 'five lengths, twelve ends');
  const house = houseOf([NIGHT]);
  const at = await atOf(house, NIGHT.id);
  const { ran } = await edited(house, at, typedOver(at, { endDate: day(2), end: '' }).boxes, ['endDate', 'end']);
  assert.deepEqual(ran, { kind: 'saved', saved: ['end', 'endDate'], day: D }, 'END TIME cleared first, then END DATE');
  assert.deepEqual(endsOf(await atOf(house, NIGHT.id)), [day(2), ''], 'that day, and no clock');
});

// ── E5 · THE END FOLLOWS ─────────────────────────────────────────────────────────────────────────────────────────────

test('E5 the end follows: rowEditEndFollows case by case; editTyped for its three fields and for the rest alone; and it is what the sheet does — START DATE, START TIME or END TIME typed alone on each kind of row, through editRow, leaves the row’s own four boxes the form’s; START DATE or START TIME, one write', async () => {
  const four = (date: string, start: string, endDate: string, end: string): RowEditClock => ({ date, start, endDate, end });
  const follows = rowEditEndFollows;
  const NIGHT4 = four(D, '22:00', day(1), '08:00');
  const WALK4 = four(D, '10:00', D, '12:00');
  assert.deepEqual(follows(NIGHT4, 'date', day(3)), four(day(3), '22:00', day(4), '08:00'), 'START DATE forward, END DATE with it');
  assert.deepEqual(follows(NIGHT4, 'date', day(-2)), four(day(-2), '22:00', day(-1), '08:00'), 'back');
  assert.deepEqual(follows(four('2041-06-29', '22:00', '2041-07-01', '08:00'), 'date', '2041-07-30'), four('2041-07-30', '22:00', '2041-08-01', '08:00'), 'across a month, with its span');
  assert.deepEqual(follows(four(D, '10:00', '', '12:00'), 'date', day(3)), four(day(3), '10:00', '', '12:00'), 'a blank END DATE stays blank');
  assert.deepEqual(follows(NIGHT4, 'date', ''), four('', '22:00', day(1), '08:00'), 'a day cleared — END DATE stands');
  assert.deepEqual(follows(WALK4, 'start', '13:30'), four(D, '13:30', D, '15:30'), 'START TIME with its length');
  assert.deepEqual(follows(WALK4, 'start', '23:00'), four(D, '23:00', day(1), '01:00'), 'past midnight');
  assert.deepEqual(follows(four(D, '10:00', '', '12:00'), 'start', '23:00'), four(D, '23:00', day(1), '01:00'), 'past midnight, from a blank END DATE');
  assert.deepEqual(follows(four(D, '23:00', day(1), '01:00'), 'start', '09:00'), four(D, '09:00', D, '11:00'), 'back onto its day');
  assert.deepEqual(follows(WALK4, 'start', ''), four(D, '', D, ''), 'cleared — END TIME with it, END DATE standing');
  assert.deepEqual(follows(WALK4, 'start', '9am'), four(D, '9am', D, '12:00'), 'no clock typed');
  assert.deepEqual(follows(four(D, '10:00', D, ''), 'start', '13:00'), four(D, '13:00', D, ''), 'no END TIME');
  assert.deepEqual(follows(four(D, '10:00', D, '10:00'), 'start', '13:00'), four(D, '13:00', D, '10:00'), 'a length of nothing');
  assert.deepEqual(follows(four(D, '10:00', day(-1), '12:00'), 'start', '13:00'), four(D, '13:00', day(-1), '12:00'), 'an END DATE before its START DATE');
  assert.deepEqual(follows(WALK4, 'end', '13:00'), four(D, '10:00', D, '13:00'), 'END TIME after');
  assert.deepEqual(follows(WALK4, 'end', '08:00'), four(D, '10:00', day(1), '08:00'), 'before — the next day');
  assert.deepEqual(follows(four(D, '10:00', '', '12:00'), 'end', '08:00'), four(D, '10:00', day(1), '08:00'), 'from a blank END DATE, the next day');
  assert.deepEqual(follows(four(D, '10:00', '', '12:00'), 'end', '13:00'), four(D, '10:00', '', '13:00'), 'from a blank END DATE, on its day — blank');
  assert.deepEqual(follows(four(D, '22:00', day(2), '03:00'), 'end', '06:00'), four(D, '22:00', day(2), '06:00'), 'on a later day');
  assert.deepEqual(follows(WALK4, 'end', '10:00'), four(D, '10:00', D, '10:00'), 'on its START TIME — END DATE stands');
  assert.deepEqual(follows(NIGHT4, 'end', ''), four(D, '22:00', day(1), ''), 'cleared — END DATE stands');

  const draft: ExpenseDraft = { ...EMPTY_EXPENSE, day: D, time: '10:00', endDate: D, end: '12:00', city: 'Port Lark' };
  assert.deepEqual(editTyped(draft, ADD_EVENT_FIELD.date, day(2)), { ...draft, day: day(2), endDate: day(2) }, 'START DATE');
  assert.deepEqual(editTyped(draft, ADD_EVENT_FIELD.start, '23:00'), { ...draft, time: '23:00', end: '01:00', endDate: day(1) }, 'START TIME');
  assert.deepEqual(editTyped(draft, ADD_EVENT_FIELD.end, '08:00'), { ...draft, end: '08:00', endDate: day(1) }, 'END TIME');
  assert.deepEqual(editTyped(draft, ADD_EVENT_FIELD.endDate, day(3)), { ...draft, endDate: day(3) }, 'END DATE carries nothing');
  assert.deepEqual(editTyped(draft, ADD_EVENT_FIELD.city, 'Kelp Cove'), { ...draft, city: 'Kelp Cove' }, 'the rest alone');
  assert.deepEqual(editTyped(draft, ADD_EVENT_FIELD.budget, '3'), { ...draft, amount: '3' });

  const CLOCK_BOXES = ['date', 'start', 'endDate', 'end'] as const;
  for (const p of [TAGGED, PLAIN, NIGHT, CHARGE]) {
    const cases: readonly (readonly [(typeof CLOCK_BOXES)[number], string])[] = [['date', day(3)], ['start', '13:00'], ...(p.start === null ? [] : [['end', p === NIGHT ? '09:00' : '15:00'] as const])];
    for (const [column, text] of cases) {
      const house = houseOf([p]);
      const at = await atOf(house, p.id);
      const before = editDraftOf(at);
      const after: EditDraft = { draft: editTyped(before.draft, ADD_EVENT_FIELD[column], text), vendor: before.vendor };
      const label = `${p.id}: ${column} typed ${text}`;
      const { ran, sent } = await edited(house, at, editBoxesOf(after), editTouched([], before, after));
      assert.equal(ran.kind, 'saved', label);
      const landed = await atOf(house, p.id, column === 'date' ? text : D);
      const form = editBoxesOf(after);
      assert.deepEqual(CLOCK_BOXES.map((c) => boxTextOf(landed.row, c, landed.editing)), CLOCK_BOXES.map((c) => form[c]), `${label}: the row’s own four boxes are the form’s`);
      if (column !== 'end') assert.equal(writesOf(sent).length, 1, `${label}: one write`);
    }
  }
});

// ── E6 · ONE BOX, THE SHEET'S OWN SAVE ───────────────────────────────────────────────────────────────────────────────

/** One box typed on a row, and the cell it is, with the text the sheet's box hands. */
interface OneBox { readonly name: string; readonly plan: Plan; readonly typed: Readonly<Partial<Record<AddEventColumn, string>>>; readonly column: TypedColumn; readonly writes: number }
const ONE_BOX: readonly OneBox[] = [
  { name: 'LOCATION CONTEXT', plan: PLAIN, typed: { location: 'homebase' }, column: 'location', writes: 1 },
  { name: 'CATEGORY', plan: PLAIN, typed: { accountName: '9500' }, column: 'accountName', writes: 1 },
  { name: 'SUBCATEGORY — two requests', plan: PLAIN, typed: { subAccountName: 'Reef Ramble' }, column: 'subAccountName', writes: 2 },
  { name: 'BUDGETED COST', plan: PLAIN, typed: { budget: '31.50' }, column: 'budget', writes: 1 },
  { name: 'END TIME', plan: PLAIN, typed: { end: '12:45' }, column: 'end', writes: 1 },
  { name: 'END DATE', plan: PLAIN, typed: { endDate: day(1) }, column: 'endDate', writes: 1 },
  { name: 'CITY', plan: PLAIN, typed: { city: 'Kelp Cove' }, column: 'city', writes: 1 },
  { name: 'a new VENDOR — added, then set', plan: PLAIN, typed: { vendor: 'Gannet Grill' }, column: 'vendor', writes: 2 },
  { name: 'one of the book’s, typed in another case and spacing — set', plan: PLAIN, typed: { vendor: '  kelp   CART ' }, column: 'vendor', writes: 1 },
  { name: 'VENDOR cleared', plan: TAGGED, typed: { vendor: '' }, column: 'vendor', writes: 1 },
  { name: 'the tag, on a row with a vendor', plan: TAGGED, typed: { instagramTag: '@made.up_ternkitchen2' }, column: 'instagramTag', writes: 1 },
  { name: 'ITEMS', plan: TAGGED, typed: { description: 'two bowls of kelp' }, column: 'description', writes: 1 },
  { name: 'START TIME on a charge', plan: CHARGE, typed: { start: '09:15' }, column: 'start', writes: 1 },
];
/** The requests the sheet's own saveCell sends for that cell on that row, over a twin of the house. */
async function sheetSends(plans: readonly Plan[], p: Plan, column: TypedColumn, text: string): Promise<readonly Sent[]> {
  const twin = houseOf(plans);
  const at = await atOf(twin, p.id);
  return withRoutes(twin, async () => { const saved = await saveCell(at.row, at.recording, at.editing, column, text, vendorsOf(twin), NOW); assert.equal(saved.ok, true, `the sheet saves ${column}`); });
}

test('E6 one box, the sheet’s own save: for each kind of write a cell makes, the run’s writes are, request for request, those saveCell sends for that cell on that row, then ONE read of the sheet for the row’s day, last; START DATE — the read is of the day typed; ENTITY with a CATEGORY — one write carrying both; a vendor picked that carries a tag — one write, its tag the row’s after; nothing typed — nothing sent, the row’s day told', async () => {
  for (const c of ONE_BOX) {
    const text = c.typed[c.column as AddEventColumn];
    if (text === undefined) return assert.fail(`${c.name}: its box typed`);
    const theSheet = await sheetSends(ALL, c.plan, c.column, text);
    const house = houseOf(ALL);
    const at = await atOf(house, c.plan.id);
    const { boxes, columns } = typedOver(at, c.typed);
    const { ran, sent } = await edited(house, at, boxes, columns);
    assert.deepEqual(ran, { kind: 'saved', saved: [c.column], day: D }, c.name);
    assert.deepEqual(sent, [...theSheet, readOf(D)], `${c.name}: the sheet’s own requests, then one read of the row’s day`);
    assert.equal(writesOf(sent).length, c.writes, `${c.name}: ${c.writes} write(s)`);
    const after = await atOf(house, c.plan.id);
    const own = boxTextOf(after.row, c.column, after.editing);
    if (c.name.startsWith('one of the book’s')) assert.equal(own, 'Kelp Cart', 'the book’s own name'); else assert.equal(own, text, `${c.name}: the row holds it`);
  }

  const moved = houseOf(ALL);
  const walk = await atOf(moved, PLAIN.id);
  const theSheet = await sheetSends(ALL, PLAIN, 'date', day(2));
  const dated = await edited(moved, walk, typedOver(walk, { date: day(2) }).boxes, ['date']);
  assert.deepEqual(dated.ran, { kind: 'saved', saved: ['date'], day: day(2) });
  assert.deepEqual(dated.sent, [...theSheet, readOf(day(2))], 'START DATE: the read is of the day typed');

  const booked = houseOf(ALL);
  const walk2 = await atOf(booked, PLAIN.id);
  const theSheet2 = await sheetSends(ALL, PLAIN, 'book', entityPickValue('B', '9500'));
  const book = await edited(booked, walk2, typedOver(walk2, { book: 'B', accountName: '9500' }).boxes, ['book', 'accountName']);
  assert.deepEqual(book.ran, { kind: 'saved', saved: ['book'], day: D }, 'ENTITY saved, and CATEGORY with it');
  assert.deepEqual(book.sent, [...theSheet2, readOf(D)]);
  assert.deepEqual(writesOf(book.sent).map((s) => s.body), [{ entity_id: 'B', coa_code: '9500' }], 'ONE write carrying both');
  const inB = await atOf(booked, PLAIN.id);
  assert.deepEqual([boxTextOf(inB.row, 'book', inB.editing), boxTextOf(inB.row, 'accountName', inB.editing)], ['B', '9500']);

  const picked = houseOf(ALL);
  const walk3 = await atOf(picked, PLAIN.id);
  assert.equal(boxTextOf(walk3.row, 'instagramTag', walk3.editing), '', 'no tag before');
  const bakery = await edited(picked, walk3, typedOver(walk3, { vendor: 'Shell Bakery' }).boxes, ['vendor']);
  assert.deepEqual(bakery.ran, { kind: 'saved', saved: ['vendor'], day: D });
  assert.equal(writesOf(bakery.sent).length, 1, 'a vendor picked that carries a tag: one write');
  const withTag = await atOf(picked, PLAIN.id);
  assert.equal(boxTextOf(withTag.row, 'instagramTag', withTag.editing), '@made.up_shellbakery', 'the tag the vendor’s own, after');

  const quiet = houseOf(ALL);
  const walk4 = await atOf(quiet, PLAIN.id);
  const nothing = await edited(quiet, walk4, typedOver(walk4, {}).boxes, []);
  assert.deepEqual(nothing, { ran: { kind: 'saved', saved: [], day: D }, sent: [] }, 'nothing typed: nothing sent, the row’s day told');
});

// ── E7 · SEVERAL BOXES, EACH ON THE ROW AS IT THEN STANDS ───────────────────────────────────────────────────────────

test('E7 several boxes, each on the row as it then stands: seven boxes typed — a read after every save, of the day typed; START TIME’s name carries the new day; END TIME is read from the new START TIME; CITY’s place carries the REGION just cleared; SUBCATEGORY’s name carries the new day and clock; the row then holds every box the form held, on the same routine and line', async () => {
  const house = houseOf([PLAIN]);
  const at = await atOf(house, PLAIN.id);
  let held = editDraftOf(at);
  let touched: readonly AddEventColumn[] = [];
  for (const [column, text] of [['date', day(5)], ['start', '15:00'], ['end', '17:30'], ['region', ''], ['city', 'Kelp Cove'], ['subAccountName', 'Reef Ramble'], ['budget', '27.00']] as const) {
    const after: EditDraft = { draft: editTyped(held.draft, ADD_EVENT_FIELD[column], text), vendor: held.vendor };
    touched = editTouched(touched, held, after);
    held = after;
  }
  assert.deepEqual(touched, ['date', 'start', 'endDate', 'end', 'region', 'city', 'subAccountName', 'budget'], 'seven typed, END DATE carried by START DATE');
  const { ran, sent } = await edited(house, at, editBoxesOf(held), touched);
  const DAY = day(5);
  assert.deepEqual(ran, { kind: 'saved', saved: ['date', 'start', 'end', 'region', 'city', 'subAccountName', 'budget'], day: DAY });
  const routine = `/api/operations/routines/${PLAIN.id}`;
  const line = `/api/operations/routines/steps/${lineOf(PLAIN)}`;
  assert.deepEqual(sent, [
    { method: 'PATCH', url: routine, body: { start_date: DAY, end_date: DAY, name: `Reef Walk · ${DAY} 10:00` } }, readOf(DAY),
    { method: 'PATCH', url: routine, body: { start_time: '15:00', name: `Reef Walk · ${DAY} 15:00` } }, readOf(DAY),
    { method: 'PATCH', url: line, body: { duration_minutes: 150 } }, readOf(DAY),
    { method: 'PATCH', url: routine, body: { place: 'Port Lark, Lowland' } }, readOf(DAY),
    { method: 'PATCH', url: routine, body: { place: 'Kelp Cove, Lowland' } }, readOf(DAY),
    { method: 'PATCH', url: routine, body: { name: `Reef Ramble · ${DAY} 15:00` } }, { method: 'PATCH', url: line, body: { activity: 'Reef Ramble' } }, readOf(DAY),
    { method: 'PATCH', url: line, body: { budget_amount: '27.00' } }, readOf(DAY),
  ], 'each on the row as the save before it left it');
  const after = await atOf(house, PLAIN.id, DAY);
  assert.deepEqual(rowEditBoxesOf(after, ADD_EVENT_COLUMNS), editBoxesOf(held), 'every box the form held');
  assert.deepEqual(rowEditIdsOf(after.editing), { routineId: PLAIN.id, lineId: lineOf(PLAIN) }, 'on the same routine and line');
});

// ── E8 · WAITING, AND STOPPING ───────────────────────────────────────────────────────────────────────────────────────

test('E8 waiting, and stopping: VENDOR saved before the ITEMS and the tag typed with it; a place cleared part by part; a tag with no vendor, and COUNTRY cleared alone — nothing sent, the very row handed back; START TIME cleared with an END TIME typed after; an END DATE before the START DATE typed; a route’s refusal mid-run; a read that fails; a row left out; rowEditFound; FREQUENCY last, nothing read after it; RECURRENCE with no FREQUENCY refused after the other boxes', async () => {
  const routine = `/api/operations/routines/${PLAIN.id}`;
  const line = `/api/operations/routines/steps/${lineOf(PLAIN)}`;
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const { boxes, columns } = typedOver(at, { description: 'a paper bag of kelp', vendor: 'Kelp Cart', instagramTag: '@made.up_kelpcart' });
    assert.deepEqual(columns, ['description', 'vendor', 'instagramTag']);
    const { ran, sent } = await edited(house, at, boxes, columns);
    assert.deepEqual(ran, { kind: 'saved', saved: ['vendor', 'description', 'instagramTag'], day: D }, 'VENDOR first — ITEMS and the tag wait for it');
    const address = { kind: 'routine_line', id: lineOf(PLAIN), instant: `${D}T10:00:00.000Z` };
    assert.deepEqual(writesOf(sent), [
      { method: 'POST', url: '/api/operations/plan-vendors', body: { ...address, vendorId: 'v-kelp-cart' } },
      { method: 'POST', url: '/api/operations/plan-vendors', body: { ...address, vendorId: 'v-kelp-cart', items: 'a paper bag of kelp' } },
      { method: 'PATCH', url: '/api/operations/vendor-directory', body: { id: 'v-kelp-cart', instagramTag: '@made.up_kelpcart' } },
    ]);
    const after = await atOf(house, PLAIN.id);
    assert.deepEqual(['vendor', 'description', 'instagramTag'].map((c) => boxTextOf(after.row, c as TypedColumn, after.editing)), ['Kelp Cart', 'a paper bag of kelp', '@made.up_kelpcart']);
  }
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const { ran, sent } = await edited(house, at, typedOver(at, { country: '', region: '', city: '' }).boxes, ['country', 'region', 'city']);
    assert.deepEqual(ran, { kind: 'saved', saved: ['region', 'country', 'city'], day: D }, 'cleared part by part');
    assert.deepEqual(writesOf(sent).map((s) => s.body), [{ place: 'Port Lark, Lowland' }, { place: 'Port Lark' }, { place: null }], 'each a place the rule reads');
  }
  for (const [typed, column, words] of [[{ instagramTag: '@made.up_reefwalk' }, 'instagramTag', TAG_NEEDS_VENDOR_WORDS], [{ country: '' }, 'country', REGION_NEEDS_COUNTRY_WORDS]] as const) {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const { ran, sent } = await edited(house, at, typedOver(at, typed).boxes, [column]);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], [column, words, []], `${column}: stopped`);
    assert.equal(stop.at, at, 'the very row handed back');
    assert.deepEqual(sent, [], 'nothing sent');
  }
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const before = editDraftOf(at);
    const cleared = editTyped(before.draft, ADD_EVENT_FIELD.start, '');
    const after: EditDraft = { draft: editTyped(cleared, ADD_EVENT_FIELD.end, '13:00'), vendor: before.vendor };
    const touched = editTouched([], before, after);
    assert.deepEqual(touched, ['start', 'end']);
    const { ran, sent } = await edited(house, at, editBoxesOf(after), touched);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['end', END_NEEDS_START_WORDS, ['start']], 'END TIME refused in the sheet’s words, START TIME saved');
    assert.deepEqual(writesOf(sent), [{ method: 'PATCH', url: routine, body: { role: 'all_day', name: `Reef Walk · ${D}` } }]);
    if (stop.at === null) return assert.fail('the row as it stands');
    assert.deepEqual(stop.at, await atOf(house, PLAIN.id), 'the row as it stands — a charge now');
  }
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const { ran } = await edited(house, at, typedOver(at, { date: day(3), endDate: day(1) }).boxes, ['date', 'endDate']);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['endDate', endDateBeforeWords(day(3), day(1)), ['date']], 'an END DATE before the START DATE typed');
  }
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const WORDS = 'the line is held for a made-up reason';
    const { boxes, columns } = typedOver(at, { city: 'Kelp Cove', location: 'fixed', accountName: '9500', budget: '33.00' });
    const { ran, sent } = await edited(house, at, boxes, columns, (routes) => routes.refuse('line', WORDS));
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['accountName', WORDS, ['city', 'location']], 'a route’s refusal mid-run — the boxes saved before it, the route’s words');
    if (stop.at === null) return assert.fail('the row as it stands');
    assert.deepEqual(stop.at, await atOf(house, PLAIN.id), 'the row as it stands');
    assert.deepEqual([boxTextOf(stop.at.row, 'city', stop.at.editing), boxTextOf(stop.at.row, 'location', stop.at.editing), boxTextOf(stop.at.row, 'accountName', stop.at.editing)], ['Kelp Cove', 'fixed', '9960']);
    assert.deepEqual(sent.slice(-1), [{ method: 'PATCH', url: line, body: { coa_code: '9500' } }], 'nothing after it');
    assert.equal(sent.length, 5);
  }
  for (const how of ['fails', 'leaves it out'] as const) {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const WORDS = 'the sheet is resting for a made-up reason';
    const { ran, sent } = await edited(house, at, typedOver(at, { city: 'Kelp Cove', budget: '33.00' }).boxes, ['city', 'budget'], (routes) => (how === 'fails' ? routes.failRead(WORDS) : routes.leaveOut(PLAIN.id)));
    assert.deepEqual(ran, { kind: 'stopped', saved: ['city'], column: null, words: how === 'fails' ? ledgerFailedWords(WORDS) : rowEditLostWords(D), at: null }, `a read that ${how}`);
    assert.deepEqual(sent, [{ method: 'PATCH', url: routine, body: { place: 'Kelp Cove, Gull Coast, Lowland' } }, readOf(D)], 'nothing after it');
  }
  {
    const house = houseOf(ALL);
    const answer = await answerOf(house, D);
    const at = await atOf(house, PLAIN.id);
    const found = rowEditFound(answer.sheet, answer.editing, rowEditIdsOf(at.editing));
    if (found === null) return assert.fail('found by its routine and line');
    assert.equal(found.row, answer.sheet.find((row) => row.key === at.row.key), 'the very row of the answer');
    assert.equal(found.editing, answer.editing[at.row.key], 'with its entry');
    assert.equal(rowEditFound(answer.sheet, answer.editing, { routineId: PLAIN.id, lineId: 'another-line' }), null, 'none for another line');
    const three = await answerOf(house, day(-1), day(1));
    assert.equal(three.sheet.filter((row) => { const e = three.editing[row.key]; return e.plan && e.routineId === REPEATING.id; }).length, 3, 'three days of the stretch');
    assert.equal(rowEditFound(three.sheet, three.editing, { routineId: REPEATING.id, lineId: lineOf(REPEATING) }), null, 'none for three days of a plan — never the first');
  }
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const { boxes, columns } = typedOver(at, { recurring: RECURRING_WORDS, frequency: EVERY_OTHER_DAY, location: 'fixed' });
    const { ran, sent } = await edited(house, at, boxes, columns);
    assert.deepEqual(ran, { kind: 'saved', saved: ['location', 'frequency'], day: D }, 'FREQUENCY last');
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), [`PATCH ${routine}`, `GET ${readOf(D).url}`, `PATCH ${routine}`], 'nothing read after it');
    const plan = sent[2].body as Body;
    assert.equal(plan.cadence_mode, 'custom');
    assert.equal(routineIn(house, PLAIN.id).schedule_rrule.startsWith(EVERY_OTHER_DAY), true, 'the plan repeats, by its rule');
  }
  {
    const house = houseOf([PLAIN]);
    const at = await atOf(house, PLAIN.id);
    const { boxes, columns } = typedOver(at, { recurring: RECURRING_WORDS, frequency: '', location: 'fixed' });
    const { ran, sent } = await edited(house, at, boxes, columns);
    const stop = stoppedOf(ran);
    assert.deepEqual([stop.column, stop.words, stop.saved], ['frequency', requiredWords('frequency'), ['location']], 'RECURRENCE with no FREQUENCY — refused after the other boxes');
    assert.equal(sent.length, 2);
  }
});

// ── E9 · THE FORM OPENED ON A ROW (RUN) ──────────────────────────────────────────────────────────────────────────────

test('E9 the form opened on a row (RUN): open from its FIRST draw, with the row’s zone; the edit’s title and button; every box the row’s own; its two reads, as a new row’s; START DATE typed carries END DATE, START TIME carries END TIME and END DATE, END TIME typed moves nothing else; opened with no row — the add’s title and button, shut on its first draw until the zone is read, an END DATE that does not follow', async () => {
  const house = houseOf(ALL);
  const at = await atOf(house, TAGGED.id);
  const sent = await withRoutes(house, async () => {
    const { form, first } = await openedOn(at);
    assert.equal(submitIn(first).props.disabled, false, 'open from its first draw — no browser zone waited on');
    assert.equal(textOf(only(marked(first, 'data-time-form-zone'), 'zone line')), editZoneWords('UTC'), 'the row’s own zone, from the first draw');
    assert.equal(textOf(submitIn(first)), EDIT_EVENT_SAVE_WORDS, 'the edit’s button');
    assert.equal(only(marked(first, 'data-time-form-layer'), 'layer').props['aria-label'], EDIT_EVENT_TITLE);
    assert.equal(elementsIn(first).filter((el) => el.type === 'span' && textOf(el) === EDIT_EVENT_TITLE).length, 1, 'the edit’s title');
    let tree = form.draw();
    for (const column of ADD_EVENT_COLUMNS) assert.equal(valueIn(tree, column), boxTextOf(at.row, column, at.editing), `${column}: the row’s own`);
    assert.equal(valueIn(tree, 'vendor'), 'Tern Kitchen');
    tree = typeBoxes(form, { date: day(2) });
    assert.deepEqual([valueIn(tree, 'date'), valueIn(tree, 'endDate')], [day(2), day(2)], 'START DATE carries END DATE');
    tree = typeBoxes(form, { start: '23:30' });
    assert.deepEqual((['start', 'end', 'endDate'] as const).map((c) => valueIn(tree, c)), ['23:30', '00:30', day(3)], 'START TIME carries END TIME and END DATE');
    tree = typeBoxes(form, { end: '01:15' });
    assert.deepEqual((['date', 'start', 'endDate', 'end'] as const).map((c) => valueIn(tree, c)), [day(2), '23:30', day(3), '01:15'], 'END TIME typed moves nothing else');
  });
  assert.deepEqual(sent, OPEN_READS, 'its two reads, as a new row’s — and nothing more');

  const fresh = houseOf(ALL);
  const opened = await withRoutes(fresh, async () => {
    const { form, first } = await openedOn(undefined);
    assert.equal(submitIn(first).props.disabled, true, 'shut on its first draw — the zone not yet read');
    assert.equal(marked(first, 'data-time-form-zone').length, 0);
    const tree = form.draw();
    assert.equal(submitIn(tree).props.disabled, false, 'open once the zone is read');
    assert.equal(textOf(submitIn(tree)), ADD_EVENT_SAVE_WORDS, 'the add’s button');
    assert.equal(only(marked(tree, 'data-time-form-layer'), 'layer').props['aria-label'], ADD_EVENT_TITLE, 'the add’s title');
    const typed = typeBoxes(form, { date: day(2) });
    assert.deepEqual([valueIn(typed, 'date'), valueIn(typed, 'endDate')], [day(2), ''], 'an END DATE that does not follow');
    typeBoxes(form, { endDate: day(3) });
    const moved = typeBoxes(form, { date: day(4) });
    assert.deepEqual([valueIn(moved, 'date'), valueIn(moved, 'endDate')], [day(4), day(3)], 'nor once it holds a day');
  });
  assert.deepEqual(opened, OPEN_READS);
});

// ── E10 · SAVE CHANGES (RUN) ─────────────────────────────────────────────────────────────────────────────────────────

/** The form opened on the walk over a fresh house, typed and run inside the stand-in: what the caller was told, and every request after the two reads of opening. */
async function walkRun(steps: (form: Form, routes: Routes, told: Told) => Promise<void>): Promise<{ readonly told: Told; readonly sent: readonly Sent[]; readonly house: House }> {
  const house = houseOf(ALL);
  const at = await atOf(house, PLAIN.id);
  const told: Told[] = [];
  const sent = await withRoutes(house, async (routes) => {
    const opened = await openedOn(at);
    told.push(opened.told);
    await steps(opened.form, routes, opened.told);
  });
  assert.deepEqual(sent.slice(0, 2), OPEN_READS, 'the two reads of opening first');
  return { told: told[0], sent: sent.slice(2), house };
}
const ROUTINE_URL = `/api/operations/routines/${PLAIN.id}`;
const LINE_URL = `/api/operations/routines/steps/${lineOf(PLAIN)}`;
const VENDORS_READ: Sent = { method: 'GET', url: '/api/operations/vendor-directory', body: undefined };

test('E10 Save changes (RUN): saved whole; nothing typed; a vendor that carries a tag; a box saved and then a stop; a run that stops at a route, and another press — on the row the run handed back; a stop with nothing saved; no row to stand on; what a run throws', async () => {
  {
    const { told, sent } = await walkRun(async (form) => { typeBoxes(form, { city: 'Kelp Cove', budget: '29.00' }); await savePressed(form); });
    assert.deepEqual(sent, [{ method: 'PATCH', url: ROUTINE_URL, body: { place: 'Kelp Cove, Gull Coast, Lowland' } }, readOf(D), { method: 'PATCH', url: LINE_URL, body: { budget_amount: '29.00' } }, readOf(D)], 'saved whole — the requests in order');
    assert.deepEqual(told, { added: [D], part: 0, cancel: 0 }, 'the caller told the day, once');
  }
  {
    const { told, sent } = await walkRun(async (form) => { await savePressed(form); });
    assert.deepEqual(sent, [], 'nothing typed — nothing sent');
    assert.deepEqual(told.added, [D], 'the day told');
  }
  {
    const { told, sent } = await walkRun(async (form) => { typeBoxes(form, { vendor: 'Shell Bakery' }); await savePressed(form); });
    assert.deepEqual(writesOf(sent).length, 1, 'a vendor that carries a tag — one write');
    assert.deepEqual(told.added, [D]);
  }
  {
    let after: React.ReactNode = null;
    let again: readonly Sent[] = [];
    const { told, sent } = await walkRun(async (form, routes) => {
      typeBoxes(form, { budget: '29', instagramTag: '@made.up_reefwalk' });
      after = await savePressed(form);
      const before = routes.sent.length;
      await savePressed(form);
      again = routes.sent.slice(before);
    });
    assert.deepEqual(sent.slice(0, 3), [{ method: 'PATCH', url: LINE_URL, body: { budget_amount: '29' } }, readOf(D), VENDORS_READ], 'BUDGETED COST saved, the vendors read again');
    assert.equal(only(marked(after, 'data-time-form-stopped'), 'stop').props['data-time-form-stopped'], 'instagramTag');
    assert.equal(valueIn(after, 'budget'), '29.00', 'the saved box filled again as the sheet prints it');
    assert.equal(valueIn(after, 'instagramTag'), '@made.up_reefwalk', 'the box still typed in, as typed');
    assert.deepEqual(again, [], 'and sent no more');
    assert.equal(told.part, 1);
  }
  {
    const WORDS = 'the line is held for a made-up reason';
    let stoppedTree: React.ReactNode = null;
    let pressedAgain: readonly Sent[] = [];
    const { told, sent } = await walkRun(async (form, routes, toldNow) => {
      typeBoxes(form, { city: 'Kelp Cove' });
      pickAccount(form, '9500');
      typeBoxes(form, { budget: '29.00' });
      routes.refuse('line', WORDS);
      stoppedTree = await savePressed(form);
      assert.deepEqual(toldNow, { added: [], part: 1, cancel: 0 }, 'the caller told a part, once');
      const before = routes.sent.length;
      await savePressed(form);
      pressedAgain = routes.sent.slice(before);
    });
    const stop = only(marked(stoppedTree, 'data-time-form-stopped'), 'stop');
    assert.equal(stop.props['data-time-form-stopped'], 'accountName');
    assert.equal(textOf(stop), `${editStoppedWords('accountName', WORDS)}${editSavedWords(['city'])}`, 'the box by its head word and the route’s words; the saved line');
    assert.equal(editStoppedWords('accountName', WORDS), `${headWordOf('accountName')}: ${WORDS}`);
    assert.equal(textOf(only(marked(stoppedTree, 'data-time-form-saved'), 'saved line')), 'Saved before it stopped: City.');
    assert.ok(String(coaIn(stoppedTree).props.className).includes('border-status-danger'), 'the box red');
    assert.equal(valueIn(stoppedTree, 'city'), 'Kelp Cove', 'the saved box as the row holds it');
    assert.equal(submitIn(stoppedTree).props.disabled, false, 'the button open');
    assert.equal(textOf(only(marked(stoppedTree, 'data-time-form-cancel'), 'cancel')), ADD_EVENT_CANCEL_WORDS, 'the other button Cancel');
    assert.deepEqual(sent.slice(0, 4), [{ method: 'PATCH', url: ROUTINE_URL, body: { place: 'Kelp Cove, Gull Coast, Lowland' } }, readOf(D), { method: 'PATCH', url: LINE_URL, body: { coa_code: '9500' } }, VENDORS_READ], 'refused at the line — the vendors read again');
    assert.deepEqual(pressedAgain, [{ method: 'PATCH', url: LINE_URL, body: { coa_code: '9500' } }, readOf(D), { method: 'PATCH', url: LINE_URL, body: { budget_amount: '29.00' } }, readOf(D)], 'another press sends only what is left');
    assert.deepEqual(told, { added: [D], part: 1, cancel: 0 });
  }
  {
    const WORDS = 'the line is held for a made-up reason';
    let pressedAgain: readonly Sent[] = [];
    const { told, sent } = await walkRun(async (form, routes) => {
      typeBoxes(form, { start: '15:00' });
      typeBoxes(form, { end: '18:00' });
      routes.refuse('line', WORDS);
      const stoppedTree = await savePressed(form);
      assert.equal(only(marked(stoppedTree, 'data-time-form-stopped'), 'stop').props['data-time-form-stopped'], 'end', 'stopped at END TIME, START TIME saved');
      const before = routes.sent.length;
      await savePressed(form);
      pressedAgain = routes.sent.slice(before);
    });
    assert.deepEqual(sent.slice(0, 4), [{ method: 'PATCH', url: ROUTINE_URL, body: { start_time: '15:00', name: `Reef Walk · ${D} 15:00` } }, readOf(D), { method: 'PATCH', url: LINE_URL, body: { duration_minutes: 180 } }, VENDORS_READ]);
    assert.deepEqual(pressedAgain, [{ method: 'PATCH', url: LINE_URL, body: { duration_minutes: 180 } }, readOf(D)], 'another press stands on the row the run handed back — END TIME read from the START TIME it saved');
    assert.deepEqual(told, { added: [D], part: 1, cancel: 0 });
  }
  {
    let stoppedTree: React.ReactNode = null;
    let typedTree: React.ReactNode = null;
    const { told, sent } = await walkRun(async (form) => {
      typeBoxes(form, { instagramTag: '@made.up_reefwalk' });
      stoppedTree = await savePressed(form);
      typedTree = typeBoxes(form, { location: 'fixed' });
    });
    assert.equal(only(marked(stoppedTree, 'data-time-form-stopped'), 'stop').props['data-time-form-stopped'], 'instagramTag');
    assert.equal(textOf(only(marked(stoppedTree, 'data-time-form-stopped'), 'stop')), editStoppedWords('instagramTag', TAG_NEEDS_VENDOR_WORDS));
    assert.equal(marked(stoppedTree, 'data-time-form-saved').length, 0, 'no saved line');
    assert.deepEqual([told.part, told.added, sent], [0, [], []], 'the caller told nothing, nothing sent');
    assert.equal(marked(typedTree, 'data-time-form-stopped').length, 0, 'a typing clears it');
  }
  {
    const WORDS = 'the sheet is resting for a made-up reason';
    let stoppedTree: React.ReactNode = null;
    let pressedAgain: readonly Sent[] = [];
    const { told } = await walkRun(async (form, routes) => {
      typeBoxes(form, { city: 'Kelp Cove', budget: '29.00' });
      routes.failRead(WORDS);
      stoppedTree = await savePressed(form);
      const before = routes.sent.length;
      press(submitIn(form.draw()), 'onClick');
      await settled();
      pressedAgain = routes.sent.slice(before);
    });
    const stop = only(marked(stoppedTree, 'data-time-form-stopped'), 'stop');
    assert.equal(stop.props['data-time-form-stopped'], 'row', 'no box — "row"');
    assert.ok(textOf(stop).startsWith(ledgerFailedWords(WORDS)), 'the read’s words');
    assert.equal(boxIn(stoppedTree, 'city').props.disabled, true, 'the form shut');
    assert.equal(submitIn(stoppedTree).props.disabled, true);
    assert.equal(textOf(only(marked(stoppedTree, 'data-time-form-cancel'), 'cancel')), ADD_EVENT_CLOSE_WORDS, 'the other button Close');
    assert.deepEqual(pressedAgain, [], 'a press sends nothing');
    assert.equal(told.part, 1);
  }
  {
    let thrownTree: React.ReactNode = null;
    await walkRun(async (form, routes) => {
      typeBoxes(form, { city: 'Kelp Cove' });
      routes.breakRead();
      thrownTree = await savePressed(form);
    });
    assert.equal(textOf(only(marked(thrownTree, 'data-time-form-thrown'), 'thrown line')), editEventThrownWords(BROKEN_WORDS), 'what a run throws, said where the form is');
  }
});

// ── E11 · THE WORDS, AND WHAT THE THREE NEW FILES MAY NOT DO ───────────────────────────────────────────────────────

const importsOf = (file: string): readonly string[] => [...code(file).matchAll(/^import\s[^;]*?from\s+'([^']+)';/gm)].map((m) => m[1]);

test('E11 the words, and what the three new files may not do: the words as ruled, each once in the edit’s rules and typed in neither the form nor the grid; rowEditLostWords word for word; each new file’s imports; none sends a request, names a route, stores anything or reads a clock; the leaf — one saveCell, one readLedger, no try and no catch, the day typed once START DATE is saved, FREQUENCY ending the run; the form — one editRow, one addRow, the clock read at each, its two hooks, the call’s line', () => {
  assert.deepEqual([EDIT_EVENT_OPEN_WORDS, EDIT_EVENT_TITLE, EDIT_EVENT_SAVE_WORDS], ['Edit event', 'Edit event', 'Save changes']);
  assert.equal(editZoneWords('UTC'), 'times in UTC — the row’s own zone'.replace('’', "'"));
  assert.equal(editEventThrownWords('a made-up slip'), 'Edit event stopped: a made-up slip');
  assert.equal(editStoppedWords(null, 'a made-up stop'), 'a made-up stop');
  assert.equal(editStoppedWords('city', 'a made-up stop'), 'City: a made-up stop');
  assert.equal(editSavedWords(['city', 'budget']), `Saved before it stopped: City, ${headWordOf('budget')}.`);
  assert.equal(editStoppedColumnOf('budget'), 'budget');
  assert.equal(editStoppedColumnOf(null), null);
  const rules = code(RULES);
  for (const line of ["export const EDIT_EVENT_OPEN_WORDS = 'Edit event';", "export const EDIT_EVENT_TITLE = 'Edit event';", "export const EDIT_EVENT_SAVE_WORDS = 'Save changes';"]) assert.equal(count(rules, line), 1, line);
  for (const [words, times] of [["'Edit event'", 2], ["'Save changes'", 1], ['`times in ${zone}', 1], ['`Edit event stopped: ${words}`', 1], ['`Saved before it stopped: ', 1]] as const) assert.equal(count(rules, words), times, `${words} in the rules`);
  for (const file of [FORM, HUB]) for (const words of ['Edit event', 'Save changes', 'times in ', 'Saved before it stopped']) assert.equal(code(file).includes(words), false, `${file}: "${words}" is not typed`);
  assert.equal(rowEditLostWords(D), `the row was saved, but it is not in the time sheet's answer for ${D} — close this and open it from the calendar`);

  assert.deepEqual(importsOf(RULE), ['@/lib/budget/days', '@/lib/budget/reportView', './ledger', './splitDays'], 'the rule’s imports'); // EVENTEDIT-02 (2026-12-24): the first three alone until then — ./splitDays names the routine a split makes
  assert.deepEqual(importsOf(LEAF), ['./cellSaves', './ledgerReads', '@/lib/operations/editedRow', '@/lib/operations/ledger'], 'the leaf’s imports');
  assert.deepEqual(importsOf(RULES), ['./addEvent', './mapTimeRows', '@/lib/operations/ledger', '@/lib/operations/editedRow'], 'the rules’ imports');
  for (const file of [RULE, LEAF, RULES]) {
    const body = code(file);
    assert.doesNotMatch(body, /\bfetch\s*\(|\/api\//, `${file}: no request, no route`);
    assert.doesNotMatch(body, /localStorage|sessionStorage|document\.cookie|indexedDB/, `${file}: nothing stored`);
    assert.doesNotMatch(body, /\bnew Date\b|\bDate\.now\b/, `${file}: no clock`);
  }
  const leaf = code(LEAF);
  const leafLines = leaf.split('\n').map((l) => l.trim());
  assert.deepEqual([count(leaf, 'saveCell('), count(leaf, 'readLedger(')], [1, 1], 'one saveCell, one readLedger');
  assert.doesNotMatch(leaf, /\btry\b|\bcatch\b/, 'no try and no catch');
  const pushed = leafLines.indexOf('saved.push(step.column);');
  const ends = leafLines.indexOf("if (step.column === 'frequency') return { kind: 'saved', saved, day: at.row.day };");
  const typedDay = leafLines.indexOf("const day = step.kind === 'save' && step.column === 'date' ? step.text.trim() : at.row.day;"); // EVENTEDIT-02 (2026-12-24): step.column === 'date' alone until then — a cell's own save alone reads the day typed
  const read = leafLines.indexOf('const read = await readLedger(day, day);');
  assert.ok(pushed > 0 && ends === pushed + 1 && typedDay === ends + 1 && read === typedDay + 1, 'saved, FREQUENCY ending the run, the day typed once START DATE is saved, then the read');

  const form = whole(FORM).split('\n');
  const formCode = code(FORM);
  assert.deepEqual([count(formCode, 'editRow('), count(formCode, 'addRow(')], [1, 1], 'one editRow, one addRow');
  assert.equal(count(formCode, 'new Date()'), 2, 'the clock read twice');
  const editLine = form.findIndex((l) => l.includes('await editRow(')) + 1;
  const addLine = form.findIndex((l) => l.includes('await addRow(')) + 1;
  assert.deepEqual([addLine, editLine], [125, 150]); // EVENTEDIT-02 (2026-12-24): :118 and :142 until then
  assert.equal(form[editLine - 1], '      const edited = await editRow(at, editBoxesOf({ draft, vendor: vendorTyped }), touched, vendors, new Date(), reach);', 'the call’s line as ruled — the clock read at it, the reach handed last'); // EVENTEDIT-02 (2026-12-24): no reach until then
  assert.ok(form[addLine - 1].endsWith(', vendors, zone, new Date());'), 'and at the add');
  assert.equal(form[27], "import { useEffect, useState, type ReactNode } from 'react';", 'its two hooks'); // EVENTEDIT-02 (2026-12-24): :25 until then
  assert.doesNotMatch(formCode, /\buse(?!Effect\b|State\b)[A-Z]\w*\(/, 'no other hook');
});

// ── E12 · THE GRID, THE LAW AND THE REGISTRY ─────────────────────────────────────────────────────────────────────────

/** The registry's dated sentence in the note above Calendar's row (:172; EVENTEDIT-02 (2026-12-24): at its end until then) — THE CHANGE's own words; the line editRow is called on, read from the form. */
const editSentenceOf = (line: number): string => `EVENTEDIT-01 (Alex, 2026-12-24): EDIT EVENT OPENS THE SAME FORM ON A ROW — a Time tile's panel offers Edit event on a one-time row (the panel's mount in src/components/hub/HubCalendar.tsx), which opens the calendar's form (src/components/hub/TimeRowForm.tsx:${line}) filled with the row; Save changes writes that row of the time sheet box by box through the sheet's own leaf (ledger/rowEdit.ts editRow — the sheet's rule for each cell, then its own save, the sheet read again between); no route is new; the row is still Time's object — still the two beats, still PARTIAL.`;
/** The pieces of the law's clause this step wrote, each once: every run of its statements as this step wrote it, whole. */
const LAW_PIECES: readonly string[] = [
  "const EDIT_LEAF = 'src/components/workbench/operations/ledger/rowEdit.ts'; const EDIT_RULE = 'src/lib/operations/editedRow.ts'; const EDIT_RULES = 'src/lib/hub/eventEdit.ts'; const editFail = (m: string): void => { oneoffViolations += 1; violations.push(`one-off law: ${m} (EVENTEDIT-01)`); }",
  "const absent = [ADD_FORM, ADD_RULES, ADD_LEAF, ADD_RULE, ADD_GRID, EDIT_LEAF, EDIT_RULE, EDIT_RULES].filter((f) => !existsSync(resolve(ROOT, f)))",
  "} for (const f of [EDIT_LEAF, EDIT_RULE, EDIT_RULES]) { const body = codeOf(f); if (/\\bfetch\\s*\\(/.test(body)) editFail(`${f} sends a request of its own — an edit of a Time row writes through the saves of the sheet alone`); if (body.includes('/api/')) editFail(`${f} names a route — an edit of a Time row writes through the saves of the sheet alone`)",
  "const EDIT_TAKE = 'editRow from @/components/workbench/operations/ledger/rowEdit'; if (JSON.stringify(taken.filter((t) => t !== EDIT_TAKE)) !== JSON.stringify(TAKES)) addFail(`${ADD_FORM} takes ${taken.length === 0 ? 'nothing' : taken.join(' · ')} from the workbench — CoaSelect, FrequencyBox and ledger/rowAdd.ts addRow, readRowBooks and readRowVendors alone, beside ledger/rowEdit.ts editRow`); const editTakes = taken.filter((t) => t === EDIT_TAKE).length; if (editTakes !== 1) editFail(`${ADD_FORM} takes editRow from ledger/rowEdit.ts ${editTakes} times — once, on a line of its own`)",
  "const edits = [...form.matchAll(/\\beditRow\\(/g)].length; if (edits !== 1) editFail(`${ADD_FORM} calls editRow ${edits} times — once, from Save changes`)",
  "for (const f of [EDIT_RULE, EDIT_RULES]) { const takes = [...codeOf(f).matchAll(/(?:^|\\n)\\s*(?:import|export)\\s[^;]*?from\\s+\\x27([^\\x27]+)\\x27/g)].map((m) => m[1]).filter((s) => s === 'react' || s.startsWith('react/') || s.startsWith('react-dom') || /(?:^|\\/)components\\//.test(s)); if (takes.length > 0) editFail(`${f} imports ${takes.join(' · ')} — the rules of an edit import no component and no React`); } const editLeaf = codeOf(EDIT_LEAF); const LEAF_TAKES = ['./cellSaves', './ledgerReads', '@/lib/operations/editedRow', '@/lib/operations/ledger']; const leafTakes = [...editLeaf.matchAll(/\\bimport\\s[^;]*?from\\s+\\x27([^\\x27]+)\\x27/g)].map((m) => m[1]); const leafLines = [...editLeaf.matchAll(/(?:^|\\n)import\\s[^;]*?from\\s+\\x27([^\\x27]+)\\x27/g)].map((m) => m[1]); if (JSON.stringify(leafTakes) !== JSON.stringify(LEAF_TAKES) || JSON.stringify(leafLines) !== JSON.stringify(LEAF_TAKES)) editFail(`${EDIT_LEAF} imports ${leafTakes.join(' · ')} — ./cellSaves, ./ledgerReads, the rule and the types of the sheet, each starting a line, in that order, alone`); const saves = [...editLeaf.matchAll(/\\bsaveCell\\(/g)].length; const answerSaves = [...editLeaf.matchAll(/\\bsaveDayCell\\(/g)].length; const reads = [...editLeaf.matchAll(/\\breadLedger\\(/g)].length; if (saves !== 1 || answerSaves !== 1 || reads !== 1) editFail(`${EDIT_LEAF} calls saveCell ${saves} times, saveDayCell ${answerSaves} times and readLedger ${reads} times — each once`)", // EVENTEDIT-02 (2026-12-24): saveCell and readLedger alone were counted until then
  "const onRow = [...grid.matchAll(/<TimeRowForm\\b(?:(?!\\/>)[^\\n])*\\/>/g)].filter((m) => m[0].includes('edit={editAt}')).length; const mounts = [...grid.matchAll(/<TimeRowForm\\b/g)].length - onRow; const handedRow = [...grid.matchAll(/\\bedit=\\{editAt\\} \\/>/g)].length; if (handedRow !== 1 || onRow !== 1 || !/\\{!isDemo && editAt !== null && <TimeRowForm\\b(?:(?!\\/>)[^\\n])*\\bedit=\\{editAt\\} \\/>\\}/.test(grid)) editFail(`${ADD_GRID} mounts the form on a row ${handedRow} times — once, behind !isDemo && editAt !== null, handed editAt`); const doors = [...grid.matchAll(/\\bdata-time-edit-open\\b/g)].length; if (doors !== 1 || !/\\{timeEditOf\\(openTime\\) !== null && <div\\b[^\\n]*?<button\\b[^\\n]*?\\bdata-time-edit-open\\b[^\\n]*?<\\/button><\\/div>\\}/.test(grid)) editFail(`${ADD_GRID} draws ${doors} data-time-edit-open — one, behind timeEditOf(openTime) !== null, above the box of the panel`)",
  "} for (const f of shellFiles.filter((s) => s !== ADD_GRID)) { if (/\\bdata-time-edit-open\\b/.test(codeOf(f))) editFail(`${f} draws the door to an edit of a Time row — the panel of the calendar grid alone holds it`)",
];
const LAW_PASSAGE = 'EVENTEDIT-01 (2026-12-24): THE SAME FORM, OPENED ON A ROW, EDITS THAT ROW THROUGH THE SAVES OF THE SHEET ALONE.';

test('E12 the grid, the law and the registry: the four lines as ruled, the counts, no open row when isDemo, 428 lines; each piece of the law’s clause this step wrote, its quotes in pairs, its dated passage before the close with no apostrophe, the pass line’s end, 11,254 lines; Calendar PARTIAL with its two beats; :172’s dated sentence in it, naming the line editRow is called on; :175 citing both writes at the lines that make them, :97 cited no more; 761 lines', () => {
  const hub = whole(HUB).split('\n');
  const hubCode = code(HUB);
  const codeAt = (n: number): string => hubCode.split('\n')[n - 1].trimEnd();
  assert.equal(codeAt(46), "import CorrectEventForm, { type EditableEvent } from '@/components/hub/CorrectEventForm'; import TimeRowForm from '@/components/hub/TimeRowForm'; import { ADD_EVENT_OPEN_WORDS } from '@/lib/hub/addEvent'; import { EDIT_EVENT_OPEN_WORDS, timeEditOf } from '@/lib/hub/eventEdit';", ':46 — the edit’s import after addEvent’s');
  assert.ok(hub[45].includes(' EVENTEDIT-01 (2026-12-24): and a one-time row is edited from its panel'), ':46 — its note, dated');
  assert.equal(codeAt(181), '  const [editEvent, setEditEvent] = useState<EditableEvent | null>(null); const [adding, setAdding] = useState(false); const [editAt, setEditAt] = useState<ReturnType<typeof timeEditOf>>(null);', ':181 — editAt after adding');
  assert.ok(hub[180].includes(' · EVENTEDIT-01 (2026-12-24): editAt, the one-time row that form is opened on to edit, or null'), ':181 — its note, dated');
  assert.equal(codeAt(358), '          box={openTime === undefined ? undefined : <>{timeEditOf(openTime) !== null && <div className="mt-3 flex justify-end"><button type="button" onClick={() => setEditAt(timeEditOf(openTime))} className="rounded border border-border px-3 py-1.5 text-xs text-text-muted hover:bg-bg-row" data-time-edit-open>{EDIT_EVENT_OPEN_WORDS}</button></div>}<TimeRowBox key={detailEvent.id} time={openTime} onSaved={timeSaved} /></>} linkAt={timeLinkAtOf(openTime)}', ':358 — the door above the box');
  assert.equal(codeAt(376), '      )}{!isDemo && adding && <TimeRowForm onCancel={() => setAdding(false)} onAdded={() => { setAdding(false); timeSaved(); }} onPartAdded={timeSaved} />}{!isDemo && editAt !== null && <TimeRowForm onCancel={() => setEditAt(null)} onAdded={() => { setEditAt(null); setDetailEvent(null); timeSaved(); }} onPartAdded={() => { setDetailEvent(null); timeSaved(); }} edit={editAt} />}', ':376 — the form on a row, after the form of a new one');
  assert.deepEqual([count(hubCode, 'data-time-edit-open'), count(hubCode, '<TimeRowForm'), count(hubCode, 'timeEditOf('), count(hubCode, 'setEditAt('), count(hubCode, 'EDIT_EVENT_OPEN_WORDS'), count(hubCode, 'edit={editAt}')], [1, 2, 2, 3, 2, 1], 'the counts');
  assert.equal(codeAt(304), '  const openTime = detailEvent === null || isDemo ? undefined : timeTileRowOf(detailEvent.id, timeRows, timeEntries);', 'no open row when isDemo — and so no door');
  assert.equal(lineCount(HUB), 428, '428 lines');

  const lawCode = code(LAW);
  for (const piece of LAW_PIECES) assert.equal(count(lawCode, piece), 1, `the law holds, once: ${piece.slice(0, 90)}`);
  const clause = lawCode.split('\n')[3750];
  const mine = clause.slice(clause.indexOf('const EDIT_LEAF'));
  assert.ok(mine.length > 0 && count(mine, "'") % 2 === 0 && count(mine, '`') % 2 === 0, 'its quotes in pairs');
  const note = comments(LAW).split('\n')[3750];
  const passage = note.slice(note.indexOf(LAW_PASSAGE), note.indexOf('On this line, so the file keeps its 11,254 lines.'));
  assert.ok(note.indexOf(LAW_PASSAGE) > 0 && passage.length > LAW_PASSAGE.length, 'its dated passage, before the close');
  assert.equal(passage.includes("'"), false, 'with no apostrophe');
  assert.ok(whole(LAW).split('\n')[3825].endsWith('and the same form, opened on a row, edits that row through the saves of the sheet alone (EVENTEDIT-01).`);'), 'the pass line’s end');
  assert.equal(lineCount(LAW), 11254, '11,254 lines');

  const cal = TOOL_REGISTRY.find((t) => t.name === 'Calendar');
  if (cal === undefined) return assert.fail('the Calendar row');
  assert.equal(cal.status, 'PARTIAL');
  assert.deepEqual(cal.beats, { discover: true, decide: false, commit: false, record: true }, 'its two beats');
  const form = whole(FORM).split('\n');
  const editLine = form.findIndex((l) => l.includes('await editRow(')) + 1;
  const addLine = form.findIndex((l) => l.includes('await addRow(')) + 1;
  const notes = comments(REGISTRY).split('\n');
  assert.ok(notes[171].includes(` ${editSentenceOf(editLine)} `), ':172 — the dated sentence in it, naming the line editRow is called on'); // EVENTEDIT-02 (2026-12-24): at its end until then — a sentence of that step follows it
  assert.equal(count(whole(REGISTRY), editSentenceOf(editLine)), 1);
  assert.ok(notes[174].includes(`src/components/hub/TimeRowForm.tsx:${addLine} (ADDEVENT-01, 2026-12-23: a NEW row of the time sheet`), ':175 — the add’s write at its line');
  assert.ok(notes[174].includes(`TimeRowForm.tsx:${editLine} (EVENTEDIT-01 (2026-12-24) — the line before it was :97 until then: a ONE-TIME row of the time sheet, edited box by box`), ':175 — the edit’s write at its line');
  assert.equal(count(whole(REGISTRY), 'TimeRowForm.tsx:97'), 0, ':97 cited no more');
  assert.equal(lineCount(REGISTRY), 761, '761 lines');
});
