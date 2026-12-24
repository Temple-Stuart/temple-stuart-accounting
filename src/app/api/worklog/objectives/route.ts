/**
 * /api/worklog/objectives — OBJECTIVES-01a (Alex, 2026-12-24): TASKS IS KICKED OFF BY AN OBJECTIVE — project › objective ›
 * description, typed by hand.
 *
 * GET answers the account's three levels as the two tables read them (src/lib/worklog/objectives.ts objectivesAnswerOf): the
 * projects by name, the objectives newest change first, the descriptions in their objectives' order, each by its number.
 * OBJECTIVES-01b (2026-12-24): and with them the tasks on each line, how far each objective got and where it was left off
 * (src/lib/worklog/lineTasks.ts tasksOnLinesOf). Three reads, each the caller's own, in this order: the rows of tasks on
 * lines; the log's tasks; then the tree — the projects, each with its objectives, each with its descriptions — still ONE
 * read. Why that order: no route deletes a line or a task, so a row read first always finds its line and its task in the
 * reads after it.
 *
 * POST is the kick-off: { project, objective, descriptions } → 201 { id }. The project is the caller's own, by its id — another
 * account's, or one that never was, answers the same 404 and nothing is written. Then ONE transaction: the objective, open,
 * and its lines numbered 1..n in the order typed. No lookup stands before the objective's insert: the database's unique index
 * work_log_objectives_one_per_name is the one judge of a taken name. A unique violation on that insert is thrown out of the
 * transaction as its own class of error (ObjectiveNameTaken) — the transaction rolls back — and answers 409 in words; a
 * unique violation anywhere else is a fault. Then one audit row: the project's id, the status, the name's and each line's
 * length and sha256 — never a name, never a line.
 *
 * In order, each step refused by name, as the work log's own routes (src/app/api/worklog/route.ts): the cookie (401), the
 * user (404), the body — over 1 MiB 413 before it is parsed, not JSON 400 — a field that is not the route's own (400), then
 * each field (400). Every query names the caller, the nested ones too. No paid call, and no rate limit — the account writes
 * its own words. No name and no line is ever logged: a fault is told by its name and its code alone (faultOf).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { faultOf, fieldsOf, readBody, strayFieldOf } from '@/lib/worklog/worklog';
import { unknownFieldWords } from '@/lib/worklog/worklogWords';
import { descriptionsOf, fingerprintOf, nameOf, objectivesAnswerOf, projectPickOf } from '@/lib/worklog/objectives';
import { tasksOnLinesOf } from '@/lib/worklog/lineTasks';
import { FIRST_OBJECTIVE_STATUS, PROJECT_NOT_FOUND_WORDS, kickedOffWords, objectiveTakenWords } from '@/lib/worklog/objectivesWords';

/** The kick-off's fields. */
const FIELDS: readonly string[] = ['project', 'objective', 'descriptions'];

/** The objective's own insert met the unique index work_log_objectives_one_per_name: the name is taken in its project. */
class ObjectiveNameTaken extends Error {
  constructor() {
    super('the objective name is taken in its project');
    this.name = 'ObjectiveNameTaken';
  }
}

export async function GET() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // OBJECTIVES-01b: the rows of tasks on lines first, then the log's tasks, then the tree (the order's reason: the header).
    const links = await prisma.work_log_line_tasks.findMany({ where: { user_id: user.id }, select: { description_id: true, task_key: true } });
    const tasks = await prisma.work_log_tasks.findMany({ where: { user_id: user.id }, orderBy: [{ last_at: 'desc' }, { key: 'asc' }], select: { key: true, title: true, status: true, last_at: true } });
    const projects = await prisma.work_log_projects.findMany({
      where: { user_id: user.id },
      select: {
        id: true, name: true,
        objectives: {
          where: { user_id: user.id },
          select: { id: true, name: true, status: true, created_at: true, updated_at: true, descriptions: { where: { user_id: user.id }, select: { id: true, no: true, text: true } } },
        },
      },
    });
    return NextResponse.json(tasksOnLinesOf(objectivesAnswerOf(projects), links, tasks));
  } catch (error) {
    return failClosedResponse('Work log objectives GET', 'Failed to read the objectives', faultOf(error));
  }
}

export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, FIELDS);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const pick = projectPickOf(sent.project);
    if (!pick.ok) return NextResponse.json({ error: pick.words, field: pick.field }, { status: 400 });
    const name = nameOf('objective', sent.objective);
    if (!name.ok) return NextResponse.json({ error: name.words, field: name.field }, { status: 400 });
    const descriptions = descriptionsOf(sent.descriptions);
    if (!descriptions.ok) return NextResponse.json({ error: descriptions.words, field: descriptions.field }, { status: 400 });

    const project = await prisma.work_log_projects.findFirst({ where: { id: pick.id, user_id: user.id }, select: { id: true, name: true } });
    if (!project) return NextResponse.json({ error: PROJECT_NOT_FOUND_WORDS, field: 'project' }, { status: 404 });

    const lines = descriptions.lines.map((text, i) => ({ no: i + 1, text }));
    let created: { id: string };
    try {
      created = await prisma.$transaction(async (tx) => {
        let objective: { id: string };
        try {
          objective = await tx.work_log_objectives.create({ data: { user_id: user.id, project_id: project.id, name: name.name, status: FIRST_OBJECTIVE_STATUS }, select: { id: true } });
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ObjectiveNameTaken();
          throw error;
        }
        await tx.work_log_descriptions.createMany({ data: lines.map((l) => ({ user_id: user.id, objective_id: objective.id, no: l.no, text: l.text })) });
        return objective;
      });
    } catch (error) {
      if (!(error instanceof ObjectiveNameTaken)) throw error;
      return NextResponse.json({ error: objectiveTakenWords(project.name, name.name), field: 'objective' }, { status: 409 });
    }

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: kickedOffWords(lines.length) },
      target: { table: 'work_log_objectives', id: created.id },
      payload: { after: { project: project.id, status: FIRST_OBJECTIVE_STATUS, name: fingerprintOf(name.name), descriptions: lines.map((l) => ({ no: l.no, ...fingerprintOf(l.text) })) } },
    });
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Work log objectives POST', 'Failed to kick off the objective', faultOf(error));
  }
}
