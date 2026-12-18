/**
 * hostKeep — AN UPCOMING HOSTED EVENT KEEPS ITS ROW: THE READ AND THE PLACING (HOST-03b, Alex, 2026-12-18).
 *
 * THE ONE RULE. A write to a plan, or to one of its lines, leaves every upcoming hosted event that was on a row, on a
 * row. The decision and its words are pure and live with the hosting rules (hostedEvents.ts hostKeptOf); this file is
 * the two reads around a write, and the placing between them:
 *
 *   hostedRowsHeld(tx, …, now)   BEFORE the write — the plan's upcoming events that are on a row today, each with its
 *                                local day on the plan.
 *   hostedRowsKept(tx, …, held)  AFTER the write, in the same transaction — the same events read again where they now
 *                                stand, the plan read again as it now is, and the one rule's answer, returned.
 *   keepHostedRows(tx, …, held)  the same question, its refusal thrown: an event that lost its row throws
 *                                StopKeepRefused, and the transaction rolls back.
 *
 * ON A ROW is asked of the Time sheet's own rule and of nothing else (hostedOnRowOf, pure): the plan as the sheet's ONE
 * loader reads it (routineBudgetInputs.ts loadRoutineBudgetInputs — the book's active plans, each with its active
 * lines), turned into a plan input as the sheet turns it (reportInputs.ts toRoutinePlanInput, toReportEntity), through
 * the sheet's own two builders (days.ts buildRoutineBudgetLines, openLines.ts buildRoutineOpenLines), has an occurrence
 * whose key is the event's (days.ts occurrenceKey — the routine, the line or none, the instant) — AND the plan is a
 * stop (stopRole.ts isStop): a charge's row hosts no event. No figure is read here and no plan is costed here: the
 * builders decide which occurrences exist, as they do for the sheet. What a builder lists as not placed is on no row.
 *
 * UPCOMING is the event's instant after `now` — the handler's clock, read once and handed in. An event that is on no
 * row before a write blocks nothing: no change is its to lose. An event the same write moves is read where it stands
 * after the write (hostedRowsKept reads each again by its id).
 *
 * A SERVER LEAF, in routineCompletion.ts's idiom: every function takes the transaction's client, as lockRoutine does,
 * and the route holds the routine's row first. It WRITES NOTHING. Every read names the caller — user_id, and the book
 * by its userId. Nothing is guessed and nothing is caught: a role outside the six, or a routine whose book is not the
 * caller's, is thrown by name. No file of the browser imports it.
 */
import type { Prisma } from '@prisma/client';
import { buildRoutineBudgetLines, occurrenceKey } from '@/lib/budget/days';
import { buildRoutineOpenLines } from '@/lib/budget/openLines';
import { toReportEntity, toRoutinePlanInput, utcDay, type EntityRow } from '@/lib/budget/reportInputs';
import { instantToZoned } from '@/lib/time';
import { hostKeptOf, type HeldHost, type HostKeepField, type HostRows, type HostedEventDbRow } from './hostedEvents';
import { loadRoutineBudgetInputs, type LoadedRoutineBudgetInput } from './routineBudgetInputs';
import { isStop, isStopRole } from './stopRole';

type Tx = Prisma.TransactionClient;

const DAY_MS = 86_400_000;

/** A refusal a route throws inside its transaction, so nothing is written: the field the rule names, and its words. */
export class StopKeepRefused extends Error {
  constructor(readonly field: HostKeepField, readonly words: string) {
    super(words);
    this.name = 'StopKeepRefused';
  }
}

/** A hosted event of a plan as planHostedEvents reads it: the eight columns HostedEventDbRow names, and the count of its guests' rows. */
export type PlanHostedEvent = HostedEventDbRow & { readonly _count: { readonly guests: number } };

/** The plan as the Time sheet reads it: `row` — as the sheet's one loader handed it; `book` — its book's id, name and entity_type. */
export interface SheetPlan {
  readonly row: LoadedRoutineBudgetInput;
  readonly book: EntityRow;
}

/**
 * The plan's hosted events, the caller's: the routine's own and every line's — the lines read by routine_id AND user_id,
 * active or archived, as the routines PATCH's rekey reads them — each with the count of its guests' rows, earliest first.
 */
export async function planHostedEvents(tx: Tx, userId: string, routineId: string): Promise<PlanHostedEvent[]> {
  const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: routineId, user_id: userId }, select: { id: true } })).map((s) => s.id);
  return tx.operations_hosted_events.findMany({
    where: { user_id: userId, OR: [{ routine_id: routineId }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])] },
    select: { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, _count: { select: { guests: true } } },
    orderBy: [{ occurrence_at: 'asc' }, { id: 'asc' }],
  });
}

