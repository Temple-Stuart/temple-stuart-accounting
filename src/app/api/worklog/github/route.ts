/**
 * /api/worklog/github — WORKLOG-01c (Alex, 2026-12-22): AN ACCOUNT'S GITHUB HOOKUP — its address, and whether GitHub has
 * reached it. Behind the cookie: NOT public (only /api/webhooks/github is, src/middleware.ts).
 *
 * GET answers { hook: null } — none made yet — or { hook: { key, repo, lastDeliveryAt } }: the address's key, the
 * repository GitHub bound to it (null until its first signed delivery) and that delivery's instant.
 * POST — "connect GitHub" pressed — makes the hookup when none stands: its key eight random bytes in hex, its secret
 * thirty-two random bytes in hex, kept ONLY through tokenCipher (encryptToken) — the secret itself is never stored, answered
 * or logged here. 201 when made, with ONE audit row (the hookup's key, never its secret or its cipher); 200 with the one that
 * stood — one per account (the unique user_id), so a second made between the look and the write is the one that stood.
 * The secret is read by its own route (src/app/api/worklog/github/secret/route.ts), and nowhere else.
 *
 * In order, each refused by name: the cookie (401), the user (404). Every query names the caller: WHERE user_id = the
 * user. No paid call. A fault is told by its name and code alone (faultOf).
 */
import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { encryptToken } from '@/lib/secrets/tokenCipher';
import { faultOf } from '@/lib/worklog/worklog';
import { HOOK_VIEW_SELECT, hookViewOf } from '@/lib/worklog/github';
import { HOOKUP_MADE_WORDS } from '@/lib/worklog/worklogWords';

/** A unique violation on user_id: the account's hookup was made between the look and the write. */
const isHookStanding = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && Array.isArray(error.meta?.target) && (error.meta.target as unknown[]).includes('user_id');

export async function GET() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const hook = await prisma.work_log_github_hooks.findFirst({ where: { user_id: user.id }, select: HOOK_VIEW_SELECT });
    return NextResponse.json({ hook: hook === null ? null : hookViewOf(hook) });
  } catch (error) {
    return failClosedResponse('Work log GitHub GET', 'Failed to read the GitHub hookup', faultOf(error));
  }
}

export async function POST() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const stood = await prisma.work_log_github_hooks.findFirst({ where: { user_id: user.id }, select: HOOK_VIEW_SELECT });
    if (stood !== null) return NextResponse.json({ hook: hookViewOf(stood) }, { status: 200 });

    const key = randomBytes(8).toString('hex');
    const secretCipher = encryptToken(randomBytes(32).toString('hex'));
    let made: { id: string; hook_key: string; repo_name: string | null; last_delivery_at: Date | null };
    try {
      made = await prisma.work_log_github_hooks.create({ data: { user_id: user.id, hook_key: key, secret_cipher: secretCipher }, select: { id: true, ...HOOK_VIEW_SELECT } });
    } catch (error) {
      if (!isHookStanding(error)) throw error;
      const now = await prisma.work_log_github_hooks.findFirst({ where: { user_id: user.id }, select: HOOK_VIEW_SELECT });
      if (now === null) throw error;
      return NextResponse.json({ hook: hookViewOf(now) }, { status: 200 });
    }

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: HOOKUP_MADE_WORDS },
      target: { table: 'work_log_github_hooks', id: made.id },
      payload: { after: { key: made.hook_key } },
    });
    return NextResponse.json({ hook: hookViewOf(made) }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Work log GitHub POST', 'Failed to connect GitHub', faultOf(error));
  }
}
