/**
 * WORKLOG-01c (Alex, 2026-12-22): CONNECT GITHUB — each account gets its own address and its own secret, and its
 * repository's pull requests, commits and deploys fill its work log by themselves.
 *   S1 THE SIGNATURE · D1 THE READERS · T1 THE STATUS · G1 THE GATE, IN ORDER · E1 PUSH · E2 PULL_REQUEST
 *   E3 DEPLOYMENT_STATUS · R1 THE REPOSITORY · H1 THE ACCOUNT'S ROUTES · M1 THE MIGRATION · L1 THE DOOR AND THE LAW
 *   W1 THE WORDS · P1 THE PANEL · G2 THE REGISTRY
 * The three routes RUN on a stand-in prisma and a stand-in limiter (worklog01b.test.ts's way: each route's code transpiled,
 * every import handed in). The stand-in honours the where, the order and the select it is asked, refuses as the database's
 * unique keys and CHECKs do (01a's and this step's, by name), and rolls a transaction back. The cipher is the house's own
 * (src/lib/secrets/tokenCipher.ts) under a made-up key. The panel is RENDERED (renderToStaticMarkup). Every file is read
 * through the one reader (src/lib/sourceText.ts). This file pins this step's own files only (PINS-01) — and, as the HARD
 * GATE asks of its one migration, that WORKLOG-01a's and WORKLOG-01b's migrations stand byte for byte as they were.
 * GitHub's own documented example (GitHub Docs, "Validating webhook deliveries") is public and is quoted with its source.
 * Every other repository, key, title, branch, sha, number, account, secret and instant here is made up. No database, no
 * browser, no network.
 */
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes as realRandomBytes } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { code, comments, functionBody, rejoin } from '../sourceText';
import * as rules from '../worklog/worklog';
import { isHookedUp, logRowOf } from '../worklog/worklog';
import * as github from '../worklog/github';
import {
  BRANCH_MAX, DELIVERY_SHAPE, EVENT_SHAPE, HOOK_BODY_MAX_BYTES, HOOK_KEY_SHAPE, PR_FACT_STATUS, PUSH_COMMITS_MAX, SIGNATURE_SHAPE,
  deploymentStatusOf, githubStatusOf, hookViewOf, isJsonContentType, isLiveDeploy, isOwnPullRequest, isSignedBy, prKeyOf, pullRequestOf, pushOf,
  repositoryOf, signatureOf, spanOf, subjectOf, workOf, type Repository,
} from '../worklog/github';
import { GITHUB_HOOK_PATH, githubAddressOf } from '../worklog/githubAddress';
import * as words from '../worklog/worklogWords';
import {
  CONNECT_GITHUB_TITLE, CONNECT_GITHUB_WORDS, CONTENT_TYPE_REFUSED_WORDS, CONTENT_TYPE_WORDS, COPIED_WORDS, COPY_WORDS, GITHUB_OPEN_WORDS, HIDE_WORDS,
  HOOKUP_FAILED_WORDS, HOOKUP_MADE_WORDS, HOOKUP_READING_WORDS, HOOK_TOO_LARGE_WORDS, JSON_TYPE_WORDS, KEEP_SECRET_WORDS, LEAVE_ACTIVE_WORDS,
  MAKE_NEW_SECRET_WORDS, NEW_SECRET_FAILED_WORDS, NEW_SECRET_QUESTION_WORDS, NEW_SECRET_WORDS, NOTHING_RECEIVED_WORDS, NOT_COPIED_WORDS, NO_HOOKUP_WORDS,
  NO_REPOSITORY_WORDS, OTHER_REPOSITORY_WORDS, PAYLOAD_URL_WORDS, PICK_EVENTS_WORDS, SAVING_WORDS, SECRET_DOTS, SECRET_FAILED_WORDS, SECRET_READING_WORDS,
  SECRET_RENEWED_WORDS, SECRET_SHOWN_WORDS, SECRET_WORDS, SHOW_WORDS, WHICH_EVENTS_WORDS, deliveryFieldBlankWords, deliveryFieldTooLongWords,
  deliveryFieldWords, receivingWords, repositoryBoundWords,
} from '../worklog/worklogWords';
import * as cipher from '../secrets/tokenCipher';
import { failClosed } from '../http/failClosed';
import { BODY_NOT_JSON_WORDS } from '../operations/stopRecord';
import { EXPECTED_STATUS_COUNTS, TOOL_REGISTRY, registryLaw, statusCounts } from '../toolRegistry';
import WorkLogTable, {
  EMPTY_BLANK, GitHubPanel, NO_WORKLOG_FILTERS, WorkLogView, hookupOf, type GitHubPanelProps, type WorkLogViewProps,
} from '@/components/worklog/WorkLogTable';

Object.assign(globalThis, { React });

const GITHUB = 'src/lib/worklog/github.ts';
const ADDRESS = 'src/lib/worklog/githubAddress.ts';
const RULES = 'src/lib/worklog/worklog.ts';
const WORDS = 'src/lib/worklog/worklogWords.ts';
const TABLE = 'src/components/worklog/WorkLogTable.tsx';
const HOOK_ROUTE = 'src/app/api/webhooks/github/[hook]/route.ts';
const ACCOUNT_ROUTE = 'src/app/api/worklog/github/route.ts';
const SECRET_ROUTE = 'src/app/api/worklog/github/secret/route.ts';
const CIPHER = 'src/lib/secrets/tokenCipher.ts';
const MIDDLEWARE = 'src/middleware.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const REGISTRY = 'src/lib/toolRegistry.ts';
const SCHEMA = 'prisma/schema.prisma';
const MIGRATION_NAME = '20261222130000_worklog_01c_github_hooks';
const MIGRATION = `prisma/migrations/${MIGRATION_NAME}/migration.sql`;
const MIGRATION_01A = 'prisma/migrations/20261221130000_worklog_01a_work_log/migration.sql';
const MIGRATION_01B = 'prisma/migrations/20261222020000_worklog_01b_hand/migration.sql';

/** A file whole, as the one reader gives it back. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
const bytesOf = (s: string): Uint8Array => new TextEncoder().encode(s);
/** JSON with a BigInt said as its digits — the stand-in keeps repo_id as Prisma hands it back. */
const said = (value: unknown): string => JSON.stringify(value, (_k, v: unknown) => (typeof v === 'bigint' ? v.toString() : v instanceof Error ? { name: v.name, message: v.message } : v));

// ─── the made-up world ───────────────────────────────────────────────────────

// The house's own cipher, under a made-up key — set for this file's run alone, and put back after it.
const ENV_BEFORE = { key: process.env.TOKEN_ENCRYPTION_KEY, id: process.env.TOKEN_ENCRYPTION_KEY_ID };
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
process.env.TOKEN_ENCRYPTION_KEY_ID = 'madeup1';
after(() => {
  if (ENV_BEFORE.key === undefined) delete process.env.TOKEN_ENCRYPTION_KEY; else process.env.TOKEN_ENCRYPTION_KEY = ENV_BEFORE.key;
  if (ENV_BEFORE.id === undefined) delete process.env.TOKEN_ENCRYPTION_KEY_ID; else process.env.TOKEN_ENCRYPTION_KEY_ID = ENV_BEFORE.id;
});

const REPO = { id: 4242001, name: 'kite-co/dock-app', defaultBranch: 'main' } as const;
const OTHER_REPO = { id: 4242002, name: 'kite-co/other-app' } as const;
const FORK_ID = 4242003;
const KEY_A = '0a1b2c3d4e5f6a7b';
const KEY_B = '9f8e7d6c5b4a3f2e';
const SECRET_A = sha256('a made-up secret');
const SECRET_B = sha256('another made-up secret');
const DELIVERY_ID = '0b5c1f8e-7a2d-4e6b-9c3f-1d2e3f4a5b6c';
const shaOf = (n: number | string): string => createHash('sha1').update(`made-up commit ${n}`).digest('hex');
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
/** What a payload carries that the work log never keeps: an author, an email, a login, a body past the subject, a URL. */
const NEVER_KEPT = ['Made Up Author', 'author@made-up.example', 'made-up-login', 'a made-up pull request body', 'https://made-up.example/', 'the commit body, never kept'];

const sign = (secret: string, bytes: Uint8Array): string => `sha256=${createHmac('sha256', secret).update(bytes).digest('hex')}`;

const repositoryPayload = (over: Record<string, unknown> = {}) => ({ id: REPO.id, full_name: REPO.name, default_branch: REPO.defaultBranch, html_url: 'https://made-up.example/kite-co/dock-app', ...over });
const commitPayload = (n: number | string, message: string, timestamp: string, distinct = true) => ({
  id: shaOf(n), message, timestamp, distinct, url: `https://made-up.example/commit/${n}`, author: { name: 'Made Up Author', email: 'author@made-up.example', username: 'made-up-login' },
});
const pushPayload = (branch: string, commits: unknown[], over: Record<string, unknown> = {}) => ({
  ref: `refs/heads/${branch}`, deleted: false, before: shaOf('before'), after: shaOf('after'), commits, repository: repositoryPayload(), pusher: { name: 'made-up-login', email: 'author@made-up.example' }, ...over,
});
interface PrOver { action?: string; number?: number; title?: string; state?: string; created?: string; merged?: boolean; mergedAt?: string | null; mergeSha?: string | null; closedAt?: string | null; head?: string; headRepo?: number | null; base?: string; baseRepo?: number }
const prPayload = (o: PrOver = {}) => ({
  action: o.action ?? 'opened',
  number: o.number ?? 7,
  pull_request: {
    title: o.title ?? 'DOCK-01: a made-up dock fix', state: o.state ?? 'open', created_at: o.created ?? '2026-12-20T09:00:00Z',
    merged: o.merged ?? false, merged_at: o.mergedAt ?? null, merge_commit_sha: o.mergeSha === undefined ? shaOf(`merge ${o.number ?? 7}`) : o.mergeSha, closed_at: o.closedAt ?? null,
    head: { ref: o.head ?? 'dock-01-fix', repo: o.headRepo === null ? null : { id: o.headRepo ?? REPO.id } },
    base: { ref: o.base ?? 'main', repo: { id: o.baseRepo ?? REPO.id } },
    body: 'a made-up pull request body', html_url: `https://made-up.example/pull/${o.number ?? 7}`, user: { login: 'made-up-login' },
  },
  repository: repositoryPayload(),
  sender: { login: 'made-up-login' },
});
const mergedPr = (number: number, mergedAt: string, over: PrOver = {}) =>
  prPayload({ action: 'closed', number, state: 'closed', merged: true, mergedAt, closedAt: mergedAt, mergeSha: shaOf(`merge ${number}`), title: `DOCK-0${number}: a made-up change ${number}`, head: `dock-0${number}`, ...over });
const deployPayload = (state: string, environment: string, sha: string, at: string) => ({
  deployment_status: { state, created_at: at, target_url: 'https://made-up.example/deploy' }, deployment: { sha, environment, creator: { login: 'made-up-login' } }, repository: repositoryPayload(),
});
const pingPayload = (over: Record<string, unknown> = {}) => ({ zen: 'a made-up zen', hook_id: 1, repository: repositoryPayload(), ...over });

type Row = Record<string, unknown>;
interface Answer { readonly status: number; readonly body: Row; readonly headers?: Record<string, string>; readonly thrown?: unknown }
interface StandInHook { id: string; user_id: string; hook_key: string; secret_cipher: string; repo_id: bigint | null; repo_name: string | null; last_delivery_at: Date | null; created_at: Date; updated_at: Date }
interface StandInTask { id: string; user_id: string; key: string; title: string; status: string; first_at: Date; last_at: Date }
interface StandInFact { id: string; user_id: string; task_id: string | null; kind: string; at: Date; source: string; ref: string; text: string | null; sha: string | null; pr_number: number | null; branch: string | null; created_at: Date }
interface World {
  email: string | null;
  users: { id: string; email: string }[];
  hooks: StandInHook[];
  tasks: StandInTask[];
  facts: StandInFact[];
  /** Every call, in order — the transaction's own as 'tx.'; the body's read as 'body'; the cipher's, the limiter's, the random bytes'. */
  calls: string[];
  /** Every where a call was asked, the events' own included. */
  wheres: { call: string; where: Row }[];
  audits: Row[];
  limited: { key: string; options: Row }[];
  /** The limiter refuses with this Retry-After; or throws this fault of its own. */
  over: number | null;
  limiterFault: unknown;
  /** A second request's write, landing just before the named call. */
  race: { call: string; run: (world: World) => void } | null;
  /** A fault the named call throws, once. */
  fault: { call: string; error: unknown } | null;
  /** The body's stream: chunks pulled, and whether the read was stopped. */
  pulled: number;
  cancelled: boolean;
  /** Each secret the cipher was handed by a route, and the cipher it gave back. */
  minted: { plain: string; cipher: string }[];
  ids: number;
}
const EARLY = new Date('2026-12-01T00:00:00Z');
const hookRowOf = (userId: string, key: string, secret: string, repo: { id: number; name: string } | null = null): StandInHook => ({
  id: `hook-made-up-${key}`, user_id: userId, hook_key: key, secret_cipher: cipher.encryptToken(secret), repo_id: repo === null ? null : BigInt(repo.id),
  repo_name: repo === null ? null : repo.name, last_delivery_at: repo === null ? null : EARLY, created_at: EARLY, updated_at: EARLY,
});
const worldOf = (hooks: StandInHook[] = [hookRowOf(CALLER.id, KEY_A, SECRET_A)]): World => ({
  email: CALLER.email, users: [CALLER, OTHER], hooks, tasks: [], facts: [], calls: [], wheres: [], audits: [], limited: [], over: null, limiterFault: null,
  race: null, fault: null, pulled: 0, cancelled: false, minted: [], ids: 0,
});

// ─── the stand-in database ───────────────────────────────────────────────────

const clientVersion = Prisma.prismaVersion.client;
const uniqueViolation = (target: string[]): Error => new Prisma.PrismaClientKnownRequestError('made-up: Unique constraint failed on the fields', { code: 'P2002', clientVersion, meta: { target } });
const notFound = (): Error => new Prisma.PrismaClientKnownRequestError('made-up: Record to update not found', { code: 'P2025', clientVersion });
const foreignKey = (): Error => new Prisma.PrismaClientKnownRequestError('made-up: Foreign key constraint failed', { code: 'P2003', clientVersion });
const tooLong = (type: string, row: unknown): Error => new Prisma.PrismaClientUnknownRequestError(`made-up: value too long for type ${type} — row ${said(row)}`, { clientVersion });
/** A CHECK the stand-in's database refuses, by name — its message carries the row, as Postgres's does. */
const checkViolation = (constraint: string, row: unknown): Error =>
  new Prisma.PrismaClientUnknownRequestError(`made-up: new row violates check constraint "${constraint}" — failing row ${said(row)}`, { clientVersion });

