/**
 * WORKLOG-01b (Alex, 2026-12-22): TASKS BECOMES THE WORK LOG, FILLED BY HAND — one table in the Time tab's style; "+ task"
 * opens a blank row; a saved row's text cell takes a paste. Tasks is one table, "Work log": Start Date · End Date · Task Name ·
 * Claude Idea Input · Claude Idea Output Prompt · CC Output · GitHub Commits · Status, newest work first. Three routes write
 * it, each behind the cookie and scoped to the caller; one migration widens the source CHECK with 'hand'.
 *   K1 THE KEY · X1 THE TEXTS AND THEIR REFS · H1 TYPED OR HOOKED UP, AND THE ROWS · R1 THE ROUTES · M1 THE MIGRATION
 *   W1 THE WORDS · T1 THE TABLE · P1 THE PAGE AND THE PUBLIC PAGE · G1 THE REGISTRY
 * The three routes RUN on a stand-in prisma (stopPage01.test.ts's way: each route's code transpiled, every import handed in)
 * that honours the where, the order and the select it is asked, the two unique keys and the CHECKs it is given, and a
 * transaction that rolls back. The table is RENDERED (renderToStaticMarkup). Every file is read through the one reader
 * (src/lib/sourceText.ts). It pins this step's own files and lines alone (PINS-01) — and 01a's migration's bytes and CHECKs,
 * which the step rules unchanged and holds its own rules to.
 * No database, no browser, no network, no clock. Every key, name, text, account, id, day and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import * as rules from '../worklog/worklog';
import {
  ANY_KEY_SHAPE, BODY_MAX_BYTES, FACT_KINDS, FIRST_LINE_MAX, HAND_SOURCE, HOOKUP_SOURCES, KEY_MAX, SOURCES, TASK_KEY_SHAPE, TEXT_KINDS, TEXT_KIND_OF, TEXT_MAX, TITLE_MAX,
  columnOf, columnOfKind, faultOf, firstLineOf, isHookedUp, kindOfColumn, logRowOf, logTextsOf, statusOf, statusPickOf, storedStatusOf, taskNameOf, textOf, textRefOf,
  type FactRead, type TaskRead, type WorkLogRow,
} from '../worklog/worklog';
import * as words from '../worklog/worklogWords';
import {
  ADD_TASK_WORDS, BODY_TOO_LARGE_WORDS, CANCEL_WORDS, COLUMN_UNKNOWN_WORDS, EMPTY_LOG_WORDS, FIRST_STATUS, HOOKED_UP_STATUS_WORDS, KEY_TOO_LONG_WORDS, NAME_KEY_WORDS,
  NAME_TOO_LONG_WORDS, NO_TEXT_WORDS, READING_WORDS, SAVE_TASK_WORDS, SAVE_WORDS, SAVING_WORDS, STATUS_UNKNOWN_WORDS, TASK_NOT_FOUND_WORDS, TEXTS_READING_WORDS,
  TEXTS_UNREADABLE_WORDS, TEXT_COLUMNS, TEXT_KEPT_WORDS, UNREADABLE_WORDS, WORKLOG_COLUMNS, WORKLOG_TITLE, WORK_STATUSES, WORK_STATUS_WORDS, WRITE_FAILED_WORDS,
  columnWords, commitsCellWords, dayWords, instantWords, isTextColumn, isWorkStatus, keyTakenWords, lengthWords, loggedWords, pastedWords, statusSetWords, statusWords,
  textBlankWords, textNotWordsWords, textTooLongWords, unknownFieldWords,
} from '../worklog/worklogWords';
import { BODY_NOT_JSON_WORDS } from '../operations/stopRecord';
import { summarizeError } from '../http/failClosed';
import { BLANK } from '../table/words';
import { tableCsv } from '../table/csv';
import { PILLARS } from '../modulePillars';
import { EXPECTED_STATUS_COUNTS, TOOL_REGISTRY, ownTableLaw, registryLaw, statusCounts } from '../toolRegistry';
import { budgetCellResponse, parseCellQuery, type BudgetChartRow, type EntityRow, type RoutineRow, type TaskRow } from '../budget/reportInputs';
import WorkLogTable, {
  EMPTY_BLANK, NO_WORKLOG_FILTERS, ROW_TINT, WORKLOG_TABLE_CLASS, WORKLOG_TABLE_COLUMNS, WorkLogView, linesOf, textCellWords, type WorkLogViewProps,
} from '@/components/worklog/WorkLogTable';

Object.assign(globalThis, { React });

const RULES = 'src/lib/worklog/worklog.ts';
const WORDS = 'src/lib/worklog/worklogWords.ts';
const TABLE = 'src/components/worklog/WorkLogTable.tsx';
const ROUTE = 'src/app/api/worklog/route.ts';
const TASK_ROUTE = 'src/app/api/worklog/[key]/route.ts';
const TEXTS_ROUTE = 'src/app/api/worklog/[key]/texts/route.ts';
const PAGE = 'src/app/tasks/page.tsx';
const MIGRATION_NAME = '20261222020000_worklog_01b_hand';
const MIGRATION_DIR = `prisma/migrations/${MIGRATION_NAME}`;
const MIGRATION = `${MIGRATION_DIR}/migration.sql`;
const MIGRATION_01A_NAME = '20261221130000_worklog_01a_work_log';
const MIGRATION_01A = `prisma/migrations/${MIGRATION_01A_NAME}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const LAW = 'scripts/assert-tool-registry.ts';
const REGISTRY = 'src/lib/toolRegistry.ts';
const PILLARS_FILE = 'src/lib/modulePillars.ts';
const MODULE_CLIENT = 'src/app/modules/[pillar]/ModulePageClient.tsx';
const DECK = 'src/components/home/ProjectsShowcaseSections.tsx';
const BUDGET_REPORT = 'src/components/budget/BudgetReport.tsx';
const REPORT_INPUTS = 'src/lib/budget/reportInputs.ts';

const at = (file: string): string => resolve(process.cwd(), file);
const sha256 = (bytes: Buffer | string): string => createHash('sha256').update(bytes).digest('hex');
const lineOf = (file: string, n: number): string => code(file).split('\n')[n - 1];

// Made-up texts: a paste keeps its line breaks and its spaces.
const IDEA = 'MADEUP idea: a made-up thing to build\nwith a second made-up line';
const PROMPT = '  a made-up prompt, kept exactly as given  \n';
const REPORT = 'a made-up report from a made-up build';

// ─── K1 THE KEY ─────────────────────────────────────────────────────────────

test('K1 THE KEY: a typed name starts with its key — the first word up to a colon or a space, in the task-key shape (never #N or day-…), at most 48 characters; the title is the whole name, trimmed, at most 500 characters; every refusal names the field "name" in its words; the shapes are 01a\'s CHECK', () => {
  const kept = (name: unknown, key: string, title: string): void => assert.deepEqual(taskNameOf(name), { ok: true, key, title }, JSON.stringify(name));
  kept('MADEUP-01: a made-up task', 'MADEUP-01', 'MADEUP-01: a made-up task');
  kept('MADEUP-01:a made-up task', 'MADEUP-01', 'MADEUP-01:a made-up task');
  kept('  MADEUP-01 a made-up task \n', 'MADEUP-01', 'MADEUP-01 a made-up task');
  kept('MADEUP-01\ta made-up task', 'MADEUP-01', 'MADEUP-01\ta made-up task');
  kept('MADEUP-01', 'MADEUP-01', 'MADEUP-01');
  kept('Kx-Dock-3b: a made-up task', 'Kx-Dock-3b', 'Kx-Dock-3b: a made-up task');
  kept('M-1-2-3: a made-up task', 'M-1-2-3', 'M-1-2-3: a made-up task');
  const refused = (name: unknown, wordsOf: string): void => assert.deepEqual(taskNameOf(name), { ok: false, field: 'name', words: wordsOf }, JSON.stringify(name));
  for (const name of [
    '', '   ', '\n', 'madeup-01: a lowercase key', 'mADEUP-01: a lowercase first letter', 'MADEUP: no dash part', 'MADEUP-: an empty part', 'MADEUP-01-: a trailing dash',
    '-MADEUP-01: a leading dash', '1MADEUP-01: a leading digit', 'MADEUP_01: an underscore', 'MADEUP.01: a dot', '#42', '#42: a PR', 'day-2026-12-21', 'day-2026-12-21: a day',
    ': MADEUP-01', 'a made-up task, MADEUP-01', 'ÄDEUP-01: not ASCII',
    null, undefined, 42, true, ['MADEUP-01'], { name: 'MADEUP-01' },
  ]) refused(name, NAME_KEY_WORDS);
  // The key: 48 characters kept, 49 refused — the shape is read first, then the key's length, then the title's.
  const key48 = `M-${'A'.repeat(46)}`;
  assert.equal(key48.length, KEY_MAX);
  kept(`${key48}: a made-up task`, key48, `${key48}: a made-up task`);
  refused(`${key48}A: a made-up task`, KEY_TOO_LONG_WORDS);
  refused(`madeup-01: ${'x'.repeat(600)}`, NAME_KEY_WORDS);
  refused(`${key48}A: ${'x'.repeat(600)}`, KEY_TOO_LONG_WORDS);
  // The title: 500 characters, counted as characters (code points), not UTF-16 units.
  const head = 'MADEUP-01: ';
  const title500 = `${head}${'😀'.repeat(TITLE_MAX - head.length)}`;
  assert.equal(Array.from(title500).length, 500);
  assert.ok(title500.length > 500, 'more UTF-16 units than characters');
  kept(title500, 'MADEUP-01', title500);
  refused(`${title500}x`, NAME_TOO_LONG_WORDS);
  kept(`  ${title500}  `, 'MADEUP-01', title500);
  // The shapes are 01a's CHECK (work_log_tasks_key_shape): the whole of it, and its first alternative for a typed key.
  const check = /CONSTRAINT "work_log_tasks_key_shape" CHECK \("key" ~ '([^']+)'\)/.exec(code(MIGRATION_01A));
  assert.ok(check !== null, '01a holds the key shape');
  assert.equal(ANY_KEY_SHAPE.source, check[1]);
  assert.equal(TASK_KEY_SHAPE.source, '^[A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+$');
  assert.ok(check[1].startsWith(`^(${TASK_KEY_SHAPE.source.slice(1, -1)}|`), 'a typed key is the CHECK\'s first alternative');
  for (const key of ['MADEUP-01', '#4242', '#1', '#9999999', 'day-2026-12-21']) assert.ok(ANY_KEY_SHAPE.test(key), key);
  for (const key of ['#0', '#10000000', '#01', 'day-2026-1-2', 'madeup-01', 'MADEUP', '']) assert.ok(!ANY_KEY_SHAPE.test(key), key);
});

// ─── X1 THE TEXTS AND THEIR REFS ────────────────────────────────────────────

test('X1 THE TEXTS AND THEIR REFS: Claude Idea Input keeps asks, Claude Idea Output Prompt prompts, CC Output reports; a text is kept exactly as given — never blank, at most 100,000 characters, refused by its column; its ref is \'text:\' and the sha256 of its key, its kind and the text, in 01a\'s ref shape', () => {
  assert.deepEqual(TEXT_KIND_OF, { input: 'ask', prompt: 'prompt', output: 'report' });
  assert.deepEqual(TEXT_KINDS, ['ask', 'prompt', 'report']);
  assert.deepEqual(TEXT_COLUMNS.map(kindOfColumn), ['ask', 'prompt', 'report']);
  for (const bad of ['name', 'status', 'Input', '']) assert.throws(() => kindOfColumn(bad), new RegExp(`^Error: worklog: no text column ${JSON.stringify(bad)}$`));
  assert.deepEqual(FACT_KINDS.map(columnOfKind), ['input', 'prompt', 'output', null, null, null, null, null, null], 'stop, commit and the PR facts keep no text column');
  assert.throws(() => columnOfKind('made-up'), /^Error: worklog: no kind "made-up"$/);
  assert.deepEqual(TEXT_COLUMNS.map(columnOf), TEXT_COLUMNS.map((column) => ({ ok: true, column })));
  for (const bad of ['name', 'status', 'commits', 'Input', '', null, undefined, 1, ['input'], { column: 'input' }]) assert.deepEqual(columnOf(bad), { ok: false, field: 'column', words: COLUMN_UNKNOWN_WORDS }, JSON.stringify(bad));
  for (const column of TEXT_COLUMNS) {
    for (const given of [IDEA, PROMPT, REPORT, 'x', 'x\ty 😀']) assert.deepEqual(textOf(column, given), { ok: true, text: given }, 'kept exactly as given — no trim');
    for (const blank of ['', ' ', '\n\t \r\n', '\u00a0']) assert.deepEqual(textOf(column, blank), { ok: false, field: column, words: textBlankWords(column) }, JSON.stringify(blank));
    for (const notWords of [null, undefined, 42, true, ['x'], { text: 'x' }]) assert.deepEqual(textOf(column, notWords), { ok: false, field: column, words: textNotWordsWords(column) }, JSON.stringify(notWords));
  }
  assert.equal(TEXT_MAX, 100_000);
  assert.deepEqual(textOf('output', 'a'.repeat(TEXT_MAX)), { ok: true, text: 'a'.repeat(TEXT_MAX) });
  assert.deepEqual(textOf('output', 'a'.repeat(TEXT_MAX + 1)), { ok: false, field: 'output', words: textTooLongWords('output') });
  const astral = '😀'.repeat(TEXT_MAX);
  assert.equal(textOf('input', astral).ok, true, '100,000 characters of 200,000 UTF-16 units are kept');
  assert.deepEqual(textOf('input', `${astral}a`), { ok: false, field: 'input', words: textTooLongWords('input') });
  // THE REF — computed here on its own, from the bytes.
  const independent = (key: string, kind: string, text: string): string => `text:${createHash('sha256').update(Buffer.from(`${key}\n${kind}\n${text}`, 'utf8')).digest('hex')}`;
  for (const [key, kind, text] of [['MADEUP-01', 'ask', IDEA], ['MADEUP-01', 'prompt', PROMPT], ['#4242', 'report', REPORT], ['day-2026-12-21', 'ask', '😀']] as const) {
    assert.equal(textRefOf(key, kind, text), independent(key, kind, text));
  }
  const refShape = /CONSTRAINT "work_log_events_ref_shape" CHECK \("ref" ~ '([^']+)'\)/.exec(code(MIGRATION_01A));
  assert.ok(refShape !== null, '01a holds the ref shape');
  const ref = textRefOf('MADEUP-01', 'prompt', PROMPT);
  assert.match(ref, new RegExp(refShape[1]));
  assert.match(ref, /^text:[0-9a-f]{64}$/);
  assert.ok(ref.length <= 90, 'work_log_events.ref is VARCHAR(90)');
  assert.notEqual(textRefOf('MADEUP-01', 'prompt', PROMPT), textRefOf('MADEUP-01', 'prompt', PROMPT.trim()), 'the text as given — no trim');
  assert.notEqual(textRefOf('MADEUP-01', 'ask', REPORT), textRefOf('MADEUP-01', 'report', REPORT), 'its kind is in it');
  assert.notEqual(textRefOf('MADEUP-01', 'ask', REPORT), textRefOf('MADEUP-02', 'ask', REPORT), 'its key is in it');
  assert.throws(() => textRefOf('MADEUP-01', 'made-up', 'x'), /^Error: worklog: no kind "made-up"$/);
});

// ─── H1 TYPED OR HOOKED UP, AND THE ROWS ────────────────────────────────────

const fact = (kind: string, source: string, atIso: string, text: string | null, pr_number: number | null = null): FactRead => ({ kind, source, at: new Date(atIso), text, pr_number });

test('H1 TYPED OR HOOKED UP, AND THE ROWS: a task holding a GitHub, Claude Code or import fact is hooked up — its status refused by hand; one of hand facts alone is typed; a status is one of the nine by its own name; a row is first lines cut at 200 with the flag, its PRs once each ascending and its commits counted; a task\'s texts whole by column, in order; each unknown thrown by name', () => {
  assert.deepEqual(SOURCES, ['github', 'claude', 'import', 'hand']);
  assert.deepEqual(HOOKUP_SOURCES, ['github', 'claude', 'import']);
  assert.equal(HAND_SOURCE, 'hand');
  assert.equal(isHookedUp([]), false);
  assert.equal(isHookedUp([{ source: 'hand' }, { source: 'hand' }]), false);
  for (const s of HOOKUP_SOURCES) assert.equal(isHookedUp([{ source: 'hand' }, { source: s }]), true, s);
  assert.throws(() => isHookedUp([{ source: 'hand' }, { source: 'made-up' }]), /^Error: worklog: no source "made-up"$/);
  for (const s of WORK_STATUSES) assert.deepEqual(statusOf(s), { ok: true, status: s });
  for (const bad of ['Asked', 'done', '', 'constructor', '__proto__', 'toString', 'hasOwnProperty', null, undefined, 1, ['asked'], { status: 'asked' }]) {
    assert.deepEqual(statusOf(bad), { ok: false, field: 'status', words: STATUS_UNKNOWN_WORDS }, JSON.stringify(bad));
  }
  assert.deepEqual(statusPickOf([], 'live'), { ok: true, status: 'live' });
  assert.deepEqual(statusPickOf([{ source: 'hand' }], 'merged'), { ok: true, status: 'merged' });
  for (const s of HOOKUP_SOURCES) assert.deepEqual(statusPickOf([{ source: 'hand' }, { source: s }], 'merged'), { ok: false, field: 'status', words: HOOKED_UP_STATUS_WORDS });
  assert.equal(storedStatusOf('pr_open'), 'pr_open');
  for (const bad of ['made-up', 'constructor']) assert.throws(() => storedStatusOf(bad), new RegExp(`^Error: worklog: no status "${bad}"$`));
  // THE FIRST LINE — the first line not blank, trimmed, cut at 200 characters with the flag.
  assert.equal(FIRST_LINE_MAX, 200);
  assert.deepEqual(firstLineOf(IDEA), { line: 'MADEUP idea: a made-up thing to build', cut: false });
  assert.deepEqual(firstLineOf(PROMPT), { line: 'a made-up prompt, kept exactly as given', cut: false });
  assert.deepEqual(firstLineOf('\n  \r\n\t first line \nsecond'), { line: 'first line', cut: false });
  assert.deepEqual(firstLineOf('one\rtwo'), { line: 'one', cut: false });
  assert.deepEqual(firstLineOf('a'.repeat(200)), { line: 'a'.repeat(200), cut: false });
  assert.deepEqual(firstLineOf('a'.repeat(201)), { line: 'a'.repeat(200), cut: true });
  assert.deepEqual(firstLineOf('😀'.repeat(250)), { line: '😀'.repeat(200), cut: true }, 'cut by characters, never inside one');
  assert.throws(() => firstLineOf(' \n\t\r\n'), /^Error: worklog: a text with no line that is not blank$/);
  // A ROW.
  const task = (events: FactRead[], status = 'building'): TaskRead => ({
    key: 'MADEUP-01', title: 'MADEUP-01: a made-up task', status, first_at: new Date('2026-12-01T09:00:00.000Z'), last_at: new Date('2026-12-03T10:30:00.000Z'), events,
  });
  const facts = [
    fact('ask', 'hand', '2026-12-01T09:00:00.000Z', IDEA),
    fact('ask', 'claude', '2026-12-01T09:05:00.000Z', `${'x'.repeat(230)}\nthe rest`),
    fact('prompt', 'claude', '2026-12-01T09:10:00.000Z', PROMPT),
    fact('commit', 'github', '2026-12-02T09:00:00.000Z', 'a made-up commit message', 12),
    fact('commit', 'github', '2026-12-02T09:01:00.000Z', 'another made-up commit message', null),
    fact('pr_opened', 'github', '2026-12-02T09:02:00.000Z', 'a made-up PR title', 12),
    fact('pr_opened', 'github', '2026-12-02T09:03:00.000Z', 'a second made-up PR title', 7),
    fact('pr_merged', 'github', '2026-12-03T10:30:00.000Z', null, 12),
    fact('stop', 'claude', '2026-12-03T10:00:00.000Z', 'a made-up stop'),
  ];
  assert.deepEqual(logRowOf(task(facts)), {
    key: 'MADEUP-01', title: 'MADEUP-01: a made-up task', status: 'building', hookedUp: true, firstAt: '2026-12-01T09:00:00.000Z', lastAt: '2026-12-03T10:30:00.000Z',
    texts: {
      input: [{ line: 'MADEUP idea: a made-up thing to build', cut: false }, { line: 'x'.repeat(200), cut: true }],
      prompt: [{ line: 'a made-up prompt, kept exactly as given', cut: false }],
      output: [],
    },
    prs: [7, 12], commits: 2,
  } satisfies WorkLogRow);
  assert.equal(logRowOf(task([fact('report', 'hand', '2026-12-01T09:00:00.000Z', REPORT)])).hookedUp, false, 'a task of hand facts alone is typed');
  assert.equal(logRowOf(task([])).hookedUp, false, 'a task with no fact is typed');
  assert.throws(() => logRowOf(task([fact('ask', 'hand', '2026-12-01T09:00:00.000Z', null)])), /^Error: worklog: MADEUP-01 holds a ask with no text$/);
  assert.throws(() => logRowOf(task([], 'made-up')), /^Error: worklog: no status "made-up"$/);
  assert.throws(() => logRowOf(task([fact('made-up', 'hand', '2026-12-01T09:00:00.000Z', 'x')])), /^Error: worklog: no kind "made-up"$/);
  assert.throws(() => logRowOf(task([fact('ask', 'made-up', '2026-12-01T09:00:00.000Z', 'x')])), /^Error: worklog: no source "made-up"$/);
  // A TASK'S TEXTS, WHOLE.
  assert.deepEqual(logTextsOf('MADEUP-01', [
    { kind: 'ask', at: new Date('2026-12-01T09:00:00.000Z'), text: IDEA },
    { kind: 'report', at: new Date('2026-12-01T09:20:00.000Z'), text: REPORT },
    { kind: 'ask', at: new Date('2026-12-01T09:30:00.000Z'), text: PROMPT },
  ]), {
    key: 'MADEUP-01',
    texts: {
      input: [{ at: '2026-12-01T09:00:00.000Z', text: IDEA }, { at: '2026-12-01T09:30:00.000Z', text: PROMPT }],
      prompt: [],
      output: [{ at: '2026-12-01T09:20:00.000Z', text: REPORT }],
    },
  });
  assert.throws(() => logTextsOf('MADEUP-01', [{ kind: 'commit', at: new Date(0), text: 'x' }]), /^Error: worklog: MADEUP-01's texts hold a commit — no text column keeps one$/);
  assert.throws(() => logTextsOf('MADEUP-01', [{ kind: 'prompt', at: new Date(0), text: null }]), /^Error: worklog: MADEUP-01 holds a prompt with no text$/);
  // A FAULT — told by its name and its code alone.
  const fault = faultOf(new Prisma.PrismaClientKnownRequestError(`made-up: the row held ${REPORT}`, { code: 'P2002', clientVersion: Prisma.prismaVersion.client }));
  assert.deepEqual([fault.name, fault.message, (fault as Error & { code?: string }).code], ['WorkLogFault', 'PrismaClientKnownRequestError P2002 — its message is not logged: it can carry a text', 'P2002']);
  assert.deepEqual([faultOf(new Error(REPORT)).message, faultOf(REPORT).message], ['Error — its message is not logged: it can carry a text', 'string — its message is not logged: it can carry a text']);
});

// ─── R1 THE ROUTES, ON A STAND-IN PRISMA ────────────────────────────────────

type Row = Record<string, unknown>;
interface Answer { readonly status: number; readonly body: Row; readonly thrown?: unknown }
interface StandInTask { id: string; user_id: string; key: string; title: string; status: string; first_at: Date; last_at: Date }
interface StandInFact { id: string; user_id: string; task_id: string | null; kind: string; at: Date; source: string; ref: string; text: string | null; pr_number: number | null; sha: string | null; branch: string | null; created_at: Date }
interface World {
  email: string | null;
  users: { id: string; email: string }[];
  tasks: StandInTask[];
  facts: StandInFact[];
  /** The source CHECK the database holds: 01b's four, or 01a's three where the migration has not reached. */
  sources: readonly string[];
  /** Every call, in order — the transaction's own as 'tx.'. */
  calls: string[];
  /** Every where a work-log call was asked, the events' own included. */
  wheres: { call: string; where: Row }[];
  audits: Row[];
  /** A fault the named call throws, on its nth time. */
  fault: { call: string; nth: number; error: unknown } | null;
  /** A second request's write, landing just before the named call — committed on its own, never rolled back with ours. */
  race: { call: string; run: (world: World) => void } | null;
  elsewhere: { tasks: StandInTask[]; facts: StandInFact[] };
  ids: number;
  clock: number;
}
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const SOURCES_01A = ['github', 'claude', 'import'] as const;
const worldOf = (): World => ({
  email: CALLER.email, users: [CALLER, OTHER], tasks: [], facts: [], sources: SOURCES, calls: [], wheres: [], audits: [], fault: null, race: null,
  elsewhere: { tasks: [], facts: [] }, ids: 0, clock: 0,
});

