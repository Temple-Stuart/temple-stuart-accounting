/**
 * /api/worklog/descriptions/[id]/tasks/[key] — OBJECTIVES-01b (Alex, 2026-12-24): A TASK IS PUT ON A LINE, AND TAKEN OFF IT.
 * `id` is a description's id, `key` a task's key; neither handler reads a body.
 *
 * PUT → 201 { key, changed: true }: the task is on the line. ONE transaction, in this order: (1) the task's own row, its
 * updated_at alone — no row written answers the task's 404 — and this first write holds the task's row until the transaction
 * ends, so two requests for one task run one after the other; (2) the line, the caller's own — none answers the line's 404;
 * (3) the lines the task is on — this line among them answers 200 { key, changed: false }; (4) a line of ANOTHER objective
 * among them answers 409, in words that name the project and the objective it is on: a task is on the lines of ONE objective;
 * (5) the objective's own row, its updated_at — its lines' tasks change; no row written, the objective is gone and the line
 * with it: the line's 404; (6) the row — a line that went after (2) is no line to put it on (the foreign key, P2003): the
 * line's 404.
 *
 * DELETE → 200 { key, changed: true }: the task is off the line, and the task and the line stand as they were. ONE
 * transaction: (1) and (2) as PUT's; (3) the row — none answers 200 { key, changed: false }; (4) the objective's own row, as
 * PUT's (5); (5) the row, gone.
 *
 * WHY THE OBJECTIVE'S ROW COMES BEFORE THE LINE'S (OBJECTIVES-01c, 2026-12-25 — it came after until then): an objective and a
 * line can be deleted now (src/app/api/worklog/names/[level]/[id]/route.ts), and that delete holds the objective's row first
 * and its lines' after. Whoever writes an objective's lines, or the tasks on them, writes the objective's own row first: two
 * such writes then wait one for the other, never each for the other.
 *
 * Every answer but a change is THROWN out of the transaction as its own class of error (NothingKept): the transaction rolls
 * back, nothing is kept — not the task's updated_at either — and it is answered outside. A change writes ONE audit row, after
 * its transaction: the task's key, the line's id and its objective's id — never a name, never a line.
 *
 * The gate as the work log's own routes: the cookie (401), the user (404), then an id of no shape and a key of no shape, each
 * its own 404 before anything is read. Another account's line, or task, answers as one that never was. Every query names the
 * caller. Any task of the caller's log may be put on a line, '#N' and 'day-…' keys too: a key travels encodeURIComponent'd and
 * Next hands it decoded. No paid call, no rate limit; no name and no line is ever logged (faultOf).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { ANY_KEY_SHAPE, faultOf } from '@/lib/worklog/worklog';
import { TASK_NOT_FOUND_WORDS } from '@/lib/worklog/worklogWords';
import { isId } from '@/lib/worklog/objectives';
import { LINE_NOT_FOUND_WORDS, taskElsewhereWords, taskPutWords, taskTakenOffWords } from '@/lib/worklog/lineTasksWords';

/** Thrown out of a transaction so that nothing of it is kept, and answered outside it: a refusal in its words, or no change. */
class NothingKept extends Error {
  constructor(readonly status: 200 | 404 | 409, readonly answer: { readonly error: string } | { readonly key: string; readonly changed: false }) {
    super('nothing of the transaction is kept');
    this.name = 'NothingKept';
  }
}

