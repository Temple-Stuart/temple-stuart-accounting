/**
 * splitDays — A DAY OF A REPEATING PLAN: THIS DAY ONLY, OR THIS DAY AND EVERY DAY AFTER (ROW-02, Alex, 2026-11-29 — "there should also be the
 * ability to delete all recurring moving forward, like how apple calendars has for recurring events").
 *
 * A cell of the sheet on a day of a repeating plan takes a new value, and asks, as Apple Calendar does: this day only, or this day and every day
 * after. This file is the pure plan of that split, as removeDays.ts is the remove's; the routines PATCH (routines/[id]/route.ts, a body
 * { split: { day, reach, change } } and nothing else) applies it in ONE transaction with the plan held:
 *   · THIS DAY ONLY ('day') — the day leaves the plan (it joins its removed_days, as ROW-01's remove writes it) and stands as a one-off of its own,
 *     the change on it: the plan's columns, its rule the one-off's at the day's clock (compiled as the routines POST compiles a one-off), its
 *     start and end the day, no covers, no removed day; its lines the plan's active lines, copied.
 *   · THIS DAY AND EVERY DAY AFTER ('after') — the plan ends the day before, and a copy carries on from that day, the change on it: its rule the
 *     plan's (the change's clock when START is the change, the change's rule when FREQUENCY is), its start the day, its end the plan's, its removed
 *     days those of the plan on or after the day. On the plan's FIRST day (the first day its rule falls on from its start — ledger.ts firstRuleDay)
 *     every day after is the whole plan: refused here by name — the sheet writes the plan itself then, as on a one-off (Alex, 2026-11-30: one way to
 *     write the whole plan, not two).
 * What the moved days hold goes with them — their records, their own-day vendor rows, their completions — each to the new routine's occurrence on
 * the same local day: the rekey's own rule (routineRekey.ts rekeyPlan, day by day), never a second; a day the new rule has no occurrence on, where
 * rows sit, is refused in the rekey's words. A posting in Books linked to a moved occurrence refuses the split (the route's 409, DAY_LINKED_WORDS);
 * nothing is deleted. Refused here, by name, before any write: a one-off (it changes itself); a day the plan does not happen on; a plan that
 * happens more than once on the day (a day of it cannot become one row); every day after on the plan's first day; a rule that does not fall on the
 * day. The change itself — START, END, LOCATION, CATEGORY, TYPE, BUDGET, FREQUENCY, ITEMS (ITEMS-01, 2026-12-01: a line's own), or none (RECURRING's this day only) — is read field by field by
 * the routines PATCH's own rules and the line PATCH's (splitColumns: roleInput, allDayTimeInput, the window, readLocationClass, the money rule,
 * the compile; routineInput.ts lineActivityInput and lineMinutesInput; planVendor.ts readPlannedItems), never a second one; a name in it is not taken — the split names the new
 * routine itself. Pure: no Prisma, no request, no clock.
 */
import { isIsoDay } from '@/lib/budget/days';
import { shiftDay } from '@/lib/budget/reportView';
import { instantToZoned } from '@/lib/time';
import type { RoutineForm } from '@/components/workbench/operations/routines/types';
import { FREQUENCY_SKIPS_DAY_WORDS, firstRuleDay } from './ledger';
import { carriesPlanMoney, editedPlanMoney, planMoney, type PlanBook, type PlanMoney } from './planMoney';
import { isPlanFirstDay, notPlannedDayWords } from './removeDays';
import { lineActivityInput, lineMinutesInput } from './routineInput';
import { routineDay, routineOccurrencesOn, type RoutineDayInput } from './routineDay';
import { rekeyPlan, type RekeySchedule } from './routineRekey';
import { EMPTY_WINDOW_WORDS, END_TIME_REQUIRED_WORDS, START_TIME_REQUIRED_WORDS, allDayTimeInput, clockOfRule, clockOfTime, compileFormToRRule, frequencyWords, isOnceRRule, removedDayOf, sameClock, withClock } from './rruleHelpers';
import { isStop, roleInput, type StopRole } from './stopRole';
import { readLocationClass } from './locationClass';
import { readPlace } from './stay'; // ROWPLACE-01 (2026-11-30): the one place rule — a change's CITY · REGION · COUNTRY
import { readPlannedItems } from './planVendor'; // ITEMS-01 (2026-12-01): the planned-items rule — a change's ITEMS on a line

