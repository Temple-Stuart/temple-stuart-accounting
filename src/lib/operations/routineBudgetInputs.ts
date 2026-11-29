import type { Prisma, PrismaClient } from '@prisma/client';
import type { RoutineBudgetInput } from './routineBudget';

/**
 * LINES-02 — ONE LOADER BUILDS A ROUTINE'S BUDGET INPUTS, FOR EVERY BUDGET ROUTE.
 *
 * THE DEFECT THIS CLOSES. The Personal budget (/api/hub/year-calendar) read
 * routines with its own query: it kept only routines whose ROUTINE-LEVEL
 * budget_amount and coa_code were both set, and it selected neither the lines
 * nor start_date. The Business budget (/api/hub/business-budget) read every
 * active routine with its active lines and its start date. The same routine
 * therefore had two monthly figures depending on which book it sat in:
 *   · a routine budgeted only on its lines was DROPPED from Personal;
 *   · a routine with both used the routine-level figure LINES-01 sets aside;
 *   · a one-off expanded from the fixed 1971 anchor, so it landed in no month.
 *
 * THE SHAPE. The select, the row → input mapping and the query live here, once.
 * Every budget route calls loadRoutineBudgetInputs(); the monthly figure is the day
 * lines' sum (src/lib/budget/days.ts buildRoutineBudgetLines — HOME-LEDGER-02b, 2026-11-07:
 * routinesMonthlyByCoa() is deleted with the cockpit's hub routes), and what a routine contributes
 * is still decided by routinePlanned() in routineLines.ts — never here. No filter on money here.
 *
 * SERVER-SIDE BY USE. Only API routes import the loader, and the client is
 * handed in, so the pure mapping below can be tested without a database.
 *
 * TAB13-02b (2026-09-27): the budget report (/api/budget/report) reads routines
 * here too — the same read, not a second one. It needs a routine's id, name and
 * end_date as well, so the select and the mapping GREW by those three columns,
 * additively: every field the month tables read was unchanged, and routinesMonthlyByCoa()
 * ignored the three (the tables are gone since HOME-LEDGER-02b; the budget report reads all three).
 *
 * TAB13-04 (2026-09-29): the report lists the day's plan lines by their words, so
 * a line's activity and time_of_day are read here too — the same read, grown
 * additively again. The time is read ONCE, here: a @db.Time value's UTC parts as
 * 'HH:MM', as src/lib/calendar/ics.ts:133-135 reads one — so it is the string
 * RoutineLineInput already types (routineLines.ts). The month tables read neither.
 */

/** The columns a routine's monthly budget is built from — the lines and the anchor included. */
export const ROUTINE_BUDGET_SELECT = {
  // TAB13-02b: who the routine is and the last day it counts — the budget report's, additive.
  id: true, name: true, end_date: true,
  budget_amount: true, coa_code: true, schedule_rrule: true, timezone: true,
  // ONEOFF-01: the anchor the month's occurrence count is built on.
  start_date: true, removed_days: true, // ROW-01 (Alex, 2026-11-29): and the days the plan does not happen — every expansion of it skips them (rruleHelpers.ts, required); on this line so no cited line moves
  // SUPERSEDE-01a (Alex, 2026-11-07, SUPERSEDE-00 ruling 4): the routine's window — a stepless occurrence's length by the one rule (supersession.ts plannedMinutesOf); read here, carried by the two mappers, consumed by nothing until 01b.
  start_time: true, end_time: true, covers_from: true, covers_to: true, // SHEET-03 (Alex, 2026-11-29): and a booking's days — the Budget report places its money over them (days.ts); the time sheet prints them; on this line so no cited line moves
  // COLUMNS-01 (Alex, 2026-10-25, ruling A): whether the routine is active — the month route reads inactive routines too (includeInactive)
  // and ROUTINE EXPENSES must not budget one; the default read filters on it, so every other caller sees true.
  is_active: true,
  // BILLPAY-01 (Alex, 2026-10-28, ruling C): the routine's role — a bill's routine is all_day. Additive: the month tables read nothing of it.
  role: true,
  // LINES-01: the routine's active lines; routinePlanned() decides whether they carry the figure.
  steps: { where: { is_active: true }, select: { id: true, is_active: true, budget_amount: true, coa_code: true, step_order: true, activity: true, time_of_day: true, duration_minutes: true } },
} as const;