// This step's CHECK patterns, as the migration writes them — M1 finds these same strings in it.
const HOOK_KEY_PATTERN = '^[0-9a-f]{16}$';
const CIPHER_PATTERN = '^enc:v1:[A-Za-z0-9_-]+:[A-Za-z0-9+/]+={0,2}:[A-Za-z0-9+/]+={0,2}:[A-Za-z0-9+/]+={0,2}$';
const REPO_NAME_PATTERN = '^[A-Za-z0-9_.-]{1,39}/[A-Za-z0-9_.-]{1,100}$';
// The work log's own, as WORKLOG-01a's migration writes them, with WORKLOG-01b's 'hand' source — the rows GitHub's route writes are held to them.
const TASK_KEY_01A = /^([A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+|#[1-9][0-9]{0,6}|day-[0-9]{4}-[0-9]{2}-[0-9]{2})$/;
const REF_01A = /^(commit:[0-9a-f]{40}|pr:[1-9][0-9]{0,6}:(opened|merged|closed|live)|live:day-[0-9]{4}-[0-9]{2}-[0-9]{2}|text:[0-9a-f]{64})$/;
const STATUSES_01A = ['asked', 'prompt_handed', 'building', 'stopped', 'reported', 'pr_open', 'merged', 'live', 'closed'];
const KINDS_01A = ['ask', 'prompt', 'report', 'stop', 'commit', 'pr_opened', 'pr_merged', 'pr_closed', 'live'];
const SOURCES_01B = ['github', 'claude', 'import', 'hand'];

function checkHook(h: StandInHook): void {
  if (!new RegExp(HOOK_KEY_PATTERN).test(h.hook_key)) throw checkViolation('work_log_github_hooks_key_shape', h);
  if (!new RegExp(CIPHER_PATTERN).test(h.secret_cipher)) throw checkViolation('work_log_github_hooks_secret_is_cipher', h);
  if ((h.repo_id === null) !== (h.repo_name === null)) throw checkViolation('work_log_github_hooks_repo_both_or_neither', h);
  if (h.repo_id !== null && h.repo_id <= BigInt(0)) throw checkViolation('work_log_github_hooks_repo_id_positive', h);
  if (h.repo_name !== null && !new RegExp(REPO_NAME_PATTERN).test(h.repo_name)) throw checkViolation('work_log_github_hooks_repo_name_shape', h);
  if (h.last_delivery_at !== null && h.repo_id === null) throw checkViolation('work_log_github_hooks_delivery_needs_repo', h);
}
function checkTask(t: StandInTask): void {
  if (t.key.length > 48) throw tooLong('character varying(48)', t);
  if (!TASK_KEY_01A.test(t.key)) throw checkViolation('work_log_tasks_key_shape', t);
  if (Array.from(t.title).length > 500) throw tooLong('character varying(500)', t);
  if (t.title.trim() === '') throw checkViolation('work_log_tasks_title_not_blank', t);
  if (!STATUSES_01A.includes(t.status)) throw checkViolation('work_log_tasks_status_known', t);
  if (t.first_at.getTime() > t.last_at.getTime()) throw checkViolation('work_log_tasks_first_not_after_last', t);
}
function checkFact(f: StandInFact, world: World): void {
  if (!KINDS_01A.includes(f.kind)) throw checkViolation('work_log_events_kind_known', f);
  if (!SOURCES_01B.includes(f.source)) throw checkViolation('work_log_events_source_known', f);
  if (f.ref.length > 90) throw tooLong('character varying(90)', f);
  if (!REF_01A.test(f.ref)) throw checkViolation('work_log_events_ref_shape', f);
  if (!['pr_merged', 'pr_closed', 'live'].includes(f.kind) && (f.text === null || f.text.trim() === '')) throw checkViolation('work_log_events_text_not_blank', f);
  if (f.text !== null && Array.from(f.text).length > 100_000) throw checkViolation('work_log_events_text_100000', f);
  if (f.sha !== null && !/^[0-9a-f]{40}$/.test(f.sha)) throw checkViolation('work_log_events_sha_shape', f);
  if (f.kind === 'commit' && (f.sha === null || f.ref !== `commit:${f.sha}`)) throw checkViolation('work_log_events_commit_ref_is_sha', f);
  if (['pr_opened', 'pr_merged', 'pr_closed'].includes(f.kind) && f.pr_number === null) throw checkViolation('work_log_events_pr_has_number', f);
  if (f.pr_number !== null && f.pr_number <= 0) throw checkViolation('work_log_events_pr_number_positive', f);
  if (f.task_id === null && f.kind !== 'commit') throw checkViolation('work_log_events_only_commits_wait', f);
  if (f.branch !== null && Array.from(f.branch).length > 255) throw tooLong('character varying(255)', f);
  if (!world.users.some((u) => u.id === f.user_id)) throw foreignKey();
  if (f.task_id !== null && !world.tasks.some((t) => t.id === f.task_id)) throw foreignKey();
}

function matches(row: object, where: Row): boolean {
  const fields = row as Row;
  return Object.entries(where).every(([field, want]) => {
    const have = fields[field];
    if (want instanceof Date) return have instanceof Date && have.getTime() === want.getTime();
    if (typeof want === 'object' && want !== null) {
      const w = want as { in?: unknown; equals?: unknown; mode?: unknown; lte?: unknown };
      if (Array.isArray(w.in)) return w.in.includes(have);
      if (typeof w.equals === 'string') return w.mode === 'insensitive' ? typeof have === 'string' && have.toLowerCase() === w.equals.toLowerCase() : have === w.equals;
      if (w.lte instanceof Date) return have instanceof Date && have.getTime() <= w.lte.getTime();
      throw new Error(`worklog01c: the stand-in reads no where of the shape ${said(want)}`);
    }
    return have === want;
  });
}
const comparable = (v: unknown): number | string => (v instanceof Date ? v.getTime() : typeof v === 'number' || typeof v === 'string' ? v : String(v));
function ordered<T extends object>(rows: T[], orderBy: Row[] | undefined): T[] {
  if (orderBy === undefined) return rows;
  return [...rows].sort((a, b) => {
    for (const o of orderBy) {
      const [field, direction] = Object.entries(o)[0];
      const x = comparable((a as Row)[field]);
      const y = comparable((b as Row)[field]);
      if (x !== y) return (x < y ? -1 : 1) * (direction === 'desc' ? -1 : 1);
    }
    return 0;
  });
}
/** Prisma takes a number for a BigInt column and gives back a bigint — the stand-in keeps repo_id as Prisma does. */
const hookData = (data: Row): Partial<StandInHook> => (typeof data.repo_id === 'number' ? { ...data, repo_id: BigInt(data.repo_id) } : data) as Partial<StandInHook>;

/** A stand-in prisma: honours the where, the orderBy and the select (a task's events nested) it is asked; refuses as the database's unique keys, CHECKs and foreign keys do; a transaction rolls back. */
function prismaOf(world: World) {
  const step = (call: string): void => {
    world.calls.push(call);
    if (world.race !== null && world.race.call === call) {
      const race = world.race;
      world.race = null;
      race.run(world);
    }
    if (world.fault !== null && world.fault.call === call) {
      const { error } = world.fault;
      world.fault = null;
      throw error;
    }
  };
  const asked = (call: string, where: Row): void => { world.wheres.push({ call, where }); };
  const selected = (call: string, row: object, select: Row | undefined): Row => {
    const fields = row as Row;
    if (select === undefined) return { ...fields };
    const out: Row = {};
    for (const [field, how] of Object.entries(select)) {
      if (how === true) out[field] = fields[field];
      else if (field === 'events' && typeof how === 'object' && how !== null) {
        const q = how as { where?: Row; orderBy?: Row[]; select?: Row };
        if (q.where !== undefined) asked(`${call} → events`, q.where);
        const facts = world.facts.filter((f) => f.task_id === fields.id && (q.where === undefined || matches(f, q.where)));
        out.events = ordered(facts, q.orderBy).map((f) => selected(call, f, q.select));
      } else throw new Error(`worklog01c: the stand-in selects no ${field} of the shape ${said(how)}`);
    }
    return out;
  };
  const models = (prefix: string) => ({
    users: {
      findFirst: async ({ where }: { where: Row }) => {
        step(`${prefix}users.findFirst`);
        return world.users.find((u) => matches(u, where)) ?? null;
      },
    },
    work_log_github_hooks: {
      findUnique: async ({ where, select }: { where: Row; select?: Row }) => {
        const call = `${prefix}work_log_github_hooks.findUnique`;
        step(call);
        asked(call, where);
        const found = world.hooks.find((h) => matches(h, where));
        return found === undefined ? null : selected(call, found, select);
      },
      findFirst: async ({ where, select }: { where: Row; select?: Row }) => {
        const call = `${prefix}work_log_github_hooks.findFirst`;
        step(call);
        asked(call, where);
        const found = world.hooks.find((h) => matches(h, where));
        return found === undefined ? null : selected(call, found, select);
      },
      create: async ({ data, select }: { data: Row; select?: Row }) => {
        const call = `${prefix}work_log_github_hooks.create`;
        step(call);
        asked(`${call} → data`, { user_id: data.user_id });
        const row: StandInHook = { id: `hook-made-up-${(world.ids += 1)}`, repo_id: null, repo_name: null, last_delivery_at: null, created_at: EARLY, updated_at: EARLY, ...hookData(data) } as StandInHook;
        checkHook(row);
        if (!world.users.some((u) => u.id === row.user_id)) throw foreignKey();
        if (world.hooks.some((h) => h.user_id === row.user_id)) throw uniqueViolation(['user_id']);
        if (world.hooks.some((h) => h.hook_key === row.hook_key)) throw uniqueViolation(['hook_key']);
        world.hooks.push(row);
        return selected(call, row, select);
      },
      update: async ({ where, data, select }: { where: Row; data: Row; select?: Row }) => {
        const call = `${prefix}work_log_github_hooks.update`;
        step(call);
        asked(call, where);
        const found = world.hooks.find((h) => matches(h, where));
        if (found === undefined) throw notFound();
        const next: StandInHook = { ...found, ...hookData(data) };
        checkHook(next);
        Object.assign(found, next);
        return selected(call, found, select);
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }) => {
        const call = `${prefix}work_log_github_hooks.updateMany`;
        step(call);
        asked(call, where);
        const hits = world.hooks.filter((h) => matches(h, where));
        const nexts = hits.map((h): StandInHook => ({ ...h, ...hookData(data) }));
        for (const next of nexts) checkHook(next);
        hits.forEach((h, i) => Object.assign(h, nexts[i]));
        return { count: hits.length };
      },
    },
    work_log_tasks: {
      findFirst: async ({ where, select }: { where: Row; select?: Row }) => {
        const call = `${prefix}work_log_tasks.findFirst`;
        step(call);
        asked(call, where);
        const found = world.tasks.find((t) => matches(t, where));
        return found === undefined ? null : selected(call, found, select);
      },
      findMany: async ({ where, orderBy, select }: { where: Row; orderBy?: Row[]; select?: Row }) => {
        const call = `${prefix}work_log_tasks.findMany`;
        step(call);
        asked(call, where);
        return ordered(world.tasks.filter((t) => matches(t, where)), orderBy).map((t) => selected(call, t, select));
      },
      create: async ({ data, select }: { data: Omit<StandInTask, 'id'>; select?: Row }) => {
        const call = `${prefix}work_log_tasks.create`;
        step(call);
        asked(`${call} → data`, { user_id: data.user_id });
        const row: StandInTask = { id: `task-made-up-${(world.ids += 1)}`, ...data };
        checkTask(row);
        if (!world.users.some((u) => u.id === row.user_id)) throw foreignKey();
        if (world.tasks.some((t) => t.user_id === row.user_id && t.key === row.key)) throw uniqueViolation(['user_id', 'key']);
        world.tasks.push(row);
        return selected(call, row, select);
      },
      update: async ({ where, data, select }: { where: Row; data: Partial<StandInTask>; select?: Row }) => {
        const call = `${prefix}work_log_tasks.update`;
        step(call);
        asked(call, where);
        const found = world.tasks.find((t) => matches(t, where));
        if (found === undefined) throw notFound();
        const next = { ...found, ...data };
        checkTask(next);
        Object.assign(found, data);
        return selected(call, found, select);
      },
    },
    work_log_events: {
      findFirst: async ({ where, orderBy, select }: { where: Row; orderBy?: Row[]; select?: Row }) => {
        const call = `${prefix}work_log_events.findFirst`;
        step(call);
        asked(call, where);
        const found = ordered(world.facts.filter((f) => matches(f, where)), orderBy)[0];
        return found === undefined ? null : selected(call, found, select);
      },
      findMany: async ({ where, orderBy, select }: { where: Row; orderBy?: Row[]; select?: Row }) => {
        const call = `${prefix}work_log_events.findMany`;
        step(call);
        asked(call, where);
        return ordered(world.facts.filter((f) => matches(f, where)), orderBy).map((f) => selected(call, f, select));
      },
      createMany: async ({ data, skipDuplicates }: { data: Row[]; skipDuplicates?: boolean }) => {
        const call = `${prefix}work_log_events.createMany`;
        step(call);
        const rows = data.map((d): StandInFact => ({ id: `fact-made-up-${(world.ids += 1)}`, created_at: EARLY, task_id: null, text: null, sha: null, pr_number: null, branch: null, ...d }) as StandInFact);
        for (const row of rows) {
          asked(`${call} → data`, { user_id: row.user_id });
          checkFact(row, world);
        }
        let count = 0;
        for (const row of rows) {
          if (world.facts.some((f) => f.user_id === row.user_id && f.ref === row.ref)) {
            if (skipDuplicates === true) continue;
            throw uniqueViolation(['user_id', 'ref']);
          }
          world.facts.push(row);
          count += 1;
        }
        return { count };
      },
      updateMany: async ({ where, data }: { where: Row; data: Partial<StandInFact> }) => {
        const call = `${prefix}work_log_events.updateMany`;
        step(call);
        asked(call, where);
        const hits = world.facts.filter((f) => matches(f, where));
        for (const hit of hits) checkFact({ ...hit, ...data }, world);
        for (const hit of hits) Object.assign(hit, data);
        return { count: hits.length };
      },
      deleteMany: async ({ where }: { where: Row }) => {
        const call = `${prefix}work_log_events.deleteMany`;
        step(call);
        asked(call, where);
        const before = world.facts.length;
        world.facts = world.facts.filter((f) => !matches(f, where));
        return { count: before - world.facts.length };
      },
    },
  });
  return {
    ...models(''),
    $transaction: async <T>(run: (tx: unknown) => Promise<T>): Promise<T> => {
      step('$transaction');
      const saved = { hooks: world.hooks.map((h) => ({ ...h })), tasks: world.tasks.map((t) => ({ ...t })), facts: world.facts.map((f) => ({ ...f })) };
      try {
        return await run(models('tx.'));
      } catch (error) {
        Object.assign(world, saved);
        throw error;
      }
    },
  };
}

// ─── the routes, run ─────────────────────────────────────────────────────────

/** The house's limiter refuses with its own error, its Retry-After on it — the route reads that and nothing else. */
class StandInRateLimitError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super('made-up: over the limit');
    this.name = 'RateLimitError';
  }
}
const transpiled = new Map<string, string>();
type Handler = (request?: Request, context?: { params: Promise<{ hook: string }> }) => Promise<Answer>;
/** A route, its code transpiled and run with every import handed in: the stand-in prisma and limiter, the cookie, the audit, the house's cipher and fail-closed line (each call recorded); the work log's rules, GitHub's and the words themselves. */
function routeOf(world: World, file: string): Record<string, Handler> {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number; headers?: Record<string, string> }): Answer => ({ status: init?.status ?? 200, body, ...(init?.headers === undefined ? {} : { headers: init.headers }) }) } };
      case '@prisma/client': return { Prisma };
      case '@/lib/prisma': return { prisma };
      case '@/lib/rateLimit': return {
        rateLimit: async (key: string, options: Row): Promise<void> => {
          world.calls.push('rateLimit');
          world.limited.push({ key, options });
          if (world.limiterFault !== null) throw world.limiterFault;
          if (world.over !== null) throw new StandInRateLimitError(world.over);
        },
        RateLimitError: StandInRateLimitError,
      };
      case '@/lib/secrets/tokenCipher': return {
        encryptToken: (plain: string): string => {
          world.calls.push('encryptToken');
          const made = cipher.encryptToken(plain);
          world.minted.push({ plain, cipher: made });
          return made;
        },
        decryptToken: (stored: string): string => {
          world.calls.push('decryptToken');
          return cipher.decryptToken(stored);
        },
      };
      case 'crypto': return { randomBytes: (n: number): Buffer => { world.calls.push(`randomBytes(${n})`); return realRandomBytes(n); } };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/http/failClosedResponse': return {
        failClosedResponse: (stage: string, message: string, error: unknown, status?: number): Answer => {
          const failed = failClosed(stage, message, error, status);
          return { status: failed.status, body: failed.body as unknown as Row, thrown: error };
        },
      };
      case '@/lib/worklog/worklog': return rules;
      case '@/lib/worklog/github': return github;
      case '@/lib/worklog/worklogWords': return words;
      default: throw new Error(`worklog01c: ${file} imports ${name} — not one it is handed`);
    }
  };
  let js = transpiled.get(file);
  if (js === undefined) {
    js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    transpiled.set(file, js);
  }
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported as Record<string, Handler>;
}

/** A delivery as GitHub sends it — every part made up, and each one a test may take away or bend. */
interface Sent {
  readonly key?: string;
  readonly secret?: string;
  readonly event?: string | null;
  readonly delivery?: string | null;
  readonly contentType?: string | null;
  readonly contentLength?: string;
  readonly payload?: unknown;
  readonly bytes?: Uint8Array;
  readonly signature?: string | null;
  readonly chunks?: number;
}
/** The bytes GitHub would send for a payload — spaced out, so a signature over the parsed JSON is a different one. */
const bytesOfPayload = (payload: unknown): Uint8Array => bytesOf(JSON.stringify(payload, null, 2));
/** The request: GitHub's headers and the body as a stream — its read recorded as the call 'body', each chunk pulled counted, a read stopped seen. */
function requestOf(world: World, sent: Sent): { request: Request; context: { params: Promise<{ hook: string }> } } {
  const bytes = sent.bytes ?? bytesOfPayload(sent.payload ?? pingPayload());
  const headers = new Headers();
  if (sent.contentType !== null) headers.set('content-type', sent.contentType ?? 'application/json');
  if (sent.event !== null) headers.set('x-github-event', sent.event ?? 'ping');
  if (sent.delivery !== null) headers.set('x-github-delivery', sent.delivery ?? DELIVERY_ID);
  const signature = sent.signature === undefined ? sign(sent.secret ?? SECRET_A, bytes) : sent.signature;
  if (signature !== null) headers.set('x-hub-signature-256', signature);
  if (sent.contentLength !== undefined) headers.set('content-length', sent.contentLength);
  const size = Math.max(1, Math.ceil(bytes.byteLength / (sent.chunks ?? 1)));
  const parts: Uint8Array[] = [];
  for (let at = 0; at < bytes.byteLength; at += size) parts.push(bytes.slice(at, at + size));
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      world.pulled += 1;
      const next = parts.shift();
      if (next === undefined) controller.close();
      else controller.enqueue(next);
    },
    cancel() {
      world.cancelled = true;
    },
  }, { highWaterMark: 0 });
  let touched = false;
  const request = {
    headers,
    get body() {
      if (!touched) {
        touched = true;
        world.calls.push('body');
      }
      return stream;
    },
  } as unknown as Request;
  return { request, context: { params: Promise.resolve({ hook: sent.key ?? KEY_A }) } };
}
const deliver = (world: World, sent: Sent): Promise<Answer> => {
  const { request, context } = requestOf(world, sent);
  return routeOf(world, HOOK_ROUTE).POST(request, context);
};
/** The account's own routes, as the cookie's account — GET and POST /api/worklog/github; POST and PUT its secret. */
const account = (world: World, file: string, method: 'GET' | 'POST' | 'PUT'): Promise<Answer> => routeOf(world, file)[method]();

/** Run with the console caught; what was said comes back with the answer. */
async function heard<T>(run: () => Promise<T>): Promise<{ value: T; lines: unknown[][] }> {
  const lines: unknown[][] = [];
  const saved = { log: console.log, info: console.info, warn: console.warn, error: console.error, debug: console.debug };
  const catchIt = (...args: unknown[]): void => { lines.push(args); };
  Object.assign(console, { log: catchIt, info: catchIt, warn: catchIt, error: catchIt, debug: catchIt });
  try {
    return { value: await run(), lines };
  } finally {
    Object.assign(console, saved);
  }
}
/** Run with the console caught: nothing may be logged. */
async function quiet<T>(run: () => Promise<T>): Promise<T> {
  const { value, lines } = await heard(run);
  assert.deepEqual(lines, [], 'nothing was logged');
  return value;
}
/** None of these texts is anywhere in it. */
const holdsNone = (value: unknown, texts: readonly string[]): void => {
  const text = said(value);
  for (const t of texts) assert.ok(!text.includes(t), `it holds none of "${t.slice(0, 48)}" — ${text.slice(0, 400)}`);
};
/** Every where after the one read by key names the hookup's own account — the writes' rows too. */
function scopedTo(world: World, userId: string): void {
  const named = world.wheres.filter((w) => w.call !== 'work_log_github_hooks.findUnique');
  assert.ok(named.length > 0, 'the stand-in saw the wheres');
  for (const { call, where } of named) assert.equal(where.user_id, userId, `${call}: it names the hookup's own account — ${said(where)}`);
}
/** Everything the database holds, and every audit row — to see that nothing was written. */
const stateOf = (world: World): string => said({ hooks: world.hooks, tasks: world.tasks, facts: world.facts, audits: world.audits });
const UNAUTHORIZED: Answer = { status: 401, body: { error: 'Unauthorized' } };
/** A hookup bound to kite-co/dock-app by an earlier delivery. */
const boundWorld = (): World => worldOf([hookRowOf(CALLER.id, KEY_A, SECRET_A, REPO)]);
/** A made-up instant of 2026-12, at second precision: T('20T09:00:00'). */
const T = (s: string): string => `2026-12-${s}Z`;
const D = (s: string): Date => new Date(T(s));
/** A task typed by hand, with its one hand fact — as WORKLOG-01b's blank row writes it. */
function typedTask(world: World, key: string, at: string, status = 'building'): StandInTask {
  const task: StandInTask = { id: `task-made-up-${(world.ids += 1)}`, user_id: CALLER.id, key, title: `${key}: a made-up typed task`, status, first_at: D(at), last_at: D(at) };
  world.tasks.push(task);
  world.facts.push({ id: `fact-made-up-${(world.ids += 1)}`, user_id: CALLER.id, task_id: task.id, kind: 'ask', at: D(at), source: 'hand', ref: `text:${sha256(`a made-up idea for ${key}`)}`, text: 'a made-up idea', sha: null, pr_number: null, branch: null, created_at: EARLY });
  return task;
}
const taskOf = (world: World, key: string, userId = CALLER.id): StandInTask => {
  const task = world.tasks.find((t) => t.user_id === userId && t.key === key);
  assert.ok(task !== undefined, `the task ${key}`);
  return task;
};
const refsOf = (world: World, task: StandInTask): string[] => world.facts.filter((f) => f.task_id === task.id).map((f) => f.ref).sort();
/** A task's row as the log reads it (WORKLOG-01b's logRowOf). */
function rowOf(world: World, key: string): ReturnType<typeof logRowOf> {
  const task = taskOf(world, key);
  const events = world.facts.filter((f) => f.task_id === task.id).sort((a, b) => a.at.getTime() - b.at.getTime()).map(({ kind, source, at, text, pr_number }) => ({ kind, source, at, text, pr_number }));
  return logRowOf({ key: task.key, title: task.title, status: task.status, first_at: task.first_at, last_at: task.last_at, events });
}

