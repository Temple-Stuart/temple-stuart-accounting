/**
 * /api/worklog/names/[level]/[id] — OBJECTIVES-01c (Alex, 2026-12-25): A NAME IS CHANGED, OR IT IS DELETED.
 * `level` is a project, an objective or a description (src/lib/worklog/namesWords.ts); `id` is that row's.
 *
 * PATCH { name } → 200 { name, changed }. The row, by its id and the caller's; the same words already write nothing and no
 * audit row, changed false. Else that row alone is written: a project's name; an objective's, its updated_at written back as
 * it was read (@updatedAt would move it, and a new name is no work done on it); a description's words — not its number, not
 * its tasks, not its objective's row. No lookup stands before the write for a taken name: the database's unique indexes over
 * the name in lower case (work_log_projects_one_per_name, work_log_objectives_one_per_name) are the judge, and a unique
 * violation on that write answers 409 in words. Then ONE audit row: the name's length and sha256, before and after.
 *
 * DELETE ?objectives=&descriptions=&tasks= → 200 { deleted: true }. The address carries what the question told of the name:
 * each count of its level, or 400. The name's own row and everything under it are read, each by its own query; counts that
 * are not the ones told answer 409 and nothing goes. Then ONE delete, the name's own row: the foreign keys take what stands
 * under it (ON DELETE CASCADE) — its objectives, their descriptions, and the rows that put tasks on those. A task of the log
 * is never among them. A description's objective is written first, its updated_at — its lines changed — and no other line is
 * renumbered. Then ONE audit row of what went: ids, a status, numbers, tasks' keys, lengths and sha256s.
 *
 * ONE TRANSACTION OVER ONE SNAPSHOT, in both (RepeatableRead): what was read is what is written over. A row that another
 * write reached first, and a row that came after the snapshot and would go unseen with a delete, are refused by the database
 * itself (P2034): 409 in words, nothing kept. That code is read from the transaction ALONE (overOneSnapshot): the audit row
 * is written after it, by a writer with its own retries (src/lib/audit/writeAuditLog.ts), and a P2034 of that writer's is a
 * fault, never "nothing kept" — the change stands by then.
 *
 * Every answer but a change is THROWN out of the transaction as its own class of error (NothingKept), as the task-on-a-line
 * route does (src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts): it rolls back, and it is answered outside.
 *
 * In order, each step refused by name: the cookie (401), the user (404); PATCH's body (over 1 MiB 413 before it is parsed;
 * not JSON 400) and a field that is not `name` (400); a level that is none of the three (404); the name, or the counts (400);
 * then an id of no shape (404). An id of no shape, of no row, and of another account's row answer the same 404, in the
 * level's words. Every query names the caller. No paid call, no rate limit; no name and no line is ever logged (faultOf).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { faultOf, fieldsOf, readBody, strayFieldOf } from '@/lib/worklog/worklog';
import { unknownFieldWords } from '@/lib/worklog/worklogWords';
import { fingerprintOf, isId } from '@/lib/worklog/objectives';
import { OBJECTIVE_NOT_FOUND_WORDS, PROJECT_NOT_FOUND_WORDS, objectiveTakenWords, projectTakenWords } from '@/lib/worklog/objectivesWords';
import { LINE_NOT_FOUND_WORDS } from '@/lib/worklog/lineTasksWords';
import { NAME_FIELD, holdsOf, isAsTold, lineTakenOf, linesTakenOf, newNameOf, toldOf, type LineRead, type NameTold, type TaskOnLineRead } from '@/lib/worklog/names';
import { CHANGED_MEANWHILE_WORDS, DELETED_WORDS, NAME_LEVEL_UNKNOWN_WORDS, RENAMED_WORDS, isNamedLevel, type NameHolds, type NamedLevel } from '@/lib/worklog/namesWords';

type Tx = Prisma.TransactionClient;
/** The caller, whose id every query names. */
interface Caller {
  readonly id: string;
}

/** Each level's table, and the words of a name that is not there. */
const LEVELS: Readonly<Record<NamedLevel, { readonly table: string; readonly notFound: string }>> = {
  project: { table: 'work_log_projects', notFound: PROJECT_NOT_FOUND_WORDS },
  objective: { table: 'work_log_objectives', notFound: OBJECTIVE_NOT_FOUND_WORDS },
  description: { table: 'work_log_descriptions', notFound: LINE_NOT_FOUND_WORDS },
};

