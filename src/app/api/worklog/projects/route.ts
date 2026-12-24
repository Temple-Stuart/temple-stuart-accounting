/**
 * /api/worklog/projects — OBJECTIVES-01a (Alex, 2026-12-24): A PROJECT, TYPED BY HAND — the coarsest of the three levels.
 *
 * POST { name } → 201 { id, name }. ONE insert: the row (the caller's id, the name trimmed). No lookup stands before it: the
 * database's unique index work_log_projects_one_per_name is the one judge of a taken name. A unique violation on that insert
 * answers 409 in words — the row's only other unique key is its own id, which the database makes. Then one audit row: the
 * name's length and sha256, never the name.
 *
 * In order, each step refused by name, as the work log's own routes (src/app/api/worklog/route.ts): the cookie (401), the
 * user (404), the body — over 1 MiB 413 before it is parsed, not JSON 400 — a field that is not the route's own (400), then
 * the name (400). Every query names the caller. No paid call, and no rate limit — the account writes its own words. No name
 * is ever logged: a fault is told by its name and its code alone (faultOf).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { faultOf, fieldsOf, readBody, strayFieldOf } from '@/lib/worklog/worklog';
import { unknownFieldWords } from '@/lib/worklog/worklogWords';
import { fingerprintOf, nameOf } from '@/lib/worklog/objectives';
import { PROJECT_ADDED_WORDS, projectTakenWords } from '@/lib/worklog/objectivesWords';

/** A unique violation on the project's insert: the name is taken (work_log_projects_one_per_name). */
const isNameTaken = (error: unknown): boolean => error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, ['name']);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const name = nameOf('project', sent.name);
    if (!name.ok) return NextResponse.json({ error: name.words, field: name.field }, { status: 400 });

    let created: { id: string; name: string };
    try {
      created = await prisma.work_log_projects.create({ data: { user_id: user.id, name: name.name }, select: { id: true, name: true } });
    } catch (error) {
      if (!isNameTaken(error)) throw error;
      return NextResponse.json({ error: projectTakenWords(name.name), field: 'name' }, { status: 409 });
    }

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: PROJECT_ADDED_WORDS },
      target: { table: 'work_log_projects', id: created.id },
      payload: { after: { name: fingerprintOf(created.name) } },
    });
    return NextResponse.json({ id: created.id, name: created.name }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Work log projects POST', 'Failed to add the project', faultOf(error));
  }
}