export async function PUT(_request: Request, { params }: { params: Promise<{ id: string; key: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { id, key } = await params;
    if (!isId(id)) return NextResponse.json({ error: LINE_NOT_FOUND_WORDS }, { status: 404 });
    if (!ANY_KEY_SHAPE.test(key)) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });

    const now = new Date();
    const put = await prisma.$transaction(async (tx) => {
      const task = await tx.work_log_tasks.updateMany({ where: { user_id: user.id, key }, data: { updated_at: now } });
      if (task.count === 0) throw new NothingKept(404, { error: TASK_NOT_FOUND_WORDS });
      const line = await tx.work_log_descriptions.findFirst({ where: { id, user_id: user.id }, select: { id: true, objective_id: true } });
      if (line === null) throw new NothingKept(404, { error: LINE_NOT_FOUND_WORDS });
      const on = (await tx.work_log_line_tasks.findMany({ where: { user_id: user.id, task_key: key }, select: { description_id: true } })).map((r) => r.description_id);
      if (on.includes(line.id)) throw new NothingKept(200, { key, changed: false });
      const elsewhere = await tx.work_log_descriptions.findFirst({ where: { user_id: user.id, id: { in: on }, objective_id: { not: line.objective_id } }, select: { objective_id: true } });
      if (elsewhere !== null) {
        const objective = await tx.work_log_objectives.findFirst({ where: { id: elsewhere.objective_id, user_id: user.id }, select: { name: true, project_id: true } });
        if (objective === null) throw new Error('the line a task is on has no objective of the caller');
        const project = await tx.work_log_projects.findFirst({ where: { id: objective.project_id, user_id: user.id }, select: { name: true } });
        if (project === null) throw new Error('the objective a task is on has no project of the caller');
        throw new NothingKept(409, { error: taskElsewhereWords(key, project.name, objective.name) });
      }
      const held = await tx.work_log_objectives.updateMany({ where: { id: line.objective_id, user_id: user.id }, data: { updated_at: now } });
      if (held.count === 0) throw new NothingKept(404, { error: LINE_NOT_FOUND_WORDS });
      let row: { id: string };
      try {
        row = await tx.work_log_line_tasks.create({ data: { user_id: user.id, description_id: line.id, task_key: key }, select: { id: true } });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') throw new NothingKept(404, { error: LINE_NOT_FOUND_WORDS });
        throw error;
      }
      return { row: row.id, objective: line.objective_id };
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: taskPutWords(key) },
      target: { table: 'work_log_line_tasks', id: put.row },
      payload: { after: { description: id, objective: put.objective, task: key } },
    });
    return NextResponse.json({ key, changed: true }, { status: 201 });
  } catch (error) {
    if (error instanceof NothingKept) return NextResponse.json(error.answer, { status: error.status });
    return failClosedResponse('Work log line task PUT', 'Failed to put the task on the line', faultOf(error));
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; key: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { id, key } = await params;
    if (!isId(id)) return NextResponse.json({ error: LINE_NOT_FOUND_WORDS }, { status: 404 });
    if (!ANY_KEY_SHAPE.test(key)) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });

    const now = new Date();
    const taken = await prisma.$transaction(async (tx) => {
      const task = await tx.work_log_tasks.updateMany({ where: { user_id: user.id, key }, data: { updated_at: now } });
      if (task.count === 0) throw new NothingKept(404, { error: TASK_NOT_FOUND_WORDS });
      const line = await tx.work_log_descriptions.findFirst({ where: { id, user_id: user.id }, select: { id: true, objective_id: true } });
      if (line === null) throw new NothingKept(404, { error: LINE_NOT_FOUND_WORDS });
      const row = await tx.work_log_line_tasks.findFirst({ where: { user_id: user.id, description_id: line.id, task_key: key }, select: { id: true } });
      if (row === null) throw new NothingKept(200, { key, changed: false });
      const held = await tx.work_log_objectives.updateMany({ where: { id: line.objective_id, user_id: user.id }, data: { updated_at: now } });
      if (held.count === 0) throw new NothingKept(404, { error: LINE_NOT_FOUND_WORDS });
      await tx.work_log_line_tasks.deleteMany({ where: { id: row.id, user_id: user.id } });
      return { row: row.id, objective: line.objective_id };
    });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: taskTakenOffWords(key) },
      target: { table: 'work_log_line_tasks', id: taken.row },
      payload: { before: { description: id, objective: taken.objective, task: key } },
    });
    return NextResponse.json({ key, changed: true });
  } catch (error) {
    if (error instanceof NothingKept) return NextResponse.json(error.answer, { status: error.status });
    return failClosedResponse('Work log line task DELETE', 'Failed to take the task off the line', faultOf(error));
  }
}