const clientVersion = Prisma.prismaVersion.client;
const uniqueViolation = (target: string[]): Error => new Prisma.PrismaClientKnownRequestError('made-up: Unique constraint failed on the fields', { code: 'P2002', clientVersion, meta: { target } });
/** A CHECK the stand-in's database refuses — its message carries the row, as Postgres's does. */
const checkViolation = (constraint: string, row: Row): Error =>
  new Prisma.PrismaClientUnknownRequestError(`made-up: new row violates check constraint "${constraint}" — failing row ${JSON.stringify(row)}`, { clientVersion });

const KEY_SHAPE_01A = /^([A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+|#[1-9][0-9]{0,6}|day-[0-9]{4}-[0-9]{2}-[0-9]{2})$/;
const REF_SHAPE_01A = /^(commit:[0-9a-f]{40}|pr:[1-9][0-9]{0,6}:(opened|merged|closed|live)|live:day-[0-9]{4}-[0-9]{2}-[0-9]{2}|text:[0-9a-f]{64})$/;

function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([field, want]) => {
    const have = row[field];
    if (typeof want === 'object' && want !== null && !(want instanceof Date)) {
      const w = want as { equals?: unknown; mode?: unknown; in?: unknown };
      if (Array.isArray(w.in)) return w.in.includes(have);
      if (typeof w.equals === 'string') return w.mode === 'insensitive' ? typeof have === 'string' && have.toLowerCase() === w.equals.toLowerCase() : have === w.equals;
      throw new Error(`worklog01b: the stand-in reads no where of the shape ${JSON.stringify(want)}`);
    }
    return have === want;
  });
}
const comparable = (v: unknown): number | string => (v instanceof Date ? v.getTime() : typeof v === 'number' || typeof v === 'string' ? v : String(v));
function ordered<T>(rows: T[], orderBy: Row[] | undefined): T[] {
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

/** A stand-in prisma: honours the where, the orderBy and the select (the events nested) it is asked; refuses as the database's unique keys and CHECKs do; a transaction rolls back. */
function prismaOf(world: World) {
  const counts = new Map<string, number>();
  const step = (call: string): void => {
    world.calls.push(call);
    const nth = (counts.get(call) ?? 0) + 1;
    counts.set(call, nth);
    if (world.race !== null && world.race.call === call) {
      const race = world.race;
      world.race = null;
      race.run(world);
    }
    if (world.fault !== null && world.fault.call === call && world.fault.nth === nth) {
      const { error } = world.fault;
      world.fault = null;
      throw error;
    }
  };
  const selected = (call: string, row: Row, select: Row | undefined): Row => {
    if (select === undefined) return { ...row };
    const out: Row = {};
    for (const [field, how] of Object.entries(select)) {
      if (how === true) out[field] = row[field];
      else if (field === 'events' && typeof how === 'object' && how !== null) {
        const q = how as { where?: Row; orderBy?: Row[]; select?: Row };
        if (q.where !== undefined) world.wheres.push({ call: `${call} → events`, where: q.where });
        const facts = world.facts.filter((f) => f.task_id === row.id && (q.where === undefined || matches(f as unknown as Row, q.where)));
        out.events = ordered(facts, q.orderBy).map((f) => selected(call, f as unknown as Row, q.select));
      } else throw new Error(`worklog01b: the stand-in selects no ${field} of the shape ${JSON.stringify(how)}`);
    }
    return out;
  };
  const checkTask = (t: StandInTask): void => {
    if (!KEY_SHAPE_01A.test(t.key)) throw checkViolation('work_log_tasks_key_shape', t as unknown as Row);
    if (t.title.trim() === '' || Array.from(t.title).length > 500) throw checkViolation('work_log_tasks_title', t as unknown as Row);
    if (!WORK_STATUSES.includes(t.status as never)) throw checkViolation('work_log_tasks_status_known', t as unknown as Row);
    if (t.first_at.getTime() > t.last_at.getTime()) throw checkViolation('work_log_tasks_first_not_after_last', t as unknown as Row);
  };
  const models = (prefix: string) => ({
    users: {
      findFirst: async ({ where }: { where: Row }) => {
        step(`${prefix}users.findFirst`);
        return world.users.find((u) => matches(u as unknown as Row, where)) ?? null;
      },
    },
    work_log_tasks: {
      findMany: async ({ where, orderBy, select }: { where: Row; orderBy?: Row[]; select?: Row }) => {
        const call = `${prefix}work_log_tasks.findMany`;
        step(call);
        world.wheres.push({ call, where });
        return ordered(world.tasks.filter((t) => matches(t as unknown as Row, where)), orderBy).map((t) => selected(call, t as unknown as Row, select));
      },
      findFirst: async ({ where, select }: { where: Row; select?: Row }) => {
        const call = `${prefix}work_log_tasks.findFirst`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.tasks.find((t) => matches(t as unknown as Row, where));
        return found === undefined ? null : selected(call, found as unknown as Row, select);
      },
      create: async ({ data, select }: { data: Omit<StandInTask, 'id'>; select?: Row }) => {
        const call = `${prefix}work_log_tasks.create`;
        step(call);
        const row: StandInTask = { id: `task-made-up-${(world.ids += 1)}`, ...data };
        checkTask(row);
        if (world.tasks.some((t) => t.user_id === row.user_id && t.key === row.key)) throw uniqueViolation(['user_id', 'key']);
        world.tasks.push(row);
        return selected(call, row as unknown as Row, select);
      },
      update: async ({ where, data, select }: { where: Row; data: Partial<StandInTask>; select?: Row }) => {
        const call = `${prefix}work_log_tasks.update`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.tasks.find((t) => matches(t as unknown as Row, where));
        if (found === undefined) throw new Prisma.PrismaClientKnownRequestError('made-up: Record to update not found', { code: 'P2025', clientVersion });
        const next = { ...found, ...data };
        checkTask(next);
        Object.assign(found, data);
        return selected(call, found as unknown as Row, select);
      },
    },
    work_log_events: {
      findFirst: async ({ where, select }: { where: Row; select?: Row }) => {
        const call = `${prefix}work_log_events.findFirst`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.facts.find((f) => matches(f as unknown as Row, where));
        return found === undefined ? null : selected(call, found as unknown as Row, select);
      },
      create: async ({ data, select }: { data: Omit<StandInFact, 'id' | 'created_at' | 'sha' | 'branch' | 'pr_number'>; select?: Row }) => {
        const call = `${prefix}work_log_events.create`;
        step(call);
        const row: StandInFact = { id: `fact-made-up-${(world.ids += 1)}`, pr_number: null, sha: null, branch: null, created_at: new Date(Date.UTC(2026, 11, 1) + (world.clock += 1)), ...data };
        if (!world.sources.includes(row.source)) throw checkViolation('work_log_events_source_known', row as unknown as Row);
        if (!FACT_KINDS.includes(row.kind as never)) throw checkViolation('work_log_events_kind_known', row as unknown as Row);
        if (!REF_SHAPE_01A.test(row.ref)) throw checkViolation('work_log_events_ref_shape', row as unknown as Row);
        if (row.text === null || row.text.trim() === '' || Array.from(row.text).length > 100_000) throw checkViolation('work_log_events_text', row as unknown as Row);
        if (row.task_id === null || !world.tasks.some((t) => t.id === row.task_id)) throw new Prisma.PrismaClientKnownRequestError('made-up: Foreign key constraint failed', { code: 'P2003', clientVersion });
        if (world.facts.some((f) => f.user_id === row.user_id && f.ref === row.ref)) throw uniqueViolation(['user_id', 'ref']);
        world.facts.push(row);
        return selected(call, row as unknown as Row, select);
      },
    },
  });
  return {
    ...models(''),
    $transaction: async <T>(run: (tx: unknown) => Promise<T>): Promise<T> => {
      step('$transaction');
      const tasks = world.tasks.map((t) => ({ ...t }));
      const facts = world.facts.map((f) => ({ ...f }));
      try {
        return await run(models('tx.'));
      } catch (error) {
        world.tasks = [...tasks, ...world.elsewhere.tasks.filter((t) => !tasks.some((s) => s.id === t.id))];
        world.facts = [...facts, ...world.elsewhere.facts.filter((f) => !facts.some((s) => s.id === f.id))];
        throw error;
      }
    },
  };
}

type Handler = (request: Request, context?: { params: Promise<{ key: string }> }) => Promise<Answer>;
/** A route, its code transpiled and run with every import handed in: the stand-in prisma, the cookie, the audit, the fixed fault line; the work log's rules and words themselves. */
function routeOf(world: World, file: string): Record<string, Handler> {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@prisma/client': return { Prisma };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (label: string, message: string, error: unknown): Answer => ({ status: 500, body: { error: message, label }, thrown: error }) };
      case '@/lib/worklog/worklog': return rules;
      case '@/lib/worklog/worklogWords': return words;
      default: throw new Error(`worklog01b: ${file} imports ${name} — not one of the eight it is handed`);
    }
  };
  const js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported as Record<string, Handler>;
}