// ─── S1 · D1 · T1 — GitHub's rules, pure ─────────────────────────────────────

test('S1 THE SIGNATURE: GitHub\'s documented example gives its documented digest; one byte changed, another secret and a header of another shape are refused; the compare is constantTimeEqual', () => {
  // GitHub Docs, "Validating webhook deliveries" — its own example, public: the secret "It's a Secret to Everybody" and the
  // payload "Hello, World!" give this X-Hub-Signature-256.
  const documented = 'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17';
  const secret = "It's a Secret to Everybody";
  assert.equal(signatureOf(secret, bytesOf('Hello, World!')), documented);
  assert.equal(SIGNATURE_SHAPE.test(documented), true);
  assert.equal(isSignedBy(secret, bytesOf('Hello, World!'), documented), true);
  assert.equal(isSignedBy(secret, bytesOf('Hello, World?'), documented), false, 'one byte changed');
  assert.equal(isSignedBy("It's a Secret to Everybody.", bytesOf('Hello, World!'), documented), false, 'another secret');
  const hex = documented.slice('sha256='.length);
  for (const other of [hex, `sha1=${hex}`, `sha256=${hex.toUpperCase()}`, `SHA256=${hex}`, `${documented}0`, documented.slice(0, -1), ` ${documented}`, '']) {
    assert.equal(SIGNATURE_SHAPE.test(other), false, `a header of another shape: "${other.slice(0, 14)}…"`);
    assert.equal(isSignedBy(secret, bytesOf('Hello, World!'), other), false, `"${other.slice(0, 14)}…" is no signature of these bytes`);
  }
  // The compare: the house's constantTimeEqual (the same length, then timingSafeEqual), never ===.
  assert.equal(functionBody(code(GITHUB), 'isSignedBy'), 'export function isSignedBy(secret: string, bytes: Uint8Array, given: string): boolean {\n  return constantTimeEqual(given, signatureOf(secret, bytes));\n}');
  assert.equal(functionBody(code(GITHUB), 'signatureOf'), "export function signatureOf(secret: string, bytes: Uint8Array): string {\n  return `sha256=${createHmac('sha256', secret).update(bytes).digest('hex')}`;\n}");
  assert.match(code(GITHUB), /^import \{ constantTimeEqual \} from '@\/lib\/webhooks\/liteapiWebhook';$/m);
  assert.doesNotMatch(code(GITHUB), /[!=]==?\s*signatureOf\(|signatureOf\([^)]*\)\s*[!=]==?/, 'no signature is compared by ==');
  // The authority, cited where each rule stands: the doc comment just above each.
  const docOf = (name: string): string => {
    const at = whole(GITHUB).search(new RegExp(`\\nexport (?:const|function) ${name}\\b`));
    assert.ok(at > 0, name);
    const before = whole(GITHUB).slice(0, at);
    return before.slice(before.lastIndexOf('/**')).replace(/\s*\n\s*\*\s*/g, ' ');
  };
  for (const [name, cited] of [
    ['signatureOf', 'GitHub Docs, "Validating webhook deliveries"'], ['isSignedBy', 'GitHub Docs, "Validating webhook deliveries"'],
    ['SIGNATURE_SHAPE', 'GitHub Docs, "Validating webhook deliveries"'], ['SIGNATURE_HEADER', 'GitHub Docs, "Webhook events and payloads"'],
    ['EVENT_SHAPE', 'GitHub Docs, "Webhook events and payloads"'], ['HOOK_BODY_MAX_BYTES', 'GitHub Docs, "Handling failed webhook deliveries"'],
    ['PUSH_COMMITS_MAX', 'GitHub Docs, "Webhook events and payloads": push'], ['pushOf', 'GitHub Docs, "Webhook events and payloads": push'],
    ['pullRequestOf', 'GitHub Docs, "Webhook events and payloads": pull_request'], ['deploymentStatusOf', 'GitHub Docs, "Webhook events and payloads": deployment_status'],
    ['workOf', 'GitHub Docs, "Webhook events and payloads"'],
  ] as const) assert.ok(docOf(name).includes(cited), `${name} cites ${cited}`);
  assert.ok(docOf('HOOK_BODY_MAX_BYTES').includes('GitHub caps a payload at 25 MB (GitHub Docs, "Webhook events and payloads")'));
  assert.ok(docOf('pullRequestOf').includes("A 'closed' with merged true is a merge"));
  assert.ok(comments(GITHUB).replace(/\s*\n\s*\*?\s*/g, ' ').includes('"Handling failed webhook deliveries" (a delivery not answered within 10 seconds is recorded as failed, and GitHub does not redeliver one by itself)'));
});

/** A payload with one field set, or taken away (undefined), by its path — the rest as sent. */
function bent(payload: unknown, path: readonly (string | number)[], value: unknown): unknown {
  const copy = JSON.parse(JSON.stringify(payload)) as Record<string | number, unknown>;
  let at = copy;
  for (const step of path.slice(0, -1)) at = at[step] as Record<string | number, unknown>;
  const last = path[path.length - 1];
  if (value === undefined) delete at[last];
  else at[last] = value;
  return copy;
}
/** A reader's refusal: the field it names, in words of the field alone — never the value sent. */
function refusedAt(read: unknown, field: string, words: string, value: unknown): void {
  assert.deepEqual(read, { ok: false, field, words }, `${field}: ${typeof value === 'string' ? value.slice(0, 40) : String(value)}`);
  if (typeof value === 'string' && value.trim().length >= 4) assert.ok(!words.includes(value), `${field}: the value is not said`);
}
const R: Repository = { id: REPO.id, name: REPO.name, defaultBranch: REPO.defaultBranch };

test('D1 THE READERS: the repository, a push, a pull request and a deployment status, each field by name; each missing or mistyped field refused by its name, never its value', () => {
  // The repository every delivery names.
  assert.deepEqual(repositoryOf(pingPayload()), { ok: true, value: R });
  for (const [path, value, field, said_] of [
    [['repository'], undefined, 'repository', NO_REPOSITORY_WORDS],
    [['repository'], 'kite-co/dock-app', 'repository', NO_REPOSITORY_WORDS],
    [['repository', 'id'], undefined, 'repository.id', null],
    [['repository', 'id'], '4242001', 'repository.id', null],
    [['repository', 'id'], 0, 'repository.id', null],
    [['repository', 'id'], 1.5, 'repository.id', null],
    [['repository', 'full_name'], undefined, 'repository.full_name', null],
    [['repository', 'full_name'], 'dock-app-alone', 'repository.full_name', null],
    [['repository', 'default_branch'], undefined, 'repository.default_branch', null],
    [['repository', 'default_branch'], '', 'repository.default_branch', null],
  ] as const) refusedAt(repositoryOf(bent(pingPayload(), path, value)), field, said_ ?? deliveryFieldWords(field), value);

  // A push: its branch, and each commit's sha, subject, instant and distinct.
  const message = 'DOCK-01: wire the made-up dock\n\nthe commit body, never kept';
  const push = pushPayload('dock-01-fix', [commitPayload(1, message, T('20T09:10:00')), commitPayload(2, '  \n\n  DOCK-01: test the made-up dock  \r\nmore body', '2026-12-20T11:20:00+02:00', false)]);
  assert.deepEqual(pushOf(push, R), { ok: true, value: { branch: 'dock-01-fix', commits: [
    { sha: shaOf(1), subject: 'DOCK-01: wire the made-up dock', at: D('20T09:10:00'), distinct: true },
    { sha: shaOf(2), subject: 'DOCK-01: test the made-up dock', at: D('20T09:20:00'), distinct: false },
  ] } });
  assert.deepEqual(pushOf(bent(push, ['ref'], 'refs/tags/v1.0.0'), R), { ok: true, value: null }, 'a tag');
  assert.deepEqual(pushOf(bent(push, ['deleted'], true), R), { ok: true, value: null }, 'a deleted branch');
  assert.deepEqual(pushOf(bent(push, ['ref'], 'refs/heads/main'), R), { ok: true, value: null }, 'the default branch');
  assert.equal(pushOf(bent(push, ['commits'], Array.from({ length: PUSH_COMMITS_MAX }, (_, i) => commitPayload(i, 'DOCK-01: one of many', T('20T09:00:00')))), R).ok, true, '2,048 commits');
  for (const [path, value, field, said_] of [
    [['ref'], undefined, 'ref', null],
    [['ref'], 7, 'ref', null],
    [['ref'], 'refs/heads/', 'ref', null],
    [['ref'], `refs/heads/${'b'.repeat(BRANCH_MAX + 1)}`, 'ref', deliveryFieldTooLongWords('ref', BRANCH_MAX)],
    [['deleted'], undefined, 'deleted', null],
    [['deleted'], 'no', 'deleted', null],
    [['commits'], undefined, 'commits', null],
    [['commits'], 'none of them', 'commits', null],
    [['commits'], Array.from({ length: PUSH_COMMITS_MAX + 1 }, (_, i) => commitPayload(i, 'DOCK-01: one of many', T('20T09:00:00'))), 'commits', null],
    [['commits', 0], 'not a commit', 'commits[0]', null],
    [['commits', 0, 'id'], undefined, 'commits[0].id', null],
    [['commits', 0, 'id'], 'not-a-sha', 'commits[0].id', null],
    [['commits', 1, 'id'], shaOf(2).toUpperCase(), 'commits[1].id', null],
    [['commits', 0, 'message'], undefined, 'commits[0].message', null],
    [['commits', 0, 'message'], 7, 'commits[0].message', null],
    [['commits', 0, 'message'], `DOCK-01: ${'m'.repeat(rules.TEXT_MAX)}`, 'commits[0].message', deliveryFieldTooLongWords('commits[0].message', rules.TEXT_MAX)],
    [['commits', 0, 'timestamp'], undefined, 'commits[0].timestamp', null],
    [['commits', 0, 'timestamp'], 'yesterday', 'commits[0].timestamp', null],
    [['commits', 0, 'timestamp'], '2026-12-20 09:10:00', 'commits[0].timestamp', null],
    [['commits', 0, 'distinct'], undefined, 'commits[0].distinct', null],
    [['commits', 0, 'distinct'], 'yes', 'commits[0].distinct', null],
  ] as const) refusedAt(pushOf(bent(push, path, value), R), field, said_ ?? deliveryFieldWords(field), value);

  // A pull request: opened; closed merged; closed unmerged; an action not read; a head whose fork is gone.
  assert.deepEqual(pullRequestOf(prPayload({ title: '  DOCK-01: a made-up dock fix  ' })), { ok: true, value: {
    action: 'opened', number: 7, title: 'DOCK-01: a made-up dock fix', createdAt: D('20T09:00:00'), closing: null,
    headBranch: 'dock-01-fix', headRepoId: REPO.id, baseBranch: 'main', baseRepoId: REPO.id,
  } });
  const merged = mergedPr(7, T('20T10:00:00'));
  assert.deepEqual(pullRequestOf(merged), { ok: true, value: {
    action: 'closed', number: 7, title: 'DOCK-07: a made-up change 7', createdAt: D('20T09:00:00'), closing: { merged: true, at: D('20T10:00:00'), sha: shaOf('merge 7') },
    headBranch: 'dock-07', headRepoId: REPO.id, baseBranch: 'main', baseRepoId: REPO.id,
  } });
  const closed = prPayload({ action: 'closed', state: 'closed', closedAt: T('20T11:00:00'), mergeSha: null });
  assert.deepEqual(pullRequestOf(closed), { ok: true, value: {
    action: 'closed', number: 7, title: 'DOCK-01: a made-up dock fix', createdAt: D('20T09:00:00'), closing: { merged: false, at: D('20T11:00:00') },
    headBranch: 'dock-01-fix', headRepoId: REPO.id, baseBranch: 'main', baseRepoId: REPO.id,
  } });
  for (const action of ['edited', 'synchronize', 'labeled', 'ready_for_review']) assert.deepEqual(pullRequestOf(prPayload({ action })), { ok: true, value: null }, action);
  const gone = pullRequestOf(prPayload({ headRepo: null }));
  assert.equal(gone.ok && gone.value !== null ? gone.value.headRepoId : 'refused', null, 'a head whose fork is gone');
  for (const [payload, path, value, field, said_] of [
    [prPayload(), ['action'], undefined, 'action', null],
    [prPayload(), ['action'], 7, 'action', null],
    [prPayload(), ['number'], undefined, 'number', null],
    [prPayload(), ['number'], 0, 'number', null],
    [prPayload(), ['number'], 10_000_000, 'number', null],
    [prPayload(), ['number'], 1.5, 'number', null],
    [prPayload(), ['number'], '7', 'number', null],
    [prPayload(), ['pull_request'], undefined, 'pull_request', null],
    [prPayload(), ['pull_request', 'title'], undefined, 'pull_request.title', null],
    [prPayload(), ['pull_request', 'title'], 7, 'pull_request.title', null],
    [prPayload(), ['pull_request', 'title'], '   ', 'pull_request.title', deliveryFieldBlankWords('pull_request.title')],
    [prPayload(), ['pull_request', 'title'], `DOCK-01: ${'t'.repeat(rules.TITLE_MAX)}`, 'pull_request.title', deliveryFieldTooLongWords('pull_request.title', rules.TITLE_MAX)],
    [prPayload(), ['pull_request', 'state'], undefined, 'pull_request.state', null],
    [prPayload(), ['pull_request', 'state'], 'merged', 'pull_request.state', null],
    [prPayload(), ['pull_request', 'created_at'], undefined, 'pull_request.created_at', null],
    [prPayload(), ['pull_request', 'created_at'], 'yesterday', 'pull_request.created_at', null],
    [prPayload(), ['pull_request', 'merged'], undefined, 'pull_request.merged', null],
    [prPayload(), ['pull_request', 'merged'], 'false', 'pull_request.merged', null],
    [prPayload(), ['pull_request', 'merged_at'], undefined, 'pull_request.merged_at', null],
    [prPayload(), ['pull_request', 'merged_at'], 'soon after', 'pull_request.merged_at', null],
    [prPayload(), ['pull_request', 'merge_commit_sha'], undefined, 'pull_request.merge_commit_sha', null],
    [prPayload(), ['pull_request', 'merge_commit_sha'], 'abc123', 'pull_request.merge_commit_sha', null],
    [prPayload(), ['pull_request', 'closed_at'], undefined, 'pull_request.closed_at', null],
    [prPayload(), ['pull_request', 'closed_at'], 'later on', 'pull_request.closed_at', null],
    [merged, ['pull_request', 'merged_at'], null, 'pull_request.merged_at', null],
    [merged, ['pull_request', 'merge_commit_sha'], null, 'pull_request.merge_commit_sha', null],
    [closed, ['pull_request', 'closed_at'], null, 'pull_request.closed_at', null],
    [prPayload(), ['pull_request', 'head'], undefined, 'pull_request.head', null],
    [prPayload(), ['pull_request', 'head', 'ref'], undefined, 'pull_request.head.ref', null],
    [prPayload(), ['pull_request', 'head', 'ref'], '', 'pull_request.head.ref', null],
    [prPayload(), ['pull_request', 'head', 'ref'], 'b'.repeat(BRANCH_MAX + 1), 'pull_request.head.ref', deliveryFieldTooLongWords('pull_request.head.ref', BRANCH_MAX)],
    [prPayload(), ['pull_request', 'head', 'repo'], undefined, 'pull_request.head.repo.id', null],
    [prPayload(), ['pull_request', 'head', 'repo'], { id: -1 }, 'pull_request.head.repo.id', null],
    [prPayload(), ['pull_request', 'base'], undefined, 'pull_request.base', null],
    [prPayload(), ['pull_request', 'base', 'ref'], '', 'pull_request.base.ref', null],
    [prPayload(), ['pull_request', 'base', 'repo'], null, 'pull_request.base.repo.id', null],
    [prPayload(), ['pull_request', 'base', 'repo'], { id: '4242001' }, 'pull_request.base.repo.id', null],
  ] as const) refusedAt(pullRequestOf(bent(payload, path, value)), field, said_ ?? deliveryFieldWords(field), value);

  // A deployment status: its state, its instant, the sha deployed and the environment.
  const deploy = deployPayload('success', 'Production', shaOf('merge 7'), T('20T12:00:00'));
  assert.deepEqual(deploymentStatusOf(deploy), { ok: true, value: { state: 'success', at: D('20T12:00:00'), sha: shaOf('merge 7'), environment: 'Production' } });
  for (const [path, value, field] of [
    [['deployment_status'], undefined, 'deployment_status'],
    [['deployment_status', 'state'], undefined, 'deployment_status.state'],
    [['deployment_status', 'state'], '', 'deployment_status.state'],
    [['deployment_status', 'created_at'], 'just now', 'deployment_status.created_at'],
    [['deployment'], undefined, 'deployment'],
    [['deployment', 'sha'], undefined, 'deployment.sha'],
    [['deployment', 'sha'], 'abc123', 'deployment.sha'],
    [['deployment', 'environment'], undefined, 'deployment.environment'],
    [['deployment', 'environment'], '', 'deployment.environment'],
  ] as const) refusedAt(deploymentStatusOf(bent(deploy, path, value)), field, deliveryFieldWords(field), value);

  // A subject: the first line that is not blank, trimmed, whole.
  assert.equal(subjectOf('DOCK-01: the subject\n\nthe body'), 'DOCK-01: the subject');
  assert.equal(subjectOf('\n  \r\n\t\n  DOCK-01: after blank lines  \nthe body'), 'DOCK-01: after blank lines');
  assert.equal(subjectOf('\r\n\r\n'), null);
  assert.equal(subjectOf(''), null);
  // A key: the task key a title starts with, by the work log's own rule; '#N' when it names none; the title trimmed.
  assert.deepEqual(prKeyOf(7, '  DOCK-01: a made-up dock fix '), { key: 'DOCK-01', title: 'DOCK-01: a made-up dock fix' });
  assert.deepEqual(prKeyOf(7, 'DOCK-01 a made-up dock fix'), { key: 'DOCK-01', title: 'DOCK-01 a made-up dock fix' });
  assert.deepEqual(prKeyOf(9, 'a made-up change that names no key'), { key: '#9', title: 'a made-up change that names no key' });
  assert.deepEqual(prKeyOf(9, 'dock-01: in lower case'), { key: '#9', title: 'dock-01: in lower case' });
  assert.deepEqual(prKeyOf(9, `DOCK-${'1'.repeat(rules.KEY_MAX)}: a key over 48`), { key: '#9', title: `DOCK-${'1'.repeat(rules.KEY_MAX)}: a key over 48` });
});