/** Thrown out of a transaction so that nothing of it is kept, and answered outside it: a refusal in its words, or no change. */
class NothingKept extends Error {
  constructor(readonly status: 200 | 404 | 409, readonly answer: { readonly error: string; readonly field?: string } | { readonly name: string; readonly changed: false }) {
    super('nothing of the transaction is kept');
    this.name = 'NothingKept';
  }
}
const notFound = (level: NamedLevel): NothingKept => new NothingKept(404, { error: LEVELS[level].notFound });
const changedMeanwhile = (): NothingKept => new NothingKept(409, { error: CHANGED_MEANWHILE_WORDS });

/** A refusal of the database's own, by its code. */
const isDatabaseRefusal = (error: unknown, code: 'P2002' | 'P2034'): boolean => error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

/** One transaction over one snapshot. A write conflict out of IT, and out of nothing else, is "it has changed meanwhile": nothing of it is kept. */
async function overOneSnapshot<T>(run: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    return await prisma.$transaction(run, { isolationLevel: 'RepeatableRead' });
  } catch (error) {
    if (isDatabaseRefusal(error, 'P2034')) throw changedMeanwhile();
    throw error;
  }
}

/** A rename, by its level → the words the name had. */
async function rename(tx: Tx, user: Caller, level: NamedLevel, id: string, name: string): Promise<string> {
  if (level === 'project') {
    const project = await tx.work_log_projects.findFirst({ where: { id, user_id: user.id }, select: { name: true } });
    if (project === null) throw notFound(level);
    if (project.name === name) throw new NothingKept(200, { name, changed: false });
    try {
      await tx.work_log_projects.updateMany({ where: { id, user_id: user.id }, data: { name } });
    } catch (error) {
      if (isDatabaseRefusal(error, 'P2002')) throw new NothingKept(409, { error: projectTakenWords(name), field: NAME_FIELD });
      throw error;
    }
    return project.name;
  }
  if (level === 'objective') {
    const objective = await tx.work_log_objectives.findFirst({ where: { id, user_id: user.id }, select: { project_id: true, name: true, updated_at: true } });
    if (objective === null) throw notFound(level);
    if (objective.name === name) throw new NothingKept(200, { name, changed: false });
    // Its project's name, for the words of a taken one: read before the write — a refused write ends the transaction.
    const project = await tx.work_log_projects.findFirst({ where: { id: objective.project_id, user_id: user.id }, select: { name: true } });
    if (project === null) throw new Error('the objective has no project of the caller');
    try {
      await tx.work_log_objectives.updateMany({ where: { id, user_id: user.id }, data: { name, updated_at: objective.updated_at } });
    } catch (error) {
      if (isDatabaseRefusal(error, 'P2002')) throw new NothingKept(409, { error: objectiveTakenWords(project.name, name), field: NAME_FIELD });
      throw error;
    }
    return objective.name;
  }
  const line = await tx.work_log_descriptions.findFirst({ where: { id, user_id: user.id }, select: { text: true } });
  if (line === null) throw notFound(level);
  if (line.text === name) throw new NothingKept(200, { name, changed: false });
  await tx.work_log_descriptions.updateMany({ where: { id, user_id: user.id }, data: { text: name } });
  return line.text;
}

/** The lines of some objectives, and the rows of tasks on them. */
interface Under {
  readonly lines: readonly (LineRead & { readonly objective_id: string })[];
  readonly tasks: readonly TaskOnLineRead[];
}
async function linesUnder(tx: Tx, user: Caller, objectives: string[]): Promise<Under> {
  const lines = await tx.work_log_descriptions.findMany({ where: { objective_id: { in: objectives }, user_id: user.id }, select: { id: true, objective_id: true, no: true, text: true } });
  const tasks = await tx.work_log_line_tasks.findMany({ where: { description_id: { in: lines.map((l) => l.id) }, user_id: user.id }, select: { description_id: true, task_key: true } });
  return { lines, tasks };
}
/** What an audit row keeps of an objective taken away: its id, its project's, its status, its name's length and sha256, and its lines. */
const objectiveTaken = (objective: { readonly id: string; readonly project_id: string; readonly name: string; readonly status: string }, under: Under) => ({
  id: objective.id,
  project: objective.project_id,
  status: objective.status,
  name: fingerprintOf(objective.name),
  descriptions: linesTakenOf(under.lines.filter((l) => l.objective_id === objective.id), under.tasks),
});