const URL_OF = 'http://made-up.example/api/worklog';
const send = (method: string, body: unknown, headers: Record<string, string> = {}): Request =>
  new Request(URL_OF, { method, body: typeof body === 'string' || body instanceof ArrayBuffer ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });
const keyed = (key: string) => ({ params: Promise.resolve({ key }) });
const GATE = ['getVerifiedEmail', 'users.findFirst'];
/** Every where a work-log call was asked names the caller. */
function scoped(world: World): void {
  assert.ok(world.wheres.length > 0, 'the stand-in saw the wheres');
  for (const { call, where } of world.wheres) assert.equal(where.user_id, CALLER.id, `${call}: its where names the caller — ${JSON.stringify(where)}`);
}
/** Run with the console caught: nothing a route does may be logged — a text least of all. */
async function quiet<T>(run: () => Promise<T>): Promise<T> {
  const said: unknown[][] = [];
  const saved = { log: console.log, info: console.info, warn: console.warn, error: console.error, debug: console.debug };
  const catchIt = (...args: unknown[]): void => { said.push(args); };
  Object.assign(console, { log: catchIt, info: catchIt, warn: catchIt, error: catchIt, debug: catchIt });
  try {
    return await run();
  } finally {
    Object.assign(console, saved);
    assert.deepEqual(said, [], 'the route logged nothing');
  }
}
const holdsNoText = (value: unknown, texts: readonly string[]): void => {
  const said = JSON.stringify(value, (_k, v: unknown) => (v instanceof Error ? { name: v.name, message: v.message } : v));
  for (const t of texts) for (const line of t.split('\n').map((l) => l.trim()).filter((l) => l !== '')) assert.ok(!said.includes(line), `it holds no text: "${line}" in ${said.slice(0, 300)}`);
};

test('R1a THE GATE: each handler of the three routes refuses a missing cookie 401 before any query, and an email of no user 404 with the one user lookup alone — and (LOOKUP-EXACT-01 (2026-12-24)) an address in another case is the address of no user: the same 404, the user found by equality (until then: the email read case-insensitively, the house\'s way)', async () => {
  const handlers: [string, string, (r: Record<string, Handler>) => Promise<Answer>][] = [
    [ROUTE, 'GET', (r) => r.GET(send('GET', undefined))],
    [ROUTE, 'POST', (r) => r.POST(send('POST', { name: 'MADEUP-01: a made-up task', status: 'asked' }))],
    [TASK_ROUTE, 'GET', (r) => r.GET(send('GET', undefined), keyed('MADEUP-01'))],
    [TASK_ROUTE, 'PATCH', (r) => r.PATCH(send('PATCH', { status: 'building' }), keyed('MADEUP-01'))],
    [TEXTS_ROUTE, 'POST', (r) => r.POST(send('POST', { column: 'input', text: IDEA }), keyed('MADEUP-01'))],
  ];
  for (const [file, method, run] of handlers) {
    const closed = worldOf();
    closed.email = null;
    const shut = await quiet(() => run(routeOf(closed, file)));
    assert.deepEqual([shut.status, shut.body, closed.calls], [401, { error: 'Unauthorized' }, ['getVerifiedEmail']], `${file} ${method}: 401 before any query`);
    const stranger = worldOf();
    stranger.email = 'nobody@made-up.example';
    const unknown = await quiet(() => run(routeOf(stranger, file)));
    assert.deepEqual([unknown.status, unknown.body, stranger.calls], [404, { error: 'User not found' }, GATE], `${file} ${method}: 404 with the lookup alone`);
    const shouting = worldOf();
    shouting.email = CALLER.email.toUpperCase();
    const answer = await quiet(() => run(routeOf(shouting, file)));
    assert.deepEqual([answer.status, answer.body], [404, { error: 'User not found' }], `${file} ${method}: the user is found by equality on its address`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — until then: not 'User not found', "the email is read case-insensitively"
    assert.deepEqual(shouting.calls, GATE, `${file} ${method}: the gate's two calls alone`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — until then: more than two calls, "past the gate"
  }
  // Exactly the handlers named, in each file.
  const exported = (file: string): string[] => Object.keys(routeOf(worldOf(), file)).filter((k) => k !== '__esModule').sort();
  assert.deepEqual([exported(ROUTE), exported(TASK_ROUTE), exported(TEXTS_ROUTE)], [['GET', 'POST'], ['GET', 'PATCH'], ['POST']]);
});

test('R1b THE BODY AND THE FIELDS: over 1 MiB 413 before it is parsed — by its declared length or its bytes; exactly 1 MiB is read; not JSON or not UTF-8 400; a stray field, a name without its key, a blank or non-text text, an unknown status or column — each 400 naming its field, before any work-log query', async () => {
  const writes: [string, string, (r: Record<string, Handler>, req: Request) => Promise<Answer>][] = [
    [ROUTE, 'POST', (r, req) => r.POST(req)],
    [TASK_ROUTE, 'PATCH', (r, req) => r.PATCH(req, keyed('MADEUP-01'))],
    [TEXTS_ROUTE, 'POST', (r, req) => r.POST(req, keyed('MADEUP-01'))],
  ];
  const run = async (file: string, call: (r: Record<string, Handler>, req: Request) => Promise<Answer>, req: Request): Promise<[Answer, World]> => {
    const world = worldOf();
    const answer = await quiet(() => call(routeOf(world, file), req));
    return [answer, world];
  };
  for (const [file, method, call] of writes) {
    const label = `${file} ${method}`;
    // 413 — the bytes, counted as they come (no length declared), and the declared length: refused before the parse (the body is not JSON).
    const [big, bigWorld] = await run(file, call, send(method, `${'x'.repeat(BODY_MAX_BYTES + 1)}`));
    assert.deepEqual([big.status, big.body, bigWorld.calls], [413, { error: BODY_TOO_LARGE_WORDS }, GATE], `${label}: 413 by the bytes`);
    const [declared, declaredWorld] = await run(file, call, send(method, 'not json', { 'content-length': String(BODY_MAX_BYTES + 1) }));
    assert.deepEqual([declared.status, declared.body, declaredWorld.calls], [413, { error: BODY_TOO_LARGE_WORDS }, GATE], `${label}: 413 by the declared length`);
    // Exactly 1 MiB is read and parsed: a JSON string of 1 MiB is no object — every field then refused by its name.
    const mib = JSON.stringify('y'.repeat(BODY_MAX_BYTES - 2));
    assert.equal(Buffer.byteLength(mib), BODY_MAX_BYTES);
    const [whole] = await run(file, call, send(method, mib));
    assert.equal(whole.status, 400, `${label}: 1 MiB is read`);
    assert.notEqual(whole.body.error, BODY_TOO_LARGE_WORDS);
    // Not JSON; not UTF-8.
    for (const bad of ['not json', '{"status":', new Uint8Array([0x7b, 0x22, 0xff, 0xfe, 0x22, 0x7d]).buffer]) {
      const [refused, refusedWorld] = await run(file, call, send(method, bad));
      assert.deepEqual([refused.status, refused.body, refusedWorld.calls], [400, { error: BODY_NOT_JSON_WORDS }, GATE], `${label}: not JSON or not UTF-8`);
    }
  }
  const refusedBy = async (file: string, call: (r: Record<string, Handler>, req: Request) => Promise<Answer>, method: string, body: unknown, field: string, wordsOf: string): Promise<void> => {
    const [answer, world] = await run(file, call, send(method, body));
    assert.deepEqual([answer.status, answer.body, world.calls], [400, { error: wordsOf, field }, GATE], `${file} ${method} ${JSON.stringify(body).slice(0, 80)}`);
  };
  const [post, patch, paste] = writes.map((w) => w[2]);
  // POST /api/worklog — the blank row.
  await refusedBy(ROUTE, post, 'POST', { name: 'MADEUP-01: x', status: 'asked', user_id: OTHER.id }, 'user_id', unknownFieldWords('user_id'));
  await refusedBy(ROUTE, post, 'POST', { name: 'MADEUP-01: x', status: 'asked', key: 'MADEUP-02' }, 'key', unknownFieldWords('key'));
  for (const name of [undefined, '', 'madeup-01: x', '#42: a PR', 'day-2026-12-21', 42]) await refusedBy(ROUTE, post, 'POST', { name, status: 'asked' }, 'name', NAME_KEY_WORDS);
  await refusedBy(ROUTE, post, 'POST', { name: `M-${'A'.repeat(47)}: x`, status: 'asked' }, 'name', KEY_TOO_LONG_WORDS);
  await refusedBy(ROUTE, post, 'POST', { name: `MADEUP-01: ${'x'.repeat(500)}`, status: 'asked' }, 'name', NAME_TOO_LONG_WORDS);
  for (const column of TEXT_COLUMNS) {
    await refusedBy(ROUTE, post, 'POST', { name: 'MADEUP-01: x', [column]: ' \n ', status: 'asked' }, column, textBlankWords(column));
    await refusedBy(ROUTE, post, 'POST', { name: 'MADEUP-01: x', [column]: null, status: 'asked' }, column, textNotWordsWords(column));
    await refusedBy(ROUTE, post, 'POST', { name: 'MADEUP-01: x', [column]: 'z'.repeat(TEXT_MAX + 1), status: 'asked' }, column, textTooLongWords(column));
  }
  for (const status of [undefined, 'done', 'constructor', 'Asked']) await refusedBy(ROUTE, post, 'POST', { name: 'MADEUP-01: x', input: IDEA, status }, 'status', STATUS_UNKNOWN_WORDS);
  for (const body of [[], null, JSON.stringify('MADEUP-01: x'), 42]) await refusedBy(ROUTE, post, 'POST', body, 'name', NAME_KEY_WORDS);
  // PATCH /api/worklog/[key] — the status, before the task is looked up.
  await refusedBy(TASK_ROUTE, patch, 'PATCH', { status: 'building', key: 'MADEUP-02' }, 'key', unknownFieldWords('key'));
  for (const status of [undefined, 'done', '__proto__', null]) await refusedBy(TASK_ROUTE, patch, 'PATCH', { status }, 'status', STATUS_UNKNOWN_WORDS);
  // POST /api/worklog/[key]/texts — the column, then the text.
  await refusedBy(TEXTS_ROUTE, paste, 'POST', { column: 'input', text: IDEA, user_id: OTHER.id }, 'user_id', unknownFieldWords('user_id'));
  for (const column of [undefined, 'name', 'status', 'Input']) await refusedBy(TEXTS_ROUTE, paste, 'POST', { column, text: IDEA }, 'column', COLUMN_UNKNOWN_WORDS);
  await refusedBy(TEXTS_ROUTE, paste, 'POST', { column: 'prompt', text: '\t' }, 'prompt', textBlankWords('prompt'));
  await refusedBy(TEXTS_ROUTE, paste, 'POST', { column: 'output' }, 'output', textNotWordsWords('output'));
  await refusedBy(TEXTS_ROUTE, paste, 'POST', { column: 'output', text: 'z'.repeat(TEXT_MAX + 1) }, 'output', textTooLongWords('output'));
});

test('R1c POST /api/worklog — THE BLANK ROW: in ONE transaction the task (its key the name\'s first word, its title the name, first_at = last_at) and a \'hand\' fact for each text given, exactly as given, keyed by its ref; then ONE audit row, after the write: the key, the status, each text\'s column, length and ref — never a text', async () => {
  const world = worldOf();
  const answer = await quiet(() => routeOf(world, ROUTE).POST(send('POST', { name: '  MADEUP-01: a made-up task ', input: IDEA, prompt: PROMPT, output: REPORT, status: 'building' })));
  assert.deepEqual([answer.status, answer.body], [201, { key: 'MADEUP-01' }]);
  assert.deepEqual(world.calls, [...GATE, '$transaction', 'tx.work_log_tasks.findFirst', 'tx.work_log_tasks.create', 'tx.work_log_events.create', 'tx.work_log_events.create', 'tx.work_log_events.create', 'audit']);
  assert.equal(world.tasks.length, 1);
  const [task] = world.tasks;
  assert.deepEqual({ ...task, id: 'id' }, { id: 'id', user_id: CALLER.id, key: 'MADEUP-01', title: 'MADEUP-01: a made-up task', status: 'building', first_at: task.first_at, last_at: task.first_at });
  assert.deepEqual(world.facts.map((f) => [f.user_id, f.task_id, f.kind, f.source, f.at.getTime(), f.ref, f.text]), [
    [CALLER.id, task.id, 'ask', 'hand', task.first_at.getTime(), textRefOf('MADEUP-01', 'ask', IDEA), IDEA],
    [CALLER.id, task.id, 'prompt', 'hand', task.first_at.getTime(), textRefOf('MADEUP-01', 'prompt', PROMPT), PROMPT],
    [CALLER.id, task.id, 'report', 'hand', task.first_at.getTime(), textRefOf('MADEUP-01', 'report', REPORT), REPORT],
  ]);
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: 'Logged MADEUP-01 by hand' },
    target: { table: 'work_log_tasks', id: task.id },
    payload: { after: { key: 'MADEUP-01', status: 'building', texts: [
      { column: 'input', length: Array.from(IDEA).length, ref: textRefOf('MADEUP-01', 'ask', IDEA) },
      { column: 'prompt', length: Array.from(PROMPT).length, ref: textRefOf('MADEUP-01', 'prompt', PROMPT) },
      { column: 'output', length: Array.from(REPORT).length, ref: textRefOf('MADEUP-01', 'report', REPORT) },
    ] } },
  }]);
  holdsNoText(world.audits, [IDEA, PROMPT, REPORT]);
  scoped(world);
  // A text left out is no text: a bare key and one column.
  const some = worldOf();
  const one = await quiet(() => routeOf(some, ROUTE).POST(send('POST', { name: 'MADEUP-02', prompt: PROMPT, status: 'asked' })));
  assert.deepEqual([one.status, one.body], [201, { key: 'MADEUP-02' }]);
  assert.deepEqual(some.tasks.map((t) => [t.key, t.title, t.status]), [['MADEUP-02', 'MADEUP-02', 'asked']]);
  assert.deepEqual(some.facts.map((f) => [f.kind, f.text]), [['prompt', PROMPT]]);
  assert.deepEqual((some.audits[0].payload as { after: { texts: unknown[] } }).after.texts, [{ column: 'prompt', length: Array.from(PROMPT).length, ref: textRefOf('MADEUP-02', 'prompt', PROMPT) }]);
  const none = worldOf();
  assert.equal((await quiet(() => routeOf(none, ROUTE).POST(send('POST', { name: 'MADEUP-03: no text yet', status: 'asked' })))).status, 201);
  assert.deepEqual([none.tasks.length, none.facts.length, none.audits.length], [1, 0, 1]);
});