test('D1 THE RULES THE READS FEED: an own PR, a live deploy, the content type, what each event asks, the hookup\'s view, the address', () => {
  const pr = (o: PrOver): github.PullRequest => {
    const read = pullRequestOf(prPayload(o));
    assert.ok(read.ok && read.value !== null);
    return read.value;
  };
  assert.equal(isOwnPullRequest(pr({}), R), true);
  assert.equal(isOwnPullRequest(pr({ headRepo: FORK_ID }), R), false, 'a fork\'s');
  assert.equal(isOwnPullRequest(pr({ headRepo: null }), R), false, 'a fork gone');
  assert.equal(isOwnPullRequest(pr({ baseRepo: OTHER_REPO.id }), R), false, 'into another repository');
  const status = (state: string, environment: string): github.DeployStatus => ({ state, environment, at: D('20T12:00:00'), sha: shaOf('merge 7') });
  assert.equal(isLiveDeploy(status('success', 'production')), true);
  assert.equal(isLiveDeploy(status('success', 'Production')), true);
  for (const [state, environment] of [['success', 'Preview'], ['success', 'production-eu'], ['failure', 'Production'], ['error', 'Production'], ['in_progress', 'Production'], ['pending', 'Production']]) {
    assert.equal(isLiveDeploy(status(state, environment)), false, `${state} to ${environment}`);
  }
  assert.equal(isJsonContentType('application/json'), true);
  assert.equal(isJsonContentType('Application/JSON; charset=utf-8'), true);
  for (const other of [null, '', 'application/x-www-form-urlencoded', 'application/jsonx', 'text/json', 'json']) assert.equal(isJsonContentType(other), false, String(other));

  const push = pushPayload('dock-01-fix', [commitPayload(1, 'DOCK-01: one', T('20T09:10:00'))]);
  assert.equal(said(workOf('push', push, R)), said({ ok: true, value: { kind: 'push', push: { branch: 'dock-01-fix', commits: [{ sha: shaOf(1), subject: 'DOCK-01: one', at: D('20T09:10:00'), distinct: true }] } } }));
  assert.deepEqual(workOf('push', pushPayload('main', []), R), { ok: true, value: { kind: 'nothing' } });
  assert.equal(workOf('pull_request', prPayload(), R).ok && (workOf('pull_request', prPayload(), R) as { value: github.Work }).value.kind, 'pull_request');
  assert.deepEqual(workOf('pull_request', prPayload({ headRepo: FORK_ID }), R), { ok: true, value: { kind: 'nothing' } }, 'a fork\'s PR asks nothing');
  assert.deepEqual(workOf('pull_request', prPayload({ action: 'edited' }), R), { ok: true, value: { kind: 'nothing' } });
  assert.deepEqual(workOf('deployment_status', deployPayload('success', 'production', shaOf('merge 7'), T('20T12:00:00')), R), { ok: true, value: { kind: 'deploy', deploy: { state: 'success', at: D('20T12:00:00'), sha: shaOf('merge 7'), environment: 'production' } } });
  assert.deepEqual(workOf('deployment_status', deployPayload('success', 'Preview', shaOf('merge 7'), T('20T12:00:00')), R), { ok: true, value: { kind: 'nothing' } });
  for (const event of ['ping', 'issues', 'release', 'workflow_run']) assert.deepEqual(workOf(event, pingPayload(), R), { ok: true, value: { kind: 'nothing' } }, event);
  assert.deepEqual(workOf('push', bent(push, ['commits', 0, 'id'], 'not-a-sha'), R), { ok: false, field: 'commits[0].id', words: deliveryFieldWords('commits[0].id') }, 'a reader\'s refusal passes through');

  assert.deepEqual(hookViewOf({ hook_key: KEY_A, repo_name: null, last_delivery_at: null }), { key: KEY_A, repo: null, lastDeliveryAt: null });
  assert.deepEqual(hookViewOf({ hook_key: KEY_A, repo_name: REPO.name, last_delivery_at: D('20T09:05:00') }), { key: KEY_A, repo: REPO.name, lastDeliveryAt: T('20T09:05:00.000') });
  assert.throws(() => hookViewOf({ hook_key: KEY_A, repo_name: REPO.name, last_delivery_at: null }), /a repository with no delivery, or a delivery with no repository/);
  assert.throws(() => hookViewOf({ hook_key: KEY_A, repo_name: null, last_delivery_at: D('20T09:05:00') }), /a repository with no delivery, or a delivery with no repository/);
  assert.deepEqual(Object.keys(github.HOOK_VIEW_SELECT), ['hook_key', 'repo_name', 'last_delivery_at'], 'the view reads no secret');

  assert.equal(GITHUB_HOOK_PATH, '/api/webhooks/github/');
  assert.equal(githubAddressOf('https://made-up.example', KEY_A), `https://made-up.example/api/webhooks/github/${KEY_A}`);
  assert.equal(githubAddressOf('https://made-up.example//', KEY_A), `https://made-up.example/api/webhooks/github/${KEY_A}`, 'no doubled slash');
  assert.equal(github.githubAddressOf, githubAddressOf, 'github.ts re-exports the leaf\'s rule');
  assert.equal(code(ADDRESS).includes('import'), false, 'the leaf imports nothing — the panel draws the address in the browser');
  assert.deepEqual([HOOK_KEY_SHAPE.source, HOOK_BODY_MAX_BYTES, BRANCH_MAX, PUSH_COMMITS_MAX, github.PR_NUMBER_MAX], [HOOK_KEY_PATTERN, 4 * 1024 * 1024, 255, 2048, 9_999_999]);
  assert.equal(EVENT_SHAPE.test('deployment_status'), true);
  assert.equal(EVENT_SHAPE.test('Push'), false);
  assert.equal(DELIVERY_SHAPE.test(DELIVERY_ID), true);
  assert.equal(DELIVERY_SHAPE.test('not-a-guid'), false);
});

test('T1 THE STATUS: each milestone sets its own; the latest fact wins and a tie is broken opened < closed < merged < live; a task with two PRs reads its latest; a task with none keeps its own; the span widens', () => {
  const fact = (kind: string, at: string) => ({ kind, at: D(at) });
  assert.deepEqual(PR_FACT_STATUS.map((p) => [p.kind, p.status]), [['pr_opened', 'pr_open'], ['pr_closed', 'closed'], ['pr_merged', 'merged'], ['live', 'live']]);
  for (const [kind, status] of [['pr_opened', 'pr_open'], ['pr_closed', 'closed'], ['pr_merged', 'merged'], ['live', 'live']]) assert.equal(githubStatusOf([fact(kind, '20T09:00:00')]), status, kind);
  assert.equal(githubStatusOf([]), null, 'a task with no facts keeps its own');
  assert.equal(githubStatusOf([fact('ask', '20T09:00:00'), fact('commit', '20T10:00:00'), fact('report', '20T11:00:00')]), null, 'a task with no PR fact keeps its own');
  assert.equal(githubStatusOf([fact('pr_merged', '20T10:00:00'), fact('pr_opened', '20T09:00:00')]), 'merged', 'the latest wins');
  assert.equal(githubStatusOf([fact('pr_opened', '20T11:00:00'), fact('pr_closed', '20T10:00:00')]), 'pr_open', 'the latest wins, whatever its rank');
  // The ties, in either order.
  for (const [a, b, status] of [['pr_opened', 'pr_closed', 'closed'], ['pr_closed', 'pr_merged', 'merged'], ['pr_merged', 'live', 'live'], ['pr_opened', 'live', 'live']]) {
    assert.equal(githubStatusOf([fact(a, '20T10:00:00'), fact(b, '20T10:00:00')]), status, `${a} = ${b}`);
    assert.equal(githubStatusOf([fact(b, '20T10:00:00'), fact(a, '20T10:00:00')]), status, `${b} = ${a}`);
  }
  // A task with two PRs: the first merged and live, the second opened after — it reads PR open; the second merged — Merged.
  const two = [fact('pr_opened', '20T09:00:00'), fact('pr_merged', '20T10:00:00'), fact('live', '20T11:00:00'), fact('pr_opened', '20T12:00:00')];
  assert.equal(githubStatusOf(two), 'pr_open');
  assert.equal(githubStatusOf([...two, fact('pr_merged', '20T13:00:00')]), 'merged');
  // The span.
  assert.deepEqual(spanOf(D('20T10:00:00'), D('20T11:00:00'), [D('20T09:00:00'), D('20T10:30:00'), D('20T12:00:00')]), { first: D('20T09:00:00'), last: D('20T12:00:00') });
  assert.deepEqual(spanOf(D('20T10:00:00'), D('20T11:00:00'), []), { first: D('20T10:00:00'), last: D('20T11:00:00') });
});

// ─── G1 — the gate, in order ─────────────────────────────────────────────────

/** The calls of a delivery signed right, up to the limiter: the one read, the body, the secret, the limit. */
const SIGNED = ['work_log_github_hooks.findUnique', 'body', 'decryptToken', 'rateLimit'];
const onePush = (): unknown => pushPayload('dock-01-fix', [commitPayload(1, 'DOCK-01: wire the made-up dock\n\nthe commit body, never kept', T('20T09:10:00'))]);
/** A cipher of the secret under a key that is not the one the house holds now. */
function cipherUnderAnotherKey(plain: string): string {
  const saved = { key: process.env.TOKEN_ENCRYPTION_KEY, id: process.env.TOKEN_ENCRYPTION_KEY_ID };
  assert.ok(saved.key !== undefined && saved.id !== undefined);
  process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString('base64');
  process.env.TOKEN_ENCRYPTION_KEY_ID = 'madeup2';
  try {
    return cipher.encryptToken(plain);
  } finally {
    process.env.TOKEN_ENCRYPTION_KEY = saved.key;
    process.env.TOKEN_ENCRYPTION_KEY_ID = saved.id;
  }
}
/** A cipher of the secret whose tag was changed — of the stored form still, so its CHECK lets it stand. */
function cipherTamperedWith(plain: string): string {
  const parts = cipher.encryptToken(plain).split(':');
  parts[4] = Buffer.alloc(16, 1).toString('base64');
  return parts.join(':');
}

test('G1a A KEY OR A SIGNATURE OF NO SHAPE → 401, with NO query and no byte of the body read', async () => {
  const signed = sign(SECRET_A, bytesOfPayload(pingPayload()));
  for (const [label, sent] of [
    ['a key of fifteen', { key: KEY_A.slice(1) }],
    ['a key of seventeen', { key: `${KEY_A}0` }],
    ['a key in capitals', { key: KEY_A.toUpperCase() }],
    ['a key not hex', { key: 'g'.repeat(16) }],
    ['no signature', { signature: null }],
    ['a sha1 signature', { signature: signed.replace('sha256=', 'sha1=') }],
    ['a signature in capitals', { signature: `sha256=${signed.slice(7).toUpperCase()}` }],
    ['a bare hex', { signature: signed.slice(7) }],
    ['a signature cut short', { signature: signed.slice(0, -1) }],
    ['a key of no shape and a length over the cap', { key: 'nope', contentLength: String(HOOK_BODY_MAX_BYTES + 1) }],
  ] as const) {
    const world = worldOf();
    assert.deepEqual(await quiet(() => deliver(world, sent)), UNAUTHORIZED, label);
    assert.deepEqual(world.calls, [], `${label}: no query, no byte read`);
    assert.equal(world.pulled, 0, label);
  }
});

test('G1b A CONTENT-LENGTH OVER 4 MiB → 413 in words, with no query and no byte read', async () => {
  const world = worldOf();
  assert.deepEqual(await quiet(() => deliver(world, { contentLength: String(HOOK_BODY_MAX_BYTES + 1) })), { status: 413, body: { error: HOOK_TOO_LARGE_WORDS } });
  assert.deepEqual(world.calls, []);
  assert.equal(world.pulled, 0);
});

test('G1c AN UNKNOWN KEY → 401 after ONE read — by its key — and no byte of the body read', async () => {
  const world = worldOf();
  assert.deepEqual(await quiet(() => deliver(world, { key: KEY_B })), UNAUTHORIZED);
  assert.deepEqual(world.calls, ['work_log_github_hooks.findUnique']);
  assert.deepEqual(world.wheres, [{ call: 'work_log_github_hooks.findUnique', where: { hook_key: KEY_B } }]);
  assert.equal(world.pulled, 0);
});

test('G1d A WRONG SIGNATURE → the same 401 as an unknown key, byte for byte, with no write and the limiter not called', async () => {
  const unknown = await quiet(() => deliver(worldOf(), { key: KEY_B, event: 'push', payload: onePush() }));
  for (const [label, sent] of [
    ['signed under another secret', { secret: SECRET_B }],
    ['signed over other bytes', { signature: sign(SECRET_A, bytesOf('{}')) }],
    ['signed by the documented example', { signature: 'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17' }],
  ] as const) {
    for (const world of [worldOf(), boundWorld()]) {
      const before = stateOf(world);
      const answer = await quiet(() => deliver(world, { event: 'push', payload: onePush(), ...sent }));
      assert.equal(said(answer), said(unknown), `${label}: the same 401, byte for byte`);
      assert.deepEqual(world.calls, ['work_log_github_hooks.findUnique', 'body', 'decryptToken'], label);
      assert.deepEqual(world.limited, [], `${label}: the limiter is not called`);
      assert.equal(stateOf(world), before, `${label}: nothing written`);
    }
  }
});

test('G1e THE SIGNATURE IS OVER THE RAW BYTES AS SENT — never the parsed JSON: the bytes GitHub signed pass, in one chunk or many; the same JSON in other bytes does not', async () => {
  const payload = onePush();
  const spaced = bytesOfPayload(payload);
  const compact = bytesOf(JSON.stringify(payload));
  for (const chunks of [1, 7]) {
    const world = boundWorld();
    assert.deepEqual(await quiet(() => deliver(world, { event: 'push', bytes: spaced, chunks })), { status: 200, body: { ok: true, event: 'push', added: 1, skipped: 0 } }, `${chunks} chunk(s)`);
  }
  const reserialized = boundWorld();
  assert.deepEqual(await quiet(() => deliver(reserialized, { event: 'push', bytes: compact, signature: sign(SECRET_A, spaced) })), UNAUTHORIZED, 'the same JSON, other bytes');
  const overParsed = boundWorld();
  assert.deepEqual(await quiet(() => deliver(overParsed, { event: 'push', bytes: spaced, signature: sign(SECRET_A, compact) })), UNAUTHORIZED, 'a signature over the parsed JSON');
  assert.deepEqual([reserialized.facts, overParsed.facts], [[], []]);
});

test('G1f THE LIMITER: called ONCE, after the signature and before any other query — keyed by the hookup, 120 a minute', async () => {
  const first = worldOf();
  assert.equal((await quiet(() => deliver(first, {}))).status, 200);
  assert.deepEqual(first.calls, [...SIGNED, '$transaction', 'tx.work_log_github_hooks.updateMany', 'audit']);
  assert.deepEqual(first.limited, [{ key: `worklog-github:${KEY_A}`, options: { limit: 120, windowSeconds: 60 } }]);
  const push = boundWorld();
  assert.equal((await quiet(() => deliver(push, { event: 'push', payload: onePush() }))).status, 200);
  assert.deepEqual(push.calls, [...SIGNED, '$transaction', 'tx.work_log_github_hooks.updateMany', 'tx.work_log_github_hooks.findFirst', 'tx.work_log_github_hooks.updateMany', 'tx.work_log_events.findFirst', 'tx.work_log_events.createMany']);
  assert.equal(push.limited.length, 1);
});

test('G1g OVER THE LIMIT → 429 with Retry-After and no write; the limiter\'s own fault → 503, failed closed', async () => {
  const world = boundWorld();
  world.over = 17;
  const before = stateOf(world);
  const { value, lines } = await heard(() => deliver(world, { event: 'push', payload: onePush() }));
  assert.deepEqual(value, { status: 429, body: { error: 'Too many requests' }, headers: { 'Retry-After': '17' } });
  assert.deepEqual(world.calls, SIGNED);
  assert.equal(stateOf(world), before);
  assert.deepEqual(lines, [['[GitHub webhook] rate limited — nothing landed:', { retryAfterSeconds: 17 }]]);

  const faulty = boundWorld();
  faulty.limiterFault = new Error('made-up: the limiter\'s own table is gone');
  const failed = await heard(() => deliver(faulty, { event: 'push', payload: onePush() }));
  assert.deepEqual([failed.value.status, failed.value.body], [503, { ok: false, stage: 'GitHub webhook rate limit', error: 'Webhook refused', message: 'Webhook refused' }]);
  assert.deepEqual(faulty.calls, SIGNED);
  assert.equal(failed.lines.length, 1, 'the fault, by its name');
  holdsNone(failed, ['the limiter\'s own table is gone']);
});

test('G1h A BODY OVER 4 MiB BY ITS BYTES → 413: the read stops there, before the secret and the limiter; at 4 MiB it is read whole and judged by its signature', async () => {
  const world = worldOf();
  assert.deepEqual(await quiet(() => deliver(world, { bytes: new Uint8Array(HOOK_BODY_MAX_BYTES + 1).fill(32), chunks: 5 })), { status: 413, body: { error: HOOK_TOO_LARGE_WORDS } });
  assert.deepEqual(world.calls, ['work_log_github_hooks.findUnique', 'body']);
  assert.equal(world.cancelled, true, 'the read stopped');
  const at = worldOf();
  const exactly = new Uint8Array(HOOK_BODY_MAX_BYTES).fill(32);
  assert.deepEqual(await quiet(() => deliver(at, { bytes: exactly, signature: sign(SECRET_B, exactly), chunks: 4 })), UNAUTHORIZED);
  assert.deepEqual(at.calls, ['work_log_github_hooks.findUnique', 'body', 'decryptToken']);
  assert.equal(at.cancelled, false);
});