/** A delete, by its level → what the name held, and what its audit row keeps. */
async function take(tx: Tx, user: Caller, level: NamedLevel, id: string, told: NameTold, now: Date): Promise<{ readonly holds: NameHolds; readonly before: object }> {
  const asTold = (holds: NameHolds): NameHolds => {
    if (!isAsTold(level, told, holds)) throw changedMeanwhile();
    return holds;
  };
  if (level === 'project') {
    const project = await tx.work_log_projects.findFirst({ where: { id, user_id: user.id }, select: { name: true } });
    if (project === null) throw notFound(level);
    const objectives = await tx.work_log_objectives.findMany({ where: { project_id: id, user_id: user.id }, select: { id: true, project_id: true, name: true, status: true } });
    const under = await linesUnder(tx, user, objectives.map((o) => o.id));
    const holds = asTold(holdsOf(objectives.length, under.lines.length, under.tasks));
    await tx.work_log_projects.deleteMany({ where: { id, user_id: user.id } });
    return { holds, before: { name: fingerprintOf(project.name), objectives: objectives.map((o) => objectiveTaken(o, under)) } };
  }
  if (level === 'objective') {
    const objective = await tx.work_log_objectives.findFirst({ where: { id, user_id: user.id }, select: { id: true, project_id: true, name: true, status: true } });
    if (objective === null) throw notFound(level);
    const under = await linesUnder(tx, user, [objective.id]);
    const holds = asTold(holdsOf(0, under.lines.length, under.tasks));
    await tx.work_log_objectives.deleteMany({ where: { id, user_id: user.id } });
    return { holds, before: objectiveTaken(objective, under) };
  }
  const line = await tx.work_log_descriptions.findFirst({ where: { id, user_id: user.id }, select: { id: true, objective_id: true, no: true, text: true } });
  if (line === null) throw notFound(level);
  const tasks = await tx.work_log_line_tasks.findMany({ where: { description_id: line.id, user_id: user.id }, select: { description_id: true, task_key: true } });
  const holds = asTold(holdsOf(0, 0, tasks));
  // Its objective's own row before the line: whoever writes an objective's lines writes that row first.
  await tx.work_log_objectives.updateMany({ where: { id: line.objective_id, user_id: user.id }, data: { updated_at: now } });
  await tx.work_log_descriptions.deleteMany({ where: { id, user_id: user.id } });
  return { holds, before: { objective: line.objective_id, ...lineTakenOf(line, tasks) } };
}

export async function PATCH(request: Request, { params }: { params: Promise<{ level: string; id: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, [NAME_FIELD]);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const { level, id } = await params;
    if (!isNamedLevel(level)) return NextResponse.json({ error: NAME_LEVEL_UNKNOWN_WORDS }, { status: 404 });
    const name = newNameOf(level, sent.name);
    if (!name.ok) return NextResponse.json({ error: name.words, field: name.field }, { status: 400 });
    if (!isId(id)) return NextResponse.json({ error: LEVELS[level].notFound }, { status: 404 });

    const before = await overOneSnapshot((tx) => rename(tx, user, level, id, name.name));

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: RENAMED_WORDS[level] },
      target: { table: LEVELS[level].table, id },
      payload: { before: { name: fingerprintOf(before) }, after: { name: fingerprintOf(name.name) } },
    });
    return NextResponse.json({ name: name.name, changed: true });
  } catch (error) {
    if (error instanceof NothingKept) return NextResponse.json(error.answer, { status: error.status });
    return failClosedResponse('Work log name PATCH', 'Failed to save the name', faultOf(error));
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ level: string; id: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { level, id } = await params;
    if (!isNamedLevel(level)) return NextResponse.json({ error: NAME_LEVEL_UNKNOWN_WORDS }, { status: 404 });
    const told = toldOf(level, new URL(request.url).searchParams);
    if (!told.ok) return NextResponse.json({ error: told.words, field: told.field }, { status: 400 });
    if (!isId(id)) return NextResponse.json({ error: LEVELS[level].notFound }, { status: 404 });

    const now = new Date();
    const taken = await overOneSnapshot((tx) => take(tx, user, level, id, told.told, now));

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: DELETED_WORDS[level](taken.holds) },
      target: { table: LEVELS[level].table, id },
      payload: { before: taken.before },
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof NothingKept) return NextResponse.json(error.answer, { status: error.status });
    return failClosedResponse('Work log name DELETE', 'Failed to delete the name', faultOf(error));
  }
}
