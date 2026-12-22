/**
 * WORKLOG-01c (Alex, 2026-12-22) — CONNECT GITHUB: THE HOOKUP'S RULES, here and only here.
 *
 * Each account gets its own address and its own secret, and its repository's pull requests, commits and deploys then fill
 * its work log by themselves. GitHub's route (src/app/api/webhooks/github/[hook]/route.ts) reads every delivery through
 * these rules, and nothing else holds one. The authority is GitHub Docs, cited where each rule stands below: "Validating
 * webhook deliveries" (the signature), "Webhook events and payloads" (the headers, the 25 MB cap and the four events read
 * here) and "Handling failed webhook deliveries" (a delivery not answered within 10 seconds is recorded as failed, and
 * GitHub does not redeliver one by itself).
 *   · THE SIGNATURE — X-Hub-Signature-256 is 'sha256=' and the lowercase hex of HMAC-SHA256 under the account's own secret,
 *     over the delivery's RAW bytes as sent (never the parsed JSON), compared in constant time through the house's
 *     constantTimeEqual (src/lib/webhooks/liteapiWebhook.ts: the same length, then timingSafeEqual).
 *   · THE READERS — the repository every delivery names, and one reader per event: push, pull_request, deployment_status.
 *     Each field is read by its shape and a refusal names the field, never its value; a branch over 255 characters is
 *     refused by name (work_log_events.branch is VARCHAR(255)).
 *   · A COMMIT'S SUBJECT — its message's first line that is not blank, trimmed, whole. Only the subject is ever kept.
 *   · A PR'S KEY — the task key its title starts with, by the work log's own rule (taskNameOf), else '#N'; the title trimmed.
 *   · THE STATUS GITHUB SETS — a task's latest PR fact's (a tie broken opened < closed < merged < live); a task with none
 *     keeps its own. And its span: first_at and last_at widen to take in its facts.
 *   · THE ADDRESS — the origin, /api/webhooks/github/ and the key, with no doubled slash: ./githubAddress.ts, re-exported
 *     here — a leaf of its own because the panel draws it in the browser, and this file reaches node:crypto (Alex's ruling,
 *     2026-12-22).
 * Pure: no database, no clock, no console. The words are src/lib/worklog/worklogWords.ts.
 */
import { createHmac } from 'node:crypto';
import { constantTimeEqual } from '@/lib/webhooks/liteapiWebhook';
import { TEXT_MAX, TITLE_MAX, taskNameOf, type FactKind, type Refusal } from './worklog';
import { NO_REPOSITORY_WORDS, deliveryFieldBlankWords, deliveryFieldTooLongWords, deliveryFieldWords, type WorkStatus } from './worklogWords';

export { GITHUB_HOOK_PATH, githubAddressOf } from './githubAddress';

// ─── the address's key, the headers, the cap ─────────────────────────────────

/** The address's own part: sixteen lowercase hex (work_log_github_hooks_key_shape) — eight random bytes, hex. */
export const HOOK_KEY_SHAPE = /^[0-9a-f]{16}$/;
/** GitHub's three headers, as a Request's headers read them (lowercase): the signature (GitHub Docs, "Validating webhook deliveries"), the event and the delivery's GUID (GitHub Docs, "Webhook events and payloads"). */
export const SIGNATURE_HEADER = 'x-hub-signature-256';
export const EVENT_HEADER = 'x-github-event';
export const DELIVERY_HEADER = 'x-github-delivery';
/** A signature's shape: 'sha256=' and sixty-four lowercase hex (GitHub Docs, "Validating webhook deliveries"). */
export const SIGNATURE_SHAPE = /^sha256=[0-9a-f]{64}$/;
/** An event's name, as GitHub spells it (push, pull_request, deployment_status, ping, …: GitHub Docs, "Webhook events and payloads"). */
export const EVENT_SHAPE = /^[a-z_]{1,64}$/;
/** A delivery's GUID — the bind's audit row keeps it as its request id. */
export const DELIVERY_SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;
/**
 * A delivery's body: at most 4 MiB, refused 413 by name before it is read whole — this step's cap, where GitHub caps a payload
 * at 25 MB (GitHub Docs, "Webhook events and payloads"). A delivery refused shows as failed in GitHub's own delivery log, and
 * GitHub does not redeliver it by itself (GitHub Docs, "Handling failed webhook deliveries").
 */