test('G1i 415: a content type not application/json, after the limit and before the transaction, nothing written; its parameters aside, application/json lands', async () => {
  for (const contentType of ['application/x-www-form-urlencoded', 'text/plain', null]) {
    const world = boundWorld();
    const before = stateOf(world);
    assert.deepEqual(await quiet(() => deliver(world, { contentType, bytes: bytesOf('payload=%7B%7D') })), { status: 415, body: { error: CONTENT_TYPE_REFUSED_WORDS } }, String(contentType));
    assert.deepEqual(world.calls, SIGNED);
    assert.equal(stateOf(world), before);
  }
  const world = boundWorld();
  assert.equal((await quiet(() => deliver(world, { contentType: 'application/json; charset=utf-8' }))).status, 200);
});

test('G1j 400: not JSON; the event\'s and the delivery\'s headers; no repository; a reader\'s refusal — each naming its field, before the transaction, nothing written', async () => {
  for (const [label, sent, answer] of [
    ['not JSON', { bytes: bytesOf('payload=%7B%7D') }, { status: 400, body: { error: BODY_NOT_JSON_WORDS } }],
    ['not UTF-8', { bytes: new Uint8Array([0x7b, 0xff, 0x7d]) }, { status: 400, body: { error: BODY_NOT_JSON_WORDS } }],
    ['no event', { event: null }, { status: 400, body: { error: deliveryFieldWords('X-GitHub-Event'), field: 'X-GitHub-Event' } }],
    ['an event of no shape', { event: 'Push' }, { status: 400, body: { error: deliveryFieldWords('X-GitHub-Event'), field: 'X-GitHub-Event' } }],
    ['no delivery', { delivery: null }, { status: 400, body: { error: deliveryFieldWords('X-GitHub-Delivery'), field: 'X-GitHub-Delivery' } }],
    ['a delivery of no shape', { delivery: 'delivery-7' }, { status: 400, body: { error: deliveryFieldWords('X-GitHub-Delivery'), field: 'X-GitHub-Delivery' } }],
    ['no repository', { payload: bent(pingPayload(), ['repository'], undefined) }, { status: 400, body: { error: NO_REPOSITORY_WORDS, field: 'repository' } }],
    ['a commit of no sha', { event: 'push', payload: bent(onePush(), ['commits', 0, 'id'], 'not-a-sha') }, { status: 400, body: { error: deliveryFieldWords('commits[0].id'), field: 'commits[0].id' } }],
  ] as const) {
    const world = boundWorld();
    const before = stateOf(world);
    assert.deepEqual(await quiet(() => deliver(world, sent)), answer, label);
    assert.deepEqual(world.calls, SIGNED, `${label}: refused before the transaction`);
    assert.equal(stateOf(world), before, label);
  }
});

test('G1k A SECRET THAT CANNOT BE DECRYPTED → 500, failed closed — not 401 — with the limiter not called and nothing written', async () => {
  for (const [label, secretCipher] of [['under a key that is gone', cipherUnderAnotherKey(SECRET_A)], ['tampered with', cipherTamperedWith(SECRET_A)]] as const) {
    const world = worldOf([{ ...hookRowOf(CALLER.id, KEY_A, SECRET_A, REPO), secret_cipher: secretCipher }]);
    const before = stateOf(world);
    const { value, lines } = await heard(() => deliver(world, { event: 'push', payload: onePush() }));
    assert.deepEqual([value.status, value.body], [500, { ok: false, stage: 'GitHub webhook', error: 'Webhook failed', message: 'Webhook failed' }], label);
    assert.deepEqual(world.calls, ['work_log_github_hooks.findUnique', 'body', 'decryptToken'], label);
    assert.deepEqual(world.limited, [], label);
    assert.equal(stateOf(world), before, label);
    assert.equal(lines.length, 1, `${label}: one line, the fault by its name`);
    holdsNone([value, lines], [SECRET_A, secretCipher]);
  }
});

test('G1l NOTHING OF THE PAYLOAD in any answer or console line — every refusal and every landing, the payload rich in what is never kept', async () => {
  const rich = onePush();
  const signature = sign(SECRET_A, bytesOfPayload(rich));
  const heardAll: unknown[] = [];
  const run = async (world: World, sent: Sent): Promise<number> => {
    const { value, lines } = await heard(() => deliver(world, { event: 'push', payload: rich, ...sent }));
    heardAll.push(value, lines);
    return value.status;
  };
  const statuses = [
    await run(boundWorld(), { secret: SECRET_B }),
    await run(boundWorld(), { contentLength: String(HOOK_BODY_MAX_BYTES + 1) }),
    await run(boundWorld(), { contentType: 'text/plain' }),
    await run(boundWorld(), { payload: bent(rich, ['commits', 0, 'timestamp'], 'the commit body, never kept') }),
    await run(Object.assign(boundWorld(), { over: 5 }), {}),
    await run(worldOf([{ ...hookRowOf(CALLER.id, KEY_A, SECRET_A, REPO), secret_cipher: cipherTamperedWith(SECRET_A) }]), {}),
    await run(worldOf([hookRowOf(CALLER.id, KEY_A, SECRET_A, OTHER_REPO)]), {}),
    await run(boundWorld(), {}),
  ];
  assert.deepEqual(statuses, [401, 413, 415, 400, 429, 500, 409, 200]);
  holdsNone(heardAll, [...NEVER_KEPT, SECRET_A, signature, 'DOCK-01: wire the made-up dock', shaOf(1), 'dock-01-fix']);
});

// ─── E1 · E2 · E3 — the events ───────────────────────────────────────────────

/** The facts as the database holds them, their made-up ids and creation aside. */
const factsSeen = (world: World) => world.facts.map(({ user_id, task_id, kind, at, source, ref, text, sha, pr_number, branch }) => ({ user_id, task_id, kind, at, source, ref, text, sha, pr_number, branch }));
const commitSeen = (n: number | string, subject: string, at: string, branch: string, taskId: string | null) =>
  ({ user_id: CALLER.id, task_id: taskId, kind: 'commit', at: D(at), source: 'github', ref: `commit:${shaOf(n)}`, text: subject, sha: shaOf(n), pr_number: null, branch });
const landed = (event: string, added: number, skipped: number): Answer => ({ status: 200, body: { ok: true, event, added, skipped } });
const pushed = (world: World, branch: string, commits: unknown[]): Promise<Answer> => quiet(() => deliver(world, { event: 'push', payload: pushPayload(branch, commits) }));
const pulled = (world: World, payload: unknown): Promise<Answer> => quiet(() => deliver(world, { event: 'pull_request', payload }));
const deployed = (world: World, state: string, environment: string, sha: string, at: string): Promise<Answer> =>
  quiet(() => deliver(world, { event: 'deployment_status', payload: deployPayload(state, environment, sha, T(at)) }));

test('E1a PUSH: a branch\'s commits become facts with their subjects — each its sha, its instant, its subject ALONE, its branch, source github — waiting for their PR when none is open; no task is made', async () => {
  const world = boundWorld();
  assert.deepEqual(await pushed(world, 'dock-01-fix', [
    commitPayload(1, 'DOCK-01: wire the made-up dock\n\nthe commit body, never kept', T('20T09:10:00')),
    commitPayload(2, 'DOCK-01: test the made-up dock\r\n\r\nthe commit body, never kept', T('20T09:20:00')),
  ]), landed('push', 2, 0));
  assert.deepEqual(factsSeen(world), [commitSeen(1, 'DOCK-01: wire the made-up dock', '20T09:10:00', 'dock-01-fix', null), commitSeen(2, 'DOCK-01: test the made-up dock', '20T09:20:00', 'dock-01-fix', null)]);
  assert.deepEqual(world.tasks, [], 'a push makes no task');
  assert.deepEqual(world.audits, [], 'a push writes no audit row: its facts are the record');
  holdsNone([world.facts, world.tasks], NEVER_KEPT);
  scopedTo(world, CALLER.id);
});

test('E1b PUSH: the default branch, a tag, a deletion and a commit with distinct false write nothing', async () => {
  for (const [label, payload, skipped] of [
    ['the default branch', pushPayload('main', [commitPayload(1, 'DOCK-01: on main', T('20T09:10:00'))]), 0],
    ['a tag', pushPayload('v1.0.0', [commitPayload(1, 'DOCK-01: tagged', T('20T09:10:00'))], { ref: 'refs/tags/v1.0.0' }), 0],
    ['a deletion', pushPayload('dock-01-fix', [], { deleted: true, after: '0'.repeat(40) }), 0],
    ['a commit with distinct false', pushPayload('dock-01-fix', [commitPayload(1, 'DOCK-01: seen on another branch first', T('20T09:10:00'), false)]), 1],
  ] as const) {
    const world = boundWorld();
    assert.deepEqual(await quiet(() => deliver(world, { event: 'push', payload })), landed('push', 0, skipped), label);
    assert.deepEqual([world.facts, world.tasks], [[], []], label);
  }
});

test('E1c PUSH: a commit on an open PR\'s branch joins its task, its span widened, its status untouched; one with no PR waits; once the PR merged, the next waits', async () => {
  const world = boundWorld();
  assert.deepEqual(await pulled(world, prPayload()), landed('pull_request', 1, 0));
  const task = taskOf(world, 'DOCK-01');
  assert.deepEqual(await pushed(world, 'dock-01-fix', [commitPayload(1, 'DOCK-01: on the PR\'s branch', T('20T09:30:00'))]), landed('push', 1, 0));
  assert.deepEqual(await pushed(world, 'dock-09-other', [commitPayload(2, 'DOCK-09: on a branch with no PR', T('20T09:40:00'))]), landed('push', 1, 0));
  assert.deepEqual(factsSeen(world).filter((f) => f.kind === 'commit'), [commitSeen(1, 'DOCK-01: on the PR\'s branch', '20T09:30:00', 'dock-01-fix', task.id), commitSeen(2, 'DOCK-09: on a branch with no PR', '20T09:40:00', 'dock-09-other', null)]);
  assert.deepEqual([task.status, task.first_at, task.last_at], ['pr_open', D('20T09:00:00'), D('20T09:30:00')]);
  assert.deepEqual(rowOf(world, 'DOCK-01').commits, 1);
  await pulled(world, mergedPr(7, T('20T10:00:00'), { title: 'DOCK-01: a made-up dock fix', head: 'dock-01-fix' }));
  assert.deepEqual(await pushed(world, 'dock-01-fix', [commitPayload(3, 'DOCK-01: after the merge', T('20T10:30:00'))]), landed('push', 1, 0));
  assert.equal(world.facts.find((f) => f.sha === shaOf(3))?.task_id, null, 'the merged PR\'s branch: it waits for the next PR opened from it');
  scopedTo(world, CALLER.id);
});

test('E1d PUSH: the same delivery twice adds nothing twice; a commit with no subject is counted skipped', async () => {
  const world = boundWorld();
  const payload = pushPayload('dock-01-fix', [commitPayload(1, 'DOCK-01: one', T('20T09:10:00')), commitPayload(2, 'DOCK-01: two', T('20T09:20:00'))]);
  assert.deepEqual(await quiet(() => deliver(world, { event: 'push', payload })), landed('push', 2, 0));
  assert.deepEqual(await quiet(() => deliver(world, { event: 'push', payload })), landed('push', 0, 2), 'told twice, kept once');
  assert.equal(world.facts.length, 2);
  const blank = boundWorld();
  assert.deepEqual(await pushed(blank, 'dock-01-fix', [commitPayload(1, '\n   \r\n\t', T('20T09:10:00')), commitPayload(2, 'DOCK-01: has one', T('20T09:20:00'))]), landed('push', 1, 1));
  assert.deepEqual(blank.facts.map((f) => f.sha), [shaOf(2)]);
});

test('E2a PULL_REQUEST OPENED makes the task by its title\'s key — or \'#N\' when it names none — PR open, its span the PR\'s creation; its opening fact carries the title and the head branch', async () => {
  const world = boundWorld();
  assert.deepEqual(await pulled(world, prPayload()), landed('pull_request', 1, 0));
  const task = taskOf(world, 'DOCK-01');
  assert.deepEqual({ ...task, id: 'made' }, { id: 'made', user_id: CALLER.id, key: 'DOCK-01', title: 'DOCK-01: a made-up dock fix', status: 'pr_open', first_at: D('20T09:00:00'), last_at: D('20T09:00:00') });
  assert.deepEqual(factsSeen(world), [{ user_id: CALLER.id, task_id: task.id, kind: 'pr_opened', at: D('20T09:00:00'), source: 'github', ref: 'pr:7:opened', text: 'DOCK-01: a made-up dock fix', sha: null, pr_number: 7, branch: 'dock-01-fix' }]);
  await pulled(world, prPayload({ number: 9, title: 'a made-up change that names no key', head: 'made-up-change', created: T('20T09:30:00') }));
  assert.deepEqual([taskOf(world, '#9').title, taskOf(world, '#9').status], ['a made-up change that names no key', 'pr_open']);
  assert.deepEqual(world.audits, [], 'a PR writes no audit row: its facts are the record');
  holdsNone([world.facts, world.tasks], NEVER_KEPT);
  scopedTo(world, CALLER.id);
});

test('E2b A TYPED TASK of the same key is joined — no task made — and then reads hooked up; the commits waiting on the PR\'s branch join it', async () => {
  const world = boundWorld();
  typedTask(world, 'DOCK-02', '19T08:00:00');
  assert.equal(rowOf(world, 'DOCK-02').hookedUp, false, 'typed by hand');
  await pushed(world, 'dock-02-work', [commitPayload(21, 'DOCK-02: work before the PR', T('20T09:05:00'))]);
  assert.equal(world.facts.find((f) => f.sha === shaOf(21))?.task_id, null, 'it waits');
  assert.deepEqual(await pulled(world, prPayload({ number: 8, title: 'DOCK-02: a made-up second change', head: 'dock-02-work' })), landed('pull_request', 1, 0));
  const task = taskOf(world, 'DOCK-02');
  assert.equal(world.tasks.length, 1, 'no task made: the typed one is joined');
  assert.deepEqual(refsOf(world, task), [`commit:${shaOf(21)}`, 'pr:8:opened', `text:${sha256('a made-up idea for DOCK-02')}`].sort());
  assert.deepEqual([task.title, task.status, task.first_at, task.last_at], ['DOCK-02: a made-up typed task', 'pr_open', D('19T08:00:00'), D('20T09:05:00')]);
  const row = rowOf(world, 'DOCK-02');
  assert.deepEqual([row.hookedUp, row.status, row.prs, row.commits], [true, 'pr_open', [8], 1]);
  assert.equal(isHookedUp(world.facts.filter((f) => f.task_id === task.id)), true);
  scopedTo(world, CALLER.id);
});

test('E2c MERGED, CLOSED, REOPENED: merged — its merge commit and base branch — reads Merged; closed reads Closed; reopened removes the closed fact and reads PR open', async () => {
  const world = boundWorld();
  await pulled(world, prPayload());
  assert.deepEqual(await pulled(world, mergedPr(7, T('20T10:00:00'), { title: 'DOCK-01: a made-up dock fix', head: 'dock-01-fix' })), landed('pull_request', 1, 1));
  const task = taskOf(world, 'DOCK-01');
  assert.deepEqual([task.status, task.last_at], ['merged', D('20T10:00:00')]);
  assert.deepEqual(factsSeen(world).find((f) => f.ref === 'pr:7:merged'), { user_id: CALLER.id, task_id: task.id, kind: 'pr_merged', at: D('20T10:00:00'), source: 'github', ref: 'pr:7:merged', text: null, sha: shaOf('merge 7'), pr_number: 7, branch: 'main' });

  const shut = boundWorld();
  await pulled(shut, prPayload());
  assert.deepEqual(await pulled(shut, prPayload({ action: 'closed', state: 'closed', closedAt: T('20T11:00:00'), mergeSha: null })), landed('pull_request', 1, 1));
  const closed = taskOf(shut, 'DOCK-01');
  assert.deepEqual([closed.status, closed.last_at], ['closed', D('20T11:00:00')]);
  assert.deepEqual(factsSeen(shut).find((f) => f.ref === 'pr:7:closed'), { user_id: CALLER.id, task_id: closed.id, kind: 'pr_closed', at: D('20T11:00:00'), source: 'github', ref: 'pr:7:closed', text: null, sha: null, pr_number: 7, branch: null });
  assert.deepEqual(await pulled(shut, prPayload({ action: 'reopened' })), landed('pull_request', 0, 1));
  assert.deepEqual([refsOf(shut, closed), closed.status], [['pr:7:opened'], 'pr_open'], 'the closed fact gone; PR open');
  scopedTo(shut, CALLER.id);
});

test('E2d A FORK\'S PULL REQUEST is not logged; another action writes nothing', async () => {
  for (const [label, payload] of [
    ['a fork\'s', prPayload({ headRepo: FORK_ID })],
    ['a fork\'s, the fork gone', prPayload({ headRepo: null })],
    ['a fork\'s merge', mergedPr(7, T('20T10:00:00'), { headRepo: FORK_ID })],
    ['edited', prPayload({ action: 'edited' })],
    ['synchronize', prPayload({ action: 'synchronize' })],
    ['labeled', prPayload({ action: 'labeled' })],
  ] as const) {
    const world = boundWorld();
    assert.deepEqual(await pulled(world, payload), landed('pull_request', 0, 0), label);
    assert.deepEqual([world.tasks, world.facts], [[], []], label);
  }
});

test('E2e A PR FIRST SEEN AT ITS MERGE still gets its opening — at its creation — and reads Merged, its span from its creation to its merge', async () => {
  const world = boundWorld();
  assert.deepEqual(await pulled(world, mergedPr(11, T('20T15:00:00'), { title: 'DOCK-11: a made-up change seen late', created: T('20T13:00:00') })), landed('pull_request', 2, 0));
  const task = taskOf(world, 'DOCK-11');
  assert.deepEqual([refsOf(world, task), task.status, task.first_at, task.last_at], [['pr:11:merged', 'pr:11:opened'], 'merged', D('20T13:00:00'), D('20T15:00:00')]);
  assert.equal(world.facts.find((f) => f.ref === 'pr:11:opened')?.at.getTime(), D('20T13:00:00').getTime());
});