test('R1d POST /api/worklog — THE 409s AND THE ROLLBACK: a key already in the caller\'s log 409 in words naming it (looked up, or caught as the unique key when it lands between); another account\'s key is no bar; a fault rolls the whole row back and is told by its name alone — no text; a database 01b has not reached refuses a hand fact, and nothing is saved', async () => {
  const body = { name: 'MADEUP-01: again', input: IDEA, status: 'asked' };
  const seed = (world: World, user_id: string, key: string): StandInTask => {
    const t: StandInTask = { id: `task-made-up-seed-${key}-${user_id}`, user_id, key, title: `${key}: a made-up task`, status: 'asked', first_at: new Date('2026-12-01T09:00:00.000Z'), last_at: new Date('2026-12-01T09:00:00.000Z') };
    world.tasks.push(t);
    return t;
  };
  // Taken — looked up in the transaction.
  const taken = worldOf();
  seed(taken, CALLER.id, 'MADEUP-01');
  const before = JSON.stringify(taken.tasks);
  const refused = await quiet(() => routeOf(taken, ROUTE).POST(send('POST', body)));
  assert.deepEqual([refused.status, refused.body], [409, { error: keyTakenWords('MADEUP-01'), field: 'name' }]);
  assert.deepEqual(taken.calls, [...GATE, '$transaction', 'tx.work_log_tasks.findFirst']);
  assert.deepEqual([JSON.stringify(taken.tasks), taken.facts.length, taken.audits.length], [before, 0, 0]);
  scoped(taken);
  // Another account's key is no bar: keys are per account.
  const theirs = worldOf();
  seed(theirs, OTHER.id, 'MADEUP-01');
  const mine = await quiet(() => routeOf(theirs, ROUTE).POST(send('POST', body)));
  assert.deepEqual([mine.status, mine.body], [201, { key: 'MADEUP-01' }]);
  assert.deepEqual(theirs.tasks.map((t) => [t.user_id, t.key]), [[OTHER.id, 'MADEUP-01'], [CALLER.id, 'MADEUP-01']]);
  scoped(theirs);
  // The race — the same key lands between the look and the write: the unique key refuses it, 409 in the same words, nothing of ours kept.
  const raced = worldOf();
  raced.race = { call: 'tx.work_log_tasks.create', run: (w) => { const t = seed(w, CALLER.id, 'MADEUP-01'); w.elsewhere.tasks.push(t); } };
  const lost = await quiet(() => routeOf(raced, ROUTE).POST(send('POST', body)));
  assert.deepEqual([lost.status, lost.body], [409, { error: keyTakenWords('MADEUP-01'), field: 'name' }]);
  assert.deepEqual([raced.tasks.map((t) => t.id), raced.facts.length, raced.audits.length], [['task-made-up-seed-MADEUP-01-user-made-up-caller'], 0, 0]);
  // Another unique key refused (not the key's) is a fault, not a 409.
  const otherUnique = worldOf();
  otherUnique.fault = { call: 'tx.work_log_tasks.create', nth: 1, error: uniqueViolation(['id']) };
  assert.equal((await quiet(() => routeOf(otherUnique, ROUTE).POST(send('POST', body)))).status, 500);
  // A fault on the second text: the task and the first text roll back with it; the answer is the fixed line; the fault names no text.
  const faulted = worldOf();
  faulted.fault = { call: 'tx.work_log_events.create', nth: 2, error: new Error(`made-up fault: the row holding "${PROMPT}" was refused`) };
  const failed = await quiet(() => routeOf(faulted, ROUTE).POST(send('POST', { name: 'MADEUP-01: a made-up task', input: IDEA, prompt: PROMPT, output: REPORT, status: 'asked' })));
  assert.deepEqual([failed.status, failed.body], [500, { error: 'Failed to log the task', label: 'Work log POST' }]);
  assert.deepEqual([faulted.tasks.length, faulted.facts.length, faulted.audits.length], [0, 0, 0]);
  assert.ok(failed.thrown instanceof Error && failed.thrown.name === 'WorkLogFault');
  assert.equal((failed.thrown as Error).message, 'Error — its message is not logged: it can carry a text');
  holdsNoText([failed, summarizeError(failed.thrown)], [IDEA, PROMPT, REPORT]);
  // A database 01b's migration has not reached holds 01a's CHECK: the hand fact is refused there — 500, nothing saved, no text told.
  const unmigrated = worldOf();
  unmigrated.sources = SOURCES_01A;
  const old = await quiet(() => routeOf(unmigrated, ROUTE).POST(send('POST', { name: 'MADEUP-01: a made-up task', output: REPORT, status: 'asked' })));
  assert.deepEqual([old.status, old.body, unmigrated.tasks.length, unmigrated.facts.length, unmigrated.audits.length], [500, { error: 'Failed to log the task', label: 'Work log POST' }, 0, 0, 0]);
  assert.equal((old.thrown as Error).message, 'PrismaClientUnknownRequestError — its message is not logged: it can carry a text');
  holdsNoText([old, summarizeError(old.thrown)], [REPORT]);
});

/** The log as GET reads it: the caller's four tasks — two of the same last_at — and another account's newer one. */
const LONG = `MADEUP long first line ${'x'.repeat(227)}`;
const SECOND = 'MADEUP second line, never in a first line';
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
function logWorld(): World {
  const w = worldOf();
  const task = (user_id: string, key: string, status: string, first: string, last: string): StandInTask => {
    const t: StandInTask = { id: `task-made-up-${key}`, user_id, key, title: `${key}: a made-up task`, status, first_at: new Date(first), last_at: new Date(last) };
    w.tasks.push(t);
    return t;
  };
  const add = (t: StandInTask, kind: string, source: string, atIso: string, text: string | null, extra: Partial<StandInFact> = {}): void => {
    w.facts.push({
      id: `fact-made-up-${w.facts.length + 1}`, user_id: t.user_id, task_id: t.id, kind, at: new Date(atIso), source,
      ref: text !== null && TEXT_KINDS.includes(kind as never) ? textRefOf(t.key, kind, text) : `pr:${w.facts.length + 1}:opened`,
      text, pr_number: null, sha: null, branch: null, created_at: new Date(Date.UTC(2026, 10, 1) + w.facts.length), ...extra,
    });
  };
  const one = task(CALLER.id, 'MADEUP-01', 'asked', '2026-12-01T09:00:00.000Z', '2026-12-01T09:00:00.000Z');
  const three = task(CALLER.id, 'MADEUP-03', 'reported', '2026-12-03T09:00:00.000Z', '2026-12-05T08:00:00.000Z');
  const two = task(CALLER.id, 'MADEUP-02', 'building', '2026-12-02T09:00:00.000Z', '2026-12-05T08:00:00.000Z');
  const pr = task(CALLER.id, '#4242', 'pr_open', '2026-12-04T09:00:00.000Z', '2026-12-04T18:00:00.000Z');
  const theirs = task(OTHER.id, 'MADEUP-09', 'asked', '2026-12-06T09:00:00.000Z', '2026-12-06T09:00:00.000Z');
  add(two, 'prompt', 'hand', '2026-12-05T08:00:00.000Z', `\n\n  a made-up prompt  \n${SECOND}`);
  add(two, 'ask', 'hand', '2026-12-02T09:00:00.000Z', `${LONG}\n${SECOND}`);
  add(two, 'ask', 'hand', '2026-12-02T09:00:00.000Z', 'a second made-up ask');
  add(three, 'report', 'hand', '2026-12-05T08:00:00.000Z', REPORT);
  add(pr, 'ask', 'claude', '2026-12-04T09:00:00.000Z', 'a made-up ask from a hookup');
  add(pr, 'commit', 'github', '2026-12-04T10:00:00.000Z', 'a made-up commit message', { ref: `commit:${SHA_A}`, sha: SHA_A, branch: 'claude/made-up-branch' });
  add(pr, 'commit', 'github', '2026-12-04T11:00:00.000Z', 'another made-up commit message', { ref: `commit:${SHA_B}`, sha: SHA_B, branch: 'claude/made-up-branch', pr_number: 4242 });
  add(pr, 'pr_opened', 'github', '2026-12-04T12:00:00.000Z', 'a made-up PR title', { ref: 'pr:4242:opened', pr_number: 4242, branch: 'claude/made-up-branch' });
  add(theirs, 'ask', 'hand', '2026-12-06T09:00:00.000Z', 'their made-up ask');
  // A row no write here makes — another account's fact on the caller's task: the events' own where keeps it out.
  add(one, 'ask', 'github', '2026-12-01T09:00:00.000Z', 'a made-up ask of another account', { user_id: OTHER.id });
  return w;
}
const HIDDEN = [SECOND, 'a made-up commit message', 'another made-up commit message', 'a made-up PR title', SHA_A, SHA_B, 'claude/made-up-branch', 'their made-up ask', 'a made-up ask of another account', 'MADEUP-09'];