export const HOOK_BODY_MAX_BYTES = 4 * 1024 * 1024;

// ─── the hookup as its account reads it ──────────────────────────────────────

/**
 * An account's hookup as GET and POST /api/worklog/github answer it: its key, and the repository bound with its last delivery's
 * instant — both, or neither until GitHub's first signed delivery (the bind writes both at once). Never its secret.
 */
export type HookView =
  | { readonly key: string; readonly repo: null; readonly lastDeliveryAt: null }
  | { readonly key: string; readonly repo: string; readonly lastDeliveryAt: string };
/** The columns a hookup's view reads — never secret_cipher. */
export const HOOK_VIEW_SELECT = { hook_key: true, repo_name: true, last_delivery_at: true } as const;

/** A hookup's row → its view. A repository with no delivery, or a delivery with no repository, is no row the routes write: thrown by name. */
export function hookViewOf(row: { readonly hook_key: string; readonly repo_name: string | null; readonly last_delivery_at: Date | null }): HookView {
  if (row.repo_name === null && row.last_delivery_at === null) return { key: row.hook_key, repo: null, lastDeliveryAt: null };
  if (row.repo_name !== null && row.last_delivery_at !== null) return { key: row.hook_key, repo: row.repo_name, lastDeliveryAt: row.last_delivery_at.toISOString() };
  throw new Error('github hookup: a repository with no delivery, or a delivery with no repository');
}

// ─── the signature ───────────────────────────────────────────────────────────

/** The signature GitHub sends for these bytes under this secret: 'sha256=' and the HMAC-SHA256's lowercase hex (GitHub Docs, "Validating webhook deliveries"). */
export function signatureOf(secret: string, bytes: Uint8Array): string {
  return `sha256=${createHmac('sha256', secret).update(bytes).digest('hex')}`;
}

/** These raw bytes were signed with this secret: the signature given is theirs, compared in constant time — never with === (GitHub Docs, "Validating webhook deliveries"). */
export function isSignedBy(secret: string, bytes: Uint8Array, given: string): boolean {
  return constantTimeEqual(given, signatureOf(secret, bytes));
}

// ─── the readers ─────────────────────────────────────────────────────────────

/** A read: the value, or the refusal naming its field. */
export type Read<T> = { readonly ok: true; readonly value: T } | Refusal;
type Fields = Record<string, unknown>;

