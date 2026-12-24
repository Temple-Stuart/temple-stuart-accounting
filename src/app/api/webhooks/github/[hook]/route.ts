/**
 * POST /api/webhooks/github/[hook] — WORKLOG-01c (Alex, 2026-12-22): GITHUB'S DELIVERIES FILL AN ACCOUNT'S WORK LOG.
 *
 * PUBLIC BY RULING (Alex, 2026-12-22): GitHub holds no session. The address's key finds the account's hookup, and GitHub's
 * signature under the account's own secret is the gate — checked over the raw bytes BEFORE any write. POST alone. The
 * middleware lists /api/webhooks/github (src/middleware.ts PUBLIC_PATHS); the ownership law lists this file as a public writer
 * with its two guards (scripts/assert-tool-registry.ts PUBLIC_WRITERS). No paid call. The rules are src/lib/worklog/github.ts.
 *
 * THE ORDER OF ITS CHECKS — each answered before the next is read:
 *   a  the key's shape and the signature header's shape, else 401 { error: 'Unauthorized' }; a declared length over 4 MiB,
 *      413. No query yet, and no byte of the body read.
 *   b  ONE read: the hookup, by its key. None is the same 401, word for word — an address that names no hookup is told
 *      nothing a wrong signature is not.
 *   c  the raw bytes as sent, through the work log's one byte reader (readBytes), at most 4 MiB, else 413.
 *   d  the signature over those bytes, under the secret tokenCipher decrypts (isSignedBy: constant time): a mismatch is
 *      the same 401; the cipher refused (its key gone, or a cipher tampered with) is a 500 through failClosedResponse.
 *   e  the hookup's own limit, 120 deliveries a minute (rateLimit worklog-github:<key>) — after the signature, so no one
 *      without the secret spends it — else 429 with Retry-After, the LiteAPI webhook's form.
 *   f  the content type application/json, else 415 in words; the bytes as UTF-8 JSON, else 400; the event's and the
 *      delivery's headers; the repository (none: "Add the webhook on a repository"); the event's own reader — each refusal
 *      400, naming the field, never its value.
 *   g  ONE transaction holds g and h. The bind: an update WHERE the hookup is the account's AND no repository is bound;
 *      zero rows → read it again and judge: another repository's id → 409 "This address is connected to another
 *      repository", nothing written; the same id → its name follows a rename. The hookup's own row is the transaction's
 *      first write, so one hookup's deliveries land one at a time (each waits on that row) — two never race to make a task.
 *   h  last_delivery_at = the arrival; then what the event asks (github.ts workOf):
 *        ping, and every other event — nothing more.
 *        push — to a branch, not deleted, not the default: each distinct commit with a subject is a 'commit' fact (ref
 *          'commit:' and its sha, its sha, its timestamp, its subject alone, its branch, source 'github') on the task of the
 *          latest PR opened from that branch — unless that PR merged, or there is none: then it waits (task_id null) for its
 *          PR. Each is written once (skipDuplicates); a commit with no subject is skipped.
 *        pull_request — opened, reopened and closed, the repository's own alone (never a fork's): its task is the one its
 *          'pr:N:opened' fact names, else its key's (a task of that key, made by hand, is joined), else a new one (first_at = last_at =
 *          its creation). Its facts: pr:N:opened; on its close, pr:N:merged (the merge commit, the base branch) or
 *          pr:N:closed; reopened removes the closed one. The commits waiting on its head branch join its task.
 *        deployment_status — a success in production alone: the merged PR whose merge commit is the sha deployed goes live
 *          (pr:N:live: the deploy's instant, its number, the sha), with every other PR merged into the same branch at or before it whose task still
 *          reads Merged. A sha of no merged PR: nothing. WORKLOG-01e (2026-12-24): it moves only PRs GitHub told the log of, never one loaded from git history.
 *      Every task touched: first_at and last_at widen to its facts, and its status is the latest PR fact's (github.ts).
 *   i  200 { ok: true, event, added, skipped } — the facts written, and those named but not (already kept, not distinct,
 *      no subject).
 *   j  ONE audit row, on the bind alone (external_integration, system_other: the hookup, the repository's id and name,
 *      the delivery's GUID its request id). No audit row per delivery: its facts are themselves the record, and
 *      last_delivery_at its instant.
 * Every query after b names the hookup's own account (hook.user_id). NEVER KEPT, ANSWERED OR LOGGED: the payload beyond the
 * fields named above, a commit's whole message (its subject alone), the secret, its cipher, the signature. A fault is
 * logged by its name and code alone (faultOf).
 */