/** A routine's own fields a split's change may carry — the routines PATCH's keys the sheet's cells send (ledger.ts PlanRoutineBody). A name is read and not taken. */
export const ROUTINE_CHANGE_KEYS = ['name', 'role', 'start_time', 'end_time', 'location_class', 'place', 'coa_code', 'budget_amount', 'cadence_mode', 'custom_rrule'] as const;
/** A line's fields a split's change may carry — the line PATCH's keys the sheet's cells send (ledger.ts PlanLineBody). ITEMS-01 (2026-12-01): and its own ITEMS. */
export const LINE_CHANGE_KEYS = ['activity', 'duration_minutes', 'coa_code', 'budget_amount', 'items'] as const;

export type SplitRoutineBody = { readonly [K in (typeof ROUTINE_CHANGE_KEYS)[number]]?: unknown };
export type SplitLineBody = { readonly [K in (typeof LINE_CHANGE_KEYS)[number]]?: unknown };

/** The cell's own write, as the sheet reads it on a one-off (ledger.ts planCellWrite): the routine's fields, a line's by the plan's line id, or a line's minutes. */
export type SplitChange =
  | { readonly to: 'routine'; readonly body: SplitRoutineBody }
  | { readonly to: 'line'; readonly lineId: string; readonly body: SplitLineBody }
  | { readonly to: 'minutes'; readonly lineId: string; readonly minutes: unknown };

/** What the cell asked: the row's day, this day only or every day after it too, and the change — none on RECURRING's this day only. */
export interface SplitAsk {
  readonly day: string;
  readonly reach: 'day' | 'after';
  readonly change: SplitChange | null;
}

export const SPLIT_ALONE_WORDS = 'a day of a plan is changed alone — save the other change first';
export const SPLIT_BODY_WORDS = "split names its day (YYYY-MM-DD), its reach — 'day' or 'after' — and its change (a routine's fields, a line's, or a line's minutes; every day after takes one, and its rule only there), and nothing else";
export const ONE_OFF_SPLIT_WORDS = 'a one-off changes itself — this row is not a day of a plan';
export const SPLIT_FIRST_DAY_WORDS = (name: string): string => `"${name}" starts on this day — this day and every day after is the whole plan: change the plan itself, not a day of it`;
export const splitTwiceWords = (name: string, day: string, n: number): string => `the plan "${name}" happens ${n} times on ${day} — a day of it cannot become one row; change it on Expenses`;

