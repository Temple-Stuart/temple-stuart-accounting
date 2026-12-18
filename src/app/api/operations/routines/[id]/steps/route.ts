/**
 * POST /api/operations/routines/[id]/steps
 *
 * Creates an ordered sub-step on a routine. LINES-01: the step may carry its
 * own budget_amount and coa_code — the line's cost and category. user_id and entity_id are
 * inherited from the parent routine (server-derived, client values ignored).
 * step_order is server-computed as max+1 within the routine (α-1 race-
 * acceptance: concurrent creates can collide, resolvable via PATCH).
 *
 * Audits operations_routine_step_created.
 *
 * HOST-03b (Alex, 2026-12-18): AN UPCOMING HOSTED EVENT KEEPS ITS ROW. The create runs in ONE transaction —
 * the routine's row held first (lockRoutine), the plan's upcoming hosted events that are on a row read
 * (hostKeep.ts hostedRowsHeld), the same create on the transaction's client, then each of them still on a row
 * (keepHostedRows) or the line is not created, refused 409 by name.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { isValidUuid } from '@/lib/operations/parseUuid';
import { parseTimeOrNull } from '@/lib/operations/parseTime';
// ONEOFF-01: the LINES-01 amount rule lives in one leaf now — this writer, its
// sibling and the create route (which writes lines with the routine) read it.
// INTAKE-01: it reaches the line's money through planMoney.ts, with the account.
import { trimNullable } from '@/lib/operations/routineInput';
import { carriesPlanMoney, planMoney, type PlanBook } from '@/lib/operations/planMoney';
import { loadPlanBook } from '@/lib/operations/loadPlanBook';
import { lockRoutine } from '@/lib/operations/routineCompletion';
import { StopKeepRefused, hostedRowsHeld, keepHostedRows } from '@/lib/operations/hostKeep'; // HOST-03b (2026-12-18): an upcoming hosted event keeps its row — the read before the write, the keep after it


export async function POST(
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
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { error: 'Validation', field: 'id', message: 'Invalid UUID format' },
        { status: 400 }
      );
    }

    const routine = await prisma.operations_routines.findFirst({
      where: { id, user_id: user.id },
    });
    if (!routine) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await request.json();

    const activity = trimNullable(body.activity);
    if (!activity) {
      return NextResponse.json(
        { error: 'Validation', field: 'activity', message: 'activity is required' },
        { status: 400 }
      );
    }
    if (activity.length > 200) {
      return NextResponse.json(
        { error: 'Validation', field: 'activity', message: 'activity exceeds 200 characters' },
        { status: 400 }
      );
    }

    const subActivity = trimNullable(body.sub_activity);
    if (subActivity && subActivity.length > 200) {
      return NextResponse.json(
        { error: 'Validation', field: 'sub_activity', message: 'sub_activity exceeds 200 characters' },
        { status: 400 }
      );
    }

    const location = trimNullable(body.location);
    if (location && location.length > 200) {
      return NextResponse.json(
        { error: 'Validation', field: 'location', message: 'location exceeds 200 characters' },
        { status: 400 }
      );
    }

    const notes = trimNullable(body.notes);

    let durationMinutes: number | null = null;
    if (body.duration_minutes !== undefined && body.duration_minutes !== null && body.duration_minutes !== '') {
      const n = Number(body.duration_minutes);
      if (!Number.isInteger(n) || n < 0) {
        return NextResponse.json(
          { error: 'Validation', field: 'duration_minutes', message: 'must be a non-negative integer' },
          { status: 400 }
        );
      }
      durationMinutes = n;
    }

    const timeResult = parseTimeOrNull(body.time_of_day, 'time_of_day');
    if (timeResult.error) return timeResult.error;

    // INTAKE-01: the line's amount and account, by the one rule (planMoney.ts),
    // against the routine's book — read only when the line carries money.
    const sent = { amount: body.budget_amount, account: body.coa_code };
    let book: PlanBook | null = null;
    if (carriesPlanMoney(sent)) {
      book = await loadPlanBook(prisma, user.id, routine.entity_id);
      if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const money = planMoney(sent, book, 'line', { amount: 'budget_amount', account: 'coa_code' }); // PASTE-03 (2026-11-28): a LINE's own column — its account may stand with no amount ('routine' until then)
    if ('error' in money) return NextResponse.json({ error: 'Validation', ...money.error }, { status: 400 });

    // step_order = max+1 within the routine (α-1 documented race-acceptance).
    const maxOrder = await prisma.operations_routine_steps.findFirst({
      where: { routine_id: routine.id },
      orderBy: { step_order: 'desc' },
      select: { step_order: true },
    });
    const stepOrder = maxOrder ? maxOrder.step_order + 1 : 0;

    // HOST-03b (Alex, 2026-12-18): ONE transaction — the routine's row held first, the plan's upcoming hosted events that are on a row
    // read, the SAME create on the transaction's client, then each of them still on a row; one that would lose its row is thrown as
    // StopKeepRefused, the create rolls back, and the catch below answers it by name. The clock is read once, before the transaction.
    const now = new Date();
    const step = await prisma.$transaction(async (tx) => {
      await lockRoutine(tx, routine.id, user.id);
      const hostHeld = await hostedRowsHeld(tx, user.id, routine.id, now);
      const row = await tx.operations_routine_steps.create({
        data: {
          routine_id: routine.id,
          user_id: routine.user_id,
          entity_id: routine.entity_id,
          step_order: stepOrder,
          time_of_day: timeResult.value,
          activity,
          sub_activity: subActivity,
          location,
          duration_minutes: durationMinutes,
          notes,
          budget_amount: money.value.amount,
          coa_code: money.value.coaCode,
          created_by: userEmail,
        },
      });
      await keepHostedRows(tx, user.id, routine.id, hostHeld);
      return row;
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: {
        type: 'operations_routine_step_created',
        description: `Created step "${activity}" on routine "${routine.name}"`,
      },
      target: { table: 'operations_routine_steps', id: step.id },
      payload: {
        after: step,
        metadata: { routine_id: routine.id, routine_name: routine.name },
      },
    });

    return NextResponse.json({ step, isCreate: true }, { status: 201 });
  } catch (error) {
    // HOST-03b (2026-12-18): an upcoming hosted event would lose its row — refused by name, in the rule's own field; the transaction rolled back and nothing is created.
    if (error instanceof StopKeepRefused) return NextResponse.json({ error: 'Conflict', field: error.field, message: error.words }, { status: 409 });
    return failClosedResponse('Routine Step POST', 'Failed to create routine step', error);
  }
}