const objectOf = (value: unknown): Fields | null => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Fields) : null);
const refuse = (field: string, words: string): Refusal => ({ ok: false, field, words });
const notGitHubs = (field: string): Refusal => refuse(field, deliveryFieldWords(field));
const isPositiveId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** A sha as GitHub writes it: forty lowercase hex (work_log_events_sha_shape). */
export const SHA_SHAPE = /^[0-9a-f]{40}$/;
/** owner/name as GitHub spells it (work_log_github_hooks_repo_name_shape). */
export const REPO_NAME_SHAPE = /^[A-Za-z0-9_.-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/;
/** An instant as GitHub writes it: ISO 8601 with Z or an offset. */
const INSTANT_SHAPE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
/** work_log_events.branch is VARCHAR(255). */
export const BRANCH_MAX = 255;
/** GitHub's push payload names at most 2,048 commits (GitHub Docs, "Webhook events and payloads": push). */
export const PUSH_COMMITS_MAX = 2048;
/** A PR's number, as the work log's refs and keys hold it: 1 to 9,999,999. */
export const PR_NUMBER_MAX = 9_999_999;

/** An instant GitHub wrote, or null for none of its shape. */
function instantOf(value: unknown): Date | null {
  if (typeof value !== 'string' || !INSTANT_SHAPE.test(value)) return null;
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? null : at;
}

/** An instant that may be null: its value, null, or the refusal. */
function nullableInstant(value: unknown, field: string): Read<Date | null> {
  if (value === null) return { ok: true, value: null };
  const at = instantOf(value);
  return at === null ? notGitHubs(field) : { ok: true, value: at };
}

function instantField(value: unknown, field: string): Read<Date> {
  const at = instantOf(value);
  return at === null ? notGitHubs(field) : { ok: true, value: at };
}

/** A branch: words, at most 255 characters — over that it is refused by name. */
function branchField(value: unknown, field: string): Read<string> {
  if (typeof value !== 'string' || value === '') return notGitHubs(field);
  if (Array.from(value).length > BRANCH_MAX) return refuse(field, deliveryFieldTooLongWords(field, BRANCH_MAX));
  return { ok: true, value };
}

/** The repository a delivery names: GitHub's id for it, its owner/name, its default branch. */
export interface Repository {
  readonly id: number;
  readonly name: string;
  readonly defaultBranch: string;
}

/** A delivery's repository — none at all is "Add the webhook on a repository" (an account's or an organization's hook names none). */
export function repositoryOf(payload: unknown): Read<Repository> {
  const body = objectOf(payload);
  const repository = body === null ? null : objectOf(body.repository);
  if (repository === null) return refuse('repository', NO_REPOSITORY_WORDS);
  if (!isPositiveId(repository.id)) return notGitHubs('repository.id');
  if (typeof repository.full_name !== 'string' || !REPO_NAME_SHAPE.test(repository.full_name)) return notGitHubs('repository.full_name');
  const defaultBranch = branchField(repository.default_branch, 'repository.default_branch');
  if (!defaultBranch.ok) return defaultBranch;
  return { ok: true, value: { id: repository.id, name: repository.full_name, defaultBranch: defaultBranch.value } };
}

/** A commit as a push names it — its subject alone, never its whole message. */
export interface PushedCommit {
  readonly sha: string;
  readonly subject: string | null;
  readonly at: Date;
  readonly distinct: boolean;
}
/** A push the work log logs: to a branch, not deleted, not the repository's default. */
export interface Push {
  readonly branch: string;
  readonly commits: readonly PushedCommit[];
}

const BRANCH_REF = 'refs/heads/';

/** A push → the push the work log logs; null for one it does not (a tag, a deleted branch, the default branch's); or the refusal (GitHub Docs, "Webhook events and payloads": push). */
export function pushOf(payload: unknown, repository: Repository): Read<Push | null> {
  const body = objectOf(payload);
  if (body === null || typeof body.ref !== 'string') return notGitHubs('ref');
  if (!body.ref.startsWith(BRANCH_REF)) return { ok: true, value: null };
  const branch = branchField(body.ref.slice(BRANCH_REF.length), 'ref');
  if (!branch.ok) return branch;
  if (typeof body.deleted !== 'boolean') return notGitHubs('deleted');
  if (body.deleted || branch.value === repository.defaultBranch) return { ok: true, value: null };
  if (!Array.isArray(body.commits) || body.commits.length > PUSH_COMMITS_MAX) return notGitHubs('commits');
  const commits: PushedCommit[] = [];
  for (const [i, value] of body.commits.entries()) {
    const field = (name: string): string => `commits[${i}].${name}`;
    const commit = objectOf(value);
    if (commit === null) return notGitHubs(`commits[${i}]`);
    if (typeof commit.id !== 'string' || !SHA_SHAPE.test(commit.id)) return notGitHubs(field('id'));
    if (typeof commit.message !== 'string') return notGitHubs(field('message'));
    const subject = subjectOf(commit.message);
    if (subject !== null && Array.from(subject).length > TEXT_MAX) return refuse(field('message'), deliveryFieldTooLongWords(field('message'), TEXT_MAX));
    const at = instantField(commit.timestamp, field('timestamp'));
    if (!at.ok) return at;
    if (typeof commit.distinct !== 'boolean') return notGitHubs(field('distinct'));
    commits.push({ sha: commit.id, subject, at: at.value, distinct: commit.distinct });
  }
  return { ok: true, value: { branch: branch.value, commits } };
}

/** The three actions of a PR the work log reads; every other passes by. */
export const PR_ACTIONS = ['opened', 'reopened', 'closed'] as const;
export type PrAction = (typeof PR_ACTIONS)[number];
/** How a PR closed — merged, with its instant and its merge commit; or closed unmerged, with its instant. */
export type Closing = { readonly merged: true; readonly at: Date; readonly sha: string } | { readonly merged: false; readonly at: Date };
/** A PR as the work log reads it. */
export interface PullRequest {
  readonly action: PrAction;
  readonly number: number;
  /** Trimmed; never blank, at most 500 characters. */
  readonly title: string;
  readonly createdAt: Date;
  /** For 'closed' alone; null otherwise. */
  readonly closing: Closing | null;
  readonly headBranch: string;
  /** Null when the fork its head came from is gone. */
  readonly headRepoId: number | null;
  readonly baseBranch: string;
  readonly baseRepoId: number;
}

/** A pull_request delivery → the PR, null for an action the work log does not read, or the refusal by field. A 'closed' with merged true is a merge (GitHub Docs, "Webhook events and payloads": pull_request). */
export function pullRequestOf(payload: unknown): Read<PullRequest | null> {
  const body = objectOf(payload);
  if (body === null || typeof body.action !== 'string') return notGitHubs('action');
  const action = PR_ACTIONS.find((a) => a === body.action);
  if (action === undefined) return { ok: true, value: null };
  const number = body.number;
  if (typeof number !== 'number' || !Number.isInteger(number) || number < 1 || number > PR_NUMBER_MAX) return notGitHubs('number');
  const pr = objectOf(body.pull_request);
  if (pr === null) return notGitHubs('pull_request');
  if (typeof pr.title !== 'string') return notGitHubs('pull_request.title');
  const title = pr.title.trim();
  if (title === '') return refuse('pull_request.title', deliveryFieldBlankWords('pull_request.title'));
  if (Array.from(title).length > TITLE_MAX) return refuse('pull_request.title', deliveryFieldTooLongWords('pull_request.title', TITLE_MAX));
  if (pr.state !== 'open' && pr.state !== 'closed') return notGitHubs('pull_request.state');
  const createdAt = instantField(pr.created_at, 'pull_request.created_at');
  if (!createdAt.ok) return createdAt;
  if (typeof pr.merged !== 'boolean') return notGitHubs('pull_request.merged');
  const mergedAt = nullableInstant(pr.merged_at, 'pull_request.merged_at');
  if (!mergedAt.ok) return mergedAt;
  if (pr.merge_commit_sha !== null && (typeof pr.merge_commit_sha !== 'string' || !SHA_SHAPE.test(pr.merge_commit_sha))) return notGitHubs('pull_request.merge_commit_sha');
  const closedAt = nullableInstant(pr.closed_at, 'pull_request.closed_at');
  if (!closedAt.ok) return closedAt;
  let closing: Closing | null = null;
  if (action === 'closed') {
    if (pr.merged) {
      if (mergedAt.value === null) return notGitHubs('pull_request.merged_at');
      if (typeof pr.merge_commit_sha !== 'string') return notGitHubs('pull_request.merge_commit_sha');
      closing = { merged: true, at: mergedAt.value, sha: pr.merge_commit_sha };
    } else {
      if (closedAt.value === null) return notGitHubs('pull_request.closed_at');
      closing = { merged: false, at: closedAt.value };
    }
  }
  const head = objectOf(pr.head);
  if (head === null) return notGitHubs('pull_request.head');
  const headBranch = branchField(head.ref, 'pull_request.head.ref');
  if (!headBranch.ok) return headBranch;
  let headRepoId: number | null = null;
  if (head.repo !== null) {
    const headRepo = objectOf(head.repo);
    if (headRepo === null || !isPositiveId(headRepo.id)) return notGitHubs('pull_request.head.repo.id');
    headRepoId = headRepo.id;
  }
  const base = objectOf(pr.base);
  if (base === null) return notGitHubs('pull_request.base');
  const baseBranch = branchField(base.ref, 'pull_request.base.ref');
  if (!baseBranch.ok) return baseBranch;
  const baseRepo = objectOf(base.repo);
  if (baseRepo === null || !isPositiveId(baseRepo.id)) return notGitHubs('pull_request.base.repo.id');
  return { ok: true, value: { action, number, title, createdAt: createdAt.value, closing, headBranch: headBranch.value, headRepoId, baseBranch: baseBranch.value, baseRepoId: baseRepo.id } };
}

/** The bound repository's own PR — never a fork's: its head and its base are the repository itself. */
export const isOwnPullRequest = (pr: PullRequest, repository: Repository): boolean => pr.headRepoId === repository.id && pr.baseRepoId === repository.id;

/** A deployment's status, as the work log reads it. */
export interface DeployStatus {
  readonly state: string;
  readonly at: Date;
  readonly sha: string;
  readonly environment: string;
}

/** A deployment_status delivery → its state, its instant, the sha deployed and the environment; or the refusal by field (GitHub Docs, "Webhook events and payloads": deployment_status). */
export function deploymentStatusOf(payload: unknown): Read<DeployStatus> {
  const body = objectOf(payload);
  const status = body === null ? null : objectOf(body.deployment_status);
  if (body === null || status === null) return notGitHubs('deployment_status');
  if (typeof status.state !== 'string' || status.state === '') return notGitHubs('deployment_status.state');
  const at = instantField(status.created_at, 'deployment_status.created_at');
  if (!at.ok) return at;
  const deployment = objectOf(body.deployment);
  if (deployment === null) return notGitHubs('deployment');
  if (typeof deployment.sha !== 'string' || !SHA_SHAPE.test(deployment.sha)) return notGitHubs('deployment.sha');
  if (typeof deployment.environment !== 'string' || deployment.environment === '') return notGitHubs('deployment.environment');
  return { ok: true, value: { state: status.state, at: at.value, sha: deployment.sha, environment: deployment.environment } };
}

/** A deploy that puts its sha live: a success, to the environment named production in any case — never a preview. */
export const isLiveDeploy = (status: DeployStatus): boolean => status.state === 'success' && status.environment.toLowerCase() === 'production';

/** The webhook's Content type: application/json, its parameters aside — GitHub's other choice sends a form, never read here. */
export function isJsonContentType(value: string | null): boolean {
  return value !== null && value.split(';')[0].trim().toLowerCase() === 'application/json';
}

/** What a delivery asks of the work log: nothing; a push's commits; a PR's facts; a deploy going live. */
export type Work =
  | { readonly kind: 'nothing' }
  | { readonly kind: 'push'; readonly push: Push }
  | { readonly kind: 'pull_request'; readonly pr: PullRequest }
  | { readonly kind: 'deploy'; readonly deploy: DeployStatus };
const NOTHING_ASKED: Work = { kind: 'nothing' };

/**
 * A delivery, by its event → what it asks of the work log, or its reader's refusal: a push the work log logs; the repository's
 * own PR opened, reopened or closed (never a fork's); a success deployed to production. ping, and every other event: nothing
 * (GitHub Docs, "Webhook events and payloads").
 */
export function workOf(event: string, payload: unknown, repository: Repository): Read<Work> {
  if (event === 'push') {
    const push = pushOf(payload, repository);
    if (!push.ok) return push;
    return { ok: true, value: push.value === null ? NOTHING_ASKED : { kind: 'push', push: push.value } };
  }
  if (event === 'pull_request') {
    const pr = pullRequestOf(payload);
    if (!pr.ok) return pr;
    return { ok: true, value: pr.value === null || !isOwnPullRequest(pr.value, repository) ? NOTHING_ASKED : { kind: 'pull_request', pr: pr.value } };
  }
  if (event === 'deployment_status') {
    const status = deploymentStatusOf(payload);
    if (!status.ok) return status;
    return { ok: true, value: isLiveDeploy(status.value) ? { kind: 'deploy', deploy: status.value } : NOTHING_ASKED };
  }
  return { ok: true, value: NOTHING_ASKED };
}

// ─── a commit's subject; a PR's key ──────────────────────────────────────────

/** A commit's subject: its message's first line that is not blank, trimmed, whole — null when every line is blank. */
export function subjectOf(message: string): string | null {
  const line = message.split(/\r\n|\r|\n/).map((l) => l.trim()).find((l) => l !== '');
  return line === undefined ? null : line;
}

/** A PR's task: the task key taskNameOf reads from its title, else '#' and its number; its title, the PR's trimmed. */
export function prKeyOf(number: number, title: string): { readonly key: string; readonly title: string } {
  const named = taskNameOf(title);
  return { key: named.ok ? named.key : `#${number}`, title: title.trim() };
}

// ─── the facts ───────────────────────────────────────────────────────────────

/** A fact as GitHub's route writes it, before its owner and its task: its ref one of the work log's shapes. */
export interface FactDraft {
  readonly kind: FactKind;
  readonly at: Date;
  readonly ref: string;
  readonly text: string | null;
  readonly sha: string | null;
  readonly pr_number: number | null;
  readonly branch: string | null;
}

export const commitRefOf = (sha: string): string => `commit:${sha}`;
export const prRefOf = (number: number, what: 'opened' | 'merged' | 'closed' | 'live'): string => `pr:${number}:${what}`;

/** A push's facts: each distinct commit with a subject — its sha, its instant, its subject alone, its branch. */
export function commitFactsOf(push: Push): FactDraft[] {
  const facts: FactDraft[] = [];
  for (const c of push.commits) {
    if (!c.distinct || c.subject === null) continue;
    facts.push({ kind: 'commit', at: c.at, ref: commitRefOf(c.sha), text: c.subject, sha: c.sha, pr_number: null, branch: push.branch });
  }
  return facts;
}

/** A PR's facts: its opening (its title, its head branch) always; merged (its merge commit, its base branch) or closed, when it closed. */
export function prFactsOf(pr: PullRequest): FactDraft[] {
  const facts: FactDraft[] = [{ kind: 'pr_opened', at: pr.createdAt, ref: prRefOf(pr.number, 'opened'), text: pr.title, sha: null, pr_number: pr.number, branch: pr.headBranch }];
  if (pr.closing !== null && pr.closing.merged) facts.push({ kind: 'pr_merged', at: pr.closing.at, ref: prRefOf(pr.number, 'merged'), text: null, sha: pr.closing.sha, pr_number: pr.number, branch: pr.baseBranch });
  if (pr.closing !== null && !pr.closing.merged) facts.push({ kind: 'pr_closed', at: pr.closing.at, ref: prRefOf(pr.number, 'closed'), text: null, sha: null, pr_number: pr.number, branch: null });
  return facts;
}

/** A merged PR gone live with a deploy: its instant the deploy's, the sha deployed. */
export const liveFactOf = (number: number, deploy: DeployStatus): FactDraft => ({ kind: 'live', at: deploy.at, ref: prRefOf(number, 'live'), text: null, sha: deploy.sha, pr_number: number, branch: null });

// ─── the status GitHub sets, and the span ────────────────────────────────────

/** The PR facts a status reads, in the order a tie is broken — opened < closed < merged < live — each with the status it sets. */
export const PR_FACT_STATUS: readonly { readonly kind: FactKind; readonly status: WorkStatus }[] = [
  { kind: 'pr_opened', status: 'pr_open' },
  { kind: 'pr_closed', status: 'closed' },
  { kind: 'pr_merged', status: 'merged' },
  { kind: 'live', status: 'live' },
];

/** The status GitHub sets on a task: its latest PR fact's, a tie broken by the order above; null — its own status kept — for none. */
export function githubStatusOf(facts: readonly { readonly kind: string; readonly at: Date }[]): WorkStatus | null {
  let latest: { readonly rank: number; readonly at: number } | null = null;
  for (const fact of facts) {
    const rank = PR_FACT_STATUS.findIndex((p) => p.kind === fact.kind);
    if (rank < 0) continue;
    const at = fact.at.getTime();
    if (latest === null || at > latest.at || (at === latest.at && rank > latest.rank)) latest = { rank, at };
  }
  return latest === null ? null : PR_FACT_STATUS[latest.rank].status;
}

/** A task's span, widened to take in its facts: first_at the earliest, last_at the latest. */
export function spanOf(first: Date, last: Date, ats: readonly Date[]): { readonly first: Date; readonly last: Date } {
  let lo = first.getTime();
  let hi = last.getTime();
  for (const at of ats) {
    lo = Math.min(lo, at.getTime());
    hi = Math.max(hi, at.getTime());
  }
  return { first: new Date(lo), last: new Date(hi) };
}
