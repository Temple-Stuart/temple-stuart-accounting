/**
 * /api/operations/routines/[id]
 *
 * GET    — return one routine.
 * PATCH  — update fields. Audit discriminates:
 *            * is_active true→false → operations_routine_deactivated
 *            * is_active false→true → operations_routine_updated
 *              (no _reactivated enum exists in v0; document and reuse _updated)
 *            * any change to schedule_rrule, timezone, fail_threshold_minutes →
 *              recompute next_due_at via expandForward.
 *            * everything else → operations_routine_updated
 * DELETE — hard delete. Cascades to operations_routine_completions via FK.
 *          Audits operations_routine_deleted with full payload_before.
 *          LINK-LAW-01 (Alex, 2026-10-28, ruling D): NO ORPHANS — while the
 *          routine or any of its lines holds a link in planned_item_links (no
 *          FK on target_id), it refuses 409 by name, counted and deleted in one
 *          transaction (linkHold.ts; the move route's precedent): "this routine
 *          has N postings linked in Books — deactivate it instead (every
 *          record stays)". Deactivate (PATCH is_active) is unchanged.
 *
 * ONEOFF-01: start_date is the ANCHOR every expansion is built on, so patching
 * it recomputes next_due_at; a one-off (COUNT=1) must keep a date and ends on
 * it; the routine's place (location + coordinate pair) is patchable, the pair
 * all-or-nothing.
 *
 * ROUTINE-02a (Alex, 2026-10-18): end_date is the LAST DAY an occurrence may fall
 * on, so patching it recomputes next_due_at too, bounded by it — null once
 * nothing remains before the end (the row then says "ended <date>"). The zone
 * is one of Intl's own names (rruleHelpers.ts TIME_ZONES), matched without case
 * and stored in the list's spelling — anything else is refused by name; a
 * stored name that differed only by case is saved canonical on this edit, and
 * names the same zone to Intl, so no instant moves.
 *
 * ROUTINE-02b (Alex, 2026-10-18): ONE TIME; HISTORY FOLLOWS IT. The start time
 * IS the routine's clock: a body that sends it (blank refused) rewrites the
 * rule's BYHOUR/BYMINUTE from it even when no cadence field is sent — the edit
 * that used to change nothing on the day cards; with cadence fields the compile
 * derives the clock from it and refuses a byhour/byminute or a custom rule that
 * disagrees. The end time is required with the start time when either is sent
 * (a one-off excepted — its window is its day). When the clock or the zone
 * changes, the rows keyed to the old instants — completions, stop records,
 * single-occurrence plan vendors, plan links, hosted events (HOST-02, 2026-12-18: the fifth table) — move with it, day by day, old
 * instant → the new rule's occurrence on the SAME local day, in ONE transaction
 * with the routine's row (routineRekey.ts, the pure rule): a day the new rule
 * has no occurrence on, or a target already occupied, refuses the whole edit by
 * name before any write (400 / 409). Rows not on the old clock stay and are
 * counted. Audited once as operations_routine_rekeyed (the counts per table,
 * the rule and zone before → after) plus RETRO-01's operations_stop_moved per
 * record; the answer says how many rows moved per table (`rekeyed`).
 *
 * ALLDAY-01 (Alex, 2026-10-19): AN ALL-DAY ROUTINE HAS A DATE, NOT A CLOCK. The
 * EFFECTIVE role — the body's, else the stored one — decides the time: when it
 * is all_day, no time is read, a start or end time sent is refused by name
 * (rruleHelpers.ts allDayTimeInput, the rule the create route shares), the
 * window is stored null and the clock the rule carries is ALL_DAY_CLOCK (00:00
 * in the routine's zone) — so a role change TO all_day, or an all-day routine
 * still carrying a typed clock, re-clocks through the rekey below like any
 * clock change, moving the rows it has (none, when it has none). A role change
 * FROM all_day needs its start time (and its end with it): it had none.
 *
 * EDIT-03 (Alex, 2026-11-29) — ENTITY MOVES A ROUTINE TO ANOTHER BOOK (HARD GATE 2: it writes the plan's book and its vendor rows). A body
 * carrying entity_id names a book: the caller's, by id AND userId, else the defensive 404 — never 403. The routine's own book: nothing moved,
 * nothing logged (the Expenses edit form sends its whole form, the book it cannot change among it — the rest of that body is read as before).
 * Another book: the move, its own path and its own transaction — a body that carries anything else is refused 400 ("ENTITY moves alone — save
 * the other change first"). Inside the one transaction, the routine locked and every read and check before the first write: its lines, active
 * or not; the Books links (routineLinksWhere — the DELETE's reader); the Books lines coded to it (the DELETE's count); the other rows that keep
 * their own book (hub_scheduled_items, operations_content_scene_groups); the target book's chart and vendors; the vendor rows of the routine and
 * its lines. The plan is bookMove.ts's (pure): refused 409 by name with nothing written, or written as it returns — each vendor the target
 * book lacks added there first (its source's own name and tag), each vendor row re-pointed to the target book's vendor of the same name
 * (vendor_id alone — its items and occurrence stay; the vendor law's third exception, both writes), every line's book, the routine's book. A
 * vendor of the name added by another edit meanwhile → 409, nothing written (the directory's unique key). Audited after the commit: the
 * routine (operations_routine_updated — the book from → to, the lines moved), each vendor added (operations_vendor_added), each vendor row
 * re-pointed (operations_plan_vendor_set — from → to). The answer names each vendor added.
 *
 * EDIT-04 (Alex, 2026-11-29) — THE MOVE TAKES THE ACCOUNT PICKED IN THE NEW BOOK (HARD GATE: it writes the plan's account). No account number
 * carries over by itself: two books may give one number to two different accounts. A move's body is { entity_id } or { entity_id, coa_code }.
 * The plan's accounts — the routine's and every line's, read by its own book's rule — decide (bookMove.ts): none, and a CATEGORY sent is
 * refused; one, and none picked is refused, else the code picked is read by the money rule for the target book (loadPlanBook, planMoney —
 * each row's own amount as stored) and its answer written on the routine and each line that carried the account, beside the book; two or
 * more, refused by name. The audit's metadata and the answer name the account { from, to }.
 *
 * ROW-01 (Alex, 2026-11-29) — A DAY OF A REPEATING PLAN IS REMOVED ALONE (HARD GATES 2 and 3: it deletes a day's rows). A body
 * { remove: { day, after } } carries nothing else (else 400). In ONE transaction, the routine locked and every read and check before the
 * first write: the plan of the removal (removeDays.ts, pure — a one-off, a day the plan does not happen on, and every day after on its first
 * day refused by name); a posting in Books linked to a removed instant → 409 by name, nothing written. Then what the removed instants hold
 * is deleted — their records, their own-day vendor rows (never an every-day row; the vendor law's fourth exception), their completions
 * (their one writer) — and the plan written: the day among its removed_days, or its end the day before; next_due_at read again. Audited
 * after the commit as operations_routine_updated, every deleted row's before state in its metadata.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isStop, roleInput } from '@/lib/operations/stopRole';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { COVERS_BOTH_WORDS, COVERS_ONE_OFF_WORDS, COVERS_ORDER_WORDS, EMPTY_WINDOW_WORDS, END_TIME_REQUIRED_WORDS, START_TIME_REQUIRED_WORDS, allDayTimeInput, canonicalZone, clockOfRule, clockOfTime, clockWords, compileFormToRRule, expandForward, isOnceRRule, sameClock, scheduleAnchor, withClock, zoneNotListedWords } from '@/lib/operations/rruleHelpers';
import { RekeyRefused, rekeyOneOffDate, rekeyPlan, rekeyedWords, occupiedWords, type RekeyCounts, type RekeySchedule } from '@/lib/operations/routineRekey';
import { lockRoutine, moveCompletions, removeCompletions } from '@/lib/operations/routineCompletion'; import { ENTITY_MOVES_ALONE_WORDS, MOVE_VENDOR_RACE_WORDS, MoveRefused, bookMove } from '@/lib/operations/bookMove'; import { BOOK_WORDS, bookWordOf } from '@/lib/operations/ledger'; import { DAY_LINKED_WORDS, REMOVE_ALONE_WORDS, RemoveRefused, linkedDaysOf, readRemoval, removeDays } from '@/lib/operations/removeDays'; import { asDate } from '@/lib/operations/stay'; import { SPLIT_ALONE_WORDS, SplitRefused, changeCarriesMoney, readSplit, splitColumns, splitDays, splitRoutineName } from '@/lib/operations/splitDays'; import { carryCompletions } from '@/lib/operations/routineCompletion'; import { hostedBookWords, hostedDayWords, movedBeforeCutoffWords } from '@/lib/operations/hostedEvents'; // EDIT-03 (2026-11-29): the book move's plan and words, and the sheet's word for a book · ROW-01 (2026-11-29): the removal's plan and words, and a day as its @db.Date · ROW-02 (2026-11-30): the split's plan and words, and the completions' carry — on this line so no line the registry cites moves · HOST-02 (2026-12-18): the words a hosted day and a hosted plan refuse in, and the sheet's word for the one book whose rows are hosted
import { movedWords, stopRecordRowOf, type StopRecordRow } from '@/lib/operations/stopRecord';
import { parsePlaceInput } from '@/lib/operations/routineInput'; import { readLocationClass } from '@/lib/operations/locationClass'; import { readPlace } from '@/lib/operations/stay'; // COALEVELS-01 (2026-11-27): the Location's rule — imported on this line so no line the registry cites above it moves · ROWPLACE-01 (2026-11-30): and the one place rule, on it too
import { carriesPlanMoney, editedPlanMoney, planMoney, type PlanBook } from '@/lib/operations/planMoney';
import { loadPlanBook } from '@/lib/operations/loadPlanBook';
import type { RoutineForm } from '@/components/workbench/operations/routines/types';
import { parseTimeOrNull } from '@/lib/operations/parseTime';
import { ROUTINE_CODED_ON_BOOKS_WORDS, routineHoldsLinksWords, routineLinksWhere } from '@/lib/operations/linkHold'; import { StopKeepRefused, hostedRowsHeld, keepHostedRows, planHostedEvents } from '@/lib/operations/hostKeep'; import { hostedEventRowOf, upcomingHostedWords, type HostedEventRow } from '@/lib/operations/hostedEvents'; // HOST-03b (2026-12-18): an upcoming hosted event keeps its row — the read before a write and the keep after it (hostKeep.ts), the delete's words and its audit's row — imported on this line so no line the registry cites moves

/**
 * Parse an optional YYYY-MM-DD date-bound value. Empty/null/undefined → null
 * (unset). Returns a 400 NextResponse in `error` on malformed input.
 */
