/**
 * /api/worklog — WORKLOG-01b (Alex, 2026-12-22): THE WORK LOG, FILLED BY HAND.
 *
 * GET answers the account's tasks, newest last_at first: each its key, title, status, typed or hooked up, first and last
 * instants, each text column's texts as first lines (cut at 200 characters, with a flag when cut), its PR numbers and its
 * commit count. No whole text, no branch, no sha (src/lib/worklog/worklog.ts logRowOf).
 *
 * POST is the blank row: { name, input?, prompt?, output?, status }. In ONE transaction: the task — its key the name's
 * first word, its title the name, first_at = last_at = now — and a 'hand' fact for each text given. A key already in the
 * log is refused 409. Then one audit row: the key, the status, and each text's column, length and ref — never a text.
 *
 * In order, each step refused by name: the cookie (401), the user (404), the body — over 1 MiB 413 before it is parsed,
 * not JSON 400 — then each field (400, naming it). Every query names the caller: WHERE user_id = the user. No paid call,
 * and no rate limit — the account writes its own words, as the chart's sub-accounts PATCH writes without one
 * (src/app/api/chart-of-accounts/sub-accounts/route.ts). No text is ever logged: a fault is told by its name and its code
 * alone (faultOf).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { HAND_SOURCE, TEXT_KIND_OF, faultOf, fieldsOf, logRowOf, readBody, statusOf, strayFieldOf, taskNameOf, textOf, textRefOf, type TextKind } from '@/lib/worklog/worklog';
import { TEXT_COLUMNS, keyTakenWords, loggedWords, unknownFieldWords, type TextColumn } from '@/lib/worklog/worklogWords';

/** The blank row's fields. */
const FIELDS: readonly string[] = ['name', ...TEXT_COLUMNS, 'status'];

/** A unique violation on (user_id, key): the key went into the log between the look and the write. */
const isKeyTaken = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && Array.isArray(error.meta?.target) && (error.meta.target as unknown[]).includes('key');

export async function GET() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const tasks = await prisma.work_log_tasks.findMany({
      where: { user_id: user.id },
      orderBy: [{ last_at: 'desc' }, { key: 'asc' }],
      select: {
        key: true, title: true, status: true, first_at: true, last_at: true,
        events: { where: { user_id: user.id }, orderBy: [{ at: 'asc' }, { created_at: 'asc' }], select: { kind: true, source: true, at: true, text: true, pr_number: true } },
      },
    });
    return NextResponse.json({ rows: tasks.map(logRowOf) });
  } catch (error) {
    return failClosedResponse('Work log GET', 'Failed to read the work log', faultOf(error));
  }
}

export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, FIELDS);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const name = taskNameOf(sent.name);
    if (!name.ok) return NextResponse.json({ error: name.words, field: name.field }, { status: 400 });
    // Each text given — a column left out is no text — checked by its column, then keyed by its ref.
    const texts: { column: TextColumn; kind: TextKind; text: string; ref: string }[] = [];
    for (const column of TEXT_COLUMNS) {
      if (!Object.hasOwn(sent, column)) continue;
      const read = textOf(column, sent[column]);
      if (!read.ok) return NextResponse.json({ error: read.words, field: read.field }, { status: 400 });
      const kind = TEXT_KIND_OF[column];
      texts.push({ column, kind, text: read.text, ref: textRefOf(name.key, kind, read.text) });
    }
    const status = statusOf(sent.status);
    if (!status.ok) return NextResponse.json({ error: status.words, field: status.field }, { status: 400 });

    const now = new Date();
    let created: { id: string } | null;
    try {
      created = await prisma.$transaction(async (tx) => {
        const taken = await tx.work_log_tasks.findFirst({ where: { user_id: user.id, key: name.key }, select: { id: true } });
        if (taken) return null;
        const task = await tx.work_log_tasks.create({
          data: { user_id: user.id, key: name.key, title: name.title, status: status.status, first_at: now, last_at: now },
          select: { id: true },
        });
        for (const t of texts) {
          await tx.work_log_events.create({ data: { user_id: user.id, task_id: task.id, kind: t.kind, at: now, source: HAND_SOURCE, ref: t.ref, text: t.text }, select: { id: true } });
        }
        return task;
      });
    } catch (error) {
      if (!isKeyTaken(error)) throw error;
      created = null;
    }
    if (created === null) return NextResponse.json({ error: keyTakenWords(name.key), field: 'name' }, { status: 409 });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: loggedWords(name.key) },
      target: { table: 'work_log_tasks', id: created.id },
      payload: { after: { key: name.key, status: status.status, texts: texts.map((t) => ({ column: t.column, length: Array.from(t.text).length, ref: t.ref })) } },
    });
    return NextResponse.json({ key: name.key }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Work log POST', 'Failed to log the task', faultOf(error));
  }
}