import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { rateLimit, RateLimitError } from '@/lib/rateLimit';
import { decryptToken } from '@/lib/secrets/tokenCipher';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { declaresOver, faultOf, jsonOf, readBytes } from '@/lib/worklog/worklog';
import {
  DELIVERY_HEADER, DELIVERY_SHAPE, EVENT_HEADER, EVENT_SHAPE, HOOK_BODY_MAX_BYTES, HOOK_KEY_SHAPE, SIGNATURE_HEADER, SIGNATURE_SHAPE,
  commitFactsOf, githubStatusOf, isJsonContentType, isSignedBy, liveFactOf, prFactsOf, prKeyOf, prRefOf, repositoryOf, spanOf, workOf,
  type DeployStatus, type FactDraft, type PullRequest, type Push, type Work,
} from '@/lib/worklog/github';
import { CONTENT_TYPE_REFUSED_WORDS, HOOK_TOO_LARGE_WORDS, OTHER_REPOSITORY_WORDS, deliveryFieldWords, repositoryBoundWords } from '@/lib/worklog/worklogWords';

type Tx = Prisma.TransactionClient;
/** What one delivery wrote: the facts added, and the ones it named that were not. */
interface Counted {
  readonly added: number;
  readonly skipped: number;
}
const NOTHING: Counted = { added: 0, skipped: 0 };

const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
const refused = (status: number, words: string, field?: string) => NextResponse.json(field === undefined ? { error: words } : { error: words, field }, { status });

/** Facts as the work log's rows: the hookup's account, the task each joins (or none: a commit that waits), source 'github'. */
const rowsOf = (userId: string, taskId: string | null, facts: readonly FactDraft[]) => facts.map((f) => ({ user_id: userId, task_id: taskId, source: 'github', ...f }));

/** Each task touched: its span widened to take in its facts; its status the latest PR fact's — kept when it holds none. */
async function settle(tx: Tx, userId: string, taskIds: readonly string[]): Promise<void> {
  for (const id of new Set(taskIds)) {
    const task = await tx.work_log_tasks.findFirst({
      where: { id, user_id: userId },
      select: { first_at: true, last_at: true, events: { where: { user_id: userId }, select: { kind: true, at: true } } },
    });
    if (task === null) throw new Error('github hook: the task a fact was written to is gone');
    const span = spanOf(task.first_at, task.last_at, task.events.map((e) => e.at));
    const status = githubStatusOf(task.events);
    await tx.work_log_tasks.update({
      where: { id, user_id: userId },
      data: status === null ? { first_at: span.first, last_at: span.last } : { first_at: span.first, last_at: span.last, status },
    });
  }
}

/** A push: its distinct commits with a subject, on the task of the latest PR opened from its branch — unless it merged — else waiting. */
async function logPush(tx: Tx, userId: string, push: Push): Promise<Counted> {
  const facts = commitFactsOf(push);
  if (facts.length === 0) return { added: 0, skipped: push.commits.length };
  const opened = await tx.work_log_events.findFirst({
    where: { user_id: userId, kind: 'pr_opened', branch: push.branch },
    orderBy: [{ at: 'desc' }, { pr_number: 'desc' }],
    select: { pr_number: true, task_id: true },
  });
  let taskId: string | null = null;
  if (opened !== null) {
    if (opened.pr_number === null) throw new Error('github hook: a PR opening with no number');
    const merged = await tx.work_log_events.findFirst({ where: { user_id: userId, ref: prRefOf(opened.pr_number, 'merged') }, select: { id: true } });
    if (merged === null) taskId = opened.task_id;
  }
  const { count } = await tx.work_log_events.createMany({ data: rowsOf(userId, taskId, facts), skipDuplicates: true });
  if (taskId !== null && count > 0) await settle(tx, userId, [taskId]);
  return { added: count, skipped: push.commits.length - count };
}