export type RoutineBudgetRow = Prisma.operations_routinesGetPayload<{ select: typeof ROUTINE_BUDGET_SELECT }>;

/**
 * What the loader hands back: a RoutineBudgetInput (routineBudget.ts) plus the
 * routine's id, name and end_date (TAB13-02b) — the budget report's day rules
 * (reportInputs.ts → days.ts) read every one of them.
 */
export interface LoadedRoutineBudgetInput extends RoutineBudgetInput {
  id: string;
  name: string;
  /** COLUMNS-01: the routine's own is_active (the default read returns only true; includeInactive returns both). */
  is_active: boolean;
  /** BILLPAY-01: operations_routines.role — Bill Pay keeps the all_day ones; nothing else reads it here. */
  role: string;
  start_date: Date | null; covers_from: Date | null; covers_to: Date | null; // SHEET-03 (Alex, 2026-11-29): a booking's days as read — @db.Date each, both or neither (the CHECK); on this line so no cited line moves
  end_date: Date | null; removed_days: Date[]; // ROW-01 (Alex, 2026-11-29): operations_routines.removed_days as read — @db.Date[], each the instant of UTC midnight on the day
  start_time: Date | null; end_time: Date | null; // SUPERSEDE-01a (Alex, 2026-11-07, SUPERSEDE-00 ruling 4): the routine's window AS READ — a @db.Time is a Date at 1970-01-01 in Prisma's hands ('1970-01-01THH:MM:SS.000Z' as JSON, what supersession.ts plannedMinutesOf's 'routine' kind reads); null when the routine states none. Carried, consumed by nothing until 01b.
  /** TAB13-04: activity and time_of_day ('HH:MM', or null when the line has no time) are the day's plan lines' words — the month tables read neither. SUPERSEDE-01a: the line's duration_minutes as read, carried, consumed by nothing until 01b. */
  steps: { id: string; is_active: boolean; budget_amount: number | null; coa_code: string | null; step_order: number; activity: string; time_of_day: string | null; duration_minutes: number | null }[];
}

/** A row as read → the loader's input (a RoutineBudgetInput and the three the budget report reads). Decimal → number; null stays null, never 0. */
export function toRoutineBudgetInput(r: RoutineBudgetRow): LoadedRoutineBudgetInput {
  return {
    id: r.id,
    name: r.name,
    is_active: r.is_active,
    role: r.role,
    end_date: r.end_date,
    budget_amount: r.budget_amount != null ? Number(r.budget_amount) : null,
    coa_code: r.coa_code,
    schedule_rrule: r.schedule_rrule,
    timezone: r.timezone,
    start_date: r.start_date, removed_days: r.removed_days,
    start_time: r.start_time, end_time: r.end_time, covers_from: r.covers_from, covers_to: r.covers_to, // SHEET-03 (2026-11-29): a booking's days, as read — on this line so no cited line moves
    steps: r.steps.map((s) => ({ id: s.id, is_active: s.is_active, budget_amount: s.budget_amount != null ? Number(s.budget_amount) : null, coa_code: s.coa_code, step_order: s.step_order, activity: s.activity, time_of_day: s.time_of_day === null ? null : s.time_of_day.toISOString().slice(11, 16), duration_minutes: s.duration_minutes })),
  };
}

/** Every active routine of one entity, as budget inputs. No filter on money — the leaf decides. */
export async function loadRoutineBudgetInputs(
  db: Pick<PrismaClient, 'operations_routines'>,
  userId: string,
  entityId: string,
  // ROUTINES-03 (Alex, 2026-10-25, ruling C): the routines' month route reads the caller's routines active AND not — the same read,
  // grown by one option; every other caller reads the active ones as before (the default).
  options: { readonly includeInactive?: boolean } = {},
): Promise<LoadedRoutineBudgetInput[]> {
  const rows = await db.operations_routines.findMany({
    where: { user_id: userId, entity_id: entityId, ...(options.includeInactive === true ? {} : { is_active: true }) },
    select: ROUTINE_BUDGET_SELECT,
  });
  return rows.map(toRoutineBudgetInput);
}