test('E2f A TITLE EDITED LATER never moves a PR to another task — its opening fact holds it where it first landed', async () => {
  const world = boundWorld();
  typedTask(world, 'DOCK-04', '19T08:00:00');
  await pulled(world, prPayload());
  await pulled(world, prPayload({ action: 'closed', state: 'closed', closedAt: T('20T11:00:00'), mergeSha: null, title: 'DOCK-04: a made-up new name' }));
  await pulled(world, prPayload({ action: 'reopened', title: 'DOCK-03: another made-up name' }));
  await pulled(world, mergedPr(7, T('20T12:00:00'), { title: 'DOCK-03: another made-up name', head: 'dock-01-fix' }));
  assert.deepEqual(world.tasks.map((t) => t.key).sort(), ['DOCK-01', 'DOCK-04'], 'no task of the new names');
  assert.deepEqual(refsOf(world, taskOf(world, 'DOCK-01')), ['pr:7:merged', 'pr:7:opened']);
  assert.deepEqual(refsOf(world, taskOf(world, 'DOCK-04')), [`text:${sha256('a made-up idea for DOCK-04')}`], 'the typed task of the new key is not joined');
  assert.equal(taskOf(world, 'DOCK-01').title, 'DOCK-01: a made-up dock fix');
});

test('E2g FIRST_AT AND LAST_AT widen to a task\'s facts — a PR older than its typed task moves first_at back; a later merge moves last_at on; neither ever narrows', async () => {
  const world = boundWorld();
  typedTask(world, 'DOCK-02', '21T08:00:00');
  await pulled(world, prPayload({ number: 8, title: 'DOCK-02: a made-up second change', head: 'dock-02-work' }));
  const task = taskOf(world, 'DOCK-02');
  assert.deepEqual([task.first_at, task.last_at], [D('20T09:00:00'), D('21T08:00:00')]);
  await pulled(world, mergedPr(8, T('22T10:00:00'), { title: 'DOCK-02: a made-up second change', head: 'dock-02-work' }));
  assert.deepEqual([task.first_at, task.last_at, task.status], [D('20T09:00:00'), D('22T10:00:00'), 'merged']);
});

test('E2h A TASK WITH TWO PRs reads the latest of their facts: the first merged, the second opened — PR open; the second merged — Merged', async () => {
  const world = boundWorld();
  await pulled(world, prPayload({ number: 7, title: 'DOCK-01: part one', head: 'dock-01-a' }));
  await pulled(world, mergedPr(7, T('20T10:00:00'), { title: 'DOCK-01: part one', head: 'dock-01-a' }));
  assert.equal(taskOf(world, 'DOCK-01').status, 'merged');
  await pulled(world, prPayload({ number: 12, title: 'DOCK-01: part two', head: 'dock-01-b', created: T('20T11:00:00') }));
  assert.equal(taskOf(world, 'DOCK-01').status, 'pr_open');
  await pulled(world, mergedPr(12, T('20T12:00:00'), { title: 'DOCK-01: part two', head: 'dock-01-b', created: T('20T11:00:00') }));
  assert.deepEqual([world.tasks.length, taskOf(world, 'DOCK-01').status, rowOf(world, 'DOCK-01').prs], [1, 'merged', [7, 12]]);
});

/** Four PRs merged — 10, 7 and 8 into main, 9 into release; 10's task since opened again (PR 13), so it reads PR open, no longer Merged. */
async function mergedWorld(): Promise<World> {
  const world = boundWorld();
  const merge = (n: number, title: string, base: string, created: string, at: string) => pulled(world, mergedPr(n, T(at), { title, base, created: T(created), head: `dock-head-${n}` }));
  await merge(10, 'DOCK-04: a made-up change merged first', 'main', '20T07:00:00', '20T08:00:00');
  await pulled(world, prPayload({ number: 13, title: 'DOCK-04: a made-up follow-up', head: 'dock-head-13', created: T('20T08:30:00') }));
  await merge(7, 'DOCK-01: a made-up dock fix', 'main', '20T09:00:00', '20T10:00:00');
  await merge(9, 'DOCK-03: a made-up release fix', 'release', '20T09:30:00', '20T10:30:00');
  await merge(8, 'DOCK-02: a made-up second change', 'main', '20T09:45:00', '20T11:00:00');
  assert.deepEqual(['DOCK-01', 'DOCK-02', 'DOCK-03', 'DOCK-04'].map((k) => taskOf(world, k).status), ['merged', 'merged', 'merged', 'pr_open']);
  return world;
}
const statusesOf = (world: World): string[] => ['DOCK-01', 'DOCK-02', 'DOCK-03', 'DOCK-04'].map((k) => taskOf(world, k).status);

test('E3a DEPLOYMENT_STATUS: a Production success marks the sha\'s PR Live, and every PR merged before it into the same branch that still reads Merged — never one merged into another branch, never one that reads otherwise', async () => {
  const world = await mergedWorld();
  assert.deepEqual(await deployed(world, 'success', 'Production', shaOf('merge 9'), '20T11:30:00'), landed('deployment_status', 1, 0), 'release: PR 9 alone');
  assert.deepEqual(statusesOf(world), ['merged', 'merged', 'live', 'pr_open']);
  assert.deepEqual(await deployed(world, 'success', 'production', shaOf('merge 8'), '20T12:00:00'), landed('deployment_status', 2, 0));
  assert.deepEqual(statusesOf(world), ['live', 'live', 'live', 'pr_open'], 'PR 8 and PR 7 before it; PR 10\'s task reads PR open and is left so');
  const live = factsSeen(world).filter((f) => f.kind === 'live');
  assert.deepEqual(live.map((f) => [f.ref, f.at.toISOString(), f.sha, f.pr_number, f.branch, f.text]), [
    ['pr:9:live', T('20T11:30:00.000'), shaOf('merge 9'), 9, null, null],
    ['pr:7:live', T('20T12:00:00.000'), shaOf('merge 8'), 7, null, null],
    ['pr:8:live', T('20T12:00:00.000'), shaOf('merge 8'), 8, null, null],
  ]);
  for (const [key, ref] of [['DOCK-01', 'pr:7:live'], ['DOCK-02', 'pr:8:live'], ['DOCK-03', 'pr:9:live']]) {
    assert.equal(world.facts.find((f) => f.ref === ref)?.task_id, taskOf(world, key).id, ref);
  }
  assert.deepEqual([taskOf(world, 'DOCK-01').last_at, taskOf(world, 'DOCK-02').last_at], [D('20T12:00:00'), D('20T12:00:00')]);
  scopedTo(world, CALLER.id);
});

test('E3b DEPLOYMENT_STATUS: a Preview, a failure, an unknown sha and another environment write nothing; told twice, kept once', async () => {
  const world = await mergedWorld();
  const before = said([world.tasks, world.facts]);
  for (const [state, environment, sha] of [
    ['success', 'Preview', shaOf('merge 8')],
    ['failure', 'Production', shaOf('merge 8')],
    ['error', 'Production', shaOf('merge 8')],
    ['in_progress', 'Production', shaOf('merge 8')],
    ['success', 'staging', shaOf('merge 8')],
    ['success', 'Production', shaOf('a sha no PR merged as')],
  ]) {
    assert.deepEqual(await deployed(world, state, environment, sha, '20T12:00:00'), landed('deployment_status', 0, 0), `${state} to ${environment}`);
  }
  assert.equal(said([world.tasks, world.facts]), before, 'nothing written');
  assert.deepEqual(await deployed(world, 'success', 'Production', shaOf('merge 8'), '20T12:00:00'), landed('deployment_status', 2, 0));
  const once = said(world.facts);
  assert.deepEqual(await deployed(world, 'success', 'Production', shaOf('merge 8'), '20T12:00:00'), landed('deployment_status', 0, 1), 'told twice');
  assert.equal(said(world.facts), once, 'kept once');
});

// ─── R1 — the repository ─────────────────────────────────────────────────────

test('R1a THE FIRST DELIVERY BINDS THE REPOSITORY with ONE audit row — the hookup, the repository\'s id and name, the delivery\'s GUID; never the secret; the next writes none', async () => {
  const world = worldOf();
  const before = Date.now();
  assert.deepEqual(await quiet(() => deliver(world, {})), landed('ping', 0, 0));
  const hook = world.hooks[0];
  assert.deepEqual([hook.repo_id, hook.repo_name], [BigInt(REPO.id), REPO.name]);
  const first = hook.last_delivery_at;
  assert.ok(first !== null && first.getTime() >= before && first.getTime() <= Date.now(), 'its arrival');
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, type: 'external_integration' },
    action: { type: 'system_other', description: repositoryBoundWords(REPO.name) },
    target: { table: 'work_log_github_hooks', id: hook.id },
    payload: { after: { repo_id: REPO.id, repo_name: REPO.name } },
    request_id: DELIVERY_ID,
  }]);
  holdsNone(world.audits, [SECRET_A, hook.secret_cipher]);
  assert.deepEqual(await quiet(() => deliver(world, { delivery: '1c6d2e9f-8b3a-4f7c-8d4e-2e3f4a5b6c7d' })), landed('ping', 0, 0));
  assert.equal(world.audits.length, 1, 'the bind\'s alone');
  const second = world.hooks[0].last_delivery_at;
  assert.ok(second !== null && second.getTime() >= first.getTime(), 'the last delivery\'s arrival');
  scopedTo(world, CALLER.id);
});

test('R1b ANOTHER REPOSITORY → 409 in words and no write — not even the last delivery; one bound between the read and the bind is refused the same', async () => {
  const world = boundWorld();
  const before = stateOf(world);
  const answer = await quiet(() => deliver(world, { event: 'push', payload: { ...(onePush() as Row), repository: repositoryPayload({ id: OTHER_REPO.id, full_name: OTHER_REPO.name }) } }));
  assert.deepEqual(answer, { status: 409, body: { error: OTHER_REPOSITORY_WORDS } });
  assert.equal(stateOf(world), before);
  const raced = worldOf();
  raced.race = { call: 'tx.work_log_github_hooks.updateMany', run: (w) => { Object.assign(w.hooks[0], { repo_id: BigInt(OTHER_REPO.id), repo_name: OTHER_REPO.name, last_delivery_at: EARLY }); } };
  assert.deepEqual(await quiet(() => deliver(raced, {})), { status: 409, body: { error: OTHER_REPOSITORY_WORDS } });
  assert.deepEqual([raced.audits, raced.hooks[0].repo_name], [[], OTHER_REPO.name]);
});

test('R1c A RENAME keeps the id and takes the name — no second bind, no audit row', async () => {
  const world = boundWorld();
  assert.deepEqual(await quiet(() => deliver(world, { payload: pingPayload({ repository: repositoryPayload({ full_name: 'kite-co/dock-app-renamed' }) }) })), landed('ping', 0, 0));
  assert.deepEqual([world.hooks[0].repo_id, world.hooks[0].repo_name], [BigInt(REPO.id), 'kite-co/dock-app-renamed']);
  assert.deepEqual(world.audits, []);
});

test('R1d A HOOKUP GONE between the read and the bind → the same 401, nothing written', async () => {
  const world = worldOf();
  world.race = { call: 'tx.work_log_github_hooks.updateMany', run: (w) => { w.hooks = []; } };
  assert.deepEqual(await quiet(() => deliver(world, { event: 'push', payload: onePush() })), UNAUTHORIZED);
  assert.deepEqual([world.audits, world.tasks, world.facts], [[], [], []]);
});

// ─── H1 — the account's routes ───────────────────────────────────────────────

test('H1a THE ACCOUNT\'S ROUTES: no cookie → 401 before any query; an email of no user → 404 with the one user lookup alone; the secret\'s two with no hookup yet → 404 in words', async () => {
  for (const [file, method] of [[ACCOUNT_ROUTE, 'GET'], [ACCOUNT_ROUTE, 'POST'], [SECRET_ROUTE, 'POST'], [SECRET_ROUTE, 'PUT']] as const) {
    const anonymous = worldOf();
    anonymous.email = null;
    assert.deepEqual(await quiet(() => account(anonymous, file, method)), UNAUTHORIZED, `${method} ${file}`);
    assert.deepEqual(anonymous.calls, ['getVerifiedEmail']);
    const stranger = worldOf();
    stranger.email = 'nobody@made-up.example';
    assert.deepEqual(await quiet(() => account(stranger, file, method)), { status: 404, body: { error: 'User not found' } }, `${method} ${file}`);
    assert.deepEqual(stranger.calls, ['getVerifiedEmail', 'users.findFirst']);
  }
  for (const method of ['POST', 'PUT'] as const) {
    const none = worldOf([]);
    assert.deepEqual(await quiet(() => account(none, SECRET_ROUTE, method)), { status: 404, body: { error: NO_HOOKUP_WORDS } }, method);
    assert.deepEqual([none.audits, none.minted], [[], []]);
  }
});

test('H1b MADE ONCE PER ACCOUNT: the first press makes it — its key eight random bytes in hex, its secret thirty-two, kept as tokenCipher\'s cipher alone — 201 with ONE audit row; the next answers the one that stood; one made between the look and the write is the one that stood', async () => {
  const world = worldOf([]);
  world.email = CALLER.email; // LOOKUP-EXACT-01 (2026-12-24): the cookie's address is the caller's own — the user is found by equality (CALLER.email.toUpperCase() until then)
  const made = await quiet(() => account(world, ACCOUNT_ROUTE, 'POST'));
  assert.equal(world.hooks.length, 1);
  const hook = world.hooks[0];
  assert.deepEqual(made, { status: 201, body: { hook: { key: hook.hook_key, repo: null, lastDeliveryAt: null } } });
  assert.match(hook.hook_key, HOOK_KEY_SHAPE);
  assert.equal(hook.user_id, CALLER.id);
  assert.equal(world.minted.length, 1);
  const [{ plain, cipher: madeCipher }] = world.minted;
  assert.match(plain, /^[0-9a-f]{64}$/, 'thirty-two random bytes in hex');
  assert.equal(hook.secret_cipher, madeCipher);
  assert.equal(cipher.isCiphertext(hook.secret_cipher), true);
  assert.equal(cipher.decryptToken(hook.secret_cipher), plain);
  assert.deepEqual(world.calls, ['getVerifiedEmail', 'users.findFirst', 'work_log_github_hooks.findFirst', 'randomBytes(8)', 'randomBytes(32)', 'encryptToken', 'work_log_github_hooks.create', 'audit']);
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' }, // LOOKUP-EXACT-01 (2026-12-24): re-pointed with :1399 — CALLER.email.toUpperCase() until then
    action: { type: 'system_other', description: HOOKUP_MADE_WORDS },
    target: { table: 'work_log_github_hooks', id: hook.id },
    payload: { after: { key: hook.hook_key } },
  }]);
  assert.deepEqual(await quiet(() => account(world, ACCOUNT_ROUTE, 'POST')), { status: 200, body: { hook: { key: hook.hook_key, repo: null, lastDeliveryAt: null } } });
  assert.deepEqual([world.hooks.length, world.audits.length, world.minted.length], [1, 1, 1], 'made once');
  scopedTo(world, CALLER.id);
  // The house's cipher names this third secret in its header (this step's lines).
  assert.match(comments(CIPHER).replace(/\s*\n\s*\*\s*/g, ' '), /The three stored secrets are written ONLY through encryptToken\(\) and read ONLY through decryptToken\(\): the two provider secrets \(plaid_items\.accessToken and tastytrade_connections\.sessionToken\) and — WORKLOG-01c \(Alex, 2026-12-22\) — each account's GitHub webhook secret \(work_log_github_hooks\.secret_cipher;/);

  const raced = worldOf([]);
  raced.race = { call: 'work_log_github_hooks.create', run: (w) => { w.hooks.push(hookRowOf(CALLER.id, KEY_B, SECRET_B)); } };
  assert.deepEqual(await quiet(() => account(raced, ACCOUNT_ROUTE, 'POST')), { status: 200, body: { hook: { key: KEY_B, repo: null, lastDeliveryAt: null } } });
  assert.deepEqual([raced.hooks.length, raced.audits.length], [1, 0], 'the one that stood; no audit row');
});

test('H1c THE SECRET AND ITS CIPHER are in no answer of GET or POST /api/worklog/github, nor in any audit row; GET answers the repository and its last delivery once GitHub reached it', async () => {
  const world = worldOf([]);
  const answers = [await quiet(() => account(world, ACCOUNT_ROUTE, 'POST')), await quiet(() => account(world, ACCOUNT_ROUTE, 'POST')), await quiet(() => account(world, ACCOUNT_ROUTE, 'GET'))];
  const [{ plain, cipher: madeCipher }] = world.minted;
  holdsNone([answers, world.audits], [plain, madeCipher]);
  const key = world.hooks[0].hook_key;
  assert.deepEqual(await quiet(() => deliver(world, { key, secret: plain })), landed('ping', 0, 0));
  const read = await quiet(() => account(world, ACCOUNT_ROUTE, 'GET'));
  const last = world.hooks[0].last_delivery_at;
  assert.ok(last !== null);
  assert.deepEqual(read, { status: 200, body: { hook: { key, repo: REPO.name, lastDeliveryAt: last.toISOString() } } });
  holdsNone([read, world.audits], [plain, madeCipher]);
  assert.deepEqual(await quiet(() => account(worldOf([]), ACCOUNT_ROUTE, 'GET')), { status: 200, body: { hook: null } });
});

test('H1d THE REVEAL answers the secret with Cache-Control: no-store, and writes an audit row that it was shown — without it', async () => {
  const world = worldOf();
  assert.deepEqual(await quiet(() => account(world, SECRET_ROUTE, 'POST')), { status: 200, body: { secret: SECRET_A }, headers: { 'Cache-Control': 'no-store' } });
  assert.deepEqual(world.calls, ['getVerifiedEmail', 'users.findFirst', 'work_log_github_hooks.findFirst', 'decryptToken', 'audit']);
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: SECRET_SHOWN_WORDS },
    target: { table: 'work_log_github_hooks', id: world.hooks[0].id },
  }]);
  holdsNone(world.audits, [SECRET_A, world.hooks[0].secret_cipher]);
  scopedTo(world, CALLER.id);
});