/** A PR opened, reopened or closed: its task found or made, its facts, the closed fact gone on reopening, its branch's waiting commits. */
async function logPullRequest(tx: Tx, userId: string, pr: PullRequest): Promise<Counted> {
  const facts = prFactsOf(pr);
  const opened = await tx.work_log_events.findFirst({ where: { user_id: userId, ref: prRefOf(pr.number, 'opened') }, select: { task_id: true } });
  let taskId = opened === null ? null : opened.task_id;
  if (taskId === null) {
    const named = prKeyOf(pr.number, pr.title);
    const keyed = await tx.work_log_tasks.findFirst({ where: { user_id: userId, key: named.key }, select: { id: true } });
    // A new task opens as its PR does ('pr_open', at its creation); settle below sets its latest status and its span.
    taskId = keyed !== null ? keyed.id : (await tx.work_log_tasks.create({
      data: { user_id: userId, key: named.key, title: named.title, status: 'pr_open', first_at: pr.createdAt, last_at: pr.createdAt },
      select: { id: true },
    })).id;
  }
  const { count } = await tx.work_log_events.createMany({ data: rowsOf(userId, taskId, facts), skipDuplicates: true });
  if (pr.action === 'reopened') await tx.work_log_events.deleteMany({ where: { user_id: userId, ref: prRefOf(pr.number, 'closed') } });
  await tx.work_log_events.updateMany({ where: { user_id: userId, kind: 'commit', task_id: null, branch: pr.headBranch }, data: { task_id: taskId } });
  await settle(tx, userId, [taskId]);
  return { added: count, skipped: facts.length - count };
}

/** A deploy live in production: the PR merged as the sha deployed goes live, with every one merged into its branch before it still Merged — PRs GitHub told the log of alone (source 'github'): one loaded from git history names no branch, and no deploy moves it (WORKLOG-01e, 2026-12-24). */
async function logDeploy(tx: Tx, userId: string, deploy: DeployStatus): Promise<Counted> {
  const merged = await tx.work_log_events.findFirst({
    where: { user_id: userId, kind: 'pr_merged', source: 'github', sha: deploy.sha },
    orderBy: [{ at: 'desc' }],
    select: { pr_number: true, branch: true, at: true },
  });
  if (merged === null) return NOTHING;
  if (merged.branch === null) throw new Error('github hook: a merged PR fact with no branch');
  const before = await tx.work_log_events.findMany({
    where: { user_id: userId, kind: 'pr_merged', source: 'github', branch: merged.branch, at: { lte: merged.at } },
    select: { pr_number: true, task_id: true },
  });
  const ids = before.map((b) => b.task_id).filter((id): id is string => id !== null);
  const stillMerged = await tx.work_log_tasks.findMany({ where: { user_id: userId, id: { in: ids }, status: 'merged' }, select: { id: true } });
  const rows: ReturnType<typeof rowsOf> = [];
  for (const b of before) {
    if (b.pr_number === null || b.task_id === null) throw new Error('github hook: a merged PR fact with no number or no task');
    if (b.pr_number !== merged.pr_number && !stillMerged.some((t) => t.id === b.task_id)) continue;
    rows.push(...rowsOf(userId, b.task_id, [liveFactOf(b.pr_number, deploy)]));
  }
  const { count } = await tx.work_log_events.createMany({ data: rows, skipDuplicates: true });
  await settle(tx, userId, rows.map((r) => r.task_id).filter((id): id is string => id !== null));
  return { added: count, skipped: rows.length - count };
}

/** What the delivery asked of the work log, written for the hookup's account. */
async function logWork(tx: Tx, userId: string, work: Work): Promise<Counted> {
  if (work.kind === 'push') return logPush(tx, userId, work.push);
  if (work.kind === 'pull_request') return logPullRequest(tx, userId, work.pr);
  if (work.kind === 'deploy') return logDeploy(tx, userId, work.deploy);
  return NOTHING;
}