test('R1e GET /api/worklog — THE LOG: the caller\'s tasks alone, newest last_at first (the key breaks a tie); each its first lines cut at 200 with the flag, its PRs and commits, typed or hooked up — no whole text, no branch, no sha, no other account\'s fact', async () => {
  const world = logWorld();
  const answer = await quiet(() => routeOf(world, ROUTE).GET(send('GET', undefined)));
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.body, { rows: [
    { key: 'MADEUP-02', title: 'MADEUP-02: a made-up task', status: 'building', hookedUp: false, firstAt: '2026-12-02T09:00:00.000Z', lastAt: '2026-12-05T08:00:00.000Z',
      texts: { input: [{ line: LONG.slice(0, 200), cut: true }, { line: 'a second made-up ask', cut: false }], prompt: [{ line: 'a made-up prompt', cut: false }], output: [] }, prs: [], commits: 0 },
    { key: 'MADEUP-03', title: 'MADEUP-03: a made-up task', status: 'reported', hookedUp: false, firstAt: '2026-12-03T09:00:00.000Z', lastAt: '2026-12-05T08:00:00.000Z',
      texts: { input: [], prompt: [], output: [{ line: REPORT, cut: false }] }, prs: [], commits: 0 },
    { key: '#4242', title: '#4242: a made-up task', status: 'pr_open', hookedUp: true, firstAt: '2026-12-04T09:00:00.000Z', lastAt: '2026-12-04T18:00:00.000Z',
      texts: { input: [{ line: 'a made-up ask from a hookup', cut: false }], prompt: [], output: [] }, prs: [4242], commits: 2 },
    { key: 'MADEUP-01', title: 'MADEUP-01: a made-up task', status: 'asked', hookedUp: false, firstAt: '2026-12-01T09:00:00.000Z', lastAt: '2026-12-01T09:00:00.000Z',
      texts: { input: [], prompt: [], output: [] }, prs: [], commits: 0 },
  ] });
  holdsNoText(answer.body, HIDDEN);
  assert.deepEqual(world.calls, [...GATE, 'work_log_tasks.findMany']);
  assert.deepEqual([...new Set(world.wheres.map((w) => w.call))], ['work_log_tasks.findMany', 'work_log_tasks.findMany → events']);
  scoped(world);
  // An empty log is an empty list — the table says so in its own words.
  const empty = worldOf();
  assert.deepEqual(await quiet(() => routeOf(empty, ROUTE).GET(send('GET', undefined))), { status: 200, body: { rows: [] } });
  // A fault: the fixed line, the fault by its name alone.
  const faulted = logWorld();
  faulted.fault = { call: 'work_log_tasks.findMany', nth: 1, error: new Error(`made-up: ${REPORT}`) };
  const failed = await quiet(() => routeOf(faulted, ROUTE).GET(send('GET', undefined)));
  assert.deepEqual([failed.status, failed.body], [500, { error: 'Failed to read the work log', label: 'Work log GET' }]);
  holdsNoText([failed, summarizeError(failed.thrown)], [REPORT]);
});

test('R1f GET /api/worklog/[key] — ONE TASK\'S TEXTS, WHOLE: by column, in time order, each with its instant — the three text kinds alone; a key of no shape, never logged, or another account\'s: the same defensive 404', async () => {
  const world = logWorld();
  const route = routeOf(world, TASK_ROUTE);
  const two = await quiet(() => route.GET(send('GET', undefined), keyed('MADEUP-02')));
  assert.deepEqual(two, { status: 200, body: { key: 'MADEUP-02', texts: {
    input: [{ at: '2026-12-02T09:00:00.000Z', text: `${LONG}\n${SECOND}` }, { at: '2026-12-02T09:00:00.000Z', text: 'a second made-up ask' }],
    prompt: [{ at: '2026-12-05T08:00:00.000Z', text: `\n\n  a made-up prompt  \n${SECOND}` }],
    output: [],
  } } });
  const pr = await quiet(() => route.GET(send('GET', undefined), keyed('#4242')));
  assert.deepEqual(pr, { status: 200, body: { key: '#4242', texts: { input: [{ at: '2026-12-04T09:00:00.000Z', text: 'a made-up ask from a hookup' }], prompt: [], output: [] } } });
  holdsNoText(pr.body, ['a made-up commit message', 'a made-up PR title', SHA_A, 'claude/made-up-branch']);
  const events = world.wheres.filter((w) => w.call.endsWith('→ events')).map((w) => w.where);
  assert.deepEqual(events, [{ user_id: CALLER.id, kind: { in: ['ask', 'prompt', 'report'] } }, { user_id: CALLER.id, kind: { in: ['ask', 'prompt', 'report'] } }]);
  scoped(world);
  const one = await quiet(() => route.GET(send('GET', undefined), keyed('MADEUP-01')));
  assert.deepEqual(one.body, { key: 'MADEUP-01', texts: { input: [], prompt: [], output: [] } }, 'another account\'s fact on the task is not read');
  for (const key of ['MADEUP-09', 'MADEUP-77', 'madeup-01', 'MADEUP', '#0', 'day-2026-12', '../MADEUP-01']) {
    const before = world.calls.length;
    const missing = await quiet(() => route.GET(send('GET', undefined), keyed(key)));
    assert.deepEqual(missing, { status: 404, body: { error: TASK_NOT_FOUND_WORDS } }, key);
    const shaped = ANY_KEY_SHAPE.test(key);
    assert.deepEqual(world.calls.slice(before), shaped ? [...GATE, 'work_log_tasks.findFirst'] : GATE, `${key}: ${shaped ? 'looked up, scoped' : 'no query'}`);
  }
  scoped(world);
});

test('R1g PATCH /api/worklog/[key] — THE STATUS: a typed task\'s is set with last_at, ONE audit row after the write, before and after; the same status writes nothing; a hooked-up task\'s refused 409 in words; another account\'s key, one never logged or of no shape: the defensive 404, nothing written', async () => {
  const world = logWorld();
  const route = routeOf(world, TASK_ROUTE);
  const one = world.tasks.find((t) => t.key === 'MADEUP-01')!;
  const lastBefore = one.last_at.getTime();
  const set = await quiet(() => route.PATCH(send('PATCH', { status: 'building' }), keyed('MADEUP-01')));
  assert.deepEqual(set, { status: 200, body: { key: 'MADEUP-01', status: 'building', changed: true } });
  assert.deepEqual(world.calls, [...GATE, 'work_log_tasks.findFirst', 'work_log_tasks.update', 'audit']);
  assert.equal(one.status, 'building');
  assert.ok(one.last_at.getTime() > lastBefore, 'last_at moves to now');
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: "Set MADEUP-01's status from Asked to Building" },
    target: { table: 'work_log_tasks', id: one.id },
    payload: { before: { key: 'MADEUP-01', status: 'asked' }, after: { key: 'MADEUP-01', status: 'building' } },
  }]);
  assert.deepEqual(world.wheres.find((w) => w.call === 'work_log_tasks.update')!.where, { id: one.id, user_id: CALLER.id });
  // The same status again: answered, nothing written.
  world.calls = [];
  const same = await quiet(() => route.PATCH(send('PATCH', { status: 'building' }), keyed('MADEUP-01')));
  assert.deepEqual([same, world.calls, world.audits.length], [{ status: 200, body: { key: 'MADEUP-01', status: 'building', changed: false } }, [...GATE, 'work_log_tasks.findFirst'], 1]);
  // Hooked up: GitHub and Claude Code set it.
  world.calls = [];
  const hooked = await quiet(() => route.PATCH(send('PATCH', { status: 'merged' }), keyed('#4242')));
  assert.deepEqual([hooked, world.calls], [{ status: 409, body: { error: HOOKED_UP_STATUS_WORDS, field: 'status' } }, [...GATE, 'work_log_tasks.findFirst']]);
  assert.equal(world.tasks.find((t) => t.key === '#4242')!.status, 'pr_open');
  // Not the caller's, never logged, no shape: the same 404, nothing written.
  for (const key of ['MADEUP-09', 'MADEUP-77', 'not a key']) {
    const missing = await quiet(() => route.PATCH(send('PATCH', { status: 'closed' }), keyed(key)));
    assert.deepEqual(missing, { status: 404, body: { error: TASK_NOT_FOUND_WORDS } }, key);
  }
  assert.equal(world.tasks.find((t) => t.key === 'MADEUP-09')!.status, 'asked');
  assert.equal(world.audits.length, 1, 'one audit row: the one write');
  scoped(world);
  // A fault in the write: the fixed line, nothing audited.
  const faulted = logWorld();
  faulted.fault = { call: 'work_log_tasks.update', nth: 1, error: new Error('made-up fault') };
  const failed = await quiet(() => routeOf(faulted, TASK_ROUTE).PATCH(send('PATCH', { status: 'live' }), keyed('MADEUP-01')));
  assert.deepEqual([failed.status, failed.body, faulted.audits.length], [500, { error: "Failed to set the task's status", label: 'Work log task PATCH' }, 0]);
});

test('R1h POST /api/worklog/[key]/texts — ONE MORE TEXT: a \'hand\' fact exactly as given and the task\'s last_at in ONE transaction, then ONE audit row with no text; the same text in the same column 409 in words — never dropped silently, the race too; another column takes it; another account\'s key, one never logged or of no shape: the defensive 404', async () => {
  const world = logWorld();
  const route = routeOf(world, TEXTS_ROUTE);
  const three = world.tasks.find((t) => t.key === 'MADEUP-03')!;
  const factsBefore = world.facts.length;
  const kept = await quiet(() => route.POST(send('POST', { column: 'prompt', text: PROMPT }), keyed('MADEUP-03')));
  assert.deepEqual(kept, { status: 201, body: { key: 'MADEUP-03', column: 'prompt' } });
  assert.deepEqual(world.calls, [...GATE, '$transaction', 'tx.work_log_tasks.findFirst', 'tx.work_log_events.findFirst', 'tx.work_log_events.create', 'tx.work_log_tasks.update', 'audit']);
  assert.equal(world.facts.length, factsBefore + 1);
  const added = world.facts[world.facts.length - 1];
  assert.deepEqual([added.user_id, added.task_id, added.kind, added.source, added.ref, added.text], [CALLER.id, three.id, 'prompt', 'hand', textRefOf('MADEUP-03', 'prompt', PROMPT), PROMPT]);
  assert.equal(three.last_at.getTime(), added.at.getTime(), 'the task\'s last_at is the text\'s instant');
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: 'Pasted a text into Claude Idea Output Prompt of MADEUP-03' },
    target: { table: 'work_log_events', id: added.id },
    payload: { after: { key: 'MADEUP-03', column: 'prompt', length: Array.from(PROMPT).length, ref: textRefOf('MADEUP-03', 'prompt', PROMPT) } },
  }]);
  holdsNoText(world.audits, [PROMPT]);
  assert.deepEqual(world.wheres.find((w) => w.call === 'tx.work_log_tasks.update')!.where, { id: three.id, user_id: CALLER.id });
  // The same text in the same column: 409 in words, nothing kept, last_at as it was.
  const lastAt = three.last_at.getTime();
  const again = await quiet(() => route.POST(send('POST', { column: 'prompt', text: PROMPT }), keyed('MADEUP-03')));
  assert.deepEqual(again, { status: 409, body: { error: TEXT_KEPT_WORDS, field: 'prompt' } });
  assert.deepEqual([world.facts.length, world.audits.length, three.last_at.getTime()], [factsBefore + 1, 1, lastAt]);
  // The same text in another column is another fact.
  const elsewhere = await quiet(() => route.POST(send('POST', { column: 'output', text: PROMPT }), keyed('MADEUP-03')));
  assert.deepEqual(elsewhere, { status: 201, body: { key: 'MADEUP-03', column: 'output' } });
  // A hooked-up row takes a paste too — a hand fact; it stays hooked up.
  assert.equal((await quiet(() => route.POST(send('POST', { column: 'input', text: IDEA }), keyed('#4242')))).status, 201);
  assert.equal(isHookedUp(world.facts.filter((f) => f.task_id === 'task-made-up-#4242')), true);
  // Not the caller's, never logged, no shape: the same 404, nothing kept.
  for (const key of ['MADEUP-09', 'MADEUP-77', 'madeup-09']) {
    const count = world.facts.length;
    const missing = await quiet(() => route.POST(send('POST', { column: 'input', text: IDEA }), keyed(key)));
    assert.deepEqual([missing, world.facts.length], [{ status: 404, body: { error: TASK_NOT_FOUND_WORDS } }, count], key);
  }
  assert.equal(world.audits.length, 3, 'one audit row a text kept');
  scoped(world);
  // The race — the same text lands between the look and the write: the unique ref refuses it, 409 in the same words; nothing of ours kept.
  const raced = logWorld();
  const racedThree = raced.tasks.find((t) => t.key === 'MADEUP-03')!;
  raced.race = {
    call: 'tx.work_log_events.create',
    run: (w) => {
      const f: StandInFact = { id: 'fact-made-up-raced', user_id: CALLER.id, task_id: racedThree.id, kind: 'report', at: new Date('2026-12-07T09:00:00.000Z'), source: 'hand', ref: textRefOf('MADEUP-03', 'report', IDEA), text: IDEA, pr_number: null, sha: null, branch: null, created_at: new Date('2026-12-07T09:00:00.000Z') };
      w.facts.push(f);
      w.elsewhere.facts.push(f);
    },
  };
  const lastRaced = racedThree.last_at.getTime();
  const lost = await quiet(() => routeOf(raced, TEXTS_ROUTE).POST(send('POST', { column: 'output', text: IDEA }), keyed('MADEUP-03')));
  assert.deepEqual(lost, { status: 409, body: { error: TEXT_KEPT_WORDS, field: 'output' } });
  assert.deepEqual([raced.facts.filter((f) => f.text === IDEA).map((f) => f.id), raced.audits.length, raced.tasks.find((t) => t.key === 'MADEUP-03')!.last_at.getTime()], [['fact-made-up-raced'], 0, lastRaced]);
  // A fault: rolled back, the fixed line, no text told.
  const faulted = logWorld();
  faulted.fault = { call: 'tx.work_log_tasks.update', nth: 1, error: new Error(`made-up: ${IDEA}`) };
  const count = faulted.facts.length;
  const failed = await quiet(() => routeOf(faulted, TEXTS_ROUTE).POST(send('POST', { column: 'input', text: IDEA }), keyed('MADEUP-03')));
  assert.deepEqual([failed.status, failed.body, faulted.facts.length, faulted.audits.length], [500, { error: 'Failed to keep the text', label: 'Work log text POST' }, count, 0]);
  holdsNoText([failed, summarizeError(failed.thrown)], [IDEA]);
});