test('H1e A NEW SECRET (PUT): answered { ok } and never the secret; after it the old signature fails and the new one passes', async () => {
  const world = worldOf([]);
  await quiet(() => account(world, ACCOUNT_ROUTE, 'POST'));
  const key = world.hooks[0].hook_key;
  const old = (await quiet(() => account(world, SECRET_ROUTE, 'POST'))).body.secret;
  assert.ok(typeof old === 'string');
  assert.equal((await quiet(() => deliver(world, { key, secret: old }))).status, 200, 'the old secret signs');
  const oldCipher = world.hooks[0].secret_cipher;
  assert.deepEqual(await quiet(() => account(world, SECRET_ROUTE, 'PUT')), { status: 200, body: { ok: true } });
  const newCipher = world.hooks[0].secret_cipher;
  assert.notEqual(newCipher, oldCipher);
  assert.equal(cipher.isCiphertext(newCipher), true);
  assert.deepEqual(world.audits[world.audits.length - 1], { actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' }, action: { type: 'system_other', description: SECRET_RENEWED_WORDS }, target: { table: 'work_log_github_hooks', id: world.hooks[0].id } });
  assert.deepEqual(world.wheres.filter((w) => w.call === 'work_log_github_hooks.update').map((w) => w.where), [{ id: world.hooks[0].id, user_id: CALLER.id }]);
  assert.deepEqual(await quiet(() => deliver(world, { key, secret: old })), UNAUTHORIZED, 'the old signature fails');
  const fresh = (await quiet(() => account(world, SECRET_ROUTE, 'POST'))).body.secret;
  assert.ok(typeof fresh === 'string' && fresh !== old);
  assert.equal((await quiet(() => deliver(world, { key, secret: fresh }))).status, 200, 'the new one passes');
  holdsNone(world.audits, [old, fresh, oldCipher, newCipher]);
});

test('H1f TWO ACCOUNTS, TWO HOOKUPS — each delivery lands in its own account\'s log alone; one address signed under the other\'s secret is refused; each reads its own hookup', async () => {
  const world = worldOf([hookRowOf(CALLER.id, KEY_A, SECRET_A, REPO), hookRowOf(OTHER.id, KEY_B, SECRET_B, OTHER_REPO)]);
  const otherRepository = repositoryPayload({ id: OTHER_REPO.id, full_name: OTHER_REPO.name });
  await pulled(world, prPayload());
  scopedTo(world, CALLER.id);
  world.wheres = [];
  await quiet(() => deliver(world, { key: KEY_B, secret: SECRET_B, event: 'pull_request', payload: { ...prPayload({ title: 'DOCK-01: the other account\'s made-up fix', headRepo: OTHER_REPO.id, baseRepo: OTHER_REPO.id }), repository: otherRepository } }));
  scopedTo(world, OTHER.id);
  world.wheres = [];
  await pushed(world, 'dock-01-fix', [commitPayload(1, 'DOCK-01: the caller\'s commit', T('20T09:30:00'))]);
  scopedTo(world, CALLER.id);
  assert.deepEqual(world.tasks.map((t) => [t.user_id, t.key, t.title]), [[CALLER.id, 'DOCK-01', 'DOCK-01: a made-up dock fix'], [OTHER.id, 'DOCK-01', 'DOCK-01: the other account\'s made-up fix']]);
  const own = (userId: string): string[] => world.facts.filter((f) => f.user_id === userId).map((f) => `${f.ref} → ${world.tasks.find((t) => t.id === f.task_id)?.user_id}`);
  assert.deepEqual(own(CALLER.id), [`pr:7:opened → ${CALLER.id}`, `commit:${shaOf(1)} → ${CALLER.id}`]);
  assert.deepEqual(own(OTHER.id), [`pr:7:opened → ${OTHER.id}`]);
  assert.deepEqual(await quiet(() => deliver(world, { key: KEY_A, secret: SECRET_B })), UNAUTHORIZED);
  assert.deepEqual(await quiet(() => deliver(world, { key: KEY_B, secret: SECRET_A, payload: pingPayload({ repository: otherRepository }) })), UNAUTHORIZED);
  world.email = OTHER.email;
  const read = await quiet(() => account(world, ACCOUNT_ROUTE, 'GET'));
  assert.deepEqual(read.body, { hook: { key: KEY_B, repo: OTHER_REPO.name, lastDeliveryAt: world.hooks[1].last_delivery_at?.toISOString() } });
});

// ─── M1 — the migration, by name ─────────────────────────────────────────────

test('M1 THE MIGRATION, BY NAME: one new table — its columns, its CHECKs by name with their patterns as written, its foreign key, its two unique indexes; no ALTER of an existing table, no UPDATE, DELETE, DROP or INSERT; 01a\'s and 01b\'s files unchanged', () => {
  const sql = code(MIGRATION);
  const statements = sql.split(';').map((s) => s.trim()).filter((s) => s !== '');
  assert.deepEqual(statements, [
    [
      'CREATE TABLE "work_log_github_hooks" (',
      '  "id"               UUID           NOT NULL DEFAULT gen_random_uuid(),',
      '  "user_id"          TEXT           NOT NULL,',
      '  "hook_key"         VARCHAR(16)    NOT NULL,',
      '  "secret_cipher"    TEXT           NOT NULL,',
      '  "repo_id"          BIGINT,',
      '  "repo_name"        VARCHAR(140),',
      '  "last_delivery_at" TIMESTAMPTZ(6),',
      '  "created_at"       TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,',
      '  "updated_at"       TIMESTAMPTZ(6) NOT NULL,',
      '  CONSTRAINT "work_log_github_hooks_pkey" PRIMARY KEY ("id"),',
      `  CONSTRAINT "work_log_github_hooks_key_shape" CHECK ("hook_key" ~ '${HOOK_KEY_PATTERN}'),`,
      `  CONSTRAINT "work_log_github_hooks_secret_is_cipher" CHECK ("secret_cipher" ~ '${CIPHER_PATTERN}'),`,
      '  CONSTRAINT "work_log_github_hooks_repo_both_or_neither" CHECK (("repo_id" IS NULL) = ("repo_name" IS NULL)),',
      '  CONSTRAINT "work_log_github_hooks_repo_id_positive" CHECK ("repo_id" IS NULL OR "repo_id" > 0),',
      `  CONSTRAINT "work_log_github_hooks_repo_name_shape" CHECK ("repo_name" IS NULL OR "repo_name" ~ '${REPO_NAME_PATTERN}'),`,
      '  CONSTRAINT "work_log_github_hooks_delivery_needs_repo" CHECK ("last_delivery_at" IS NULL OR "repo_id" IS NOT NULL)',
      ')',
    ].join('\n'),
    'ALTER TABLE "work_log_github_hooks"\n  ADD CONSTRAINT "work_log_github_hooks_user_id_fkey"\n  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE',
    'CREATE UNIQUE INDEX "work_log_github_hooks_user_id_key" ON "work_log_github_hooks"("user_id")',
    'CREATE UNIQUE INDEX "work_log_github_hooks_hook_key_key" ON "work_log_github_hooks"("hook_key")',
  ]);
  assert.deepEqual([...sql.matchAll(/ALTER TABLE\s+"([^"]+)"/g)].map((m) => m[1]), ['work_log_github_hooks'], 'no existing table altered');
  assert.doesNotMatch(sql.replace('ON DELETE CASCADE ON UPDATE CASCADE', ''), /\b(UPDATE|DELETE|DROP|INSERT|TRUNCATE|RENAME)\b/i);
  assert.match(comments(MIGRATION), /AUTHORED, NOT APPLIED to any database/);
  assert.ok(MIGRATION_NAME > '20261222020000_worklog_01b_hand', 'it applies after 01b');
  // 01a's and 01b's migrations, byte for byte as main holds them — this step changes neither (THE HARD GATE: nothing existing changed).
  assert.equal(sha256(whole(MIGRATION_01A)), '3ed8dcd62d2df63c3761af2e043d91c0a0a6e9996b60f9a642190430926840f5');
  assert.equal(sha256(whole(MIGRATION_01B)), '19d05bd08bff6383f36331c2cd1e99e9d1c65de0568bc70691d6dd0621c27f2c');
});

test('M1 THE SCHEMA\'S MODEL: work_log_github_hooks, its fields as the migration makes them, the schema\'s last block (REELS-01, 2026-12-22: on its own lines, :5097–:5113 — a block after it since) — no relation to users or to any other block', () => {
  const schema = code(SCHEMA);
  const model = /\nmodel work_log_github_hooks \{\n([\s\S]*?)\n\}/.exec(schema);
  assert.ok(model !== null);
  assert.deepEqual(model[1].split('\n').map((l) => l.trim()).filter((l) => l !== ''), [
    'id               String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
    'user_id          String    @unique',
    'hook_key         String    @unique @db.VarChar(16)',
    'secret_cipher    String',
    'repo_id          BigInt?',
    'repo_name        String?   @db.VarChar(140)',
    'last_delivery_at DateTime? @db.Timestamptz(6)',
    'created_at       DateTime  @default(now()) @db.Timestamptz(6)',
    'updated_at       DateTime  @updatedAt @db.Timestamptz(6)',
  ]);
  assert.doesNotMatch(model[1], /@relation|\busers\b/);
  assert.deepEqual([schema.slice(0, model.index + 1).split('\n').length, schema.slice(0, model.index + model[0].length).split('\n').length], [5097, 5113], 'its own lines, :5097–:5113, where this step wrote them'); // REELS-01 (2026-12-22): the model's own lines, by place — a block stands after it since, one this step never wrote (PINS-01); `model.index + model[0].length === schema.trimEnd().length`, 'the schema\'s last block', until then
  const users = /\nmodel users \{\n([\s\S]*?)\n\}/.exec(schema);
  assert.ok(users !== null);
  assert.doesNotMatch(users[1], /work_log_github_hooks/, 'the users block is untouched');
  assert.equal([...schema.matchAll(/work_log_github_hooks/g)].length, 1, 'no other block names it');
});

// ─── L1 — the door and the law ───────────────────────────────────────────────

/** The ownership law's two guards on GitHub's route, as the law writes them. */
const SIGNATURE_GUARD = String.raw`const body = await readBytes\(request, HOOK_BODY_MAX_BYTES, HOOK_TOO_LARGE_WORDS\);\s*if \(!body\.ok\) return refused\(body\.status, body\.words\);\s*if \(!isSignedBy\(decryptToken\(hook\.secret_cipher\), body\.bytes, signature\)\) return unauthorized\(\);[\s\S]*await prisma\.\$transaction\(`;
const LIMIT_GUARD = String.raw`!isSignedBy\([\s\S]*await rateLimit\(` + '`worklog-github:' + String.raw`\$\{hook\.hook_key\}` + '`' + String.raw`, \{ limit: 120, windowSeconds: 60 \}\)`;

test('L1 THE DOOR AND THE LAW: \'/api/webhooks/github\' is public, on LiteAPI\'s line; no account route sits under a public entry; the ownership law lists the route as a public writer with its two guards, each holding on it; the pin is 14', () => {
  const middleware = code(MIDDLEWARE);
  const list = /const PUBLIC_PATHS = \[([\s\S]*?)\n\];/.exec(middleware);
  assert.ok(list !== null);
  const paths = [...list[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.equal(paths.filter((p) => p === '/api/webhooks/github').length, 1);
  // The middleware's own list and its own rule, run as written — never retyped here.
  const rule = /function isPublic\(pathname: string\): boolean \{[\s\S]*?\n\}/.exec(middleware);
  assert.ok(rule !== null, 'the middleware\'s rule');
  const js = ts.transpileModule(`${list[0]}\n${rule[0]}\nexports.isPublic = isPublic;`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const ran: { isPublic?: (pathname: string) => boolean } = {};
  new Function('exports', js)(ran);
  const isPublic = ran.isPublic;
  assert.ok(isPublic !== undefined);
  assert.equal(isPublic(`/api/webhooks/github/${KEY_A}`), true);
  for (const own of ['/api/worklog/github', '/api/worklog/github/secret', '/api/worklog']) assert.equal(isPublic(own), false, `${own} stays behind the cookie`);
  assert.match(middleware.split('\n')[145], /^ {2}'\/api\/webhooks\/liteapi', '\/api\/webhooks\/github',\s*$/, 'on LiteAPI\'s line, :146 — no line below it moves');
  assert.match(comments(MIDDLEWARE).split('\n')[145], /WORKLOG-01c \(Alex, 2026-12-22\): GitHub's deliveries, public BY RULING/);
  // The route: POST alone. The account's routes: behind the cookie (H1a runs them).
  assert.deepEqual(Object.keys(routeOf(worldOf(), HOOK_ROUTE)), ['POST']);
  assert.deepEqual(Object.keys(routeOf(worldOf(), ACCOUNT_ROUTE)).sort(), ['GET', 'POST']);
  assert.deepEqual(Object.keys(routeOf(worldOf(), SECRET_ROUTE)).sort(), ['POST', 'PUT']);

  const law = code(LAW);
  const writers = /const PUBLIC_WRITERS: ReadonlyArray<[^\n]*= \[([\s\S]*?)\n\];/.exec(law);
  assert.ok(writers !== null);
  const files = [...writers[1].matchAll(/\{ file: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(files.filter((f) => f === HOOK_ROUTE).length, 1, 'listed once');
  assert.equal(files[files.indexOf(HOOK_ROUTE) - 1], 'src/app/api/webhooks/liteapi/route.ts', 'beside LiteAPI\'s');
  assert.ok(writers[1].includes(`{ file: '${HOOK_ROUTE}', kind: 'public', reason: 'WORKLOG-01c (Alex, 2026-12-22): public BY RULING`), 'a public writer, by ruling');
  for (const guard of [SIGNATURE_GUARD, LIMIT_GUARD]) {
    assert.ok(writers[1].includes(`re: /${guard}/ }`), `the law holds the guard ${guard.slice(0, 40)}…`);
    assert.match(code(HOOK_ROUTE), new RegExp(guard), `the guard holds on the route: ${guard.slice(0, 40)}…`);
  }
  assert.equal(files.length, 15); // SERVICE-PAY-01 (2026-12-29): re-pointed — 14 → 15, what is added to a request from the guest home page (src/app/api/proposals/add/route.ts)
  assert.match(law, /const SEC02_PINNED = \{ publicWriters: 15, /); // SERVICE-PAY-01 (2026-12-29): re-pointed — 14 → 15, the same one
  assert.match(law, /SEC02_PINNED\.publicWriters !== 15\) guestFail\(`[^`]*the census is 15: GUEST-01’s 11, the guest’s cancel, CRM-02’s form POST, WORKLOG-01c’s GitHub deliveries and SERVICE-PAY-01’s add to a request`\);/); // SERVICE-PAY-01 (2026-12-29): re-pointed — the census sentence names it too
  assert.match(comments(LAW), /WORKLOG-01c \(Alex, 2026-12-22\): publicWriters 13 → 14 — GitHub's deliveries/);
});

// ─── W1 — the words ──────────────────────────────────────────────────────────

test('W1 THE WORDS, as written — in worklogWords.ts alone', () => {
  assert.deepEqual([CONNECT_GITHUB_WORDS, CONNECT_GITHUB_TITLE], ['connect GitHub', 'Connect GitHub']);
  assert.deepEqual([GITHUB_OPEN_WORDS, PAYLOAD_URL_WORDS, CONTENT_TYPE_WORDS, JSON_TYPE_WORDS, SECRET_WORDS, WHICH_EVENTS_WORDS, PICK_EVENTS_WORDS, LEAVE_ACTIVE_WORDS], [
    'On GitHub, open your repository → Settings → Webhooks → Add webhook.',
    'Payload URL', 'Content type', 'application/json', 'Secret', 'Which events',
    'Let me select individual events → tick Pushes, Pull requests and Deployment statuses.',
    'Leave Active ticked, then Add webhook.',
  ]);
  assert.deepEqual([COPY_WORDS, COPIED_WORDS, SHOW_WORDS, HIDE_WORDS, NEW_SECRET_WORDS, SECRET_DOTS], ['copy', 'copied', 'show', 'hide', 'new secret', '••••••••••••••••••••••••••••••••']);
  assert.equal(NOTHING_RECEIVED_WORDS, 'Nothing received yet.');
  assert.equal(receivingWords(REPO.name, T('20T09:05:00.000'), 'UTC'), 'Receiving from kite-co/dock-app — last delivery 2026-12-20 09:05.');
  assert.equal(receivingWords(REPO.name, T('20T09:05:00.000'), 'Asia/Tokyo'), 'Receiving from kite-co/dock-app — last delivery 2026-12-20 18:05.', 'in the viewer\'s own zone');
  assert.deepEqual([NEW_SECRET_QUESTION_WORDS, MAKE_NEW_SECRET_WORDS, KEEP_SECRET_WORDS], ['Make a new secret? The one in GitHub stops working until you paste the new one there.', 'make a new secret', 'keep this one']);
  assert.equal(NOT_COPIED_WORDS, 'Not copied — select it and copy it by hand.');
  assert.deepEqual([HOOKUP_READING_WORDS, HOOKUP_FAILED_WORDS, SECRET_READING_WORDS, SECRET_FAILED_WORDS, NEW_SECRET_FAILED_WORDS], [
    'Reading your GitHub hookup…',
    'Your GitHub hookup could not be read — nothing is shown in its place. Press connect GitHub to close this, then again to try again.',
    'reading the secret…',
    'The secret could not be read. Try again.',
    'No new secret was made — the work log did not answer. Try again.',
  ]);
  assert.deepEqual([HOOK_TOO_LARGE_WORDS, CONTENT_TYPE_REFUSED_WORDS, NO_REPOSITORY_WORDS, OTHER_REPOSITORY_WORDS, NO_HOOKUP_WORDS], [
    'The delivery is over 4 MiB', "Set the webhook's Content type to application/json", 'Add the webhook on a repository', 'This address is connected to another repository', 'No GitHub hookup yet — press connect GitHub',
  ]);
  assert.deepEqual([deliveryFieldWords('ref'), deliveryFieldBlankWords('pull_request.title'), deliveryFieldTooLongWords('ref', 255), deliveryFieldTooLongWords('commits[0].message', 100_000)], [
    "The delivery's ref is not what GitHub sends", "The delivery's pull_request.title is blank", "The delivery's ref is over 255 characters", "The delivery's commits[0].message is over 100,000 characters",
  ]);
  assert.deepEqual([HOOKUP_MADE_WORDS, SECRET_SHOWN_WORDS, SECRET_RENEWED_WORDS, repositoryBoundWords(REPO.name)], [
    'Made a GitHub hookup: its address and its secret', "Showed the GitHub hookup's secret", 'Made a new secret for the GitHub hookup', "GitHub bound the hookup's address to kite-co/dock-app",
  ]);
  // Declared in the words file, under its dated note — and none of this step's other files types one.
  assert.match(comments(WORDS), /WORKLOG-01c \(Alex, 2026-12-22\): and every word of connect GitHub/);
  for (const name of ['CONNECT_GITHUB_WORDS', 'GITHUB_OPEN_WORDS', 'NOTHING_RECEIVED_WORDS', 'receivingWords', 'NEW_SECRET_QUESTION_WORDS', 'NOT_COPIED_WORDS', 'OTHER_REPOSITORY_WORDS', 'repositoryBoundWords']) {
    assert.match(code(WORDS), new RegExp(`^export const ${name} = `, 'm'), name);
  }
  for (const file of [GITHUB, ADDRESS, RULES, HOOK_ROUTE, ACCOUNT_ROUTE, SECRET_ROUTE, TABLE]) {
    for (const w of [GITHUB_OPEN_WORDS, PICK_EVENTS_WORDS, NOTHING_RECEIVED_WORDS, NEW_SECRET_QUESTION_WORDS, NOT_COPIED_WORDS, HOOKUP_FAILED_WORDS, NO_REPOSITORY_WORDS, OTHER_REPOSITORY_WORDS, HOOK_TOO_LARGE_WORDS, 'Receiving from']) {
      assert.ok(!code(file).includes(w), `${file} types none of the words: ${w}`);
    }
  }
});

// ─── P1 — the panel, rendered ────────────────────────────────────────────────

const NOOP = (): void => undefined;
const PANEL: GitHubPanelProps = {
  hookup: { kind: 'read', hookup: { key: KEY_A, repo: null, lastDeliveryAt: null } }, origin: 'https://made-up.example', secret: { kind: 'dots' }, onShow: NOOP, onHide: NOOP,
  copy: null, onCopyAddress: NOOP, onCopySecret: NOOP, asking: false, onAsk: NOOP, onKeep: NOOP, onRenew: NOOP, renewing: false, renewRefused: null,
};
const panel = (over: Partial<GitHubPanelProps> = {}, zone: string | null = 'UTC'): string => renderToStaticMarkup(React.createElement(GitHubPanel, { ...PANEL, ...over, zone }));
const VIEW: WorkLogViewProps = {
  read: { kind: 'read', rows: [] }, zone: 'UTC', filters: NO_WORKLOG_FILTERS, onFilters: NOOP, sort: null, onSort: NOOP, openFilter: null, onOpenFilter: NOOP,
  adding: false, onToggleAdding: NOOP, blank: EMPTY_BLANK, onBlank: NOOP, blankRefused: null, blankSaving: false, onSaveBlank: NOOP, onCancelBlank: NOOP,
  opened: null, onOpenCell: NOOP, texts: null, draft: '', onDraft: NOOP, draftRefused: null, draftSaving: false, onSaveDraft: NOOP, onCloseCell: NOOP,
  picks: new Map(), rowRefused: new Map(), onPickStatus: NOOP, connecting: false, onToggleConnecting: NOOP, github: PANEL,
  loadingPast: false, onToggleLoadingPast: NOOP, past: { said: { kind: 'none' }, onChoose: NOOP, onLoad: NOOP, copied: null, onCopy: NOOP }, // WORKLOG-01e (2026-12-24): re-pointed — the view gained three props, "load the past": whether its panel is open, its toggle and the panel's own; closed here.
};
const view = (over: Partial<WorkLogViewProps>): string => renderToStaticMarkup(React.createElement(WorkLogView, { ...VIEW, ...over }));
const escaped = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** The opening tag that holds a marker. */
function tagOf(html: string, marker: string): string {
  const at = html.indexOf(marker);
  assert.ok(at >= 0, `${marker} is drawn`);
  return html.slice(html.lastIndexOf('<', at), html.indexOf('>', at) + 1);
}
/** The text inside the first element that holds a marker. */
function textOf(html: string, marker: string): string {
  const tag = tagOf(html, marker);
  const start = html.indexOf(tag) + tag.length;
  return html.slice(start, html.indexOf('</', start));
}

test('P1a THE CHIP: "connect GitHub" beside "+ task", pressed or not — the panel drawn above the table only while it is pressed', () => {
  const closed = view({});
  const chip = tagOf(closed, 'data-worklog-connect');
  assert.match(chip, /aria-pressed="false"/);
  assert.equal(textOf(closed, 'data-worklog-connect'), escaped(CONNECT_GITHUB_WORDS));
  assert.ok(closed.indexOf('data-worklog-add') < closed.indexOf('data-worklog-connect'), 'after "+ task"');
  assert.ok(!closed.includes('data-worklog-github'), 'no panel');
  const open = view({ connecting: true });
  assert.match(tagOf(open, 'data-worklog-connect'), /aria-pressed="true"/);
  assert.match(tagOf(open, 'data-worklog-connect'), /border-brand-purple/, 'drawn pressed');
  assert.ok(open.includes('data-worklog-github="true"'));
  assert.ok(open.indexOf('data-worklog-controls') < open.indexOf('data-worklog-github="true"') && open.indexOf('data-worklog-github="true"') < open.indexOf('data-worklog-empty'), 'under the controls, above the log');
  const row = logRowOf({ key: 'DOCK-01', title: 'DOCK-01: a made-up dock fix', status: 'pr_open', first_at: D('20T09:00:00'), last_at: D('20T09:00:00'), events: [{ kind: 'pr_opened', source: 'github', at: D('20T09:00:00'), text: 'DOCK-01: a made-up dock fix', pr_number: 7 }] });
  const withRow = view({ connecting: true, read: { kind: 'read', rows: [row] } });
  assert.ok(withRow.indexOf('data-worklog-github="true"') < withRow.indexOf('<table'), 'above the table');
  assert.equal(textOf(open, 'data-worklog-github-title'), escaped(CONNECT_GITHUB_TITLE));
});

test('P1b THE SIX LINES, in order, each in its words', () => {
  const html = panel();
  assert.deepEqual([...html.matchAll(/data-worklog-github-line="([a-z]+)"/g)].map((m) => m[1]), ['open', 'address', 'type', 'secret', 'events', 'active']);
  let at = -1;
  for (const w of [GITHUB_OPEN_WORDS, PAYLOAD_URL_WORDS, CONTENT_TYPE_WORDS, JSON_TYPE_WORDS, SECRET_WORDS, WHICH_EVENTS_WORDS, PICK_EVENTS_WORDS, LEAVE_ACTIVE_WORDS]) {
    const next = html.indexOf(escaped(w), at + 1);
    assert.ok(next > at, `"${w}" in order`);
    at = next;
  }
  assert.equal(textOf(html, 'data-worklog-github-type'), JSON_TYPE_WORDS);
});

test('P1c THE ADDRESS: drawn from the origin handed in — the origin, /api/webhooks/github/ and the key — and none before the origin is read, its copy off till then', () => {
  const html = panel();
  assert.equal(textOf(html, 'data-worklog-github-address'), `https://made-up.example/api/webhooks/github/${KEY_A}`);
  assert.doesNotMatch(tagOf(html, 'data-worklog-github-copy="address"'), /disabled=""/);
  const before = panel({ origin: null });
  assert.ok(!before.includes('data-worklog-github-address'), 'no address');
  assert.ok(!before.includes(GITHUB_HOOK_PATH), 'no half of one');
  assert.match(tagOf(before, 'data-worklog-github-copy="address"'), /disabled=""/);
});

test('P1d THE SECRET: the dots and "show"; shown and "hide"; reading — the dots kept, its buttons off; not readable — said in red', () => {
  const dots = panel();
  assert.equal(textOf(dots, 'data-worklog-github-secret='), SECRET_DOTS);
  assert.match(tagOf(dots, 'data-worklog-github-secret='), /data-worklog-github-secret="dots"/);
  assert.equal(textOf(dots, 'data-worklog-github-show'), SHOW_WORDS);
  assert.ok(!dots.includes(SECRET_A));
  const shown = panel({ secret: { kind: 'shown', secret: SECRET_A } });
  assert.equal(textOf(shown, 'data-worklog-github-secret='), SECRET_A);
  assert.equal(textOf(shown, 'data-worklog-github-show'), HIDE_WORDS);
  const reading = panel({ secret: { kind: 'reading' } });
  assert.equal(textOf(reading, 'data-worklog-github-secret='), SECRET_DOTS);
  assert.equal(textOf(reading, 'data-worklog-github-secret-reading'), SECRET_READING_WORDS);
  for (const marker of ['data-worklog-github-show', 'data-worklog-github-copy="secret"']) assert.match(tagOf(reading, marker), /disabled=""/, marker);
  const failed = panel({ secret: { kind: 'failed', words: null } });
  assert.equal(textOf(failed, 'data-worklog-github-secret='), SECRET_DOTS);
  assert.equal(textOf(failed, 'data-worklog-github-secret-failed'), escaped(SECRET_FAILED_WORDS));
  assert.match(tagOf(failed, 'data-worklog-github-secret-failed'), /text-brand-red/);
});

test('P1e "COPY" and its refusal: copied says so; a copy the browser refused is said in red — the secret copied unseen, its dots kept', () => {
  const copied = panel({ copy: { what: 'address', copied: true } });
  assert.deepEqual([textOf(copied, 'data-worklog-github-copy="address"'), textOf(copied, 'data-worklog-github-copy="secret"')], [COPIED_WORDS, COPY_WORDS]);
  assert.ok(!copied.includes('data-worklog-github-not-copied'));
  const refused = panel({ copy: { what: 'address', copied: false } });
  assert.equal(textOf(refused, 'data-worklog-github-not-copied="address"'), escaped(NOT_COPIED_WORDS));
  assert.match(tagOf(refused, 'data-worklog-github-not-copied="address"'), /text-brand-red/);
  assert.equal(textOf(refused, 'data-worklog-github-copy="address"'), COPY_WORDS);
  const secret = panel({ copy: { what: 'secret', copied: true } });
  assert.deepEqual([textOf(secret, 'data-worklog-github-copy="secret"'), textOf(secret, 'data-worklog-github-secret=')], [COPIED_WORDS, SECRET_DOTS]);
  assert.equal(textOf(panel({ copy: { what: 'secret', copied: false } }), 'data-worklog-github-not-copied="secret"'), escaped(NOT_COPIED_WORDS));
});

test('P1f WHETHER GITHUB HAS REACHED IT: "Nothing received yet." — or the repository and its last delivery, in the viewer\'s own zone', () => {
  assert.equal(textOf(panel(), 'data-worklog-github-received="none"'), NOTHING_RECEIVED_WORDS);
  const receiving = (zone: string): string => panel({ hookup: { kind: 'read', hookup: { key: KEY_A, repo: REPO.name, lastDeliveryAt: T('20T09:05:00.000') } } }, zone);
  assert.equal(textOf(receiving('UTC'), 'data-worklog-github-received="receiving"'), 'Receiving from kite-co/dock-app — last delivery 2026-12-20 09:05.');
  assert.equal(textOf(receiving('Asia/Tokyo'), 'data-worklog-github-received="receiving"'), 'Receiving from kite-co/dock-app — last delivery 2026-12-20 18:05.');
});

test('P1g THE NEW-SECRET QUESTION: asked first — "make a new secret" or "keep this one"; while it is written, saving and both off; a refusal in its words', () => {
  const quietPanel = panel();
  assert.match(tagOf(quietPanel, 'data-worklog-github-new-secret'), /aria-pressed="false"/);
  assert.equal(textOf(quietPanel, 'data-worklog-github-new-secret'), NEW_SECRET_WORDS);
  assert.ok(!quietPanel.includes('data-worklog-github-question'));
  const asking = panel({ asking: true });
  assert.match(tagOf(asking, 'data-worklog-github-new-secret'), /aria-pressed="true"/);
  assert.ok(asking.includes(escaped(NEW_SECRET_QUESTION_WORDS)));
  assert.deepEqual([textOf(asking, 'data-worklog-github-renew'), textOf(asking, 'data-worklog-github-keep')], [MAKE_NEW_SECRET_WORDS, KEEP_SECRET_WORDS]);
  const renewing = panel({ asking: true, renewing: true });
  assert.equal(textOf(renewing, 'data-worklog-github-renewing'), SAVING_WORDS);
  assert.match(tagOf(renewing, 'data-worklog-github-renew'), /disabled=""[^>]*aria-busy="true"/);
  assert.match(tagOf(renewing, 'data-worklog-github-keep'), /disabled=""/);
  const refused = panel({ asking: true, renewRefused: { field: undefined, words: NEW_SECRET_FAILED_WORDS } });
  assert.equal(textOf(refused, 'data-worklog-github-renew-refused'), escaped(NEW_SECRET_FAILED_WORDS));
});

test('P1h THE HOOKUP AS READ: reading — or the zone not yet read — says so and draws no line; not readable is said in red, nothing in its place', () => {
  for (const html of [panel({ hookup: { kind: 'reading' } }), panel({}, null)]) {
    assert.equal(textOf(html, 'data-worklog-github-reading'), HOOKUP_READING_WORDS);
    assert.ok(!html.includes('data-worklog-github-lines'));
  }
  const failed = panel({ hookup: { kind: 'failed', words: null } });
  assert.equal(textOf(failed, 'data-worklog-github-unreadable'), escaped(HOOKUP_FAILED_WORDS));
  assert.match(tagOf(failed, 'data-worklog-github-unreadable'), /text-brand-red/);
  assert.ok(!failed.includes('data-worklog-github-lines') && !failed.includes(GITHUB_HOOK_PATH));
  assert.equal(textOf(panel({ hookup: { kind: 'failed', words: 'User not found' } }), 'data-worklog-github-unreadable'), escaped(`${HOOKUP_FAILED_WORDS} User not found`));
  // The answer read: both, or neither — any other shape is not readable, never guessed at.
  assert.deepEqual(hookupOf({ hook: { key: KEY_A, repo: null, lastDeliveryAt: null } }), { key: KEY_A, repo: null, lastDeliveryAt: null });
  assert.deepEqual(hookupOf({ hook: { key: KEY_A, repo: REPO.name, lastDeliveryAt: T('20T09:05:00.000') } }), { key: KEY_A, repo: REPO.name, lastDeliveryAt: T('20T09:05:00.000') });
  for (const other of [null, {}, { hook: null }, { hook: { key: '', repo: null, lastDeliveryAt: null } }, { hook: { key: KEY_A, repo: REPO.name, lastDeliveryAt: null } }, { hook: { key: KEY_A, repo: null, lastDeliveryAt: T('20T09:05:00.000') } }, { hook: { key: 7, repo: null, lastDeliveryAt: null } }]) {
    assert.equal(hookupOf(other), null, said(other));
  }
});

test('P1i THE PANEL\'S WIRING: it imports the address\'s leaf alone, never github.ts; it asks its own two routes; it reads the origin in the browser; a refused copy is said, never swallowed', () => {
  const table = code(TABLE);
  assert.match(table, /^import \{ githubAddressOf \} from '@\/lib\/worklog\/githubAddress';$/m);
  assert.doesNotMatch(table, /from '@\/lib\/worklog\/github'/);
  assert.match(table, /^const GITHUB_URL = '\/api\/worklog\/github';\nconst GITHUB_SECRET_URL = '\/api\/worklog\/github\/secret';$/m);
  assert.match(table, /useEffect\(\(\) => setOrigin\(window\.location\.origin\), \[\]\);/);
  assert.match(table, /try \{\n\s+await navigator\.clipboard\.writeText\(text\);\n\s+setCopy\(\{ what, copied: true \}\);\n\s+\} catch \{\n\s+setCopy\(\{ what, copied: false \}\);\n\s+\}/);
  assert.equal(typeof WorkLogTable, 'function');
});

// ─── G2 — the registry ───────────────────────────────────────────────────────

test('G2 THE REGISTRY: Tasks stays LIVE — its customer line verbatim, connect GitHub\'s sentence in it; this step\'s citations, each cited line holding what it claims', () => {
  const row = TOOL_REGISTRY.find((t) => t.slug === 'tasks');
  assert.ok(row !== undefined);
  assert.equal(row.status, 'LIVE');
  assert.equal(row.customer, 'You can log each task as a row — its name, the idea you gave Claude, the prompt it wrote, what Claude Code sent back, and where it stands — typed or pasted in by hand. Connect a GitHub repository and its pull requests, commits and deploys fill in by themselves.');
  const citation = row.citation ?? '';
  assert.ok(citation.includes(`${ACCOUNT_ROUTE}:60 (POST: the account\'s own address and secret, the secret kept through tokenCipher alone) and ${SECRET_ROUTE}:41 (POST: the secret shown to its own account alone)`));
  assert.ok(citation.includes(`${HOOK_ROUTE}:220 (the first binds its repository), :110 (a push\'s commits), :129 (a pull request\'s facts on its task) and :157 (a production deploy puts merged pull requests live)`));
  const lineOf = (file: string, n: number): string => code(file).split('\n')[n - 1];
  for (const [file, n, claim] of [
    [ACCOUNT_ROUTE, 60, /^ {6}made = await prisma\.work_log_github_hooks\.create\(\{ data: \{ user_id: user\.id, hook_key: key, secret_cipher: secretCipher \}/],
    [SECRET_ROUTE, 41, /^ {4}return NextResponse\.json\(\{ secret \}, \{ status: 200, headers: \{ 'Cache-Control': 'no-store' \} \}\);$/],
    [HOOK_ROUTE, 220, /^ {6}const bind = await tx\.work_log_github_hooks\.updateMany\(\{$/],
    [HOOK_ROUTE, 110, /^ {2}const \{ count \} = await tx\.work_log_events\.createMany\(\{ data: rowsOf\(userId, taskId, facts\), skipDuplicates: true \}\);$/],
    [HOOK_ROUTE, 129, /^ {2}const \{ count \} = await tx\.work_log_events\.createMany\(\{ data: rowsOf\(userId, taskId, facts\), skipDuplicates: true \}\);$/],
    [HOOK_ROUTE, 157, /^ {2}const \{ count \} = await tx\.work_log_events\.createMany\(\{ data: rows, skipDuplicates: true \}\);$/],
  ] as const) assert.match(lineOf(file, n), claim, `${file}:${n}`);
  // Each of the route's three in the function its citation names.
  const route = code(HOOK_ROUTE).split('\n');
  const startOf = (name: string): number => route.findIndex((l) => l.startsWith(`async function ${name}(`)) + 1;
  assert.ok(startOf('logPush') < 110 && 110 < startOf('logPullRequest') && 129 < startOf('logDeploy') && startOf('logPullRequest') < 129 && startOf('logDeploy') < 157 && 157 < startOf('logWork'));
  assert.match(comments(REGISTRY), /WORKLOG-01c \(Alex, 2026-12-22\): CONNECT GITHUB — LIVE stands, so the census stays 5 · 9 · 11/);
  assert.deepEqual(registryLaw(), [], 'the registry\'s law holds');
  assert.deepEqual(statusCounts(TOOL_REGISTRY), EXPECTED_STATUS_COUNTS, 'the census unmoved');
});
