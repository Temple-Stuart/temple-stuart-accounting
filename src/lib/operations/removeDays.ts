/**
 * removeDays — ONE ROW IS ONE ROW: A DAY OF A REPEATING PLAN IS REMOVED ALONE (ROW-01, Alex, 2026-11-29 — "if i try to delete a single
 * line, it deletes every single line with category linked").
 *
 * The ✕ on a day of a repeating plan asks: remove this day, or this day and every day after. This file is the pure plan of that removal, as
 * routineRekey.ts is the rekey's; the routines PATCH (routines/[id]/route.ts, a body { remove: { day, after } } and nothing else) applies it
 * in ONE transaction with the routine held:
 *   · THIS DAY — the day joins the plan's removed_days (every expansion skips it: rruleHelpers.ts); the instants removed are every occurrence
 *     of the plan on that local day, in its own zone.
 *   · THIS DAY AND EVERY DAY AFTER — the plan ends the day before (end_date); the instants removed are every occurrence from that day through
 *     the plan's end — and, on a plan with no end, through the last day a row of the plan is held on (the instants handed in, as the rekey's
 *     plan is handed them): no row stands past it, so nothing past it is held.
 * The plan's days are read as the day card reads them (routineDay.ts routineOccurrencesOn — the one anchored reader), never a second
 * expansion. What those instants hold goes with them — their records, their own-day vendor rows (never a plan's every-day row), their
 * completions — and the route refuses first, by name, when a posting in Books is linked to one; it reads next_due_at again. The days before
 * stay. Refused here, by name: a one-off (its own ✕ deletes it); a day the plan does not happen on; this day and every day after on the
 * plan's first day — that is the whole plan, deleted on Expenses. Pure: no Prisma, no request, no clock.
 */
import { isIsoDay } from '@/lib/budget/days';
import { shiftDay } from '@/lib/budget/reportView';
import { instantToZoned } from '@/lib/time';
import { routineOccurrencesOn, type RoutineDayInput } from './routineDay';
import { isOnceRRule, removedDayOf } from './rruleHelpers';

/** What the plan reads of the routine — its row, read inside the transaction: the day card's input and its name. */
export interface RemovalRoutine extends RoutineDayInput {
  readonly name: string;
}

/** What the ✕ asked: the row's day, and whether every day after it goes too. */
export interface RemovalAsk {
  readonly day: string;
  readonly after: boolean;
}

export type Removal =
  | {
      readonly ok: true;
      /** Every occurrence removed — what the route deletes rows at, and refuses on when a posting is linked to one. */
      readonly instants: readonly Date[];
      /** The plan's new removed days (this day), or its new end (this day and every day after) — 'YYYY-MM-DD'. */
      readonly change: { readonly removedDays: readonly string[] } | { readonly endDate: string };
    }
  | { readonly ok: false; readonly words: string };

export const REMOVE_ALONE_WORDS = 'a day is removed alone — save the other change first';
export const REMOVE_BODY_WORDS = 'remove names its day (YYYY-MM-DD) and after (true or false), and nothing else';
export const ONE_OFF_REMOVE_WORDS = 'a one-off is deleted with its own ✕';
export const notPlannedDayWords = (name: string, day: string): string => `the plan "${name}" does not happen on ${day}`;
export const WHOLE_PLAN_WORDS = (name: string): string => `"${name}" starts on this day — this day and every day after is the whole plan; it is deleted on Expenses`;
export const DAY_LINKED_WORDS = (n: number): string => `a posting in Books is linked to ${n === 1 ? 'this day' : `${n} of these days`} — unlink it there first`;

/**
 * TIDY-01 (Alex, 2026-11-29): THE PLAN'S FIRST DAY — the first day it still has from its start, its removed days skipped (routineOccurrencesOn
 * reads them): `day` — a day the plan happens on (each caller asks of one: the routes refuse any other day first; a sheet row stands on one) — is
 * it when no day of the plan comes before it, from its start (this file's own check, moved here unchanged). With no start,
 * the rule runs from rruleFromString's fixed anchor (1971), years before any day the sheet shows: a day the sheet shows is never its first. ONE
 * reading of "the plan's first day" — this file's whole-plan refusal, the split's (splitDays.ts) and the sheet's (ledger.ts isPlanFirstDayOf).
 */
export function isPlanFirstDay(plan: RoutineDayInput, day: string): boolean {
  if (plan.start_date === null) return false;
  const start = plan.start_date.toISOString().slice(0, 10);
  const dayBefore = shiftDay(day, -1);
  return dayBefore < start || routineOccurrencesOn(plan, start, dayBefore).length === 0;
}

/** A removal the route refuses — its status and its words. */
export class RemoveRefused extends Error {
  constructor(readonly status: 400 | 409, readonly words: string) {
    super(words);
    this.name = 'RemoveRefused';
  }
}

/** The body's remove, read: its day and after, exactly — anything else refused by name. */
export function readRemoval(raw: unknown): { readonly ok: true; readonly ask: RemovalAsk } | { readonly ok: false; readonly words: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, words: REMOVE_BODY_WORDS };
  const r = raw as Record<string, unknown>;
  if (Object.keys(r).some((k) => k !== 'day' && k !== 'after')) return { ok: false, words: REMOVE_BODY_WORDS };
  if (typeof r.day !== 'string' || !isIsoDay(r.day) || typeof r.after !== 'boolean') return { ok: false, words: REMOVE_BODY_WORDS };
  return { ok: true, ask: { day: r.day, after: r.after } };
}

const dayOf = (instant: Date, zone: string): string => instantToZoned(instant, zone).date;

/**
 * The removal: its instants and the plan's change — or the refusal's words. `held` is every instant a row of the plan sits at (its records,
 * its own-day vendor rows, its completions, its links): on a plan with no end, this day and every day after reaches the last of them.
 */
export function removeDays(plan: RemovalRoutine, ask: RemovalAsk, held: readonly Date[]): Removal {
  if (isOnceRRule(plan.schedule_rrule)) return { ok: false, words: ONE_OFF_REMOVE_WORDS };
  const onDay = routineOccurrencesOn(plan, ask.day, ask.day);
  if (onDay.length === 0) return { ok: false, words: notPlannedDayWords(plan.name, ask.day) };
  if (!ask.after) return { ok: true, instants: onDay, change: { removedDays: [...new Set([...plan.removed_days.map(removedDayOf), ask.day])].sort() } };
  const dayBefore = shiftDay(ask.day, -1);
  // The plan's first day — no occurrence on a day before this one, from its start, its removed days skipped: every day after it is the whole plan
  // (TIDY-01, 2026-11-29: isPlanFirstDay, the one reading — the split and the sheet read it too).
  if (isPlanFirstDay(plan, ask.day)) return { ok: false, words: WHOLE_PLAN_WORDS(plan.name) };
  const end = plan.end_date === null ? null : plan.end_date.toISOString().slice(0, 10);
  const through = end ?? held.reduce((last, d) => { const day = dayOf(d, plan.timezone); return day > last ? day : last; }, ask.day);
  return { ok: true, instants: routineOccurrencesOn(plan, ask.day, through), change: { endDate: dayBefore } };
}

/** How many distinct days of the removal a linked posting sits on, in the plan's zone — DAY_LINKED_WORDS' count. */
export const linkedDaysOf = (linked: readonly Date[], zone: string): number => new Set(linked.map((d) => dayOf(d, zone))).size;