export async function POST(request: Request, { params }: { params: Promise<{ hook: string }> }) {
  const arrival = new Date();
  try {
    // a — the address's key and the signature's shape, and the length the request declares: no query, no byte read.
    const { hook: key } = await params;
    const signature = request.headers.get(SIGNATURE_HEADER);
    if (!HOOK_KEY_SHAPE.test(key) || signature === null || !SIGNATURE_SHAPE.test(signature)) return unauthorized();
    if (declaresOver(request, HOOK_BODY_MAX_BYTES)) return refused(413, HOOK_TOO_LARGE_WORDS);

    // b — the hookup, by its key: the one read before the signature.
    const hook = await prisma.work_log_github_hooks.findUnique({
      where: { hook_key: key },
      select: { id: true, user_id: true, hook_key: true, secret_cipher: true, repo_id: true },
    });
    if (hook === null) return unauthorized();

    // c — the raw bytes, as sent.
    const body = await readBytes(request, HOOK_BODY_MAX_BYTES, HOOK_TOO_LARGE_WORDS);
    if (!body.ok) return refused(body.status, body.words);

    // d — GitHub's signature over those bytes, under the account's own secret: before any write.
    if (!isSignedBy(decryptToken(hook.secret_cipher), body.bytes, signature)) return unauthorized();

    // e — the hookup's own limit.
    try {
      await rateLimit(`worklog-github:${hook.hook_key}`, { limit: 120, windowSeconds: 60 });
    } catch (err) {
      if (err instanceof RateLimitError) {
        console.error('[GitHub webhook] rate limited — nothing landed:', { retryAfterSeconds: err.retryAfterSeconds });
        return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } });
      }
      return failClosedResponse('GitHub webhook rate limit', 'Webhook refused', faultOf(err), 503);
    }

    // f — what was sent, read: its type, its JSON, its two headers, its repository, its event.
    if (!isJsonContentType(request.headers.get('content-type'))) return refused(415, CONTENT_TYPE_REFUSED_WORDS);
    const parsed = jsonOf(body.bytes);
    if (!parsed.ok) return refused(parsed.status, parsed.words);
    const event = request.headers.get(EVENT_HEADER);
    if (event === null || !EVENT_SHAPE.test(event)) return refused(400, deliveryFieldWords('X-GitHub-Event'), 'X-GitHub-Event');
    const delivery = request.headers.get(DELIVERY_HEADER);
    if (delivery === null || !DELIVERY_SHAPE.test(delivery)) return refused(400, deliveryFieldWords('X-GitHub-Delivery'), 'X-GitHub-Delivery');
    const repository = repositoryOf(parsed.value);
    if (!repository.ok) return refused(400, repository.words, repository.field);
    const work = workOf(event, parsed.value, repository.value);
    if (!work.ok) return refused(400, work.words, work.field);

    // g + h — the bind and the delivery's facts, in one transaction.
    const repo = repository.value;
    const done = await prisma.$transaction(async (tx) => {
      const bind = await tx.work_log_github_hooks.updateMany({
        where: { id: hook.id, user_id: hook.user_id, repo_id: null },
        data: { repo_id: repo.id, repo_name: repo.name, last_delivery_at: arrival },
      });
      if (bind.count === 0) {
        const bound = await tx.work_log_github_hooks.findFirst({ where: { id: hook.id, user_id: hook.user_id }, select: { repo_id: true } });
        if (bound === null) return 'gone' as const;
        if (bound.repo_id !== BigInt(repo.id)) return 'another' as const;
        await tx.work_log_github_hooks.updateMany({ where: { id: hook.id, user_id: hook.user_id }, data: { repo_name: repo.name, last_delivery_at: arrival } });
      }
      const counted = await logWork(tx, hook.user_id, work.value);
      return { bound: bind.count === 1, ...counted };
    });
    if (done === 'gone') return unauthorized();
    if (done === 'another') return refused(409, OTHER_REPOSITORY_WORDS);

    // j — the bind's one audit row: the hookup, the repository, the delivery.
    if (done.bound) {
      await writeAuditLog({
        actor: { user_id: hook.user_id, type: 'external_integration' },
        action: { type: 'system_other', description: repositoryBoundWords(repo.name) },
        target: { table: 'work_log_github_hooks', id: hook.id },
        payload: { after: { repo_id: repo.id, repo_name: repo.name } },
        request_id: delivery,
      });
    }

    // i — what landed.
    return NextResponse.json({ ok: true, event, added: done.added, skipped: done.skipped });
  } catch (error) {
    return failClosedResponse('GitHub webhook', 'Webhook failed', faultOf(error));
  }
}