/**
 * WHICH EVENTS ARE ON A ROW — pure. `plan` is null when the sheet's loader reads no such plan (it is off, or gone):
 * not on, no stop, no event on a row. A plan that is no stop, or no event asked of: on, its stop, none on a row. Else the
 * row — less the line `without` names, when one is given — through the sheet's mapping and its two builders, over the
 * days from the day before the earliest event's UTC day to the day after the latest's (an occurrence's local day is
 * within one of its UTC day in every zone); an event is on a row when the keys they built hold its own.
 */
export function hostedOnRowOf(plan: SheetPlan | null, events: readonly Pick<HostedEventDbRow, 'id' | 'step_id' | 'occurrence_at'>[], without?: string): HostRows {
  if (plan === null) return { on: false, stop: false, ids: new Set<string>() };
  const { row, book } = plan;
  if (!isStopRole(row.role)) throw new Error(`hostKeep: routine ${row.id} carries role ${JSON.stringify(row.role)} — not one of the six`);
  const stop = isStop(row.role);
  if (!stop || events.length === 0) return { on: true, stop, ids: new Set<string>() };
  const read = without === undefined ? row : { ...row, steps: row.steps.filter((s) => s.id !== without) };
  const input = [toRoutinePlanInput(read, toReportEntity(book))];
  const instants = events.map((e) => e.occurrence_at.getTime());
  const from = utcDay(new Date(Math.min(...instants) - DAY_MS));
  const to = utcDay(new Date(Math.max(...instants) + DAY_MS));
  const keys = new Set<string>([
    ...buildRoutineBudgetLines(input, from, to).lines.map((line) => line.sourceId),
    ...buildRoutineOpenLines(input, from, to).open.map((line) => line.sourceId),
  ]);
  return { on: true, stop, ids: new Set(events.filter((e) => keys.has(occurrenceKey({ routineId: row.id, lineId: e.step_id, instant: e.occurrence_at }))).map((e) => e.id)) };
}

/**
 * The plan as the sheet reads it NOW, in this transaction: the routine's book by the routine's id AND the caller (no
 * such routine → null); the book by its id AND the caller (none → thrown by name); then the loader itself, its default
 * read, and the row whose id is the routine's (none → null: the plan is off).
 */
async function sheetPlanOf(tx: Tx, userId: string, routineId: string): Promise<SheetPlan | null> {
  const routine = await tx.operations_routines.findFirst({ where: { id: routineId, user_id: userId }, select: { entity_id: true } });
  if (routine === null) return null;
  const book = await tx.entities.findFirst({ where: { id: routine.entity_id, userId }, select: { id: true, name: true, entity_type: true } });
  if (book === null) throw new Error(`hostKeep: routine ${routineId} names a book that is not the caller's`);
  const row = (await loadRoutineBudgetInputs(tx, userId, routine.entity_id)).find((r) => r.id === routineId);
  return row === undefined ? null : { row, book };
}

/**
 * BEFORE THE WRITE: the plan's upcoming hosted events that are on a row today — each with its local day in the plan's
 * zone. None upcoming → an empty list, and nothing more is read. A plan the loader does not read has no row to lose.
 */
export async function hostedRowsHeld(tx: Tx, userId: string, routineId: string, now: Date): Promise<readonly HeldHost[]> {
  const upcoming = (await planHostedEvents(tx, userId, routineId)).filter((e) => e.occurrence_at.getTime() > now.getTime());
  if (upcoming.length === 0) return [];
  const plan = await sheetPlanOf(tx, userId, routineId);
  if (plan === null) return [];
  const rows = hostedOnRowOf(plan, upcoming);
  return upcoming.filter((e) => rows.ids.has(e.id)).map((e) => ({ id: e.id, day: instantToZoned(e.occurrence_at, plan.row.timezone).date }));
}

/**
 * AFTER THE WRITE, before the transaction returns: is every held event still on a row? The one rule's answer, returned —
 * nothing is thrown here. None held → kept, and nothing is read. Else the held events read again by id AND the caller
 * (the write may have moved them; one that is gone is on no row), the plan as the sheet reads it now, and the one rule.
 * `without`: a line the plan is read WITHOUT — the archive's question, asked before its write.
 */
export async function hostedRowsKept(tx: Tx, userId: string, routineId: string, held: readonly HeldHost[], without?: string): Promise<ReturnType<typeof hostKeptOf>> {
  if (held.length === 0) return { ok: true };
  const events = await tx.operations_hosted_events.findMany({ where: { id: { in: held.map((h) => h.id) }, user_id: userId }, select: { id: true, step_id: true, occurrence_at: true } });
  return hostKeptOf(held, hostedOnRowOf(await sheetPlanOf(tx, userId, routineId), events, without));
}

/** The same question, for a transaction that throws its refusal: not kept → StopKeepRefused, and the write rolls back. */
export async function keepHostedRows(tx: Tx, userId: string, routineId: string, held: readonly HeldHost[], without?: string): Promise<void> {
  const kept = await hostedRowsKept(tx, userId, routineId, held, without);
  if (!kept.ok) throw new StopKeepRefused(kept.field, kept.words);
}
