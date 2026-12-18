/**
 * /api/operations/routines/steps/[stepId]
 *
 * PATCH  — update a routine step. Mutable: step_order, time_of_day, activity,
 *          sub_activity, location, duration_minutes, notes, and (LINES-01)
 *          budget_amount, coa_code, and (ITEMS-01, 2026-12-01) items — the line's own planned items, refused while a vendor row of it keeps its own. Immutable:
 *          id, routine_id, user_id, entity_id, created_by, created_at.
 *          Reordering is a step_order PATCH (audits as _updated).
 * DELETE — OPS-CE-1: NON-DESTRUCTIVE. Soft-deletes (is_active=false) instead
 *          of hard-deleting, so the step's content_scene row and every logged
 *          take (answer) survive. Active routine/grid views filter is_active.
 *          The full row is still captured in the audit payload_before.
 *          LINK-LAW-01 (Alex, 2026-10-28, ruling D): refused 409 by name while
 *          the line holds links in Books (linkHold.ts lineHoldsLinksWords).
 *
 * HOST-03b (Alex, 2026-12-18): AN UPCOMING HOSTED EVENT KEEPS ITS ROW. The PATCH's update runs in ONE
 * transaction — the routine's row held first (lockRoutine), the plan's upcoming hosted events that are on a
 * row read (hostKeep.ts hostedRowsHeld), the same update on the transaction's client, then each of them still
 * on a row (keepHostedRows) or the edit rolls back, refused 409 by name. The archive asks the same question
 * BEFORE its write, in one transaction that writes nothing: the plan read WITHOUT this line.
 *
 * Both scope by user_id (denormalized on the step row) with defensive 404.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { isValidUuid } from '@/lib/operations/parseUuid';
import { parseTimeOrNull } from '@/lib/operations/parseTime';
// ONEOFF-01: the LINES-01 amount rule lives in one leaf now — this writer, its
// sibling and the create route (which writes lines with the routine) read it.
// INTAKE-01: it reaches the line's money through planMoney.ts, with the account.
import { lineActivityInput, lineMinutesInput, trimNullable } from '@/lib/operations/routineInput'; // ROW-02 (2026-11-30): and the line's activity and minutes rules, moved there word for word
import { carriesPlanMoney, editedPlanMoney, planMoney, type PlanBook } from '@/lib/operations/planMoney';
import { loadPlanBook } from '@/lib/operations/loadPlanBook';
import { loadAuthorizedRoutineStep } from '@/lib/operations/loadAuthorizedRoutineStep';
import { lineHoldsLinksWords } from '@/lib/operations/linkHold';
import { lockRoutine } from '@/lib/operations/routineCompletion';
import { StopKeepRefused, hostedRowsHeld, keepHostedRows } from '@/lib/operations/hostKeep'; // HOST-03b (2026-12-18): an upcoming hosted event keeps its row — the read before the write, the keep after it
import { ITEMS_HELD_BY_DAYS_WORDS, lineItemsHeldOf, readPlannedItems } from '@/lib/operations/planVendor'; // ITEMS-01 (2026-12-01): a line's own ITEMS — their rule, its refusal's words, the trigger's count


export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ stepId: string }> }
) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { stepId } = await params;
    if (!isValidUuid(stepId)) {
      return NextResponse.json(
        { error: 'Validation', field: 'stepId', message: 'Invalid UUID format' },
        { status: 400 }
      );
    }

    const existing = await loadAuthorizedRoutineStep(stepId, user.id);
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await request.json();
    const data: Prisma.operations_routine_stepsUpdateInput = {};

    // ROW-02 (Alex, 2026-11-30): the activity's rule lives in routineInput.ts (lineActivityInput) — its words and order as they stood here; the routines PATCH's split reads it too.
    if (body.activity !== undefined) {
      const a = lineActivityInput(body.activity);
      if ('error' in a) return NextResponse.json({ error: 'Validation', ...a.error }, { status: 400 });
      data.activity = a.value;
    }

    if (body.sub_activity !== undefined) {
      const s = trimNullable(body.sub_activity);
      if (s && s.length > 200) {
        return NextResponse.json(
          { error: 'Validation', field: 'sub_activity', message: 'sub_activity exceeds 200 characters' },
          { status: 400 }
        );
      }
      data.sub_activity = s;
    }

    if (body.location !== undefined) {
      const l = trimNullable(body.location);
      if (l && l.length > 200) {
        return NextResponse.json(
          { error: 'Validation', field: 'location', message: 'location exceeds 200 characters' },
          { status: 400 }
        );
      }
      data.location = l;
    }

    if (body.notes !== undefined) {
      data.notes = trimNullable(body.notes);
    }

    // ITEMS-01 (Alex, 2026-12-01): THE LINE'S OWN ITEMS — the same on every day of its plan. Read by the planned-items rule (planVendor.ts
    // readPlannedItems): a text sets them, null or '' clears them, absent keeps them. A line given ITEMS while a vendor row of it keeps its own is
    // refused by name before any write — one read of the line's vendor rows; never both (the migration's line trigger holds it, and its tag, a
    // race, is answered 409 in the same words below).
    if (body.items !== undefined) {
      const items = readPlannedItems(body.items);
      if (!items.ok) return NextResponse.json({ error: 'Validation', field: 'items', message: items.message }, { status: 400 });
      if (items.items !== null) {
        const held = await prisma.planned_item_vendors.count({ where: { user_id: user.id, step_id: stepId, items: { not: null } } });
        if (held > 0) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });
      }
      data.items = items.items;
    }

    // ROW-02 (2026-11-30): the minutes' rule lives in routineInput.ts (lineMinutesInput) — null or '' clears; else a non-negative integer, in its words.
    if (body.duration_minutes !== undefined) {
      const m = lineMinutesInput(body.duration_minutes);
      if ('error' in m) return NextResponse.json({ error: 'Validation', ...m.error }, { status: 400 });
      data.duration_minutes = m.value;
    }

    if (body.step_order !== undefined) {
      const n = Number(body.step_order);
      if (!Number.isInteger(n) || n < 0) {
        return NextResponse.json(
          { error: 'Validation', field: 'step_order', message: 'must be a non-negative integer' },
          { status: 400 }
        );
      }
      data.step_order = n;
    }

    if (body.time_of_day !== undefined) {
      const timeResult = parseTimeOrNull(body.time_of_day, 'time_of_day');
      if (timeResult.error) return timeResult.error;
      data.time_of_day = timeResult.value;
    }

    // LINES-01: the line's cost and category. INTAKE-01: neither key sent → both
    // untouched. Either sent → the EFFECTIVE pair (the body's value, else the stored
    // one) is checked whole by the one rule (planMoney.ts) against the routine's book,
    // and both columns are written. The line's entity_id IS its routine's: both line
    // writers copy it from the routine (routines/route.ts, [id]/steps/route.ts) and
    // the routine's entity never changes after creation.
    const sent = editedPlanMoney(body.budget_amount, body.coa_code, { amount: existing.budget_amount, account: existing.coa_code });
    if (sent !== null) {
      let book: PlanBook | null = null;
      if (carriesPlanMoney(sent)) {
        book = await loadPlanBook(prisma, user.id, existing.entity_id);
        if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      const money = planMoney(sent, book, 'line', { amount: 'budget_amount', account: 'coa_code' }); // PASTE-03 (2026-11-28): a LINE's own column — its account may stand with no amount ('routine' until then)
      if ('error' in money) return NextResponse.json({ error: 'Validation', ...money.error }, { status: 400 });
      data.budget_amount = money.value.amount;
      data.coa_code = money.value.coaCode;
    }

    // HOST-03b (Alex, 2026-12-18): ONE transaction — the routine's row held first, the plan's upcoming hosted events that are on a row
    // read, the SAME update on the transaction's client, then each of them still on a row; one that would lose its row is thrown as
    // StopKeepRefused, the update rolls back, and the catch below answers it by name. The clock is read once, before the transaction.
    const now = new Date();
    const step = await prisma.$transaction(async (tx) => {
      await lockRoutine(tx, existing.routine_id, user.id);
      const hostHeld = await hostedRowsHeld(tx, user.id, existing.routine_id, now);
      const row = await tx.operations_routine_steps.update({
        where: { id: stepId },
        data,
      });
      await keepHostedRows(tx, user.id, existing.routine_id, hostHeld);
      return row;
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: {
        type: 'operations_routine_step_updated',
        description: `Updated routine step "${step.activity}"`,
      },
      target: { table: 'operations_routine_steps', id: step.id },
      payload: {
        before: existing,
        after: step,
        metadata: { routine_id: existing.routine_id },
      },
    });

    return NextResponse.json({ step });
  } catch (error) {
    // ITEMS-01 (2026-12-01): the line trigger's refusal — a vendor row of this line took ITEMS at the same moment — answered 409 in the same words.
    const held = lineItemsHeldOf(error);
    if (held !== null) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });
    // HOST-03b (2026-12-18): an upcoming hosted event would lose its row — refused by name, in the rule's own field; the transaction rolled back and nothing is written.
    if (error instanceof StopKeepRefused) return NextResponse.json({ error: 'Conflict', field: error.field, message: error.words }, { status: 409 });
    return failClosedResponse('Routine Step PATCH', 'Failed to update routine step', error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ stepId: string }> }
) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { stepId } = await params;
    if (!isValidUuid(stepId)) {
      return NextResponse.json(
        { error: 'Validation', field: 'stepId', message: 'Invalid UUID format' },
        { status: 400 }
      );
    }

    const existing = await loadAuthorizedRoutineStep(stepId, user.id);
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // LINK-LAW-01 (Alex, 2026-10-28, ruling D): a line that holds links in Books is not archived — archiving drops it from
    // ROUTINE EXPENSES' plans, and its links with it. Refused by name (linkHold.ts); the routine's deactivate is the way.
    const linked = await prisma.planned_item_links.count({ where: { user_id: user.id, target_kind: 'routine_line', target_id: stepId } });
    if (linked > 0) return NextResponse.json({ error: lineHoldsLinksWords(linked) }, { status: 409 });

    // HOST-03b (Alex, 2026-12-18): AN UPCOMING HOSTED EVENT KEEPS ITS ROW — asked before the archive's write, in ONE transaction that
    // writes nothing: the routine's row held, the plan's upcoming hosted events that are on a row read, then the plan read WITHOUT this
    // line. One that would lose its row is thrown as StopKeepRefused and answered by name in the catch below, in this handler's own
    // shape; nothing is written. The clock is read once, before the transaction.
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await lockRoutine(tx, existing.routine_id, user.id);
      const hostHeld = await hostedRowsHeld(tx, user.id, existing.routine_id, now);
      await keepHostedRows(tx, user.id, existing.routine_id, hostHeld, stepId);
    });

    // OPS-CE-1: ARCHIVE, do NOT hard-delete. A hard delete would CASCADE through
    // operations_content_scenes (routine_step_id, onDelete: Cascade) into
    // operations_content_takes (scene_id, onDelete: Cascade) — wiping every
    // logged answer. Soft-deleting preserves the scene-row + all takes; active
    // views filter is_active=true so the step disappears from the routine while
    // its history stays queryable (the evolution loop's append/preserve rule).
    const archived = await prisma.operations_routine_steps.update({
      where: { id: stepId },
      data: { is_active: false },
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: {
        type: 'operations_routine_step_deleted',
        description: `Archived (soft-deleted) routine step "${existing.activity}" — scene-row and logged takes preserved`,
      },
      target: { table: 'operations_routine_steps', id: existing.id },
      payload: {
        before: existing,
        after: archived,
        metadata: { routine_id: existing.routine_id, soft_delete: true },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    // HOST-03b (2026-12-18): an upcoming hosted event would lose its row — refused by name before the archive's write; nothing is written.
    if (error instanceof StopKeepRefused) return NextResponse.json({ error: error.words }, { status: 409 });
    return failClosedResponse('Routine Step DELETE', 'Failed to delete routine step', error);
  }
}