/** A split the route refuses — its status, the field it names, and its words; Duplicate for a name another routine holds (the routines POST's own 409). */
export class SplitRefused extends Error {
  constructor(readonly status: 400 | 404 | 409, readonly field: string, readonly words: string, readonly label: 'Validation' | 'Not found' | 'Conflict' | 'Duplicate' = status === 409 ? 'Conflict' : status === 404 ? 'Not found' : 'Validation') {
    super(words);
    this.name = 'SplitRefused';
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const onlyKeys = (r: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(r).every((k) => keys.includes(k));

/** The body's split, read: its day, its reach and its change, exactly — anything else refused by name. The change's values are its rules' (splitColumns). */
export function readSplit(raw: unknown): { readonly ok: true; readonly ask: SplitAsk } | { readonly ok: false; readonly words: string } {
  const bad = { ok: false, words: SPLIT_BODY_WORDS } as const;
  if (!isRecord(raw) || !onlyKeys(raw, ['day', 'reach', 'change'])) return bad;
  if (typeof raw.day !== 'string' || !isIsoDay(raw.day) || (raw.reach !== 'day' && raw.reach !== 'after')) return bad;
  const c = raw.change;
  if (c === undefined || c === null) return raw.reach === 'day' ? { ok: true, ask: { day: raw.day, reach: 'day', change: null } } : bad;
  if (!isRecord(c)) return bad;
  if (c.to === 'routine') {
    if (!onlyKeys(c, ['to', 'body']) || !isRecord(c.body) || !onlyKeys(c.body, ROUTINE_CHANGE_KEYS)) return bad;
    // A name is not taken — the split names the new routine itself; a change of nothing else is no change.
    const body: SplitRoutineBody = Object.fromEntries(Object.entries(c.body).filter(([key]) => key !== 'name'));
    if (Object.keys(body).length === 0) return bad;
    // FREQUENCY's rule: every day after alone, its custom rule a string — the routines PATCH's own compile reads it.
    if ('cadence_mode' in body || 'custom_rrule' in body) {
      if (raw.reach !== 'after' || body.cadence_mode !== 'custom' || typeof body.custom_rrule !== 'string') return bad;
    }
    return { ok: true, ask: { day: raw.day, reach: raw.reach, change: { to: 'routine', body } } };
  }
  if (c.to === 'line') {
    if (!onlyKeys(c, ['to', 'lineId', 'body']) || typeof c.lineId !== 'string' || !isRecord(c.body) || !onlyKeys(c.body, LINE_CHANGE_KEYS) || Object.keys(c.body).length === 0) return bad;
    return { ok: true, ask: { day: raw.day, reach: raw.reach, change: { to: 'line', lineId: c.lineId, body: c.body } } };
  }
  if (c.to === 'minutes') {
    if (!onlyKeys(c, ['to', 'lineId', 'minutes']) || typeof c.lineId !== 'string' || !('minutes' in c)) return bad;
    return { ok: true, ask: { day: raw.day, reach: raw.reach, change: { to: 'minutes', lineId: c.lineId, minutes: c.minutes } } };
  }
  return bad;
}

/** The new routine's name: the plan's, and the day it takes — or the day it carries on from. */
export const splitRoutineName = (name: string, ask: Pick<SplitAsk, 'day' | 'reach'>): string => (ask.reach === 'day' ? `${name} · ${ask.day}` : `${name} · from ${ask.day}`);

/** What the split reads of the plan's schedule — the day card's input and its name. */
export interface SplitSchedule extends RoutineDayInput {
  readonly name: string;
}

export type Split =
  | {
      readonly ok: true;
      /** Every occurrence the split moves off the plan — the day's, or every one from it through the plan's end: what a linked posting refuses. */
      readonly instants: readonly Date[];
      /** Each row's instant the split carries → its instant on the new routine (the same, when the clock stays): the rekey's rule, day by day. */
      readonly carry: ReadonlyMap<number, Date>;
      /** The new routine's occurrence on the day — where the day's rows land, and where an every-day vendor is given its own row on 'day'. */
      readonly dayAt: Date;
      /** The plan's change: the day among its removed days, or its end the day before ('YYYY-MM-DD'). */
      readonly plan: { readonly removedDays: readonly string[] } | { readonly endDate: string };
      /** The new routine's schedule — its rule, start, end and removed days ('YYYY-MM-DD'). */
      readonly target: { readonly rule: string; readonly startDate: string; readonly endDate: string | null; readonly removedDays: readonly string[] };
    }
  | { readonly ok: false; readonly words: string };

const dayOf = (instant: Date, zone: string): string => instantToZoned(instant, zone).date;
const utcDay = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/**
 * The split: the instants it moves, where each held row goes, the plan's change and the new routine's schedule — or the refusal's words. `rule` is
 * the new routine's rule (splitColumns compiles it); `held` every instant a row of the plan sits at (its records, its own-day vendor rows, its
 * completions, its links): on a plan with no end, every day after reaches the last of them.
 */
export function splitDays(plan: SplitSchedule, ask: Pick<SplitAsk, 'day' | 'reach'>, rule: string, held: readonly Date[]): Split {
  if (isOnceRRule(plan.schedule_rrule)) return { ok: false, words: ONE_OFF_SPLIT_WORDS };
  const onDay = routineOccurrencesOn(plan, ask.day, ask.day);
  if (onDay.length === 0) return { ok: false, words: notPlannedDayWords(plan.name, ask.day) };
  if (onDay.length > 1) return { ok: false, words: splitTwiceWords(plan.name, ask.day, onDay.length) };
  if (ask.reach === 'after') {
    // Its first day — the first day it still has from its start, its removed days skipped (TIDY-01, 2026-11-29: removeDays.ts isPlanFirstDay, the
    // one reading the whole-plan refusal and the sheet read too; "the first its rule falls on", firstRuleDay, until then): every day after is the
    // whole plan. With no start, a day the sheet shows is never its first.
    if (isPlanFirstDay(plan, ask.day)) return { ok: false, words: SPLIT_FIRST_DAY_WORDS(plan.name) };
    // The copy's rule falls on the day — its rows sit there (FREQUENCY's words; a clock moved alone keeps the plan's days).
    if (firstRuleDay(rule, ask.day, plan.timezone) !== ask.day) return { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS(frequencyWords(rule, ask.day), ask.day) };
  }
  const end = plan.end_date === null ? null : plan.end_date.toISOString().slice(0, 10);
  const through = ask.reach === 'day' ? ask.day : end ?? held.reduce((last, d) => { const day = dayOf(d, plan.timezone); return day > last ? day : last; }, ask.day);
  const instants = ask.reach === 'day' ? onDay : routineOccurrencesOn(plan, ask.day, through);
  const target = ask.reach === 'day'
    ? { rule, startDate: ask.day, endDate: ask.day, removedDays: [] as string[] }
    : { rule, startDate: ask.day, endDate: end, removedDays: [...new Set(plan.removed_days.map(removedDayOf))].filter((d) => d >= ask.day).sort() };
  const schedule: RekeySchedule = { timezone: plan.timezone, schedule_rrule: target.rule, start_date: utcDay(target.startDate), end_date: target.endDate === null ? null : utcDay(target.endDate), removed_days: target.removedDays };
  const first = routineDay(schedule, ask.day, utcDay(ask.day));
  if (first.kind !== 'occurrence') throw new Error(`splitDays: the new routine of "${plan.name}" has no occurrence on ${ask.day} — its rule was compiled for that day`);
  // The rows on the moved days, day by day, onto the new routine's occurrence that day — routineRekey.ts rekeyPlan, the rekey's own rule. A row
  // not at the plan's occurrence of its day stays where it is (the rekey's not-on-the-old-clock); one at it moves, or keeps its instant.
  const onMovedDays = held.filter((d) => { const day = dayOf(d, plan.timezone); return day >= ask.day && day <= through; });
  const rekey = rekeyPlan(plan, schedule, onMovedDays, utcDay(ask.day));
  if (!rekey.ok) return { ok: false, words: rekey.message };
  const off = new Set(rekey.notOnOldClock.map((d) => d.getTime()));
  const moved = new Map(rekey.moves.map((m): [number, Date] => [m.from.getTime(), m.to]));
  const carry = new Map<number, Date>();
  for (const d of onMovedDays) if (!off.has(d.getTime())) carry.set(d.getTime(), moved.get(d.getTime()) ?? d);
  const change = ask.reach === 'day' ? { removedDays: [...new Set([...plan.removed_days.map(removedDayOf), ask.day])].sort() } : { endDate: shiftDay(ask.day, -1) };
  return { ok: true, instants, carry, dayAt: first.expectedAt, plan: change, target };
}

/** The plan's own columns the change reads — its row, as the route holds it. */
export interface SplitPlanRow {
  readonly id: string;
  readonly schedule_rrule: string;
  readonly role: string;
  readonly start_time: Date | null;
  readonly end_time: Date | null;
  readonly location_class: string | null;
  /** ROWPLACE-01 (2026-11-30): the plan's own CITY · REGION · COUNTRY — the new routine carries it, or the change's. */
  readonly place: string | null;
  readonly budget_amount: { toString(): string } | null;
  readonly coa_code: string | null;
}

/** A line of the plan the split copies — the six columns copied, and its id. ITEMS-01 (2026-12-01): and its own ITEMS — seven. */
export interface SplitPlanLine {
  readonly id: string;
  readonly step_order: number;
  readonly activity: string;
  readonly budget_amount: { toString(): string } | null;
  readonly coa_code: string | null;
  readonly duration_minutes: number | null;
  readonly time_of_day: Date | null;
  /** ITEMS-01 (Alex, 2026-12-01): the line's own planned items — the copy carries them, or the change's. */
  readonly items: string | null;
}

/** The change's times, read by the routines PATCH's own rule (parseTime.ts parseTimeOrNull) before the transaction — absent when not sent. */
export interface SplitTimes {
  readonly start?: Date | null;
  readonly end?: Date | null;
}

/** The new routine's own columns the change decides, and its lines — each the copy of a plan's line (`from`), the change on the edited one. */
export type SplitColumns =
  | {
      readonly ok: true;
      /** Its money: the plan's as it stands, or the money rule's answer for the change (planMoney.ts PlanMoney). */
      readonly routine: { readonly role: StopRole; readonly start_time: Date | null; readonly end_time: Date | null; readonly location_class: string | null; readonly place: string | null; readonly money: PlanMoney; readonly schedule_rrule: string };
      readonly lines: readonly { readonly from: string; readonly step_order: number; readonly activity: string; readonly money: PlanMoney; readonly duration_minutes: number | null; readonly time_of_day: Date | null; readonly items: string | null }[]; // ITEMS-01 (2026-12-01): and each copy's own ITEMS
    }
  | { readonly ok: false; readonly status: 400 | 404; readonly field: string; readonly words: string };

/** Does the change carry an amount or an account — the book the money rule reads it against is needed. */
export const changeCarriesMoney = (change: SplitChange | null): boolean => change !== null && change.to !== 'minutes' && ('coa_code' in change.body || 'budget_amount' in change.body);

const amountOf = (stored: { toString(): string } | null): string | null => (stored === null ? null : stored.toString());

/**
 * The change, applied to the new routine's columns and its copy of the edited line — each field by the routines PATCH's own rule (its order: the
 * role, the money, the time — all day or the window — the rule, the end time with a repeating start, the Location) or the line PATCH's (the
 * activity, the minutes, the money), never a second one. `book` is the plan's book, read when the change carries money. A line not among the
 * plan's active lines is the defensive 404.
 */
export function splitColumns(plan: SplitPlanRow, lines: readonly SplitPlanLine[], ask: SplitAsk, times: SplitTimes, book: PlanBook | null): SplitColumns {
  const refuse = (field: string, words: string, status: 400 | 404 = 400): SplitColumns => ({ ok: false, status, field, words });
  const body: SplitRoutineBody = ask.change !== null && ask.change.to === 'routine' ? ask.change.body : {};
  const moneyOf = (sent: ReturnType<typeof editedPlanMoney>, column: 'routine' | 'line') => {
    if (sent === null) return null;
    if (carriesPlanMoney(sent) && book === null) throw new Error(`splitDays: the change on routine ${plan.id} carries money and no book was read for it`);
    return planMoney(sent, carriesPlanMoney(sent) ? book : null, column, { amount: 'budget_amount', account: 'coa_code' });
  };

  // ROLE-01: the role, by name — the change's, else the plan's. A stored role outside the six is the database's error (the column is CHECKed).
  let role: unknown = plan.role;
  if (body.role !== undefined) {
    const sent = roleInput(body.role);
    if (!sent.ok) return refuse(sent.field, sent.message);
    role = sent.role;
  }
  const effective = roleInput(role);
  if (!effective.ok) throw new Error(`splitDays: routine ${plan.id} carries role ${JSON.stringify(plan.role)} — not one of the six`);
  // INTAKE-01: the routine's budget and account — the effective pair checked whole by the one rule against the plan's book.
  let money: PlanMoney = { amount: amountOf(plan.budget_amount), coaCode: plan.coa_code };
  const routineMoney = moneyOf(editedPlanMoney(body.budget_amount, body.coa_code, { amount: plan.budget_amount, account: plan.coa_code }), 'routine');
  if (routineMoney !== null) {
    if ('error' in routineMoney) return refuse(routineMoney.error.field, routineMoney.error.message);
    money = routineMoney.value;
  }
  // ALLDAY-01: the effective role decides the time — all day, no window and ALL_DAY_CLOCK; else the start time is the clock (ROUTINE-02b).
  const stored = roleInput(plan.role);
  const wasAllDay = stored.ok && !isStop(stored.role);
  const allDay = allDayTimeInput(effective.role, body);
  if (!allDay.ok) return refuse(allDay.field, allDay.message);
  let startTime = plan.start_time;
  let endTime = plan.end_time;
  if (allDay.allDay) {
    startTime = null;
    endTime = null;
  } else {
    if (times.start !== undefined) {
      if (times.start === null) return refuse('start_time', START_TIME_REQUIRED_WORDS);
      startTime = times.start;
    }
    if (times.end !== undefined) endTime = times.end;
    if (wasAllDay && startTime === null) return refuse('start_time', START_TIME_REQUIRED_WORDS);
  }
  // MOVE-01: only an empty window is refused — an end before the start ends the next day.
  if (startTime !== null && endTime !== null && startTime.getTime() === endTime.getTime()) return refuse('end_time', EMPTY_WINDOW_WORDS);
  const clockText = allDay.allDay ? allDay.start_time : startTime !== null ? startTime.toISOString().slice(11, 16) : '';

  // The rule: 'day' — the one-off's, at the day's clock, compiled as the routines POST compiles one; 'after' — FREQUENCY's, by the routines PATCH's
  // own compile (its custom rule at the clock), else the plan's, following the clock when the start time names another (ROUTINE-02b).
  let rule: string;
  try {
    if (ask.reach === 'day') rule = compileFormToRRule({ cadence_mode: 'once', start_date: ask.day, start_time: clockText } as RoutineForm);
    else if (body.cadence_mode !== undefined) rule = compileFormToRRule({ cadence_mode: body.cadence_mode, custom_rrule: body.custom_rrule, start_date: ask.day, start_time: clockText } as RoutineForm);
    else {
      const clock = clockOfTime(clockText);
      rule = clock !== null && !sameClock(clockOfRule(plan.schedule_rrule), clock) ? withClock(plan.schedule_rrule, clock) : plan.schedule_rrule;
    }
  } catch (error) {
    return refuse('schedule_rrule', error instanceof Error ? error.message : 'invalid cadence configuration');
  }
  // ROUTINE-02b: the end time is the window — required with a repeating start when either time is sent; a one-off's window is its day.
  if ((times.start !== undefined || times.end !== undefined) && startTime !== null && endTime === null && !isOnceRRule(rule)) return refuse('end_time', END_TIME_REQUIRED_WORDS);
  // COALEVELS-01: the stop's Location — read by the one rule; null clears it.
  let locationClass = plan.location_class;
  if ('location_class' in body) {
    const read = readLocationClass(body.location_class);
    if (!read.ok) return refuse('location_class', read.words);
    locationClass = read.value;
  }
  // ROWPLACE-01 (Alex, 2026-11-30): the row's CITY · REGION · COUNTRY — the plan's carried, or the change's, read by the one place rule (stay.ts
  // readPlace); null or blank clears it.
  let place = plan.place;
  if ('place' in body) {
    const read = readPlace(body.place);
    if (!read.ok) return refuse('place', read.message);
    place = read.place;
  }

  // The lines: the plan's active lines, copied — the change on the edited one, by the line PATCH's own rules.
  const copies = lines.map((l) => ({ from: l.id, step_order: l.step_order, activity: l.activity, money: { amount: amountOf(l.budget_amount), coaCode: l.coa_code } as PlanMoney, duration_minutes: l.duration_minutes, time_of_day: l.time_of_day, items: l.items })); // ITEMS-01 (2026-12-01): each copy carries its line's own ITEMS
  const change = ask.change;
  if (change !== null && change.to !== 'routine') {
    const at = copies.findIndex((l) => l.from === change.lineId);
    if (at < 0) return refuse('split', 'Not found', 404);
    const edited = lines[at];
    if (change.to === 'minutes') {
      const minutes = lineMinutesInput(change.minutes);
      if ('error' in minutes) return refuse(minutes.error.field, minutes.error.message);
      copies[at] = { ...copies[at], duration_minutes: minutes.value };
    } else {
      const b = change.body;
      if (b.activity !== undefined) {
        const activity = lineActivityInput(b.activity);
        if ('error' in activity) return refuse(activity.error.field, activity.error.message);
        copies[at] = { ...copies[at], activity: activity.value };
      }
      if (b.duration_minutes !== undefined) {
        const minutes = lineMinutesInput(b.duration_minutes);
        if ('error' in minutes) return refuse(minutes.error.field, minutes.error.message);
        copies[at] = { ...copies[at], duration_minutes: minutes.value };
      }
      const lineMoney = moneyOf(editedPlanMoney(b.budget_amount, b.coa_code, { amount: edited.budget_amount, account: edited.coa_code }), 'line');
      if (lineMoney !== null) {
        if ('error' in lineMoney) return refuse(lineMoney.error.field, lineMoney.error.message);
        copies[at] = { ...copies[at], money: lineMoney.value };
      }
      // ITEMS-01 (Alex, 2026-12-01): the line's own ITEMS — read by the planned-items rule (planVendor.ts readPlannedItems), as the line PATCH reads them; refused as 'items' in its words.
      if (b.items !== undefined) {
        const items = readPlannedItems(b.items);
        if (!items.ok) return refuse('items', items.message);
        copies[at] = { ...copies[at], items: items.items };
      }
    }
  }
  return { ok: true, routine: { role: effective.role, start_time: startTime, end_time: endTime, location_class: locationClass, place, money, schedule_rrule: rule }, lines: copies };
}