// ─── M1 THE MIGRATION ───────────────────────────────────────────────────────

test('M1 THE MIGRATION: one file, one statement — work_log_events_source_known dropped and added with \'hand\' in ONE ALTER TABLE, nothing else; its header says why and that it is authored, not applied; 01a\'s file unchanged to the byte; the schema\'s one doc line names the four sources', () => {
  assert.deepEqual(readdirSync(at(MIGRATION_DIR)), ['migration.sql']);
  assert.ok(MIGRATION_NAME > MIGRATION_01A_NAME, 'it applies after 01a\'s');
  assert.equal(
    code(MIGRATION).replace(/\s+/g, ' ').trim(),
    'ALTER TABLE "work_log_events" DROP CONSTRAINT "work_log_events_source_known", ADD CONSTRAINT "work_log_events_source_known" CHECK ("source" IN (\'github\', \'claude\', \'import\', \'hand\'));',
  );
  const list = /CHECK \("source" IN \(([^)]*)\)\)/.exec(code(MIGRATION));
  assert.ok(list !== null);
  assert.deepEqual(list[1].split(',').map((s) => s.trim().replace(/^'|'$/g, '')), [...SOURCES], 'the CHECK is the rules\' four');
  const header = comments(MIGRATION);
  for (const phrase of ['WORKLOG-01b (Alex, 2026-12-22)', "'hand'   a fact typed or pasted in by the account itself", 'ONE statement', 'is never edited', 'VARCHAR(8)', 'NO ROW CHANGES', 'AUTHORED, NOT APPLIED']) {
    assert.ok(header.includes(phrase), `the header says: ${phrase}`);
  }
  // Whole-file equalities, through the one reader: the two halves rejoined are the file (sourceText.ts rejoin).
  assert.equal(sha256(rejoin(code(MIGRATION), comments(MIGRATION))), '19d05bd08bff6383f36331c2cd1e99e9d1c65de0568bc70691d6dd0621c27f2c', 'its own bytes: never edited once applied');
  assert.equal(sha256(rejoin(code(MIGRATION_01A), comments(MIGRATION_01A))), '3ed8dcd62d2df63c3761af2e043d91c0a0a6e9996b60f9a642190430926840f5', '01a\'s file is never edited');
  assert.match(code(MIGRATION_01A), /CONSTRAINT "work_log_events_source_known" CHECK \("source" IN \('github', 'claude', 'import'\)\)/);
  // The schema: the doc line over work_log_events.source names the four — the column itself as 01a made it. The column read
  // in the code half, its doc line in the comment half at the line above (the halves keep every line where it stands).
  const schemaCode = code(SCHEMA).split('\n');
  const schemaDocs = comments(SCHEMA).split('\n');
  const model = schemaCode.indexOf('model work_log_events {');
  const close = schemaCode.findIndex((l, i) => i > model && l === '}');
  assert.ok(model > 0 && close > model, 'the model work_log_events');
  const column = schemaCode.findIndex((l, i) => i > model && i < close && /^ {2}source +String +@db\.VarChar\(8\)$/.test(l));
  assert.ok(column > model, 'work_log_events.source is VARCHAR(8)');
  assert.equal(schemaCode[column - 1].trim(), '', 'the line above is a doc line alone');
  assert.equal(schemaDocs[column - 1], "  /// 'github' | 'claude' | 'import' | 'hand' (CHECK) — WORKLOG-01b (Alex, 2026-12-22): 'hand', a fact typed or pasted in by the account itself (20261222020000_worklog_01b_hand).");
});

// ─── W1 THE WORDS ───────────────────────────────────────────────────────────

test('W1 THE WORDS: the title, the eight heads in order, the nine statuses in the migration\'s order, the chips, the states, the refusals, the cells and the audit words — each exactly; the words file is pure (the table\'s words and the time zone alone) and the table reads the rules\' types alone', () => {
  assert.equal(WORKLOG_TITLE, 'Work log');
  assert.deepEqual(WORKLOG_COLUMNS.map((c) => [c.key, c.label]), [
    ['start', 'Start Date'], ['end', 'End Date'], ['name', 'Task Name'], ['input', 'Claude Idea Input'], ['prompt', 'Claude Idea Output Prompt'], ['output', 'CC Output'], ['commits', 'GitHub Commits'], ['status', 'Status'],
  ]);
  assert.deepEqual(TEXT_COLUMNS, ['input', 'prompt', 'output']);
  assert.deepEqual([isTextColumn('input'), isTextColumn('name'), isTextColumn(1), isTextColumn('constructor')], [true, false, false, false]);
  assert.deepEqual(WORKLOG_COLUMNS.map((c) => columnWords(c.key)), WORKLOG_COLUMNS.map((c) => c.label));
  assert.throws(() => columnWords('made-up'), /^Error: worklogWords: no column "made-up"$/);
  assert.deepEqual(WORK_STATUS_WORDS, { asked: 'Asked', prompt_handed: 'Prompt handed', building: 'Building', stopped: 'Stopped', reported: 'Reported', pr_open: 'PR open', merged: 'Merged', live: 'Live', closed: 'Closed' });
  const check = /CONSTRAINT "work_log_tasks_status_known" CHECK \("status" IN \(([^)]*)\)\)/.exec(code(MIGRATION_01A));
  assert.ok(check !== null);
  assert.deepEqual(WORK_STATUSES, check[1].split(',').map((s) => s.trim().replace(/^'|'$/g, '')), 'the nine, in the migration\'s order');
  assert.deepEqual([isWorkStatus('live'), isWorkStatus('constructor'), isWorkStatus('__proto__'), isWorkStatus(null)], [true, false, false, false]);
  assert.equal(FIRST_STATUS, 'asked');
  assert.equal(statusWords('pr_open'), 'PR open');
  assert.throws(() => statusWords('constructor'), /^Error: worklogWords: no status "constructor"$/);
  assert.deepEqual(
    [ADD_TASK_WORDS, SAVE_TASK_WORDS, CANCEL_WORDS, SAVE_WORDS, EMPTY_LOG_WORDS, READING_WORDS, UNREADABLE_WORDS, TEXTS_READING_WORDS, TEXTS_UNREADABLE_WORDS, SAVING_WORDS, WRITE_FAILED_WORDS, NO_TEXT_WORDS],
    ['+ task', 'save the task', 'cancel', 'save', 'Nothing logged yet.', 'Reading your work log…', 'Your work log could not be read — nothing is shown in its place. Reload the page to try again.', 'Reading the texts…', "This row's texts could not be read.", 'saving…', 'Not saved — the work log did not answer. Try again.', 'No text yet.'],
  );
  assert.deepEqual(
    [NAME_KEY_WORDS, KEY_TOO_LONG_WORDS, NAME_TOO_LONG_WORDS, keyTakenWords('MADEUP-01'), TEXT_KEPT_WORDS, HOOKED_UP_STATUS_WORDS, STATUS_UNKNOWN_WORDS, COLUMN_UNKNOWN_WORDS, BODY_TOO_LARGE_WORDS, TASK_NOT_FOUND_WORDS, unknownFieldWords('user_id')],
    ['Start the task name with its key, like PLAN-01: …', 'A task key is at most 48 characters', 'A task name is at most 500 characters', 'MADEUP-01 is already in your log — open its row to paste more', 'That text is already in this row', "GitHub and Claude Code set this row's status", 'Pick a status from the list', 'Pick a column: Claude Idea Input, Claude Idea Output Prompt or CC Output', 'The request is over 1 MiB', 'No such task in your log', 'user_id is not a field here'],
  );
  assert.deepEqual(TEXT_COLUMNS.map((c) => [textNotWordsWords(c), textBlankWords(c), textTooLongWords(c)]), [
    ['Claude Idea Input must be words', 'Claude Idea Input is blank', 'Claude Idea Input is over 100,000 characters'],
    ['Claude Idea Output Prompt must be words', 'Claude Idea Output Prompt is blank', 'Claude Idea Output Prompt is over 100,000 characters'],
    ['CC Output must be words', 'CC Output is blank', 'CC Output is over 100,000 characters'],
  ]);
  // The cells.
  assert.equal(BLANK, '—');
  assert.deepEqual([commitsCellWords([], 0), commitsCellWords([], 1), commitsCellWords([], 3), commitsCellWords([7], 0), commitsCellWords([7, 12], 2)], ['—', '1 commit', '3 commits', '#7', '#7 · #12 · 2 commits']);
  const late = '2026-12-21T23:30:00.000Z';
  assert.deepEqual([dayWords(late, 'UTC'), dayWords(late, 'Asia/Tokyo'), dayWords(late, 'America/Los_Angeles')], ['2026-12-21', '2026-12-22', '2026-12-21'], 'a day in the viewer\'s own zone');
  assert.deepEqual([instantWords(late, 'UTC'), instantWords(late, 'Asia/Tokyo')], ['2026-12-21 23:30', '2026-12-22 08:30']);
  assert.deepEqual([lengthWords(0), lengthWords(1), lengthWords(2), lengthWords(100_000)], ['0 characters', '1 character', '2 characters', '100,000 characters']);
  // The audit words — a key, a column, a status; never a text.
  assert.deepEqual([loggedWords('MADEUP-01'), pastedWords('MADEUP-01', 'output'), statusSetWords('MADEUP-01', 'asked', 'pr_open')], ['Logged MADEUP-01 by hand', 'Pasted a text into CC Output of MADEUP-01', "Set MADEUP-01's status from Asked to PR open"]);
  // What each file reads.
  const importsOf = (file: string): string[] => [...code(file).matchAll(/^import\s+(type\s+)?[^;]*?\sfrom\s+'([^']+)';/gm)].map((m) => `${m[1] === undefined ? '' : 'type '}${m[2]}`);
  assert.deepEqual(importsOf(WORDS), ['@/lib/table/words', '@/lib/time']);
  assert.deepEqual(importsOf(RULES), ['crypto', '@/lib/operations/stopRecord', './worklogWords']);
  const tableImports = importsOf(TABLE);
  assert.ok(tableImports.includes('type @/lib/worklog/worklog') && !tableImports.includes('@/lib/worklog/worklog'), 'the table reads the rules\' types alone — no hash, no body reader in the browser');
  assert.ok(tableImports.includes('@/lib/worklog/worklogWords'));
});

// ─── T1 THE TABLE, RENDERED ─────────────────────────────────────────────────

const NOOP = (): void => undefined;
const VIEW: WorkLogViewProps = {
  read: { kind: 'read', rows: [] }, zone: 'UTC', filters: NO_WORKLOG_FILTERS, onFilters: NOOP, sort: null, onSort: NOOP, openFilter: null, onOpenFilter: NOOP,
  adding: false, onToggleAdding: NOOP, blank: EMPTY_BLANK, onBlank: NOOP, blankRefused: null, blankSaving: false, onSaveBlank: NOOP, onCancelBlank: NOOP,
  opened: null, onOpenCell: NOOP, texts: null, draft: '', onDraft: NOOP, draftRefused: null, draftSaving: false, onSaveDraft: NOOP, onCloseCell: NOOP,
  picks: new Map(), rowRefused: new Map(), onPickStatus: NOOP, connecting: false, onToggleConnecting: NOOP, github: { hookup: { kind: 'reading' }, origin: null, secret: { kind: 'dots' }, onShow: NOOP, onHide: NOOP, copy: null, onCopyAddress: NOOP, onCopySecret: NOOP, asking: false, onAsk: NOOP, onKeep: NOOP, onRenew: NOOP, renewing: false, renewRefused: null }, // WORKLOG-01c (2026-12-22): re-pointed — the view gained "connect GitHub" and its panel's props, the panel closed here (PINS-01: this step's own panel is drawn in worklog01c.test.ts)
  loadingPast: false, onToggleLoadingPast: NOOP, past: { said: { kind: 'none' }, onChoose: NOOP, onLoad: NOOP, copied: null, onCopy: NOOP }, // WORKLOG-01e (2026-12-24): re-pointed — the view gained three props, "load the past": whether its panel is open, its toggle and the panel's own; closed here.
};
const drawn = (over: Partial<WorkLogViewProps>): string => renderToStaticMarkup(React.createElement(WorkLogView, { ...VIEW, ...over }));
const escaped = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TYPED: WorkLogRow = {
  key: 'MADEUP-01', title: 'MADEUP-01: a made-up task & its name', status: 'building', hookedUp: false, firstAt: '2026-12-20T23:30:00.000Z', lastAt: '2026-12-21T09:30:00.000Z',
  texts: { input: [{ line: 'a made-up idea', cut: false }, { line: 'a second made-up idea', cut: false }], prompt: [{ line: 'p'.repeat(200), cut: true }], output: [] }, prs: [], commits: 0,
};
const HOOKED: WorkLogRow = {
  key: '#4242', title: 'a made-up PR title', status: 'merged', hookedUp: true, firstAt: '2026-12-18T09:00:00.000Z', lastAt: '2026-12-19T09:00:00.000Z',
  texts: { input: [], prompt: [], output: [{ line: 'a made-up report', cut: false }] }, prs: [4242], commits: 3,
};
const rowsIn = (html: string): string[] => [...html.matchAll(/data-worklog-row="([^"]+)"/g)].map((m) => m[1]);
const cellOf = (html: string, key: string, column: string): string => {
  const row = new RegExp(`<tr [^>]*data-worklog-row="${key.replace(/[#]/g, '\\$&')}"[^>]*>([\\s\\S]*?)</tr>`).exec(html);
  assert.ok(row !== null, `row ${key}`);
  const td = new RegExp(`<td [^>]*data-worklog-cell="${column}"[^>]*>[\\s\\S]*?</td>`).exec(row[1]);
  assert.ok(td !== null, `${key} ${column}`);
  return td[0];
};

