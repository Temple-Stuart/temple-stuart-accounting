/**
 * /api/worklog/github/secret — WORKLOG-01c (Alex, 2026-12-22): AN ACCOUNT'S GITHUB SECRET, shown to its own account alone.
 * Behind the cookie: NOT public (only /api/webhooks/github is, src/middleware.ts).
 *
 * POST answers { secret } — decrypted from tokenCipher's ciphertext, for "show" and "copy" — with Cache-Control: no-store,
 * and writes ONE audit row that it was shown (the hookup, never the secret). The ONLY answer anywhere that holds the secret.
 * PUT makes a new secret — thirty-two random bytes in hex, kept ONLY through tokenCipher (encryptToken) — and answers
 * { ok: true }, never the secret; ONE audit row. The secret in GitHub stops working until the new one is pasted there.
 * No hookup made yet: 404 in words, both.
 *
 * In order, each refused by name: the cookie (401), the user (404), the hookup (404). Every query names the caller: WHERE
 * user_id = the user. No paid call. Never logged, never in an audit row: the secret, its cipher. A fault is told by its name
 * and code alone (faultOf).
 */
import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { decryptToken, encryptToken } from '@/lib/secrets/tokenCipher';
import { faultOf } from '@/lib/worklog/worklog';
import { NO_HOOKUP_WORDS, SECRET_RENEWED_WORDS, SECRET_SHOWN_WORDS } from '@/lib/worklog/worklogWords';

export async function POST() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const hook = await prisma.work_log_github_hooks.findFirst({ where: { user_id: user.id }, select: { id: true, secret_cipher: true } });
    if (!hook) return NextResponse.json({ error: NO_HOOKUP_WORDS }, { status: 404 });
    const secret = decryptToken(hook.secret_cipher);

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: SECRET_SHOWN_WORDS },
      target: { table: 'work_log_github_hooks', id: hook.id },
    });
    return NextResponse.json({ secret }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return failClosedResponse('Work log GitHub secret POST', 'Failed to read the GitHub secret', faultOf(error));
  }
}

export async function PUT() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const hook = await prisma.work_log_github_hooks.findFirst({ where: { user_id: user.id }, select: { id: true } });
    if (!hook) return NextResponse.json({ error: NO_HOOKUP_WORDS }, { status: 404 });
    await prisma.work_log_github_hooks.update({ where: { id: hook.id, user_id: user.id }, data: { secret_cipher: encryptToken(randomBytes(32).toString('hex')) }, select: { id: true } });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: SECRET_RENEWED_WORDS },
      target: { table: 'work_log_github_hooks', id: hook.id },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failClosedResponse('Work log GitHub secret PUT', 'Failed to make a new GitHub secret', faultOf(error));
  }
}
