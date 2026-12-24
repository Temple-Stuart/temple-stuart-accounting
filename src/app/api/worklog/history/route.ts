/**
 * POST /api/worklog/history — WORKLOG-01e (Alex, 2026-12-24): LOAD THE PAST. The file one git command makes (src/lib/worklog/historyWords.ts
 * HISTORY_COMMAND) fills the caller's work log with the pull requests and commits it holds. Behind the cookie: NOT public. No paid call.
 *
 * The body is the file as it stands. Two steps, by ?step=:
 *   check — what the file holds and what of it is new to the log, { pulls, commits, from, to, newPulls, newCommits }. NOTHING IS WRITTEN.
 *   load  — what is new is written, in ONE transaction, all of it or none; answered { pulls, commits }, the counts written.
 *
 * In order, each refused by name: the cookie (401), the user (404), the step (400), the account's own limit — thirty tries an hour, the durable
 * limiter (429 with Retry-After), before a byte of the body is read — the size (at most 4 MiB, 413, before it is read whole), the bytes as
 * UTF-8 (400), the file by the rules (400, src/lib/worklog/history.ts pastOf).
 *
 * THE LOAD'S TRANSACTION, in order:
 *   1  FIRST the account's hookup row, held as every one of GitHub's deliveries holds it (src/app/api/webhooks/github/[hook]/route.ts): a delivery
 *      lands before the load or after it, never between. An account with no hookup has no row to hold, and no delivery to wait for.
 *   2  the log as it stands THEN, and the plan made from it — never from what the check read.
 *   3  the new tasks, each id made here so its facts can name it; 4 the new facts, source 'import'; 5 the commits that waited, joined to their
 *      tasks; 6 each task of the log that changed: its status and its span.
 * No create skips a duplicate: the plan is made under the hookup's row, so a duplicate means another hand wrote the same key or fact meanwhile —
 * the unique index refuses the whole load, nothing is kept, and pressed again it is right.
 * After it, when it wrote anything, ONE audit row: counts and days alone, never a title, never a subject. When nothing is new, nothing is written
 * past the hookup's row, and no audit row. Every query names the caller. A fault is told by its name and code alone (faultOf).
 */
import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { rateLimit, RateLimitError } from '@/lib/rateLimit';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { faultOf, readBytes } from '@/lib/worklog/worklog';
import { IMPORT_SOURCE, checkOf, pastOf, planOf, type LogAsRead } from '@/lib/worklog/history';
import { FILE_TOO_LARGE_WORDS, HISTORY_MAX_BYTES, NOT_THE_FILE_WORDS, STEP_UNKNOWN_WORDS, TOO_MANY_TRIES_WORDS, pastLoadedWords, type HistoryStep } from '@/lib/worklog/historyWords';

export const maxDuration = 120;

/** The rows one statement writes: a statement takes at most 32,767 values, and a fact is twelve — a thousand of them stay well under it. */
const LOT_ROWS = 1_000;
function lotsOf<T>(rows: readonly T[]): T[][] {
  const lots: T[][] = [];
  for (let at = 0; at < rows.length; at += LOT_ROWS) lots.push(rows.slice(at, at + LOT_ROWS));
  return lots;
}

const refused = (status: number, words: string) => NextResponse.json({ error: words }, { status });
const isStep = (value: string): value is HistoryStep => value === 'check' || value === 'load';

/** The caller's log as it stands: the facts FIRST, then the tasks. No route deletes a task, so a fact read first always finds its task in the read after it. */
async function logAsRead(db: Prisma.TransactionClient, userId: string): Promise<LogAsRead> {
  const facts = await db.work_log_events.findMany({ where: { user_id: userId }, select: { ref: true, kind: true, at: true, pr_number: true, task_id: true } });
  const tasks = await db.work_log_tasks.findMany({ where: { user_id: userId }, select: { id: true, key: true, status: true, first_at: true, last_at: true } });
  return { facts, tasks };
}

export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const steps = new URL(request.url).searchParams.getAll('step');
    if (steps.length !== 1 || !isStep(steps[0])) return refused(400, STEP_UNKNOWN_WORDS);
    const step = steps[0];

    try {
      await rateLimit(`worklog-history:${user.id}`, { limit: 30, windowSeconds: 3600 });
    } catch (error) {
      if (!(error instanceof RateLimitError)) throw error;
      return NextResponse.json({ error: TOO_MANY_TRIES_WORDS }, { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } });
    }

    const body = await readBytes(request, HISTORY_MAX_BYTES, FILE_TOO_LARGE_WORDS);
    if (!body.ok) return refused(body.status, body.words);
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(body.bytes);
    } catch {
      return refused(400, NOT_THE_FILE_WORDS);
    }
    const read = pastOf(text);
    if (!read.ok) return refused(400, read.words);
    const past = read.past;

    if (step === 'check') return NextResponse.json(checkOf(past, planOf(past, await logAsRead(prisma, user.id))));

    const now = new Date();
    const plan = await prisma.$transaction(async (tx) => {
      // 1 — the hookup's row, FIRST: a delivery of GitHub's waits on it, or this load does.
      await tx.work_log_github_hooks.updateMany({ where: { user_id: user.id }, data: { updated_at: now } });
      // 2 — the log as it stands now, and the plan from it.
      const log = await logAsRead(tx, user.id);
      const planned = planOf(past, log);

      const newTasks = planned.tasks.map((task) => ({ id: randomUUID(), user_id: user.id, ...task }));
      const idOfKey = new Map([...log.tasks, ...newTasks].map((task): [string, string] => [task.key, task.id]));
      const taskIdOf = (key: string): string => {
        const id = idOfKey.get(key);
        if (id === undefined) throw new Error('worklog history: a planned fact is on a task that is not in the plan');
        return id;
      };
      const newFacts = planned.facts.map(({ key, fact }) => ({ user_id: user.id, task_id: taskIdOf(key), source: IMPORT_SOURCE, ...fact }));

      // 3, 4 — the new tasks, then the facts that name them.
      for (const lot of lotsOf(newTasks)) await tx.work_log_tasks.createMany({ data: lot });
      for (const lot of lotsOf(newFacts)) await tx.work_log_events.createMany({ data: lot });
      // 5 — the commits that waited: each joins its task, while it still waits.
      for (const { key, refs } of planned.joined) await tx.work_log_events.updateMany({ where: { user_id: user.id, ref: { in: [...refs] }, task_id: null }, data: { task_id: taskIdOf(key) } });
      // 6 — the log's own tasks that changed.
      for (const { id, status, first_at, last_at } of planned.changed) await tx.work_log_tasks.update({ where: { id, user_id: user.id }, data: { status, first_at, last_at }, select: { id: true } });
      return planned;
    }, { maxWait: 10_000, timeout: 100_000 });

    if (plan.facts.length > 0 || plan.joined.length > 0) {
      const { from, to } = checkOf(past, plan);
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'system_other', description: pastLoadedWords(plan.newPulls, plan.newCommits) },
        target: { table: 'work_log_tasks' },
        payload: { after: { pulls: plan.newPulls, commits: plan.newCommits, tasks: plan.tasks.length, from, to } },
      });
    }
    return NextResponse.json({ pulls: plan.newPulls, commits: plan.newCommits });
  } catch (error) {
    return failClosedResponse('Work log history POST', 'Failed to load the past', faultOf(error));
  }
}
