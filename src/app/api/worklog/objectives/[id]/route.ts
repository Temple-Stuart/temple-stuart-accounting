/**
 * /api/worklog/objectives/[id] — OBJECTIVES-01a (Alex, 2026-12-24): ONE OBJECTIVE'S STATUS — Open or Parked, picked on its row.
 *
 * PATCH { status } → 200 { status, changed }. The same status again writes nothing and no audit row. Else the status is set
 * (updated_at is @updatedAt's), then one audit row: the status, before and after.
 *
 * The gate as the work log's own routes (src/app/api/worklog/[key]/route.ts): the cookie (401), the user (404), the body
 * (over 1 MiB 413 before it is parsed; not JSON 400), each field by name (400). An id of no shape, of no objective, or of
 * another account's answers the defensive 404 — the same for all three. Every query names the caller. No paid call, no rate
 * limit; nothing of an objective's words is ever logged (faultOf).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { faultOf, fieldsOf, readBody, strayFieldOf } from '@/lib/worklog/worklog';
import { unknownFieldWords } from '@/lib/worklog/worklogWords';
import { isId, objectiveStatusOf, storedObjectiveStatusOf } from '@/lib/worklog/objectives';
import { OBJECTIVE_NOT_FOUND_WORDS, objectiveStatusSetWords } from '@/lib/worklog/objectivesWords';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, ['status']);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const status = objectiveStatusOf(sent.status);
    if (!status.ok) return NextResponse.json({ error: status.words, field: status.field }, { status: 400 });

    const { id } = await params;
    if (!isId(id)) return NextResponse.json({ error: OBJECTIVE_NOT_FOUND_WORDS }, { status: 404 });
    const objective = await prisma.work_log_objectives.findFirst({ where: { id, user_id: user.id }, select: { id: true, status: true } });
    if (!objective) return NextResponse.json({ error: OBJECTIVE_NOT_FOUND_WORDS }, { status: 404 });
    const before = storedObjectiveStatusOf(objective.status);
    if (before === status.status) return NextResponse.json({ status: before, changed: false });

    await prisma.work_log_objectives.update({ where: { id: objective.id, user_id: user.id }, data: { status: status.status }, select: { id: true } });
    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: objectiveStatusSetWords(before, status.status) },
      target: { table: 'work_log_objectives', id: objective.id },
      payload: { before: { status: before }, after: { status: status.status } },
    });
    return NextResponse.json({ status: status.status, changed: true });
  } catch (error) {
    return failClosedResponse('Work log objective PATCH', "Failed to set the objective's status", faultOf(error));
  }
}
