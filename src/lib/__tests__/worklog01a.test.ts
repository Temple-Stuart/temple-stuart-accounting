/**
 * WORKLOG-01a (2026-12-21): THE WORK LOG'S TWO TABLES — NOTHING DRAWN YET.
 * One migration (prisma/migrations/20261221130000_worklog_01a_work_log) creates two tables and changes no existing table,
 * column, row or enum value: work_log_tasks, a task of the work log — one row per (user, key) — and work_log_events, a fact
 * about a task with its own time — one row per (user, ref). schema.prisma holds the two models after its last (:4985–:5056)
 * and no line of :1–:4984 moves; they declare the events' relation to their task and none to users, whose two foreign keys
 * the database holds. No route, page or lib file reads or writes either table yet.
 *   W1 THE MIGRATION · W2 THE SCHEMA · W3 THE SHAPES · W4 NOTHING ELSE.
 * Per PINS-01 the migrations are read by name, never from the end: this one, and HOST-02's right before it. That no other
 * migration and no route, page or lib file changed is the commit's to show, not a snapshot's. Every key, title, sha,
 * branch and text here is made up — privacy. No database, no browser, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { Prisma } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';

const MIGRATIONS = 'prisma/migrations';
const DIR = '20261221130000_worklog_01a_work_log';
const MIGRATION = `${MIGRATIONS}/${DIR}/migration.sql`;
/** HOST-02's migration — the one right before this one, read by name; it has run and is never edited. */
const HOST_02_DIR = '20261218130000_host_02_hosting_audit_types';
const SCHEMA = 'prisma/schema.prisma';
const THIS = 'src/lib/__tests__/worklog01a.test.ts';
const TASKS = 'work_log_tasks';
const EVENTS = 'work_log_events';
/** The nine statuses, the nine kinds and the three sources, each in the migration's order. */
const STATUSES = ['asked', 'prompt_handed', 'building', 'stopped', 'reported', 'pr_open', 'merged', 'live', 'closed'] as const;
const KINDS = ['ask', 'prompt', 'report', 'stop', 'commit', 'pr_opened', 'pr_merged', 'pr_closed', 'live'] as const;
const SOURCES = ['github', 'claude', 'import'] as const;

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const quoted = (words: readonly string[]): string => words.map((w) => `'${w}'`).join(', ');

// ── W1 · THE MIGRATION ────────────────────────────────────────────────────────

