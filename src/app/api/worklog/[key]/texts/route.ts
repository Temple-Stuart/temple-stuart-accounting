/**
 * /api/worklog/[key]/texts — WORKLOG-01b (Alex, 2026-12-22): ONE MORE TEXT ON A SAVED ROW. The key travels
 * encodeURIComponent'd — '#N' keys hold '#' — and Next hands it decoded.
 *
 * POST { column, text } keeps one 'hand' fact — the column's kind, the text exactly as given, its ref (textRefOf) — and sets
 * the task's last_at = now, in ONE transaction. The same text already kept in that column — its ref — is refused 409 in
 * words, never dropped silently. Then one audit row: the key, the column, and the text's length and ref — never the text.
 *
 * The gate as POST /api/worklog's: the cookie (401), the user (404), the body (over 1 MiB 413 before it is parsed; not
 * JSON 400), each field by name (400). A key of no shape, or of another account, answers the defensive 404 — the same as
 * one never logged. Every query names the caller. No paid call, no rate limit; no text is ever logged (faultOf).
 */
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { ANY_KEY_SHAPE, HAND_SOURCE, TEXT_KIND_OF, columnOf, faultOf, fieldsOf, readBody, strayFieldOf, textOf, textRefOf } from '@/lib/worklog/worklog';
import { TASK_NOT_FOUND_WORDS, TEXT_KEPT_WORDS, pastedWords, unknownFieldWords } from '@/lib/worklog/worklogWords';

/** A unique violation on (user_id, ref): the same text went into the row between the look and the write. */
const isTextKept = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && Array.isArray(error.meta?.target) && (error.meta.target as unknown[]).includes('ref');

export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, ['column', 'text']);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const column = columnOf(sent.column);
    if (!column.ok) return NextResponse.json({ error: column.words, field: column.field }, { status: 400 });
    const text = textOf(column.column, sent.text);
    if (!text.ok) return NextResponse.json({ error: text.words, field: text.field }, { status: 400 });

    const { key } = await params;
    if (!ANY_KEY_SHAPE.test(key)) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });
    const kind = TEXT_KIND_OF[column.column];
    const ref = textRefOf(key, kind, text.text);
    const now = new Date();
    let kept: { id: string } | 'missing' | 'kept';
    try {
      kept = await prisma.$transaction(async (tx) => {
        const task = await tx.work_log_tasks.findFirst({ where: { user_id: user.id, key }, select: { id: true } });
        if (!task) return 'missing' as const;
        const same = await tx.work_log_events.findFirst({ where: { user_id: user.id, ref }, select: { id: true } });
        if (same) return 'kept' as const;
        const fact = await tx.work_log_events.create({ data: { user_id: user.id, task_id: task.id, kind, at: now, source: HAND_SOURCE, ref, text: text.text }, select: { id: true } });
        await tx.work_log_tasks.update({ where: { id: task.id, user_id: user.id }, data: { last_at: now }, select: { id: true } });
        return fact;
      });
    } catch (error) {
      if (!isTextKept(error)) throw error;
      kept = 'kept';
    }
    if (kept === 'missing') return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });
    if (kept === 'kept') return NextResponse.json({ error: TEXT_KEPT_WORDS, field: column.column }, { status: 409 });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: pastedWords(key, column.column) },
      target: { table: 'work_log_events', id: kept.id },
      payload: { after: { key, column: column.column, length: Array.from(text.text).length, ref } },
    });
    return NextResponse.json({ key, column: column.column }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Work log text POST', 'Failed to keep the text', faultOf(error));
  }
}
