/**
 * /api/worklog/[key] — WORKLOG-01b (Alex, 2026-12-22): ONE TASK OF THE WORK LOG. The key travels encodeURIComponent'd —
 * '#N' keys hold '#' — and Next hands it decoded.
 *
 * GET answers the task's texts whole, by column, in time order, each with its instant (src/lib/worklog/worklog.ts
 * logTextsOf): what an opened cell shows.
 *
 * PATCH { status } sets a typed task's status, and last_at = now; a hooked-up task's is refused 409 — GitHub and Claude
 * Code set it (statusPickOf). The same status again writes nothing. Then one audit row: the key and the status, before and
 * after.
 *
 * The gate as POST /api/worklog's: the cookie (401), the user (404), the body (over 1 MiB 413 before it is parsed; not
 * JSON 400), each field by name (400). A key of no shape, or of another account, answers the defensive 404 — the same as
 * one never logged. Every query names the caller. No paid call, no rate limit; no text is ever logged (faultOf).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { ANY_KEY_SHAPE, TEXT_KINDS, faultOf, fieldsOf, logTextsOf, readBody, statusOf, statusPickOf, storedStatusOf, strayFieldOf } from '@/lib/worklog/worklog';
import { TASK_NOT_FOUND_WORDS, statusSetWords, unknownFieldWords } from '@/lib/worklog/worklogWords';

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { key } = await params;
    if (!ANY_KEY_SHAPE.test(key)) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });
    const task = await prisma.work_log_tasks.findFirst({
      where: { user_id: user.id, key },
      select: { key: true, events: { where: { user_id: user.id, kind: { in: [...TEXT_KINDS] } }, orderBy: [{ at: 'asc' }, { created_at: 'asc' }], select: { kind: true, at: true, text: true } } },
    });
    if (!task) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });
    return NextResponse.json(logTextsOf(task.key, task.events));
  } catch (error) {
    return failClosedResponse('Work log task GET', "Failed to read the task's texts", faultOf(error));
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ key: string }> }) {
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
    const status = statusOf(sent.status);
    if (!status.ok) return NextResponse.json({ error: status.words, field: status.field }, { status: 400 });

    const { key } = await params;
    if (!ANY_KEY_SHAPE.test(key)) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });
    const task = await prisma.work_log_tasks.findFirst({
      where: { user_id: user.id, key },
      select: { id: true, key: true, status: true, events: { where: { user_id: user.id }, select: { source: true } } },
    });
    if (!task) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });
    const pick = statusPickOf(task.events, status.status);
    if (!pick.ok) return NextResponse.json({ error: pick.words, field: pick.field }, { status: 409 });
    const before = storedStatusOf(task.status);
    if (before === pick.status) return NextResponse.json({ key: task.key, status: before, changed: false });

    await prisma.work_log_tasks.update({ where: { id: task.id, user_id: user.id }, data: { status: pick.status, last_at: new Date() }, select: { id: true } });
    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: statusSetWords(task.key, before, pick.status) },
      target: { table: 'work_log_tasks', id: task.id },
      payload: { before: { key: task.key, status: before }, after: { key: task.key, status: pick.status } },
    });
    return NextResponse.json({ key: task.key, status: pick.status, changed: true });
  } catch (error) {
    return failClosedResponse('Work log task PATCH', "Failed to set the task's status", faultOf(error));
  }
}