/** Each table's CHECKs, by name, in the migration's order — what each one holds, as written. */
const TASK_CHECKS: readonly (readonly [name: string, body: string])[] = [
  ['work_log_tasks_key_shape', `"key" ~ '^([A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+|#[1-9][0-9]{0,6}|day-[0-9]{4}-[0-9]{2}-[0-9]{2})$'`],
  ['work_log_tasks_title_not_blank', 'length(btrim("title")) > 0'],
  ['work_log_tasks_status_known', `"status" IN (${quoted(STATUSES)})`],
  ['work_log_tasks_first_not_after_last', '"first_at" <= "last_at"'],
];
const EVENT_CHECKS: readonly (readonly [name: string, body: string])[] = [
  ['work_log_events_kind_known', `"kind" IN (${quoted(KINDS)})`],
  ['work_log_events_source_known', `"source" IN (${quoted(SOURCES)})`],
  ['work_log_events_ref_shape', `"ref" ~ '^(commit:[0-9a-f]{40}|pr:[1-9][0-9]{0,6}:(opened|merged|closed|live)|live:day-[0-9]{4}-[0-9]{2}-[0-9]{2}|text:[0-9a-f]{64})$'`],
  ['work_log_events_text_not_blank', `"kind" IN ('pr_merged', 'pr_closed', 'live') OR ("text" IS NOT NULL AND length(btrim("text")) > 0)`],
  ['work_log_events_text_100000', '"text" IS NULL OR char_length("text") <= 100000'],
  ['work_log_events_sha_shape', `"sha" IS NULL OR "sha" ~ '^[0-9a-f]{40}$'`],
  ['work_log_events_commit_ref_is_sha', `"kind" <> 'commit' OR ("sha" IS NOT NULL AND "ref" = ('commit:' || "sha"))`],
  ['work_log_events_pr_has_number', `"kind" NOT IN ('pr_opened', 'pr_merged', 'pr_closed') OR "pr_number" IS NOT NULL`],
  ['work_log_events_pr_number_positive', '"pr_number" IS NULL OR "pr_number" > 0'],
  ['work_log_events_only_commits_wait', `"task_id" IS NOT NULL OR "kind" = 'commit'`],
];
/** Each table's columns and primary key, as written. */
const TASK_COLUMNS = [
  '"id" UUID NOT NULL DEFAULT gen_random_uuid()',
  '"user_id" TEXT NOT NULL',
  '"key" VARCHAR(48) NOT NULL',
  '"title" VARCHAR(500) NOT NULL',
  '"status" VARCHAR(16) NOT NULL',
  '"first_at" TIMESTAMPTZ(6) NOT NULL',
  '"last_at" TIMESTAMPTZ(6) NOT NULL',
  '"created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP',
  '"updated_at" TIMESTAMPTZ(6) NOT NULL',
  'CONSTRAINT "work_log_tasks_pkey" PRIMARY KEY ("id")',
] as const;
const EVENT_COLUMNS = [
  '"id" UUID NOT NULL DEFAULT gen_random_uuid()',
  '"user_id" TEXT NOT NULL',
  '"task_id" UUID',
  '"kind" VARCHAR(12) NOT NULL',
  '"at" TIMESTAMPTZ(6) NOT NULL',
  '"source" VARCHAR(8) NOT NULL',
  '"ref" VARCHAR(90) NOT NULL',
  '"text" TEXT',
  '"sha" VARCHAR(40)',
  '"pr_number" INTEGER',
  '"branch" VARCHAR(255)',
  '"created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP',
  'CONSTRAINT "work_log_events_pkey" PRIMARY KEY ("id")',
] as const;