test('T1 THE TABLE, RENDERED: "Work log" in the Time sheet\'s idiom — the eight heads in order, each a sort and a filter; the class in data-worklog- with the four text cells cut to one line, the whole line in the title; the blank row under "+ task"; a typed row\'s status a select, a hooked-up row\'s words; the opened cell; the reading, unreadable and empty words; no band, no foot, no TOTAL', () => {
  // THE CLASS: the Time sheet's rules in data-worklog-, no 96rem floor; the four text cells cut to one line at 16rem.
  const parts = WORKLOG_TABLE_CLASS.split(' ');
  assert.equal(new Set(parts).size, parts.length, 'no rule twice');
  assert.ok(!WORKLOG_TABLE_CLASS.includes('data-ledger-') && !WORKLOG_TABLE_CLASS.includes('min-w-[96rem]'));
  for (const attribute of WORKLOG_TABLE_CLASS.match(/data-[a-z-]+/g) ?? []) assert.ok(attribute.startsWith('data-worklog-'), attribute);
  const cuts = parts.filter((p) => p.startsWith('[&_td[data-worklog-cell='));
  assert.deepEqual(cuts, ['name', 'input', 'prompt', 'output'].flatMap((c) => [`[&_td[data-worklog-cell=${c}]]:max-w-[16rem]`, `[&_td[data-worklog-cell=${c}]]:truncate`]));
  assert.ok(parts.includes('[&_td[data-worklog-cell]]:whitespace-nowrap'), 'every cell one line');
  // A read log: the heads, the rows in the order read, each cell's words.
  const html = drawn({ read: { kind: 'read', rows: [TYPED, HOOKED] } });
  assert.ok(html.includes(`<table class="w-full ${escaped(WORKLOG_TABLE_CLASS)} border-collapse text-xs" data-worklog-table="true">`));
  assert.deepEqual([...html.matchAll(/data-worklog-sort="([a-z]+)">([^<]+)<\/button>/g)].map((m) => [m[1], m[2]]), WORKLOG_COLUMNS.map((c) => [c.key, c.label]));
  assert.deepEqual([...html.matchAll(/data-worklog-filter="([a-z]+)"/g)].map((m) => m[1]), WORKLOG_COLUMNS.map((c) => c.key));
  assert.match(html, /<h2 class="[^"]*" data-worklog-title="true">Work log<\/h2><button type="button" class="[^"]*" aria-pressed="false" data-worklog-add="true">\+ task<\/button>/);
  assert.deepEqual(rowsIn(html), ['MADEUP-01', '#4242'], 'newest first, as read');
  assert.match(html, /<tr class="border-t border-border" data-worklog-row="MADEUP-01">/);
  assert.match(html, /<tr class="border-t border-border" data-worklog-row="#4242" data-worklog-hooked-up="">/);
  assert.match(cellOf(html, 'MADEUP-01', 'start'), />2026-12-20<\/td>$/);
  assert.match(cellOf(html, 'MADEUP-01', 'end'), />2026-12-21<\/td>$/);
  assert.match(cellOf(html, 'MADEUP-01', 'name'), /title="MADEUP-01: a made-up task &amp; its name">MADEUP-01: a made-up task &amp; its name<\/td>$/);
  assert.match(cellOf(html, 'MADEUP-01', 'input'), /title="a made-up idea · a second made-up idea">a made-up idea · a second made-up idea<\/td>$/);
  assert.match(cellOf(html, 'MADEUP-01', 'prompt'), new RegExp(`title="${'p'.repeat(200)}…">${'p'.repeat(200)}…</td>$`), 'a cut line ends in an ellipsis');
  assert.match(cellOf(html, 'MADEUP-01', 'output'), /class="[^"]*text-text-faint"[^>]*>—<\/td>$/);
  assert.ok(!/title=/.test(cellOf(html, 'MADEUP-01', 'output')), 'a blank cell has no title');
  assert.match(cellOf(html, 'MADEUP-01', 'commits'), />—<\/td>$/, 'GitHub Commits — until 01c fills it');
  assert.match(cellOf(html, '#4242', 'commits'), />#4242 · 3 commits<\/td>$/);
  assert.match(cellOf(html, '#4242', 'output'), /title="a made-up report">a made-up report<\/td>$/);
  // Status: a typed row's a select of the nine, its own selected; a hooked-up row's words.
  const typedStatus = cellOf(html, 'MADEUP-01', 'status');
  assert.match(typedStatus, /<select class="[^"]*" aria-label="Status" data-worklog-status-pick="true">/);
  assert.deepEqual([...typedStatus.matchAll(/<option value="([a-z_]+)"( selected="")?>([^<]+)<\/option>/g)].map((m) => [m[1], m[2] !== undefined, m[3]]), WORK_STATUSES.map((s) => [s, s === 'building', WORK_STATUS_WORDS[s]]));
  assert.match(cellOf(html, '#4242', 'status'), /<span data-worklog-status-words="true">Merged<\/span><\/td>$/);
  assert.ok(!cellOf(html, '#4242', 'status').includes('<select'));
  // A pick being written: the select shows it, disabled; a refusal under it, by its field.
  const picking = drawn({ read: { kind: 'read', rows: [TYPED] }, picks: new Map([['MADEUP-01', 'closed']]), rowRefused: new Map([['MADEUP-01', { field: 'status', words: HOOKED_UP_STATUS_WORDS }]]) });
  assert.match(cellOf(picking, 'MADEUP-01', 'status'), /<select class="[^"]*" disabled="" aria-label="Status" data-worklog-status-pick="true">/);
  assert.match(cellOf(picking, 'MADEUP-01', 'status'), /<option value="closed" selected="">Closed<\/option>/);
  assert.match(cellOf(picking, 'MADEUP-01', 'status'), /data-worklog-row-refused="true" data-worklog-refused-field="status">GitHub and Claude Code set this row&#x27;s status<\/span>/);
  // No band, no foot, no TOTAL; the CSV is the cells' words, a blank ''.
  assert.ok(!html.includes('<tfoot') && !/ data-worklog-bands?="/.test(html) && !html.includes('TOTAL'), 'no band row, no foot, no TOTAL');
  assert.equal(tableCsv(WORKLOG_TABLE_COLUMNS, linesOf([TYPED, HOOKED], 'UTC')), [
    'Start Date,End Date,Task Name,Claude Idea Input,Claude Idea Output Prompt,CC Output,GitHub Commits,Status',
    `2026-12-20,2026-12-21,MADEUP-01: a made-up task & its name,a made-up idea · a second made-up idea,${'p'.repeat(200)}…,,,Building`,
    '2026-12-18,2026-12-19,a made-up PR title,,,a made-up report,#4242 · 3 commits,Merged',
    '',
  ].join('\r\n'));
  // The days in the viewer's own zone: the same instant is the 21st in Tokyo.
  assert.match(cellOf(drawn({ read: { kind: 'read', rows: [TYPED] }, zone: 'Asia/Tokyo' }), 'MADEUP-01', 'start'), />2026-12-21<\/td>$/);
  // A sort by Status runs the lifecycle's order, both ways.
  assert.deepEqual(rowsIn(drawn({ read: { kind: 'read', rows: [HOOKED, TYPED] }, sort: { column: 'status', direction: 'asc' } })), ['MADEUP-01', '#4242']);
  assert.deepEqual(rowsIn(drawn({ read: { kind: 'read', rows: [TYPED, HOOKED] }, sort: { column: 'status', direction: 'desc' } })), ['#4242', 'MADEUP-01']);
  assert.deepEqual([textCellWords(TYPED, 'input'), textCellWords(TYPED, 'prompt'), textCellWords(TYPED, 'output')], ['a made-up idea · a second made-up idea', `${'p'.repeat(200)}…`, '—']);
});

test('T1 THE BLANK ROW AND THE OPENED CELL, RENDERED: "+ task" pressed opens the blank row first, in the Time sheet\'s tint — a name box, three text boxes, the nine statuses Asked first, — under the dates and the commits; "save the task" and "cancel", saving and a refusal by its field; a saved text cell opens under its row: the column\'s name, its texts whole with their instants and lengths, a box, "save" and "cancel"', () => {
  const adding = drawn({ read: { kind: 'read', rows: [TYPED] }, adding: true });
  assert.match(adding, /aria-pressed="true" data-worklog-add="true">\+ task<\/button>/);
  assert.ok(adding.indexOf('data-worklog-blank-row') < adding.indexOf('data-worklog-row="MADEUP-01"'), 'the blank row comes first');
  assert.match(adding, new RegExp(`<tr class="border-t border-border ${ROW_TINT}" data-worklog-blank-row="true">`));
  assert.equal(ROW_TINT, 'bg-amber-50');
  assert.deepEqual([...adding.matchAll(/data-worklog-blank-cell="([a-z]+)"/g)].map((m) => m[1]), WORKLOG_COLUMNS.map((c) => c.key));
  const blankCell = (key: string): string => new RegExp(`<td [^>]*data-worklog-blank-cell="${key}">([\\s\\S]*?)</td>`).exec(adding)![1];
  for (const key of ['start', 'end', 'commits']) assert.equal(blankCell(key), '<span class="text-text-faint">—</span>', key);
  assert.match(blankCell('name'), /^<input type="text" class="[^"]*" aria-label="Task Name" data-worklog-box="name" value=""\/>$/);
  for (const c of TEXT_COLUMNS) assert.match(blankCell(c), new RegExp(`^<textarea rows="1" class="[^"]*" aria-label="${columnWords(c)}" data-worklog-box="${c}"></textarea>$`));
  assert.deepEqual([...blankCell('status').matchAll(/<option value="([a-z_]+)"( selected="")?>/g)].map((m) => [m[1], m[2] !== undefined]), WORK_STATUSES.map((s) => [s, s === 'asked']));
  assert.match(adding, /data-worklog-blank-save="true">save the task<\/button><button type="button" class="[^"]*" data-worklog-blank-cancel="true">cancel<\/button><\/div>/);
  // Typed in, saving, refused.
  const typed = drawn({ read: { kind: 'read', rows: [] }, adding: true, blank: { name: 'MADEUP-02: typed', input: 'pasted\nidea', prompt: '', output: '', status: 'reported' }, blankSaving: true, blankRefused: { field: 'name', words: keyTakenWords('MADEUP-02') } });
  assert.ok(typed.includes('data-worklog-table="true"'), 'the table stands for the blank row with no row logged');
  assert.ok(typed.includes('data-worklog-empty'), 'the log is read and empty: its words stay while the blank row is open');
  assert.match(typed, /data-worklog-box="name" value="MADEUP-02: typed"\/>/);
  assert.match(typed, /data-worklog-box="input">pasted\nidea<\/textarea>/);
  assert.match(typed, /<option value="reported" selected="">Reported<\/option>/);
  assert.match(typed, /disabled="" aria-busy="true" data-worklog-blank-save="true">save the task<\/button>/);
  assert.match(typed, /data-worklog-blank-saving="true">saving…<\/span>/);
  assert.match(typed, /data-worklog-blank-refused="true" data-worklog-refused-field="name">MADEUP-02 is already in your log — open its row to paste more<\/span>/);
  const unanswered = drawn({ adding: true, blankRefused: { field: undefined, words: WRITE_FAILED_WORDS } });
  assert.match(unanswered, /<span class="text-brand-red" data-worklog-blank-refused="true">Not saved — the work log did not answer. Try again.<\/span>/);
  // THE OPENED CELL — under its row, the column's name, each text whole with its instant (the zone the row was read in) and its length.
  const texts = { key: 'MADEUP-01', texts: { input: [{ at: '2026-12-20T23:30:00.000Z', text: 'a made-up idea\n  its second line' }, { at: '2026-12-21T09:00:00.000Z', text: '😀 a second made-up idea' }], prompt: [], output: [] } };
  const opened = drawn({ read: { kind: 'read', rows: [TYPED, HOOKED] }, zone: 'Asia/Tokyo', opened: { key: 'MADEUP-01', column: 'input' }, texts: { kind: 'read', texts }, draft: 'more pasted' });
  const typedRowEnd = opened.indexOf('</tr>', opened.indexOf('data-worklog-row="MADEUP-01"'));
  assert.ok(opened.indexOf('data-worklog-opened="input" data-worklog-opened-key="MADEUP-01"') > typedRowEnd && opened.indexOf('data-worklog-opened=') < opened.indexOf('data-worklog-row="#4242"'), 'right under its row');
  assert.match(cellOf(opened, 'MADEUP-01', 'input'), /data-worklog-cell="input" data-worklog-cell-open="" title=/);
  assert.ok(!cellOf(opened, 'MADEUP-01', 'prompt').includes('data-worklog-cell-open'));
  assert.match(opened, /data-worklog-opened-head="true">Claude Idea Input<\/div>/);
  assert.deepEqual([...opened.matchAll(/data-worklog-opened-at="true">([^<]+)<\/div><div class="[^"]*">([^<]+)<\/div>/g)].map((m) => [m[1], m[2]]), [
    ['2026-12-21 08:30 · 32 characters', 'a made-up idea\n  its second line'],
    ['2026-12-21 18:00 · 23 characters', '😀 a second made-up idea'],
  ]);
  assert.match(opened, /<textarea rows="3" class="[^"]*" aria-label="Claude Idea Input" data-worklog-opened-box="true">more pasted<\/textarea>/);
  assert.match(opened, /data-worklog-opened-save="true">save<\/button><button type="button" class="[^"]*" data-worklog-opened-cancel="true">cancel<\/button>/);
  const openedAs = (over: Partial<WorkLogViewProps>): string => drawn({ read: { kind: 'read', rows: [TYPED] }, opened: { key: 'MADEUP-01', column: 'output' }, ...over });
  assert.match(openedAs({ texts: null }), /data-worklog-opened-reading="true">Reading the texts…<\/p>/);
  assert.match(openedAs({ texts: { kind: 'reading' } }), /data-worklog-opened-reading="true">Reading the texts…<\/p>/);
  assert.match(openedAs({ texts: { kind: 'failed', words: null } }), /data-worklog-opened-unreadable="true">This row&#x27;s texts could not be read.<\/p>/);
  assert.match(openedAs({ texts: { kind: 'failed', words: TASK_NOT_FOUND_WORDS } }), /data-worklog-opened-unreadable="true">This row&#x27;s texts could not be read. No such task in your log<\/p>/);
  assert.match(openedAs({ texts: { kind: 'read', texts } }), /data-worklog-opened-head="true">CC Output<\/div><p class="[^"]*" data-worklog-opened-none="true">No text yet.<\/p>/);
  assert.match(openedAs({ texts: { kind: 'read', texts }, draftSaving: true, draftRefused: { field: 'output', words: TEXT_KEPT_WORDS } }), /disabled="" aria-busy="true" data-worklog-opened-save="true">save<\/button>[\s\S]*data-worklog-opened-saving="true">saving…<\/span><span class="text-brand-red" data-worklog-opened-refused="true" data-worklog-refused-field="output">That text is already in this row<\/span>/);
});

test('T1 THE STATES, RENDERED: reading (the log, or the viewer\'s zone, not in yet), unreadable in words, and an empty log "Nothing logged yet." — never an empty table; the page\'s first paint reads', () => {
  for (const over of [{ read: { kind: 'reading' } }, { read: { kind: 'read', rows: [TYPED] }, zone: null }] as Partial<WorkLogViewProps>[]) {
    const html = drawn(over);
    assert.match(html, /<p class="text-xs text-text-muted" data-worklog-reading="true">Reading your work log…<\/p>/);
    assert.ok(!html.includes('data-worklog-table') && !html.includes('data-worklog-empty') && !html.includes('data-worklog-row'));
  }
  assert.match(drawn({ read: { kind: 'failed', words: null } }), /<p class="text-xs text-brand-red" data-worklog-unreadable="true">Your work log could not be read — nothing is shown in its place. Reload the page to try again.<\/p>/);
  assert.match(drawn({ read: { kind: 'failed', words: 'Unauthorized' } }), /data-worklog-unreadable="true">Your work log could not be read — nothing is shown in its place. Reload the page to try again. Unauthorized<\/p>/);
  assert.ok(!drawn({ read: { kind: 'failed', words: null } }).includes('Nothing logged yet.'));
  const empty = drawn({ read: { kind: 'read', rows: [] } });
  assert.match(empty, /<p class="text-xs text-text-muted" data-worklog-empty="true">Nothing logged yet.<\/p>/);
  assert.ok(!empty.includes('data-worklog-table'), 'no table for an empty log');
  assert.match(empty, /data-worklog-csv="true">download CSV<\/button>/);
  assert.match(empty, /disabled="" title="[^"]+" data-worklog-csv="true"/, 'nothing to download');
  // The page's own first paint: the log is reading, the chip is there.
  const first = renderToStaticMarkup(React.createElement(WorkLogTable));
  assert.match(first, /data-worklog-reading="true">Reading your work log…<\/p>/);
  assert.match(first, /aria-pressed="false" data-worklog-add="true">\+ task<\/button>/);
});

// ─── P1 THE PAGE AND THE PUBLIC PAGE ────────────────────────────────────────

test('P1 THE PAGE AND THE PUBLIC PAGE: /tasks draws the opener and, in the Tasks container, the work log — under the three levels since OBJECTIVES-01a (2026-12-24) — THE WORK, the projects list, their providers and the boundary gone; the \'projects\' pillar and its deck are gone, so /modules/projects answers not found; a project task\'s plan line keeps its words and has no link, a routine\'s keeps /tasks', () => {
  const page = code(PAGE);
  assert.equal(page.split('\n')[0], "'use client';");
  assert.deepEqual([...page.matchAll(/^import (\w+|\{[^}]*\}) from '([^']+)';$/gm)].map((m) => [m[1], m[2]]), [
    ['AppLayout', '@/components/ui/AppLayout'], ['ToolOpener', '@/components/shell/ToolOpener'], ['{ navToolByName }', '@/lib/nav'], ['{ TOOL_GATE }', '@/lib/offer'], ['ObjectivesTable', '@/components/worklog/ObjectivesTable'], ['WorkLogTable', '@/components/worklog/WorkLogTable'], // OBJECTIVES-01a (2026-12-24): re-pointed — the three levels' import stands before the work log's
  ]);
  assert.match(page, /<AppLayout page>\s*<ToolOpener tools=\{\[navToolByName\('Tasks', TOOL_GATE\)\]\} \/>\s*<div className="space-y-3" data-tool-page="Tasks">\s*<ObjectivesTable \/>\s*<WorkLogTable \/>\s*<\/div>\s*<\/AppLayout>/); // OBJECTIVES-01a (2026-12-24): re-pointed — the container mounts the three levels, then the work log
  assert.doesNotMatch(page, /SectionE_Work|SectionD_ProjectBacklog|WorkChangesProvider|OperationsEntityProvider|Suspense|useSearchParams/);
  assert.match(comments(PAGE), /WORKLOG-01b \(Alex, 2026-12-22\) — TASKS IS THE WORK LOG, FILLED BY HAND\./);
  // The two-lists law holds it: the container is the three levels and then the work log (OBJECTIVES-01a, 2026-12-24; the work log alone until then), and the sections may not come back unnoticed.
  const law = code(LAW);
  assert.match(law, /const WORK_LOG_MOUNT = '<WorkLogTable \/>';/);
  assert.match(law, /if \(\/SectionE_Work\|SectionD_ProjectBacklog\|WorkChangesProvider\|OperationsEntityProvider\|<Suspense\\b\/\.test\(page\)\) twoListsFail\(/);
  // The public page: no 'projects' pillar, no deck.
  assert.equal(PILLARS.find((p) => p.id === 'projects'), undefined);
  assert.match(comments(PILLARS_FILE), /WORKLOG-01b, Alex, 2026-12-22: 'projects' left, its deck\n\/\/ deleted — \/modules\/projects answers not found/);
  assert.equal(existsSync(at(DECK)), false, 'the deck file is deleted');
  const client = code(MODULE_CLIENT);
  assert.doesNotMatch(client, /ProjectsShowcase|projects:/);
  assert.match(comments(MODULE_CLIENT), /WORKLOG-01b \(Alex, 2026-12-22\): the Projects deck stood here — deleted with its pillar/);
  // The budget drill: a project task's line is its words alone; a routine's keeps /tasks.
  const book: EntityRow = { id: 'ent-made-up', name: 'A made-up book', entity_type: 'sole_prop' };
  const chart: BudgetChartRow[] = [{ entity_id: 'ent-made-up', code: '6300', name: 'Made-up software', account_type: 'expense', balance_type: 'D', is_archived: false }];
  const day = (d: string): Date => new Date(`${d}T00:00:00.000Z`);
  const task: TaskRow = {
    id: 't-made-up', title: 'MADEUP-01 a made-up license', project_id: 'proj-made-up', entity_id: 'ent-made-up', status: 'open', estimated_cost_usd: { toString: () => '42.00' } as TaskRow['estimated_cost_usd'], coa_code: '6300',
    daily_plan_items: [{ plan_date: day('2026-09-24'), calendar_blocks: [{ status: 'scheduled' }] }],
  };
  const routine: RoutineRow = {
    id: 'r-made-up', name: 'A made-up tea', budget_amount: 3, coa_code: '6300', schedule_rrule: 'FREQ=DAILY;BYHOUR=8;BYMINUTE=0;BYSECOND=0', timezone: 'UTC',
    start_date: day('2026-09-24'), end_date: day('2026-09-26'), removed_days: [], steps: [], start_time: null, end_time: null, covers_from: null, covers_to: null, role: 'place',
  };
  const query = parseCellQuery(new URLSearchParams({ book: 'ent-made-up', account: '6300', from: '2026-09-24', to: '2026-09-30', asOf: '2026-09-23' }), '2026-09-23');
  assert.ok(query.ok);
  if (!query.ok) return;
  const supersession = { blocks: [], leftOut: { plannedDaily: 0, plannedNoInstants: 0, plannedOneInstant: 0, segmentsNoInstants: 0, segmentsOneInstant: 0 }, readFrom: '2025-12-30T00:00:00.000Z', readTo: '2027-01-03T00:00:00.000Z', records: [] };
  const cell = budgetCellResponse(query, { book, chart, routines: [routine], tasks: [task], ledger: [], planVendors: [], supersession });
  const bySource = (source: string) => cell.budget.lines.filter((l) => l.source === source);
  assert.deepEqual(bySource('task').map((l) => [l.label, l.href]), [['MADEUP-01 a made-up license', null]], 'a project task\'s line: its words, no link');
  assert.ok(bySource('routine').length > 0 && bySource('routine').every((l) => l.label === 'A made-up tea' && l.href === '/tasks'), 'a routine\'s line keeps /tasks');
  assert.match(code(REPORT_INPUTS), /const href = l\.address\.kind === 'project_task' \? null : '\/tasks';/);
  assert.match(code(BUDGET_REPORT), /\{l\.href === null \? <span data-drill-plan-words=\{l\.source\}>\{l\.label\}<\/span> : <Link href=\{l\.href\} className="underline" data-drill-plan-link=\{l\.source\}>\{l\.label\}<\/Link>\}/);
});

// ─── G1 THE REGISTRY ────────────────────────────────────────────────────────

test('G1 THE REGISTRY: Tasks stays LIVE with its four beats, now each cited in the work log\'s own routes — every cited line holds what it claims; its own table is work_log_tasks, written at the cited line; the customer line is the work log\'s, verbatim; no why; the law passes; law 5 refuses the founder\'s build note and lets the customer\'s own tool be named', () => {
  const row = TOOL_REGISTRY.find((t) => t.name === 'Tasks');
  assert.ok(row !== undefined);
  assert.deepEqual([row.status, row.beats, row.home, row.why, row.links], ['LIVE', { discover: true, decide: true, commit: true, record: true }, '/tasks', undefined, []]);
  assert.deepEqual([row.ownTable, row.ownTableRoute], ['work_log_tasks', 'src/app/api/worklog/route.ts:87 (work_log_tasks.create)']);
  assert.match(lineOf(ROUTE, 87), /^ {8}const task = await tx\.work_log_tasks\.create\(\{$/);
  assert.ok((row.customer ?? '').startsWith('You can log each task as a row — its name, the idea you gave Claude, the prompt it wrote, what Claude Code sent back, and where it stands — typed or pasted in by hand.'), 'the work log\'s sentence first'); // WORKLOG-01c (2026-12-22): re-pointed — this step's sentence stands first; connect GitHub's follows it (worklog01c.test.ts G2 holds the line verbatim)
  // Each cited line holds what the citation says.
  const cited: [string, number, RegExp][] = [
    [ROUTE, 87, /tx\.work_log_tasks\.create\(\{/],
    [ROUTE, 88, /data: \{ user_id: user\.id, key: name\.key, title: name\.title, status: status\.status, first_at: now, last_at: now \}/],
    [ROUTE, 92, /tx\.work_log_events\.create\(\{ data: \{ user_id: user\.id, task_id: task\.id, kind: t\.kind, at: now, source: HAND_SOURCE, ref: t\.ref, text: t\.text \}/],
    [RULES, 89, /^export const TEXT_KIND_OF = \{ input: 'ask', prompt: 'prompt', output: 'report' \}/],
    [TEXTS_ROUTE, 55, /tx\.work_log_events\.create\(\{ data: \{ user_id: user\.id, task_id: task\.id, kind, at: now, source: HAND_SOURCE, ref, text: text\.text \}/],
    [TASK_ROUTE, 71, /prisma\.work_log_tasks\.update\(\{ where: \{ id: task\.id, user_id: user\.id \}, data: \{ status: pick\.status, last_at: new Date\(\) \}/],
    [TASK_ROUTE, 66, /^ {4}const pick = statusPickOf\(task\.events, status\.status\);$/],
    [ROUTE, 41, /^ {4}const tasks = await prisma\.work_log_tasks\.findMany\(\{$/],
    [TASK_ROUTE, 38, /^ {4}return NextResponse\.json\(logTextsOf\(task\.key, task\.events\)\);$/],
  ];
  for (const [file, n, claim] of cited) assert.match(lineOf(file, n), claim, `${file}:${n}`);
  const citation = row.citation ?? '';
  const named = [...citation.matchAll(/(src\/[\w/[\].-]+?\.ts):(\d+)/g)].map((m) => `${m[1]}:${m[2]}`);
  for (const mine of [`${ROUTE}:41`, `${ROUTE}:87`, `${ROUTE}:88`, `${ROUTE}:92`, `${TASK_ROUTE}:38`, `${TEXTS_ROUTE}:55`, `${RULES}:89`]) assert.ok(named.includes(mine), mine); // WORKLOG-01c (2026-12-22): re-pointed — this step's seven stand among the citation's; connect GitHub's lines joined them (worklog01c.test.ts G2)
  assert.ok(citation.includes('[key]/route.ts:71 (PATCH: a typed task\'s status; a hooked-up one refused at :66)'));
  assert.match(comments(REGISTRY), /WORKLOG-01b \(Alex, 2026-12-22\): TASKS IS THE WORK LOG, FILLED BY HAND — LIVE stands/);
  // The laws: the registry's, the own-table law on the Tasks row with the real schema and route, the census unmoved.
  assert.deepEqual(registryLaw({ throwOnFail: false }), []);
  assert.deepEqual(statusCounts(), EXPECTED_STATUS_COUNTS);
  assert.deepEqual(ownTableLaw({ schema: code(SCHEMA), codeOf: (file) => (existsSync(at(file)) ? code(file) : null) }, [row]), []);
  // LAW 5 (scripts/assert-tool-registry.ts), amended (Alex, 2026-12-22): the founder's build note refused, Claude Code named as the customer's own tool.
  const law = code(LAW);
  const customerCheck = /if \((\/[^\n]+?\/i)\.test\(tasksRow\?\.customer \?\? ''\)\) twoListsFail\('the Tasks customer line carries the founder build note/.exec(law);
  const whyCheck = /if \((\/[^\n]+?\/i)\.test\(why\)\) twoListsFail\(`the Tasks registry why carries the founder's build note/.exec(law);
  assert.ok(customerCheck !== null && whyCheck !== null);
  assert.equal(customerCheck[1], '/founder|paid|build pipeline|Claude Code (build|routine)/i');
  assert.equal(whyCheck[1], customerCheck[1]);
  const founderNote = new RegExp('founder|paid|build pipeline|Claude Code (build|routine)', 'i');
  for (const note of ['a paid Claude Code build', 'a Claude Code Routine', 'the founder runs it', 'the build pipeline', 'a Claude Code build']) assert.ok(founderNote.test(note), note);
  assert.ok(!founderNote.test(row.customer ?? ''), 'the customer line names Claude Code as the customer\'s own tool');
  assert.match(comments(LAW), /WORKLOG-01b \(Alex, 2026-12-22\): the work log names Claude Code as the customer's own tool/);
});