function parseDateOrNull(
  v: unknown,
  field: string
): { value: Date | null; error: NextResponse | null } {
  if (v === null || v === undefined || v === '') return { value: null, error: null };
  if (typeof v !== 'string') {
    return {
      value: null,
      error: NextResponse.json(
        { error: 'Validation', field, message: 'must be string YYYY-MM-DD or null' },
        { status: 400 }
      ),
    };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    return {
      value: null,
      error: NextResponse.json(
        { error: 'Validation', field, message: 'must match YYYY-MM-DD' },
        { status: 400 }
      ),
    };
  }
  const d = new Date(`${v}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) {
    return {
      value: null,
      error: NextResponse.json(
        { error: 'Validation', field, message: 'invalid date' },
        { status: 400 }
      ),
    };
  }
  return { value: d, error: null };
}

async function loadAuthorizedRoutine(routineId: string, userId: string) {
  return prisma.operations_routines.findFirst({
    where: { id: routineId, user_id: userId },
    include: {
      steps: {
        // OPS-CE-1: only active steps; archived (soft-deleted) steps are hidden
        // from the routine view while their scene-row + takes stay in the DB.
        where: { is_active: true },
        orderBy: { step_order: 'asc' },
        include: { content_scene: true },
      },
      content_scene_group: true,
    },
  });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { id } = await params;
    const routine = await loadAuthorizedRoutine(id, user.id);
    if (!routine) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({ routine });
  } catch (error) {
    return failClosedResponse('Routine GET', 'Failed to load routine', error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { id } = await params;
    const existing = await loadAuthorizedRoutine(id, user.id);
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = (await request.json()) as Partial<RoutineForm>;
    const now = new Date();

    // ROW-01 (Alex, 2026-11-29) — HARD GATES 2 and 3: a day of a repeating plan is removed alone (the header's paragraph). The body carries the
    // removal and nothing else; ONE transaction, the routine locked, every read and check before the first write.
    if ('remove' in body) {
      if (Object.keys(body).length !== 1) return NextResponse.json({ error: 'Validation', field: 'remove', message: REMOVE_ALONE_WORDS }, { status: 400 });
      const read = readRemoval((body as { remove?: unknown }).remove);
      if (!read.ok) return NextResponse.json({ error: 'Validation', field: 'remove', message: read.words }, { status: 400 });
      const ask = read.ask;
      const remove = () => prisma.$transaction(async (tx) => {
        await lockRoutine(tx, id, user.id);
        const plan = await tx.operations_routines.findFirst({ where: { id, user_id: user.id }, select: { name: true, schedule_rrule: true, timezone: true, start_date: true, end_date: true, removed_days: true } });
        if (!plan) throw new Error(`routines PATCH: routine ${id} is not the caller's — the route proved it and holds its lock`);
        // The routine's plans: itself and every line it has had — archived lines' rows are its days too.
        const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })).map((s) => s.id);
        const planOr = [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])];
        const linkOr = [{ target_kind: 'routine', target_id: id }, ...(lineIds.length > 0 ? [{ target_kind: 'routine_line', target_id: { in: lineIds } }] : [])];
        // Every instant a row of the plan sits at — on a plan with no end, every day after reaches the last of them (removeDays.ts).
        const held = [
          ...(await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: planOr }, select: { occurrence_at: true } })).map((r) => r.occurrence_at),
          ...(await tx.planned_item_vendors.findMany({ where: { user_id: user.id, occurrence_at: { not: null }, OR: planOr }, select: { occurrence_at: true } })).map((v) => v.occurrence_at as Date),
          ...(await tx.operations_routine_completions.findMany({ where: { routine_id: id, user_id: user.id }, select: { expected_at: true } })).map((c) => c.expected_at),
          ...(await tx.planned_item_links.findMany({ where: { user_id: user.id, target_instant: { not: null }, OR: linkOr }, select: { target_instant: true } })).map((l) => l.target_instant as Date), ...(await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr }, select: { occurrence_at: true } })).map((h) => h.occurrence_at), // HOST-02 (2026-12-18): and its hosted events' instants — the fifth table keyed to its occurrences — on this line so no line the registry cites moves
        ];
        const removal = removeDays(plan, ask, held);
        if (!removal.ok) throw new RemoveRefused(400, removal.words);
        // A posting in Books linked to a removed instant refuses the whole removal by name — nothing written.
        const linked = await tx.planned_item_links.findMany({ where: { user_id: user.id, OR: linkOr, target_instant: { in: [...removal.instants] } }, select: { target_instant: true } });
        if (linked.length > 0) throw new RemoveRefused(409, DAY_LINKED_WORDS(linkedDaysOf(linked.map((l) => l.target_instant as Date), plan.timezone))); const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...removal.instants] } }, select: { occurrence_at: true } }); if (hosted.length > 0) throw new RemoveRefused(409, hostedDayWords(linkedDaysOf(hosted.map((h) => h.occurrence_at), plan.timezone))); // HOST-02 (2026-12-18): a hosted event at a removed instant refuses the whole removal by name, as a linked posting does — its days counted as the linked days are; nothing written
        // What the removed instants hold, read as it stands (the audit's before state), then deleted: the records, the own-day vendor rows — never a
        // plan's every-day row (the vendor law's fourth exception) — the completions through their one writer; then the plan.
        const records = await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...removal.instants] } } });
        const vendorRows = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...removal.instants] } } });
        await tx.operations_stop_records.deleteMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...removal.instants] } } });
        await tx.planned_item_vendors.deleteMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...removal.instants] } } });
        const completions = await removeCompletions(tx, { userId: user.id, routineId: id, at: removal.instants });
        // The plan: the day among its removed days, or its end the day before — and next_due_at read again with them.
        const removedDays = 'removedDays' in removal.change ? removal.change.removedDays : plan.removed_days;
        const endDate = 'endDate' in removal.change ? removal.change.endDate : plan.end_date;
        const next = expandForward(plan.schedule_rrule, plan.timezone, now, 1, removedDays, scheduleAnchor(plan.start_date), endDate)[0] ?? null;
        const change = 'removedDays' in removal.change ? { removed_days: removal.change.removedDays.map(asDate) } : { end_date: asDate(removal.change.endDate) };
        const routine = await tx.operations_routines.update({ where: { id }, data: { ...change, next_due_at: next } });
        return { routine, records, vendorRows, completions };
      }, { timeout: 60000 });
      let removed: Awaited<ReturnType<typeof remove>>;
      try {
        removed = await remove();
      } catch (error) {
        if (error instanceof RemoveRefused) return NextResponse.json({ error: error.status === 409 ? 'Conflict' : 'Validation', field: 'remove', message: error.words }, { status: error.status });
        throw error;
      }
      // Audited after the commit, as this PATCH audits: the routine before → after, and every deleted row's before state.
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'operations_routine_updated', description: `Removed ${ask.day}${ask.after ? ' and every day after' : ''} from routine "${existing.name}"` },
        target: { table: 'operations_routines', id: removed.routine.id },
        payload: { before: existing, after: removed.routine, metadata: { removed: { day: ask.day, after: ask.after }, records: removed.records, vendor_rows: removed.vendorRows, completions: removed.completions } },
      });
      return NextResponse.json({ routine: removed.routine, removed: { day: ask.day, after: ask.after, records: removed.records.length, vendor_rows: removed.vendorRows.length, completions: removed.completions.length } });
    }

    // ROW-02 (Alex, 2026-11-29 — "there should also be the ability to delete all recurring moving forward, like how apple calendars has for
    // recurring events"; HARD GATES 1 and 2) — A DAY OF A REPEATING PLAN, CHANGED: THIS DAY ONLY, OR THIS DAY AND EVERY DAY AFTER. A body
    // { split: { day, reach, change } } carries nothing else (else 400). The change's times are read by this PATCH's own rule first; then ONE
    // transaction, the plan locked, every read and check before the first write: the plan and its lines; every instant a row of the plan sits
    // at; the change on the new routine's columns and its copy of the edited line, by this PATCH's rules and the line PATCH's (splitDays.ts
    // splitColumns — the money read against the plan's book); the split's plan (splitDays — a one-off, a day it does not happen on, a day it
    // happens on twice, every day after on its first day, a rule that skips the day: refused by name); a posting in Books linked to a moved
    // instant → 409 by name, as the remove refuses it; a name another routine holds → 409 in the routines POST's words. Then the writes: the new
    // routine — the plan's own columns, the change on them; its lines — the plan's active lines copied; the moved days' records, own-day vendor
    // rows (the vendor law's fifth exception) and completions (their one writer) carried to it, line to line, at its instant there; a line whose
    // vendor is the plan's every-day row given that vendor (the sixth exception — its own row on the day for this day only, an every-day row for
    // every day after; the plan keeps its own); the plan — the day among its removed_days, or its end the day before; next_due_at read again on
    // both. Nothing is deleted; a link is never moved. Audited after the commit: the plan before → after, every carried row before → after in its
    // metadata, and the new routine as created.
    if ('split' in body) {
      if (Object.keys(body).length !== 1) return NextResponse.json({ error: 'Validation', field: 'split', message: SPLIT_ALONE_WORDS }, { status: 400 });
      const read = readSplit((body as { split?: unknown }).split);
      if (!read.ok) return NextResponse.json({ error: 'Validation', field: 'split', message: read.words }, { status: 400 });
      const ask = read.ask;
      // The change's times, by this PATCH's own rule (parseTimeOrNull) — its refusal is its own answer, before the transaction opens.
      const times: { start?: Date | null; end?: Date | null } = {};
      if (ask.change !== null && ask.change.to === 'routine') {
        if ('start_time' in ask.change.body) { const r = parseTimeOrNull(ask.change.body.start_time, 'start_time'); if (r.error) return r.error; times.start = r.value; }
        if ('end_time' in ask.change.body) { const r = parseTimeOrNull(ask.change.body.end_time, 'end_time'); if (r.error) return r.error; times.end = r.value; }
      }
      const split = () => prisma.$transaction(async (tx) => {
        await lockRoutine(tx, id, user.id);
        const plan = await tx.operations_routines.findFirst({ where: { id, user_id: user.id } });
        if (!plan) throw new Error(`routines PATCH: routine ${id} is not the caller's — the route proved it and holds its lock`);
        const lines = await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id, is_active: true }, orderBy: { step_order: 'asc' } });
        // The routine's plans: itself and every line it has had — an archived line's rows are its days too (no copy carries them: they stay).
        const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })).map((s) => s.id);
        const planOr = [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])];
        const linkOr = [{ target_kind: 'routine', target_id: id }, ...(lineIds.length > 0 ? [{ target_kind: 'routine_line', target_id: { in: lineIds } }] : [])];
        // Every instant a row of the plan sits at — on a plan with no end, every day after reaches the last of them (splitDays.ts, as removeDays.ts).
        const held = [
          ...(await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: planOr }, select: { occurrence_at: true } })).map((r) => r.occurrence_at),
          ...(await tx.planned_item_vendors.findMany({ where: { user_id: user.id, occurrence_at: { not: null }, OR: planOr }, select: { occurrence_at: true } })).map((v) => v.occurrence_at as Date),
          ...(await tx.operations_routine_completions.findMany({ where: { routine_id: id, user_id: user.id }, select: { expected_at: true } })).map((c) => c.expected_at),
          ...(await tx.planned_item_links.findMany({ where: { user_id: user.id, target_instant: { not: null }, OR: linkOr }, select: { target_instant: true } })).map((l) => l.target_instant as Date), ...(await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr }, select: { occurrence_at: true } })).map((h) => h.occurrence_at), // HOST-02 (2026-12-18): and its hosted events' instants, as the remove reads them — on this line so no line the registry cites moves
        ];
        // The change on the new routine's columns and lines — this PATCH's rules and the line PATCH's; the money against the plan's own book.
        const book = changeCarriesMoney(ask.change) ? await loadPlanBook(tx, user.id, plan.entity_id) : null;
        if (changeCarriesMoney(ask.change) && !book) throw new SplitRefused(404, 'entity_id', 'Not found');
        const columns = splitColumns(plan, lines, ask, times, book);
        if (!columns.ok) throw new SplitRefused(columns.status, columns.field, columns.words);
        const parted = splitDays(plan, ask, columns.routine.schedule_rrule, held);
        if (!parted.ok) throw new SplitRefused(400, 'split', parted.words);
        // A posting in Books linked to a moved instant refuses the whole split by name — nothing written, nothing moved.
        const linked = await tx.planned_item_links.findMany({ where: { user_id: user.id, OR: linkOr, target_instant: { in: [...parted.instants] } }, select: { target_instant: true } });
        if (linked.length > 0) throw new SplitRefused(409, 'split', DAY_LINKED_WORDS(linkedDaysOf(linked.map((l) => l.target_instant as Date), plan.timezone))); const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...parted.instants] } }, select: { occurrence_at: true } }); if (hosted.length > 0) throw new SplitRefused(409, 'split', hostedDayWords(linkedDaysOf(hosted.map((h) => h.occurrence_at), plan.timezone))); // HOST-02 (2026-12-18): a hosted event at a moved instant refuses the whole split by name, as a linked posting does — nothing written, nothing moved
        // The new routine's name — the plan's and its day; one another routine holds refuses the split, in the routines POST's own words.
        const name = splitRoutineName(plan.name, ask);
        if (name.length > 200) throw new SplitRefused(400, 'name', 'name exceeds 200 characters');
        if (await tx.operations_routines.findFirst({ where: { user_id: user.id, name }, select: { id: true } })) throw new SplitRefused(409, 'name', 'a routine with this name already exists', 'Duplicate');
        // What the moved days hold, read as it stands (the audit's before state) — the routine's own rows and its active lines', the lines copied.
        const carriedFrom = [...parted.carry.keys()].map((t) => new Date(t));
        const activeOr = [{ routine_id: id }, ...(lines.length > 0 ? [{ step_id: { in: lines.map((l) => l.id) } }] : [])];
        const records = await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: { in: carriedFrom } } });
        const vendorRows = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: { in: carriedFrom } } });
        const everyDay = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: activeOr, occurrence_at: null } });
        // The new routine: the plan's own columns, the change on them; its next due by the one expansion.
        const target = parted.target;
        const created = await tx.operations_routines.create({
          data: {
            user_id: user.id, entity_id: plan.entity_id, name, description: plan.description, schedule_rrule: target.rule, timezone: plan.timezone,
            next_due_at: expandForward(target.rule, plan.timezone, now, 1, target.removedDays, scheduleAnchor(asDate(target.startDate)), target.endDate === null ? null : asDate(target.endDate))[0] ?? null,
            ideal_time_label: plan.ideal_time_label, fail_threshold_minutes: plan.fail_threshold_minutes,
            start_date: asDate(target.startDate), end_date: target.endDate === null ? null : asDate(target.endDate), removed_days: target.removedDays.map(asDate), covers_from: null, covers_to: null,
            start_time: columns.routine.start_time, end_time: columns.routine.end_time, location: plan.location, latitude: plan.latitude, longitude: plan.longitude, is_active: plan.is_active,
            budget_amount: columns.routine.money.amount, coa_code: columns.routine.money.coaCode, role: columns.routine.role, location_class: columns.routine.location_class, place: columns.routine.place, created_by: userEmail, // ROWPLACE-01 (2026-11-30): the new routine's place — the plan's carried, or the change's (splitDays.ts splitColumns)
          },
        });
        // Its lines: the plan's active lines, copied — the change on the edited one; each plan line's id → its copy's.
        const lineMap = new Map<string, string>();
        for (const l of columns.lines) {
          const copy = await tx.operations_routine_steps.create({ data: { routine_id: created.id, user_id: user.id, entity_id: plan.entity_id, step_order: l.step_order, activity: l.activity, budget_amount: l.money.amount, coa_code: l.money.coaCode, duration_minutes: l.duration_minutes, time_of_day: l.time_of_day, items: l.items, created_by: userEmail } }); // ITEMS-01 (2026-12-01): and the line's own ITEMS — its plan line's, or the change's
          lineMap.set(l.from, copy.id);
        }
        const lineOf = (stepId: string): string => { const to = lineMap.get(stepId); if (to === undefined) throw new Error(`routines PATCH: the split reads a row of line ${stepId}, a line it did not copy`); return to; };
        const carryOf = (at: Date): Date => { const to = parted.carry.get(at.getTime()); if (to === undefined) throw new Error(`routines PATCH: the split reads a row at ${at.toISOString()}, an instant it does not carry`); return to; };
        // The moved days' records, carried — the routine's to the new routine, a line's to its copy, each at its instant there.
        const carriedRecords: { readonly before: StopRecordRow; readonly after: StopRecordRow }[] = [];
        for (const r of records) {
          const after = await tx.operations_stop_records.update({ where: { id: r.id }, data: { routine_id: r.routine_id === null ? null : created.id, step_id: r.step_id === null ? null : lineOf(r.step_id), occurrence_at: carryOf(r.occurrence_at) } });
          carriedRecords.push({ before: stopRecordRowOf(r), after: stopRecordRowOf(after) });
        }
        // Their own-day vendor rows, carried the same way — routine_id, step_id and occurrence_at, by id, and nothing else (the vendor law's fifth exception).
        const carriedVendors: { readonly before: (typeof vendorRows)[number]; readonly after: (typeof vendorRows)[number] }[] = [];
        for (const v of vendorRows) {
          const after = await tx.planned_item_vendors.update({ where: { id: v.id }, data: { routine_id: v.routine_id === null ? null : created.id, step_id: v.step_id === null ? null : lineOf(v.step_id), occurrence_at: carryOf(v.occurrence_at as Date) } });
          carriedVendors.push({ before: v, after });
        }
        // A plan line whose vendor is its every-day row: the copy is given that vendor — its own row on the day for this day only, an every-day row
        // for every day after — the row's vendor_id and its items, nothing else (the sixth exception) — VIA-01 (2026-11-30): and its booked_via_id beside its vendor_id — PLANWHY-01 (2026-12-04): and its why, why the place was picked, beside them. The plan keeps its own for its days.
        const givenAt = ask.reach === 'day' ? parted.dayAt : null;
        const given: { readonly from: (typeof everyDay)[number]; readonly row: (typeof everyDay)[number] }[] = [];
        for (const e of everyDay) {
          const row = await tx.planned_item_vendors.create({ data: { user_id: user.id, routine_id: e.routine_id === null ? null : created.id, step_id: e.step_id === null ? null : lineOf(e.step_id), occurrence_at: givenAt, vendor_id: e.vendor_id, booked_via_id: e.booked_via_id, items: e.items, why: e.why } });
          given.push({ from: e, row });
        }
        // Their completions, carried by their one writer (TASKS-ONE-02: routineCompletion.ts).
        const completions = await carryCompletions(tx, { userId: user.id, from: id, to: created.id, carry: parted.carry });
        // The plan: the day among its removed days, or its end the day before — and next_due_at read again with them.
        const removedDays = 'removedDays' in parted.plan ? parted.plan.removedDays : plan.removed_days;
        const endDate = 'endDate' in parted.plan ? parted.plan.endDate : plan.end_date;
        const next = expandForward(plan.schedule_rrule, plan.timezone, now, 1, removedDays, scheduleAnchor(plan.start_date), endDate)[0] ?? null;
        const change = 'removedDays' in parted.plan ? { removed_days: parted.plan.removedDays.map(asDate) } : { end_date: asDate(parted.plan.endDate) };
        const routine = await tx.operations_routines.update({ where: { id }, data: { ...change, next_due_at: next } });
        return { routine, created, lines: lineMap.size, records: carriedRecords, vendorRows: carriedVendors, given, completions };
      }, { timeout: 60000 });
      let carried: Awaited<ReturnType<typeof split>>;
      try {
        carried = await split();
      } catch (error) {
        if (error instanceof SplitRefused) return error.status === 404 ? NextResponse.json({ error: 'Not found' }, { status: 404 }) : NextResponse.json({ error: error.label, field: error.field, message: error.words }, { status: error.status });
        // The split's one create that can meet a unique key is the new routine's name (user_id, name) — taken by another edit meanwhile.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return NextResponse.json({ error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' }, { status: 409 });
        throw error;
      }
      // Audited after the commit, as this PATCH audits: the plan before → after with every carried row before → after, and the new routine as created.
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'operations_routine_updated', description: `Split ${ask.day}${ask.reach === 'after' ? ' and every day after' : ''} off routine "${existing.name}" into "${carried.created.name}"` },
        target: { table: 'operations_routines', id: carried.routine.id },
        payload: { before: existing, after: carried.routine, metadata: { split: { day: ask.day, reach: ask.reach, change: ask.change }, routine_id: carried.created.id, records: carried.records, vendor_rows: carried.vendorRows, vendors_given: carried.given, completions: carried.completions } },
      });
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'operations_routine_created', description: `Created routine "${carried.created.name}" — split off "${existing.name}" on ${ask.day}${ask.reach === 'after' ? ', every day after with it' : ''}` },
        target: { table: 'operations_routines', id: carried.created.id },
        payload: { after: carried.created, metadata: { split_from: id, day: ask.day, reach: ask.reach, lines: carried.lines } },
      });
      return NextResponse.json({ routine: carried.routine, split: { day: ask.day, reach: ask.reach, routine: carried.created, lines: carried.lines, records: carried.records.length, vendor_rows: carried.vendorRows.length, vendors_given: carried.given.length, completions: carried.completions.length } });
    }

    // EDIT-03 (Alex, 2026-11-29) — HARD GATE 2: ENTITY moves the routine to another book (the header's paragraph). The book named is the
    // caller's, by id AND userId, else the defensive 404. The routine's own book: nothing moved, nothing logged. Another book: the move.
    if ('entity_id' in body) {
      const target = typeof body.entity_id === 'string'
        ? await prisma.entities.findFirst({ where: { id: body.entity_id, userId: user.id }, select: { id: true, entity_type: true } })
        : null;
      if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (target.id !== existing.entity_id) {
        if (Object.keys(body).some((key) => key !== 'entity_id' && key !== 'coa_code')) { // EDIT-04 (2026-11-29): the CATEGORY picked in the target book beside it — entity_id alone until then
          return NextResponse.json({ error: 'Validation', field: 'entity_id', message: ENTITY_MOVES_ALONE_WORDS }, { status: 400 });
        }
        const word = bookWordOf(target.entity_type);
        // EDIT-04 (2026-11-29): the plan's own book beside the target — its entity type reads the plan's codes (bookMove.ts planAccounts) — and the
        // CATEGORY picked in the target book, as sent.
        const source = await prisma.entities.findFirst({ where: { id: existing.entity_id, userId: user.id }, select: { entity_type: true } });
        if (!source) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        const picked = typeof body.coa_code === 'string' ? body.coa_code.trim() : null;
        // ONE transaction: the routine locked; every read, then the plan's every check (bookMove.ts), before the first write.
        const move = () => prisma.$transaction(async (tx) => {
          await lockRoutine(tx, id, user.id);
          const lines = await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true, coa_code: true, budget_amount: true }, orderBy: { step_order: 'asc' } });
          const lineIds = lines.map((l) => l.id);
          const linked = await tx.planned_item_links.count({ where: routineLinksWhere(user.id, id, lineIds) }); if ((await tx.operations_hosted_events.count({ where: { user_id: user.id, OR: [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])] } })) > 0) throw new MoveRefused(409, 'entity_id', hostedBookWords(BOOK_WORDS.personal)); // HOST-02 (2026-12-18): a plan that holds a hosted event — the routine's or any line's — keeps its book: refused by name before the move is planned, nothing read past it
          const coded = await tx.ledger_line_links.count({ where: { routine_id: id } });
          const scheduled = await tx.hub_scheduled_items.count({ where: { user_id: user.id, OR: [{ routine_id: id }, ...(lineIds.length > 0 ? [{ routine_step_id: { in: lineIds } }] : [])] } });
          const scenes = await tx.operations_content_scene_groups.count({ where: { user_id: user.id, routine_id: id } });
          const targetBook = await loadPlanBook(tx, user.id, target.id);
          if (!targetBook) throw new MoveRefused(404, 'entity_id', 'Not found');
          const held = await tx.operations_vendor_directory.findMany({ where: { user_id: user.id, entity_id: target.id }, select: { id: true, vendor_name: true } });
          const vendorRows = await tx.planned_item_vendors.findMany({
            where: { user_id: user.id, OR: [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])] },
            select: { id: true, routine_id: true, step_id: true, occurrence_at: true, items: true, vendor_id: true, vendor: { select: { id: true, vendor_name: true, instagram_tag: true } }, booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } } }, // VIA-01 (2026-11-30): and its booked via — matched in the target book as its vendor is
            orderBy: { created_at: 'asc' },
          });
          const plan = bookMove({ routine: existing, lines, vendorRows, source: { entityType: source.entity_type }, target: { word, book: targetBook, vendors: held }, picked, counts: { links: linked, coded, otherBook: scheduled + scenes } });
          if (!plan.ok) throw new MoveRefused(plan.status, plan.field, plan.words);
          // The writes, as the plan returns them: each vendor the target book lacks, added there first — its source's own name and tag.
          const added: { readonly key: string; readonly row: { id: string; vendor_name: string; instagram_tag: string | null; entity_id: string } }[] = [];
          for (const add of plan.adds) {
            const created = await tx.operations_vendor_directory.create({ data: { user_id: user.id, entity_id: target.id, vendor_name: add.source.vendor_name, instagram_tag: add.source.instagram_tag }, select: { id: true, vendor_name: true, instagram_tag: true, entity_id: true } });
            added.push({ key: add.key, row: created });
          }
          const addedId = new Map(added.map((a): [string, string] => [a.key, a.row.id]));
          const idOf = (t: (typeof plan.repoints)[number]['to']): string => { // VIA-01 (2026-11-30): a target — a vendor the book holds, or the one added under its key — for a row's vendor and its booked via alike
            if (t.kind === 'held') return t.vendorId;
            const made = addedId.get(t.key);
            if (made === undefined) throw new Error(`routines PATCH: the book move points a vendor row at "${t.key}", a vendor it did not add`);
            return made;
          }; const toOf = new Map(plan.repoints.map((r): [string, { readonly vendor: string; readonly via: string | null }] => [r.id, { vendor: idOf(r.to), via: r.via === null ? null : idOf(r.via.to) }]));
          // Each vendor row re-pointed — VIA-01 (2026-11-30): its vendor_id and its booked_via_id together, in its one write (vendor_id alone until then); its items and occurrence stay. A row the plan leaves names the target book's vendor already.
          const repointed: { readonly before: (typeof vendorRows)[number]; readonly after: { id: string; vendor_id: string; booked_via_id: string | null } }[] = [];
          for (const p of vendorRows) {
            const to = toOf.get(p.id);
            if (to === undefined) continue;
            const after = await tx.planned_item_vendors.update({ where: { id: p.id }, data: { vendor_id: to.vendor, booked_via_id: to.via } });
            repointed.push({ before: p, after });
          }
          // Every line's book, then the routine's — and, EDIT-04 (2026-11-29), beside the book, the plan's account in the new book (the money rule's
          // answer) on the routine and each line that carried it; a line that carried none, the book alone.
          const money = plan.money;
          const carried = new Set(money === null ? [] : money.lines);
          await tx.operations_routine_steps.updateMany({ where: { id: { in: plan.lines.filter((l) => !carried.has(l)) }, user_id: user.id }, data: { entity_id: target.id } });
          if (money !== null && money.lines.length > 0) await tx.operations_routine_steps.updateMany({ where: { id: { in: [...money.lines] }, user_id: user.id }, data: { entity_id: target.id, coa_code: money.coaCode } });
          const routine = await tx.operations_routines.update({ where: { id }, data: money !== null && money.routine ? { entity_id: target.id, coa_code: money.coaCode } : { entity_id: target.id } });
          return { routine, added: added.map((a) => a.row), repointed, lines: plan.lines.length, account: money === null ? null : { from: money.from, to: money.coaCode } };
        }, { timeout: 60000 });
        let moved: Awaited<ReturnType<typeof move>>;
        try {
          moved = await move();
        } catch (error) {
          if (error instanceof MoveRefused) return NextResponse.json({ error: error.status === 409 ? 'Conflict' : error.status === 404 ? 'Not found' : 'Validation', field: error.field, message: error.words }, { status: error.status });
          // The move's one create is the target book's copy of a vendor: the directory's unique key (user, book, name) is the one it can meet.
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            return NextResponse.json({ error: 'Conflict', field: 'entity_id', message: MOVE_VENDOR_RACE_WORDS(word) }, { status: 409 });
          }
          throw error;
        }
        // Audited after the commit, as this PATCH audits: the routine, each vendor added, each vendor row re-pointed.
        await writeAuditLog({
          actor: { user_id: user.id, email: userEmail, type: 'human_user' },
          action: { type: 'operations_routine_updated', description: `Moved routine "${existing.name}" to ${word}` },
          target: { table: 'operations_routines', id: moved.routine.id },
          payload: { before: existing, after: moved.routine, metadata: { book: { from: existing.entity_id, to: target.id }, lines_moved: moved.lines, account: moved.account } },
        });
        for (const v of moved.added) {
          await writeAuditLog({
            actor: { user_id: user.id, email: userEmail, type: 'human_user' },
            action: { type: 'operations_vendor_added', description: `Added vendor "${v.vendor_name}" to ${word} — moved there with routine "${existing.name}"` },
            target: { table: 'operations_vendor_directory', id: v.id },
            payload: { before: null, after: v, metadata: { entity_id: v.entity_id, routine_id: id, moved_with: 'operations_routine_updated' } },
          });
        }
        for (const r of moved.repointed) {
          await writeAuditLog({
            actor: { user_id: user.id, email: userEmail, type: 'human_user' },
            action: { type: 'operations_plan_vendor_set', description: `Moved the vendor of a row of routine "${existing.name}" to ${word}'s "${r.before.vendor.vendor_name}"` },
            target: { table: 'planned_item_vendors', id: r.after.id },
            payload: { before: r.before, after: r.after, metadata: { from: r.before.vendor_id, to: r.after.vendor_id, routine_id: id, moved_with: 'operations_routine_updated' } },
          });
        }
        return NextResponse.json({ routine: moved.routine, moved: { from: existing.entity_id, to: target.id, lines: moved.lines, vendor_rows: moved.repointed.length, vendors_added: moved.added.map((v) => v.vendor_name), account: moved.account } });
      }
      // The routine's own book: nothing moved, nothing logged. A body naming it and nothing else is answered as the routine stands; the rest of
      // a fuller body is read below, as before (the Expenses edit form sends its whole form, the book it cannot change among it).
      if (Object.keys(body).length === 1) return NextResponse.json({ routine: existing, rekeyed: null });
    }

    const data: Prisma.operations_routinesUpdateInput = {};
    let scheduleChanged = false;

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim().length === 0 || body.name.trim().length > 200) {
        return NextResponse.json(
          { error: 'Validation', field: 'name', message: 'required, max 200 chars' },
          { status: 400 }
        );
      }
      const trimmed = body.name.trim();
      if (trimmed !== existing.name) {
        // Pre-emptive uniqueness check.
        const dup = await prisma.operations_routines.findFirst({
          where: { user_id: user.id, name: trimmed, NOT: { id } },
        });
        if (dup) {
          return NextResponse.json(
            { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' },
            { status: 409 }
          );
        }
      }
      data.name = trimmed;
    }

    if (body.description !== undefined) {
      data.description = typeof body.description === 'string' && body.description.trim().length > 0
        ? body.description.trim()
        : null;
    }

    if (body.ideal_time_label !== undefined) {
      data.ideal_time_label = typeof body.ideal_time_label === 'string' && body.ideal_time_label.trim().length > 0
        ? body.ideal_time_label.trim()
        : null;
    }

    if (body.fail_threshold_minutes !== undefined) {
      const n = parseInt(String(body.fail_threshold_minutes), 10);
      if (!Number.isInteger(n) || n < 0) {
        return NextResponse.json(
          { error: 'Validation', field: 'fail_threshold_minutes', message: 'must be a non-negative integer' },
          { status: 400 }
        );
      }
      data.fail_threshold_minutes = n;
    }

    // ROLE-01: the role, by name; not sent → untouched.
    if (body.role !== undefined) {
      const role = roleInput(body.role);
      if (!role.ok) return NextResponse.json({ error: 'Validation', field: role.field, message: role.message }, { status: 400 });
      data.role = role.role;
    }

    // INTAKE-01: the per-occurrence budget and its account. Neither key sent → both
    // untouched. Either sent → the EFFECTIVE pair (the body's value, else the stored
    // one) is checked whole by the one rule (planMoney.ts) against the routine's book,
    // and both columns are written — the rule the place follows below.
    const sent = editedPlanMoney(body.budget_amount, body.coa_code, { amount: existing.budget_amount, account: existing.coa_code });
    if (sent !== null) {
      let book: PlanBook | null = null;
      if (carriesPlanMoney(sent)) {
        book = await loadPlanBook(prisma, user.id, existing.entity_id);
        if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      const money = planMoney(sent, book, 'routine', { amount: 'budget_amount', account: 'coa_code' });
      if ('error' in money) return NextResponse.json({ error: 'Validation', ...money.error }, { status: 400 });
      data.budget_amount = money.value.amount;
      data.coa_code = money.value.coaCode;
    }

    if (body.timezone !== undefined) {
      // ROUTINE-02a: one of Intl's zone names, matched without case, stored as the list spells it; else refused by name.
      const timezone = canonicalZone(body.timezone);
      if (timezone === null) {
        return NextResponse.json(
          { error: 'Validation', field: 'timezone', message: zoneNotListedWords(body.timezone) },
          { status: 400 }
        );
      }
      data.timezone = timezone;
      scheduleChanged = true;
    }

    let activationToggle: 'deactivated' | 'reactivated' | null = null;
    if (body.is_active !== undefined) {
      const incoming = Boolean(body.is_active);
      if (incoming !== existing.is_active) {
        activationToggle = incoming ? 'reactivated' : 'deactivated';
      }
      data.is_active = incoming;
    }

    // Date bounds: validate against the effective (post-patch) values so a
    // single-sided patch is checked against the stored counterpart.
    // ONEOFF-01: read BEFORE the cadence compile, because start_date is the
    // anchor every expansion is built on and the date a one-off is counted from.
    let effectiveStart = existing.start_date;
    let effectiveEnd = existing.end_date;
    if ('start_date' in body) {
      const r = parseDateOrNull(body.start_date, 'start_date');
      if (r.error) return r.error;
      effectiveStart = r.value;
      data.start_date = r.value;
      // The anchor moved, so every occurrence may have — recompute next_due_at.
      scheduleChanged = true;
    }
    if ('end_date' in body) {
      const r = parseDateOrNull(body.end_date, 'end_date');
      if (r.error) return r.error;
      effectiveEnd = r.value;
      data.end_date = r.value;
      // ROUTINE-02a: the end moved, so the next occurrence may have — or may no longer exist. Recompute.
      scheduleChanged = true;
    }
    if (effectiveStart && effectiveEnd && effectiveStart > effectiveEnd) {
      return NextResponse.json(
        { error: 'Validation', field: 'end_date', message: 'end_date must be on or after start_date' },
        { status: 400 }
      );
    }
    const effectiveStartStr = effectiveStart ? effectiveStart.toISOString().slice(0, 10) : '';
    // SHEET-03 (Alex, 2026-11-29 — HARD GATE 2): a booking's days — sent both or neither, each a day or null as end_date is read; covers_to after covers_from;
    // a one-off's alone (below, once the next rule is known — said too when this edit makes a covered one-off repeat without clearing both).
    let covered = existing.covers_from !== null;
    if ('covers_from' in body || 'covers_to' in body) {
      const from = parseDateOrNull(body.covers_from, 'covers_from');
      if (from.error) return from.error;
      const to = parseDateOrNull(body.covers_to, 'covers_to');
      if (to.error) return to.error;
      if (!('covers_from' in body) || !('covers_to' in body) || (from.value === null) !== (to.value === null)) {
        const field = !('covers_from' in body) || ('covers_to' in body && from.value === null) ? 'covers_from' : 'covers_to';
        return NextResponse.json({ error: 'Validation', field, message: COVERS_BOTH_WORDS }, { status: 400 });
      }
      if (from.value && to.value && to.value <= from.value) {
        return NextResponse.json({ error: 'Validation', field: 'covers_to', message: COVERS_ORDER_WORDS }, { status: 400 });
      }
      data.covers_from = from.value;
      data.covers_to = to.value;
      covered = from.value !== null;
    }

    // ALLDAY-01 (Alex, 2026-10-19): the EFFECTIVE role — the body's, else the stored one — decides the time.
    // A stored role outside the six is the database's error (the column is CHECKed), never read as a stop.
    const effectiveRole = roleInput(body.role !== undefined ? body.role : existing.role);
    if (!effectiveRole.ok) throw new Error(`routine ${id} carries role ${JSON.stringify(existing.role)} — not one of the six`);
    const storedRole = roleInput(existing.role);
    const wasAllDay = storedRole.ok && !isStop(storedRole.role);
    const allDay = allDayTimeInput(effectiveRole.role, body);
    if (!allDay.ok) return NextResponse.json({ error: 'Validation', field: allDay.field, message: allDay.message }, { status: 400 });

    // Time window: validate against effective (post-patch) values. ROUTINE-02b:
    // read BEFORE the cadence compile — the start time is the clock it derives.
    let effectiveStartTime = existing.start_time;
    let effectiveEndTime = existing.end_time;
    if (allDay.allDay) {
      // ALLDAY-01: an all-day routine has no window — none is read, and a stored one (a routine that was timed) is cleared with the row.
      effectiveStartTime = null;
      effectiveEndTime = null;
      data.start_time = null;
      data.end_time = null;
    } else {
      if ('start_time' in body) {
        const r = parseTimeOrNull(body.start_time, 'start_time');
        if (r.error) return r.error;
        if (r.value === null) return NextResponse.json({ error: 'Validation', field: 'start_time', message: START_TIME_REQUIRED_WORDS }, { status: 400 });
        effectiveStartTime = r.value;
        data.start_time = r.value;
      }
      if ('end_time' in body) {
        const r = parseTimeOrNull(body.end_time, 'end_time');
        if (r.error) return r.error;
        effectiveEndTime = r.value;
        data.end_time = r.value;
      }
      // ALLDAY-01: a routine leaving all day had no time — it needs its start time now, by name (its end with it, below).
      if (wasAllDay && effectiveStartTime === null) {
        return NextResponse.json({ error: 'Validation', field: 'start_time', message: START_TIME_REQUIRED_WORDS }, { status: 400 });
      }
    }
    // MOVE-01 (Alex, 2026-10-19): an end before the start ends the next day; only an empty window is refused.
    if (effectiveStartTime && effectiveEndTime && effectiveStartTime.getTime() === effectiveEndTime.getTime()) {
      return NextResponse.json(
        { error: 'Validation', field: 'end_time', message: EMPTY_WINDOW_WORDS },
        { status: 400 }
      );
    }
    // ALLDAY-01: an all-day routine's clock is ALL_DAY_CLOCK — the compile and the rewrite below see its words as the start time.
    const effectiveStartTimeStr = allDay.allDay ? allDay.start_time : effectiveStartTime ? effectiveStartTime.toISOString().slice(11, 16) : '';
    const effectiveClock = clockOfTime(effectiveStartTimeStr);

    // Recompile RRULE if any cadence-related field is supplied.
    const cadenceFieldsPresent =
      body.cadence_mode !== undefined ||
      body.weekly_byday !== undefined ||
      body.monthly_day_of_month !== undefined ||
      body.monthly_nth !== undefined ||
      body.monthly_weekday !== undefined ||
      body.custom_rrule !== undefined ||
      body.byhour !== undefined ||
      body.byminute !== undefined;

    if (cadenceFieldsPresent) {
      try {
        // ONEOFF-01: the compile sees the EFFECTIVE start_date, so a one-off
        // patched without re-sending its date still has one. ROUTINE-02b: and
        // the EFFECTIVE start time — the clock it derives.
        const compiled = compileFormToRRule({ ...body, start_date: effectiveStartStr, start_time: effectiveStartTimeStr } as RoutineForm);
        data.schedule_rrule = compiled;
        scheduleChanged = true;
      } catch (e) {
        return NextResponse.json(
          {
            error: 'Validation',
            field: 'schedule_rrule',
            message: e instanceof Error ? e.message : 'invalid cadence configuration',
          },
          { status: 400 }
        );
      }
    } else if (effectiveClock !== null && !sameClock(clockOfRule(existing.schedule_rrule), effectiveClock)) {
      // ROUTINE-02b: no cadence field sent, but the start time names a clock the rule does not — the rule follows the start time.
      data.schedule_rrule = withClock(existing.schedule_rrule, effectiveClock);
      scheduleChanged = true;
    }

    // ONEOFF-01: a one-off (COUNT=1) — whether it just became one or already was — needs its date. SHEET-02 (Alex, 2026-11-29 — HARD GATE 1): it may end on a
    // later day; its one occurrence is still its start, its window runs to end_date at end_time. An empty end is its start day; an end before its start is refused above.
    const nextRrule = (data.schedule_rrule as string | undefined) ?? existing.schedule_rrule;
    if (isOnceRRule(nextRrule)) {
      if (!effectiveStart) {
        return NextResponse.json(
          { error: 'Validation', field: 'start_date', message: 'a one-off needs its date — it cannot be cleared while the cadence is once' },
          { status: 400 }
        );
      }
      // SHEET-02 (2026-11-29): a later end stands — "a one-off ends on the day it happens — leave end_date empty or equal to start_date" was refused here, and every one-off's end set to its start, until then.
      if (effectiveEnd === null) {
        data.end_date = effectiveStart;
        effectiveEnd = effectiveStart;
      }
    }
    // SHEET-03 (2026-11-29): a booking's days are a one-off's — a covered one-off this edit makes repeat keeps none.
    if (!isOnceRRule(nextRrule) && covered) {
      return NextResponse.json({ error: 'Validation', field: 'covers_from', message: COVERS_ONE_OFF_WORDS }, { status: 400 });
    }
    // ROUTINE-02b: the end time is the window — required with the start time when either is sent; a one-off's window is its day.
    if (('start_time' in body || 'end_time' in body) && effectiveStartTime !== null && effectiveEndTime === null && !isOnceRRule(nextRrule)) {
      return NextResponse.json({ error: 'Validation', field: 'end_time', message: END_TIME_REQUIRED_WORDS }, { status: 400 });
    }

    // ONEOFF-01: the place. Any of the three sent → the effective triple is
    // validated whole (the pair is all-or-nothing) and all three are written.
    if ('location' in body || 'latitude' in body || 'longitude' in body) {
      const place = parsePlaceInput({
        location: 'location' in body ? body.location : existing.location,
        latitude: 'latitude' in body ? body.latitude : existing.latitude != null ? Number(existing.latitude) : null,
        longitude: 'longitude' in body ? body.longitude : existing.longitude != null ? Number(existing.longitude) : null,
      });
      if ('error' in place) return NextResponse.json({ error: 'Validation', ...place.error }, { status: 400 });
      data.location = place.value.location;
      data.latitude = place.value.latitude;
      data.longitude = place.value.longitude;
    }

    // COALEVELS-01 (Alex, 2026-11-27): the stop's Location. Sent → read by the one rule (locationClass.ts readLocationClass)
    // and written — null clears it; not sent → untouched.
    if ('location_class' in body) {
      const locationClass = readLocationClass(body.location_class);
      if (!locationClass.ok) return NextResponse.json({ error: 'Validation', field: 'location_class', message: locationClass.words }, { status: 400 });
      data.location_class = locationClass.value;
    }
    if ('place' in body) { const rowPlace = readPlace(body.place); if (!rowPlace.ok) return NextResponse.json({ error: 'Validation', field: 'place', message: rowPlace.message }, { status: 400 }); data.place = rowPlace.place; } // ROWPLACE-01 (Alex, 2026-11-30): the row's CITY · REGION · COUNTRY — sent → read by the one place rule (stay.ts readPlace) and written, null or blank clearing it; not sent → untouched. On the blank line that stood here, so no line below moves (:945, the registry's cite)
    // If cadence/timezone/anchor/end changed, recompute next_due_at — anchored on
    // the effective start_date (ONEOFF-01: the one mechanism) and bounded by the
    // effective end_date (ROUTINE-02a): null once nothing remains before the end.
    if (scheduleChanged) {
      const nextTz = (data.timezone as string | undefined) ?? existing.timezone;
      try {
        const upcoming = expandForward(nextRrule, nextTz, new Date(), 1, existing.removed_days, scheduleAnchor(effectiveStart), effectiveEnd); // ROW-01 (2026-11-29): the plan's removed_days — none is its next
        data.next_due_at = upcoming[0] ?? null;
      } catch (e) {
        console.error('[Routine PATCH] next_due_at recompute failed', e);
      }
    }

    // ROUTINE-02b: HISTORY FOLLOWS THE TIME. When the clock or the zone changes, the rows keyed to the old
    // instants move with it, in ONE transaction with the routine's row — or the whole edit is refused by name.
    const nextTz = (data.timezone as string | undefined) ?? existing.timezone;
    const clockMoved = !sameClock(clockOfRule(existing.schedule_rrule), clockOfRule(nextRrule)) && clockOfRule(nextRrule) !== null;
    // A stored name that differs only by case names the same zone (ROUTINE-02a): no move.
    const zoneMoved = canonicalZone(existing.timezone) !== canonicalZone(nextTz);
    // EDIT-02 (Alex, 2026-11-28) — HARD GATE 1: a one-off's date. A one-off staying a one-off whose start date moves strands its record, its vendor
    // rows and its links on the old day; they move with it, to the moved one-off's one occurrence (routineRekey.ts rekeyOneOffDate), in this same block —
    // the same transaction, the same proof that every target is empty, the same writes — or the whole edit is refused by name, on start_date.
    const startDayOf = (d: Date | null): number | null => (d === null ? null : d.getTime());
    const dateMoved = isOnceRRule(existing.schedule_rrule) && isOnceRRule(nextRrule) && startDayOf(effectiveStart) !== startDayOf(existing.start_date);
    let routine: Prisma.operations_routinesGetPayload<Record<string, never>>;
    let rekeyed: RekeyCounts | null = null;
    let movedRecords: { readonly before: StopRecordRow; readonly after: StopRecordRow }[] = [];
    if (clockMoved || zoneMoved || dateMoved) {
      const before: RekeySchedule = { timezone: existing.timezone, schedule_rrule: existing.schedule_rrule, start_date: existing.start_date, end_date: existing.end_date, removed_days: existing.removed_days };
      const after: RekeySchedule = { timezone: nextTz, schedule_rrule: nextRrule, start_date: effectiveStart, end_date: effectiveEnd, removed_days: existing.removed_days }; // ROW-01 (2026-11-29): the plan's removed days, on both sides — an edit here never changes them
      try {
        const outcome = await prisma.$transaction(async (tx) => {
          await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now); // HOST-03b (2026-12-18): the plan's upcoming hosted events that are on a row today — read after the lock and before any write, on this line so no line the registry cites moves
          // The routine's plans: itself and every line it has had — archived lines' rows are history too.
          const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })).map((s) => s.id);
          const planOr = [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])];
          const linkOr = [{ target_kind: 'routine', target_id: id }, ...(lineIds.length > 0 ? [{ target_kind: 'routine_line', target_id: { in: lineIds } }] : [])];
          const completions = await tx.operations_routine_completions.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true, expected_at: true } });
          const records = await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: planOr } });
          const vendors = await tx.planned_item_vendors.findMany({ where: { user_id: user.id, occurrence_at: { not: null }, OR: planOr }, select: { id: true, routine_id: true, step_id: true, occurrence_at: true } });
          const links = await tx.planned_item_links.findMany({ where: { user_id: user.id, target_instant: { not: null }, OR: linkOr }, select: { id: true, target_instant: true, journal_entry_id: true, target_kind: true, target_id: true, share_cents: true } }); const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr }, select: { id: true, routine_id: true, step_id: true, occurrence_at: true, rsvp_by: true } }); // HOST-02 (2026-12-18): the plan's hosted events, the caller's — the fifth table keyed to its occurrences — read beside its links, on this line so no line the registry cites moves
          const instants = [
            ...completions.map((c) => c.expected_at),
            ...records.map((r) => r.occurrence_at),
            ...vendors.map((v) => v.occurrence_at as Date),
            ...links.map((l) => l.target_instant as Date), ...hosted.map((h) => h.occurrence_at), // HOST-02 (2026-12-18): and its hosted events' instants
          ];
          const plan = dateMoved ? rekeyOneOffDate(before, after, instants) : rekeyPlan(before, after, instants, now);
          if (!plan.ok) throw new RekeyRefused(plan.status, plan.message);
          const toOf = new Map(plan.moves.map((m) => [m.from.getTime(), m.to]));
          const targets = plan.moves.map((m) => m.to);
          const planKey = (r: { routine_id: string | null; step_id: string | null }, at: Date) => `${r.routine_id ?? ''}|${r.step_id ?? ''}|${at.getTime()}`;
          if (targets.length > 0) {
            // Every target proven empty, per table and per plan, BEFORE any write; the partial unique indexes are the backstop for a race.
            const takenCompletions = new Set((await tx.operations_routine_completions.findMany({ where: { routine_id: id, expected_at: { in: targets } }, select: { expected_at: true } })).map((c) => c.expected_at.getTime()));
            for (const c of completions) { const to = toOf.get(c.expected_at.getTime()); if (to && takenCompletions.has(to.getTime())) throw new RekeyRefused(409, occupiedWords('completions', to, nextTz)); }
            const takenRecords = new Set((await tx.operations_stop_records.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: targets } }, select: { routine_id: true, step_id: true, occurrence_at: true } })).map((r) => planKey(r, r.occurrence_at)));
            for (const r of records) { const to = toOf.get(r.occurrence_at.getTime()); if (to && takenRecords.has(planKey(r, to))) throw new RekeyRefused(409, occupiedWords('stop_records', to, nextTz)); }
            const takenVendors = new Set((await tx.planned_item_vendors.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: targets } }, select: { routine_id: true, step_id: true, occurrence_at: true } })).map((v) => planKey(v, v.occurrence_at as Date)));
            for (const v of vendors) { const to = toOf.get((v.occurrence_at as Date).getTime()); if (to && takenVendors.has(planKey(v, to))) throw new RekeyRefused(409, occupiedWords('plan_vendors', to, nextTz)); }
            const shareKey = (l: { journal_entry_id: string; target_kind: string; target_id: string }, at: Date) => `${l.journal_entry_id}|${l.target_kind}|${l.target_id}|${at.getTime()}`; const takenShares = new Set((await tx.planned_item_links.findMany({ where: { user_id: user.id, OR: linkOr, share_cents: { not: null }, target_instant: { in: targets } }, select: { journal_entry_id: true, target_kind: true, target_id: true, target_instant: true } })).map((l) => shareKey(l, l.target_instant as Date))); for (const l of links) { const to = toOf.get((l.target_instant as Date).getTime()); if (to && l.share_cents !== null && takenShares.has(shareKey(l, to))) throw new RekeyRefused(409, occupiedWords('plan_links', to, nextTz)); } const takenHosted = new Set((await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: targets } }, select: { routine_id: true, step_id: true, occurrence_at: true } })).map((h) => planKey(h, h.occurrence_at))); for (const h of hosted) { const to = toOf.get(h.occurrence_at.getTime()); if (to && takenHosted.has(planKey(h, to))) throw new RekeyRefused(409, occupiedWords('hosted_events', to, nextTz)); if (to && h.rsvp_by !== null && h.rsvp_by.getTime() > to.getTime()) throw new RekeyRefused(409, `cannot move the routine's history: ${movedBeforeCutoffWords(h.rsvp_by, to)}`); } // SPLIT-01 (2026-12-08): a share is one per posting per occurrence (the migration's planned_item_links_one_share_per_occurrence), so a posting shared across two occurrences of one plan could land one share on the other's instant — the plan's shares at the targets are read, each keyed by posting, kind, id and instant, and a moving share whose new key is taken is refused by name; a whole link is one per posting, never keyed by its instant — nothing to prove for it. Until then: "A plan link is keyed by its posting (journal_entry_id unique), never by the instant — many postings may link one occurrence; nothing to prove." · HOST-02 (2026-12-18): and the hosted events — one per plan per occurrence (the table's two partial unique indexes): a target another hosted event of that plan already holds is refused by name, and so is a moved event whose time to answer by would fall after its new instant (the table's CHECK operations_hosted_events_rsvp_by_not_after_start would refuse the write; it is refused in words first) — both before any write
          }
          const counts = { completions: 0, stop_records: 0, plan_vendors: 0, plan_links: 0, hosted_events: 0 }; // HOST-02 (2026-12-18): and the hosted events moved — four counts until then
          const moved: { readonly before: StopRecordRow; readonly after: StopRecordRow }[] = [];
          // The completions through their one writer (TASKS-ONE-02: routineCompletion.ts).
          counts.completions = await moveCompletions(tx, { userId: user.id, routineId: id, to: toOf });
          for (const r of records) { const to = toOf.get(r.occurrence_at.getTime()); if (to) { const afterRow = await tx.operations_stop_records.update({ where: { id: r.id }, data: { occurrence_at: to } }); moved.push({ before: stopRecordRowOf(r), after: stopRecordRowOf(afterRow) }); counts.stop_records += 1; } }
          for (const v of vendors) { const to = toOf.get((v.occurrence_at as Date).getTime()); if (to) { await tx.planned_item_vendors.update({ where: { id: v.id }, data: { occurrence_at: to } }); counts.plan_vendors += 1; } }
          for (const l of links) { const to = toOf.get((l.target_instant as Date).getTime()); if (to) { await tx.planned_item_links.update({ where: { id: l.id }, data: { target_instant: to } }); counts.plan_links += 1; } } for (const h of hosted) { const to = toOf.get(h.occurrence_at.getTime()); if (to) { await tx.operations_hosted_events.update({ where: { id: h.id, user_id: user.id }, data: { occurrence_at: to } }); counts.hosted_events += 1; } } // HOST-02 (2026-12-18): each hosted event on the old clock moves to its new instant, by its id and the caller, and is counted; one not on the old clock stays where it is
          const row = await tx.operations_routines.update({ where: { id }, data }); await keepHostedRows(tx, user.id, id, hostHeld); // HOST-03b (2026-12-18): each of them still on a row — read where the rekey left it, on the plan as it now is — or the whole edit rolls back
          return { routine: row, counts: { days: plan.moves.length, ...counts, not_on_old_clock: plan.notOnOldClock.length } satisfies RekeyCounts, moved };
        }, { timeout: 60000 });
        routine = outcome.routine;
        rekeyed = outcome.counts;
        movedRecords = outcome.moved;
      } catch (error) {
        if (error instanceof RekeyRefused) {
          return NextResponse.json({ error: error.status === 409 ? 'Conflict' : 'Validation', field: dateMoved ? 'start_date' : 'start_time', message: error.message }, { status: error.status });
        } if (error instanceof StopKeepRefused) return NextResponse.json({ error: 'Conflict', field: error.field, message: error.words }, { status: 409 }); // HOST-03b (2026-12-18): an upcoming hosted event would lose its row — refused by name, in the rule's own field; nothing is written
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          return NextResponse.json({ error: 'Conflict', field: dateMoved ? 'start_date' : 'start_time', message: "cannot move the routine's history: a row already sits at a target instant (written while this edit ran) — try again" }, { status: 409 });
        }
        throw error;
      }
    } else {
      try { routine = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now); const row = await tx.operations_routines.update({ // HOST-03b (2026-12-18): the edit's own update, in ONE transaction — the routine's row held first, then the upcoming hosted events that are on a row read, then the same update on the transaction's client (said in full on :873)
        where: { id },
        data,
      }); await keepHostedRows(tx, user.id, id, hostHeld); return row; }, { timeout: 60000 }); } catch (error) { if (error instanceof StopKeepRefused) return NextResponse.json({ error: 'Conflict', field: error.field, message: error.words }, { status: 409 }); throw error; } // HOST-03b (2026-12-18): every edit that reaches here runs in ONE transaction — the routine's row held, the upcoming hosted events on a row read, the same update on the transaction's client, each of them still on a row or the edit rolls back and is refused by name — joined to the lines that stood so no line the registry cites moves
    }

    let actionType: 'operations_routine_deactivated' | 'operations_routine_updated';
    let description: string;
    if (activationToggle === 'deactivated') {
      actionType = 'operations_routine_deactivated';
      description = `Deactivated routine "${existing.name}"`;
    } else {
      // activationToggle === 'reactivated' OR no toggle: both audit as _updated
      // in v0 (no _reactivated enum exists; future PR can add one for the
      // priority engine to discriminate).
      actionType = 'operations_routine_updated';
      description = activationToggle === 'reactivated'
        ? `Reactivated routine "${existing.name}"`
        : `Updated routine "${existing.name}"`;
    }

    await writeAuditLog({
      actor: {
        user_id: user.id,
        email: userEmail,
        type: 'human_user',
      },
      action: { type: actionType, description },
      target: {
        table: 'operations_routines',
        id: routine.id,
      },
      payload: {
        before: existing,
        after: routine,
        metadata: {
          schedule_changed: scheduleChanged,
          activation_toggle: activationToggle,
        },
      },
    });

    // ROUTINE-02b: the move, once — the counts per table, the rule and zone before → after — then each record's own precedent.
    if (rekeyed !== null) {
      const fromClock = clockOfRule(existing.schedule_rrule);
      const toClock = clockOfRule(routine.schedule_rrule);
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: {
          type: 'operations_routine_rekeyed',
          description: rekeyedWords(existing.name, fromClock === null ? 'no clock' : clockWords(fromClock), toClock === null ? 'no clock' : clockWords(toClock), existing.timezone, routine.timezone, rekeyed),
        },
        target: { table: 'operations_routines', id: routine.id },
        payload: {
          before: { schedule_rrule: existing.schedule_rrule, timezone: existing.timezone },
          after: { schedule_rrule: routine.schedule_rrule, timezone: routine.timezone },
          metadata: { ...rekeyed },
        },
      });
      for (const m of movedRecords) {
        await writeAuditLog({
          actor: { user_id: user.id, email: userEmail, type: 'human_user' },
          action: { type: 'operations_stop_moved', description: movedWords(m.before, m.before.occurrence_at, m.after.occurrence_at) },
          target: { table: 'operations_stop_records', id: m.before.id },
          payload: { before: m.before, after: m.after, metadata: { from: m.before.occurrence_at, to: m.after.occurrence_at, routine_id: routine.id, moved_with: 'operations_routine_rekeyed' } },
        });
      }
    }

    return NextResponse.json({ routine, rekeyed });
  } catch (error) {
    return failClosedResponse('Routine PATCH', 'Failed to update routine', error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { id } = await params;
    const existing = await loadAuthorizedRoutine(id, user.id);
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // LINK-LAW-01 (ruling D): the links the routine and its lines hold — every line, active or archived (the delete cascades them all) —
    // counted inside the transaction that deletes; any held refuses the delete by name, and nothing is written.
    // EDIT-02 (Alex, 2026-11-28): and the Books lines coded to the routine — ledger_line_links.routine_id is ON DELETE RESTRICT (migration
    // 20260722000000_dim_links_vendor), so a delete under one failed in the generic words: counted in the same transaction, after the links
    // and before the delete; any coded refuses 409 by name, and nothing is written. The table carries no user column — the routine is the
    // caller's (loadAuthorizedRoutine above, by id AND user_id), and the count is of that routine's rows alone.
    let coded = 0; const now = new Date(); let hostedUpcoming = 0; let hostedTaken: (HostedEventRow & { readonly guest_rows: number })[] = []; // HOST-03b (2026-12-18): the clock, read once before the transaction; the upcoming hosted events on a row, and the events the delete takes — carried out of it as `coded` is
    const linked = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id); // HOST-03b (2026-12-18): the routine's row held first, for the rest of the transaction
      const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })).map((s) => s.id);
      const held = await tx.planned_item_links.count({ where: routineLinksWhere(user.id, id, lineIds) });
      if (held > 0) return held;
      coded = await tx.ledger_line_links.count({ where: { routine_id: id } });
      if (coded > 0) return 0; hostedUpcoming = (await hostedRowsHeld(tx, user.id, id, now)).length; if (hostedUpcoming > 0) return 0; hostedTaken = (await planHostedEvents(tx, user.id, id)).map((e) => ({ ...hostedEventRowOf(e), guest_rows: e._count.guests })); // HOST-03b (2026-12-18): a plan with an upcoming hosted event on a row is not deleted; else its events — every one, read before the delete that cascades them — for the audit
      await tx.operations_routines.delete({ where: { id } });
      return 0;
    });
    if (linked > 0) return NextResponse.json({ error: routineHoldsLinksWords(linked) }, { status: 409 });
    if (coded > 0) return NextResponse.json({ error: ROUTINE_CODED_ON_BOOKS_WORDS(coded) }, { status: 409 }); if (hostedUpcoming > 0) return NextResponse.json({ error: upcomingHostedWords(hostedUpcoming) }, { status: 409 }); // HOST-03b (2026-12-18): refused by name, in this handler's own shape; nothing is deleted

    await writeAuditLog({
      actor: {
        user_id: user.id,
        email: userEmail,
        type: 'human_user',
      },
      action: {
        type: 'operations_routine_deleted',
        description: `Deleted routine "${existing.name}"`,
      },
      target: {
        table: 'operations_routines',
        id: existing.id,
      },
      payload: {
        before: existing,
        metadata: {
          cascade_note: 'operations_routine_completions cascade-deleted via FK; the hosted events of the plan, and the rows of their guests, cascade-deleted via FK too — each event listed in hosted_events', hosted_events: hostedTaken, // HOST-03b (2026-12-18): each hosted event the delete took, as a route answers one, with the count of its guests' rows that went with it — an empty list when there were none
        },
      },
    });

    return NextResponse.json({ deleted: true, id: existing.id });
  } catch (error) {
    return failClosedResponse('Routine DELETE', 'Failed to delete routine', error);
  }
}