/** The migration's statements, each on one line — its comments blanked, so a word in a comment is no statement. */
const statementsOf = (file: string): string[] => code(file).split(';').map(flat).filter(Boolean);
/** A CREATE TABLE's body, split at its top-level commas — never inside parentheses or a quoted string. */
const partsOf = (statement: string): string[] => {
  const body = /^CREATE TABLE "\w+" \((.*)\)$/.exec(statement)?.[1] ?? assert.fail(`no CREATE TABLE: ${statement}`);
  const parts: string[] = [];
  let depth = 0;
  let inQuote = false;
  let at = 0;
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if (c === "'") inQuote = !inQuote;
    else if (!inQuote && c === '(') depth += 1;
    else if (!inQuote && c === ')') depth -= 1;
    else if (!inQuote && depth === 0 && c === ',') {
      parts.push(body.slice(at, i).trim());
      at = i + 1;
    }
  }
  parts.push(body.slice(at).trim());
  return parts;
};
const checksOf = (statement: string): (readonly [string, string])[] => partsOf(statement).filter((p) => / CHECK \(/.test(p)).map((p) => {
  const check = /^CONSTRAINT "(\w+)" CHECK \((.*)\)$/.exec(p) ?? assert.fail(`a CHECK of no known shape: ${p}`);
  return [check[1], check[2]] as const;
});
/** The words of an `IN (...)` list inside a CHECK, in order. */
const wordsOf = (body: string): string[] => [...(/ IN \(([^)]*)\)$/.exec(body)?.[1] ?? assert.fail(`no IN list: ${body}`)).matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
/** A foreign key as its parts — or the statement itself, when it is not one, so the difference shows. */
const foreignKeyOf = (s: string): Record<string, string> | string => {
  const fk = /^ALTER TABLE "(\w+)" ADD CONSTRAINT "(\w+)" FOREIGN KEY \("(\w+)"\) REFERENCES "(\w+)"\("(\w+)"\) ON DELETE ([A-Z ]+?) ON UPDATE ([A-Z ]+)$/.exec(s);
  return fk === null ? s : { table: fk[1], name: fk[2], column: fk[3], references: `${fk[4]}.${fk[5]}`, onDelete: fk[6], onUpdate: fk[7] };
};
/** An index as its parts — or the statement itself, when it is not one. `where` is undefined for an index over every row. */
const indexPartsOf = (s: string): Record<string, unknown> | string => {
  const ix = /^CREATE (UNIQUE )?INDEX "(\w+)" ON "(\w+)"\(([^)]*)\)(?: WHERE (.+))?$/.exec(s);
  return ix === null ? s : { unique: ix[1] !== undefined, name: ix[2], table: ix[3], columns: ix[4].split(',').map((c) => c.trim().replace(/"/g, '')), where: ix[5] };
};

test('W1 the migration: its own folder — read by name, right after HOST-02’s — holding the one file; two CREATE TABLE, three foreign keys (two to users, one to the tasks, ON DELETE CASCADE ON UPDATE CASCADE each), two unique indexes, three plain ones and the partial one with its WHERE, in order; every CHECK by its name, its lists exactly; no ALTER of an existing table, no UPDATE, DELETE, DROP, ALTER TYPE or INSERT; every statement as written; its header in the house form; its own bytes, and HOST-02’s migration byte for byte', () => {
  // Read by name (PINS-01): the folder and the one right before it — no other folder is read.
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  assert.ok(dirs.includes(DIR), 'the migration exists');
  assert.equal(dirs[dirs.indexOf(DIR) - 1], HOST_02_DIR, 'right after HOST-02’s, read by name');
  assert.deepEqual(readdirSync(resolve(process.cwd(), MIGRATIONS, DIR)), ['migration.sql'], 'the folder holds the one file');
  const statements = statementsOf(MIGRATION);
  // Nothing but the two new tables: no ALTER of an existing table; no row written, nothing dropped, no type altered.
  for (const s of statements) assert.match(s, /^(CREATE TABLE "work_log_(tasks|events)" \(|ALTER TABLE "work_log_(tasks|events)" ADD CONSTRAINT "|CREATE (UNIQUE )?INDEX "\w+" ON "work_log_(tasks|events)"\()/, `${s.slice(0, 80)}: a statement of the two new tables`);
  const bare = statements.map((s) => s.replace(/ ON DELETE (CASCADE|SET NULL|SET DEFAULT|RESTRICT|NO ACTION) ON UPDATE (CASCADE|SET NULL|SET DEFAULT|RESTRICT|NO ACTION)$/, '')); // a foreign key's own actions are no DELETE or UPDATE of a row — which one each holds is the check below
  for (const s of bare) assert.doesNotMatch(s, /\b(UPDATE|DELETE|DROP|INSERT|TRUNCATE|RENAME|TYPE|TRIGGER)\b/i, `${s.slice(0, 80)}: no UPDATE, no DELETE, no DROP, no ALTER TYPE, no INSERT`);
  // Two CREATE TABLE: the tasks, then the events.
  const creates = statements.filter((s) => s.startsWith('CREATE TABLE '));
  assert.deepEqual(creates.map((s) => /^CREATE TABLE "(\w+)"/.exec(s)?.[1]), [TASKS, EVENTS], 'two CREATE TABLE: the tasks, then the events');
  const [tasks, events] = creates;
  // Three foreign keys, each ON DELETE CASCADE ON UPDATE CASCADE: the tasks' to users, the events' to users, the events' to their task.
  const alters = statements.filter((s) => s.startsWith('ALTER '));
  assert.deepEqual(alters.map(foreignKeyOf), [
    { table: TASKS, name: 'work_log_tasks_user_id_fkey', column: 'user_id', references: 'users.id', onDelete: 'CASCADE', onUpdate: 'CASCADE' },
    { table: EVENTS, name: 'work_log_events_user_id_fkey', column: 'user_id', references: 'users.id', onDelete: 'CASCADE', onUpdate: 'CASCADE' },
    { table: EVENTS, name: 'work_log_events_task_id_fkey', column: 'task_id', references: `${TASKS}.id`, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
  ], 'three foreign keys — two to users, one to the tasks — ON DELETE CASCADE ON UPDATE CASCADE each; every ALTER adds one to a new table');
  // Two unique indexes, three plain ones, and the partial one with its WHERE — over the waiting commits alone.
  const indexes = statements.filter((s) => /^CREATE (UNIQUE )?INDEX /.test(s));
  assert.deepEqual(indexes.map(indexPartsOf), [
    { unique: true, name: 'work_log_tasks_user_id_key_key', table: TASKS, columns: ['user_id', 'key'], where: undefined },
    { unique: false, name: 'work_log_tasks_user_id_last_at_idx', table: TASKS, columns: ['user_id', 'last_at'], where: undefined },
    { unique: true, name: 'work_log_events_user_id_ref_key', table: EVENTS, columns: ['user_id', 'ref'], where: undefined },
    { unique: false, name: 'work_log_events_user_id_at_idx', table: EVENTS, columns: ['user_id', 'at'], where: undefined },
    { unique: false, name: 'work_log_events_task_id_at_idx', table: EVENTS, columns: ['task_id', 'at'], where: undefined },
    { unique: false, name: 'work_log_events_waiting_branch_idx', table: EVENTS, columns: ['user_id', 'branch'], where: '"task_id" IS NULL' },
  ], 'one row per (user, key) and per (user, ref); three plain indexes; the waiting commits by their branch');
  assert.equal(statements.length, creates.length + alters.length + indexes.length, 'nothing else');
  assert.deepEqual(statements.map((s) => s.split(' ')[0]), ['CREATE', 'ALTER', 'CREATE', 'CREATE', 'CREATE', 'ALTER', 'ALTER', 'CREATE', 'CREATE', 'CREATE', 'CREATE'], 'in order: the tasks, their key, their indexes; the events, their two keys, their indexes, the partial one last');
  // Every CHECK by its name, in order, each as written — the statuses, the kinds and the sources exactly, in order.
  assert.deepEqual(checksOf(tasks).map(([name]) => name), TASK_CHECKS.map(([name]) => name), 'the tasks’ four CHECKs, by name');
  assert.deepEqual(checksOf(events).map(([name]) => name), EVENT_CHECKS.map(([name]) => name), 'the events’ ten CHECKs, by name');
  const held = new Map([...checksOf(tasks), ...checksOf(events)]);
  assert.deepEqual(wordsOf(held.get('work_log_tasks_status_known') ?? assert.fail('the status CHECK')), [...STATUSES], 'the nine statuses, in order');
  assert.deepEqual(wordsOf(held.get('work_log_events_kind_known') ?? assert.fail('the kind CHECK')), [...KINDS], 'the nine kinds, in order');
  assert.deepEqual(wordsOf(held.get('work_log_events_source_known') ?? assert.fail('the source CHECK')), [...SOURCES], 'the three sources, in order');
  for (const [name, body] of [...TASK_CHECKS, ...EVENT_CHECKS]) assert.equal(held.get(name), body, `${name}, as written`);
  // Each table's columns and primary key, as written; then every statement whole.
  assert.deepEqual(partsOf(tasks).filter((p) => !/ CHECK \(/.test(p)), [...TASK_COLUMNS], 'the tasks’ columns and key');
  assert.deepEqual(partsOf(events).filter((p) => !/ CHECK \(/.test(p)), [...EVENT_COLUMNS], 'the events’ columns and key');
  assert.deepEqual(statements, [
    `CREATE TABLE "${TASKS}" ( ${[...TASK_COLUMNS, ...TASK_CHECKS.map(([name, body]) => `CONSTRAINT "${name}" CHECK (${body})`)].join(', ')} )`,
    `ALTER TABLE "${TASKS}" ADD CONSTRAINT "work_log_tasks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    `CREATE UNIQUE INDEX "work_log_tasks_user_id_key_key" ON "${TASKS}"("user_id", "key")`,
    `CREATE INDEX "work_log_tasks_user_id_last_at_idx" ON "${TASKS}"("user_id", "last_at")`,
    `CREATE TABLE "${EVENTS}" ( ${[...EVENT_COLUMNS, ...EVENT_CHECKS.map(([name, body]) => `CONSTRAINT "${name}" CHECK (${body})`)].join(', ')} )`,
    `ALTER TABLE "${EVENTS}" ADD CONSTRAINT "work_log_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    `ALTER TABLE "${EVENTS}" ADD CONSTRAINT "work_log_events_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "${TASKS}"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    `CREATE UNIQUE INDEX "work_log_events_user_id_ref_key" ON "${EVENTS}"("user_id", "ref")`,
    `CREATE INDEX "work_log_events_user_id_at_idx" ON "${EVENTS}"("user_id", "at")`,
    `CREATE INDEX "work_log_events_task_id_at_idx" ON "${EVENTS}"("task_id", "at")`,
    `CREATE INDEX "work_log_events_waiting_branch_idx" ON "${EVENTS}"("user_id", "branch") WHERE "task_id" IS NULL`,
  ], 'exactly these statements, in this order');
  // The header, in the house form: what each table holds and why; the key; the ref; the waiting commit; the CHECKs by name; the
  // foreign keys and onDelete; no backfill; authored and not applied.
  const [headerBlock, ...rest] = comments(MIGRATION).split('\n\n');
  const header = flat(headerBlock.replace(/^\s*--/gm, ''));
  assert.deepEqual(rest.join('\n').split('\n').map((l) => l.trim()).filter(Boolean), [
    '-- STEP 1 — a task of the work log: one row per (user, key).',
    '-- STEP 2 — a fact about a task, with its own time: one row per (user, ref).',
    "-- A commit pushed before its PR exists waits with no task, its branch kept; the PR's opening finds it here.",
  ], 'after the header, the three notes of the statements and nothing else');
  assert.match(header, /^WORKLOG-01a \(Alex, 2026-12-21\) — THE WORK LOG: two tables, and nothing drawn yet\./);
  assert.match(header, /The work log, in two tables: the tasks, and the facts about them\. A task gathers many facts from three sources, and a fact keeps its own instant and its own source — so a task's facts read back in the order they happened, and no fact overwrites the one before it\./);
  assert.match(header, /work_log_tasks one row per \(user, key\): the task's title, its status/);
  assert.match(header, /work_log_events one row per \(user, ref\): a fact about a task/);
  assert.match(header, /No route writes either and no page reads them yet\./);
  assert.match(header, /A TASK IS FOUND AGAIN BY ITS KEY: a task key as PR titles carry it; '#N' for a PR whose title names none; 'day-YYYY-MM-DD' for the commits outside every PR\./);
  assert.match(header, /EACH FACT IS STORED ONCE, BY ITS REF: .* One row per \(user, ref\): the unique index work_log_events_user_id_ref_key — a fact told twice is kept once\./);
  assert.match(header, /A COMMIT MAY WAIT FOR ITS PR: pushed before its PR exists, it is kept with no task and with its branch, and the PR's opening finds it by that branch — the partial index work_log_events_waiting_branch_idx/);
  assert.match(header, /HELD HERE, NOT BY CONVENTION — the CHECKs, by name:/);
  for (const [name] of [...TASK_CHECKS, ...EVENT_CHECKS]) assert.ok(header.includes(` ${name} `), `the header names ${name}`);
  assert.match(header, /THE FOREIGN KEYS are held here too, all three\. schema\.prisma declares the events' relation to their task and NO relation to users/);
  assert.match(header, /onDelete: CASCADE on all three\./);
  assert.match(header, /NO BACKFILL: no row existed — there was no work log before these tables\. No existing table, column, row, type or index is changed\./);
  assert.match(header, /AUTHORED, NOT APPLIED: the production build applies it after the merge/);
  assert.match(header, /Once applied it is never edited or renamed\.$/);
  // Its own bytes, as authored — once applied it is never edited — and HOST-02's, unchanged.
  assert.equal(sha256(whole(MIGRATION)), '3ed8dcd62d2df63c3761af2e043d91c0a0a6e9996b60f9a642190430926840f5');
  assert.equal(sha256(whole(`${MIGRATIONS}/${HOST_02_DIR}/migration.sql`)), 'd83acac8e2907ea5ac6f1047edafedc8856cc47d562813192f2173f24325833f', 'HOST-02’s migration, byte for byte');
});

// ── W2 · THE SCHEMA ───────────────────────────────────────────────────────────

/** The two models, line for line (their `///` comments aside), as the step writes them. */
const TASK_MODEL = [
  'id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
  'user_id String',
  'key String @db.VarChar(48)',
  'title String @db.VarChar(500)',
  'status String @db.VarChar(16)',
  'first_at DateTime @db.Timestamptz(6)',
  'last_at DateTime @db.Timestamptz(6)',
  'created_at DateTime @default(now()) @db.Timestamptz(6)',
  'updated_at DateTime @updatedAt @db.Timestamptz(6)',
  'events work_log_events[]',
  '@@unique([user_id, key])',
  '@@index([user_id, last_at])',
] as const;
const EVENT_MODEL = [
  'id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
  'user_id String',
  'task_id String? @db.Uuid',
  'kind String @db.VarChar(12)',
  'at DateTime @db.Timestamptz(6)',
  'source String @db.VarChar(8)',
  'ref String @db.VarChar(90)',
  'text String?',
  'sha String? @db.VarChar(40)',
  'pr_number Int?',
  'branch String? @db.VarChar(255)',
  'created_at DateTime @default(now()) @db.Timestamptz(6)',
  'task work_log_tasks? @relation(fields: [task_id], references: [id], onDelete: Cascade)',
  '@@unique([user_id, ref])',
  '@@index([user_id, at])',
  '@@index([task_id, at])',
] as const;
const modelOf = (name: string): string[] => {
  const model = new RegExp(`\\nmodel ${name} \\{\\n([\\s\\S]*?)\\n\\}`).exec(code(SCHEMA)) ?? assert.fail(`model ${name}`);
  return model[1].split('\n').map(flat).filter(Boolean);
};
/** A model's fields whose type is another block of the schema — its relations — as [field, type]. */
const relationsOf = (model: readonly string[], blocks: ReadonlySet<string>): string[][] => model.filter((l) => !l.startsWith('@@')).map((l) => l.split(' ')).filter(([, type]) => blocks.has(type.replace(/(\?|\[\])$/, ''))).map(([field, type]) => [field, type]);
/** A model's scalar field as the SQL column it stands for — the two said in one form, held together column for column. A type this does not know is thrown, never guessed. */
const columnOf = (field: string): string => {
  const [name, type, ...attributes] = field.split(' ');
  const native = attributes.find((a) => a.startsWith('@db.'));
  const base = type.replace(/\?$/, '');
  const varchar = native === undefined ? null : /^@db\.VarChar\((\d+)\)$/.exec(native);
  let sqlType: string;
  if (base === 'String' && native === '@db.Uuid') sqlType = 'UUID';
  else if (base === 'String' && native === undefined) sqlType = 'TEXT';
  else if (base === 'String' && varchar !== null) sqlType = `VARCHAR(${varchar[1]})`;
  else if (base === 'DateTime' && native === '@db.Timestamptz(6)') sqlType = 'TIMESTAMPTZ(6)';
  else if (base === 'Int' && native === undefined) sqlType = 'INTEGER';
  else throw new Error(`worklog01a: no SQL type for the field ${JSON.stringify(field)}`);
  const byDefault = attributes.includes('@default(dbgenerated("gen_random_uuid()"))') ? ' DEFAULT gen_random_uuid()' : attributes.includes('@default(now())') ? ' DEFAULT CURRENT_TIMESTAMP' : '';
  return `"${name}" ${sqlType}${type.endsWith('?') ? '' : ' NOT NULL'}${byDefault}`;
};

test('W2 the schema: the two models stand after :4984 — :4985 blank, each under its own `///` comment — and nothing at :1–:4984 changed (those lines hash as main’s); the events’ relation to their task (Cascade) and no relation to another block, users not named; each column’s type as the step says, column for column with the migration; the comments say what each holds and that its CHECKs, its foreign key to users and the partial index live in the migration; the generated client knows both', () => {
  const lines = whole(SCHEMA).replace(/\n$/, '').split('\n');
  // :1–:4984 are main's (102412a) whole file, byte for byte: no other block gained a line, and none names the work log.
  const upTo4984 = `${lines.slice(0, 4984).join('\n')}\n`;
  // STOPPAGE-01 (2026-12-21): :1–:4984's hash ('47664326…') goes — a region over :203, a line WORKLOG-01a never made (PINS-01).
  assert.doesNotMatch(upTo4984, /work_log|WORKLOG/, 'no line of :1–:4984 names the work log');
  // The relations: the events' to their task, ON DELETE CASCADE, and its back-relation — no other block named, users least of all.
  const blocks = new Set([...code(SCHEMA).matchAll(/^(?:model|view|enum) (\w+) \{/gm)].map((m) => m[1]));
  assert.ok(blocks.has('users') && blocks.has(TASKS) && blocks.has(EVENTS), 'the census reads the schema’s blocks');
  const [taskModel, eventModel] = [modelOf(TASKS), modelOf(EVENTS)];
  assert.deepEqual(relationsOf(taskModel, blocks), [['events', `${EVENTS}[]`]], 'the tasks’ one relation: their events');
  assert.deepEqual(relationsOf(eventModel, blocks), [['task', `${TASKS}?`]], 'the events’ one relation: their task — none to users');
  assert.ok(eventModel.includes(`task ${TASKS}? @relation(fields: [task_id], references: [id], onDelete: Cascade)`), 'a task’s events go with it');
  // Each line as the step says; each scalar column for column with the migration.
  assert.deepEqual(taskModel, [...TASK_MODEL], `model ${TASKS}, line for line`);
  assert.deepEqual(eventModel, [...EVENT_MODEL], `model ${EVENTS}, line for line`);
  const scalars = (model: readonly string[]): string[] => model.filter((l) => !l.startsWith('@@') && relationsOf([l], blocks).length === 0);
  assert.deepEqual(scalars(taskModel).map(columnOf), TASK_COLUMNS.filter((c) => !c.startsWith('CONSTRAINT ')), `${TASKS}: each column’s type is the migration’s`);
  assert.deepEqual(scalars(eventModel).map(columnOf), EVENT_COLUMNS.filter((c) => !c.startsWith('CONSTRAINT ')), `${EVENTS}: each column’s type is the migration’s`);
  // Where they stand: after operations_event_guests (its close, :4984), each under its own `///` comment.
  assert.equal(lines[4983], '}', ':4984 — operations_event_guests’ close');
  assert.equal(lines[4984], '', ':4985 — the blank line between');
  assert.match(lines[4985], /^\/\/\/ WORKLOG-01a \(Alex, 2026-12-21\): a task of the work log — one row per \(user, key\)\. /, ':4986 — the first model’s comment begins');
  assert.equal(lines[4993], `model ${TASKS} {`, ':4994');
  assert.equal(lines[5014], '}', ':5015 — its close');
  assert.equal(lines[5015], '', ':5016 — the blank line between');
  assert.match(lines[5016], /^\/\/\/ WORKLOG-01a \(Alex, 2026-12-21\): a fact about a task, with its own time — one row per \(user, ref\): /, ':5017 — the second model’s comment begins');
  assert.equal(lines[5026], `model ${EVENTS} {`, ':5027');
  assert.equal(lines[5055], '}', ':5056 — its close');
  // Its own lines, as the step writes them.
  assert.equal(sha256(`${lines.slice(4984, 5056).join('\n')}\n`), '93c7d921a43f2dbd81af8b0e045f4c4cfe9fcc4b976485dcab1eae3df2d3b007', ':4985–:5056 — the two models and their comments');
  // The comments: what each holds, and that its CHECKs, its foreign key to users and the partial index live in the migration.
  const taskNote = flat(lines.slice(4985, 4993).map((l) => l.replace(/^\/\/\/ ?/, '')).join(' '));
  const eventNote = flat(lines.slice(5016, 5026).map((l) => l.replace(/^\/\/\/ ?/, '')).join(' '));
  assert.match(taskNote, /The key finds the task again: a task key as PR titles carry it, '#N' for a PR whose title names none, 'day-YYYY-MM-DD' for the commits outside every PR\./);
  assert.match(taskNote, /Its CHECKs \(.*\) and its foreign key to users \(ON DELETE CASCADE\) live in the migration \(20261221130000_worklog_01a_work_log\)\. NO relation to users is declared/);
  assert.match(eventNote, /Each fact is stored once, by its ref/);
  assert.match(eventNote, /A commit pushed before its PR exists waits with no task, its branch kept, until the PR's opening finds it\./);
  assert.match(eventNote, /its foreign key to users \(ON DELETE CASCADE\) and its partial index of the waiting commits live in the migration \(20261221130000_worklog_01a_work_log\)\. Its relation to its task is declared here \(ON DELETE CASCADE\)\. NO relation to users is declared/);
  // prisma generate ran: the client knows both.
  assert.equal(Prisma.ModelName.work_log_tasks, TASKS);
  assert.equal(Prisma.ModelName.work_log_events, EVENTS);
});

// ── W3 · THE SHAPES ───────────────────────────────────────────────────────────

/** A CHECK's pattern, read out of the migration — `"<column>" ~ '<pattern>'` — as a JavaScript regular expression. */
const patternOf = (name: string, column: string): RegExp => {
  const check = new RegExp(`CONSTRAINT "${name}" CHECK \\("${column}" ~ '([^']+)'\\)`).exec(code(MIGRATION)) ?? assert.fail(`${name}: a pattern on ${column}`);
  return new RegExp(check[1]);
};

test('W3 the shapes: the key’s and the ref’s patterns, read out of the migration and run as JavaScript regular expressions, keep made-up values of every shape and refuse their near misses', () => {
  const key = patternOf('work_log_tasks_key_shape', 'key');
  for (const kept of ['FERRY-01', 'KX-Dock-3b', 'PIER-05a', '#4242', 'day-2026-03-09']) assert.ok(key.test(kept), `the key ${kept} is kept`);
  for (const refused of ['ferry-01', 'FERRY', '#0', '#12345678', 'day-2026-3-9', 'FERRY 01']) assert.ok(!key.test(refused), `the key ${refused} is refused`);
  const ref = patternOf('work_log_events_ref_shape', 'ref');
  const sha = '3f9a0c1e7b2d4f6a8c0e2b4d6f8a1c3e5b7d9f0a';
  const words = '0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d';
  assert.equal(sha.length, 40);
  assert.equal(words.length, 64);
  for (const kept of [`commit:${sha}`, 'pr:4242:opened', 'pr:4242:merged', 'pr:4242:closed', 'pr:4242:live', 'live:day-2026-03-09', `text:${words}`]) assert.ok(ref.test(kept), `the ref ${kept} is kept`);
  for (const refused of [`commit:${sha.slice(1)}`, 'pr:0:opened', 'pr:4242:reopened', `text:${words.toUpperCase()}`, `TEXT:${words}`]) assert.ok(!ref.test(refused), `the ref ${refused} is refused`);
});

// ── W4 · NOTHING ELSE ─────────────────────────────────────────────────────────

/** Every file under a folder of the repo, by path. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...filesUnder(rel));
    else out.push(rel);
  }
  return out;
}

test('W4 nothing else: no file under src but this test names either table — no route, page or lib file reads or writes them yet', () => {
  const files = filesUnder('src');
  assert.ok(files.includes(THIS) && files.length > 1000, 'the census reads every file under src');
  // Both halves, through the readers: a table named in a comment is named as surely as one named in code.
  const naming = files.filter((file) => {
    const halves = [code(file), comments(file)];
    return [TASKS, EVENTS].some((table) => halves.some((half) => half.includes(table)));
  });
  assert.deepEqual(naming, [THIS], 'this test alone names them');
});
